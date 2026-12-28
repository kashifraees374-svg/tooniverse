// Original fantasy arena stages. All values use fixed game-space units and seconds.
export const WIDTH = 960;
export const HEIGHT = 540;
export const ARENA = { left: 52, right: 908, top: 70, bottom: 481 };
export const HERO_HEALTH = 100;
export const ATTACK_RANGE = 107;
export const ATTACK_COOLDOWN = 0.45;
export const DODGE_COOLDOWN = 1.15;
export const STAGE_BONUS = 200;
export const ENEMY_SCORE = 100;

const types = {
  shade: {
    hp: 3,
    speed: 78,
    damage: 8,
    windup: 0.52,
    recovery: 1.1,
    size: 19,
    color: "#a28be8",
  },
  guard: {
    hp: 4,
    speed: 117,
    damage: 11,
    windup: 0.46,
    recovery: 1.05,
    size: 22,
    color: "#ef9a87",
  },
  champion: {
    hp: 7,
    speed: 134,
    damage: 15,
    windup: 0.58,
    recovery: 0.98,
    size: 27,
    color: "#f4cf83",
  },
  regent: {
    hp: 10,
    speed: 119,
    damage: 19,
    windup: 0.69,
    recovery: 0.95,
    size: 32,
    color: "#ec92ce",
  },
};

export const stages = [
  {
    name: "The Moonlit Court",
    subtitle: "Trial of the three shades",
    sky: "#24233d",
    floor: "#302a46",
    trim: "#8b9fc3",
    foes: [
      ["shade", 225, 190],
      ["shade", 735, 195],
      ["shade", 480, 410],
    ],
  },
  {
    name: "The Ember Keep",
    subtitle: "Four sentinels stand in your way",
    sky: "#432632",
    floor: "#402b36",
    trim: "#df977e",
    foes: [
      ["guard", 200, 185],
      ["guard", 760, 185],
      ["shade", 235, 401],
      ["champion", 725, 400],
    ],
  },
  {
    name: "The Twilight Throne",
    subtitle: "Challenge the fallen regent",
    sky: "#272047",
    floor: "#312746",
    trim: "#c6a1ea",
    foes: [
      ["guard", 178, 180],
      ["guard", 782, 180],
      ["champion", 175, 405],
      ["champion", 785, 405],
      ["regent", 480, 110],
    ],
  },
];
export const stageNames = stages.map((stage) => stage.name);
export const maxScore = stages.reduce(
  (total, stage) => total + stage.foes.length * ENEMY_SCORE + STAGE_BONUS,
  0,
);

export function createBattle(index = 0, scoreBefore = 0) {
  const stage = stages[index];
  return {
    index,
    scoreBefore,
    score: scoreBefore,
    status: "playing",
    time: 0,
    defeated: 0,
    hero: {
      x: WIDTH / 2,
      y: HEIGHT / 2,
      hp: HERO_HEALTH,
      fx: 1,
      fy: 0,
      attackCd: 0,
      attackTime: 0,
      dodgeCd: 0,
      dodgeTime: 0,
      invincible: 0,
      flash: 0,
    },
    enemies: stage.foes.map(([kind, x, y], id) => ({
      ...types[kind],
      kind,
      id,
      x,
      y,
      maxHp: types[kind].hp,
      phase: "approach",
      timer: 0.3 + id * 0.15,
      fx: -1,
      fy: 0,
      flash: 0,
    })),
    sparks: [],
  };
}

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const length = (x, y) => Math.hypot(x, y);
function direction(x, y) {
  const distance = length(x, y) || 1;
  return [x / distance, y / distance];
}
function position(entity, dx, dy, speed, dt, radius = 20) {
  entity.x = clamp(
    entity.x + dx * speed * dt,
    ARENA.left + radius,
    ARENA.right - radius,
  );
  entity.y = clamp(
    entity.y + dy * speed * dt,
    ARENA.top + radius,
    ARENA.bottom - radius,
  );
}
function spark(battle, x, y, color) {
  battle.sparks.push({ x, y, color, life: 0.32 });
}
function hit(battle, enemy) {
  enemy.hp -= 1;
  enemy.flash = 0.16;
  const armoredWindup = enemy.phase === "windup" && enemy.kind !== "shade";
  if (!armoredWindup) {
    enemy.phase = "stagger";
    enemy.timer = enemy.kind === "shade" ? 0.24 : 0.12;
  }
  spark(battle, enemy.x, enemy.y, "#ffe6b3");
  const [dx, dy] = direction(enemy.x - battle.hero.x, enemy.y - battle.hero.y);
  if (!armoredWindup) position(enemy, dx, dy, 7, 1, enemy.size);
  if (enemy.hp <= 0) {
    battle.defeated += 1;
    battle.score = Math.min(maxScore, battle.score + ENEMY_SCORE);
  }
}

// Mutates an isolated battle state once per game tick. No browser or randomness dependency.
export function stepBattle(battle, input, delta) {
  if (battle.status !== "playing") return battle;
  const dt = clamp(delta, 0, 0.05);
  const h = battle.hero;
  battle.time += dt;
  for (const key of [
    "attackCd",
    "attackTime",
    "dodgeCd",
    "dodgeTime",
    "invincible",
    "flash",
  ]) {
    h[key] = Math.max(0, h[key] - dt);
  }
  for (const spark of battle.sparks) spark.life -= dt;
  battle.sparks = battle.sparks.filter((s) => s.life > 0);
  let dx = Number(Boolean(input.right)) - Number(Boolean(input.left));
  let dy = Number(Boolean(input.down)) - Number(Boolean(input.up));
  if (dx || dy) {
    [dx, dy] = direction(dx, dy);
    if (h.dodgeTime === 0 && h.attackTime === 0) {
      h.fx = dx;
      h.fy = dy;
    }
  }
  if (input.dodge && h.dodgeCd === 0 && h.attackTime === 0) {
    h.dodgeCd = DODGE_COOLDOWN;
    h.dodgeTime = 0.19;
    h.invincible = 0.36;
    if (dx || dy) {
      h.fx = dx;
      h.fy = dy;
    }
    spark(battle, h.x, h.y, "#b7e7fb");
  }
  if (h.dodgeTime > 0) position(h, h.fx, h.fy, 540, dt);
  else position(h, dx, dy, h.attackTime > 0 ? 160 : 225, dt);
  if (input.attack && h.attackCd === 0 && h.dodgeTime === 0) {
    h.attackCd = ATTACK_COOLDOWN;
    h.attackTime = 0.19;
    // Auto-face the nearest target so keyboard and touch combat feel equally precise.
    const enemies = battle.enemies.filter((enemy) => enemy.hp > 0);
    const nearest = enemies.reduce(
      (best, enemy) =>
        length(enemy.x - h.x, enemy.y - h.y) <
        (best ? length(best.x - h.x, best.y - h.y) : Infinity)
          ? enemy
          : best,
      null,
    );
    if (
      nearest &&
      length(nearest.x - h.x, nearest.y - h.y) <= ATTACK_RANGE + nearest.size
    ) {
      [h.fx, h.fy] = direction(nearest.x - h.x, nearest.y - h.y);
    }
    for (const enemy of enemies) {
      const range = length(enemy.x - h.x, enemy.y - h.y);
      const [ex, ey] = direction(enemy.x - h.x, enemy.y - h.y);
      if (
        range <= ATTACK_RANGE + enemy.size * 0.35 &&
        (ex * h.fx + ey * h.fy >= -0.1 || range < 44)
      )
        hit(battle, enemy);
    }
  }
  for (const enemy of battle.enemies) {
    if (enemy.hp <= 0) continue;
    enemy.flash = Math.max(0, enemy.flash - dt);
    enemy.timer = Math.max(0, enemy.timer - dt);
    const distance = length(h.x - enemy.x, h.y - enemy.y);
    const [ex, ey] = direction(h.x - enemy.x, h.y - enemy.y);
    const reach = enemy.size + 28;
    if (enemy.phase === "windup") {
      if (enemy.timer === 0) {
        if (distance <= reach + 13 && h.invincible === 0) {
          h.hp = Math.max(0, h.hp - enemy.damage);
          h.invincible = 0.46;
          h.flash = 0.25;
          position(h, ex, ey, 23, 1);
          spark(battle, h.x, h.y, "#fa8997");
        }
        enemy.phase = "recovery";
        enemy.timer = enemy.recovery;
      }
    } else if (enemy.phase === "stagger" || enemy.phase === "recovery") {
      if (enemy.timer === 0) enemy.phase = "approach";
    } else {
      enemy.fx = ex;
      enemy.fy = ey;
      if (distance <= reach) {
        enemy.phase = "windup";
        enemy.timer = enemy.windup;
      } else if (enemy.timer === 0)
        position(enemy, ex, ey, enemy.speed, dt, enemy.size);
    }
  }
  // Gentle separation stops enemies from occupying the same space or trapping the hero.
  for (let i = 0; i < battle.enemies.length; i++) {
    const a = battle.enemies[i];
    if (a.hp <= 0) continue;
    for (let j = i + 1; j < battle.enemies.length; j++) {
      const b = battle.enemies[j];
      if (b.hp <= 0) continue;
      const distance = length(a.x - b.x, a.y - b.y) || 1;
      const minimum = (a.size + b.size) * 0.76;
      if (distance < minimum) {
        const [sx, sy] = direction(a.x - b.x, a.y - b.y);
        position(a, sx, sy, (minimum - distance) * 0.5, 1, a.size);
        position(b, -sx, -sy, (minimum - distance) * 0.5, 1, b.size);
      }
    }
  }
  if (h.hp <= 0) battle.status = "lost";
  else if (battle.enemies.every((enemy) => enemy.hp <= 0)) {
    battle.score = Math.min(maxScore, battle.score + STAGE_BONUS);
    battle.status = battle.index === stages.length - 1 ? "won" : "cleared";
  }
  return battle;
}

export function progressRecord(battle) {
  if (battle.status !== "cleared" && battle.status !== "won") return null;
  return {
    highest_level: battle.index + 1,
    best_score: clamp(Math.floor(battle.score), 0, maxScore),
    completed: battle.status === "won",
  };
}
