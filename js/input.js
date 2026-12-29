import { CONFIG } from "./config.js";

export class InputManager {
  constructor(canvas, config = CONFIG) {
    this.canvas = canvas;
    this.controls = config.controls;
    this.preventDefaultSet = new Set(this.controls.preventDefaultKeys || []);

    this.keysHeld = new Set();
    this.keysPressed = new Set();
    this.keysReleased = new Set();

    this.mouse = {
      x: 0,
      y: 0,
      inside: false,
      isDown: false,
      clicked: false,
      released: false,
      button: 0,
    };

    this.attached = false;

    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.onMouseMove = this.onMouseMove.bind(this);
    this.onMouseDown = this.onMouseDown.bind(this);
    this.onMouseUp = this.onMouseUp.bind(this);
    this.onMouseEnter = this.onMouseEnter.bind(this);
    this.onMouseLeave = this.onMouseLeave.bind(this);
    this.onBlur = this.onBlur.bind(this);
  }

  attach() {
    if (this.attached) {
      return;
    }
    this.attached = true;

    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
    window.addEventListener("mouseup", this.onMouseUp);

    this.canvas.addEventListener("mousemove", this.onMouseMove);
    this.canvas.addEventListener("mousedown", this.onMouseDown);
    this.canvas.addEventListener("mouseenter", this.onMouseEnter);
    this.canvas.addEventListener("mouseleave", this.onMouseLeave);
  }

  detach() {
    if (!this.attached) {
      return;
    }
    this.attached = false;

    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.onBlur);
    window.removeEventListener("mouseup", this.onMouseUp);

    this.canvas.removeEventListener("mousemove", this.onMouseMove);
    this.canvas.removeEventListener("mousedown", this.onMouseDown);
    this.canvas.removeEventListener("mouseenter", this.onMouseEnter);
    this.canvas.removeEventListener("mouseleave", this.onMouseLeave);

    this.resetAll();
  }

  resetAll() {
    this.keysHeld.clear();
    this.keysPressed.clear();
    this.keysReleased.clear();
    this.mouse.isDown = false;
    this.mouse.clicked = false;
    this.mouse.released = false;
  }

  endFrame() {
    this.keysPressed.clear();
    this.keysReleased.clear();
    this.mouse.clicked = false;
    this.mouse.released = false;
  }

  updateMouseCoords(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = event.clientX - rect.left;
    this.mouse.y = event.clientY - rect.top;
  }

  onKeyDown(event) {
    const { code } = event;
    if (this.preventDefaultSet.has(code)) {
      event.preventDefault();
    }

    if (!event.repeat && !this.keysHeld.has(code)) {
      this.keysPressed.add(code);
    }
    this.keysHeld.add(code);
  }

  onKeyUp(event) {
    const { code } = event;
    if (this.preventDefaultSet.has(code)) {
      event.preventDefault();
    }

    if (this.keysHeld.has(code)) {
      this.keysHeld.delete(code);
      this.keysReleased.add(code);
    }
  }

  onMouseMove(event) {
    this.updateMouseCoords(event);
    this.mouse.inside = true;
  }

  onMouseDown(event) {
    this.updateMouseCoords(event);
    this.mouse.inside = true;
    this.mouse.isDown = true;
    this.mouse.clicked = true;
    this.mouse.button = event.button;
  }

  onMouseUp(event) {
    if (this.mouse.isDown) {
      this.updateMouseCoords(event);
      this.mouse.isDown = false;
      this.mouse.released = true;
      this.mouse.button = event.button;
    }
  }

  onMouseEnter(event) {
    this.updateMouseCoords(event);
    this.mouse.inside = true;
  }

  onMouseLeave() {
    this.mouse.inside = false;
  }

  onBlur() {
    this.resetAll();
  }

  isKeyHeld(code) {
    return this.keysHeld.has(code);
  }

  wasKeyPressed(code) {
    return this.keysPressed.has(code);
  }

  wasKeyReleased(code) {
    return this.keysReleased.has(code);
  }

  isActionHeld(action) {
    const codes = this.controls[action];
    return Array.isArray(codes) && codes.some((code) => this.keysHeld.has(code));
  }

  wasActionPressed(action) {
    const codes = this.controls[action];
    return Array.isArray(codes) && codes.some((code) => this.keysPressed.has(code));
  }

  wasActionReleased(action) {
    const codes = this.controls[action];
    return Array.isArray(codes) && codes.some((code) => this.keysReleased.has(code));
  }

  getMoveVector() {
    let x = 0;
    let y = 0;

    if (this.isActionHeld("moveLeft")) x -= 1;
    if (this.isActionHeld("moveRight")) x += 1;
    if (this.isActionHeld("moveUp")) y -= 1;
    if (this.isActionHeld("moveDown")) y += 1;

    const length = Math.hypot(x, y);
    if (length > 0) {
      x /= length;
      y /= length;
    }

    return { x, y };
  }

  getMouseState() {
    return { ...this.mouse };
  }
}
