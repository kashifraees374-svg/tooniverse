import {
  Bookmark,
  ArrowUpRight,
  Gamepad2,
  Monitor,
  Smartphone,
} from "lucide-react";
import { Link } from "react-router";
export default function GameCard({ game, saved, onSave }) {
  const available = game.status === "available";
  return (
    <article className="game-card" style={{ "--accent": game.accent }}>
      <Link className="cover" to={"/games/" + game.id}>
        <img src={game.image} alt={game.title + " artwork"} loading="lazy" />
        <span className={"status-badge " + (available ? "live" : "soon")}>
          {game.tag}
        </span>
      </Link>
      <button
        className={"save-button " + (saved ? "saved" : "")}
        aria-label={(saved ? "Remove " : "Save ") + game.title}
        aria-pressed={saved}
        onClick={() => onSave(game.id)}
      >
        <Bookmark size={18} fill={saved ? "currentColor" : "none"} />
      </button>
      <div className="game-card-body">
        <div className="metadata">
          <span>{game.genre}</span>
          <span>
            {game.platforms.includes("PC") && <Monitor size={15} />}{" "}
            {game.platforms.includes("Mobile") && <Smartphone size={15} />}
          </span>
        </div>
        <Link to={"/games/" + game.id}>
          <h3>{game.title}</h3>
        </Link>
        <p>{game.description}</p>
        <Link
          className={
            "button " + (available ? "primary" : "secondary") + " full"
          }
          to={(available ? "/play/" : "/games/") + game.id}
        >
          {available ? (
            <>
              <Gamepad2 size={18} /> Play now
            </>
          ) : (
            <>
              View game <ArrowUpRight size={16} />
            </>
          )}
        </Link>
      </div>
    </article>
  );
}
