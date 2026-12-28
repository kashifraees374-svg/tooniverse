import { useEffect, useReducer, useRef } from "react";
import {
  levels,
  createState,
  reducer,
  pearlCount,
  score,
  progressRecord,
  tileKey,
} from "./levels.js";
import "./abyss.css";

const CELL = 64;
const glyphs = { up: "↑", down: "↓", left: "←", right: "→" };
const labels = {
  up: "Move up",
  down: "Move down",
  left: "Move left",
  right: "Move right",
};
const keyDirections = {
  arrowup: "up",
  w: "up",
  arrowdown: "down",
  s: "down",
  arrowleft: "left",
  a: "left",
  arrowright: "right",
  d: "right",
};
const angles = { right: 0, down: 90, left: 180, up: 270 };

function Tile({ tile, row, col, collected, open, hue }) {
  const x = col * CELL;
  const y = row * CELL;
  const shade = (row + col) % 2 ? "#173c51" : "#14374b";
  if (tile === "#") {
    const reefColor = row % 2 ? "#154953" : "#1b6060";
    return (
      <g transform={`translate(${x} ${y})`}>
        <rect width="64" height="64" fill="#0c2236" />
        <path
          d="M2 57 7 35 0 26 11 7 40 1 59 14 57 32 64 44 58 61 28 64Z"
          fill="#123347"
          stroke="#1c5262"
          strokeWidth="1.5"
        />
        <path
          d="M10 51Q20 39 19 17M19 41Q7 30 9 22M19 31Q31 29 35 14M37 55Q43 40 43 25M43 44Q55 35 55 29M43 39 34 30"
          stroke={reefColor}
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="13" cy="48" r="3" fill={hue} opacity=".45" />
        <circle cx="44" cy="19" r="2.5" fill="#91c4c5" opacity=".3" />
      </g>
    );
  }
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        width="64"
        height="64"
        rx="3"
        fill={shade}
        fillOpacity=".52"
        stroke="#436276"
        strokeOpacity=".35"
      />
      {(row * 7 + col * 3) % 7 < 2 && (
        <circle cx="12" cy="49" r="2.1" fill="#6da5b4" opacity=".25" />
      )}
      {tile === "P" && !collected && (
        <g className="abyss-pearl">
          <circle cx="32" cy="32" r="22" fill="#beeaff" opacity=".09" />
          <path
            d="M15 44Q7 29 20 23L29 43M49 44Q57 29 44 23L35 43"
            stroke="#86bfd0"
            strokeWidth="2"
            fill="none"
          />
          <path d="M13 44Q32 57 51 44" fill="#7da8bf" opacity=".8" />
          <circle
            cx="32"
            cy="30"
            r="13"
            fill="#d6faff"
            stroke="#f0ffff"
            strokeWidth="1.5"
          />
          <circle cx="27" cy="26" r="4" fill="#fff" />
          <path
            d="M32 7v7m15 2-5 5m-25-5 5 5"
            stroke="#e1faff"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      )}
      {tile === "P" && collected && (
        <g opacity=".32">
          <circle
            cx="32"
            cy="32"
            r="8"
            stroke="#abdfed"
            strokeDasharray="3 4"
            fill="none"
          />
          <path
            d="m28 32 3 3 6-7"
            stroke="#b2eee2"
            strokeWidth="2"
            fill="none"
          />
        </g>
      )}
      {tile === "O" && (
        <g>
          <rect
            x="13"
            y="15"
            width="38"
            height="36"
            rx="10"
            fill="#294a69"
            stroke="#5ac9f7"
            strokeWidth="2.5"
          />
          <rect x="20" y="22" width="24" height="23" rx="6" fill="#3883a7" />
          <text
            x="32"
            y="38"
            fill="#e7fbff"
            fontSize="17"
            fontWeight="900"
            textAnchor="middle"
          >
            O₂
          </text>
          <path
            d="M19 11h26M23 55h18"
            stroke="#6ae0ff"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle
            className="abyss-bubble"
            cx="47"
            cy="10"
            r="3"
            fill="#9ef0fc"
            opacity=".9"
          />
        </g>
      )}
      {tile === "H" && (
        <g>
          <circle
            cx="32"
            cy="36"
            r="23"
            fill="#b25c4d"
            fillOpacity=".22"
            stroke="#ec9f72"
            strokeWidth="1.3"
            strokeDasharray="4 4"
          />
          <path
            d="m9 50 12-12 11 8 10-12 13 16Z"
            fill="#634451"
            stroke="#c87965"
            strokeWidth="1"
          />
          <path
            className="abyss-vent"
            d="M22 37q-6-8 2-15m10 15q7-8-1-18m10 18q5-5 1-11"
            fill="none"
            stroke="#ffc18a"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx="26" cy="15" r="3" fill="#f9bc98" />
        </g>
      )}
      {tile === "E" && (
        <g>
          <circle
            cx="32"
            cy="29"
            r="23"
            fill={open ? "#1b674c" : "#353d53"}
            stroke={open ? "#81f3c1" : "#7c879e"}
            strokeWidth="3"
            strokeDasharray="4 3"
          />
          <circle
            cx="32"
            cy="29"
            r="15"
            stroke={open ? "#afffce" : "#8795aa"}
            fill={open ? "#0d4c3b" : "#222b3d"}
            strokeWidth="2"
          />
          {open ? (
            <path
              d="M25 29h13m-5-6 6 6-6 6"
              stroke="#d4ffe4"
              strokeWidth="3.5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : (
            <g fill="#a5a9b7">
              <rect x="25" y="26" width="14" height="12" rx="2" />
              <path
                d="M28 26v-4a4 4 0 0 1 8 0v4"
                stroke="#a5a9b7"
                strokeWidth="2"
                fill="none"
              />
            </g>
          )}
          <text
            x="32"
            y="60"
            fontSize="10.5"
            textAnchor="middle"
            fill={open ? "#bafde3" : "#9caabd"}
            fontWeight="800"
          >
            EXIT
          </text>
        </g>
      )}
      {tile === "S" && (
        <path
          d="M21 32h22M32 21v22"
          stroke="#98c3c9"
          opacity=".25"
          strokeDasharray="2 3"
        />
      )}
    </g>
  );
}

function Board({ state, level, open, dispatch }) {
  const columns = level.map[0].length;
  const rows = level.map.length;
  const x = state.x * CELL + CELL / 2;
  const y = state.y * CELL + CELL / 2;
  function moveTo(row, col) {
    if (state.status !== "playing") return;
    const dx = col - state.x,
      dy = row - state.y;
    if (Math.abs(dx) + Math.abs(dy) !== 1) return;
    dispatch({
      type: "move",
      direction:
        dx === 1 ? "right" : dx === -1 ? "left" : dy === 1 ? "down" : "up",
    });
  }
  return (
    <svg
      className="abyss-board"
      viewBox={`0 0 ${columns * CELL} ${rows * CELL}`}
      role="img"
      aria-label={`Dive map. Submarine at column ${state.x + 1}, row ${state.y + 1}. Blue oxygen docks, white pearls, red vents, and a glowing exit.`}
    >
      <defs>
        <linearGradient id="abyss-ocean" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={level.colors[0]} />
          <stop offset="1" stopColor={level.colors[1]} />
        </linearGradient>
        <linearGradient id="abyss-hull" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#ffe2a4" />
          <stop offset="1" stopColor="#db934b" />
        </linearGradient>
        <radialGradient id="abyss-light">
          <stop stopColor="#d9f7dd" stopOpacity=".36" />
          <stop offset="1" stopColor="#d9f7dd" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect
        width={columns * CELL}
        height={rows * CELL}
        fill="url(#abyss-ocean)"
      />
      <path
        d="M20 0H92L240 576H180ZM280 0H324L440 576H370ZM470 0H510L580 576H525Z"
        fill="#9fdcec"
        opacity=".035"
      />
      {level.map.flatMap((line, row) =>
        [...line].map((tile, col) => (
          <g
            key={tileKey(col, row)}
            onClick={() => moveTo(row, col)}
            className="abyss-tile"
          >
            <Tile
              tile={tile}
              row={row}
              col={col}
              collected={state.pearls.includes(tileKey(col, row))}
              open={open}
              hue={level.colors[2]}
            />
          </g>
        )),
      )}
      <g
        transform={`translate(${x} ${y}) rotate(${angles[state.heading]})`}
        className="abyss-submarine"
      >
        <ellipse rx="35" ry="30" fill="url(#abyss-light)" />
        <path d="M18-13 60-28 60 28 18 13Z" fill="#bde8e1" opacity=".08" />
        <path
          d="m-21-8-10-12-4 5 9 15-9 15 4 5 10-12"
          stroke="#aecee2"
          strokeWidth="3"
          fill="#6c849b"
          strokeLinejoin="round"
        />
        <path
          d="M-7-17v-13h10v8h12v5"
          stroke="#b2c5cd"
          fill="#b2c5cd"
          strokeLinejoin="round"
          strokeWidth="2"
        />
        <rect
          x="-25"
          y="-18"
          width="48"
          height="36"
          rx="18"
          fill="url(#abyss-hull)"
          stroke="#fff0c1"
          strokeWidth="2"
        />
        <rect x="-23" y="-3" width="10" height="6" rx="3" fill="#9c643b" />
        <circle
          cx="7"
          cy="0"
          r="10.5"
          fill="#163d5e"
          stroke="#e8f3e5"
          strokeWidth="2.5"
        />
        <circle cx="9" cy="-4" r="3.2" fill="#6bcee5" opacity=".85" />
        <circle cx="22" cy="0" r="3.3" fill="#e9ffff" />
        <path
          d="M-8 16h20l-5 6H-3Z"
          fill="#be7840"
          stroke="#edd0a1"
          strokeWidth="1.4"
        />
        <path
          d="M-34 2h-6m0-8-5-3"
          stroke="#83b8cf"
          strokeWidth="2"
          strokeLinecap="round"
          opacity=".8"
        />
      </g>
    </svg>
  );
}

export default function AbyssGame({ startLevel = 0, onProgress, onRestart }) {
  const [state, dispatch] = useReducer(reducer, startLevel, createState);
  const progressSent = useRef("");
  const level = levels[state.stage];
  const needed = pearlCount(state.stage);
  const allPearls = state.pearls.length === needed;
  const completed = state.status === "cleared" || state.status === "won";

  useEffect(() => {
    function onKeyDown(event) {
      if (["INPUT", "SELECT", "TEXTAREA"].includes(event.target?.tagName))
        return;
      const key = event.key.toLowerCase();
      if (keyDirections[key]) {
        event.preventDefault();
        dispatch({ type: "move", direction: keyDirections[key] });
      } else if ((key === "p" || key === "escape") && !event.repeat) {
        event.preventDefault();
        dispatch({ type: "pause" });
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const record = progressRecord(state);
    const stamp = `${state.stage}:${state.attempt}`;
    if (record && progressSent.current !== stamp) {
      progressSent.current = stamp;
      onProgress?.(record);
    }
  }, [state, onProgress]);

  const overlay = state.status !== "playing";
  return (
    <section
      className="abyss-game"
      style={{ "--abyss-accent": level.colors[2] }}
    >
      <header className="abyss-header">
        <div>
          <span className="abyss-kicker">
            DIVE {state.stage + 1} / {levels.length}
          </span>
          <h2>{level.name}</h2>
          <p>{level.subtitle}</p>
        </div>
        <div className="abyss-stats">
          <div className="abyss-stat abyss-oxygen">
            <span>
              OXYGEN{" "}
              <strong>
                {state.oxygen}/{level.oxygen}
              </strong>
            </span>
            <div
              className="abyss-meter"
              role="progressbar"
              aria-label="Oxygen"
              aria-valuemin={0}
              aria-valuemax={level.oxygen}
              aria-valuenow={state.oxygen}
            >
              <i
                className={state.oxygen <= 10 ? "abyss-low" : ""}
                style={{ width: `${(state.oxygen / level.oxygen) * 100}%` }}
              />
            </div>
          </div>
          <div className="abyss-stat">
            <span>
              PEARLS{" "}
              <strong>
                {state.pearls.length}/{needed}
              </strong>
            </span>
            <small>{allPearls ? "Exit unlocked" : "Find them all"}</small>
          </div>
          <div className="abyss-stat">
            <span>
              SCORE <strong>{score(state)}</strong>
            </span>
            <small>Retries {state.retries}</small>
          </div>
        </div>
      </header>
      <div className="abyss-map-wrap">
        <Board
          state={state}
          level={level}
          open={allPearls}
          dispatch={dispatch}
        />
        {overlay && (
          <div className="abyss-overlay">
            <div className="abyss-dialog">
              <span className="abyss-kicker">
                {state.status === "paused"
                  ? "ON HOLD"
                  : completed
                    ? "TREASURE RECOVERED"
                    : "DIVE ENDED"}
              </span>
              <h3>
                {state.status === "paused"
                  ? "Dive paused"
                  : state.status === "failed"
                    ? "Out of oxygen"
                    : state.status === "won"
                      ? "Abyss conquered!"
                      : "Expedition complete!"}
              </h3>
              <p>
                {state.status === "paused"
                  ? "The submarine will stay here until you resume."
                  : state.message}
              </p>
              {completed && (
                <strong className="abyss-win-score">
                  {score(state)} points
                </strong>
              )}
              <button
                className="abyss-primary"
                onClick={() => {
                  if (state.status === "paused") dispatch({ type: "pause" });
                  else if (state.status === "cleared")
                    dispatch({ type: "next" });
                  else if (state.status === "won") {
                    if (onRestart) onRestart();
                    else dispatch({ type: "retry" });
                  } else dispatch({ type: "retry" });
                }}
              >
                {state.status === "paused"
                  ? "Resume dive"
                  : state.status === "cleared"
                    ? "Next dive →"
                    : state.status === "won"
                      ? "New expedition"
                      : "Retry dive"}
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="abyss-message" aria-live="polite">
        {state.message}
      </div>
      <div className="abyss-control-bar">
        <div className="abyss-legend">
          <span>
            <i className="abyss-legend-pearl" /> Luminous pearl
          </span>
          <span>
            <i className="abyss-legend-dock" /> Oxygen dock
          </span>
          <span>
            <i className="abyss-legend-vent" /> Thermal vent: −4 O₂
          </span>
          <span>
            <i className="abyss-legend-exit" /> Exit
          </span>
        </div>
        <div
          className="abyss-directions"
          aria-label="Submarine direction controls"
        >
          {["up", "left", "down", "right"].map((direction) => (
            <button
              key={direction}
              className={`abyss-direction abyss-direction-${direction}`}
              aria-label={labels[direction]}
              disabled={overlay}
              onClick={() => dispatch({ type: "move", direction })}
            >
              {glyphs[direction]}
            </button>
          ))}
        </div>
        <div className="abyss-utilities">
          <button
            className="abyss-secondary"
            disabled={state.status !== "playing" && state.status !== "paused"}
            aria-label={
              state.status === "paused" ? "Resume game" : "Pause game"
            }
            onClick={() => dispatch({ type: "pause" })}
          >
            {state.status === "paused" ? "▶ Resume" : "Ⅱ Pause"}
          </button>
          <button
            className="abyss-secondary"
            onClick={() => dispatch({ type: "retry" })}
          >
            ↻ Retry dive
          </button>
        </div>
      </div>
      <p className="abyss-controls-tip">
        Keyboard: arrow keys or W A S D to steer · P / Esc to pause. On
        touchscreens, use the directional buttons or tap a neighbouring tile.
        Oxygen is spent on successful moves only; docks restore it completely.
      </p>
    </section>
  );
}
