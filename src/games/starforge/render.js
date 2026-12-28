const W = 960;
const H = 540;
const ROAD_DEPTH = 1550;
const HORIZON = 152;
const BOTTOM = 515;

function polygon(ctx, points, fill, stroke, width = 1) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++)
    ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}
function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}
function strokeLine(ctx, points, color, size) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++)
    ctx.lineTo(points[i][0], points[i][1]);
  ctx.strokeStyle = color;
  ctx.lineWidth = size;
  ctx.stroke();
}
function curve(track, distance) {
  return (
    Math.sin(distance / (track.id === 2 ? 440 : 620)) * (90 + track.id * 15) +
    Math.cos(distance / 1100) * 56
  );
}
export function project(race, depth, lane = 0) {
  const t = Math.max(0, Math.min(1, 1 - depth / ROAD_DEPTH));
  const perspective = Math.pow(t, 1.78);
  const center =
    W / 2 +
    (curve(race.track, race.distance + depth) -
      curve(race.track, race.distance)) *
      (1 - t * 0.19);
  const halfWidth = 20 + 405 * perspective;
  return {
    x: center + halfWidth * lane,
    y: HORIZON + (BOTTOM - HORIZON) * perspective,
    halfWidth,
    center,
    scale: 0.12 + 0.88 * perspective,
  };
}
const stars = Array.from({ length: 89 }, (_, i) => ({
  x: (i * 137 + 29) % 967,
  y: (i * i * 19 + 37 * i) % 190,
  r: 0.45 + ((i * 19) % 7) / 4,
  a: 0.23 + (i % 6) * 0.1,
}));

function drawSky(ctx, race) {
  const [base, nebula, edge] = race.track.colors;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#080b20");
  g.addColorStop(0.5, base);
  g.addColorStop(1, "#050717");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(670, 90, 0, 670, 90, 310);
  glow.addColorStop(0, nebula + "7a");
  glow.addColorStop(1, nebula + "00");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, 310);

  for (let i = 0; i < stars.length; i++) {
    const star = stars[i];
    const x = (star.x + race.distance * (0.015 + (i % 3) * 0.008)) % W;
    ctx.globalAlpha = star.a;
    ellipse(ctx, x, star.y, star.r, star.r, i % 4 === 0 ? edge : "#ffffff");
  }
  ctx.globalAlpha = 1;
  // A ringed planet is a bespoke element of every sector.
  const planetX = 179 + race.track.id * 45;
  const planetY = 86 - race.track.id * 10;
  ctx.save();
  ctx.translate(planetX, planetY);
  ctx.rotate(-0.24);
  ctx.strokeStyle = nebula + "6e";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 94, 19, 0, 0, Math.PI * 2);
  ctx.stroke();
  const planet = ctx.createRadialGradient(-19, -15, 3, 0, 0, 57);
  planet.addColorStop(0, edge);
  planet.addColorStop(0.65, nebula);
  planet.addColorStop(1, base);
  ellipse(ctx, 0, 0, 52, 52, planet);
  ctx.strokeStyle = edge + "9a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, 94, 19, 0, 0, Math.PI);
  ctx.stroke();
  ctx.restore();
  // Distant orbital structures create a distinctive silhouette.
  for (let i = 0; i < 13; i++) {
    const x = i * 85 - 24;
    const height = 8 + ((i * 31 + race.track.id * 19) % 43);
    ctx.fillStyle = "#11132d";
    ctx.fillRect(x, HORIZON - height, 57, height + 3);
    ctx.fillStyle = edge + "66";
    for (let j = 0; j < height / 9; j++)
      ctx.fillRect(x + 7 + (j % 3) * 14, HORIZON - height + 6 + j * 9, 4, 3);
  }
}

function drawRoad(ctx, race) {
  const [, neon, edge] = race.track.colors;
  const STEP = 42;
  for (let d = ROAD_DEPTH; d > 0; d -= STEP) {
    const far = project(race, d),
      near = project(race, Math.max(0, d - STEP));
    const band = Math.floor((race.distance + d) / 90) % 2;
    polygon(
      ctx,
      [
        [far.center - far.halfWidth * 1.09, far.y],
        [far.center + far.halfWidth * 1.09, far.y],
        [near.center + near.halfWidth * 1.09, near.y],
        [near.center - near.halfWidth * 1.09, near.y],
      ],
      band ? "#232346" : "#171c3a",
    );
    polygon(
      ctx,
      [
        [far.center - far.halfWidth, far.y],
        [far.center + far.halfWidth, far.y],
        [near.center + near.halfWidth, near.y],
        [near.center - near.halfWidth, near.y],
      ],
      band ? "#141b36" : "#1a2444",
    );
    for (const lane of [-1, 1]) {
      strokeLine(
        ctx,
        [
          [far.center + far.halfWidth * lane, far.y],
          [near.center + near.halfWidth * lane, near.y],
        ],
        edge,
        Math.max(1, near.scale * 3),
      );
      strokeLine(
        ctx,
        [
          [far.center + far.halfWidth * lane * 1.055, far.y],
          [near.center + near.halfWidth * lane * 1.055, near.y],
        ],
        neon + "b2",
        Math.max(1, near.scale * 2),
      );
    }
    if (band) {
      for (const lane of [-1 / 3, 1 / 3]) {
        strokeLine(
          ctx,
          [
            [far.center + far.halfWidth * lane, far.y],
            [near.center + near.halfWidth * lane, near.y],
          ],
          "#93a4cf66",
          Math.max(0.5, near.scale * 2),
        );
      }
    }
  }
  // Rail lights, moving toward the cockpit as the racer advances.
  const spacing = 190;
  for (
    let d = ROAD_DEPTH - ((ROAD_DEPTH + race.distance) % spacing);
    d > 20;
    d -= spacing
  ) {
    const p = project(race, d);
    for (const side of [-1, 1]) {
      const x = p.center + side * p.halfWidth * 1.09;
      const h = 38 * p.scale;
      strokeLine(
        ctx,
        [
          [x, p.y],
          [x, p.y - h],
        ],
        "#49567f",
        Math.max(1, p.scale * 4),
      );
      ellipse(ctx, x, p.y - h, 5 * p.scale, 4 * p.scale, edge);
    }
  }
}
function drawShip(ctx, x, y, scale, color, racing, lean, boosting) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(lean);
  ellipse(ctx, 0, 7, 52, 12, "#0103148f");
  if (boosting) {
    polygon(
      ctx,
      [
        [-23, 12],
        [-17, 67],
        [0, 34],
        [17, 67],
        [23, 12],
      ],
      "#70eeff8a",
    );
    polygon(
      ctx,
      [
        [-13, 12],
        [-9, 53],
        [0, 29],
        [9, 53],
        [13, 12],
      ],
      "#f3fcffbb",
    );
  }
  polygon(
    ctx,
    [
      [-50, 11],
      [-38, -15],
      [-19, -18],
      [-13, -39],
      [13, -39],
      [19, -18],
      [38, -15],
      [50, 11],
      [28, 19],
      [-28, 19],
    ],
    color,
    "#080d25",
    2.5,
  );
  polygon(
    ctx,
    [
      [-13, -30],
      [-11, -14],
      [11, -14],
      [13, -30],
    ],
    racing ? "#cff9ff" : "#f3b2e8",
    "#202849",
    2,
  );
  polygon(
    ctx,
    [
      [-40, 0],
      [-23, -9],
      [-20, 12],
      [-35, 13],
    ],
    "#f3f4fa57",
  );
  polygon(
    ctx,
    [
      [40, 0],
      [23, -9],
      [20, 12],
      [35, 13],
    ],
    "#0d103f69",
  );
  ctx.fillStyle = racing ? "#9cf6ff" : "#ffb0c5";
  ctx.fillRect(-34, 12, 11, 4);
  ctx.fillRect(23, 12, 11, 4);
  ctx.restore();
}
function drawHazard(ctx, hazard, race) {
  const p = project(race, hazard.distance - race.distance, hazard.lane);
  const s = p.scale * 1.0;
  if (hazard.type === "drone") {
    drawShip(ctx, p.x, p.y, s * 0.75, "#de784d", false, 0, false);
  } else {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(s, s);
    ellipse(ctx, 0, 7, 32, 7, "#010314aa");
    polygon(
      ctx,
      [
        [-29, -1],
        [-20, -28],
        [4, -34],
        [29, -12],
        [22, 8],
        [-9, 13],
      ],
      "#6a6d8c",
      "#111831",
      2.6,
    );
    polygon(
      ctx,
      [
        [-20, -28],
        [4, -34],
        [9, -18],
        [-2, -4],
        [-29, -1],
      ],
      "#b5a5ba",
    );
    polygon(
      ctx,
      [
        [9, -18],
        [29, -12],
        [22, 8],
        [-2, -4],
      ],
      "#3e405f",
    );
    strokeLine(
      ctx,
      [
        [-28, 2],
        [26, 2],
      ],
      "#ffaf82",
      3,
    );
    ctx.restore();
  }
}
function drawPickup(ctx, pickup, race) {
  const p = project(race, pickup.distance - race.distance, pickup.lane);
  ctx.save();
  ctx.translate(p.x, p.y - 11 * p.scale);
  ctx.scale(p.scale, p.scale);
  ellipse(ctx, 0, 1, 25, 25, "#56e9ca2c");
  polygon(
    ctx,
    [
      [0, -24],
      [20, 0],
      [0, 24],
      [-20, 0],
    ],
    "#56e9ca",
    "#d5fff5",
    3,
  );
  polygon(
    ctx,
    [
      [0, -14],
      [-7, 4],
      [2, 1],
      [-1, 14],
      [10, -5],
      [1, -1],
    ],
    "#173746",
  );
  ctx.restore();
}
function drawFinish(ctx, race) {
  const z = race.track.length - race.distance;
  if (z < 0 || z > ROAD_DEPTH) return;
  const p = project(race, z);
  const height = 108 * p.scale;
  const left = p.center - p.halfWidth * 0.88,
    right = p.center + p.halfWidth * 0.88;
  ctx.strokeStyle = "#74f9d7";
  ctx.lineWidth = Math.max(2, p.scale * 9);
  ctx.beginPath();
  ctx.moveTo(left, p.y);
  ctx.lineTo(left, p.y - height);
  ctx.lineTo(right, p.y - height);
  ctx.lineTo(right, p.y);
  ctx.stroke();
  ctx.fillStyle = "#193d49";
  ctx.fillRect(left, p.y - height, right - left, 18 * p.scale);
  if (p.scale > 0.35) {
    ctx.fillStyle = "#b9fff0";
    ctx.font = "bold " + 15 * p.scale + "px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("FINISH", p.center, p.y - height + 14 * p.scale);
  }
}
export function renderRace(ctx, race, controls = {}) {
  if (!ctx) return;
  ctx.clearRect(0, 0, W, H);
  drawSky(ctx, race);
  drawRoad(ctx, race);
  drawFinish(ctx, race);
  const items = [
    ...race.track.hazards.map((entry) => ({ ...entry, hazard: true })),
    ...race.track.pickups.map((entry) => ({ ...entry, hazard: false })),
  ].filter(
    (entry) =>
      !race.processed.has(entry.id) &&
      entry.distance - race.distance >= -17 &&
      entry.distance - race.distance < ROAD_DEPTH,
  );
  items.sort((a, b) => b.distance - a.distance);
  for (const item of items) {
    if (item.hazard) drawHazard(ctx, item, race);
    else drawPickup(ctx, item, race);
  }
  const player = project(race, 0, race.lane);
  const lean = controls.left ? -0.11 : controls.right ? 0.11 : 0;
  if (race.hitTimer > 0 && Math.floor(race.hitTimer * 10) % 2 === 0)
    ctx.globalAlpha = 0.48;
  drawShip(
    ctx,
    player.x,
    player.y - 8,
    0.95,
    "#8d6bf4",
    true,
    lean,
    race.boosting,
  );
  ctx.globalAlpha = 1;
  if (race.boosting) {
    for (let i = 0; i < 9; i++) {
      const x = (i * 139 + race.distance * 1.5) % W;
      strokeLine(
        ctx,
        [
          [x, HORIZON],
          [x + (x - W / 2) * 0.14, HORIZON + 90 + i * 27],
        ],
        "#8afaff21",
        2,
      );
    }
  }
  // Live track name in the scene, independently of the surrounding HUD.
  ctx.textAlign = "left";
  ctx.fillStyle = "#080c23b8";
  ctx.fillRect(18, 16, 260, 52);
  ctx.fillStyle = race.track.colors[2];
  ctx.font = "bold 11px system-ui";
  ctx.fillText("SECTOR " + (race.level + 1) + " / 3", 29, 34);
  ctx.fillStyle = "#f3f5ff";
  ctx.font = "800 18px system-ui";
  ctx.fillText(race.track.name, 29, 57);
}
export const canvasSize = { width: W, height: H };
