export class Barge {
  constructor(config) {
    this.id = config.id || "barge";
    this.label = config.label || "Barge";
    this.chainId = config.chainId || null;
    this.channelIndex = config.channelIndex ?? 0;

    this.width = config.width ?? 44;
    this.height = config.height ?? 26;
    this.weight = Math.max(0.5, config.weight ?? 2.2);
    this.resistance = config.resistance ?? 4.5;
    this.tensionThreshold = config.tensionThreshold ?? 0.28;

    this.minProgress = config.minProgress ?? 0.08;
    this.maxProgress = config.maxProgress ?? 0.92;
    this.progress = config.startProgress ?? this.minProgress;
    this.destinationProgress = config.destinationProgress ?? this.maxProgress;

    this.startX = 0;
    this.endX = 0;
    this.y = 0;
    this.x = 0;
    this.velocity = 0;
    this.state = "anchored"; // "anchored" | "hauling" | "arrived"
    this.atDestination = false;
  }

  resize(channels) {
    const ch = channels[this.channelIndex] || channels[0];
    if (!ch) return;

    const halfW = this.width / 2;
    this.startX = ch.x + halfW + 4;
    this.endX = ch.x + ch.width - halfW - 4;
    this.y = ch.y + ch.height / 2;
    this.syncPosition();
  }

  syncPosition() {
    this.x = this.startX + (this.endX - this.startX) * this.progress;
  }

  getAnchorPoint() {
    const dir = this.destinationProgress >= this.minProgress ? 1 : -1;
    return {
      x: this.x + dir * (this.width / 2 - 2),
      y: this.y,
    };
  }

  getDestinationPoint() {
    return {
      x: this.startX + (this.endX - this.startX) * this.destinationProgress,
      y: this.y,
    };
  }

  update(dt, chain) {
    const tension = chain ? chain.tension : 0;
    const toDest = this.destinationProgress - this.progress;
    const dist = Math.abs(toDest);

    if (dist < 0.015) {
      this.progress = this.destinationProgress;
      this.velocity = 0;
      this.state = "arrived";
      this.atDestination = true;
      this.syncPosition();
      return;
    }

    this.atDestination = false;
    const dir = Math.sign(toDest);

    if (tension >= this.tensionThreshold) {
      const pull = ((tension - this.tensionThreshold) / (1 - this.tensionThreshold)) / this.weight;
      const targetVel = dir * pull * 0.55;
      const blend = 1 - Math.exp(-3.2 * dt);
      this.velocity += (targetVel - this.velocity) * blend;
      this.state = "hauling";
    } else {
      // Heavy resistance stops barge when tension drops below threshold
      const drag = 1 - Math.exp(-this.resistance * dt);
      this.velocity *= 1 - drag;
      if (Math.abs(this.velocity) < 0.002) {
        this.velocity = 0;
      }
      this.state = Math.abs(this.velocity) > 0.002 ? "hauling" : "anchored";
    }

    this.progress = Math.max(
      this.minProgress,
      Math.min(this.maxProgress, this.progress + this.velocity * dt)
    );
    this.syncPosition();
  }

  getState() {
    return {
      id: this.id,
      label: this.label,
      chainId: this.chainId,
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
      weight: this.weight,
      progress: this.progress,
      progressPercent: Math.round(this.progress * 100),
      velocity: this.velocity,
      state: this.state,
      atDestination: this.atDestination,
      destinationPoint: this.getDestinationPoint(),
      anchorPoint: this.getAnchorPoint(),
    };
  }
}
