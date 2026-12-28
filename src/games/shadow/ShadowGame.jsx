import { useEffect, useRef, useState } from "react";
import { boards, maxScore } from "./boards.js";
import {
  cellKey,
  initialOrientations,
  rotateMirror,
  traceBeam,
  stageScore,
  progressRecord,
  findHint,
} from "./rules.js";
import "./shadow.css";

const clampStage = (value) =>
  Math.max(0, Math.min(boards.length - 1, Math.trunc(Number(value) || 0)));
const arrows = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};
const beamStatus = {
  edge: "The beam has escaped the chamber. Re-angle a mirror.",
  wall: "An obsidian wall blocks the light. Try another angle.",
  loop: "The light is trapped in a loop. Break its route.",
};

function TileIcon({ type, orientation, lit }) {
  if (type === "mirror")
    return (
      <svg
        className="shadow-mirror-icon"
        viewBox="0 0 40 40"
        focusable="false"
        aria-hidden="true"
      >
        <circle
          cx="20"
          cy="20"
          r="15"
          fill="none"
          stroke="currentColor"
          strokeOpacity=".2"
        />
        <line
          x1="8"
          y1={orientation === "/" ? 32 : 8}
          x2="32"
          y2={orientation === "/" ? 8 : 32}
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <line
          x1="10"
          y1={orientation === "/" ? 30 : 10}
          x2="30"
          y2={orientation === "/" ? 10 : 30}
          stroke="#fcfaff"
          strokeOpacity=".85"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  if (type === "source")
    return (
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <path d="M4 20 16 8v7h12l8 5-8 5H16v7Z" fill="#fff5c1" />
        <circle cx="23" cy="20" r="2.5" fill="#2e182e" />
      </svg>
    );
  if (type === "goal")
    return (
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <circle
          cx="20"
          cy="20"
          r="14"
          fill="#100e24"
          stroke="currentColor"
          strokeWidth="2"
        />
        <circle
          cx="20"
          cy="20"
          r="8"
          fill={lit ? "#ffebbd" : "currentColor"}
          fillOpacity={lit ? ".95" : ".25"}
        />
        <circle
          cx="20"
          cy="20"
          r="3"
          fill="#fcfaff"
          fillOpacity={lit ? "1" : ".3"}
        />
      </svg>
    );
  if (type === "crystal")
    return (
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <path
          d="m20 5 11 13-11 17L9 18Z"
          fill="currentColor"
          fillOpacity={lit ? ".9" : ".15"}
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="m20 5 4 14-4 16-4-16Z"
          fill="#fcf4d3"
          fillOpacity={lit ? ".8" : ".13"}
        />
      </svg>
    );
  if (type === "wall")
    return (
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <rect x="5" y="7" width="30" height="26" rx="4" fill="currentColor" />
        <path
          d="M5 20h30M20 7v13m-8 0v13m16-13v13"
          fill="none"
          stroke="#17162e"
          strokeWidth="2"
          opacity=".6"
        />
      </svg>
    );
  return <span className="shadow-grid-dot" aria-hidden="true" />;
}

export default function ShadowGame({ startLevel = 0, onProgress, onRestart }) {
  const [stage, setStage] = useState(() => clampStage(startLevel));
  const board = boards[stage];
  const [orientations, setOrientations] = useState(() =>
    initialOrientations(boards[clampStage(startLevel)]),
  );
  const [history, setHistory] = useState([]);
  const [moves, setMoves] = useState(0);
  const [hints, setHints] = useState(0);
  const [hintedAt, setHintedAt] = useState("");
  const [selected, setSelected] = useState(() => {
    const first = boards[clampStage(startLevel)].mirrors[0];
    return { x: first.x, y: first.y };
  });
  const [priorScore, setPriorScore] = useState(0);
  const notified = useRef(false);
  const trace = traceBeam(board, orientations);
  const award = stageScore(board, moves, hints);
  const totalScore = Math.min(maxScore, priorScore + award);
  const litCount = trace.lit.size;

  useEffect(() => {
    if (trace.solved && !notified.current) {
      notified.current = true;
      onProgress?.(progressRecord(stage, totalScore));
    }
  }, [trace.solved, stage, totalScore, onProgress]);

  function rotateAt(x, y) {
    if (trace.solved) return;
    const next = rotateMirror(orientations, x, y);
    if (next === orientations) return;
    setHistory((items) => [...items, orientations]);
    setOrientations(next);
    setMoves((count) => count + 1);
    setHintedAt("");
  }

  function undo() {
    if (trace.solved || !history.length) return;
    setOrientations(history.at(-1));
    setHistory((items) => items.slice(0, -1));
    setMoves((count) => count + 1);
    setHintedAt("");
  }

  function reset(nextStage) {
    const next = boards[nextStage];
    notified.current = false;
    setStage(nextStage);
    setOrientations(initialOrientations(next));
    setHistory([]);
    setMoves(0);
    setHints(0);
    setHintedAt("");
    setSelected({ x: next.mirrors[0].x, y: next.mirrors[0].y });
  }

  function showHint() {
    if (trace.solved) return;
    const hint = findHint(board, orientations);
    if (!hint) return;
    const key = cellKey(hint.x, hint.y);
    if (hintedAt !== key) setHints((count) => count + 1);
    setHintedAt(key);
    setSelected({ x: hint.x, y: hint.y });
  }

  function nextBoard() {
    if (!trace.solved) return;
    if (stage === boards.length - 1) {
      if (onRestart) onRestart();
      else {
        setPriorScore(0);
        reset(0);
      }
      return;
    }
    setPriorScore(totalScore);
    reset(stage + 1);
  }

  function onBoardKey(event) {
    if (trace.solved) return;
    const delta = arrows[event.key];
    if (delta) {
      event.preventDefault();
      setSelected((current) => ({
        x: Math.max(0, Math.min(board.cols - 1, current.x + delta[0])),
        y: Math.max(0, Math.min(board.rows - 1, current.y + delta[1])),
      }));
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      rotateAt(selected.x, selected.y);
    } else if (event.key.toLowerCase() === "z") {
      event.preventDefault();
      undo();
    } else if (event.key.toLowerCase() === "r") {
      event.preventDefault();
      reset(stage);
    } else if (event.key.toLowerCase() === "h") {
      event.preventDefault();
      showHint();
    }
  }

  const beamPoints = trace.points.map(({ x, y }) => `${x},${y}`).join(" ");
  const walls = new Set(board.walls.map(({ x, y }) => cellKey(x, y)));
  const crystals = new Set(board.crystals.map(({ x, y }) => cellKey(x, y)));
  const sourceKey = cellKey(board.source.x, board.source.y);
  const goalKey = cellKey(board.goal.x, board.goal.y);
  const selectedKey = cellKey(selected.x, selected.y);
  let message = trace.solved
    ? "Every crystal shines. You opened the light gate!"
    : trace.end === "goal"
      ? "The gate is lit, but more crystals need light."
      : beamStatus[trace.end];

  if (hintedAt && !trace.solved)
    message =
      "Rotate the highlighted mirror to nudge the beam toward its destination.";

  return (
    <section
      className="shadow-game"
      style={{ "--sl-accent": board.color }}
      aria-label="Shadow Logic puzzle"
    >
      <header className="shadow-stage-header">
        <div>
          <div className="shadow-kicker">
            CHAPTER {stage + 1} / {boards.length} · LIGHT LABYRINTH
          </div>
          <h2>{board.name}</h2>
          <p>{board.subtitle}</p>
        </div>
        <div
          className="shadow-steps"
          aria-label={`Chapter ${stage + 1} of ${boards.length}`}
        >
          {boards.map((item, index) => (
            <span
              key={item.name}
              className={
                index === stage
                  ? "active"
                  : index < stage || (trace.solved && index === stage)
                    ? "complete"
                    : ""
              }
            >
              {index + 1}
            </span>
          ))}
        </div>
      </header>

      <div className="shadow-stats">
        <div>
          <span>Crystals lit</span>
          <strong data-shadow-crystals>
            {litCount}/{board.crystals.length}
          </strong>
        </div>
        <div>
          <span>Mirror moves</span>
          <strong>{moves}</strong>
        </div>
        <div>
          <span>{trace.solved ? "Points earned" : "Puzzle points"}</span>
          <strong>{award}</strong>
        </div>
        <div>
          <span>Total score</span>
          <strong>{trace.solved ? totalScore : priorScore}</strong>
        </div>
      </div>
      <div className="shadow-light-meter" aria-hidden="true">
        <i style={{ width: `${(litCount / board.crystals.length) * 100}%` }} />
      </div>

      <div className="shadow-workspace">
        <div className="shadow-board-wrap">
          <div
            className="shadow-board"
            style={{ "--sl-cols": board.cols, "--sl-rows": board.rows }}
            tabIndex={0}
            role="group"
            aria-label={`${board.name} board. Arrow keys select tiles, Enter rotates a selected mirror.`}
            data-shadow-board={stage}
            onKeyDown={onBoardKey}
          >
            {Array.from({ length: board.rows * board.cols }, (_, index) => {
              const x = index % board.cols,
                y = Math.floor(index / board.cols);
              const key = cellKey(x, y);
              const mirror = key in orientations;
              const type = mirror
                ? "mirror"
                : key === sourceKey
                  ? "source"
                  : key === goalKey
                    ? "goal"
                    : walls.has(key)
                      ? "wall"
                      : crystals.has(key)
                        ? "crystal"
                        : "empty";
              const lit =
                (type === "crystal" && trace.lit.has(key)) ||
                (type === "goal" && trace.end === "goal");
              const tileClass = `shadow-tile shadow-tile--${type}${selectedKey === key ? " is-selected" : ""}${hintedAt === key ? " is-hint" : ""}${lit ? " is-lit" : ""}`;
              const label = `${type === "empty" ? "Empty tile" : type === "source" ? "Light source" : type === "goal" ? "Light gate" : type} column ${x + 1}, row ${y + 1}${mirror ? (orientations[key] === "/" ? ", ascending mirror" : ", descending mirror") : lit ? ", lit" : ""}`;
              const icon = (
                <TileIcon
                  type={type}
                  orientation={orientations[key]}
                  lit={lit}
                />
              );
              if (mirror)
                return (
                  <button
                    key={key}
                    type="button"
                    className={tileClass}
                    aria-label={`Rotate ${label}`}
                    data-mirror={key}
                    data-orientation={orientations[key]}
                    disabled={trace.solved}
                    onFocus={() => setSelected({ x, y })}
                    onClick={() => {
                      setSelected({ x, y });
                      rotateAt(x, y);
                    }}
                  >
                    {icon}
                  </button>
                );
              return (
                <div
                  key={key}
                  className={tileClass}
                  aria-label={label}
                  title={label}
                >
                  {icon}
                </div>
              );
            })}
            <svg
              className="shadow-beam"
              viewBox={`0 0 ${board.cols} ${board.rows}`}
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <polyline points={beamPoints} className="shadow-beam-halo" />
              <polyline points={beamPoints} className="shadow-beam-ray" />
            </svg>
          </div>
          <div
            className="shadow-message"
            role="status"
            aria-live="polite"
            data-shadow-solved={trace.solved}
          >
            <span
              className={
                trace.solved ? "shadow-status-dot success" : "shadow-status-dot"
              }
            />
            <p>{message}</p>
          </div>
        </div>

        <aside className="shadow-instructions">
          <h3>Route the light</h3>
          <p>
            Rotate mirrors to bend the golden beam. Light every crystal{" "}
            <strong>and</strong> reach the circular gate.
          </p>
          <div className="shadow-legend">
            <span>
              <span className="shadow-legend-chip source">
                <TileIcon type="source" />
              </span>{" "}
              Light source
            </span>
            <span>
              <span className="shadow-legend-chip mirror">
                <TileIcon type="mirror" orientation="/" />
              </span>{" "}
              Rotate mirror
            </span>
            <span>
              <span className="shadow-legend-chip crystal">
                <TileIcon type="crystal" lit />
              </span>{" "}
              Crystal
            </span>
            <span>
              <span className="shadow-legend-chip goal">
                <TileIcon type="goal" />
              </span>{" "}
              Light gate
            </span>
          </div>
          <p className="shadow-keyboard">
            Tap a mirror, or use <kbd>↑</kbd> <kbd>←</kbd> <kbd>↓</kbd>{" "}
            <kbd>→</kbd> then <kbd>Enter</kbd>. Obsidian walls block the beam.
          </p>
          {trace.solved ? (
            <div className="shadow-victory">
              <span>✦ CHAPTER CLEARED</span>
              <h4>
                {stage === boards.length - 1
                  ? "The observatory is radiant!"
                  : "Chamber illuminated"}
              </h4>
              <p>
                {award} points earned · {totalScore} total
              </p>
              <button
                type="button"
                className="shadow-primary"
                data-shadow-next
                onClick={nextBoard}
              >
                {stage === boards.length - 1 ? "Play again" : "Next puzzle"}{" "}
                <span aria-hidden="true">→</span>
              </button>
            </div>
          ) : (
            <div className="shadow-actions">
              <button
                type="button"
                className="shadow-action"
                onClick={undo}
                disabled={!history.length}
              >
                ↶ Undo
              </button>
              <button
                type="button"
                className="shadow-action"
                onClick={() => reset(stage)}
              >
                ↺ Reset
              </button>
              <button
                type="button"
                className="shadow-action shadow-hint"
                onClick={showHint}
                data-shadow-hint
              >
                ✦ Hint <small>−90 pts</small>
              </button>
              <p>
                Every chapter is worth up to 1,000 points. Extra rotations and
                hints cost points; there's no time limit.
              </p>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
