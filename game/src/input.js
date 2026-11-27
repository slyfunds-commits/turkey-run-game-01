// input.js: keyboard + mouse, one job. It owns the listeners and hands the game a
// plain state object each frame — the simulation never touches the DOM itself.
// In a headless test the constructor takes no target and the state is driven by hand.
export const KEYS = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
};

export class Input {
  constructor(target) {
    this.held = { up: false, down: false, left: false, right: false };
    this.dash = false;
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false };
    this.target = target || null;
    if (target && target.addEventListener) {
      target.addEventListener('keydown', (event) => this.onKey(event, true));
      target.addEventListener('keyup', (event) => this.onKey(event, false));
      target.addEventListener('mousedown', (event) => this.onMouse(event));
      target.addEventListener('mousemove', (event) => this.onMouseMove(event));
    }
  }

  onKey(event, down) {
    for (const [name, codes] of Object.entries(KEYS)) {
      if (codes.includes(event.code)) {
        this.held[name] = down;
        if (down) this.pressed.add(name);
      }
    }
    if (event.code === 'Space') {
      this.dash = down;
      if (down) this.pressed.add('dash');
      if (event.preventDefault) event.preventDefault();
    }
    if (down) this.pressed.add(event.code);
  }

  onMouse(event) {
    this.mouse.clicked = true;
    this.mouse.x = event.clientX || 0;
    this.mouse.y = event.clientY || 0;
  }

  onMouseMove(event) {
    this.mouse.x = event.clientX || 0;
    this.mouse.y = event.clientY || 0;
  }

  // The movement vector for this frame, normalised, plus whether dash is held.
  vector() {
    let x = (this.held.right ? 1 : 0) - (this.held.left ? 1 : 0);
    let y = (this.held.down ? 1 : 0) - (this.held.up ? 1 : 0);
    if (x !== 0 && y !== 0) {
      x *= Math.SQRT1_2;
      y *= Math.SQRT1_2;
    }
    return { x, y, dash: this.dash };
  }

  // True once for a key pressed since the last frame; call after reading.
  wasPressed(code) {
    return this.pressed.has(code);
  }

  // Drive the state by hand (headless tests and the autopilot use this, never the DOM).
  setHeld(name, down) {
    if (name in this.held) this.held[name] = down;
  }

  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}
