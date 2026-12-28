import { useEffect, useRef, useState } from "react";
import { tracks, MAX_SHIELD } from "./tracks.js";
import {
  advanceRace,
  createRace,
  progressRecord,
  setPaused,
  startRace,
} from "./rules.js";
import { canvasSize, renderRace } from "./render.js";
import "./starforge.css";

const emptyInput = () => ({
  left: false,
  right: false,
  accelerate: false,
  brake: false,
  boost: false,
});
const keyBindings = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "accelerate",
  KeyW: "accelerate",
  ArrowDown: "brake",
  KeyS: "brake",
  Space: "boost",
  ShiftLeft: "boost",
  ShiftRight: "boost",
};
function snapshot(race) {
  return {
    level: race.level,
    status: race.status,
    track: race.track.name,
    subtitle: race.track.subtitle,
    distance: race.distance,
    length: race.track.length,
    lane: race.lane,
    remaining: Math.max(0, race.track.timeLimit - race.elapsed),
    speed: race.speed,
    shield: race.shield,
    boost: race.boost,
    hits: race.hits,
    cells: race.collected,
    score: race.score,
    message: race.message,
    previousScore: race.previousScore,
  };
}
function meters(value) {
  return Math.round(value).toLocaleString("en-US");
}
function formatTime(value) {
  return value.toFixed(1);
}
function Meter({ label, value, color, title }) {
  return (
    <div className="sf-meter" aria-label={label + ": " + title}>
      <div className="sf-meter-heading">
        <span>{label}</span>
        <strong>{title}</strong>
      </div>
      <div className="sf-meter-track">
        <div
          className="sf-meter-fill"
          style={{
            width: Math.max(0, Math.min(100, value)) + "%",
            background: color,
          }}
        />
      </div>
    </div>
  );
}
export default function StarforgeGame({
  startLevel = 0,
  onProgress,
  onRestart,
}) {
  const canvasRef = useRef(null);
  const raceRef = useRef(createRace(startLevel));
  const controlsRef = useRef(emptyInput());
  const keyboardRef = useRef(new Set());
  const progressRef = useRef(onProgress);
  const [view, setView] = useState(() => snapshot(createRace(startLevel)));
  useEffect(() => {
    progressRef.current = onProgress;
  }, [onProgress]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    let frame = 0;
    let lastFrame = 0;
    let lastSnapshot = 0;
    let stopped = false;
    const controls = controlsRef.current;
    const updateControls = () => {
      for (const [key, action] of Object.entries(keyBindings)) {
        if (keyboardRef.current.has(key)) controls[action] = true;
      }
    };
    const clearControls = () => {
      keyboardRef.current.clear();
      Object.assign(controls, emptyInput());
    };
    const keyDown = (event) => {
      if (
        event.target instanceof HTMLElement &&
        (["SELECT", "INPUT", "TEXTAREA"].includes(event.target.tagName) ||
          event.target.isContentEditable)
      )
        return;
      const race = raceRef.current;
      const action = keyBindings[event.code];
      if (action) {
        event.preventDefault();
        keyboardRef.current.add(event.code);
        controls[action] = true;
      } else if (
        (event.code === "Escape" || event.code === "KeyP") &&
        !event.repeat
      ) {
        if (race.status === "racing" || race.status === "paused") {
          event.preventDefault();
          setPaused(race, race.status === "racing");
          clearControls();
          setView(snapshot(race));
        }
      } else if (
        event.code === "Enter" &&
        race.status === "ready" &&
        !event.repeat
      ) {
        event.preventDefault();
        startRace(race);
        setView(snapshot(race));
      }
    };
    const keyUp = (event) => {
      const action = keyBindings[event.code];
      if (!action) return;
      event.preventDefault();
      keyboardRef.current.delete(event.code);
      controls[action] = Object.entries(keyBindings).some(
        ([key, value]) => value === action && keyboardRef.current.has(key),
      );
    };
    const blur = () => {
      clearControls();
      if (raceRef.current.status === "racing") {
        setPaused(raceRef.current, true);
        setView(snapshot(raceRef.current));
      }
    };
    const visibility = () => {
      if (document.hidden) blur();
    };
    const loop = (now) => {
      if (stopped) return;
      const race = raceRef.current;
      if (lastFrame === 0) lastFrame = now;
      const elapsed = Math.max(0, Math.min(0.12, (now - lastFrame) / 1000));
      lastFrame = now;
      updateControls();
      const before = race.status;
      // Small simulation steps ensure that fast movement never skips collision checks.
      for (let remaining = elapsed; remaining > 0.0001; remaining -= 0.02) {
        advanceRace(race, controls, Math.min(0.02, remaining));
      }
      renderRace(ctx, race, controls);
      if (now - lastSnapshot >= 80 || before !== race.status) {
        setView(snapshot(race));
        lastSnapshot = now;
      }
      if (before === "racing" && race.status === "finished") {
        const record = progressRecord(race);
        if (record) progressRef.current?.(record);
        clearControls();
      }
      if (before === "racing" && race.status === "failed") clearControls();
      frame = requestAnimationFrame(loop);
    };
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", visibility);
    frame = requestAnimationFrame(loop);
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", visibility);
      clearControls();
    };
  }, []);
  function clearInput() {
    keyboardRef.current.clear();
    Object.assign(controlsRef.current, emptyInput());
  }
  function begin() {
    clearInput();
    startRace(raceRef.current);
    setView(snapshot(raceRef.current));
  }
  function retry() {
    const race = raceRef.current;
    clearInput();
    raceRef.current = createRace(race.level, race.previousScore);
    startRace(raceRef.current);
    setView(snapshot(raceRef.current));
  }
  function next() {
    const race = raceRef.current;
    if (race.status !== "finished" || race.level >= tracks.length - 1) return;
    clearInput();
    raceRef.current = createRace(race.level + 1, race.score);
    setView(snapshot(raceRef.current));
  }
  function pause() {
    const race = raceRef.current;
    clearInput();
    setPaused(race, race.status === "racing");
    setView(snapshot(race));
  }
  function resetTour() {
    clearInput();
    if (onRestart) onRestart();
    else {
      raceRef.current = createRace(0);
      setView(snapshot(raceRef.current));
    }
  }
  const bind = (action) => ({
    onPointerDown: (event) => {
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      controlsRef.current[action] = true;
    },
    onPointerUp: (event) => {
      if (event.currentTarget.hasPointerCapture(event.pointerId))
        event.currentTarget.releasePointerCapture(event.pointerId);
      controlsRef.current[action] = false;
    },
    onPointerCancel: () => {
      controlsRef.current[action] = false;
    },
    onLostPointerCapture: () => {
      controlsRef.current[action] = false;
    },
  });
  const isRacing = view.status === "racing";
  const overlay = view.status !== "racing";
  return (
    <section
      className="starforge-game"
      data-race-status={view.status}
      data-race-distance={view.distance.toFixed(1)}
      data-player-lane={view.lane.toFixed(3)}
      data-race-track={view.level}
      aria-label="Starforge Racer"
    >
      <div className="sf-header">
        <div>
          <div className="sf-sector">
            SECTOR {view.level + 1} / {tracks.length}
          </div>
          <h2>{view.track}</h2>
          <p>{view.subtitle}</p>
        </div>
        <div className="sf-header-actions">
          <button
            className="button secondary"
            type="button"
            onClick={pause}
            disabled={view.status !== "paused" && !isRacing}
          >
            {view.status === "paused" ? "Resume" : "Pause"}
          </button>
          <button className="button secondary" type="button" onClick={retry}>
            Restart track
          </button>
        </div>
      </div>
      <div className="sf-stats">
        <div className="sf-stat">
          <span>Speed</span>
          <strong>
            {Math.round(view.speed * 1.35)} <small>km/h</small>
          </strong>
        </div>
        <div className="sf-stat">
          <span>Time remaining</span>
          <strong className={view.remaining < 8 ? "sf-urgent" : ""}>
            {formatTime(view.remaining)}s
          </strong>
        </div>
        <div className="sf-stat">
          <span>Score</span>
          <strong>{meters(view.score)}</strong>
        </div>
        <div className="sf-stat">
          <span>Shield</span>
          <strong aria-label={view.shield + " shields remaining"}>
            {Array.from({ length: MAX_SHIELD }, (_, i) => (
              <span
                key={i}
                className={
                  i < view.shield ? "sf-shield-full" : "sf-shield-empty"
                }
              >
                ◆
              </span>
            ))}
          </strong>
        </div>
      </div>
      <div className="sf-meters">
        <Meter
          label="Race progress"
          value={(view.distance / view.length) * 100}
          color="#63e4d6"
          title={Math.floor((view.distance / view.length) * 100) + "%"}
        />
        <Meter
          label="Boost charge"
          value={view.boost}
          color="#b48bff"
          title={Math.round(view.boost) + "%"}
        />
      </div>
      <div className="sf-stage">
        <canvas
          ref={canvasRef}
          width={canvasSize.width}
          height={canvasSize.height}
          className="sf-canvas"
          aria-label="Starforge racing course with a steerable spaceship"
        />
        {overlay && (
          <div className="sf-overlay">
            <div className="sf-overlay-card">
              <div className="sf-overline">
                {view.status === "finished"
                  ? "RACE RESULTS"
                  : view.status === "failed"
                    ? "RACE ABORTED"
                    : view.status === "paused"
                      ? "PAUSED"
                      : "STARFORGE RACER"}
              </div>
              <h3>
                {view.status === "finished"
                  ? view.level === 2
                    ? "Champion of the stars!"
                    : "Track complete!"
                  : view.status === "failed"
                    ? "Mission incomplete"
                    : view.status === "paused"
                      ? "Race paused"
                      : "Ignite your engines"}
              </h3>
              <p>
                {view.status === "ready"
                  ? "Race to the finish gate before time runs out. Dodge debris and rival drones, collect energy cells, and boost down clear stretches."
                  : view.status === "paused"
                    ? "Your time and progress are safe while the race is paused."
                    : view.message}
              </p>
              {view.status === "finished" && (
                <div className="sf-result-line">
                  Track score{" "}
                  <strong>{meters(view.score - view.previousScore)}</strong> ·
                  Total {meters(view.score)} · {view.cells} energy cells
                </div>
              )}
              <div className="sf-overlay-actions">
                {view.status === "ready" && (
                  <button
                    className="button primary"
                    type="button"
                    onClick={begin}
                  >
                    Start race
                  </button>
                )}
                {view.status === "paused" && (
                  <button
                    className="button primary"
                    type="button"
                    onClick={pause}
                  >
                    Resume race
                  </button>
                )}
                {view.status === "failed" && (
                  <button
                    className="button primary"
                    type="button"
                    onClick={retry}
                  >
                    Try again
                  </button>
                )}
                {view.status === "finished" &&
                  (view.level < 2 ? (
                    <button
                      className="button primary"
                      type="button"
                      onClick={next}
                    >
                      Next track
                    </button>
                  ) : (
                    <button
                      className="button primary"
                      type="button"
                      onClick={resetTour}
                    >
                      New race tour
                    </button>
                  ))}
                {view.status !== "ready" && view.status !== "failed" && (
                  <button
                    className="button secondary"
                    type="button"
                    onClick={retry}
                  >
                    Retry this track
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="sf-notice" role="status">
        {view.message && isRacing
          ? view.message
          : "Stay on the clear racing line. A collision damages your shield and slows your ship."}
      </div>
      <div className="sf-controls" aria-label="Touch racing controls">
        <div className="sf-control-cluster">
          <button
            type="button"
            className="sf-control"
            aria-label="Steer left"
            disabled={!isRacing}
            {...bind("left")}
          >
            ◀<small>Left</small>
          </button>
          <button
            type="button"
            className="sf-control"
            aria-label="Steer right"
            disabled={!isRacing}
            {...bind("right")}
          >
            ▶<small>Right</small>
          </button>
        </div>
        <div className="sf-control-cluster sf-speed-controls">
          <button
            type="button"
            className="sf-control sf-brake"
            aria-label="Brake"
            disabled={!isRacing}
            {...bind("brake")}
          >
            ▼<small>Brake</small>
          </button>
          <button
            type="button"
            className="sf-control sf-throttle"
            aria-label="Accelerate"
            disabled={!isRacing}
            {...bind("accelerate")}
          >
            ▲<small>Drive</small>
          </button>
          <button
            type="button"
            className="sf-control sf-boost"
            aria-label="Boost"
            disabled={!isRacing}
            {...bind("boost")}
          >
            ϟ<small>Boost</small>
          </button>
        </div>
      </div>
      <p className="sf-key-help">
        <strong>Keyboard:</strong> Arrow keys or WASD to steer/accelerate/brake
        · Space or Shift to boost · P or Esc to pause. On mobile, hold the
        controls above and use multiple fingers to drive and steer.
      </p>
    </section>
  );
}
