// Simulation: the whole fighting game as a fixed-step state machine.
// No rendering, no DOM, no wall clock — step() advances exactly 1/60s of
// game time, which is what makes the staged screenshots reproducible:
// a scene is a seed plus recorded intents fed through this same code.

import {
  GRAVITY, HITSTOP_HEAVY, HITSTOP_LIGHT, HITSTOP_SPECIAL, METER_MAX,
  METER_ON_HIT_DEALT, METER_ON_HIT_TAKEN, ROUND_SECONDS, ROUNDS_TO_WIN,
  SPECIAL_COST, STEP, VIEW,
} from './config.js';
import { FIGHTERS, moveFrames } from './combat-data.js';
import { blankIntent } from './input.js';

const INTRO_STEPS = 78;
const ROUND_END_STEPS = 170;
const NET_FLY_STEPS = 54;
const TRAP_LIFE_STEPS = 210;
const SNARE_HIT_STEPS = 72;
const SNARE_TRAP_STEPS = 54;

function makeFighter(id, x, facing) {
  const data = FIGHTERS[id];
  return {
    id, data, x, y: VIEW.groundY, vx: 0, vy: 0, facing,
    hp: 100, meter: 0, wins: 0,
    state: 'idle', stateStep: 0, moveKey: null, moveHasHit: false,
    snared: 0, hitstun: 0, combo: 0, comboSteps: 0, prev: blankIntent(),
    launched: false,
  };
}

export function createFight(leftId = 'bagas', rightId = 'laras') {
  const sim = {
    stepCount: 0,
    phase: 'intro', phaseStep: 0, round: 1,
    timerSteps: ROUND_SECONDS * 60,
    fighters: [makeFighter(leftId, 380, 1), makeFighter(rightId, 900, -1)],
    projectiles: [], traps: [], events: [],
    hitstop: 0, shake: 0, roundWinner: -1, matchWinner: -1,
    lastHitBy: -1,
  };
  return sim;
}

function resetRound(sim) {
  const [a, b] = sim.fighters;
  for (const [fighter, x, facing] of [[a, 380, 1], [b, 900, -1]]) {
    fighter.x = x; fighter.y = VIEW.groundY;
    fighter.vx = 0; fighter.vy = 0; fighter.facing = facing;
    fighter.hp = 100; fighter.meter = Math.floor(fighter.meter / 2);
    fighter.state = 'idle'; fighter.stateStep = 0; fighter.moveKey = null;
    fighter.snared = 0; fighter.hitstun = 0; fighter.combo = 0; fighter.launched = false;
  }
  sim.projectiles = []; sim.traps = [];
  sim.timerSteps = ROUND_SECONDS * 60;
  sim.phase = 'intro'; sim.phaseStep = 0; sim.roundWinner = -1;
}

function bodyBox(fighter) {
  return {
    left: fighter.x - fighter.data.width / 2,
    right: fighter.x + fighter.data.width / 2,
    top: fighter.y - fighter.data.height,
    bottom: fighter.y,
  };
}

/** Horizontal segment a strike covers this step, or null when not active. */
function strikeSegment(fighter) {
  if (fighter.state !== 'attack' || !fighter.moveKey) return null;
  const move = fighter.data.moves[fighter.moveKey];
  const stepIn = fighter.stateStep;
  if (stepIn < move.startup || stepIn >= move.startup + move.active) return null;
  if (move.projectile) return null; // the net itself is the hitbox
  const from = fighter.x + fighter.facing * (fighter.data.width / 2 - 6);
  const to = fighter.x + fighter.facing * move.range;
  const low = fighter.moveKey === 'heavy' && fighter.id === 'bagas';
  return {
    left: Math.min(from, to), right: Math.max(from, to),
    top: fighter.y - (low ? 84 : 216), bottom: fighter.y - (low ? 0 : 26),
    move,
  };
}

function startMove(sim, fighter, key) {
  const move = fighter.data.moves[key];
  if (key === 'special') {
    if (fighter.meter < SPECIAL_COST) return;
    fighter.meter -= SPECIAL_COST;
  }
  fighter.state = 'attack';
  fighter.stateStep = 0;
  fighter.moveKey = key;
  fighter.moveHasHit = false;
  if (move.projectile) sim.events.push({ type: 'windup', x: fighter.x, y: fighter.y - 150 });
}

function applyHit(sim, attacker, defender, move, kind) {
  const blocking = defender.state !== 'attack' && defender.prev.block && defender.y >= VIEW.groundY && defender.snared === 0;
  // Counter-hit: catching a fighter during their startup — before
  // their own strike goes active — pays a 1.5x damage bonus. It
  // rewards reads over mashing and costs no new input: any strike
  // can counter, and a blocked hit can never counter.
  const foeMove = defender.moveKey ? defender.data.moves[defender.moveKey] : null;
  const counter = !blocking && defender.state === 'attack' && foeMove !== null
    && defender.stateStep < foeMove.startup;
  const damage = blocking ? move.chip : counter ? Math.ceil(move.damage * 1.5) : move.damage;
  defender.hp = Math.max(0, defender.hp - damage);
  attacker.meter = Math.min(METER_MAX, attacker.meter + METER_ON_HIT_DEALT);
  defender.meter = Math.min(METER_MAX, defender.meter + METER_ON_HIT_TAKEN);
  attacker.combo = attacker.comboSteps > 0 ? attacker.combo + 1 : 1;
  attacker.comboSteps = 66;
  sim.lastHitBy = sim.fighters.indexOf(attacker);
  const dir = attacker.facing;
  defender.vx = dir * move.push;
  if (!blocking && move.lift) {
    defender.vy = move.lift;
    defender.launched = true;
  }
  if (!blocking) {
    defender.state = 'hitstun';
    defender.stateStep = 0;
    defender.hitstun = 9 + move.damage;
    defender.moveKey = null;
  }
  sim.hitstop = Math.round((move.damage >= 16 ? HITSTOP_SPECIAL : move.damage >= 8 ? HITSTOP_HEAVY : HITSTOP_LIGHT) / STEP);
  sim.shake = move.damage >= 16 ? 9 : move.damage >= 8 ? 6 : 3;
  sim.events.push({
    type: blocking ? 'blocked' : 'hit', kind,
    x: defender.x, y: defender.y - defender.data.height - 18,
    amount: damage, combo: attacker.combo, counter,
  });
  if (defender.hp <= 0) {
    defender.state = 'ko';
    defender.stateStep = 0;
    sim.events.push({ type: 'ko', x: defender.x, y: defender.y - 120 });
    endRound(sim, sim.fighters.indexOf(attacker));
  }
}

function snare(sim, defender, steps, sourceX) {
  defender.snared = steps;
  defender.state = 'snared';
  defender.stateStep = 0;
  defender.moveKey = null;
  sim.events.push({ type: 'snare', x: defender.x, y: defender.y - defender.data.height - 10, sourceX });
}

function endRound(sim, winnerIndex) {
  sim.roundWinner = winnerIndex;
  sim.fighters[winnerIndex].wins += 1;
  sim.phase = 'roundEnd';
  sim.phaseStep = 0;
  if (sim.fighters[winnerIndex].wins >= ROUNDS_TO_WIN) {
    sim.matchWinner = winnerIndex;
  }
}

function stepFighter(sim, fighter, foe, intent) {
  fighter.prev = intent;
  if (fighter.state === 'ko') return;

  if (fighter.snared > 0) {
    fighter.snared -= 1;
    if (fighter.snared === 0 && fighter.state === 'snared') fighter.state = 'idle';
  }
  if (fighter.comboSteps > 0) {
    fighter.comboSteps -= 1;
    if (fighter.comboSteps === 0) fighter.combo = 0;
  }
  fighter.stateStep += 1;

  const grounded = fighter.y >= VIEW.groundY;
  const busy = fighter.state === 'attack' || fighter.state === 'hitstun' || fighter.state === 'snared';

  if (!busy && sim.phase === 'fight') {
    // Facing follows the opponent whenever the fighter is free to turn.
    fighter.facing = foe.x >= fighter.x ? 1 : -1;
    if (intent.jump && grounded) {
      fighter.vy = fighter.data.jumpVelocity;
      fighter.y += fighter.vy * STEP;
    } else if (intent.quick && !fighter.wasQuick) startMove(sim, fighter, 'quick');
    else if (intent.heavy && !fighter.wasHeavy) startMove(sim, fighter, 'heavy');
    else if (intent.special && !fighter.wasSpecial) startMove(sim, fighter, 'special');
    if (fighter.state !== 'attack') {
      const dir = (intent.right ? 1 : 0) - (intent.left ? 1 : 0);
      const blocking = intent.block && grounded;
      fighter.vx = blocking ? 0 : dir * fighter.data.walkSpeed;
      fighter.state = blocking ? 'block' : dir !== 0 ? 'walk' : grounded ? 'idle' : fighter.state;
    }
  }
  fighter.wasQuick = intent.quick;
  fighter.wasHeavy = intent.heavy;
  fighter.wasSpecial = intent.special;

  if (fighter.state === 'attack') {
    const move = fighter.data.moves[fighter.moveKey];
    fighter.vx = 0;
    // The projectile leaves on the first active step.
    if (move.projectile && fighter.stateStep === move.startup) {
      sim.projectiles.push({
        owner: sim.fighters.indexOf(fighter),
        x: fighter.x + fighter.facing * 60, y: fighter.y - 150,
        vx: fighter.facing * 560, steps: 0, falling: false,
      });
      sim.events.push({ type: 'cast', x: fighter.x, y: fighter.y - 170 });
    }
    if (fighter.stateStep >= moveFrames(move)) {
      fighter.state = 'idle';
      fighter.stateStep = 0;
      fighter.moveKey = null;
    }
  }
  if (fighter.state === 'hitstun' && fighter.stateStep >= fighter.hitstun) {
    fighter.state = 'idle';
    fighter.stateStep = 0;
  }

  // Physics: gravity, friction on the planks, stage bounds.
  if (fighter.y < VIEW.groundY || fighter.vy < 0) {
    fighter.vy += GRAVITY * STEP;
    fighter.y += fighter.vy * STEP;
    if (fighter.y >= VIEW.groundY) {
      fighter.y = VIEW.groundY;
      fighter.vy = 0;
      fighter.launched = false;
    }
  }
  fighter.x += fighter.vx * STEP;
  if (fighter.state !== 'attack' && fighter.state !== 'hitstun') {
    fighter.vx *= 0.6;
  } else if (fighter.state === 'hitstun') {
    fighter.vx *= 0.88;
  }
  fighter.x = Math.max(VIEW.stageLeft + 30, Math.min(VIEW.stageRight - 30, fighter.x));
}

function stepProjectiles(sim) {
  const keep = [];
  for (const net of sim.projectiles) {
    net.steps += 1;
    const owner = sim.fighters[net.owner];
    const foe = sim.fighters[1 - net.owner];
    if (!net.falling) {
      net.x += net.vx * STEP;
      const foeBox = bodyBox(foe);
      const reachesFoe = net.x > foeBox.left - 8 && net.x < foeBox.right + 8 && net.y > foeBox.top && net.y < foeBox.bottom;
      if (reachesFoe && foe.state !== 'ko') {
        const blocking = foe.prev.block && foe.y >= VIEW.groundY && foe.snared === 0;
        if (blocking) {
          sim.traps.push({ owner: net.owner, x: foe.x + owner.facing * 70, stepsLeft: TRAP_LIFE_STEPS });
          sim.events.push({ type: 'trapdown', x: foe.x, y: VIEW.groundY - 30 });
        } else {
          foe.hp = Math.max(0, foe.hp - FIGHTERS.laras.moves.special.damage);
          owner.combo = owner.comboSteps > 0 ? owner.combo + 1 : 1;
          owner.comboSteps = 66;
          sim.events.push({ type: 'hit', kind: 'net', x: foe.x, y: foe.y - foe.data.height - 18, amount: 5, combo: owner.combo });
          snare(sim, foe, SNARE_HIT_STEPS, net.x);
          if (foe.hp <= 0) { foe.state = 'ko'; endRound(sim, net.owner); }
        }
        continue;
      }
      if (net.steps >= NET_FLY_STEPS || net.x < VIEW.stageLeft || net.x > VIEW.stageRight) net.falling = true;
      keep.push(net);
    } else {
      // A missed cast drops to the planks and becomes a trap.
      sim.traps.push({ owner: net.owner, x: net.x, stepsLeft: TRAP_LIFE_STEPS });
      sim.events.push({ type: 'trapdown', x: net.x, y: VIEW.groundY - 30 });
    }
  }
  sim.projectiles = keep;
}

function stepTraps(sim) {
  const keep = [];
  for (const trap of sim.traps) {
    trap.stepsLeft -= 1;
    const foe = sim.fighters[1 - trap.owner];
    let consumed = false;
    // Bagas's Chain Sweep clears a trap inside its arc.
    const owner = sim.fighters[trap.owner];
    const sweeper = foe;
    const seg = strikeSegment(sweeper);
    if (seg && seg.move.clearsTraps && trap.x > seg.left - 10 && trap.x < seg.right + 10) {
      sim.events.push({ type: 'cleared', x: trap.x, y: VIEW.groundY - 36 });
      consumed = true;
    }
    if (!consumed && foe.state !== 'ko' && foe.snared === 0 && foe.y >= VIEW.groundY
      && Math.abs(foe.x - trap.x) < 48 && sim.phase === 'fight') {
      snare(sim, foe, SNARE_TRAP_STEPS, trap.x);
      consumed = true;
    }
    if (!consumed && trap.stepsLeft > 0) keep.push(trap);
    void owner;
  }
  sim.traps = keep;
}

/** Advance the whole fight by one fixed step. Intents: [intentP1, intentP2]. */
export function step(sim, intents) {
  sim.events = [];
  sim.stepCount += 1;
  if (sim.hitstop > 0) {
    sim.hitstop -= 1;
    return sim.events;
  }
  if (sim.shake > 0) sim.shake *= 0.82;

  sim.phaseStep += 1;
  if (sim.phase === 'intro' && sim.phaseStep >= INTRO_STEPS) {
    sim.phase = 'fight';
    sim.phaseStep = 0;
    sim.events.push({ type: 'fight' });
  } else if (sim.phase === 'roundEnd' && sim.phaseStep >= ROUND_END_STEPS) {
    if (sim.matchWinner >= 0) {
      sim.phase = 'matchEnd';
      const winner = sim.fighters[sim.matchWinner];
      if (winner.state !== 'ko') winner.state = 'win';
    } else {
      sim.round += 1;
      resetRound(sim);
    }
    return sim.events;
  }

  if (sim.phase === 'fight') {
    sim.timerSteps -= 1;
    if (sim.timerSteps <= 0) {
      const [a, b] = sim.fighters;
      endRound(sim, a.hp === b.hp ? (a.wins <= b.wins ? 0 : 1) : a.hp > b.hp ? 0 : 1);
      sim.events.push({ type: 'time' });
      return sim.events;
    }
  }

  const [a, b] = sim.fighters;
  stepFighter(sim, a, b, intents[0]);
  stepFighter(sim, b, a, intents[1]);

  // Body separation: two fighters cannot share the same planks.
  if (a.state !== 'ko' && b.state !== 'ko' && Math.abs(a.x - b.x) < 58 && Math.abs(a.y - b.y) < 60) {
    const push = (58 - Math.abs(a.x - b.x)) / 2;
    const dir = a.x <= b.x ? -1 : 1;
    a.x += dir * push; b.x -= dir * push;
  }

  // Strikes.
  for (const [attacker, defender] of [[a, b], [b, a]]) {
    if (attacker.moveHasHit) continue;
    const seg = strikeSegment(attacker);
    if (!seg) continue;
    const box = bodyBox(defender);
    if (seg.right >= box.left && seg.left <= box.right && seg.bottom >= box.top && seg.top <= box.bottom && defender.state !== 'ko') {
      attacker.moveHasHit = true;
      applyHit(sim, attacker, defender, seg.move, attacker.moveKey);
    }
  }

  if (sim.phase === 'fight' || sim.phase === 'roundEnd') {
    stepProjectiles(sim);
    stepTraps(sim);
  }
  return sim.events;
}

/** Deterministic CPU steering for player index `idx` (0 or 1). */
export function aiIntent(sim, idx) {
  const me = sim.fighters[idx];
  const foe = sim.fighters[1 - idx];
  const intent = blankIntent();
  if (sim.phase !== 'fight' || me.state === 'ko') return intent;
  const dist = foe.x - me.x;
  const adist = Math.abs(dist);
  const t = sim.stepCount + idx * 131;
  // A small deterministic rhythm instead of randomness: the same fight
  // always plays out the same way, which the screenshot scenes rely on.
  const wave = Math.sin(t * 0.021 + idx * 2.4);
  if (foe.snared > 0) {
    if (adist > 120) { intent.left = dist < 0; intent.right = dist > 0; }
    else intent.heavy = foe.state !== 'attack';
    return intent;
  }
  if (me.data.moves.special && me.meter >= SPECIAL_COST && adist > 200 && adist < 460 && wave > 0.55) {
    intent.special = true;
    return intent;
  }
  if (adist > me.data.moves.heavy.range - 30) {
    intent.left = dist < 0; intent.right = dist > 0;
    if (wave > 0.86) intent.jump = true;
  } else if (adist < 60) {
    intent.left = dist > 0; intent.right = dist < 0; // back off a step
    if (wave > 0.2) intent.quick = true;
  } else {
    if (wave > 0.45) intent.heavy = true;
    else if (wave > -0.2) intent.quick = true;
    else intent.block = true;
  }
  return intent;
}
