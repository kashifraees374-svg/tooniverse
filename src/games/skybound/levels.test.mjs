import { test } from "node:test";
import assert from "node:assert/strict";
import {
  levels,
  PLAYER_SPEED,
  JUMP_SPEED,
  GRAVITY,
  totalShards,
  progressRecord,
} from "./levels.js";
test("three complete, reachable levels with portal and shards", () => {
  assert.equal(levels.length, 3);
  assert.equal(totalShards, 21);
  for (const level of levels) {
    for (let i = 1; i < level.platforms.length; i++) {
      const [x, top, w] = level.platforms[i - 1],
        [nextX, nextTop] = level.platforms[i];
      const gap = nextX - (x + w),
        delta = nextTop - top;
      const disc = JUMP_SPEED ** 2 + 2 * GRAVITY * delta;
      assert.ok(disc > 0);
      const landingTime = (JUMP_SPEED + Math.sqrt(disc)) / GRAVITY;
      assert.ok(
        gap >= 0 && gap + 44 < PLAYER_SPEED * landingTime,
        "Platform gap must be reachable",
      );
    }
    for (const [x, y] of level.shards)
      assert.ok(
        level.platforms.some(
          ([px, py, w]) => x > px && x < px + w && y < py && py - y < 65,
        ),
      );
    const [portalX, portalY] = level.portal;
    const [x, y, w] = level.platforms.at(-1);
    assert.ok(portalX > x && portalX < x + w && portalY < y);
  }
});
test("only final level marks an adventure complete", () => {
  assert.deepEqual(progressRecord(0, 600), {
    highest_level: 1,
    best_score: 600,
    completed: false,
  });
  assert.deepEqual(progressRecord(2, 2100), {
    highest_level: 3,
    best_score: 2100,
    completed: true,
  });
});
