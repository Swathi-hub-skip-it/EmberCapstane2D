import { CONFIG } from "./config.js";

export class Player {
  constructor(config = CONFIG.player) {
    this.config = config;
    this.x = 0;
    this.y = 0;
    this.radius = config.radius;
    this.vx = 0;
    this.vy = 0;
    this.facing = -Math.PI / 2;
    this.state = "idle";
    this.walkCycle = 0;
    this.initialized = false;
  }

  reset(bounds) {
    this.x = bounds.width / 2;
    this.y = bounds.height * this.config.spawnYOffsetRatio;
    this.vx = 0;
    this.vy = 0;
    this.facing = -Math.PI / 2;
    this.state = "idle";
    this.walkCycle = 0;
    this.clampToBounds(bounds);
    this.initialized = true;
  }

  clampToBounds(bounds) {
    const pad = this.config.boundaryPadding + this.radius;
    const minX = Math.min(pad, bounds.width / 2);
    const maxX = Math.max(bounds.width - pad, bounds.width / 2);
    const minY = Math.min(pad, bounds.height / 2);
    const maxY = Math.max(bounds.height - pad, bounds.height / 2);

    if (this.x < minX) {
      this.x = minX;
      this.vx = 0;
    } else if (this.x > maxX) {
      this.x = maxX;
      this.vx = 0;
    }

    if (this.y < minY) {
      this.y = minY;
      this.vy = 0;
    } else if (this.y > maxY) {
      this.y = maxY;
      this.vy = 0;
    }
  }

  update(dt, moveVector, bounds) {
    const { speed, acceleration, friction } = this.config;
    const targetVx = moveVector.x * speed;
    const targetVy = moveVector.y * speed;
    const hasInput = moveVector.x !== 0 || moveVector.y !== 0;

    // Frame-rate independent exponential smoothing for acceleration and friction
    const response = hasInput ? acceleration : friction;
    const blend = 1 - Math.exp(-response * dt);

    this.vx += (targetVx - this.vx) * blend;
    this.vy += (targetVy - this.vy) * blend;

    // Snap tiny residual velocity to zero for crisp stops
    if (!hasInput && Math.hypot(this.vx, this.vy) < 1) {
      this.vx = 0;
      this.vy = 0;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.clampToBounds(bounds);

    const currentSpeed = Math.hypot(this.vx, this.vy);
    if (currentSpeed > 6) {
      this.state = "moving";
      this.facing = Math.atan2(this.vy, this.vx);
      this.walkCycle += (currentSpeed / speed) * dt * 12;
    } else {
      this.state = "idle";
      this.walkCycle = 0;
    }
  }

  getState() {
    return {
      x: this.x,
      y: this.y,
      radius: this.radius,
      vx: this.vx,
      vy: this.vy,
      facing: this.facing,
      state: this.state,
      walkCycle: this.walkCycle,
    };
  }
}
