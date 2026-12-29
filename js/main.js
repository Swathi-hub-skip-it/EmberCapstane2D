(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const state = {
    width: 0,
    height: 0,
    dpr: 1,
    embers: [],
    lastTime: 0,
  };

  function createEmber(randomY = false) {
    return {
      x: Math.random() * state.width,
      y: randomY ? Math.random() * state.height : state.height + Math.random() * 40,
      radius: 1 + Math.random() * 2.2,
      speedY: 18 + Math.random() * 34,
      driftX: (Math.random() - 0.5) * 18,
      alpha: 0.25 + Math.random() * 0.6,
      flickerSpeed: 2 + Math.random() * 4,
      phase: Math.random() * Math.PI * 2,
    };
  }

  function resize() {
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.width = window.innerWidth;
    state.height = window.innerHeight;

    canvas.width = Math.floor(state.width * state.dpr);
    canvas.height = Math.floor(state.height * state.dpr);
    canvas.style.width = `${state.width}px`;
    canvas.style.height = `${state.height}px`;

    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

    const targetCount = Math.max(24, Math.min(70, Math.floor((state.width * state.height) / 18000)));
    while (state.embers.length < targetCount) {
      state.embers.push(createEmber(true));
    }
    if (state.embers.length > targetCount) {
      state.embers.length = targetCount;
    }
  }

  function update(dt) {
    for (const ember of state.embers) {
      ember.y -= ember.speedY * dt;
      ember.x += Math.sin(ember.phase) * ember.driftX * dt;
      ember.phase += ember.flickerSpeed * dt;

      if (ember.y < -20 || ember.x < -20 || ember.x > state.width + 20) {
        Object.assign(ember, createEmber(false));
      }
    }
  }

  function drawBackground() {
    const gradient = ctx.createRadialGradient(
      state.width / 2,
      state.height / 2,
      Math.min(state.width, state.height) * 0.05,
      state.width / 2,
      state.height / 2,
      Math.max(state.width, state.height) * 0.65
    );
    gradient.addColorStop(0, "#1c1816");
    gradient.addColorStop(0.55, "#101216");
    gradient.addColorStop(1, "#07080a");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, state.width, state.height);
  }

  function drawEmbers() {
    for (const ember of state.embers) {
      const flicker = 0.7 + 0.3 * Math.sin(ember.phase);
      const alpha = ember.alpha * flicker;

      ctx.beginPath();
      ctx.arc(ember.x, ember.y, ember.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 138, 56, ${alpha.toFixed(3)})`;
      ctx.shadowColor = "rgba(255, 96, 24, 0.85)";
      ctx.shadowBlur = ember.radius * 4;
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  function drawTitle() {
    const centerX = state.width / 2;
    const centerY = state.height / 2;
    const fontSize = Math.max(32, Math.min(76, Math.floor(state.width * 0.075)));

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.font = `700 ${fontSize}px Georgia, "Times New Roman", serif`;
    ctx.fillStyle = "#ffefe0";
    ctx.shadowColor = "rgba(255, 108, 28, 0.65)";
    ctx.shadowBlur = 24;
    ctx.fillText("EMBER CAPSTAN", centerX, centerY);

    ctx.shadowBlur = 0;
    const lineWidth = Math.min(280, state.width * 0.42);
    const lineGradient = ctx.createLinearGradient(
      centerX - lineWidth / 2,
      0,
      centerX + lineWidth / 2,
      0
    );
    lineGradient.addColorStop(0, "rgba(255, 138, 56, 0)");
    lineGradient.addColorStop(0.5, "rgba(255, 138, 56, 0.85)");
    lineGradient.addColorStop(1, "rgba(255, 138, 56, 0)");

    ctx.strokeStyle = lineGradient;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX - lineWidth / 2, centerY + fontSize * 0.68);
    ctx.lineTo(centerX + lineWidth / 2, centerY + fontSize * 0.68);
    ctx.stroke();

    ctx.restore();
  }

  function loop(timestamp) {
    if (!state.lastTime) {
      state.lastTime = timestamp;
    }
    const dt = Math.min((timestamp - state.lastTime) / 1000, 0.05);
    state.lastTime = timestamp;

    update(dt);
    drawBackground();
    drawEmbers();
    drawTitle();

    window.requestAnimationFrame(loop);
  }

  window.addEventListener("resize", resize);
  resize();
  window.requestAnimationFrame(loop);
})();
