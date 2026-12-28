import { staticMode } from "../config";
import { useState } from "react";
import { Link } from "react-router";
import { UserRound, LogOut, ShieldCheck } from "lucide-react";
export default function Account({ player }) {
  const [mode, setMode] = useState("login"),
    [username, setUsername] = useState(""),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await player.signIn(mode, { username, password });
      setPassword("");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    setBusy(true);
    setError("");
    try {
      await player.signOut();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (staticMode)
    return (
      <main className="page shell">
        <div className="account-card panel">
          <p className="eyebrow">PLAYER ACCOUNT</p>
          <h1>Play as a guest</h1>
          <p>
            This GitHub Pages version runs games directly in your browser. The
            full TOONIVERSE server is required for account-based saves. Your
            guest library and progress stay in this browser.
          </p>
          <Link className="button primary full" to="/games">
            Explore games
          </Link>
          <Link className="button secondary full" to="/library">
            My library
          </Link>
        </div>
      </main>
    );
  return (
    <main className="page shell">
      <div className="account-card panel">
        <p className="eyebrow">
          <UserRound size={18} /> PLAYER ACCOUNT
        </p>
        {player.loading ? (
          <p>Checking your session…</p>
        ) : player.user ? (
          <>
            <h1>Welcome, {player.user.username}.</h1>
            <p>
              Your game collection and progress are saved with your account.
            </p>
            <Link className="button primary full" to="/library">
              My library
            </Link>
            <button
              className="button secondary full"
              onClick={logout}
              disabled={busy}
            >
              <LogOut size={18} />
              Sign out
            </button>
          </>
        ) : (
          <>
            <h1>{mode === "register" ? "Join TOONIVERSE" : "Welcome back."}</h1>
            <p>
              {mode === "register"
                ? "Create a free player account to save your adventures."
                : "Sign in to your player account, or play without an account."}
            </p>
            <form onSubmit={submit}>
              <label className="form-field">
                Username
                <input
                  required
                  minLength={3}
                  maxLength={24}
                  pattern="[A-Za-z0-9_-]+"
                  title="Letters, numbers, underscores and hyphens"
                  autoComplete="username"
                  placeholder="CloudExplorer"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </label>
              <label className="form-field">
                Password
                <input
                  required
                  type="password"
                  minLength={10}
                  maxLength={128}
                  autoComplete={
                    mode === "register" ? "new-password" : "current-password"
                  }
                  placeholder="At least 10 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <button
                disabled={busy}
                className="button primary full"
                type="submit"
              >
                {busy
                  ? "Please wait…"
                  : mode === "register"
                    ? "Create account"
                    : "Sign in"}
              </button>
            </form>
            <p className="text-sm mt-4">
              {mode === "register"
                ? "Already have an account?"
                : "New to TOONIVERSE?"}{" "}
              <button
                className="text-button"
                onClick={() => {
                  setMode(mode === "register" ? "login" : "register");
                  setError("");
                }}
              >
                {mode === "register" ? "Sign in" : "Create account"}
              </button>
            </p>
            <Link className="button secondary full" to="/games">
              Continue as guest
            </Link>
            <p className="text-xs mt-4">
              <ShieldCheck size={15} className="inline mr-1" /> Passwords are
              securely hashed; never use your email password.
            </p>
          </>
        )}
        {error && (
          <div role="alert" className="notice error mt-4">
            {error}
          </div>
        )}
      </div>
    </main>
  );
}
