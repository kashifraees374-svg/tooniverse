import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createTown,
  performAction,
  advanceDay,
  capacity,
  dailyIncome,
  goalStats,
  upgradeCost,
  progressRecord,
  MAX_SCORE,
  SCENARIOS,
} from "./scenarios.js";

const build = (index, building) => ({ type: "build", index, building });
const harvest = (index) => ({ type: "harvest", index });
const upgrade = (index) => ({ type: "upgrade", index });
function performDay(state, actions = []) {
  for (const action of actions) {
    const before = state.orders;
    state = performAction(state, action);
    assert.equal(
      state.orders,
      before - 1,
      `${action.type} ${action.building || ""} on tile ${action.index}: ${state.message}`,
    );
  }
  return advanceDay(state);
}
const solutions = [
  [
    [harvest(1), build(2, "farm"), build(6, "cottage"), build(7, "cottage")],
    [build(8, "park")],
    [],
    [],
  ],
  [
    [harvest(5), build(2, "cottage"), build(6, "farm"), build(7, "market")],
    [harvest(5), upgrade(7), build(8, "park"), harvest(15)],
    [],
    [],
  ],
  [
    [build(2, "farm"), build(6, "market"), harvest(3), harvest(15)],
    [harvest(9), build(7, "workshop"), build(8, "park"), harvest(1)],
    [build(10, "cottage"), harvest(3), build(11, "cottage"), harvest(9)],
    [upgrade(2), harvest(3), harvest(15), harvest(9)],
    [],
    [],
    [],
  ],
];

test("each island has a deterministic playable winning strategy and valid score record", () => {
  let total = 0;
  for (let stage = 0; stage < SCENARIOS.length; stage++) {
    let state = createTown(stage, total);
    for (const plan of solutions[stage]) {
      if (state.status !== "playing") break;
      state = performDay(state, plan);
    }
    assert.equal(state.status, "won", JSON.stringify(goalStats(state)));
    assert(state.day <= SCENARIOS[stage].days);
    assert.equal(
      goalStats(state).every((goal) => goal.met),
      true,
    );
    assert(state.score > 0 && state.score <= 1000);
    total += state.score;
    assert.deepEqual(progressRecord(state), {
      highest_level: stage + 1,
      best_score: total,
      completed: stage === 2,
    });
  }
  assert(total <= MAX_SCORE);
});
test("resources can be gathered once a day and refresh at dusk", () => {
  const start = createTown(0);
  const harvestOne = performAction(start, harvest(1));
  assert.equal(harvestOne.resources.wood, start.resources.wood + 4);
  assert.equal(harvestOne.orders, start.orders - 1);
  const again = performAction(harvestOne, harvest(1));
  assert.equal(again.orders, harvestOne.orders);
  assert.equal(again.resources.wood, harvestOne.resources.wood);
  assert.equal(advanceDay(again).tiles[1].harvested, false);
  assert.equal(start.resources.wood, 12);
});
test("building and upgrading consume supplies and produce twice the income", () => {
  const start = createTown(0);
  const farm = performAction(start, build(2, "farm"));
  assert.equal(farm.resources.wood, 9);
  assert.equal(farm.resources.stone, 6);
  assert.equal(dailyIncome(farm).resources.food, 5);
  const levelTwo = performAction(farm, upgrade(2));
  assert.equal(levelTwo.tiles[2].level, 2);
  assert.equal(dailyIncome(levelTwo).resources.food, 10);
  assert.equal(
    farm.resources.coins - levelTwo.resources.coins,
    upgradeCost("farm").coins,
  );
  assert.equal(performAction(levelTwo, upgrade(2)).orders, levelTwo.orders);
  const cottage = performAction(levelTwo, build(6, "cottage"));
  assert.equal(capacity(cottage), start.baseCapacity + 2);
});
test("invalid work orders, insufficient funds and depleted actions do not spend supplies", () => {
  let state = createTown(0);
  const wrongTile = performAction(state, build(0, "farm"));
  assert.deepEqual(wrongTile.resources, state.resources);
  assert.equal(wrongTile.orders, state.orders);
  const poor = {
    ...state,
    resources: { wood: 0, stone: 0, food: 0, coins: 0 },
  };
  assert.equal(performAction(poor, build(2, "farm")).orders, poor.orders);
  state = performAction(state, harvest(1));
  state = performAction(state, harvest(3));
  state = performAction(state, harvest(5));
  state = performAction(state, harvest(9));
  assert.equal(state.orders, 0);
  assert.equal(performAction(state, build(2, "farm")).tiles[2].building, null);
});
test("a neglected island runs out of days, and restarting restores initial resources", () => {
  let state = createTown(0);
  for (let day = 0; day < SCENARIOS[0].days; day++) state = advanceDay(state);
  assert.equal(state.status, "lost");
  assert(state.happiness < SCENARIOS[0].happiness);
  assert.equal(advanceDay(state), state);
  assert.equal(createTown(0).resources.wood, SCENARIOS[0].resources.wood);
});
test("storms punish an unprotected village and the workshop prevents loss", () => {
  const stormDay = { ...createTown(2), day: 3 };
  const damage = advanceDay(stormDay);
  assert.equal(damage.resources.wood, stormDay.resources.wood - 4);
  assert.match(damage.log.at(-1), /Storm!/);
  const protectedState = {
    ...stormDay,
    tiles: stormDay.tiles.map((tile, index) =>
      index === 2 ? { ...tile, building: "workshop", level: 1 } : tile,
    ),
  };
  const safe = advanceDay(protectedState);
  assert.equal(safe.resources.wood, protectedState.resources.wood + 2);
  assert.match(safe.log.at(-1), /safely/);
});
