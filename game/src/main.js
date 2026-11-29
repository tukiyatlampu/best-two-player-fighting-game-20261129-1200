// Boot and game flow: title -> character select -> fight, with the CPU
// steering player 2 until a second human takes over. Fixed-step loop:
// the simulation always advances in 1/60s steps from an accumulator, so
// play speed never depends on the display's refresh rate.

import { STEP, VIEW } from './config.js';
import { Keyboard, blankIntent } from './input.js';
import { aiIntent, createFight, step } from './simulation.js';
import {
  MODE_FIGHT, MODE_SELECT, MODE_TITLE, drawArena, drawFighter, drawHUD,
  drawProjectilesAndTraps, drawRangeGuides, drawSelect, drawTitle,
} from './render.js';
import { ensureAudio, playEvent, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

const keyboard = new Keyboard();
let mode = MODE_TITLE;
let sim = createFight('bagas', 'laras');
let demo = createFight('bagas', 'laras');
demo.phase = 'fight';
let selectCursor = 0;
let versusCpu = true;
let showRanges = false;
let paused = false;
let fx = [];

function pushFx(events, atStep) {
  for (const e of events) {
    if (e.type === 'hit' || e.type === 'blocked') {
      fx.push({ type: 'number', x: e.x, y: e.y, amount: e.amount, blocked: e.type === 'blocked', age: 0, born: atStep });
      fx.push({ type: 'spark', x: e.x, y: e.y + 60, seed: Math.random() * 6, age: 0, born: atStep });
      if (e.counter) fx.push({ type: 'label', label: 'COUNTER!', x: e.x, y: e.y - 34, color: '#ff9d5c', age: 0, born: atStep });
    } else if (e.type === 'snare') {
      fx.push({ type: 'label', label: 'SNARED!', x: e.x, y: e.y, color: '#ffe9a8', age: 0, born: atStep });
    } else if (e.type === 'cleared') {
      fx.push({ type: 'label', label: 'NET CLEARED!', x: e.x, y: e.y - 40, color: '#7fd4ff', age: 0, born: atStep });
    }
    playEvent(e);
  }
}

function startMatch() {
  const left = selectCursor === 0 ? 'bagas' : 'laras';
  const right = selectCursor === 0 ? 'laras' : 'bagas';
  sim = createFight(left, right);
  fx = [];
  mode = MODE_FIGHT;
}

function handleMenus() {
  ensureAudio();
  if (mode === MODE_TITLE) {
    if (keyboard.wasPressed('Digit1')) { versusCpu = true; mode = MODE_SELECT; }
    else if (keyboard.wasPressed('Digit2')) { versusCpu = false; mode = MODE_SELECT; }
    else if (keyboard.wasPressed('Enter')) mode = MODE_SELECT;
  } else if (mode === MODE_SELECT) {
    if (keyboard.wasPressed('KeyA') || keyboard.wasPressed('ArrowLeft')) selectCursor = 0;
    if (keyboard.wasPressed('KeyD') || keyboard.wasPressed('ArrowRight')) selectCursor = 1;
    if (keyboard.wasPressed('KeyF') || keyboard.wasPressed('Enter')) startMatch();
  } else if (mode === MODE_FIGHT) {
    if (keyboard.wasPressed('KeyT')) showRanges = !showRanges;
    if (keyboard.wasPressed('KeyM')) toggleMute();
    if (keyboard.wasPressed('KeyP')) paused = !paused;
    if (keyboard.wasPressed('KeyR') && sim.phase === 'matchEnd') startMatch();
    if (keyboard.wasPressed('Escape')) mode = MODE_TITLE;
  }
}

let accumulator = 0;
let lastTime = performance.now();
let elapsed = 0;

function frame(now) {
  requestAnimationFrame(frame);
  let delta = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  elapsed += delta;
  handleMenus();

  if (shotName) { drawShotFrame(); keyboard.endFrame(); return; }

  if (mode === MODE_TITLE) {
    // Attract mode: the CPU fights itself behind the title.
    accumulator += delta;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      step(demo, [aiIntent(demo, 0), aiIntent(demo, 1)]);
      if (demo.phase === 'matchEnd') demo = createFight('bagas', 'laras');
      if (demo.phase === 'intro') { demo.phase = 'fight'; }
    }
    drawTitle(ctx, elapsed, demo);
  } else if (mode === MODE_SELECT) {
    drawSelect(ctx, elapsed, selectCursor);
  } else {
    if (!paused) {
      accumulator += delta;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const p2 = versusCpu ? aiIntent(sim, 1) : keyboard.intent(1);
        const events = step(sim, [keyboard.intent(0), p2]);
        pushFx(events, sim.stepCount);
      }
    }
    for (const item of fx) item.age += delta;
    fx = fx.filter((item) => item.age < 1.2);
    ctx.save();
    if (sim.shake > 0.4) {
      ctx.translate((Math.random() - 0.5) * sim.shake, (Math.random() - 0.5) * sim.shake);
    }
    drawArena(ctx, elapsed);
    drawProjectilesAndTraps(ctx, sim);
    for (const fighter of sim.fighters) drawFighter(ctx, fighter, elapsed);
    if (showRanges) drawRangeGuides(ctx, sim);
    drawHUD(ctx, sim, fx);
    if (paused) {
      ctx.fillStyle = 'rgba(8,8,14,0.55)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.fillStyle = '#fff';
      ctx.font = '900 54px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2);
    }
    ctx.restore();
  }
  keyboard.endFrame();
}

let shotView = null;
function drawShotFrame() {
  if (!shotView) shotView = stageShot(shotName);
  const t = 2.4; // a fixed, lively moment for animated dressing
  if (shotView.mode === 'select') {
    drawSelect(ctx, t, shotView.cursor ?? 0);
    return;
  }
  const s = shotView.sim;
  drawArena(ctx, t);
  drawProjectilesAndTraps(ctx, s);
  for (const fighter of s.fighters) drawFighter(ctx, fighter, t);
  if (shotView.showRanges) drawRangeGuides(ctx, s);
  drawHUD(ctx, s, shotView.fx);
}

requestAnimationFrame(frame);
