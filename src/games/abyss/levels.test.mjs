import { test } from "node:test";
import assert from "node:assert/strict";
import {
  levels,
  pearlCount,
  createState,
  move,
  progressRecord,
  reducer,
  MAX_SCORE,
  tileKey,
} from "./levels.js";

const steps = ["up", "down", "left", "right"];

test("every dive is rectangular, fully sealed, contains a unique start and exit", () => {
  for (let i = 0; i < levels.length; i++) {
    const map = levels[i].map;
    assert.ok(
      map.every(
        (row) =>
          row.length === map[0].length &&
          row.startsWith("#") &&
          row.endsWith("#"),
      ),
    );
    assert.ok([...map[0], ...map.at(-1)].every((tile) => tile === "#"));
    assert.equal(map.join("").split("S").length - 1, 1);
    assert.equal(map.join("").split("E").length - 1, 1);
    assert.ok(pearlCount(i) >= 4);
  }
});

test("walls are impassable and do not just drain oxygen", () => {
  const start = createState(0);
  const end = move(start, "up");
  assert.equal(end.x, start.x);
  assert.equal(end.y, start.y);
  assert.equal(end.oxygen, start.oxygen);
});

test("pause freezes movement and retry restores a fresh dive", () => {
  const start = createState(0);
  const paused = reducer(start, { type: "pause" });
  assert.equal(move(paused, "right"), paused);
  const retried = reducer(paused, { type: "retry" });
  assert.equal(retried.status, "playing");
  assert.equal(retried.oxygen, levels[0].oxygen);
  assert.equal(retried.retries, 1);
});

test("hazards, docks, pearls and sealed exit correctly update the state", () => {
  const base = createState(0);
  const hazard = move({ ...base, x: 5, y: 7, oxygen: 10 }, "right");
  assert.equal(hazard.oxygen, 6);
  const dock = move({ ...base, x: 3, y: 5, oxygen: 2 }, "right");
  assert.equal(dock.oxygen, levels[0].oxygen);
  assert.equal(
    move({ ...base, x: 5, y: 7, oxygen: 2 }, "right").status,
    "failed",
  );
  const pearl = move({ ...base, x: 3, y: 1 }, "right");
  assert.equal(pearl.pearls.length, 1);
  assert.equal(move(move(pearl, "left"), "right").pearls.length, 1);
  const exit = move({ ...base, x: 9, y: 7 }, "right");
  assert.equal(exit.status, "playing");
  assert.equal(progressRecord(exit), null);
});

function solve(stage, scoreBefore) {
  // Explore all legal input sequences, pruning states that have less oxygen
  // at the same location and same collected-pearl set.
  let queue = [createState(stage, scoreBefore)];
  const seen = new Map();
  for (let i = 0; i < queue.length; i++) {
    const state = queue[i];
    if (state.status === "won" || state.status === "cleared") return state;
    for (const dir of steps) {
      const next = move(state, dir);
      if (
        next.status === "failed" ||
        (next.x === state.x && next.y === state.y)
      )
        continue;
      const key =
        tileKey(next.x, next.y) + ";" + [...next.pearls].sort().join("|");
      if ((seen.get(key) ?? -1) >= next.oxygen) continue;
      seen.set(key, next.oxygen);
      queue.push(next);
    }
  }
  throw new Error("No solution found for dive " + (stage + 1));
}

test("all three maps can be completed with legal moves within oxygen budgets", () => {
  let total = 0;
  for (let i = 0; i < levels.length; i++) {
    const done = solve(i, total);
    const record = progressRecord(done);
    assert.equal(done.pearls.length, pearlCount(i));
    assert.equal(record.highest_level, i + 1);
    assert.equal(record.completed, i === 2);
    assert.ok(record.best_score > total && record.best_score <= MAX_SCORE);
    total = record.best_score;
    if (i < levels.length - 1) {
      const next = reducer(done, { type: "next" });
      assert.equal(next.stage, i + 1);
      assert.equal(next.scoreBefore, total);
    }
  }
});
