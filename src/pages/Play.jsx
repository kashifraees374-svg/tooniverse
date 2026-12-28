import { Suspense, useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, Gamepad2 } from "lucide-react";
import { getGame } from "../components/games/data/games";
import { gameRegistry } from "../games/registry";
import GameErrorBoundary from "../games/GameErrorBoundary";
function GamePlayer({ game, entry, progress, onProgress }) {
  const [run, setRun] = useState({ level: 0, key: 0 });
  const record = progress[game.id];
  const unlocked = Math.min(
    entry.levels.length,
    (record?.highest_level || 0) + 1,
  );
  function start(level) {
    setRun((old) => ({ level, key: old.key + 1 }));
  }
  const Game = entry.Component;
  return (
    <main className="page shell play-page">
      <Link className="back-link" to={"/games/" + game.id}>
        <ArrowLeft size={17} /> Game details
      </Link>
      <div className="game-toolbar">
        <div>
          <span className="eyebrow">
            <Gamepad2 size={16} /> TOONIVERSE ORIGINAL
          </span>
          <h1>{game.title}</h1>
        </div>
        <div className="flex gap-2 flex-wrap">
          <label className="text-sm flex items-center gap-2">
            Start at level
            <select
              value={run.level}
              onChange={(e) => start(Number(e.target.value))}
            >
              {entry.levels.map((name, index) => (
                <option
                  key={name}
                  disabled={index + 1 > unlocked}
                  value={index}
                >
                  {index + 1}. {name}
                </option>
              ))}
            </select>
          </label>
          <button className="button secondary" onClick={() => start(0)}>
            New adventure
          </button>
        </div>
      </div>
      <GameErrorBoundary key={run.key} onRetry={() => start(run.level)}>
        <Suspense
          fallback={
            <div className="panel text-center">
              <p>Preparing your game…</p>
            </div>
          }
        >
          <Game
            startLevel={run.level}
            onProgress={(data) => onProgress(game.id, data)}
            onRestart={() => start(0)}
          />
        </Suspense>
      </GameErrorBoundary>
      <section className="panel">
        <h2>How to play</h2>
        <p>{entry.guide}</p>
      </section>
    </main>
  );
}
export default function Play({ progress, onProgress }) {
  const { id } = useParams(),
    game = getGame(id),
    entry = gameRegistry[id];
  if (!game || game.status !== "available" || !entry)
    return (
      <main className="page shell">
        <h1>{game?.title || "Game not found"}</h1>
        <p>This game is not available to play yet.</p>
        <Link className="button primary" to="/games">
          Explore games
        </Link>
      </main>
    );
  return (
    <GamePlayer
      key={id}
      game={game}
      entry={entry}
      progress={progress}
      onProgress={onProgress}
    />
  );
}
