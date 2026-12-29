import { CONFIG } from "./config.js";
import { Player } from "./player.js";

export class Game {
  constructor(config = CONFIG) {
    this.config = config;
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.embers = [];
    this.player = new Player(config.player);
    this.lastTime = 0;
  }

  resize(width, height, devicePixelRatio = 1) {
    this.dpr = Math.min(devicePixelRatio || 1, this.config.maxDpr);
    this.width = width;
    this.height = height;

    const bounds = { width: this.width, height: this.height };
    if (!this.player.initialized) {
      this.player.reset(bounds);
    } else {
      this.player.clampToBounds(bounds);
    }

    this.syncEmberCount();
  }

  resetPlayer() {
    this.player.reset({ width: this.width, height: this.height });
  }

  syncEmberCount() {
    const { minCount, maxCount, areaPerEmber } = this.config.embers;
    const targetCount = Math.max(
      minCount,
      Math.min(maxCount, Math.floor((this.width * this.height) / areaPerEmber))
    );

    while (this.embers.length < targetCount) {
      this.embers.push(this.createEmber(true));
    }

    if (this.embers.length > targetCount) {
      this.embers.length = targetCount;
    }
  }

  createEmber(randomY = false) {
    const e = this.config.embers;
    return {
      x: Math.random() * this.width,
      y: randomY ? Math.random() * this.height : this.height + Math.random() * e.spawnPadding,
      radius: e.minRadius + Math.random() * e.radiusRange,
      speedY: e.minSpeedY + Math.random() * e.speedYRange,
      driftX: (Math.random() - 0.5) * e.driftXRange,
      alpha: e.minAlpha + Math.random() * e.alphaRange,
      flickerSpeed: e.minFlickerSpeed + Math.random() * e.flickerSpeedRange,
      phase: Math.random() * Math.PI * 2,
    };
  }

  resetTiming() {
    this.lastTime = 0;
  }

  computeDeltaTime(timestamp) {
    if (!this.lastTime) {
      this.lastTime = timestamp;
    }
    const dt = Math.min((timestamp - this.lastTime) / 1000, this.config.maxDeltaTime);
    this.lastTime = timestamp;
    return dt;
  }

  update(dt, input = null) {
    const moveVector = input ? input.getMoveVector() : { x: 0, y: 0 };
    if (input) {
      this.moveInput = moveVector;
      this.interactPressed = input.wasActionPressed("interact");
      this.mouse = input.getMouseState();
    }

    this.player.update(dt, moveVector, { width: this.width, height: this.height });

    const margin = this.config.embers.despawnMargin;
    for (const ember of this.embers) {
      ember.y -= ember.speedY * dt;
      ember.x += Math.sin(ember.phase) * ember.driftX * dt;
      ember.phase += ember.flickerSpeed * dt;

      if (ember.y < -margin || ember.x < -margin || ember.x > this.width + margin) {
        Object.assign(ember, this.createEmber(false));
      }
    }
  }

  getState() {
    return {
      width: this.width,
      height: this.height,
      dpr: this.dpr,
      embers: this.embers,
      player: this.player.getState(),
    };
  }
}
