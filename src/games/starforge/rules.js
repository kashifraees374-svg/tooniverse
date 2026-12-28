import { tracks, STAGE_MAX_SCORE, MAX_SHIELD, MAX_SPEED } from "./tracks.js";

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const approach = (value, target, step) =>
  value < target
    ? Math.min(value + step, target)
    : Math.max(value - step, target);

export function createRace(stage = 0, previousScore = 0) {
  const level = clamp(Math.trunc(stage) || 0, 0, tracks.length - 1);
  const safePrevious = clamp(
    Math.round(previousScore) || 0,
    0,
    level * STAGE_MAX_SCORE,
  );
  return {
    level,
    track: tracks[level],
    status: "ready",
    distance: 0,
    elapsed: 0,
    speed: 0,
    lane: 0,
    shield: MAX_SHIELD,
    boost: 100,
    hitTimer: 0,
    collected: 0,
    hits: 0,
    processed: new Set(),
    previousScore: safePrevious,
    score: safePrevious,
    boosting: false,
    message: "",
  };
}

export function startRace(race) {
  if (race.status === "ready") race.status = "racing";
  return race;
}

export function setPaused(race, pause) {
  if (pause && race.status === "racing") race.status = "paused";
  else if (!pause && race.status === "paused") race.status = "racing";
  race.boosting = false;
  return race;
}

// Race simulation is independent of Canvas and React. The clock stops on pause.
export function advanceRace(race, controls = {}, seconds = 0) {
  if (race.status !== "racing") return race;
  const dt = clamp(Number(seconds) || 0, 0, 0.04);
  if (!dt) return race;
  const track = race.track;
  race.elapsed += dt;
  race.hitTimer = Math.max(0, race.hitTimer - dt);
  race.boosting = !!(controls.boost && !controls.brake && race.boost > 1);
  const throttleTarget = controls.brake
    ? 45
    : race.boosting
      ? MAX_SPEED
      : controls.accelerate
        ? 228
        : 120;
  race.speed = approach(
    race.speed,
    throttleTarget,
    (controls.brake ? 200 : 120) * dt,
  );
  const direction = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);
  race.lane = clamp(
    race.lane + direction * (1.44 + race.speed / 720) * dt,
    -0.9,
    0.9,
  );
  race.boost = clamp(race.boost + (race.boosting ? -25 : 7.5) * dt, 0, 100);

  const oldDistance = race.distance;
  race.distance = Math.min(track.length, race.distance + race.speed * dt);
  for (const hazard of track.hazards) {
    if (
      hazard.distance - 13 <= race.distance &&
      hazard.distance + 14 >= oldDistance &&
      !race.processed.has(hazard.id) &&
      Math.abs(hazard.lane - race.lane) < 0.24
    ) {
      race.processed.add(hazard.id);
      if (race.hitTimer === 0) {
        race.shield = Math.max(0, race.shield - 1);
        race.hits++;
        race.hitTimer = 1.1;
        race.speed *= 0.46;
        race.message = "Shield hit! Recover and change lanes.";
      }
    }
  }
  for (const pickup of track.pickups) {
    if (
      pickup.distance - 13 <= race.distance &&
      pickup.distance + 14 >= oldDistance &&
      !race.processed.has(pickup.id) &&
      Math.abs(pickup.lane - race.lane) < 0.25
    ) {
      race.processed.add(pickup.id);
      race.collected++;
      race.boost = clamp(race.boost + 32, 0, 100);
      race.message = "Energy cell collected!";
    }
  }

  if (race.shield === 0) {
    race.status = "failed";
    race.message = "Shield depleted. Try a different racing line.";
  } else if (race.distance >= track.length) {
    race.status = "finished";
    const timeBonus = Math.round(
      780 * clamp(1 - race.elapsed / track.timeLimit, 0, 1),
    );
    const stageScore = clamp(
      620 + timeBonus + race.shield * 120 + race.collected * 35,
      0,
      STAGE_MAX_SCORE,
    );
    race.score = race.previousScore + stageScore;
    race.message = "Finish gate reached!";
  } else if (race.elapsed >= track.timeLimit) {
    race.status = "failed";
    race.message = "Time expired. Accelerate and use boost on clear straights.";
  }
  if (race.status !== "racing") race.boosting = false;
  return race;
}

export function progressRecord(race) {
  if (race.status !== "finished") return null;
  return {
    highest_level: race.level + 1,
    best_score: race.score,
    completed: race.level === tracks.length - 1,
  };
}
