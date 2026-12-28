import { useEffect, useRef, useState, useCallback } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Pause,
  Play,
  RotateCcw,
  Maximize,
  Trophy,
  Diamond,
} from "lucide-react";
import { createSkyboundGame } from "./engine";
import { levels } from "./levels";
export default function SkyboundGame({
  startLevel = 0,
  onProgress,
  onRestart,
}) {
  const host = useRef(null),
    frame = useRef(null),
    instance = useRef(null),
    input = useRef({ left: false, right: false, jump: false }),
    onProgressRef = useRef(onProgress);
  const [state, setState] = useState({
      level: startLevel + 1,
      name: levels[startLevel].name,
      collected: 0,
      total: levels[startLevel].shards.length,
      score: 0,
      deaths: 0,
      status: "loading",
    }),
    [paused, setPaused] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    onProgressRef.current = onProgress;
  }, [onProgress]);
  useEffect(() => {
    const controls = input.current;
    let active = true;
    const start = requestAnimationFrame(() => {
      try {
        instance.current = createSkyboundGame(host.current, {
          input: controls,
          startLevel,
          onState: (s) => {
            if (active) setState(s);
          },
          onProgress: (r) => {
            if (active) onProgressRef.current(r);
          },
        });
      } catch (e) {
        if (active)
          setError(
            "Could not launch the game. Refresh the page or try another browser. " +
              e.message,
          );
      }
    });
    const release = () => {
      controls.left = false;
      controls.right = false;
      controls.jump = false;
    };
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", release);
    return () => {
      active = false;
      cancelAnimationFrame(start);
      release();
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", release);
      instance.current?.game.destroy(true);
      instance.current = null;
    };
  }, [startLevel]);
  const bind = (name) => ({
    onPointerDown: (e) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      input.current[name] = true;
    },
    onPointerUp: () => {
      input.current[name] = false;
    },
    onPointerCancel: () => {
      input.current[name] = false;
    },
    onLostPointerCapture: () => {
      input.current[name] = false;
    },
    onKeyDown: (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        input.current[name] = true;
      }
    },
    onKeyUp: () => {
      input.current[name] = false;
    },
  });
  const togglePause = useCallback(() => {
    const engine = instance.current;
    if (!engine || state.status !== "playing") return;
    input.current.left = input.current.right = input.current.jump = false;
    if (paused) {
      engine.game.scene.resume("skybound");
      setPaused(false);
    } else {
      engine.game.scene.pause("skybound");
      setPaused(true);
    }
  }, [paused, state.status]);
  function restart() {
    if (!instance.current || state.status === "loading") return;
    if (paused) {
      instance.current.game.scene.resume("skybound");
      setPaused(false);
    }
    instance.current.scene.restartLevel();
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (frame.current.requestFullscreen)
        await frame.current.requestFullscreen();
    } catch {
      setError("Fullscreen is not available in this browser.");
    }
  }
  return (
    <>
      <div className="game-toolbar">
        <div>
          <h2 className="text-xl font-bold">
            {state.name} <span className="purple">· Level {state.level}/3</span>
          </h2>
          <small>{levels[state.level - 1]?.subtitle}</small>
        </div>
        <div
          className="flex gap-4 text-sm font-semibold flex-wrap"
          aria-live="polite"
        >
          <span className="text-amber-300 flex gap-1 items-center">
            <Diamond size={17} /> {state.collected}/{state.total} shards
          </span>
          <span>Score {state.score}</span>
          <span>Retries {state.deaths}</span>
        </div>
      </div>
      <div className="game-frame" ref={frame}>
        <div className="relative">
          <div
            className="game-canvas"
            ref={host}
            aria-label="Skybound Islands game canvas"
          />
          {state.status === "loading" && !error && (
            <div className="absolute inset-0 grid place-items-center bg-[#111325]">
              <p>Preparing your adventure…</p>
            </div>
          )}
          {(paused ||
            state.status === "cleared" ||
            state.status === "won" ||
            error) && (
            <div className="absolute inset-0 grid place-items-center bg-black/65 backdrop-blur-sm p-4">
              <div className="bg-[#171629] rounded-2xl border border-white/20 p-5 text-center max-w-sm">
                <Trophy className="mx-auto text-amber-300 mb-3" size={34} />
                <h2 className="text-xl">
                  {error
                    ? "Game unavailable"
                    : paused
                      ? "Paused"
                      : state.status === "won"
                        ? "The sky gates are open!"
                        : "Island cleared!"}
                </h2>
                <p className="text-sm my-4">
                  {error ||
                    (paused
                      ? "Take a breath. Resume when you’re ready."
                      : state.status === "won"
                        ? "All three levels completed. Congratulations, explorer!"
                        : "Every shard found. The next island awaits.")}
                </p>
                <button
                  className="button primary"
                  onClick={
                    error || state.status === "won"
                      ? onRestart
                      : paused
                        ? togglePause
                        : () => instance.current?.scene.nextLevel()
                  }
                >
                  {error || state.status === "won"
                    ? "Play again"
                    : paused
                      ? "Resume"
                      : "Next island"}
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="game-controls">
          <div>
            <button
              aria-label="Move left"
              className="touch-btn"
              {...bind("left")}
            >
              <ArrowLeft size={24} />
            </button>
            <button
              aria-label="Move right"
              className="touch-btn"
              {...bind("right")}
            >
              <ArrowRight size={24} />
            </button>
            <button aria-label="Jump" className="touch-btn" {...bind("jump")}>
              <ArrowUp size={24} />
              Jump
            </button>
          </div>
          <div>
            <button
              className="button secondary"
              aria-label={paused ? "Resume game" : "Pause game"}
              onClick={togglePause}
              disabled={state.status !== "playing"}
            >
              {paused ? <Play size={19} /> : <Pause size={19} />}
            </button>
            <button
              className="button secondary"
              aria-label="Restart level"
              onClick={restart}
              disabled={state.status === "loading"}
            >
              <RotateCcw size={19} />
            </button>
            <button
              className="button secondary"
              aria-label="Fullscreen"
              onClick={fullscreen}
            >
              <Maximize size={19} />
            </button>
          </div>
        </div>
      </div>
      <div className="game-help">
        <span>Keyboard: A / D or ← → to move · Space / W / ↑ to jump.</span>
        <span>Collect every shard to unlock the portal. No lives limit.</span>
      </div>
    </>
  );
}
