import Phaser from "phaser";
import {
  VIEW_WIDTH,
  VIEW_HEIGHT,
  PLAYER_SPEED,
  JUMP_SPEED,
  GRAVITY,
  levels,
  progressRecord,
} from "./levels";

const WHITE = 0xf5f3ff;
class SkyboundScene extends Phaser.Scene {
  constructor({ input, onState, onProgress, startLevel }) {
    super("skybound");
    this.controls = input;
    this.onState = onState;
    this.onProgress = onProgress;
    this.startLevel = startLevel;
  }
  init(data = {}) {
    this.index = data.index ?? this.startLevel ?? 0;
    this.scoreBefore = data.score ?? 0;
    this.deaths = data.deaths ?? 0;
    this.status = "playing";
    this.collected = 0;
    this.jumpHeld = false;
    this.landing = true;
  }
  create() {
    const level = levels[this.index];
    this.physics.world.resume();
    this.physics.world.setBounds(0, 0, level.width, 760);
    this.cameras.main.setBounds(0, 0, level.width, VIEW_HEIGHT);
    this.drawWorld(level);
    this.makeTextures();
    this.platforms = this.physics.add.staticGroup();
    const terrain = this.add.graphics();
    for (const [x, y, w] of level.platforms) {
      const solid = this.platforms
        .create(x + w / 2, y + 12, "solid")
        .setDisplaySize(w, 24)
        .setVisible(false);
      solid.refreshBody();
      terrain.fillStyle(level.rock, 1);
      terrain.fillTriangle(
        x,
        y + 14,
        x + w,
        y + 14,
        x + w * 0.56,
        Math.min(y + 125, 560),
      );
      terrain.fillStyle(level.rock, 1);
      terrain.fillRoundedRect(x, y, w, 36, 9);
      terrain.fillStyle(level.ground, 1);
      terrain.fillRoundedRect(x, y - 4, w, 13, 6);
      terrain.fillStyle(0xffffff, 0.18);
      terrain.fillRoundedRect(x + 7, y - 2, w - 14, 3, 2);
      terrain.lineStyle(3, 0xffffff, 0.09);
      terrain.beginPath();
      terrain.moveTo(x + w * 0.2, y + 28);
      terrain.lineTo(x + w * 0.55, Math.min(y + 109, 550));
      terrain.strokePath();
      this.drawTufts(x, y, w, level.ground);
    }
    this.shards = this.physics.add.staticGroup();
    for (const [x, y] of level.shards) {
      const gem = this.shards.create(x, y, "shard");
      gem.refreshBody();
      this.tweens.add({
        targets: gem,
        angle: 12,
        y: y - 8,
        duration: 760 + (x % 3) * 130,
        yoyo: true,
        repeat: -1,
        ease: "Sine.inOut",
        onUpdate: () => {
          if (gem.active) gem.refreshBody();
        },
      });
    }
    this.hazards = this.physics.add.staticGroup();
    for (const [x, y] of level.spikes) {
      const hazard = this.hazards.create(x, y - 10, "spikes");
      hazard.refreshBody();
    }
    const [px, py] = level.portal;
    const door = this.add.graphics();
    door.fillStyle(0x2d254d, 1);
    door.fillRoundedRect(px - 31, py - 34, 62, 83, 25);
    door.lineStyle(5, 0xbda8f4, 1);
    door.strokeRoundedRect(px - 28, py - 31, 56, 76, 23);
    this.portalRing = this.add
      .ellipse(px, py + 7, 41, 68, 0x7664af, 0.8)
      .setStrokeStyle(3, 0xc7baff);
    this.tweens.add({
      targets: this.portalRing,
      alpha: 0.5,
      duration: 900,
      yoyo: true,
      repeat: -1,
    });
    this.portal = this.physics.add
      .staticImage(px, py + 7, "solid")
      .setDisplaySize(46, 70)
      .setVisible(false);
    this.portal.refreshBody();
    this.player = this.physics.add.sprite(62, 392, "explorer").setDepth(10);
    this.player.body.setSize(28, 45).setOffset(8, 7);
    this.player.setMaxVelocity(PLAYER_SPEED, 700);
    this.physics.add.collider(this.player, this.platforms);
    this.physics.add.overlap(this.player, this.shards, (_player, gem) =>
      this.collect(gem),
    );
    this.physics.add.overlap(this.player, this.hazards, () =>
      this.fail("Watch out for spikes!"),
    );
    this.physics.add.overlap(this.player, this.portal, () =>
      this.reachPortal(),
    );
    this.cameras.main.startFollow(this.player, true, 0.1, 0.07);
    this.cameras.main.setDeadzone(130, 200);
    this.keys = this.input.keyboard.addKeys({
      left: "LEFT",
      right: "RIGHT",
      up: "UP",
      a: "A",
      d: "D",
      w: "W",
      space: "SPACE",
    });
    this.hint = this.add
      .text(
        16,
        VIEW_HEIGHT - 19,
        "Collect every shard, then find the portal.",
        {
          fontFamily: "system-ui",
          fontSize: "14px",
          fontStyle: "bold",
          color: "#f3efff",
          backgroundColor: "#20223b",
          padding: { x: 10, y: 5 },
        },
      )
      .setScrollFactor(0)
      .setOrigin(0, 1)
      .setDepth(30);
    this.emitState();
  }
  drawWorld(level) {
    const bg = this.add.graphics().setScrollFactor(0);
    bg.fillStyle(level.sky, 1);
    bg.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    bg.fillStyle(0xffebd1, 0.88);
    bg.fillCircle(795, 92, 49);
    for (let i = 0; i < 36; i++) {
      bg.fillStyle(WHITE, 0.18 + (i % 3) * 0.15);
      bg.fillCircle(
        (i * 127 + 39) % VIEW_WIDTH,
        (i * 61 + 21) % 260,
        1 + (i % 4 === 0 ? 1 : 0),
      );
    }
    bg.fillStyle(level.horizon, 0.45);
    for (let x = 0; x < VIEW_WIDTH; x += 155)
      bg.fillTriangle(x - 70, 440, x + 195, 440, x + 40, 180 + (x % 120));
    bg.fillStyle(0xffffff, 0.09);
    for (let i = 0; i < 7; i++) {
      bg.fillEllipse((i * 173 + 80) % VIEW_WIDTH, 325 + (i % 3) * 55, 245, 55);
    }
    bg.fillStyle(0x181829, 0.22);
    bg.fillRect(0, 480, VIEW_WIDTH, 60);
    const far = this.add.graphics().setScrollFactor(0.36);
    for (let i = 0; i < Math.ceil(level.width / 250) + 3; i++) {
      const x = i * 260 + 160,
        y = 180 + ((i * 53) % 170);
      far.fillStyle(level.rock, 0.56);
      far.fillTriangle(x, y, x + 130, y, x + 75, y + 76);
      far.fillStyle(level.ground, 0.47);
      far.fillRoundedRect(x, y - 7, 130, 14, 5);
    }
  }
  drawTufts(x, y, w, color) {
    const grass = this.add.graphics();
    for (let i = 0; i < Math.floor(w / 29); i++) {
      const gx = x + 14 + i * 29;
      if (gx > x + w - 8) continue;
      grass.fillStyle(color, 0.9);
      grass.fillTriangle(
        gx - 5,
        y - 5,
        gx + 4,
        y - 5,
        gx - 1,
        y - 15 - (i % 3) * 4,
      );
      if (i % 4 === 0) {
        grass.fillStyle(0xffdbc1, 0.9);
        grass.fillCircle(gx + 4, y - 11, 2.7);
      }
    }
  }
  makeTextures() {
    const temp = this.make.graphics({ add: false });
    if (!this.textures.exists("solid")) {
      temp.fillStyle(WHITE, 1);
      temp.fillRect(0, 0, 16, 16);
      temp.generateTexture("solid", 16, 16);
      temp.clear();
    }
    if (!this.textures.exists("explorer")) {
      temp.fillStyle(0x29243c);
      temp.fillRoundedRect(10, 40, 10, 12, 4);
      temp.fillRoundedRect(25, 40, 10, 12, 4);
      temp.fillStyle(0x8864d7);
      temp.fillRoundedRect(8, 23, 29, 24, 8);
      temp.fillStyle(0xccabea);
      temp.fillTriangle(7, 29, 1, 42, 15, 38);
      temp.fillStyle(0xffd5af);
      temp.fillCircle(23, 16, 13);
      temp.fillStyle(0x443451);
      temp.fillRoundedRect(10, 2, 27, 12, 7);
      temp.fillStyle(0xd7baf9);
      temp.fillRoundedRect(8, 11, 30, 5, 2);
      temp.fillStyle(0x322a45);
      temp.fillCircle(27, 18, 2);
      temp.fillCircle(34, 18, 2);
      temp.lineStyle(2, 0x9d6790);
      temp.beginPath();
      temp.moveTo(27, 23);
      temp.lineTo(31, 24);
      temp.strokePath();
      temp.fillStyle(0xf9d881);
      temp.fillRoundedRect(18, 33, 9, 6, 2);
      temp.generateTexture("explorer", 44, 55);
      temp.clear();
    }
    if (!this.textures.exists("shard")) {
      temp.fillStyle(0xffedc2, 0.18);
      temp.fillCircle(17, 17, 17);
      temp.fillStyle(0xffd766);
      temp.fillPoints(
        [
          { x: 17, y: 1 },
          { x: 33, y: 17 },
          { x: 17, y: 33 },
          { x: 1, y: 17 },
        ],
        true,
      );
      temp.fillStyle(0xfff5ca);
      temp.fillTriangle(17, 1, 17, 17, 1, 17);
      temp.lineStyle(2, 0xffedb4);
      temp.strokePoints(
        [
          { x: 17, y: 1 },
          { x: 33, y: 17 },
          { x: 17, y: 33 },
          { x: 1, y: 17 },
        ],
        true,
      );
      temp.generateTexture("shard", 34, 34);
      temp.clear();
    }
    if (!this.textures.exists("spikes")) {
      temp.fillStyle(0x1f2239);
      temp.fillRoundedRect(0, 17, 38, 6, 2);
      temp.fillStyle(0xfb7185);
      temp.fillTriangle(0, 18, 13, 18, 6, 0);
      temp.fillTriangle(11, 18, 26, 18, 18, 0);
      temp.fillTriangle(24, 18, 38, 18, 31, 0);
      temp.generateTexture("spikes", 38, 23);
    }
    temp.destroy();
  }
  emitState() {
    this.onState({
      level: this.index + 1,
      name: levels[this.index].name,
      collected: this.collected,
      total: levels[this.index].shards.length,
      score: this.scoreBefore + this.collected * 100,
      deaths: this.deaths,
      status: this.status,
    });
  }
  collect(gem) {
    if (this.status !== "playing" || !gem.active) return;
    gem.disableBody(true, true);
    this.collected++;
    this.cameras.main.flash(70, 240, 221, 125, false);
    if (this.collected === levels[this.index].shards.length) {
      this.portalRing.setFillStyle(0x91efd7, 0.92).setStrokeStyle(4, 0xd0fff2);
      this.hint.setText("Portal unlocked! Reach the sky gate.");
    }
    this.emitState();
  }
  reachPortal() {
    if (this.status !== "playing") return;
    if (this.collected !== levels[this.index].shards.length) {
      this.hint.setText("The sky gate needs every star shard.");
      return;
    }
    this.status = this.index === levels.length - 1 ? "won" : "cleared";
    this.player.setVelocity(0);
    this.physics.pause();
    this.onProgress(
      progressRecord(this.index, this.scoreBefore + this.collected * 100),
    );
    this.emitState();
  }
  fail(message) {
    if (this.status !== "playing") return;
    this.status = "retry";
    this.deaths++;
    this.player.setVelocity(0);
    this.physics.pause();
    this.hint.setText(message);
    this.emitState();
    this.time.delayedCall(850, () => {
      if (this.status === "retry") this.restartLevel();
    });
  }
  restartLevel() {
    this.scene.restart({
      index: this.index,
      score: this.scoreBefore,
      deaths: this.deaths,
    });
  }
  nextLevel() {
    if (this.status === "cleared")
      this.scene.restart({
        index: this.index + 1,
        score: this.scoreBefore + this.collected * 100,
        deaths: this.deaths,
      });
  }
  update() {
    if (this.status !== "playing" || !this.player) return;
    const k = this.keys,
      c = this.controls;
    const left = k.left.isDown || k.a.isDown || c.left,
      right = k.right.isDown || k.d.isDown || c.right;
    const jumping = k.space.isDown || k.up.isDown || k.w.isDown || c.jump;
    const grounded =
      this.player.body.touching.down || this.player.body.blocked.down;
    if (left !== right) {
      this.player.setVelocityX(left ? -PLAYER_SPEED : PLAYER_SPEED);
      this.player.setFlipX(left);
    } else this.player.setVelocityX(0);
    if (jumping && !this.jumpHeld && grounded) {
      this.player.setVelocityY(-JUMP_SPEED);
    }
    this.jumpHeld = jumping;
    this.player.x = Phaser.Math.Clamp(
      this.player.x,
      20,
      levels[this.index].width - 20,
    );
    if (this.player.y > VIEW_HEIGHT + 45)
      this.fail("A little too far! Try that jump again.");
  }
}
export function createSkyboundGame(parent, options) {
  const scene = new SkyboundScene(options);
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: VIEW_WIDTH,
    height: VIEW_HEIGHT,
    backgroundColor: "#283d62",
    pixelArt: false,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: {
      default: "arcade",
      arcade: { gravity: { y: GRAVITY }, debug: false },
    },
    render: { antialias: true, powerPreference: "low-power" },
    scene,
    fps: { target: 60, forceSetTimeOut: false },
    audio: { noAudio: true },
  });
  return { game, scene };
}
