import { boards, MAX_STAGE_SCORE, maxScore } from "./boards.js";

export const cellKey = (x, y) => `${x},${y}`;
const directions = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
const reflected = {
  "/": { N: "E", E: "N", S: "W", W: "S" },
  "\\": { N: "W", E: "S", S: "E", W: "N" },
};

export function initialOrientations(board) {
  return Object.fromEntries(
    board.mirrors.map(({ x, y, initial }) => [cellKey(x, y), initial]),
  );
}
export function solutionOrientations(board) {
  return Object.fromEntries(
    board.mirrors.map(({ x, y, solution }) => [cellKey(x, y), solution]),
  );
}
export function rotateMirror(orientations, x, y) {
  const key = cellKey(x, y);
  if (!(key in orientations)) return orientations;
  return { ...orientations, [key]: orientations[key] === "/" ? "\\" : "/" };
}

/** Pure beam tracing. A beam can cross itself, but repeating cell/direction terminates the loop. */
export function traceBeam(board, orientations) {
  const walls = new Set(board.walls.map(({ x, y }) => cellKey(x, y)));
  const crystalKeys = new Set(board.crystals.map(({ x, y }) => cellKey(x, y)));
  const lit = new Set();
  const visited = new Set();
  let { x, y, direction } = board.source;
  let end = "edge";
  const points = [{ x: x + 0.5, y: y + 0.5 }];

  while (true) {
    const [dx, dy] = directions[direction];
    x += dx;
    y += dy;
    if (x < 0 || x >= board.cols || y < 0 || y >= board.rows) {
      points.push({
        x: x < 0 ? 0 : x >= board.cols ? board.cols : x + 0.5,
        y: y < 0 ? 0 : y >= board.rows ? board.rows : y + 0.5,
      });
      break;
    }
    const key = cellKey(x, y);
    const visit = `${key}:${direction}`;
    if (visited.has(visit)) {
      end = "loop";
      break;
    }
    visited.add(visit);
    points.push({ x: x + 0.5, y: y + 0.5 });
    if (walls.has(key)) {
      end = "wall";
      break;
    }
    if (crystalKeys.has(key)) lit.add(key);
    if (x === board.goal.x && y === board.goal.y) {
      end = "goal";
      break;
    }
    if (x === board.source.x && y === board.source.y) {
      end = "loop";
      break;
    }
    const orientation = orientations[key];
    if (orientation in reflected) direction = reflected[orientation][direction];
  }

  return {
    points,
    lit,
    end,
    solved: end === "goal" && lit.size === crystalKeys.size,
  };
}

export function minimumMoves(board) {
  // Decoy mirrors do not obstruct the intended lit route.
  const beam = traceBeam(board, solutionOrientations(board));
  const used = new Set(
    beam.points.map(({ x, y }) => cellKey(Math.floor(x), Math.floor(y))),
  );
  return board.mirrors.filter(
    ({ x, y, initial, solution }) =>
      used.has(cellKey(x, y)) && initial !== solution,
  ).length;
}

export function stageScore(board, moves, hints) {
  const extra = Math.max(0, moves - minimumMoves(board));
  return Math.max(
    100,
    Math.min(MAX_STAGE_SCORE, MAX_STAGE_SCORE - 25 * extra - 90 * hints),
  );
}

export function progressRecord(stageIndex, score) {
  return {
    highest_level: stageIndex + 1,
    best_score: Math.max(0, Math.min(maxScore, Math.round(score))),
    completed: stageIndex === boards.length - 1,
  };
}

/** Return the first misaligned mirror on the verified route; never suggests a decoy. */
export function findHint(board, orientations) {
  const beam = traceBeam(board, solutionOrientations(board));
  for (const { x, y } of beam.points) {
    const key = cellKey(Math.floor(x), Math.floor(y));
    const mirror = board.mirrors.find(
      (item) => cellKey(item.x, item.y) === key,
    );
    if (mirror && orientations[key] !== mirror.solution)
      return { x: mirror.x, y: mirror.y, orientation: mirror.solution };
  }
  return null;
}
