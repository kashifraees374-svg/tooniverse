import { Link, useParams } from "react-router";
import {
  ArrowLeft,
  Gamepad2,
  Bookmark,
  Monitor,
  Smartphone,
  Clock3,
  Layers,
} from "lucide-react";
import { getGame } from "../components/games/data/games";
export default function GameDetail({ library, onSave, progress }) {
  const { id } = useParams();
  const game = getGame(id);
  if (!game)
    return (
      <main className="page shell">
        <h1>Game not found</h1>
        <Link className="button primary" to="/games">
          Explore games
        </Link>
      </main>
    );
  const playable = game.status === "available",
    saved = library.includes(id),
    record = progress[id];
  return (
    <main className="page shell">
      <Link className="back-link" to="/games">
        <ArrowLeft size={17} />
        Back to games
      </Link>
      <div className="detail">
        <img
          className="detail-art"
          src={game.image}
          alt={game.title + " original artwork"}
        />
        <div className="detail-copy">
          <span className="tag">
            {playable ? "READY TO PLAY" : "COMING SOON"}
          </span>
          <h1>{game.title}</h1>
          <p>{game.longDescription}</p>
          <div className="mt-5">
            <span className="tag">{game.genre}</span>
            {game.platforms.map((p) => (
              <span key={p} className="tag">
                {p === "PC" ? <Monitor size={15} /> : <Smartphone size={15} />}{" "}
                {p}
              </span>
            ))}
            {game.levels && (
              <span className="tag">
                <Layers size={15} />
                {game.levels} levels
              </span>
            )}
          </div>
          <div className="detail-actions">
            {playable ? (
              <Link to={"/play/" + id} className="button primary large">
                <Gamepad2 size={20} />
                Play now
              </Link>
            ) : (
              <span className="button secondary">
                <Clock3 size={18} />
                Not yet released
              </span>
            )}
            <button
              className="button secondary large"
              aria-pressed={saved}
              onClick={() => onSave(id)}
            >
              <Bookmark size={18} fill={saved ? "currentColor" : "none"} />
              {saved ? "Saved to library" : "Save game"}
            </button>
          </div>
        </div>
      </div>
      {playable && (
        <section className="panel">
          <h2>How to play</h2>
          <p>{game.controls}</p>
          <p>
            {game.objective ||
              "Complete the level objectives to unlock your next challenge."}
          </p>
          {record && (
            <p>
              Your progress: {record.highest_level} of {game.levels} levels
              cleared · Best score: {record.best_score}
            </p>
          )}
        </section>
      )}
    </main>
  );
}
