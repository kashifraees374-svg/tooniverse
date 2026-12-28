import catalogue from "../../../../shared/catalog.json";
import { artUrl } from "../../../config";
export const games = catalogue.map((game) => ({
  ...game,
  image: artUrl(game.image),
}));
export const playableGames = games.filter(
  (game) => game.status === "available",
);
export const getGame = (id) => games.find((game) => game.id === id);
export function filterGames({
  platform = "All",
  genre = "All",
  availability = "All",
  query = "",
  sort = "Featured",
} = {}) {
  const normalized = query.trim().toLowerCase();
  const filtered = games.filter(
    (game) =>
      (platform === "All" || game.platforms.includes(platform)) &&
      (genre === "All" || game.genre === genre) &&
      (availability === "All" || game.status === availability) &&
      (!normalized ||
        [game.title, game.genre, game.description]
          .join(" ")
          .toLowerCase()
          .includes(normalized)),
  );
  if (sort === "A–Z")
    return [...filtered].sort((a, b) => a.title.localeCompare(b.title));
  if (sort === "Recently released")
    return [...filtered].sort((a, b) =>
      (b.release || "").localeCompare(a.release || ""),
    );
  return filtered;
}
