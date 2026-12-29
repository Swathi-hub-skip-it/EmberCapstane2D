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
}
