// Gobble Run — keyboard, mouse and touch input, in one small object.
// The game polls it each frame; a key press is an edge (justPressed)
// so a jump fires once per tap, not once per held frame.

const KEYMAP = {
  jump: ['Space', 'ArrowUp', 'KeyW'],
  slide: ['ArrowDown', 'KeyS'],
  dash: ['ShiftLeft', 'ShiftRight', 'ArrowRight', 'KeyD'],
  restart: ['KeyR', 'Enter'],
  pause: ['KeyP', 'Escape'],
  mute: ['KeyM'],
};

export class Input {
  constructor(canvas, onFirstGesture) {
    this.down = new Set();
    this.pressed = new Set(); // edges, consumed at the end of each frame
    this.pointerX = 0;
    this.pointerY = 0;
    this.pointerPressed = false;
    this.gestureDone = false;
    this.onFirstGesture = onFirstGesture;

    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.down.add(e.code);
      this.gesture();
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => {
      this.down.clear();
      this.pressed.clear();
    });

    canvas.addEventListener('pointerdown', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.pointerX = (e.clientX - rect.left) * (canvas.width / rect.width);
      this.pointerY = (e.clientY - rect.top) * (canvas.height / rect.height);
      this.pointerPressed = true;
      this.pressed.add('Pointer');
      this.gesture();
    });
    canvas.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.pointerX = (e.clientX - rect.left) * (canvas.width / rect.width);
      this.pointerY = (e.clientY - rect.top) * (canvas.height / rect.height);
    });
    canvas.addEventListener('pointerup', () => {
      this.pointerPressed = false;
    });
  }

  gesture() {
    if (!this.gestureDone) {
      this.gestureDone = true;
      if (this.onFirstGesture) this.onFirstGesture();
    }
  }

  held(action) {
    return KEYMAP[action].some((code) => this.down.has(code));
  }

  justPressed(action) {
    if (action === 'jump') {
      if (this.pressed.has('Pointer')) return true;
    }
    return KEYMAP[action].some((code) => this.pressed.has(code));
  }

  // Call once per frame after the game has read the edges.
  endFrame() {
    this.pressed.clear();
    this.pointerPressed = false;
  }
}
