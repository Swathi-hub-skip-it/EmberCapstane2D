export class Capstan {
  constructor(config) {
    this.id = config.id || "capstan";
    this.label = config.label || "Capstan";
    this.xRatio = config.xRatio ?? 0.5;
    this.yRatio = config.yRatio ?? 0.52;
    this.radius = config.radius ?? 26;
    this.interactRadius = config.interactRadius ?? 62;

    this.maxAngularSpeed = config.maxAngularSpeed ?? 2.8;
    this.angularAccel = config.angularAccel ?? 8;
    this.angularFriction = config.angularFriction ?? 3.5;

    this.x = 0;
    this.y = 0;
    this.angle = config.initialAngle ?? 0;
    this.angularVelocity = 0;
    this.direction = 0; // -1 CCW, 0 idle, 1 CW
    this.state = "idle"; // "idle" | "engaged" | "spinning"
    this.heat = 0.25;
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

  update(dt, { engaged = false, turnInput = 0 } = {}) {
    const hasTurn = engaged && turnInput !== 0;
    const targetSpeed = hasTurn ? turnInput * this.maxAngularSpeed : 0;
    const response = hasTurn ? this.angularAccel : this.angularFriction;
    const blend = 1 - Math.exp(-response * dt);

    this.angularVelocity += (targetSpeed - this.angularVelocity) * blend;

    if (!hasTurn && Math.abs(this.angularVelocity) < 0.02) {
      this.angularVelocity = 0;
    }

    this.angle = (this.angle + this.angularVelocity * dt) % (Math.PI * 2);

    if (this.angularVelocity > 0.02) {
      this.direction = 1;
    } else if (this.angularVelocity < -0.02) {
      this.direction = -1;
    } else {
      this.direction = 0;
    }

    if (hasTurn) {
      this.state = "engaged";
    } else if (this.direction !== 0) {
      this.state = "spinning";
    } else {
      this.state = "idle";
    }

    const targetHeat = hasTurn ? 1 : this.direction !== 0 ? 0.65 : 0.25;
    this.heat += (targetHeat - this.heat) * (1 - Math.exp(-4 * dt));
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
      angularVelocity: this.angularVelocity,
      direction: this.direction,
      state: this.state,
      heat: this.heat,
    };
  }
}
