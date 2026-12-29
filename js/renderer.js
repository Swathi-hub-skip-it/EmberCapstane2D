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
    if (state.room) {
      this.drawRoom(state.room, state.activeZone);
    }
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

  drawRoom(room, activeZone = null) {
    const { colors } = this.config.room;
    const ctx = this.ctx;
    const { walkable, walls, hearth, channels, capstans, chains, barges, obstacles, zones, tileSize } = room;

    ctx.save();

    // Iron floor plates
    ctx.fillStyle = colors.floorBase;
    ctx.fillRect(walkable.x, walkable.y, walkable.width, walkable.height);

    ctx.save();
    ctx.beginPath();
    ctx.rect(walkable.x, walkable.y, walkable.width, walkable.height);
    ctx.clip();

    for (let y = walkable.y, row = 0; y < walkable.y + walkable.height; y += tileSize, row++) {
      for (let x = walkable.x, col = 0; x < walkable.x + walkable.width; x += tileSize, col++) {
        if ((row + col) % 2 === 1) {
          ctx.fillStyle = colors.floorAlt;
          ctx.fillRect(x, y, tileSize, tileSize);
        }

        // Plate seam
        ctx.strokeStyle = colors.floorSeam;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, tileSize, tileSize);

        // Corner rivets
        ctx.fillStyle = colors.rivet;
        const inset = 6;
        const corners = [
          [x + inset, y + inset],
          [x + tileSize - inset, y + inset],
          [x + inset, y + tileSize - inset],
          [x + tileSize - inset, y + tileSize - inset],
        ];
        for (const [rx, ry] of corners) {
          ctx.beginPath();
          ctx.arc(rx, ry, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Recessed barge / molten channels
    for (const ch of channels) {
      ctx.fillStyle = colors.channelRim;
      ctx.beginPath();
      ctx.roundRect(ch.x - 4, ch.y - 4, ch.width + 8, ch.height + 8, 5);
      ctx.fill();

      ctx.fillStyle = colors.channelGlow;
      ctx.beginPath();
      ctx.roundRect(ch.x, ch.y, ch.width, ch.height, 3);
      ctx.fill();

      ctx.fillStyle = colors.channelCore;
      ctx.beginPath();
      ctx.roundRect(ch.x + 4, ch.y + Math.floor(ch.height * 0.28), Math.max(0, ch.width - 8), Math.max(2, Math.floor(ch.height * 0.44)), 2);
      ctx.fill();
    }

    // Warm hearth light spill on floor
    const spill = ctx.createRadialGradient(
      hearth.glowX,
      hearth.glowY,
      10,
      hearth.glowX,
      hearth.glowY,
      hearth.glowRadius
    );
    spill.addColorStop(0, colors.hearthGlowInner);
    spill.addColorStop(0.35, colors.hearthGlowMid);
    spill.addColorStop(1, colors.hearthGlowOuter);
    ctx.fillStyle = spill;
    ctx.fillRect(walkable.x, walkable.y, walkable.width, walkable.height);

    ctx.restore();

    // Stone walls
    for (const wall of walls) {
      ctx.fillStyle = colors.wallBase;
      ctx.fillRect(wall.x, wall.y, wall.width, wall.height);

      ctx.strokeStyle = colors.wallMortar;
      ctx.lineWidth = 2;
      ctx.strokeRect(wall.x, wall.y, wall.width, wall.height);

      // Stone highlight edge
      ctx.fillStyle = colors.wallTop;
      ctx.fillRect(wall.x + 3, wall.y + 3, Math.max(0, wall.width - 6), Math.max(0, Math.min(6, wall.height - 6)));
    }

    // Hearth recess on top wall
    ctx.fillStyle = colors.hearthOuter;
    ctx.beginPath();
    ctx.roundRect(hearth.x - 6, hearth.y - 4, hearth.width + 12, hearth.height + 10, 6);
    ctx.fill();

    const core = ctx.createLinearGradient(0, hearth.y, 0, hearth.y + hearth.height);
    core.addColorStop(0, "#fff0a8");
    core.addColorStop(0.5, "#ff7b24");
    core.addColorStop(1, "#7d1d08");
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.roundRect(hearth.x, hearth.y, hearth.width, hearth.height, 4);
    ctx.fill();

    // Non-solid interactive zones
    for (const zone of zones || []) {
      const isActive = activeZone && activeZone.id === zone.id;
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = isActive ? 2.5 : 1.5;
      ctx.strokeStyle = isActive ? "rgba(255, 190, 95, 0.9)" : "rgba(255, 145, 70, 0.35)";
      ctx.fillStyle = isActive ? "rgba(255, 145, 60, 0.14)" : "rgba(255, 145, 60, 0.04)";
      ctx.beginPath();
      if (zone.shape === "circle") {
        ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
      } else {
        ctx.roundRect(zone.x, zone.y, zone.width, zone.height, 6);
      }
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Solid workshop obstacles
    for (const obs of obstacles || []) {
      ctx.save();
      ctx.fillStyle = obs.shape === "circle" ? "#3a4552" : "#4a4642";
      ctx.strokeStyle = "#181513";
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (obs.shape === "circle") {
        ctx.arc(obs.x, obs.y, obs.radius, 0, Math.PI * 2);
      } else {
        ctx.roundRect(obs.x, obs.y, obs.width, obs.height, 4);
      }
      ctx.fill();
      ctx.stroke();

      // Subtle label for testing
      if (obs.label) {
        ctx.fillStyle = "rgba(244, 230, 212, 0.65)";
        ctx.font = '600 10px "Georgia", serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        if (obs.shape === "circle") {
          ctx.fillText(obs.label, obs.x, obs.y);
        } else {
          ctx.fillText(obs.label, obs.x + obs.width / 2, obs.y + obs.height / 2);
        }
      }
      ctx.restore();
    }

    // Heavy barges inside workshop channels
    for (const barge of barges || []) {
      this.drawBarge(barge);
    }

    // Anchor chains connected to capstans
    for (const chain of chains || []) {
      this.drawChain(chain);
    }

    // Reusable rotating cinder-hearth capstans
    for (const capstan of capstans || []) {
      this.drawCapstan(capstan, activeZone && activeZone.capstanId === capstan.id);
    }

    ctx.restore();
  }

  drawBarge(barge) {
    const ctx = this.ctx;
    ctx.save();

    // Destination marker inside channel
    const dest = barge.destinationPoint;
    ctx.strokeStyle = barge.atDestination
      ? "rgba(120, 230, 140, 0.85)"
      : "rgba(255, 190, 95, 0.55)";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(dest.x, dest.y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Hull shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.roundRect(barge.x - barge.width / 2, barge.y - barge.height / 2 + 4, barge.width, barge.height, 5);
    ctx.fill();

    // Heavy iron hull
    ctx.fillStyle = barge.state === "arrived" ? "#3b4f44" : "#383d44";
    ctx.strokeStyle = barge.state === "hauling" ? "#ffbe5f" : "#15171a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(barge.x - barge.width / 2, barge.y - barge.height / 2, barge.width, barge.height, 5);
    ctx.fill();
    ctx.stroke();

    // Glowing ember cargo inside barge
    ctx.fillStyle = "#d95b22";
    ctx.beginPath();
    ctx.roundRect(barge.x - barge.width * 0.3, barge.y - barge.height * 0.25, barge.width * 0.6, barge.height * 0.5, 3);
    ctx.fill();

    ctx.restore();
  }

  drawChain(chain) {
    const ctx = this.ctx;
    const { capstanPoint: a, anchorPoint: b, tension, tensionFlash, linkOffset } = chain;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) return;

    // Sag diminishes as tension increases
    const sag = (1 - tension) * 26;
    const midX = (a.x + b.x) / 2;
    const midY = (a.y + b.y) / 2 + sag;

    ctx.save();

    // Base shadow line
    ctx.beginPath();
    ctx.moveTo(a.x, a.y + 3);
    ctx.quadraticCurveTo(midX, midY + 3, b.x, b.y + 3);
    ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
    ctx.lineWidth = 6;
    ctx.stroke();

    // Tension glow under taut chain
    if (tension > 0.35 || tensionFlash > 0.1) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(midX, midY, b.x, b.y);
      ctx.strokeStyle = `rgba(255, 130, 45, ${(tension * 0.45 + tensionFlash * 0.35).toFixed(2)})`;
      ctx.lineWidth = 8;
      ctx.stroke();
    }

    // Individual iron links along the curve
    const linkSpacing = 12;
    const steps = Math.max(3, Math.floor(dist / linkSpacing));
    const linkColor =
      tension > 0.75 ? "#ff9e52" : tension > 0.4 ? "#b58b67" : "#78808a";

    for (let i = 0; i <= steps; i++) {
      let t = (i / steps + (linkOffset % linkSpacing) / (dist || 1)) % 1;
      if (t < 0) t += 1;
      const omt = 1 - t;
      const px = omt * omt * a.x + 2 * omt * t * midX + t * t * b.x;
      const py = omt * omt * a.y + 2 * omt * t * midY + t * t * b.y;

      const tx = 2 * omt * (midX - a.x) + 2 * t * (b.x - midX);
      const ty = 2 * omt * (midY - a.y) + 2 * t * (b.y - midY);
      const angle = Math.atan2(ty, tx);

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angle);
      ctx.strokeStyle = i % 2 === 0 ? linkColor : "#3a3f46";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.5, 3, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Forged anchor bollard at anchor point
    ctx.beginPath();
    ctx.arc(b.x, b.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#3a3d42";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = tension > 0.75 ? "#ffaa55" : "#181a1f";
    ctx.stroke();

    // Subtle tension readout near midpoint
    ctx.font = '600 10px "Georgia", serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = tension > 0.75 ? "#ffbe6b" : "rgba(244, 230, 212, 0.7)";
    ctx.fillText(`${chain.tensionPercent}%`, midX, midY - 12);

    ctx.restore();
  }

  drawCapstan(capstan, isHighlighted = false) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(capstan.x, capstan.y);

    // Subtle wobble when locked pawl blocks backward rotation
    const wobble = capstan.lockFlash > 0 ? Math.sin(capstan.lockFlash * Math.PI * 5) * 0.06 : 0;

    ctx.save();
    ctx.rotate(capstan.angle + wobble);

    // Ratchet teeth around outer drum
    const teeth = capstan.stepsPerRevolution || 8;
    ctx.fillStyle = capstan.clickFlash > 0.1 ? "#ffbe5f" : "#555b63";
    for (let i = 0; i < teeth; i++) {
      const a = (i * Math.PI * 2) / teeth;
      ctx.save();
      ctx.rotate(a);
      ctx.fillRect(capstan.radius - 2, -3, 7, 6);
      ctx.restore();
    }

    // Spoke bars
    ctx.strokeStyle = "#6e4b2c";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (capstan.radius * 0.4), Math.sin(a) * (capstan.radius * 0.4));
      ctx.lineTo(Math.cos(a) * (capstan.radius * 1.45), Math.sin(a) * (capstan.radius * 1.45));
      ctx.stroke();

      // End iron caps
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (capstan.radius * 1.45), Math.sin(a) * (capstan.radius * 1.45), 3.5, 0, Math.PI * 2);
      ctx.fillStyle = "#8a929c";
      ctx.fill();
    }

    // Iron drum body
    ctx.beginPath();
    ctx.arc(0, 0, capstan.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#3c3f45";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle =
      capstan.lockFlash > 0.1
        ? "#ff5540"
        : capstan.clickFlash > 0.1 || isHighlighted
        ? "#ffbe5f"
        : "#16181c";
    ctx.stroke();

    // Inner iron ring & rivets
    ctx.beginPath();
    ctx.arc(0, 0, capstan.radius * 0.72, 0, Math.PI * 2);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#22252a";
    ctx.stroke();

    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (capstan.radius * 0.72), Math.sin(a) * (capstan.radius * 0.72), 2, 0, Math.PI * 2);
      ctx.fillStyle = "#777e87";
      ctx.fill();
    }

    // Glowing cinder-hearth core
    const heat = capstan.heat ?? 0.25;
    ctx.beginPath();
    ctx.arc(0, 0, capstan.radius * 0.4, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, ${Math.floor(110 + heat * 80)}, ${Math.floor(35 + heat * 35)}, 1)`;
    ctx.shadowColor = "rgba(255, 110, 30, 0.9)";
    ctx.shadowBlur = 8 + heat * 14;
    ctx.fill();

    ctx.restore();

    // Fixed pawl latch (top edge)
    ctx.fillStyle = capstan.lockFlash > 0.1 ? "#ff5540" : capstan.locked ? "#d9a05b" : "#9aa1a8";
    ctx.beginPath();
    ctx.moveTo(0, -capstan.radius - 1);
    ctx.lineTo(-6, -capstan.radius - 11);
    ctx.lineTo(6, -capstan.radius - 11);
    ctx.closePath();
    ctx.fill();

    // Step counter & action feedback
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (isHighlighted || capstan.steps > 0) {
      ctx.font = '600 11px "Georgia", serif';
      ctx.fillStyle = "rgba(244, 230, 212, 0.85)";
      ctx.fillText(
        `Steps: ${capstan.steps} (${capstan.totalDegrees}°)`,
        0,
        capstan.radius + 26
      );
    }

    if (capstan.feedbackText) {
      ctx.font = '700 12px "Georgia", serif';
      ctx.fillStyle = capstan.lockFlash > 0.1 ? "#ff6b57" : "#ffd07a";
      const floatY = -capstan.radius - 22 - (1 - capstan.feedbackTimer / 0.75) * 10;
      ctx.fillText(capstan.feedbackText, 0, floatY);
    }

    ctx.restore();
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
