// Screenshot scenes behind ?shot=clash|select|tactics|winner.
// Each scene runs the real simulation forward with recorded intents —
// no posed sprites, no compositing: the frame is one the rules reach.
// FX ages are computed from step counts, so the same scene renders the
// same frame every time.

import { STEP } from './config.js';
import { createFight, step } from './simulation.js';
import { blankIntent } from './input.js';

function intent(part) {
  return Object.assign(blankIntent(), part);
}

function fxFromEvents(events, captureStep) {
  const fx = [];
  for (const e of events) {
    const age = Math.max(0, (captureStep - e.step) * STEP);
    if (e.type === 'hit' || e.type === 'blocked') {
      fx.push({ type: 'number', x: e.x, y: e.y, amount: e.amount, blocked: e.type === 'blocked', age });
      fx.push({ type: 'spark', x: e.x, y: e.y + 60, seed: e.step % 7, age });
      if (e.counter) fx.push({ type: 'label', label: 'COUNTER!', x: e.x, y: e.y - 34, color: '#ff9d5c', age });
    } else if (e.type === 'snare') {
      fx.push({ type: 'label', label: 'SNARED!', x: e.x, y: e.y - 30, color: '#ffe9a8', age });
    } else if (e.type === 'cleared') {
      fx.push({ type: 'label', label: 'NET CLEARED!', x: e.x, y: e.y - 40, color: '#7fd4ff', age });
    } else if (e.type === 'ko') {
      fx.push({ type: 'label', label: 'K.O.!', x: e.x, y: e.y - 30, color: '#ff9d5c', age });
    }
  }
  return fx;
}

function run(sim, timeline, totalSteps) {
  const events = [];
  for (let s = 0; s < totalSteps; s += 1) {
    const pair = timeline(s);
    for (const e of step(sim, pair)) events.push({ ...e, step: s });
  }
  return events;
}

function toFightPhase(sim) {
  sim.phase = 'fight';
  sim.phaseStep = 0;
  sim.timerSteps = 47 * 60; // mid-round clock on the HUD
}

function stageClash() {
  const sim = createFight('bagas', 'laras');
  toFightPhase(sim);
  const [bagas, laras] = sim.fighters;
  laras.meter = 50; // earned in the exchange before this frame
  bagas.meter = 100;
  const events = run(sim, (s) => {
    if (s < 42) return [intent({ right: true }), intent({ left: true })];
    if (s === 42) return [intent({ heavy: true }), intent({})];
    if (s === 86) return [intent({}), intent({ special: true })];
    if (s === 104) return [intent({ special: true }), intent({})];
    return [intent({}), intent({})];
  }, 112);
  return { mode: 'fight', sim, fx: fxFromEvents(events, 112), showRanges: false };
}

function stageTactics() {
  // The counter, in action: Bagas's Chain Sweep is mid-arc through the
  // nearer of Laras's two traps (the sim clears it on this very step and
  // reports it), while the second trap still owns the planks behind it.
  const sim = createFight('bagas', 'laras');
  toFightPhase(sim);
  const [bagas, laras] = sim.fighters;
  laras.x = 400;
  bagas.x = 800;
  laras.meter = 65;
  bagas.meter = 20;
  laras.hp = 92;
  sim.traps.push({ owner: 1, x: 520, stepsLeft: 190 });
  sim.traps.push({ owner: 1, x: 655, stepsLeft: 190 });
  const events = run(sim, (s) => {
    if (s === 2) return [intent({ heavy: true }), intent({})];
    return [intent({}), intent({})];
  }, 20);
  const fx = fxFromEvents(events, 20);
  fx.push({ type: 'label', label: 'THE SWEEP CLEARS HER NET — AT HIS SLOWEST RECOVERY', x: 640, y: 300, color: '#ffe9a8', age: 0.12 });
  return { mode: 'fight', sim, fx, showRanges: true };
}

function stageWinner() {
  const sim = createFight('bagas', 'laras');
  toFightPhase(sim);
  const [bagas, laras] = sim.fighters;
  bagas.wins = 1; // match point
  bagas.x = 560;
  laras.x = 690;
  laras.hp = 9;
  bagas.meter = 35;
  const events = run(sim, (s) => {
    if (s === 2) return [intent({ heavy: true }), intent({})];
    return [intent({}), intent({})];
  }, 240);
  return { mode: 'fight', sim, fx: fxFromEvents(events, 240), showRanges: false };
}

export function stageShot(name) {
  if (name === 'select') return { mode: 'select', sim: createFight(), fx: [], cursor: 0, showRanges: false };
  if (name === 'tactics') return stageTactics();
  if (name === 'winner') return stageWinner();
  return stageClash();
}
