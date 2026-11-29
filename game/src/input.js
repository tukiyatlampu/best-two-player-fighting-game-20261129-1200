// Input: one shape for every way a fighter can be steered.
// A frame of intent is { left, right, jump, block, quick, heavy, special }
// with edge-triggered buttons resolved by the simulation. The keyboard
// builds one for each human player, the AI builds one from the same
// simulation state, and the screenshot scenes replay recorded ones.

export function blankIntent() {
  return {
    left: false, right: false, jump: false, block: false,
    quick: false, heavy: false, special: false,
  };
}

const KEYMAPS = [
  { // Player 1: WASD + F/G/H
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    quick: 'KeyF', heavy: 'KeyG', special: 'KeyH',
  },
  { // Player 2: arrows + K/L/;
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    quick: 'KeyK', heavy: 'KeyL', special: 'Semicolon',
  },
];

export class Keyboard {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    addEventListener('keydown', (event) => {
      if (!event.repeat) this.pressed.add(event.code);
      this.down.add(event.code);
      if (event.code.startsWith('Arrow')) event.preventDefault();
    });
    addEventListener('keyup', (event) => {
      this.down.delete(event.code);
    });
    addEventListener('blur', () => {
      this.down.clear();
      this.pressed.clear();
    });
  }

  /** Intent for player `index` (0 or 1) from the keys currently held. */
  intent(index) {
    const map = KEYMAPS[index];
    const intent = blankIntent();
    intent.left = this.down.has(map.left);
    intent.right = this.down.has(map.right);
    intent.jump = this.down.has(map.jump);
    intent.block = this.down.has(map.block);
    intent.quick = this.down.has(map.quick);
    intent.heavy = this.down.has(map.heavy);
    intent.special = this.down.has(map.special);
    return intent;
  }

  /** True once per physical press of `code`; consumed by menus. */
  wasPressed(code) {
    if (!this.pressed.has(code)) return false;
    this.pressed.delete(code);
    return true;
  }

  endFrame() {
    this.pressed.clear();
  }
}

/** A steering source that replays a fixed script of intents, one per step. */
export class Script {
  constructor(steps) {
    this.steps = steps; // array of partial intents, merged over blankIntent()
    this.index = 0;
  }

  next() {
    const part = this.steps[this.index] ?? {};
    this.index += 1;
    return Object.assign(blankIntent(), part);
  }
}

/** Build a script from compact [steps, partialIntent] runs. */
export function scriptOf(...runs) {
  const steps = [];
  for (const [count, part] of runs) {
    for (let i = 0; i < count; i += 1) steps.push(part);
  }
  return new Script(steps);
}
