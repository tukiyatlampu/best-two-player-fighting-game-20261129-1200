// GELORA — Harbor Brawl. Shared stage and timing constants.
// One fixed simulation step everywhere: the live game, the AI, and the
// staged screenshot scenes all advance through the same step function,
// so a screenshot is a frame the real rules can actually reach.

export const VIEW = {
  width: 1280,
  height: 720,
  groundY: 612, // y of the dock planks the fighters stand on
  stageLeft: 56,
  stageRight: 1224,
};

export const STEP = 1 / 60; // fixed simulation step, seconds
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2; // best of three

export const GRAVITY = 2100; // px per second^2
export const JUMP_VELOCITY = -880;
export const WALK_SPEED = 265;

export const METER_MAX = 100;
export const METER_ON_HIT_DEALT = 9;
export const METER_ON_HIT_TAKEN = 6;
export const SPECIAL_COST = 50;

export const HITSTOP_LIGHT = 0.045;
export const HITSTOP_HEAVY = 0.085;
export const HITSTOP_SPECIAL = 0.12;
