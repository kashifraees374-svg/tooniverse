import { useState } from "react";
import { Gamepad2 } from "lucide-react";
import GameSearch from "./filters/GameSearch";
import CategoryFilter from "./filters/CategoryFilter";
import AvailabilityFilter from "./filters/AvailabilityFilter";
import GameGrid from "./GameGrid";
import { filterGames } from "./data/games";
export default function GameSection({ library, onSave }) {
  const [platform, setPlatform] = useState("All");
  const [query, setQuery] = useState("");
  const [availability, setAvailability] = useState("All");
  const [genre, setGenre] = useState("All");
  const [sort, setSort] = useState("Featured");
  const filteredGames = filterGames({
    platform,
    genre,
    availability,
    query,
    sort,
  });
  return (
    <section className="section shell" id="game-library">
      <div className="section-heading">
        <div>
          <p className="eyebrow">
            <Gamepad2 size={16} /> THE GAME LIBRARY
          </p>
          <h2>Explore games</h2>
          <p>Find your next favorite, from epic adventures to cozy worlds.</p>
        </div>
        <span className="small-label">
          {filteredGames.length} {filteredGames.length === 1 ? "game" : "games"}
        </span>
      </div>
      <div className="filter-panel">
        <div className="filter-row">
          <CategoryFilter
            activeCategory={platform}
            setActiveCategory={setPlatform}
          />
          <GameSearch searchTerm={query} setSearchTerm={setQuery} />
        </div>
        <div className="filter-row">
          <AvailabilityFilter
            availability={availability}
            setAvailability={setAvailability}
          />
          <div className="filter-selects">
            <label>
              Genre
              <select value={genre} onChange={(e) => setGenre(e.target.value)}>
                {[
                  "All",
                  "Adventure",
                  "Fighting",
                  "Racing",
                  "Puzzle",
                  "Simulation",
                ].map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </label>
            <label>
              Sort
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                {["Featured", "Recently released", "A–Z"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>
      <GameGrid
        filteredGames={filteredGames}
        library={library}
        onSave={onSave}
      />
    </section>
  );
}
