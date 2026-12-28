import { useEffect, useState, useCallback } from "react";
import { api, post, put } from "../services/api";
const KEY = "tooniverse-guest-v1";
const EMPTY = { favorites: [], progress: {} };
function loadGuest() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    return raw &&
      Array.isArray(raw.favorites) &&
      raw.progress &&
      typeof raw.progress === "object"
      ? raw
      : EMPTY;
  } catch {
    return EMPTY;
  }
}
function mergeProgress(old, record) {
  return {
    highest_level: Math.max(old?.highest_level || 0, record.highest_level),
    best_score: Math.max(old?.best_score || 0, record.best_score),
    completed: Boolean(old?.completed || record.completed),
  };
}
export default function usePlayer() {
  const [user, setUser] = useState(null),
    [guest, setGuest] = useState(loadGuest),
    [remote, setRemote] = useState(EMPTY),
    [loading, setLoading] = useState(true),
    [notice, setNotice] = useState("");
  useEffect(() => {
    let active = true;
    async function boot() {
      try {
        const player = await api("/auth/me");
        const data = await api("/library");
        if (active) {
          setUser(player);
          setRemote(data);
        }
      } catch {
        /* guest remains available */
      } finally {
        if (active) setLoading(false);
      }
    }
    boot();
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(guest));
    } catch {
      /* private browser mode */
    }
  }, [guest]);
  const signIn = useCallback(async (mode, credentials) => {
    const player = await post("/auth/" + mode, credentials);
    const data = await api("/library");
    setRemote(data);
    setUser(player);
    setNotice("");
    return player;
  }, []);
  const signOut = useCallback(async () => {
    await post("/auth/logout");
    setUser(null);
    setRemote(EMPTY);
    setNotice("");
  }, []);
  const data = user ? remote : guest;
  const toggleFavorite = useCallback(
    async (id) => {
      const saved = !(user ? remote : guest).favorites.includes(id);
      try {
        if (user) {
          await put("/library/" + id, { saved });
          setRemote((old) => ({
            ...old,
            favorites: saved
              ? [...new Set([...old.favorites, id])]
              : old.favorites.filter((x) => x !== id),
          }));
        } else {
          setGuest((old) => ({
            ...old,
            favorites: saved
              ? [...new Set([...old.favorites, id])]
              : old.favorites.filter((x) => x !== id),
          }));
        }
        setNotice("");
      } catch (error) {
        setNotice(error.message);
      }
    },
    [user, guest, remote],
  );
  const saveProgress = useCallback(
    async (id, record) => {
      try {
        if (user) {
          await put("/progress/" + id, record);
          setRemote((old) => ({
            ...old,
            progress: {
              ...old.progress,
              [id]: mergeProgress(old.progress[id], record),
            },
          }));
        } else {
          setGuest((old) => ({
            ...old,
            progress: {
              ...old.progress,
              [id]: mergeProgress(old.progress[id], record),
            },
          }));
        }
        setNotice("");
      } catch (error) {
        setNotice("Could not save account progress. " + error.message);
      }
    },
    [user],
  );
  return {
    user,
    data,
    loading,
    notice,
    signIn,
    signOut,
    toggleFavorite,
    saveProgress,
    dismiss: () => setNotice(""),
  };
}
