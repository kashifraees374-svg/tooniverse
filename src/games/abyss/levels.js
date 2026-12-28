// Original dive maps. O = oxygen dock, H = vent, P = pearl, # = impassable coral.
export const levels = Object.freeze([
  {
    name: "Coral Lanterns",
    subtitle: "The sunlit reef",
    oxygen: 38,
    colors: ["#17476c", "#0a263d", "#40d6b0"],
    map: [
      "############",
      "#S..P...#..#",
      "#.##.#..#.P#",
      "#....#.....#",
      "#.##.###.#.#",
      "#...O..P...#",
      "#.#.##.##..#",
      "#P....H...E#",
      "############",
    ],
  },
  {
    name: "The Silent Wreck",
    subtitle: "Lost cargo beneath the currents",
    oxygen: 36,
    colors: ["#24506a", "#0b2635", "#f9cc86"],
    map: [
      "############",
      "#S..#...P..#",
      "#.#.#.###..#",
      "#P#...H....#",
      "#.###.##.#.#",
      "#..O.....#P#",
      "##.##.##.#.#",
      "#P....H..PE#",
      "############",
    ],
  },
  {
    name: "Midnight Trench",
    subtitle: "The final deep-water descent",
    oxygen: 34,
    colors: ["#26335f", "#0b1736", "#bfa4ff"],
    map: [
      "#############",
      "#S..#P....#P#",
      "#.#.#.###.#.#",
      "#P#...H.#...#",
      "#.###.#.#.#.#",
      "#..O..#..O#.#",
      "##.##.###.#.#",
      "#P..H...P..E#",
      "#############",
    ],
  },
]);

export const stageNames = levels.map(({ name }) => name);
export const pearlCount = (stage) =>
  levels[stage].map.join("").split("P").length - 1;
export const MAX_SCORE = levels.reduce(
  (sum, stage, index) => sum + pearlCount(index) * 100 + stage.oxygen,
  0,
);
export const directions = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};
export const tileKey = (x, y) => `${x},${y}`;

export function createState(
  stage = 0,
  scoreBefore = 0,
  retries = 0,
  attempt = 0,
) {
  const index = Math.max(
    0,
    Math.min(levels.length - 1, Number.isInteger(stage) ? stage : 0),
  );
  const level = levels[index];
  const y = level.map.findIndex((r) => r.includes("S"));
  const x = level.map[y].indexOf("S");
  return {
    stage: index,
    x,
    y,
    heading: "right",
    oxygen: level.oxygen,
    pearls: [],
    scoreBefore,
    retries,
    attempt,
    status: "playing",
    message:
      "Recover the pearls and reach the glowing exit. Visit a blue oxygen dock to refuel.",
  };
}

export function move(state, direction) {
  if (state.status !== "playing" || !Object.hasOwn(directions, direction))
    return state;
  const [dx, dy] = directions[direction];
  const x = state.x + dx,
    y = state.y + dy;
  const level = levels[state.stage],
    tile = level.map[y]?.[x];
  if (!tile || tile === "#")
    return {
      ...state,
      heading: direction,
      message: "Coral blocks this passage. Try another direction.",
    };
  let oxygen = Math.max(0, state.oxygen - (tile === "H" ? 4 : 1));
  let pearls = state.pearls;
  let status = "playing";
  let message = "Keep exploring. Every move uses one oxygen.";
  if (tile === "H") message = "Thermal vent! You lost four oxygen.";
  if (tile === "O") {
    oxygen = level.oxygen;
    message = "Docked successfully. Oxygen restored to full.";
  }
  if (tile === "P" && !pearls.includes(tileKey(x, y))) {
    pearls = [...pearls, tileKey(x, y)];
    message = "A luminous pearl recovered!";
  }
  if (oxygen === 0) {
    status = "failed";
    message =
      "Your oxygen supply ran out. Retry the dive and plan a route past a dock.";
  } else if (tile === "E") {
    if (pearls.length === pearlCount(state.stage)) {
      status = state.stage === levels.length - 1 ? "won" : "cleared";
      message =
        status === "won"
          ? "All treasures recovered. The abyss is yours!"
          : "Dive complete! The next expedition is unlocked.";
    } else {
      message = `The exit is sealed. Recover ${pearlCount(state.stage) - pearls.length} more pearl(s).`;
    }
  }
  return {
    ...state,
    x,
    y,
    heading: direction,
    oxygen,
    pearls,
    status,
    message,
  };
}

export function score(state) {
  return (
    state.scoreBefore +
    state.pearls.length * 100 +
    (state.status === "cleared" || state.status === "won" ? state.oxygen : 0)
  );
}

export function progressRecord(state) {
  if (state.status !== "cleared" && state.status !== "won") return null;
  return {
    highest_level: state.stage + 1,
    best_score: Math.min(MAX_SCORE, score(state)),
    completed: state.status === "won",
  };
}

export function reducer(state, action) {
  switch (action.type) {
    case "move":
      return move(state, action.direction);
    case "pause":
      if (state.status === "playing") return { ...state, status: "paused" };
      if (state.status === "paused") return { ...state, status: "playing" };
      return state;
    case "retry":
      return createState(
        state.stage,
        state.scoreBefore,
        state.retries + 1,
        state.attempt + 1,
      );
    case "next":
      return state.status === "cleared"
        ? createState(
            state.stage + 1,
            score(state),
            state.retries,
            state.attempt + 1,
          )
        : state;
    default:
      return state;
  }
}
