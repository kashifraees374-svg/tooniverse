import { test } from "node:test";
import assert from "node:assert/strict";
import { boards, stageNames, maxScore, MAX_STAGE_SCORE } from "./boards.js";
import {
  cellKey,
  initialOrientations,
  solutionOrientations,
  rotateMirror,
  traceBeam,
  minimumMoves,
  stageScore,
  progressRecord,
  findHint,
} from "./rules.js";

test("three progressively harder boards have distinct legal tiles and full verified solutions", () => {
  assert.equal(boards.length, 3);
  assert.equal(new Set(stageNames).size, 3);
  for (let i = 0; i < boards.length; i++) {
    const b = boards[i];
    const objects = [b.source, b.goal, ...b.crystals, ...b.walls, ...b.mirrors];
    assert.equal(
      new Set(objects.map(({ x, y }) => cellKey(x, y))).size,
      objects.length,
      "tiles cannot overlap",
    );
    for (const { x, y } of objects)
      assert.ok(x >= 0 && x < b.cols && y >= 0 && y < b.rows);
    assert.equal(traceBeam(b, initialOrientations(b)).solved, false);
    const trace = traceBeam(b, solutionOrientations(b));
    assert.equal(trace.solved, true, b.name);
    assert.equal(trace.lit.size, b.crystals.length);
    assert.equal(trace.end, "goal");
    if (i) {
      assert.ok(b.crystals.length > boards[i - 1].crystals.length);
      assert.ok(minimumMoves(b) > minimumMoves(boards[i - 1]));
    }
  }
});

test("all levels can be solved using only ordinary mirror rotations; no decoy is required", () => {
  for (const b of boards) {
    let state = initialOrientations(b);
    let steps = 0;
    while (!traceBeam(b, state).solved) {
      const hint = findHint(b, state);
      assert.ok(hint);
      state = rotateMirror(state, hint.x, hint.y);
      assert.equal(state[cellKey(hint.x, hint.y)], hint.orientation);
      steps++;
      assert.ok(steps <= b.mirrors.length);
    }
    assert.equal(steps, minimumMoves(b));
    assert.equal(stageScore(b, steps, 0), MAX_STAGE_SCORE);
  }
});

test("reflection, walls, cycles, and invalid rotations terminate safely", () => {
  const b = {
    cols: 3,
    rows: 3,
    source: { x: 0, y: 1, direction: "E" },
    goal: { x: 2, y: 2 },
    crystals: [],
    walls: [],
    mirrors: [],
  };
  const state = { "1,1": "/" };
  assert.equal(traceBeam(b, state).end, "edge");
  assert.equal(rotateMirror(state, 0, 0), state);
  assert.deepEqual(rotateMirror(rotateMirror(state, 1, 1), 1, 1), state);
  assert.equal(traceBeam({ ...b, walls: [{ x: 1, y: 1 }] }, state).end, "wall");
  const returning = {
    ...b,
    source: { x: 0, y: 1, direction: "E" },
    goal: { x: 2, y: 2 },
  };
  assert.equal(
    traceBeam(returning, { "1,1": "/", "1,0": "\\", "0,0": "/" }).end,
    "loop",
  );
});

test("score remains bounded and only the last level completes the game", () => {
  const b = boards[0];
  assert.equal(maxScore, 3000);
  assert.equal(stageScore(b, 0, 0), 1000);
  assert.ok(stageScore(b, 1000, 1000) >= 100);
  assert.ok(stageScore(b, minimumMoves(b) + 1, 1) < 1000);
  assert.deepEqual(progressRecord(1, 1500), {
    highest_level: 2,
    best_score: 1500,
    completed: false,
  });
  assert.deepEqual(progressRecord(2, 9000), {
    highest_level: 3,
    best_score: 3000,
    completed: true,
  });
});
