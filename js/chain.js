export class AnchorChain {
  constructor(config) {
    this.id = config.id || "anchor-chain";
    this.capstanId = config.capstanId || "main-capstan";
    this.anchorXRatio = config.anchorXRatio ?? 0.5;
    this.anchorYRatio = config.anchorYRatio ?? 0.14;

    this.maxLength = config.maxLength ?? 100;
    this.minLength = config.minLength ?? 20;
    this.windPerStep = config.windPerStep ?? 12;

    this.currentLength = config.initialLength ?? this.maxLength;
    this.targetLength = this.currentLength;
    this.linkOffset = 0;

    this.capstanPoint = { x: 0, y: 0 };
    this.anchorPoint = { x: 0, y: 0 };
    this.tension = 0;
    this.state = "slack"; // "slack" | "taut" | "winding" | "unwinding"
    this.tensionFlash = 0;
  }

  resize(walkable, capstans) {
    this.anchorPoint = {
      x: walkable.x + Math.floor(walkable.width * this.anchorXRatio),
      y: walkable.y + Math.floor(walkable.height * this.anchorYRatio),
    };

    const capstan = capstans.find((c) => c.id === this.capstanId);
    if (capstan) {
      this.capstanPoint = { x: capstan.x, y: capstan.y };
    }
  }

  wind(amount = this.windPerStep) {
    const prev = this.targetLength;
    this.targetLength = Math.max(this.minLength, this.targetLength - amount);
    if (this.targetLength < prev) {
      this.state = "winding";
      this.tensionFlash = 1;
    }
  }

  unwind(amount = this.windPerStep) {
    const prev = this.targetLength;
    this.targetLength = Math.min(this.maxLength, this.targetLength + amount);
    if (this.targetLength > prev) {
      this.state = "unwinding";
    }
  }

  update(dt, capstan, overrideAnchorPoint = null) {
    if (capstan) {
      this.capstanPoint = { x: capstan.x, y: capstan.y };
    }
    if (overrideAnchorPoint) {
      this.anchorPoint = { x: overrideAnchorPoint.x, y: overrideAnchorPoint.y };
    }

    const diff = this.targetLength - this.currentLength;
    if (Math.abs(diff) > 0.05) {
      const blend = 1 - Math.exp(-8 * dt);
      const delta = diff * blend;
      this.currentLength += delta;
      this.linkOffset += delta * 0.9;
      this.state = diff < 0 ? "winding" : "unwinding";
    } else {
      this.currentLength = this.targetLength;
      this.state = this.tension > 0.7 ? "taut" : "slack";
    }

    const span = Math.max(1, this.maxLength - this.minLength);
    this.tension = Math.max(0, Math.min(1, 1 - (this.currentLength - this.minLength) / span));
    this.tensionFlash = Math.max(0, this.tensionFlash - dt * 2.2);
  }

  getState() {
    return {
      id: this.id,
      capstanId: this.capstanId,
      capstanPoint: { ...this.capstanPoint },
      anchorPoint: { ...this.anchorPoint },
      currentLength: this.currentLength,
      maxLength: this.maxLength,
      minLength: this.minLength,
      tension: this.tension,
      tensionPercent: Math.round(this.tension * 100),
      linkOffset: this.linkOffset,
      state: this.state,
      tensionFlash: this.tensionFlash,
    };
  }
}
