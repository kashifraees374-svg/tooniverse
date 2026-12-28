import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { levels as sky, totalShards } from "./skybound/levels.js";
import {
  stageNames as knight,
  maxScore as knightMax,
} from "./knightfall/battle.js";
import { stageNames as abyss, MAX_SCORE as abyssMax } from "./abyss/levels.js";
import {
  trackNames as starforge,
  maxPossibleScore as starforgeMax,
} from "./starforge/tracks.js";
import {
  stageNames as shadow,
  maxScore as shadowMax,
} from "./shadow/boards.js";
import {
  scenarioNames as tide,
  MAX_SCORE as tideMax,
} from "./tide/scenarios.js";

const catalogue = JSON.parse(
  readFileSync(new URL("../../shared/catalog.json", import.meta.url), "utf8"),
);
const expected = {
  "skybound-islands": [sky.map((level) => level.name), totalShards * 100],
  knightfall: [knight, knightMax],
  "abyss-quest": [abyss, abyssMax],
  "starforge-racer": [starforge, starforgeMax],
  "shadow-logic": [shadow, shadowMax],
  "tide-town": [tide, tideMax],
};
test("every catalogue title matches a real three-stage game and its score budget", () => {
  assert.equal(catalogue.length, 6);
  assert.equal(new Set(catalogue.map((g) => g.id)).size, catalogue.length);
  for (const game of catalogue) {
    assert.equal(game.status, "available");
    assert.deepEqual(game.platforms, ["PC", "Mobile"]);
    const [names, max] = expected[game.id];
    assert.equal(game.levels, names.length);
    assert.equal(new Set(names).size, 3);
    assert.equal(game.maxScore, max);
    assert.ok(game.controls && game.objective);
  }
});
