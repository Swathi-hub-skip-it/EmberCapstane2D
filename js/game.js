import { CONFIG } from "./config.js";
import {
  isCircleInCircle,
  isCircleInRect,
  resolveCircleCircle,
  resolveCircleRect,
} from "./collision.js";
import { Player } from "./player.js";
import { Room } from "./room.js";

export class Game {
  constructor(config = CONFIG) {
    this.config = config;
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.embers = [];
    this.room = new Room(config.room);
    this.player = new Player(config.player);
    this.activeZone = null;
    this.lastTime = 0;
  }

  resize(width, height, devicePixelRatio = 1) {
    this.dpr = Math.min(devicePixelRatio || 1, this.config.maxDpr);
    this.width = width;
    this.height = height;

    this.room.resize(this.width, this.height);
    const bounds = this.room.getWalkableBounds();
    if (!this.player.initialized) {
      this.player.reset({
        width: bounds.x + bounds.width,
        height: bounds.y + bounds.height,
      });
      this.player.x = bounds.x + bounds.width / 2;
      this.player.y = bounds.y + bounds.height * 0.72;
    } else {
      this.clampPlayerToRoom();
    }

    this.syncEmberCount();
  }

  clampPlayerToRoom() {
    const b = this.room.getWalkableBounds();
    const pad = this.player.radius + 6;
    const minX = b.x + pad;
    const maxX = b.x + b.width - pad;
    const minY = b.y + pad;
    const maxY = b.y + b.height - pad;

    if (this.player.x < minX) {
      this.player.x = minX;
      this.player.vx = 0;
    } else if (this.player.x > maxX) {
      this.player.x = maxX;
      this.player.vx = 0;
    }

    if (this.player.y < minY) {
      this.player.y = minY;
      this.player.vy = 0;
    } else if (this.player.y > maxY) {
      this.player.y = maxY;
      this.player.vy = 0;
    }
  }

  resetPlayer() {
    const b = this.room.getWalkableBounds();
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.state = "idle";
    this.player.x = b.x + b.width / 2;
    this.player.y = b.y + b.height * 0.72;
  }

  resolveCollisions() {
    const roomState = this.room.getState();

    // Stone walls
    for (const wall of roomState.walls) {
      resolveCircleRect(this.player, wall);
    }

    // Solid capstans
    for (const capstan of this.room.capstans) {
      resolveCircleCircle(this.player, capstan.getCollider());
    }

    // Solid workshop obstacles
    for (const obstacle of roomState.obstacles) {
      if (!obstacle.solid) continue;
      if (obstacle.shape === "circle") {
        resolveCircleCircle(this.player, obstacle);
      } else {
        resolveCircleRect(this.player, obstacle);
      }
    }

    // Non-solid interactive zones
    this.activeZone = null;
    for (const zone of roomState.zones) {
      if (!zone.interactive) continue;
      const inside =
        zone.shape === "circle"
          ? isCircleInCircle(this.player, zone)
          : isCircleInRect(this.player, zone);
      if (inside) {
        this.activeZone = zone;
        break;
      }
    }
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
    this.resolveCollisions();
    this.clampPlayerToRoom();

    // Update reusable ratchet-driven cinder-hearth capstans
    const stepPressed =
      input &&
      (input.wasActionPressed("interact") ||
        input.wasActionPressed("rotateCW"));
    const reversePressed = input && input.wasActionPressed("rotateCCW");
    const unwindPressed = input && input.wasKeyPressed("KeyU");

    for (const capstan of this.room.capstans) {
      const engaged = Boolean(this.activeZone && this.activeZone.capstanId === capstan.id);
      if (engaged && stepPressed) {
        capstan.ratchetStep();
        for (const chain of this.room.chains) {
          if (chain.capstanId === capstan.id) chain.wind();
        }
      } else if (engaged && reversePressed) {
        capstan.attemptReverse();
      } else if (engaged && unwindPressed) {
        for (const chain of this.room.chains) {
          if (chain.capstanId === capstan.id) chain.unwind();
        }
      }
      capstan.update(dt);
    }

    for (const barge of this.room.barges) {
      const chain = this.room.chains.find((ch) => ch.id === barge.chainId);
      barge.update(dt, chain);
    }

    for (const chain of this.room.chains) {
      const capstan = this.room.capstans.find((c) => c.id === chain.capstanId);
      const barge = this.room.barges.find((b) => b.chainId === chain.id);
      chain.update(dt, capstan, barge ? barge.getAnchorPoint() : null);
    }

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
      room: this.room.getState(),
      player: this.player.getState(),
      activeZone: this.activeZone,
    };
  }
}
