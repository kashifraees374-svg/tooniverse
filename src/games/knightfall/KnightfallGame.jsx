import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Heart,
  Maximize,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Swords,
  Trophy,
  Zap,
} from "lucide-react";
import {
  WIDTH,
  HEIGHT,
  HERO_HEALTH,
  DODGE_COOLDOWN,
  stages,
  createBattle,
  stepBattle,
  progressRecord,
} from "./battle.js";
import { drawBattle, makeArena } from "./render.js";
import "./knightfall.css";

const ACTIONS = ["left", "right", "up", "down", "attack", "dodge"];
const emptyInput = () => Object.fromEntries(ACTIONS.map((key) => [key, false]));
const keyboard = {
  arrowleft: "left",
  a: "left",
  arrowright: "right",
  d: "right",
  arrowup: "up",
  w: "up",
  arrowdown: "down",
  s: "down",
  " ": "attack",
  j: "attack",
  shift: "dodge",
  k: "dodge",
};

function snapshot(battle) {
  return {
    index: battle.index,
    hp: battle.hero.hp,
    score: battle.score,
    defeated: battle.defeated,
    total: battle.enemies.length,
    dodge: Math.ceil(battle.hero.dodgeCd * 10) / 10,
    status: battle.status,
  };
}
function clearInput(input, pulse) {
  for (const action of ACTIONS) {
    input.current[action] = false;
    pulse.current[action] = false;
  }
}

export default function KnightfallGame({
  startLevel = 0,
  onProgress,
  onRestart,
}) {
  const canvas = useRef(null);
  const frame = useRef(null);
  const battle = useRef(null);
  const arena = useRef(null);
  const input = useRef(emptyInput());
  const pulse = useRef(emptyInput());
  const pausedRef = useRef(false);
  const sent = useRef(false);
  const progress = useRef(onProgress);
  const [state, setState] = useState(() => snapshot(createBattle(startLevel)));
  const [paused, setPaused] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    progress.current = onProgress;
  }, [onProgress]);

  const reset = useCallback((level, scoreBefore = 0) => {
    battle.current = createBattle(level, scoreBefore);
    arena.current = makeArena(level);
    sent.current = false;
    pausedRef.current = false;
    clearInput(input, pulse);
    setPaused(false);
    setError("");
    setState(snapshot(battle.current));
    const ctx = canvas.current?.getContext("2d");
    if (ctx) drawBattle(ctx, battle.current, arena.current);
  }, []);

  const togglePause = useCallback(() => {
    if (!battle.current || battle.current.status !== "playing") return;
    pausedRef.current = !pausedRef.current;
    clearInput(input, pulse);
    setPaused(pausedRef.current);
  }, []);

  useEffect(() => {
    const surface = canvas.current;
    const ctx = surface?.getContext("2d");
    if (!ctx) {
      const id = requestAnimationFrame(() =>
        setError("This browser does not support canvas rendering."),
      );
      return () => cancelAnimationFrame(id);
    }
    battle.current = createBattle(startLevel);
    arena.current = makeArena(startLevel);
    sent.current = false;
    let handle = 0,
      last = 0,
      refreshed = 0,
      previousStatus = "";
    function animate(now) {
      const active = battle.current;
      if (active && !pausedRef.current && active.status === "playing") {
        const delta = last ? Math.min((now - last) / 1000, 0.04) : 0;
        const controls = Object.fromEntries(
          ACTIONS.map((key) => [key, input.current[key] || pulse.current[key]]),
        );
        stepBattle(active, controls, delta);
        for (const action of ACTIONS) pulse.current[action] = false;
      }
      last = now;
      if (active) {
        if (
          (!pausedRef.current && active.status === "playing") ||
          previousStatus !== active.status
        )
          drawBattle(ctx, active, arena.current);
        if (
          (!pausedRef.current &&
            active.status === "playing" &&
            now - refreshed > 90) ||
          previousStatus !== active.status
        ) {
          setState((old) => {
            const next = snapshot(active);
            return Object.keys(next).every((key) => old[key] === next[key])
              ? old
              : next;
          });
          refreshed = now;
          previousStatus = active.status;
        }
        const record = progressRecord(active);
        if (record && !sent.current) {
          sent.current = true;
          progress.current?.(record);
        }
      }
      handle = requestAnimationFrame(animate);
    }
    const keydown = (event) => {
      if (event.target?.matches("input, select, textarea, [contenteditable]"))
        return;
      const key = event.key.toLowerCase();
      if ((key === "escape" || key === "p") && !event.repeat) {
        event.preventDefault();
        togglePause();
        return;
      }
      const action = keyboard[key];
      if (!action) return;
      // The controls remain accessible to Enter/Space on a focused touch button.
      if (key === " " && event.target?.matches("button")) return;
      event.preventDefault();
      input.current[action] = true;
      if (!event.repeat) pulse.current[action] = true;
    };
    const keyup = (event) => {
      const action = keyboard[event.key.toLowerCase()];
      if (action) input.current[action] = false;
    };
    const release = () => clearInput(input, pulse);
    const hide = () => {
      release();
      if (
        document.hidden &&
        !pausedRef.current &&
        battle.current?.status === "playing"
      )
        togglePause();
    };
    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", keyup);
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", hide);
    handle = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(handle);
      release();
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [startLevel, togglePause]);

  function retry() {
    if (battle.current) reset(battle.current.index, battle.current.scoreBefore);
  }
  function next() {
    if (battle.current?.status === "cleared")
      reset(battle.current.index + 1, battle.current.score);
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (frame.current?.requestFullscreen)
        await frame.current.requestFullscreen();
    } catch {
      /* Gameplay always remains available inline. */
    }
  }
  function bind(action) {
    return {
      onPointerDown(event) {
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        input.current[action] = true;
        pulse.current[action] = true;
      },
      onPointerUp() {
        input.current[action] = false;
      },
      onPointerCancel() {
        input.current[action] = false;
        pulse.current[action] = false;
      },
      onLostPointerCapture() {
        input.current[action] = false;
      },
      onKeyDown(event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          input.current[action] = true;
          pulse.current[action] = true;
        }
      },
      onKeyUp(event) {
        if (event.key === "Enter" || event.key === " ")
          input.current[action] = false;
      },
      onClick(event) {
        if (event.detail === 0) pulse.current[action] = true;
      },
    };
  }
  const stage = stages[state.index];
  const playing = state.status === "playing" && !paused && !error;
  const overlay = paused || state.status !== "playing" || error;
  return (
    <div
      className="knightfall"
      data-level={state.index + 1}
      data-state={paused ? "paused" : state.status}
      data-score={state.score}
      data-enemies={state.total - state.defeated}
    >
      <div className="game-toolbar knightfall-toolbar">
        <div>
          <h2 className="text-xl font-bold">
            {stage.name}{" "}
            <span className="purple">· Arena {state.index + 1}/3</span>
          </h2>
          <small>{stage.subtitle}</small>
        </div>
        <div className="knightfall-hud">
          <span
            className="knightfall-health"
            role="meter"
            aria-label="Knight health"
            aria-valuemin={0}
            aria-valuemax={HERO_HEALTH}
            aria-valuenow={state.hp}
          >
            <Heart size={16} />{" "}
            <span className="knightfall-health-track">
              <span style={{ width: state.hp + "%" }} />
            </span>
            <b>{state.hp}</b>
          </span>
          <span>
            <Swords size={16} /> {state.defeated}/{state.total}
          </span>
          <span>
            <Trophy size={16} /> {state.score}
          </span>
        </div>
      </div>
      <div className="game-frame knightfall-frame" ref={frame}>
        <div className="relative">
          <div className="game-canvas knightfall-canvas">
            <canvas
              ref={canvas}
              width={WIDTH}
              height={HEIGHT}
              aria-label="Knightfall arena game canvas"
            />
          </div>
          {overlay && (
            <div
              className="knightfall-overlay"
              role="status"
              aria-live="polite"
            >
              <div className="knightfall-modal">
                {state.status === "lost" || error ? (
                  <ShieldCheck size={35} />
                ) : (
                  <Trophy size={35} />
                )}
                <h3>
                  {error
                    ? "Game unavailable"
                    : paused
                      ? "Combat paused"
                      : state.status === "lost"
                        ? "Your knight has fallen"
                        : state.status === "won"
                          ? "The regent is defeated!"
                          : "Arena cleared!"}
                </h3>
                <p>
                  {error ||
                    (paused
                      ? "Take a moment. Your foes will wait."
                      : state.status === "lost"
                        ? "Retry this arena. Watch the red warning circles and dodge before a strike lands."
                        : state.status === "won"
                          ? "All three arenas conquered. Your victory has been recorded."
                          : "The path opens to the next court. Your progress is saved.")}
                </p>
                <button
                  className="button primary"
                  onClick={
                    error
                      ? onRestart
                      : paused
                        ? togglePause
                        : state.status === "lost"
                          ? retry
                          : state.status === "won"
                            ? onRestart
                            : next
                  }
                >
                  {error
                    ? "Try again"
                    : paused
                      ? "Resume"
                      : state.status === "lost"
                        ? "Retry arena"
                        : state.status === "won"
                          ? "Play again"
                          : "Next arena"}
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="game-controls knightfall-controls">
          <div className="knightfall-move">
            <button
              className="touch-btn"
              aria-label="Move up"
              disabled={!playing}
              {...bind("up")}
            >
              <ArrowUp size={22} />
            </button>
            <button
              className="touch-btn"
              aria-label="Move left"
              disabled={!playing}
              {...bind("left")}
            >
              <ArrowLeft size={22} />
            </button>
            <button
              className="touch-btn"
              aria-label="Move down"
              disabled={!playing}
              {...bind("down")}
            >
              <ArrowDown size={22} />
            </button>
            <button
              className="touch-btn"
              aria-label="Move right"
              disabled={!playing}
              {...bind("right")}
            >
              <ArrowRight size={22} />
            </button>
          </div>
          <div className="knightfall-actions">
            <button
              className="touch-btn knightfall-strike"
              aria-label="Slash"
              disabled={!playing}
              {...bind("attack")}
            >
              <Swords size={20} /> Slash
            </button>
            <button
              className="touch-btn knightfall-dodge"
              aria-label="Dodge"
              disabled={!playing}
              {...bind("dodge")}
            >
              <Zap size={20} />{" "}
              {state.dodge > 0 ? state.dodge.toFixed(1) + "s" : "Dodge"}
              <span
                style={{
                  width: (1 - state.dodge / DODGE_COOLDOWN) * 100 + "%",
                }}
              />
            </button>
          </div>
          <div className="knightfall-system">
            <button
              className="button secondary"
              aria-label={paused ? "Resume game" : "Pause game"}
              onClick={togglePause}
              disabled={state.status !== "playing"}
            >
              {paused ? <Play size={18} /> : <Pause size={18} />}
            </button>
            <button
              className="button secondary"
              aria-label="Restart level"
              onClick={retry}
            >
              <RotateCcw size={18} />
            </button>
            <button
              className="button secondary"
              aria-label="Fullscreen"
              onClick={fullscreen}
            >
              <Maximize size={18} />
            </button>
          </div>
        </div>
      </div>
      <div className="game-help">
        <span>
          Move: WASD / arrows · Slash: Space / J · Dodge: Shift / K · Pause: P
        </span>
        <span>Hold Slash to attack repeatedly. Dodge red warning circles.</span>
      </div>
    </div>
  );
}
