import { Link } from "react-router";
import { Bookmark, Gamepad2, Trophy } from "lucide-react";
import { games } from "../components/games/data/games";
import GameGrid from "../components/games/GameGrid";
export default function Library({ library, onSave, progress, user }) {
  const saved = games.filter((game) => library.includes(game.id)),
    played = games.filter((game) => progress[game.id]);
  return (
    <main className="page shell">
      <p className="eyebrow">
        <Bookmark size={16} /> YOUR COLLECTION
      </p>
      <h1>My library</h1>
      <p className="page-intro">
        {user
          ? "Your saved games and progress sync with your player account."
          : "Your guest library is saved in this browser. Sign in for account-based saves."}
      </p>
      {!user && (
        <Link className="button secondary" to="/account">
          Sign in or create an account
        </Link>
      )}
      <section className="panel">
        <h2>
          <Trophy size={21} className="inline mr-2" /> Game progress
        </h2>
        {played.length ? (
          played.map((game) => (
            <div
              key={game.id}
              className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 py-4"
            >
              <div>
                <strong>{game.title}</strong>
                <p className="text-sm">
                  {progress[game.id].highest_level}/{game.levels} levels ·{" "}
                  {progress[game.id].best_score} best score{" "}
                  {progress[game.id].completed ? "· Completed" : ""}
                </p>
              </div>
              <Link className="button primary" to={"/play/" + game.id}>
                <Gamepad2 size={18} />
                Play again
              </Link>
            </div>
          ))
        ) : (
          <p>Play a game to start your adventure.</p>
        )}
      </section>
      <div className="section-heading mt-8">
        <div>
          <h2>Saved games</h2>
          <p>Keep all your favorites in one place.</p>
        </div>
      </div>
      {saved.length ? (
        <GameGrid filteredGames={saved} library={library} onSave={onSave} />
      ) : (
        <div className="empty">
          <h3>No saved games yet</h3>
          <p>Bookmark a game from the catalogue.</p>
          <Link className="button primary" to="/games">
            Explore games
          </Link>
        </div>
      )}
    </main>
  );
}
