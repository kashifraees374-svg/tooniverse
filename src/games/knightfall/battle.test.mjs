import test from "node:test";
import assert from "node:assert/strict";
import {
  ARENA,
  ATTACK_COOLDOWN,
  DODGE_COOLDOWN,
  HERO_HEALTH,
  createBattle,
  maxScore,
  progressRecord,
  stages,
  stepBattle,
} from "./battle.js";

function run(battle, input, seconds, rate = 60) {
  for (
    let tick = 0;
    tick < Math.ceil(seconds * rate) && battle.status === "playing";
    tick++
  ) {
    stepBattle(battle, input, 1 / rate);
  }
  return battle;
}

test("stage names, foe counts and maximum cumulative score are bounded", () => {
  assert.equal(stages.length, 3);
  assert.deepEqual(
    stages.map((stage) => stage.foes.length),
    [3, 4, 5],
  );
  assert.equal(maxScore, 1800);
});

test("keyboard/touch direction input respects the arena boundaries", () => {
  const battle = createBattle();
  battle.enemies = [];
  // Retain an inert foe so the battle does not clear during the movement test.
  battle.enemies.push({
    ...createBattle().enemies[0],
    timer: 100,
    x: 850,
    y: 435,
  });
  run(battle, { left: true, up: true }, 3);
  assert.ok(battle.hero.x >= ARENA.left + 20);
  assert.ok(battle.hero.y >= ARENA.top + 20);
  assert.ok(battle.hero.x < 120);
  assert.ok(battle.hero.y < 130);
});

test("slashes hit nearby foes, not distant ones, and respect cooldown", () => {
  const battle = createBattle();
  const [enemy, distant] = battle.enemies;
  enemy.x = battle.hero.x + 65;
  enemy.y = battle.hero.y;
  distant.x = battle.hero.x - 300;
  distant.y = battle.hero.y;
  const hp = enemy.hp;
  const distantHp = distant.hp;
  stepBattle(battle, { attack: true }, 1 / 60);
  assert.equal(enemy.hp, hp - 1);
  assert.equal(distant.hp, distantHp);
  assert.equal(battle.hero.attackCd, ATTACK_COOLDOWN);
  stepBattle(battle, { attack: true }, 1 / 60);
  assert.equal(enemy.hp, hp - 1);
});

test("incoming charged hits damage the knight; dodge provides invulnerability", () => {
  function prepared() {
    const battle = createBattle();
    const enemy = battle.enemies[0];
    enemy.x = battle.hero.x + 37;
    enemy.y = battle.hero.y;
    enemy.phase = "windup";
    enemy.timer = 0;
    return battle;
  }
  const hit = prepared();
  stepBattle(hit, {}, 1 / 60);
  assert.ok(hit.hero.hp < HERO_HEALTH);
  const dodge = prepared();
  stepBattle(dodge, { dodge: true }, 0.001);
  assert.equal(dodge.hero.hp, HERO_HEALTH);
  assert.equal(dodge.hero.dodgeCd, DODGE_COOLDOWN);
  assert.ok(dodge.hero.invincible > 0);
});

test("all three arenas can be completed using the same held Slash and Dodge controls", () => {
  for (const rate of [25, 60, 120]) {
    let score = 0;
    for (let level = 0; level < stages.length; level++) {
      const battle = run(
        createBattle(level, score),
        { attack: true, dodge: true },
        80,
        rate,
      );
      const record = progressRecord(battle);
      assert.ok(
        record,
        "level " + (level + 1) + " at " + rate + "fps is beatable",
      );
      assert.equal(record.highest_level, level + 1);
      assert.equal(record.completed, level === stages.length - 1);
      assert.deepEqual(
        progressRecord(stepBattle(battle, { attack: true }, 1)),
        record,
        "completed battle cannot score again",
      );
      score = record.best_score;
    }
    assert.equal(score, maxScore);
  }
});

test("the knight can lose and retried arenas start with fresh health", () => {
  const final = run(createBattle(2), { attack: true }, 60);
  assert.equal(final.status, "lost");
  assert.equal(final.hero.hp, 0);
  assert.equal(progressRecord(final), null);
  const retry = createBattle(2, final.scoreBefore);
  assert.equal(retry.hero.hp, HERO_HEALTH);
  assert.equal(retry.status, "playing");
  assert.equal(retry.score, 0);
});
