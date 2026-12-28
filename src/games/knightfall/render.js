// The court, armor and effects are original vector-style drawings rendered locally.
import { WIDTH, HEIGHT, ARENA, ATTACK_RANGE, stages } from "./battle.js";

function rounded(ctx, x, y, w, h, radius, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

function ellipse(ctx, x, y, rx, ry, fill, stroke) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

function gem(ctx, x, y, size, color, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.65, 0);
  ctx.lineTo(0, size);
  ctx.lineTo(-size * 0.65, 0);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function makeArena(index) {
  const stage = stages[index];
  const art = document.createElement("canvas");
  art.width = WIDTH;
  art.height = HEIGHT;
  const ctx = art.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, stage.sky);
  gradient.addColorStop(1, "#0e1223");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  // Layered masonry and distant archway windows.
  ctx.fillStyle = "#181927";
  ctx.fillRect(0, 0, WIDTH, 70);
  for (let x = 30; x < WIDTH; x += 150) {
    ctx.fillStyle = "#232335";
    ctx.fillRect(x, 0, 115, 64);
    ctx.strokeStyle = "#ffffff12";
    ctx.strokeRect(x, 0, 115, 64);
    ctx.beginPath();
    ctx.arc(x + 57, 38, 16, Math.PI, 0);
    ctx.lineTo(x + 73, 65);
    ctx.lineTo(x + 41, 65);
    ctx.closePath();
    ctx.fillStyle = stage.trim;
    ctx.globalAlpha = 0.22;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  rounded(ctx, 19, 52, 922, 459, 25, "#151727", "#ffffff23");
  rounded(ctx, 34, 63, 892, 427, 20, stage.floor, stage.trim);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(35, 64, 890, 425, 18);
  ctx.clip();
  // Tiled slate floor, with a repeating geometric mosaic.
  for (let row = 0; row <= 8; row++) {
    for (let column = -1; column <= 16; column++) {
      const x = column * 63 + (row % 2 ? 31 : 0),
        y = 66 + row * 54;
      ctx.fillStyle = (row + column) % 2 === 0 ? "#ffffff05" : "#00000008";
      ctx.fillRect(x, y, 63, 54);
      ctx.strokeStyle = "#11101e55";
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, 63, 54);
    }
  }
  ctx.strokeStyle = stage.trim + "55";
  ctx.lineWidth = 2;
  rounded(
    ctx,
    ARENA.left,
    ARENA.top,
    ARENA.right - ARENA.left,
    ARENA.bottom - ARENA.top,
    10,
    null,
    stage.trim + "55",
  );
  // A stylized moon-and-star seal in the center.
  ctx.setLineDash([6, 8]);
  ellipse(ctx, 480, 270, 113, 113, null, stage.trim + "44");
  ctx.setLineDash([]);
  ellipse(ctx, 480, 270, 97, 97, "#00000011", stage.trim + "44");
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    gem(
      ctx,
      480 + Math.cos(angle) * 85,
      270 + Math.sin(angle) * 85,
      7,
      stage.trim + "99",
      angle + Math.PI / 2,
    );
  }
  gem(ctx, 480, 270, 40, stage.trim + "2a");
  gem(ctx, 480, 270, 22, stage.trim + "20", Math.PI / 2);
  ctx.restore();
  // Corner columns and luminous braziers are outside traversable ground.
  for (const [x, y] of [
    [38, 62],
    [922, 62],
    [38, 486],
    [922, 486],
  ]) {
    ellipse(ctx, x, y + 11, 20, 11, "#06081188");
    rounded(ctx, x - 13, y - 23, 26, 33, 5, "#45475f", "#ffffff31");
    rounded(ctx, x - 17, y - 25, 34, 8, 3, "#62647b");
    const light = ctx.createRadialGradient(x, y - 28, 1, x, y - 28, 34);
    light.addColorStop(0, stage.trim + "99");
    light.addColorStop(1, stage.trim + "00");
    ctx.fillStyle = light;
    ctx.fillRect(x - 34, y - 62, 68, 68);
    gem(ctx, x, y - 27, 12, "#fff0bd");
  }
  ctx.fillStyle = "#ffffff90";
  ctx.font = "bold 12px system-ui";
  ctx.textAlign = "center";
  ctx.fillText("K N I G H T F A L L", 480, 34);
  ctx.fillStyle = "#ffffff50";
  ctx.font = "11px system-ui";
  ctx.fillText(stage.subtitle.toUpperCase(), 480, 524);
  return art;
}

function drawFighter(ctx, unit, hero, time) {
  const x = unit.x,
    y = unit.y,
    size = hero ? 21 : unit.size;
  const main = hero ? "#75d9e7" : unit.color;
  if (!hero && unit.phase === "windup") {
    const radius = size + 41;
    ellipse(ctx, x, y, radius, radius, "#ef6f6f20", "#ff958bb0");
    ctx.strokeStyle = "#ffe0c2";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(
      x,
      y,
      radius,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * (1 - unit.timer / unit.windup),
    );
    ctx.stroke();
  }
  if (hero && unit.attackTime > 0) {
    const angle = Math.atan2(unit.fy, unit.fx);
    ctx.fillStyle = "#fbe7a32c";
    ctx.strokeStyle = "#ffe6ac";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, ATTACK_RANGE, angle - 1.67, angle + 1.67);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, ATTACK_RANGE, angle - 1.45, angle + 1.45);
    ctx.stroke();
  }
  if (hero && unit.dodgeTime > 0) {
    for (let i = 3; i >= 1; i--)
      ellipse(
        ctx,
        x - unit.fx * i * 21,
        y - unit.fy * i * 21,
        size,
        size,
        "#a8ecfa" + (i === 1 ? "48" : i === 2 ? "28" : "16"),
      );
  }
  ellipse(ctx, x, y + size * 0.65, size * 1.08, size * 0.52, "#08101a77");
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(unit.fy, unit.fx));
  // The cape, shield, blade, helm, and visor are hand-crafted geometric silhouettes.
  ctx.beginPath();
  ctx.moveTo(-size * 0.25, -size * 0.7);
  ctx.lineTo(-size * 1.37, -size * 0.82);
  ctx.quadraticCurveTo(-size * 1.58, 0, -size * 1.32, size * 0.75);
  ctx.lineTo(-size * 0.15, size * 0.67);
  ctx.closePath();
  ctx.fillStyle = hero ? "#764ed4" : "#563146";
  ctx.fill();
  ellipse(
    ctx,
    0,
    0,
    size,
    size * 0.91,
    unit.flash > 0 ? "#fff9e6" : "#25283b",
    main,
  );
  rounded(
    ctx,
    -size * 0.4,
    -size * 0.65,
    size * 0.75,
    size * 1.3,
    size * 0.22,
    "#4a566a",
    main,
  );
  ellipse(
    ctx,
    size * 0.24,
    0,
    size * 0.69,
    size * 0.64,
    unit.flash > 0 ? "#fff8d7" : "#6f7d92",
    "#dce6f0",
  );
  rounded(
    ctx,
    size * 0.33,
    -size * 0.47,
    size * 0.47,
    size * 0.94,
    4,
    "#303447",
  );
  ctx.fillStyle = hero ? "#baf5ff" : "#f8b4b6";
  ctx.fillRect(size * 0.67, -size * 0.25, size * 0.18, size * 0.5);
  gem(ctx, -size * 0.12, -size * 0.69, size * 0.45, hero ? "#91ade9" : main);
  rounded(
    ctx,
    size * 0.31,
    size * 0.58,
    size * 1.27,
    6,
    2,
    "#dce7f1",
    "#8797a9",
  );
  rounded(ctx, size * 0.3, size * 0.39, 5, size * 0.6, 2, "#eec784");
  if (unit.kind === "regent") {
    ctx.fillStyle = "#f2c5e9";
    ctx.beginPath();
    ctx.moveTo(-size * 0.38, -size * 0.68);
    ctx.lineTo(-size * 0.72, -size * 1.25);
    ctx.lineTo(-size * 0.04, -size * 0.96);
    ctx.lineTo(size * 0.2, -size * 1.38);
    ctx.lineTo(size * 0.56, -size * 0.7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  if (hero && unit.invincible > 0) {
    ctx.globalAlpha = 0.65 + Math.sin(time * 42) * 0.25;
    ellipse(ctx, x, y, size + 6, size + 6, null, "#cafff0");
    ctx.globalAlpha = 1;
  }
  if (!hero) {
    const width = size * 1.68;
    rounded(ctx, x - width / 2, y - size - 13, width, 5, 2, "#171421");
    rounded(
      ctx,
      x - width / 2,
      y - size - 13,
      width * Math.max(0, unit.hp / unit.maxHp),
      5,
      2,
      main,
    );
  }
}

export function drawBattle(ctx, battle, arena) {
  ctx.drawImage(arena, 0, 0);
  const alive = battle.enemies.filter((enemy) => enemy.hp > 0);
  const units = [
    ...alive.map((unit) => ({ unit, hero: false })),
    { unit: battle.hero, hero: true },
  ];
  units.sort((a, b) => a.unit.y - b.unit.y);
  for (const { unit, hero } of units) drawFighter(ctx, unit, hero, battle.time);
  for (const spark of battle.sparks) {
    const scale = 1 - spark.life / 0.32;
    ctx.globalAlpha = 1 - scale;
    ctx.strokeStyle = spark.color;
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3,
        r = 14 + scale * 34;
      ctx.beginPath();
      ctx.moveTo(spark.x + Math.cos(a) * r, spark.y + Math.sin(a) * r);
      ctx.lineTo(
        spark.x + Math.cos(a) * (r + 7),
        spark.y + Math.sin(a) * (r + 7),
      );
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
