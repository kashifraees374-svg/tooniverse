import test from "node:test";
import assert from "node:assert/strict";
import { tracks, maxPossibleScore, MAX_SPEED } from "./tracks.js";
import {
  createRace,
  startRace,
  advanceRace,
  progressRecord,
  setPaused,
} from "./rules.js";

const frame = 1 / 60;
function step(race, input, seconds) {
  for (let i = 0; i < Math.ceil(seconds / frame); i++)
    advanceRace(race, input, frame);
}
function safeLine(race) {
  const upcoming = race.track.hazards.filter(
    (hazard) =>
      hazard.distance + 15 >= race.distance && !race.processed.has(hazard.id),
  );
  if (!upcoming.length) return 0;
  const front = upcoming[0];
  const wave = upcoming.filter(
    (hazard) => hazard.distance - front.distance <= 35,
  );
  const lanes = [-0.68, 0, 0.68].filter((lane) =>
    wave.every((hazard) => Math.abs(hazard.lane - lane) > 0.3),
  );
  assert.ok(lanes.length, "each hazard wave has a clear racing line");
  return lanes.toSorted(
    (a, b) => Math.abs(a - race.lane) - Math.abs(b - race.lane),
  )[0];
}

test("three distinct original sectors and a valid score contract", () => {
  assert.equal(tracks.length, 3);
  assert.equal(new Set(tracks.map((track) => track.name)).size, 3);
  assert.ok(tracks.every((track) => track.hazards.length > 8));
  assert.equal(maxPossibleScore, 6000);
});

test("ready and paused races do not spend time or move the player", () => {
  const race = createRace();
  step(race, { accelerate: true }, 2);
  assert.equal(race.status, "ready");
  assert.equal(race.distance, 0);
  assert.equal(race.elapsed, 0);
  startRace(race);
  step(race, { accelerate: true }, 1);
  const { elapsed, distance } = race;
  setPaused(race, true);
  step(race, { accelerate: true, boost: true }, 2);
  assert.equal(race.distance, distance);
  assert.equal(race.elapsed, elapsed);
  setPaused(race, false);
  step(race, { accelerate: true }, 0.5);
  assert.ok(race.distance > distance);
});

test("throttle, braking, steering, and boost affect actual movement", () => {
  const race = startRace(createRace());
  step(race, { accelerate: true }, 2);
  assert.ok(race.speed >= 210);
  step(race, { accelerate: true, boost: true, right: true }, 0.5);
  assert.ok(race.speed > 228 && race.speed <= MAX_SPEED);
  assert.ok(race.boost < 100);
  assert.ok(race.lane > 0.5);
  const speed = race.speed;
  step(race, { brake: true }, 0.5);
  assert.ok(race.speed < speed);
  assert.ok(race.boost > 75);
});

test("collision removes a shield and speed, no double hit during invulnerability; energy cells recharge boost", () => {
  const race = startRace(createRace());
  const hazard = race.track.hazards[0];
  race.distance = hazard.distance - 8;
  race.lane = hazard.lane;
  race.speed = 200;
  advanceRace(race, { accelerate: true }, frame);
  assert.equal(race.shield, 2);
  assert.ok(race.speed < 120);
  step(race, { accelerate: true }, 0.08);
  assert.equal(race.shield, 2);
  const cell = race.track.pickups[0];
  race.distance = cell.distance - 8;
  race.lane = cell.lane;
  race.speed = 180;
  race.boost = 30;
  advanceRace(race, { accelerate: true }, frame);
  assert.equal(race.collected, 1);
  assert.ok(race.boost >= 60);
});

test("running out of time or shields fails without saving progress", () => {
  const race = startRace(createRace());
  race.elapsed = race.track.timeLimit - 0.005;
  advanceRace(race, { brake: true }, frame);
  assert.equal(race.status, "failed");
  assert.equal(progressRecord(race), null);
  const damaged = startRace(createRace());
  damaged.shield = 1;
  damaged.distance = damaged.track.hazards[0].distance;
  damaged.lane = damaged.track.hazards[0].lane;
  advanceRace(damaged, {}, frame);
  assert.equal(damaged.status, "failed");
  assert.equal(progressRecord(damaged), null);
});

test("all three tracks can be completed using only real throttle and steering input", () => {
  let cumulative = 0;
  for (let level = 0; level < tracks.length; level++) {
    const race = startRace(createRace(level, cumulative));
    for (
      let i = 0;
      i < tracks[level].timeLimit / frame + 60 && race.status === "racing";
      i++
    ) {
      const target = safeLine(race);
      advanceRace(
        race,
        {
          accelerate: true,
          left: target < race.lane - 0.022,
          right: target > race.lane + 0.022,
        },
        frame,
      );
    }
    assert.equal(
      race.status,
      "finished",
      tracks[level].name + " should be beatable",
    );
    assert.equal(race.shield, 3);
    assert.ok(race.elapsed < tracks[level].timeLimit);
    assert.equal(race.distance, tracks[level].length);
    const result = progressRecord(race);
    assert.equal(result.highest_level, level + 1);
    assert.equal(result.completed, level === 2);
    assert.ok(
      result.best_score > cumulative && result.best_score <= maxPossibleScore,
    );
    cumulative = result.best_score;
  }
  assert.ok(cumulative > 3000 && cumulative <= maxPossibleScore);
});
