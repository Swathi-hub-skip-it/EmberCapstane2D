import { CONFIG } from "./config.js";
import { Game } from "./game.js";
import { Renderer } from "./renderer.js";

function init() {
  const canvas = document.getElementById(CONFIG.canvasId);
  const game = new Game(CONFIG);
  const renderer = new Renderer(canvas, CONFIG);

  function handleResize() {
    game.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio);
    const state = game.getState();
    renderer.resize(state.width, state.height, state.dpr);
  }

  function loop(timestamp) {
    const dt = game.computeDeltaTime(timestamp);
    game.update(dt);
    renderer.render(game.getState());
    window.requestAnimationFrame(loop);
  }

  window.addEventListener("resize", handleResize);
  handleResize();
  window.requestAnimationFrame(loop);
}

init();
