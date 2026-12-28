// Deterministic, original asteroid-highway courses. Distances are in game units.
const laneCenters = [-0.68, 0, 0.68];
function makeCourse(
  id,
  name,
  subtitle,
  length,
  timeLimit,
  seed,
  density,
  colors,
) {
  const hazards = [];
  const pickups = [];
  let n = seed;
  const rand = () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
  for (let distance = 360; distance < length - 220; distance += density) {
    const lane = Math.floor(rand() * 3);
    const type = Math.floor(rand() * 2) ? "drone" : "debris";
    hazards.push({
      id: "h" + hazards.length,
      distance,
      lane: laneCenters[lane],
      type,
    });
    if (id > 0 && hazards.length % (id === 2 ? 3 : 5) === 0) {
      hazards.push({
        id: "h" + hazards.length,
        distance: distance + 12,
        lane: laneCenters[(lane + 1) % 3],
        type: "debris",
      });
    }
    if (Math.floor(distance / density) % 3 === 0) {
      pickups.push({
        id: "p" + pickups.length,
        distance: distance + 82,
        lane: laneCenters[(lane + 2) % 3],
      });
    }
  }
  return { id, name, subtitle, length, timeLimit, colors, hazards, pickups };
}
export const tracks = [
  makeCourse(
    0,
    "Lunar Drift",
    "Training run through silver moon rings",
    4200,
    36,
    17,
    295,
    ["#171b43", "#7956bd", "#5cd9ef", "#b095ff"],
  ),
  makeCourse(
    1,
    "Nebula Run",
    "Navigate the crowded violet storm belt",
    5650,
    42,
    31,
    265,
    ["#30204d", "#dc73b2", "#f2acff", "#ffbd78"],
  ),
  makeCourse(
    2,
    "Solar Speedway",
    "Race across a blazing orbital corridor",
    7000,
    47,
    71,
    238,
    ["#442349", "#e17b50", "#ffe1a1", "#ff9fb1"],
  ),
];
export const trackNames = tracks.map((track) => track.name);
export const STAGE_MAX_SCORE = 2000;
export const maxPossibleScore = tracks.length * STAGE_MAX_SCORE;
export const MAX_SHIELD = 3;
export const MAX_SPEED = 288;
