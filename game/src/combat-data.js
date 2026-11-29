// Combat data: the single source of truth for both fighters.
// The simulation reads startup/active/recovery/range/damage from here,
// and the renderer draws its move cards and range bars from the same
// rows, so what the card promises is what the hitbox does.
//
// Frames are simulation steps (60 per second). Range is measured in
// pixels from the attacker's centre to the tip of the strike.

export const FIGHTERS = {
  bagas: {
    id: 'bagas',
    name: 'BAGAS',
    title: 'the Crane Hook',
    job: 'Dock crane operator, Pier 7',
    height: 268, // tall vertical silhouette
    width: 74,
    walkSpeed: 232, // heavy: slower feet, longer arms
    jumpVelocity: -820,
    palette: {
      skin: '#8a5a34',
      main: '#e8641c', // crane-vest orange
      dark: '#7a2d10',
      trim: '#ffd23e',
      hair: '#191410',
      weapon: '#c8ccd4',
    },
    blurb: 'Swings a cargo hook on a chain. Slow feet, harbour-long reach; his sweep clears anything lying on the planks.',
    moves: {
      quick: {
        key: 'quick', label: 'Hook Jab', startup: 6, active: 4, recovery: 11,
        range: 118, damage: 6, chip: 1, push: 120, lift: 0,
        note: 'Fast chain jab at arm + hook length.',
      },
      heavy: {
        key: 'heavy', label: 'Chain Sweep', startup: 14, active: 6, recovery: 24,
        range: 178, damage: 11, chip: 3, push: 260, lift: 0, clearsTraps: true,
        note: 'Low sweep along the planks. Destroys a cast net.',
      },
      special: {
        key: 'special', label: 'Crane Drop', startup: 20, active: 8, recovery: 32,
        range: 214, damage: 16, chip: 4, push: 380, lift: -260, cost: 50,
        note: 'The crane drops its hook in a huge arc. Costs 50 meter.',
      },
    },
  },
  laras: {
    id: 'laras',
    name: 'LARAS',
    title: 'the Net Weaver',
    job: 'Fishnet caster, Dawn Market crew',
    height: 218, // compact, broad silhouette with the net cloak
    width: 82,
    walkSpeed: 302, // light: fastest feet in the harbour
    jumpVelocity: -940,
    palette: {
      skin: '#a06a3c',
      main: '#0f8b8d', // wet teal
      dark: '#075a5e',
      trim: '#ffe9a8',
      hair: '#241016',
      weapon: '#e8dcc0',
    },
    blurb: 'Fights inside a weighted casting net. Quick hands, short reach — her cast net turns the planks themselves into a weapon.',
    moves: {
      quick: {
        key: 'quick', label: 'Net Slap', startup: 4, active: 3, recovery: 8,
        range: 84, damage: 4, chip: 1, push: 70, lift: 0,
        note: 'Snapping slap of the weighted net edge. Starts her combos.',
      },
      heavy: {
        key: 'heavy', label: 'Anchor Kick', startup: 9, active: 5, recovery: 16,
        range: 104, damage: 8, chip: 2, push: 210, lift: -120,
        note: 'Two-foot kick with an anchor weight behind it.',
      },
      special: {
        key: 'special', label: 'Cast Net', startup: 16, active: 6, recovery: 26,
        range: 560, damage: 5, chip: 0, push: 40, lift: 0, cost: 50, projectile: true,
        note: 'Throws her net: a hit snares for 1.2s; a miss leaves a trap on the planks for 3.5s.',
      },
    },
  },
};

export const MOVE_ORDER = ['quick', 'heavy', 'special'];

/** Total frames a move occupies its fighter (startup + active + recovery). */
export function moveFrames(move) {
  return move.startup + move.active + move.recovery;
}
