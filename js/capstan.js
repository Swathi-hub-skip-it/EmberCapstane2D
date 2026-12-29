export class Capstan {
  constructor(config) {
    this.id = config.id || "capstan";
    this.label = config.label || "Capstan";
    this.xRatio = config.xRatio ?? 0.5;
    this.yRatio = config.yRatio ?? 0.52;
    this.radius = config.radius ?? 26;
    this.interactRadius = config.interactRadius ?? 62;

    this.stepsPerRevolution = config.stepsPerRevolution ?? 8;
    this.stepAngle = (Math.PI * 2) / this.stepsPerRevolution;
    this.snapSpeed = config.snapSpeed ?? 14;

    this.x = 0;
    this.y = 0;
    this.angle = config.initialAngle ?? 0;
    this.targetAngle = this.angle;
    this.totalRotation = 0;
    this.steps = 0;

    this.locked = true;
    this.direction = 0; // 0 idle, 1 CW
    this.state = "idle"; // "idle" | "engaged" | "locked"
    this.heat = 0.25;

    // Feedback timers (0..1)
    this.clickFlash = 0;
    this.lockFlash = 0;
    this.feedbackText = "";
    this.feedbackTimer = 0;
  }

  resize(walkable) {
    this.x = walkable.x + Math.floor(walkable.width * this.xRatio);
    this.y = walkable.y + Math.floor(walkable.height * this.yRatio);
  }

  getCollider() {
    return {
      id: this.id,
      shape: "circle",
      solid: true,
      x: this.x,
      y: this.y,
      radius: this.radius,
    };
  }

  getInteractionZone() {
    return {
      id: `${this.id}-zone`,
      capstanId: this.id,
      label: this.label,
      shape: "circle",
      interactive: true,
      x: this.x,
      y: this.y,
      radius: this.interactRadius,
    };
  }

  ratchetStep() {
    this.steps += 1;
    this.targetAngle += this.stepAngle;
    this.totalRotation += this.stepAngle;
    this.direction = 1;
    this.state = "engaged";
    this.locked = false;
    this.clickFlash = 1;
    this.heat = Math.min(1, this.heat + 0.35);

    const deg = Math.round((this.stepAngle * 180) / Math.PI);
    this.feedbackText = `CLICK +${deg}°`;
    this.feedbackTimer = 0.75;
  }

  attemptReverse() {
    if (this.locked) {
      this.lockFlash = 1;
      this.state = "locked";
      this.direction = 0;
      this.feedbackText = "LOCKED";
      this.feedbackTimer = 0.75;
      return false;
    }
    return true;
  }

  update(dt) {
    const diff = this.targetAngle - this.angle;
    if (Math.abs(diff) > 0.002) {
      const blend = 1 - Math.exp(-this.snapSpeed * dt);
      this.angle += diff * blend;
      this.state = "engaged";
      this.direction = 1;
      this.locked = false;
    } else {
      this.angle = this.targetAngle;
      this.direction = 0;
      this.locked = true;
      if (this.lockFlash <= 0.05) {
        this.state = "idle";
      }
    }

    // Decay visual feedback timers
    this.clickFlash = Math.max(0, this.clickFlash - dt * 2.6);
    this.lockFlash = Math.max(0, this.lockFlash - dt * 2.6);
    if (this.feedbackTimer > 0) {
      this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
      if (this.feedbackTimer === 0) {
        this.feedbackText = "";
      }
    }

    // Cool down glow smoothly toward resting heat
    const targetHeat = this.state === "engaged" ? 0.95 : 0.25;
    this.heat += (targetHeat - this.heat) * (1 - Math.exp(-2.8 * dt));
  }

  getState() {
    return {
      id: this.id,
      label: this.label,
      x: this.x,
      y: this.y,
      radius: this.radius,
      interactRadius: this.interactRadius,
      angle: this.angle,
      targetAngle: this.targetAngle,
      totalRotation: this.totalRotation,
      totalDegrees: Math.round((this.totalRotation * 180) / Math.PI),
      steps: this.steps,
      stepsPerRevolution: this.stepsPerRevolution,
      locked: this.locked,
      direction: this.direction,
      state: this.state,
      heat: this.heat,
      clickFlash: this.clickFlash,
      lockFlash: this.lockFlash,
      feedbackText: this.feedbackText,
      feedbackTimer: this.feedbackTimer,
    };
  }
}
