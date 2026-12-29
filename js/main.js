import { CONFIG } from "./config.js";
import { Game } from "./game.js";
import { InputManager } from "./input.js";
import { Renderer } from "./renderer.js";

class GameApp {
  constructor(config = CONFIG) {
    this.config = config;
    this.canvas = document.getElementById(config.canvasId);
    this.game = new Game(config);
    this.renderer = new Renderer(this.canvas, config);
    this.input = new InputManager(this.canvas, config);

    this.rafId = null;
    this.isRunning = false;

    this.handleResize = this.handleResize.bind(this);
    this.loop = this.loop.bind(this);
  }

  handleResize() {
    this.game.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio);
    const state = this.game.getState();
    this.renderer.resize(state.width, state.height, state.dpr);
  }

  update(dt) {
    this.game.update(dt, this.input);
    this.input.endFrame();
  }

  render() {
    this.renderer.render(this.game.getState());
  }

  loop(timestamp) {
    if (!this.isRunning) {
      return;
    }

    const dt = this.game.computeDeltaTime(timestamp);
    this.update(dt);
    this.render();

    this.rafId = window.requestAnimationFrame(this.loop);
  }

  start() {
    if (this.isRunning) {
      return;
    }

    this.isRunning = true;
    this.game.resetTiming();
    this.input.attach();
    window.addEventListener("resize", this.handleResize);
    this.handleResize();
    this.rafId = window.requestAnimationFrame(this.loop);
  }

  stop() {
    if (!this.isRunning) {
      return;
    }

    this.isRunning = false;
    this.input.detach();
    window.removeEventListener("resize", this.handleResize);
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}

const app = new GameApp(CONFIG);
app.start();
