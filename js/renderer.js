import { CONFIG } from "./config.js";

export class Renderer {
  constructor(canvas, config = CONFIG) {
    if (!canvas) {
      throw new Error(`Canvas element not found.`);
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Unable to initialize 2D canvas context.");
    }

    this.canvas = canvas;
    this.ctx = ctx;
    this.config = config;
  }

  resize(width, height, dpr) {
    this.canvas.width = Math.floor(width * dpr);
    this.canvas.height = Math.floor(height * dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  render(state) {
    this.drawBackground(state.width, state.height);
    this.drawEmbers(state.embers);
    this.drawTitle(state.width, state.height);
    if (state.player) {
      this.drawPlayer(state.player);
    }
  }

  drawBackground(width, height) {
    const { colors } = this.config;
    const gradient = this.ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.05,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.65
    );
    gradient.addColorStop(0, colors.bgInner);
    gradient.addColorStop(0.55, colors.bgMid);
    gradient.addColorStop(1, colors.bgOuter);

    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, width, height);
  }

  drawEmbers(embers) {
    const { colors } = this.config;
    for (const ember of embers) {
      const flicker = 0.7 + 0.3 * Math.sin(ember.phase);
      const alpha = ember.alpha * flicker;

      this.ctx.beginPath();
      this.ctx.arc(ember.x, ember.y, ember.radius, 0, Math.PI * 2);
      this.ctx.fillStyle = `rgba(${colors.emberFill}, ${alpha.toFixed(3)})`;
      this.ctx.shadowColor = colors.emberGlow;
      this.ctx.shadowBlur = ember.radius * 4;
      this.ctx.fill();
    }
    this.ctx.shadowBlur = 0;
  }

  drawTitle(width, height) {
    const { title, colors, titleStyle } = this.config;
    const centerX = width / 2;
    const centerY = height / 2;
    const fontSize = Math.max(
      titleStyle.minFontSize,
      Math.min(titleStyle.maxFontSize, Math.floor(width * titleStyle.widthRatio))
    );

    this.ctx.save();
    this.ctx.textAlign = "center";
    this.ctx.textBaseline = "middle";

    this.ctx.font = `${titleStyle.fontWeight} ${fontSize}px ${titleStyle.fontFamily}`;
    this.ctx.fillStyle = colors.titleText;
    this.ctx.shadowColor = colors.titleGlow;
    this.ctx.shadowBlur = titleStyle.glowBlur;
    this.ctx.fillText(title, centerX, centerY);

    this.ctx.shadowBlur = 0;
    const lineWidth = Math.min(titleStyle.dividerMaxWidth, width * titleStyle.dividerWidthRatio);
    const lineY = centerY + fontSize * titleStyle.dividerOffsetRatio;
    const lineGradient = this.ctx.createLinearGradient(
      centerX - lineWidth / 2,
      0,
      centerX + lineWidth / 2,
      0
    );
    lineGradient.addColorStop(0, colors.dividerEdge);
    lineGradient.addColorStop(0.5, colors.dividerPeak);
    lineGradient.addColorStop(1, colors.dividerEdge);

    this.ctx.strokeStyle = lineGradient;
    this.ctx.lineWidth = titleStyle.dividerLineWidth;
    this.ctx.beginPath();
    this.ctx.moveTo(centerX - lineWidth / 2, lineY);
    this.ctx.lineTo(centerX + lineWidth / 2, lineY);
    this.ctx.stroke();

    this.ctx.restore();
  }

  drawPlayer(player) {
    const { colors } = this.config.player;
    const ctx = this.ctx;
    const r = player.radius;
    const sway = player.state === "moving" ? Math.sin(player.walkCycle) * 2.5 : 0;

    ctx.save();
    ctx.translate(player.x, player.y);

    // Ground shadow
    ctx.beginPath();
    ctx.ellipse(0, r * 0.65, r * 0.9, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fillStyle = colors.shadow;
    ctx.fill();

    // Rotate character toward facing direction
    ctx.rotate(player.facing + Math.PI / 2);

    // Shoulders / tunic
    ctx.beginPath();
    ctx.ellipse(0, 2, r * 0.95, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fillStyle = colors.tunic;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = colors.outline;
    ctx.stroke();

    // Leather apron front
    ctx.beginPath();
    ctx.roundRect(-r * 0.45, -r * 0.25, r * 0.9, r * 0.72, 4);
    ctx.fillStyle = colors.apron;
    ctx.fill();
    ctx.stroke();

    // Left hand
    ctx.beginPath();
    ctx.arc(-r * 0.78, -r * 0.25 + sway, r * 0.24, 0, Math.PI * 2);
    ctx.fillStyle = colors.skin;
    ctx.fill();
    ctx.stroke();

    // Right hand + forging hammer
    const rightHandY = -r * 0.25 - sway;
    ctx.save();
    ctx.translate(r * 0.78, rightHandY);
    ctx.fillStyle = colors.hammerHandle;
    ctx.fillRect(-2.5, -r * 0.95, 5, r * 1.15);
    ctx.strokeRect(-2.5, -r * 0.95, 5, r * 1.15);

    ctx.fillStyle = colors.hammerHead;
    ctx.fillRect(-7, -r * 1.08, 14, 7);
    ctx.strokeRect(-7, -r * 1.08, 14, 7);
    ctx.restore();

    ctx.beginPath();
    ctx.arc(r * 0.78, rightHandY, r * 0.24, 0, Math.PI * 2);
    ctx.fillStyle = colors.skin;
    ctx.fill();
    ctx.stroke();

    // Head
    ctx.beginPath();
    ctx.arc(0, -1, r * 0.56, 0, Math.PI * 2);
    ctx.fillStyle = colors.skin;
    ctx.fill();
    ctx.stroke();

    // Bandana / forge cap
    ctx.beginPath();
    ctx.arc(0, 1, r * 0.54, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.closePath();
    ctx.fillStyle = colors.bandana;
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}
