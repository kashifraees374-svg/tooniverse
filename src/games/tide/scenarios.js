/** Tide Town: deterministic, turn-based island management rules. */
export const MAX_STAGE_SCORE = 1000;
export const MAX_SCORE = MAX_STAGE_SCORE * 3;
export const RESOURCE_NAMES = {
  wood: "Wood",
  stone: "Stone",
  food: "Food",
  coins: "Coins",
};
export const BUILDINGS = {
  cottage: {
    name: "Cottage",
    cost: { wood: 4, stone: 2 },
    capacity: 2,
    description: "+2 housing capacity",
  },
  farm: {
    name: "Farm",
    cost: { wood: 3, stone: 1 },
    income: { food: 5 },
    description: "+5 food each dusk",
  },
  lumberyard: {
    name: "Lumberyard",
    cost: { wood: 4, stone: 2 },
    income: { wood: 3 },
    description: "+3 wood each dusk",
  },
  quarry: {
    name: "Quarry",
    cost: { wood: 4, stone: 1 },
    income: { stone: 3 },
    description: "+3 stone each dusk",
  },
  market: {
    name: "Market",
    cost: { wood: 4, stone: 2 },
    income: { coins: 4 },
    description: "+4 coins each dusk",
  },
  park: {
    name: "Village park",
    cost: { wood: 2, stone: 2, coins: 2 },
    joy: 4,
    description: "+4 happiness each dusk",
  },
  workshop: {
    name: "Workshop",
    cost: { wood: 5, stone: 3, coins: 4 },
    income: { wood: 2, stone: 2 },
    description: "+2 wood, +2 stone; shields against storms",
  },
};
const terrainNames = {
  "~": "water",
  F: "forest",
  R: "rock",
  B: "berry",
  ".": "grass",
};
export const SCENARIOS = [
  {
    name: "First Landing",
    subtitle: "Give a new island community a place to grow.",
    days: 8,
    orders: 4,
    villagers: 2,
    happiness: 55,
    resources: { wood: 12, stone: 7, food: 7, coins: 3 },
    map: ["~F.F~", "R...B", ".....", "B...R", "~F.B~"],
    goals: [
      { type: "building", key: "cottage", target: 2, label: "Cottages built" },
      { type: "building", key: "farm", target: 1, label: "Farms built" },
      {
        type: "building",
        key: "park",
        target: 1,
        label: "Village parks built",
      },
      { type: "villagers", target: 5, label: "Villagers" },
      { type: "resource", key: "food", target: 7, label: "Food stored" },
      { type: "happiness", target: 70, label: "Happiness" },
    ],
    hint: "Build a farm early. Cottages make room for newcomers; parks help keep them happy.",
  },
  {
    name: "Harbor Market",
    subtitle: "Transform a quiet harbor into a prosperous trading village.",
    days: 9,
    orders: 4,
    villagers: 3,
    happiness: 52,
    resources: { wood: 10, stone: 8, food: 9, coins: 4 },
    map: ["~B.R~", "F...F", ".....", "R...B", "~F.B~"],
    goals: [
      { type: "building", key: "cottage", target: 1, label: "Cottages built" },
      { type: "building", key: "farm", target: 1, label: "Farms built" },
      { type: "levels", key: "market", target: 2, label: "Market levels" },
      { type: "resource", key: "coins", target: 24, label: "Coins saved" },
      { type: "villagers", target: 5, label: "Villagers" },
      { type: "happiness", target: 72, label: "Happiness" },
    ],
    hint: "Markets generate coins at dusk. Upgrade one to double income, then keep food and joy growing.",
  },
  {
    name: "After the Storm",
    subtitle: "Restore an island threatened by two seasonal storms.",
    days: 10,
    orders: 4,
    villagers: 4,
    happiness: 45,
    resources: { wood: 8, stone: 5, food: 10, coins: 3 },
    map: ["~R.F~", "B...R", ".....", "F...B", "~R.F~"],
    storms: [3, 6],
    goals: [
      { type: "building", key: "cottage", target: 2, label: "Cottages built" },
      { type: "levels", key: "farm", target: 2, label: "Farm levels" },
      { type: "building", key: "workshop", target: 1, label: "Workshop built" },
      {
        type: "building",
        key: "park",
        target: 1,
        label: "Village parks built",
      },
      { type: "resource", key: "wood", target: 10, label: "Wood stored" },
      { type: "resource", key: "stone", target: 6, label: "Stone stored" },
      { type: "resource", key: "food", target: 12, label: "Food stored" },
      { type: "villagers", target: 7, label: "Villagers" },
      { type: "happiness", target: 78, label: "Happiness" },
    ],
    hint: "Storms arrive on days 3 and 6. A workshop protects supplies. Build a market first to earn the coins for it.",
  },
];
export const scenarioNames = SCENARIOS.map((scenario) => scenario.name);
export const levels = SCENARIOS;
export function clampLevel(index) {
  return Math.max(
    0,
    Math.min(SCENARIOS.length - 1, Math.floor(Number(index) || 0)),
  );
}
export function createTown(index = 0, priorScore = 0) {
  const stage = clampLevel(index),
    scenario = SCENARIOS[stage];
  return {
    stage,
    day: 1,
    orders: scenario.orders,
    resources: { ...scenario.resources },
    villagers: scenario.villagers,
    happiness: scenario.happiness,
    baseCapacity: scenario.villagers + 1,
    priorScore: Math.max(
      0,
      Math.min(stage * MAX_STAGE_SCORE, Math.floor(Number(priorScore) || 0)),
    ),
    score: 0,
    status: "playing",
    tiles: scenario.map
      .join("")
      .split("")
      .map((symbol) => ({
        terrain: terrainNames[symbol],
        building: null,
        level: 0,
        harvested: false,
      })),
    message:
      "Welcome! Select a tile to gather supplies or construct a building.",
    log: ["Day 1: the village is ready for your plans."],
  };
}
export function capacity(state) {
  return (
    state.baseCapacity +
    state.tiles.reduce(
      (sum, tile) =>
        sum +
        (tile.building
          ? (BUILDINGS[tile.building].capacity || 0) * tile.level
          : 0),
      0,
    )
  );
}
export function dailyIncome(state) {
  const resources = { wood: 0, stone: 0, food: 0, coins: 0 };
  let joy = 0;
  for (const tile of state.tiles)
    if (tile.building) {
      const building = BUILDINGS[tile.building];
      joy += (building.joy || 0) * tile.level;
      for (const [key, gain] of Object.entries(building.income || {}))
        resources[key] += gain * tile.level;
    }
  return { resources, joy, foodUse: Math.ceil(state.villagers / 2) };
}
export const harvestYields = {
  forest: { wood: 4 },
  rock: { stone: 3 },
  berry: { food: 4 },
};
export function upgradeCost(buildingId) {
  const cost = BUILDINGS[buildingId]?.cost;
  return cost
    ? {
        ...Object.fromEntries(
          Object.entries(cost).map(([key, amount]) => [
            key,
            Math.ceil(amount / 2),
          ]),
        ),
        coins: Math.ceil((cost.coins || 0) / 2) + 1,
      }
    : {};
}
export function canAfford(state, cost) {
  return Object.entries(cost).every(
    ([key, amount]) => state.resources[key] >= amount,
  );
}
function changeResources(resources, delta, sign = 1) {
  return Object.fromEntries(
    Object.keys(RESOURCE_NAMES).map((key) => [
      key,
      resources[key] + sign * (delta[key] || 0),
    ]),
  );
}
function fail(state, message) {
  return { ...state, message };
}
export function performAction(state, action) {
  if (state.status !== "playing") return state;
  if (!state.orders)
    return fail(
      state,
      "No work orders left today. End the day to replenish them.",
    );
  if (!Number.isInteger(action.index) || !state.tiles[action.index])
    return fail(state, "Choose a tile first.");
  const tile = state.tiles[action.index];
  let next, resources, message;
  if (action.type === "harvest") {
    const gains = harvestYields[tile.terrain];
    if (!gains || tile.harvested || tile.building)
      return fail(state, "This tile has no supplies left to gather today.");
    next = { ...tile, harvested: true };
    resources = changeResources(state.resources, gains);
    message =
      "Gathered " +
      Object.entries(gains)
        .map(([key, amount]) => amount + " " + key)
        .join(", ") +
      ".";
  } else if (action.type === "build") {
    const building = BUILDINGS[action.building];
    if (!building || tile.terrain !== "grass" || tile.building)
      return fail(state, "Choose an empty grass tile to build.");
    if (!canAfford(state, building.cost))
      return fail(state, "Not enough supplies for that building.");
    next = { ...tile, building: action.building, level: 1 };
    resources = changeResources(state.resources, building.cost, -1);
    message = building.name + " built!";
  } else if (action.type === "upgrade") {
    if (!tile.building || tile.level >= 2)
      return fail(state, "This building cannot be upgraded further.");
    const cost = upgradeCost(tile.building);
    if (!canAfford(state, cost))
      return fail(state, "Not enough supplies to upgrade.");
    next = { ...tile, level: 2 };
    resources = changeResources(state.resources, cost, -1);
    message = BUILDINGS[tile.building].name + " upgraded to level 2.";
  } else return fail(state, "Unknown work order.");
  return {
    ...state,
    resources,
    orders: state.orders - 1,
    tiles: state.tiles.map((old, index) =>
      index === action.index ? next : old,
    ),
    message,
  };
}
export function goalStats(state) {
  return SCENARIOS[state.stage].goals.map((goal) => {
    let current;
    if (goal.type === "building")
      current = state.tiles.filter((tile) => tile.building === goal.key).length;
    else if (goal.type === "levels")
      current = state.tiles.reduce(
        (sum, tile) => sum + (tile.building === goal.key ? tile.level : 0),
        0,
      );
    else if (goal.type === "resource") current = state.resources[goal.key];
    else current = state[goal.type];
    return { ...goal, current, met: current >= goal.target };
  });
}
export function completedGoals(state) {
  return goalStats(state).every((goal) => goal.met);
}
export function stageScore(state) {
  return Math.min(
    MAX_STAGE_SCORE,
    Math.max(
      0,
      Math.floor(
        400 +
          (SCENARIOS[state.stage].days - state.day) * 35 +
          state.happiness * 2 +
          Math.min(
            60,
            Object.values(state.resources).reduce(
              (sum, amount) => sum + amount,
              0,
            ),
          ) *
            3,
      ),
    ),
  );
}
export function advanceDay(state) {
  if (state.status !== "playing") return state;
  const scenario = SCENARIOS[state.stage],
    income = dailyIncome(state),
    events = [];
  let resources = changeResources(state.resources, income.resources);
  let happiness = state.happiness,
    villagers = state.villagers;
  if (scenario.storms?.includes(state.day)) {
    if (!state.tiles.some((tile) => tile.building === "workshop")) {
      resources.wood = Math.max(0, resources.wood - 4);
      resources.food = Math.max(0, resources.food - 3);
      happiness -= 7;
      events.push("Storm! Lost up to 4 wood, 3 food and 7 happiness.");
    } else events.push("A storm passed safely thanks to the workshop.");
  }
  if (resources.food >= income.foodUse) {
    resources.food -= income.foodUse;
    happiness += 2 + income.joy;
    if (
      villagers < capacity(state) &&
      happiness >= 50 &&
      resources.food >= Math.ceil((villagers + 1) / 2)
    ) {
      villagers++;
      events.push("A new villager arrived!");
    }
  } else {
    resources.food = 0;
    happiness -= 12;
    villagers = Math.max(1, villagers - (happiness < 35 ? 1 : 0));
    events.push("Food shortage! Happiness fell by 12.");
  }
  happiness = Math.min(100, Math.max(0, happiness));
  const next = {
    ...state,
    resources,
    happiness,
    villagers,
    log: [
      ...state.log,
      "Day " +
        state.day +
        ": " +
        (events.join(" ") || "All villagers were fed."),
    ].slice(-5),
  };
  if (completedGoals(next)) {
    return {
      ...next,
      status: "won",
      score: stageScore(next),
      message: "All objectives complete! Your island is thriving.",
    };
  }
  if (state.day >= scenario.days)
    return {
      ...next,
      status: "lost",
      message: "Time ran out before every objective was met. Try a new plan!",
    };
  return {
    ...next,
    day: state.day + 1,
    orders: scenario.orders,
    tiles: state.tiles.map((tile) => ({ ...tile, harvested: false })),
    message:
      "A new day begins. " +
      (events.join(" ") || "Your work orders have refreshed."),
  };
}
export function progressRecord(state) {
  return {
    highest_level: state.stage + 1,
    best_score: Math.min(MAX_SCORE, state.priorScore + state.score),
    completed: state.stage === SCENARIOS.length - 1,
  };
}
