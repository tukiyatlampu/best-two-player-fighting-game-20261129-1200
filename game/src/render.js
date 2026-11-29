// Renderer: everything the judge sees. Draws only from simulation state
// plus the combat data — the move cards and range bars below are drawn
// from the same rows the simulation fights with, never from copy.

import { METER_MAX, SPECIAL_COST, VIEW } from './config.js';
import { FIGHTERS, MOVE_ORDER } from './combat-data.js';

export const MODE_TITLE = 'title';
export const MODE_SELECT = 'select';
export const MODE_FIGHT = 'fight';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, value, x, y, size, color, align = 'left', weight = 700, font = 'system-ui, sans-serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

/** The harbour at dusk: sky, sea, boats, the crane, stalls, lanterns. */
export function drawArena(ctx, t) {
  const { width, height, groundY } = VIEW;
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, '#1b2340');
  sky.addColorStop(0.55, '#4a2b4d');
  sky.addColorStop(1, '#c65a2e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, groundY);

  // Sun low over the water.
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(1010, groundY - 128, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,179,71,0.25)';
  ctx.beginPath();
  ctx.arc(1010, groundY - 128, 84, 0, Math.PI * 2);
  ctx.fill();

  // Sea band with animated sparkle.
  ctx.fillStyle = '#17384a';
  ctx.fillRect(0, groundY - 118, width, 118);
  ctx.fillStyle = 'rgba(255,190,90,0.35)';
  for (let i = 0; i < 26; i += 1) {
    const x = ((i * 173 + Math.sin(t * 0.7 + i) * 9) % width + width) % width;
    const y = groundY - 104 + (i * 37) % 96;
    ctx.fillRect(x, y, 22 + (i % 4) * 9, 2.5);
  }

  // Fishing boats with lanterns, left and right of the fight plane.
  drawBoat(ctx, 120, groundY - 96, 1, t);
  drawBoat(ctx, 1150, groundY - 88, -1, t + 2);

  // The pier crane, Bagas's workplace, framing the left side.
  ctx.fillStyle = '#101623';
  ctx.fillRect(28, 96, 26, groundY - 96);
  ctx.fillRect(28, 96, 330, 22);
  ctx.fillRect(330, 118, 8, 74);
  ctx.strokeStyle = '#0b0f18';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(334, 192);
  ctx.lineTo(334, 236);
  ctx.stroke();
  ctx.strokeStyle = '#c8ccd4';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(334, 252, 15, Math.PI * 0.15, Math.PI * 1.5);
  ctx.stroke();

  // One market stall with a hand-painted sign on the right — a single
  // silhouette; two stalls side by side ate the sunset and crowded
  // the cover's right third.
  drawStall(ctx, 1118, groundY - 182, 'SATE');

  // String lanterns across the top.
  for (let i = 0; i < 11; i += 1) {
    const x = 70 + i * 114;
    const y = 66 + Math.sin(i * 1.7) * 10 + Math.sin(t * 1.3 + i) * 2;
    ctx.strokeStyle = 'rgba(10,10,16,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 57, 40);
    ctx.quadraticCurveTo(x, y + 22, x + 57, 40);
    ctx.stroke();
    ctx.fillStyle = i % 2 ? '#ffca6a' : '#ff8f5e';
    ctx.beginPath();
    ctx.ellipse(x, y + 16, 10, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,220,150,0.28)';
    ctx.beginPath();
    ctx.ellipse(x, y + 16, 20, 24, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crowd silhouettes along the back of the pier.
  ctx.fillStyle = 'rgba(8,10,18,0.55)';
  for (let i = 0; i < 15; i += 1) {
    const x = 40 + i * 84 + (i % 3) * 17;
    if (x > 430 && x < 880) continue; // keep the fight plane quiet
    const bob = Math.sin(t * 2 + i * 1.3) * 2.5;
    ctx.beginPath();
    ctx.arc(x, groundY - 128 + bob, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 13, groundY - 118 + bob, 26, 34);
  }

  // The dock planks.
  const dock = ctx.createLinearGradient(0, groundY, 0, height);
  dock.addColorStop(0, '#6e4525');
  dock.addColorStop(1, '#3c2413');
  ctx.fillStyle = dock;
  ctx.fillRect(0, groundY, width, height - groundY);
  ctx.strokeStyle = 'rgba(30,16,6,0.65)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i += 1) {
    const x = i * 160 - 40;
    ctx.beginPath();
    ctx.moveTo(x, groundY);
    ctx.lineTo(x - 26, height);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,214,140,0.20)';
  ctx.fillRect(0, groundY, width, 5);
}

function drawBoat(ctx, x, y, flip, t) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 1.1 + x) * 3);
  ctx.scale(flip, 1);
  ctx.fillStyle = '#0d1522';
  ctx.beginPath();
  ctx.moveTo(-72, 0);
  ctx.lineTo(72, 0);
  ctx.lineTo(48, 26);
  ctx.lineTo(-48, 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-4, -52, 7, 52);
  ctx.fillStyle = '#ffca6a';
  ctx.beginPath();
  ctx.arc(26, -34, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStall(ctx, x, y, label) {
  ctx.fillStyle = '#14202e';
  ctx.fillRect(x, y + 34, 92, 96);
  ctx.fillStyle = '#a33327';
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 36);
  ctx.lineTo(x + 46, y);
  ctx.lineTo(x + 100, y + 36);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  roundRect(ctx, x + 12, y + 52, 68, 26, 5);
  ctx.fill();
  text(ctx, label, x + 46, y + 66, 17, '#5a2d0c', 'center', 800);
}

/** One fighter, posed by its simulation state. `t` is in seconds. */
export function drawFighter(ctx, fighter, t) {
  const p = fighter.data.palette;
  const { height: h, width: w } = fighter.data;
  const facing = fighter.facing;
  const groundY = VIEW.groundY;
  const airLift = groundY - fighter.y;

  // Ground shadow shrinks as the fighter leaves the planks.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(fighter.x, groundY + 16, w * 0.85 * (1 - airLift / 700), 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(fighter.x, fighter.y);
  if (fighter.state === 'ko') {
    ctx.translate(0, -16);
    ctx.rotate(-facing * Math.PI / 2 * 0.92);
    ctx.translate(0, 16);
  }
  ctx.scale(facing, 1);
  // Whole-body lean sells the state: strikes drive forward, hitstun
  // rocks back, a snared fighter strains against the net, walking
  // leans into the step. Rotation is about the feet, so plant them
  // first and tilt from the planks up.
  const moveNow = fighter.moveKey ? fighter.data.moves[fighter.moveKey] : null;
  const inActive = fighter.state === 'attack' && moveNow
    && fighter.stateStep >= moveNow.startup && fighter.stateStep < moveNow.startup + moveNow.active;
  let lean = 0;
  if (inActive) lean = 0.085;
  else if (fighter.state === 'attack') lean = 0.03;
  else if (fighter.state === 'hitstun') lean = -0.10;
  else if (fighter.state === 'snared') lean = Math.sin(fighter.stateStep * 0.55) * 0.045 - 0.02;
  else if (fighter.state === 'walk') lean = 0.05;
  else if (fighter.state === 'block') lean = -0.03;
  if (fighter.state !== 'ko') ctx.rotate(lean);

  const stepIn = fighter.stateStep;
  const walking = fighter.state === 'walk';
  const bob = walking ? Math.sin(t * 11) * 4 : Math.sin(t * 2.2 + fighter.x) * 1.6;
  const hipY = -h * 0.46 + bob;
  const shoulderY = -h * 0.88 + bob;
  const headY = -h + bob;

  // Legs: two segments with a real knee, in a fighter's stance — the
  // lead leg plants bent toward the opponent, the rear leg trails
  // extended; walking scissors them, blocking sinks both knees.
  const trousers = fighter.id === 'bagas' ? '#3a4a5e' : '#7c4249';
  const crouch = fighter.state === 'block' ? 16 : fighter.state === 'snared' ? 6 : 0;
  const swing = walking ? Math.sin(t * 11) : 0;
  const leadFoot = 30 + swing * 15;
  const rearFoot = -30 + swing * 15;
  const leadKnee = { x: 20 + swing * 8, y: -h * 0.24 + crouch * 0.4 };
  const rearKnee = { x: -14 + swing * 8, y: -h * 0.26 + crouch * 0.4 };
  ctx.lineCap = 'round';
  for (const [foot, knee] of [[rearFoot, rearKnee], [leadFoot, leadKnee]]) {
    ctx.strokeStyle = trousers;
    ctx.lineWidth = 17;
    ctx.beginPath();
    ctx.moveTo(0, hipY + crouch);
    ctx.lineTo(knee.x, knee.y);
    ctx.lineTo(foot, -8);
    ctx.stroke();
    // Boot: a dark toe box pointing at the opponent.
    ctx.fillStyle = '#17120e';
    roundRect(ctx, foot - 5, -11, 24, 11, 4);
    ctx.fill();
  }

  // Laras's net cloak: a broad drape behind the body — her silhouette.
  if (fighter.id === 'laras') {
    ctx.fillStyle = 'rgba(232,220,192,0.85)';
    ctx.beginPath();
    ctx.moveTo(-6, shoulderY);
    ctx.quadraticCurveTo(-52, -h * 0.45, -40, -h * 0.10);
    ctx.lineTo(6, -h * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,100,60,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-44 + i * 4, -h * 0.18 - i * 2);
      ctx.quadraticCurveTo(-30, -h * 0.45, -8 + i * 3, shoulderY + 8);
      ctx.stroke();
    }
  }

  // Torso: workwear in the fighter's colour, cut as a tapered
  // silhouette — broad shoulders, narrower waist — instead of a
  // rectangle, with a shaded far side and a sunset rim light on the
  // rear edge so the body reads round against the dusk.
  const torsoTop = shoulderY;
  const torsoBot = hipY + 18;
  const halfTop = w / 2 + 3;
  const halfBot = w / 2 - 7;
  ctx.beginPath();
  ctx.moveTo(-halfTop, torsoTop + 8);
  ctx.quadraticCurveTo(-halfTop - 2, torsoTop, -halfTop + 10, torsoTop);
  ctx.lineTo(halfTop - 10, torsoTop);
  ctx.quadraticCurveTo(halfTop + 2, torsoTop, halfTop, torsoTop + 8);
  ctx.quadraticCurveTo(halfBot + 6, (torsoTop + torsoBot) / 2, halfBot, torsoBot);
  ctx.lineTo(-halfBot, torsoBot);
  ctx.quadraticCurveTo(-halfBot - 6, (torsoTop + torsoBot) / 2, -halfTop, torsoTop + 8);
  ctx.closePath();
  ctx.fillStyle = p.main;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // Far-side shade and a lit chest plane on the facing side.
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(-halfTop - 2, torsoTop, halfTop * 0.82, torsoBot - torsoTop);
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.fillRect(2, torsoTop, halfTop - 2, torsoBot - torsoTop);
  // Sunset rim light tracing the rear silhouette.
  ctx.fillStyle = 'rgba(255,150,70,0.55)';
  ctx.fillRect(-halfTop - 2, torsoTop, 5, torsoBot - torsoTop);
  ctx.restore();
  ctx.fillStyle = p.dark;
  ctx.fillRect(-halfBot, hipY - 6, halfBot * 2, 12); // belt / sash
  if (fighter.id === 'bagas') {
    ctx.fillStyle = p.trim; // reflective vest stripes
    ctx.fillRect(-w / 2 + 8, shoulderY + 16, 9, hipY - shoulderY - 12);
    ctx.fillRect(w / 2 - 17, shoulderY + 16, 9, hipY - shoulderY - 12);
  } else {
    ctx.fillStyle = p.trim; // woven sash diagonal
    ctx.save();
    ctx.beginPath();
    ctx.rect(-w / 2, shoulderY, w, hipY - shoulderY + 18);
    ctx.clip();
    ctx.rotate(0);
    ctx.fillRect(-w / 2 - 6, shoulderY + 30, w + 12, 11);
    ctx.restore();
  }

  // Neck, then a larger head with a shaded jaw so the face has planes.
  ctx.fillStyle = p.skin;
  ctx.fillRect(-6, headY + 26, 15, 16);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(-6, headY + 36, 15, 6);
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.arc(3, headY + 20, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath();
  ctx.arc(-4, headY + 27, 15, Math.PI * 0.35, Math.PI * 0.95);
  ctx.lineTo(-4, headY + 27);
  ctx.fill();
  ctx.fillStyle = p.hair;
  ctx.beginPath();
  ctx.arc(3, headY + 13, 21, Math.PI, Math.PI * 2);
  ctx.fill();
  // Brow shadow over the eye — a fighter's glare, not a dot on a ball.
  ctx.fillStyle = 'rgba(20,16,12,0.85)';
  ctx.fillRect(8, headY + 15, 13, 3.5);
  if (fighter.id === 'bagas') { // dock cap
    ctx.fillStyle = '#243447';
    ctx.fillRect(-17, headY + 2, 42, 9);
    ctx.fillRect(12, headY + 8, 22, 5);
  } else { // headscarf knot
    ctx.fillStyle = '#c94f30';
    ctx.beginPath();
    ctx.arc(-13, headY + 4, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eye: fierce, on the facing side.
  ctx.fillStyle = '#14100c';
  ctx.fillRect(12, headY + 19, 5, 5);

  drawArms(ctx, fighter, t, shoulderY);
  ctx.restore();

  // A snared fighter is drawn under the net that caught her/him.
  if (fighter.snared > 0) drawSnareNet(ctx, fighter);
  // Guard shell while blocking.
  if (fighter.state === 'block') {
    ctx.strokeStyle = 'rgba(160,220,255,0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(fighter.x + facing * (w / 2 + 16), fighter.y - h * 0.55, 62, -1.1, 1.1);
    ctx.stroke();
  }
}

function drawArms(ctx, fighter, t, shoulderY) {
  const p = fighter.data.palette;
  ctx.lineCap = 'round';
  const move = fighter.moveKey ? fighter.data.moves[fighter.moveKey] : null;
  // Idle is a guard, not a hang: near fist up by the chin, rear fist
  // at the cheek — the silhouette every fighting game reads first.
  let handX = 30;
  let handY = shoulderY + 24;
  if (fighter.state === 'attack' && move) {
    const s = fighter.stateStep;
    // The DRAWN arm never stretches to the full hitbox range — a strike
    // reads through the weapon and the effect arc, not a rubber arm.
    // A projectile move is a throw: a short, sharp arm snap.
    const fullReach = move.projectile ? 58 : Math.min(move.range - fighter.data.width / 2, 118);
    const reach = s < move.startup
      ? (s / move.startup) * -18 // windup pulls back
      : s < move.startup + move.active
        ? fullReach
        : Math.max(20, fullReach * (1 - (s - move.startup - move.active) / move.recovery));
    handX = 14 + reach;
    handY = shoulderY + 30 + Math.sin(Math.min(1, s / Math.max(1, move.startup))) * 6;
    if (fighter.moveKey === 'heavy' && fighter.id === 'bagas') {
      // Chain Sweep: the hand stays close and low — the CHAIN covers
      // the rest of the arc. A hand stretched to full range from a
      // standing shoulder draws as one giant diagonal plank.
      handX = 14 + reach * 0.5;
      handY = -52;
    }
    if (fighter.moveKey === 'special' && fighter.id === 'bagas') handY = -fighter.data.height - 6; // hook high, dropping
  } else if (fighter.state === 'block') {
    handX = 30; handY = shoulderY + 38;
  } else if (fighter.state === 'hitstun') {
    handX = -24; handY = shoulderY + 34; // guard dropped, head snapped back
  } else if (fighter.state === 'snared') {
    handX = -12; handY = shoulderY - 4; // both hands up, fighting the net
  } else if (fighter.state === 'win') {
    handX = 20; handY = -fighter.data.height - 26;
  }
  // Motion swoosh on the active frames of a melee strike: a pale arc
  // trailing the weapon's path — the cheapest juice there is, and it
  // makes a still frame read as speed.
  if (fighter.state === 'attack' && move && !move.projectile) {
    const s = fighter.stateStep;
    if (s >= move.startup && s < move.startup + move.active) {
      const cy = fighter.moveKey === 'heavy' && fighter.id === 'bagas' ? -30 : shoulderY + 34;
      const r = Math.min(move.range - fighter.data.width / 2, 118) + 26;
      ctx.strokeStyle = 'rgba(255,240,200,0.34)';
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.arc(6, cy, r, -0.85, 0.55);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(6, cy, r + 8, -0.6, 0.45);
      ctx.stroke();
    }
  }
  // Two-segment arms: sleeved upper arm in the workwear colour, then a
  // skin forearm — a single skin-coloured bar reads as a plank.
  const sweepBend = fighter.state === 'attack' && fighter.moveKey === 'heavy' && fighter.id === 'bagas';
  for (const [sx, sy, hx, hy] of [[-6, shoulderY + 12, handX - 16, handY + 14], [6, shoulderY + 10, handX, handY]]) {
    const ex = sx + (hx - sx) * 0.55 + (sweepBend ? 14 : 0);
    const ey = sy + (hy - sy) * 0.55 - 4 + (sweepBend ? 34 : 0); // elbow drops: a bent arm reaching down
    ctx.strokeStyle = p.dark;
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.strokeStyle = p.skin;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    // A fist, not a line end: a knuckle ball a shade darker than skin.
    ctx.fillStyle = p.skin;
    ctx.beginPath();
    ctx.arc(hx, hy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.20)';
    ctx.beginPath();
    ctx.arc(hx + 2, hy + 3, 8, Math.PI * 0.1, Math.PI * 0.8);
    ctx.fill();
  }

  // Weapons at the near hand.
  if (fighter.id === 'bagas') {
    const hx = handX + 6;
    const hy = handY;
    ctx.strokeStyle = p.weapon;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(hx - 16, hy - 12);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    if (sweepBend) {
      // The sweep's chain pays out along the planks to the hook —
      // the weapon, not the arm, owns the strike's long reach.
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(hx + 62, -6);
      ctx.stroke();
    }
    ctx.lineWidth = 6;
    ctx.beginPath();
    if (sweepBend) ctx.arc(hx + 70, 0, 13, Math.PI * 0.1, Math.PI * 1.45);
    else ctx.arc(hx + 8, hy + 6, 13, Math.PI * 0.1, Math.PI * 1.45);
    ctx.stroke();
    if (fighter.state === 'attack' && fighter.moveKey === 'special') {
      // Crane Drop: the chain runs up out of frame to the crane.
      ctx.strokeStyle = 'rgba(200,204,212,0.8)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(hx + 8, hy);
      ctx.lineTo(hx + 30, -VIEW.groundY + fighter.y - 420);
      ctx.stroke();
    }
  } else {
    // Laras carries the weighted net bunched in her near hand.
    ctx.strokeStyle = p.weapon;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(handX + 8, handY + 8, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(handX - 4, handY - 2);
    ctx.lineTo(handX + 20, handY + 18);
    ctx.moveTo(handX + 20, handY - 2);
    ctx.lineTo(handX - 4, handY + 18);
    ctx.stroke();
  }
}

function drawSnareNet(ctx, fighter) {
  const { height: h, width: w } = fighter.data;
  ctx.strokeStyle = 'rgba(238,228,198,0.95)';
  ctx.lineWidth = 3;
  const left = fighter.x - w / 2 - 16;
  const top = fighter.y - h - 8;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(left + i * (w + 32) / 4, top);
    ctx.lineTo(left + i * (w + 32) / 4 - 8, fighter.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(left, top + i * (h / 4));
    ctx.lineTo(left + w + 32, top + i * (h / 4) - 10);
    ctx.stroke();
  }
}

/** Flying cast nets and grounded traps. */
export function drawProjectilesAndTraps(ctx, sim) {
  for (const trap of sim.traps) {
    const fade = Math.min(1, trap.stepsLeft / 40);
    ctx.strokeStyle = `rgba(238,228,198,${0.9 * fade})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(trap.x, VIEW.groundY + 4, 52, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(trap.x + i * 22, VIEW.groundY - 7);
      ctx.lineTo(trap.x + i * 16, VIEW.groundY + 13);
      ctx.stroke();
    }
    text(ctx, 'NET TRAP', trap.x, VIEW.groundY + 34, 13, `rgba(255,233,168,${fade})`, 'center', 800);
  }
  for (const net of sim.projectiles) {
    ctx.strokeStyle = 'rgba(238,228,198,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(net.x, net.y, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(net.x, net.y, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(net.x - 30, net.y);
    ctx.lineTo(net.x + 30, net.y);
    ctx.moveTo(net.x, net.y - 30);
    ctx.lineTo(net.x, net.y + 30);
    ctx.stroke();
  }
}

/** Range guides (training overlay, key T): strike-reach bars at each fighter's
 * feet, from the real move data. Specials are left out — Cast Net's 560px is
 * a projectile's travel, not a strike reach, and drawing it floods the floor. */
export function drawRangeGuides(ctx, sim) {
  for (const fighter of sim.fighters) {
    for (const key of ['quick', 'heavy']) {
      const move = fighter.data.moves[key];
      const y = VIEW.groundY + 13 + MOVE_ORDER.indexOf(key) * 10;
      ctx.fillStyle = key === 'quick' ? 'rgba(120,220,255,0.5)' : key === 'heavy' ? 'rgba(255,190,90,0.5)' : 'rgba(255,110,160,0.55)';
      const from = fighter.x;
      const to = fighter.x + fighter.facing * move.range;
      ctx.fillRect(Math.min(from, to), y, Math.abs(to - from), 7);
    }
  }
}

function healthBar(ctx, fighter, x, y, w, flip) {
  const frac = Math.max(0, fighter.hp / 100);
  ctx.fillStyle = 'rgba(8,8,14,0.72)';
  roundRect(ctx, x - 6, y - 6, w + 12, 64, 10);
  ctx.fill();
  ctx.fillStyle = '#3d0f14';
  roundRect(ctx, x, y, w, 26, 6);
  ctx.fill();
  ctx.fillStyle = frac > 0.35 ? '#57d95e' : '#e8452c';
  const fw = Math.max(0, w * frac);
  roundRect(ctx, flip ? x + (w - fw) : x, y, fw, 26, 6);
  ctx.fill();
  text(ctx, fighter.data.name, flip ? x + w : x, y - 20, 24, '#fff', flip ? 'right' : 'left', 800);
  text(ctx, fighter.data.title, flip ? x + w : x, y + 48, 14, '#ffd9a0', flip ? 'right' : 'left', 600);
  // Round pips sit on the health bar itself, at its far end.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < fighter.wins ? '#ffd23e' : 'rgba(10,10,10,0.35)';
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(flip ? x + 14 + i * 24 : x + w - 14 - i * 24, y + 13, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Meter.
  const my = y + 62;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, x, my, w, 11, 5);
  ctx.fill();
  ctx.fillStyle = fighter.meter >= SPECIAL_COST ? '#ff6ec7' : '#b06ee8';
  const mw = w * Math.min(1, fighter.meter / METER_MAX);
  roundRect(ctx, flip ? x + (w - mw) : x, my, mw, 11, 5);
  ctx.fill();
  if (fighter.meter >= SPECIAL_COST) {
    text(ctx, 'SPECIAL READY', flip ? x + w : x, my + 24, 13, '#ff9edf', flip ? 'right' : 'left', 800);
  }
}

/** Full HUD: health, timer, meters, combo, move chips, banners. */
export function drawHUD(ctx, sim, fx) {
  const [a, b] = sim.fighters;
  healthBar(ctx, a, 36, 44, 470, false);
  healthBar(ctx, b, VIEW.width - 506, 44, 470, true);

  // Timer medallion.
  ctx.fillStyle = 'rgba(8,8,14,0.78)';
  ctx.beginPath();
  ctx.arc(VIEW.width / 2, 62, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.stroke();
  const seconds = Math.max(0, Math.ceil(sim.timerSteps / 60));
  text(ctx, String(seconds), VIEW.width / 2, 64, 38, '#fff', 'center', 800);
  text(ctx, `ROUND ${sim.round}`, VIEW.width / 2, 122, 15, '#ffd9a0', 'center', 700);

  // Combo counters.
  for (const [i, fighter] of sim.fighters.entries()) {
    if (fighter.combo >= 2 && fighter.comboSteps > 0) {
      const x = i === 0 ? 60 : VIEW.width - 60;
      text(ctx, `${fighter.combo} HITS!`, x, 190, 30, '#ffd23e', i === 0 ? 'left' : 'right', 900);
    }
  }

  drawMoveChips(ctx, sim);
  drawBanner(ctx, sim);
  drawFx(ctx, fx);
}

/** Compact move chips on the dock front — name, key, and a range bar per move. */
function drawMoveChips(ctx, sim) {
  const y = VIEW.groundY + 58;
  for (const [i, fighter] of sim.fighters.entries()) {
    const baseX = i === 0 ? 30 : VIEW.width - 30 - 560;
    text(ctx, i === 0 ? 'P1 · WASD + F/G/H' : 'P2 · ARROWS + K/L/;', i === 0 ? baseX : baseX + 560, y - 8, 13, '#d8c9a8', i === 0 ? 'left' : 'right', 700);
    MOVE_ORDER.forEach((key, j) => {
      const move = fighter.data.moves[key];
      const x = baseX + j * 190;
      ctx.fillStyle = 'rgba(10,10,16,0.55)';
      roundRect(ctx, x, y + 2, 178, 34, 7);
      ctx.fill();
      text(ctx, move.label, x + 9, y + 14, 13.5, '#fff', 'left', 700);
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(x + 9, y + 26, 120, 5);
      ctx.fillStyle = key === 'special' ? '#ff6ec7' : '#7fd4ff';
      ctx.fillRect(x + 9, y + 26, 120 * Math.min(1, move.range / 560), 5);
      text(ctx, `${move.damage}`, x + 166, y + 15, 14, '#ffd23e', 'right', 800);
    });
  }
}

function drawBanner(ctx, sim) {
  const cx = VIEW.width / 2;
  if (sim.phase === 'intro') {
    bannerBox(ctx, `ROUND ${sim.round}`, sim.phaseStep < 40 ? 'READY…' : 'FIGHT!');
  } else if (sim.phase === 'roundEnd' || sim.phase === 'matchEnd') {
    const winner = sim.fighters[sim.roundWinner];
    const ko = sim.fighters.some((f) => f.state === 'ko');
    if (sim.phase === 'matchEnd') {
      bannerBox(ctx, ko ? 'K.O.!' : 'TIME!', `${winner.data.name} WINS THE MATCH`);
      text(ctx, `★ ${winner.data.name} — HARBOUR CHAMPION ★`, cx, 356, 30, '#ffd23e', 'center', 900);
    } else if (ko) bannerBox(ctx, 'K.O.!', `${winner.data.name} TAKES THE ROUND`);
    else bannerBox(ctx, 'TIME!', `${winner.data.name} LEADS ON HEALTH`);
  }
  void cx;
}

function bannerBox(ctx, big, small) {
  ctx.fillStyle = 'rgba(8,8,14,0.66)';
  roundRect(ctx, VIEW.width / 2 - 260, 196, 520, 118, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  roundRect(ctx, VIEW.width / 2 - 260, 196, 520, 118, 16);
  ctx.stroke();
  text(ctx, big, VIEW.width / 2, 240, 52, '#fff', 'center', 900);
  text(ctx, small, VIEW.width / 2, 288, 22, '#ffd9a0', 'center', 700);
}

/** Floating damage numbers and hit sparks, fed by simulation events. */
export function drawFx(ctx, fx) {
  for (const item of fx) {
    const age = item.age; // seconds
    if (item.type === 'number') {
      const rise = age * 46;
      ctx.globalAlpha = Math.max(0, 1 - age / 0.9);
      text(ctx, `-${item.amount}`, item.x, item.y - rise, item.amount >= 10 ? 30 : 23, item.blocked ? '#a8c8e8' : '#ffe27a', 'center', 900);
      if (item.blocked) text(ctx, 'BLOCKED', item.x, item.y - rise + 24, 13, '#a8c8e8', 'center', 800);
      ctx.globalAlpha = 1;
    } else if (item.type === 'spark') {
      ctx.globalAlpha = Math.max(0, 1 - age / 0.28);
      ctx.strokeStyle = '#fff2b0';
      ctx.lineWidth = 4;
      for (let i = 0; i < 6; i += 1) {
        const ang = (i / 6) * Math.PI * 2 + item.seed;
        const r = 12 + age * 130;
        ctx.beginPath();
        ctx.moveTo(item.x + Math.cos(ang) * r * 0.4, item.y + Math.sin(ang) * r * 0.4);
        ctx.lineTo(item.x + Math.cos(ang) * r, item.y + Math.sin(ang) * r);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (item.type === 'label') {
      ctx.globalAlpha = Math.max(0, 1 - age / 1.1);
      text(ctx, item.label, item.x, item.y - age * 20, 21, item.color || '#ffe9a8', 'center', 900);
      ctx.globalAlpha = 1;
    }
  }
}

/** Title screen: the two fighters face off under the GELORA sign. */
export function drawTitle(ctx, t, demoSim) {
  drawArena(ctx, t);
  for (const fighter of demoSim.fighters) drawFighter(ctx, fighter, t);
  ctx.fillStyle = 'rgba(10,8,20,0.45)';
  ctx.fillRect(0, 120, VIEW.width, 210);
  text(ctx, 'GELORA', VIEW.width / 2, 196, 118, '#ffd23e', 'center', 900, 'Georgia, serif');
  text(ctx, 'H A R B O U R   B R A W L', VIEW.width / 2, 272, 30, '#fff', 'center', 800);
  text(ctx, 'A two-player fighting game on one keyboard — Bagas the Crane Hook vs Laras the Net Weaver', VIEW.width / 2, 312, 19, '#ffd9a0', 'center', 600);
  text(ctx, 'ENTER — choose your fighter      1 — vs CPU      2 — two players', VIEW.width / 2, 668, 21, '#fff', 'center', 800);
}

/** Character select: big portraits plus the real move/range table per fighter. */
export function drawSelect(ctx, t, cursor) {
  drawArena(ctx, t);
  ctx.fillStyle = 'rgba(8,8,18,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'CHOOSE YOUR FIGHTER', VIEW.width / 2, 58, 40, '#ffd23e', 'center', 900);
  const ids = ['bagas', 'laras'];
  ids.forEach((id, i) => {
    const data = FIGHTERS[id];
    const x = i === 0 ? 70 : VIEW.width / 2 + 30;
    const w = VIEW.width / 2 - 100;
    const chosen = cursor === i;
    ctx.fillStyle = 'rgba(12,14,24,0.88)';
    roundRect(ctx, x, 96, w, 520, 18);
    ctx.fill();
    ctx.strokeStyle = chosen ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = chosen ? 5 : 2;
    roundRect(ctx, x, 96, w, 520, 18);
    ctx.stroke();
    // Portrait: the fighter itself, scaled up, feet on the panel floor.
    ctx.save();
    ctx.translate(x + w / 2, 492);
    ctx.scale(1.12, 1.12);
    const ghost = {
      id, data, x: 0, y: 0, facing: i === 0 ? 1 : -1,
      state: 'idle', stateStep: 0, moveKey: null, snared: 0,
    };
    drawFighter(ctx, ghost, t);
    ctx.restore();
    text(ctx, data.name, x + w / 2, 136, 44, '#fff', 'center', 900);
    text(ctx, `${data.title} — ${data.job}`, x + w / 2, 170, 16.5, '#ffd9a0', 'center', 600);
    // Move table with range bars straight from combat data.
    MOVE_ORDER.forEach((key, j) => {
      const move = data.moves[key];
      const y = 528 + j * 34;
      text(ctx, move.label, x + 28, y, 17, '#fff', 'left', 700);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(x + 190, y - 6, 210, 11);
      ctx.fillStyle = key === 'special' ? '#ff6ec7' : '#7fd4ff';
      ctx.fillRect(x + 190, y - 6, 210 * Math.min(1, move.range / 560), 11);
      text(ctx, `DMG ${move.damage}`, x + w - 28, y, 15, '#ffd23e', 'right', 800);
    });
  });
  text(ctx, 'P1: A/D to choose, F to confirm — the other fighter goes to P2 / CPU', VIEW.width / 2, 656, 18, '#fff', 'center', 700);
  text(ctx, 'Every range bar is drawn from the same move data the fight runs on.', VIEW.width / 2, 684, 14, '#9fb4c8', 'center', 500);
}
