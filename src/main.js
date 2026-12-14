// Frost Ember Pinball — entry point: game loop, sensor checks (ramps,
// lanes, targets, spinner, saucer, drain), plunger, and deterministic
// ?shot= staging states used to capture the entry screenshots.

import {
  VIEW, TABLE, DRAIN_Y, ROLLOVER_LANES, DROP_TARGETS, RAMPS, SPINNER, SAUCER,
} from './table-geometry.js';
import { createBall, stepBallPhysics, sampleRampTrack, pointAlongTrack, trackLength } from './physics.js';
import { createFlippers, updateFlipper, collideBallWithBothFlippers } from './flippers.js';
import {
  createGameState, resetForNewGame, addScore, awardRolloverLane,
  awardDropTarget, settleDrainedBall, spawnParticles, updateEffects, POINTS,
} from './rules-score.js';
import {
  drawCabinetAndPlayfield, drawRolloverLanes, drawRamps, drawBumpers,
  drawDropTargets, drawSlingshots, drawSpinnerAndSaucer, drawFlippers,
  drawPlunger, drawDrainAndApron, drawBall, drawParticlesAndPopups,
  FROST, EMBER,
} from './render-table.js';
import {
  drawBackdrop, drawLeftHudPanel, drawRightHudPanel,
  drawPauseOverlay, drawGameOverOverlay,
} from './render-hud.js';
import { bindInput } from './input.js';
import { sfx, setMuted, ensureAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const state = createGameState();
const ball = createBall(TABLE.plungerX, TABLE.plungerRestY);
const flippers = createFlippers();
const rampTracks = RAMPS.map((r) => sampleRampTrack(r.points));
const sensorCooldowns = new Map();

function cooldownReady(key, seconds) {
  const until = sensorCooldowns.get(key) || 0;
  if (state.time < until) return false;
  sensorCooldowns.set(key, state.time + seconds);
  return true;
}

function placeBallInPlunger() {
  ball.x = TABLE.plungerX;
  ball.y = TABLE.plungerRestY;
  ball.vx = 0; ball.vy = 0;
  state.plungerCharge = 0;
  state.charging = false;
}

function launchBall() {
  const power = state.plungerCharge;
  ball.vy = -(1080 + power * 920);
  ball.vx = 0;
  state.phase = 'playing';
  state.charging = false;
  state.plungerCharge = 0;
  state.message = power > 0.85 ? 'FULL POWER LAUNCH!' : 'BALL IN PLAY — FLIP WITH Z AND /';
  state.messageTimer = 2;
  if (!state.muted) sfx.launch(power);
}

function startRampRide(rampIndex) {
  const ramp = RAMPS[rampIndex];
  state.phase = 'ramp';
  state.rampRide = { index: rampIndex, distance: 0, track: rampTracks[rampIndex], total: trackLength(rampTracks[rampIndex]) };
  addScore(state, POINTS.ramp, ramp.label + '!', ramp.mouth.x, ramp.mouth.y - 44, 3000);
  spawnParticles(state, ramp.mouth.x, ramp.mouth.y, ramp.hue === 'frost' ? FROST : EMBER, 22, 320);
  if (!state.muted) sfx.ramp();
}

function updateRampRide(dt) {
  const ride = state.rampRide;
  ride.distance += dt * 980;
  const pos = pointAlongTrack(ride.track, ride.distance);
  ball.x = pos.x; ball.y = pos.y;
  if (Math.random() < 0.7) {
    spawnParticles(state, ball.x, ball.y, RAMPS[ride.index].hue === 'frost' ? FROST : EMBER, 2, 90);
  }
  if (pos.done || ride.distance >= ride.total) {
    const exit = RAMPS[ride.index].exitVelocity;
    ball.vx = exit.x; ball.vy = exit.y;
    state.rampRide = null;
    state.phase = 'playing';
    state.message = 'RAMP RETURN — BALL TO THE FLIPPER';
    state.messageTimer = 1.6;
  }
}

// Sensors are checked once per frame after physics: cheap distance tests
// against the ball, each with a cooldown so one pass scores once.
function checkSensors() {
  if (state.phase !== 'playing') return;

  RAMPS.forEach((ramp, i) => {
    const d = Math.hypot(ball.x - ramp.mouth.x, ball.y - ramp.mouth.y);
    if (d < ramp.mouth.r && ball.vy < -240 && cooldownReady('ramp' + i, 1.2)) startRampRide(i);
  });
  if (state.phase !== 'playing') return;

  ROLLOVER_LANES.forEach((lane, i) => {
    const d = Math.hypot(ball.x - lane.x, ball.y - lane.y);
    if (d < lane.r && cooldownReady('lane' + i, 0.9)) {
      const before = state.multiplier;
      awardRolloverLane(state, i, lane.x, lane.y + 36);
      spawnParticles(state, lane.x, lane.y, '#ffe45e', 12, 220);
      if (!state.muted) { sfx.lane(); if (state.multiplier > before) sfx.multiplier(); }
    }
  });

  DROP_TARGETS.forEach((target, i) => {
    if (state.targetsDown[i]) return;
    const hit = Math.abs(ball.x - target.x) < target.w / 2 + ball.r
      && Math.abs(ball.y - (target.y - 7)) < 17 + ball.r;
    if (hit && cooldownReady('target' + i, 0.6)) {
      const before = state.multiplier;
      awardDropTarget(state, i, target.x, target.y - 34);
      spawnParticles(state, target.x, target.y - 10, '#ffb03d', 16, 280);
      ball.vy = Math.abs(ball.vy) * 0.45 + 120; // rebound off the target face
      if (!state.muted) { sfx.target(); if (state.multiplier > before) sfx.multiplier(); }
    }
  });

  const spinnerDist = Math.hypot(ball.x - SPINNER.x, ball.y - SPINNER.y);
  if (spinnerDist < SPINNER.r + ball.r && Math.abs(ball.vy) > 180 && cooldownReady('spinner', 0.14)) {
    state.spinnerVelocity = Math.min(46, Math.abs(ball.vy) * 0.045) * (ball.vy > 0 ? 1 : -1);
    addScore(state, POINTS.spinnerTick, null, SPINNER.x, SPINNER.y - 40, 200);
    if (!state.muted) sfx.spinner();
  }

  const saucerDist = Math.hypot(ball.x - SAUCER.x, ball.y - SAUCER.y);
  if (saucerDist < SAUCER.r && cooldownReady('saucer', 2)) {
    state.phase = 'saucer';
    state.saucerTimer = 0.85;
    ball.x = SAUCER.x; ball.y = SAUCER.y; ball.vx = 0; ball.vy = 0;
    addScore(state, POINTS.saucer, 'SAUCER SCOOP!', SAUCER.x, SAUCER.y - 44, 2500);
    spawnParticles(state, SAUCER.x, SAUCER.y, '#ffe45e', 24, 340);
    if (!state.muted) sfx.saucer();
  }
}

const physicsHooks = {
  onBumper(index) {
    if (!cooldownReady('bumper' + index, 0.09)) return;
    state.bumperFlash[index] = 1;
    const bumper = [{ x: 540, y: 222 }, { x: 631, y: 178 }, { x: 722, y: 222 }][index];
    addScore(state, POINTS.bumper, null, bumper.x, bumper.y - 48, 500);
    spawnParticles(state, bumper.x, bumper.y, index === 1 ? EMBER : FROST, 12, 300);
    if (!state.muted) sfx.bumper(index);
  },
  onSlingshot(side) {
    if (!cooldownReady('sling' + side, 0.18)) return;
    state.slingFlash[side] = 1;
    addScore(state, POINTS.slingshot, null, side === 'left' ? 505 : 757, 478, 150);
    if (!state.muted) sfx.slingshot();
  },
  onWallHit() {
    if (cooldownReady('walltick', 0.4)) addScore(state, POINTS.wallTick, null);
  },
};

function handleDrain() {
  if (!state.muted) sfx.drain();
  spawnParticles(state, ball.x, 680, '#ff6b81', 18, 260);
  settleDrainedBall(state);
  if (state.phase === 'gameover') {
    if (!state.muted) sfx.gameOver();
    placeBallInPlunger();
  } else {
    placeBallInPlunger();
  }
}

function update(dt) {
  if (state.paused) return;
  updateEffects(state, dt);
  updateFlipper(flippers.left, dt);
  updateFlipper(flippers.right, dt);

  if (state.phase === 'ready') {
    if (state.charging) state.plungerCharge = Math.min(1, state.plungerCharge + dt / 1.05);
    ball.y = TABLE.plungerRestY + state.plungerCharge * 14;
    return;
  }
  if (state.phase === 'ramp') { updateRampRide(dt); return; }
  if (state.phase === 'saucer') {
    state.saucerTimer -= dt;
    if (state.saucerTimer <= 0) {
      state.phase = 'playing';
      ball.vx = -330; ball.vy = -760; // eject up-left toward the bumpers
      state.message = 'SAUCER EJECT!';
      state.messageTimer = 1.4;
    }
    return;
  }
  if (state.phase !== 'playing') return;

  stepBallPhysics(ball, dt, physicsHooks, (b) => collideBallWithBothFlippers(b, flippers));
  checkSensors();

  // Weak launch or a ball that settles back into the plunger lane: re-ready.
  const inPlungerLane = ball.x > TABLE.divider + 4;
  if (inPlungerLane && ball.y > 600 && Math.abs(ball.vy) < 90 && Math.abs(ball.vx) < 90) {
    state.phase = 'ready';
    placeBallInPlunger();
    state.message = 'TOO SOFT — CHARGE LONGER, THEN RELEASE';
    state.messageTimer = 2.4;
    return;
  }
  if (!inPlungerLane && ball.y > DRAIN_Y) handleDrain();
  // Safety net: a ball that somehow escapes the cabinet drains cleanly.
  if (ball.y > VIEW.height + 60 || ball.x < 360 || ball.x > 940) handleDrain();
}

function render() {
  drawBackdrop(ctx, state);
  drawLeftHudPanel(ctx, state);
  drawRightHudPanel(ctx, state);
  drawCabinetAndPlayfield(ctx, state);
  drawRamps(ctx, state);
  drawRolloverLanes(ctx, state);
  drawSpinnerAndSaucer(ctx, state);
  drawDropTargets(ctx, state);
  drawSlingshots(ctx, state);
  drawBumpers(ctx, state);
  drawDrainAndApron(ctx);
  drawFlippers(ctx, flippers);
  drawPlunger(ctx, state);
  drawBall(ctx, ball, state.phase === 'ramp');
  drawParticlesAndPopups(ctx, state);
  if (state.paused) drawPauseOverlay(ctx);
  if (state.phase === 'gameover') drawGameOverOverlay(ctx, state);
}

function newGame() {
  resetForNewGame(state);
  sensorCooldowns.clear();
  placeBallInPlunger();
}

bindInput(canvas, {
  setFlipper(side, held) {
    if (flippers[side].held !== held && held && !state.muted) { ensureAudio(); sfx.flipper(); }
    flippers[side].held = held;
  },
  plungerDown() {
    if (state.phase === 'gameover') { newGame(); return; }
    if (state.phase === 'ready' && !state.paused) state.charging = true;
  },
  plungerUp() {
    if (state.phase === 'ready' && state.charging) launchBall();
    state.charging = false;
  },
  togglePause() { state.paused = !state.paused; },
  toggleMute() {
    state.muted = !state.muted;
    setMuted(state.muted);
    state.message = state.muted ? 'SOUND OFF (M TO UNMUTE)' : 'SOUND ON';
    state.messageTimer = 1.6;
  },
  confirm() {
    if (state.phase === 'gameover') newGame();
  },
  pointerAction(side, down) {
    if (state.phase === 'gameover') { if (down) newGame(); return; }
    if (state.phase === 'ready') {
      if (down) state.charging = true;
      else if (state.charging) launchBall();
      return;
    }
    flippers[side].held = down;
    if (down && !state.muted) sfx.flipper();
  },
});

// Deterministic staged states for the entry screenshots (?shot=cover etc).
// Normal play (no query) starts ready to launch, exactly as a player sees.
function stageShot(name) {
  state.time = 2.4;
  state.highScore = 512750;
  if (name === 'cover') {
    state.phase = 'playing';
    state.score = 248500; state.ballNumber = 2; state.multiplier = 4; state.bonusPool = 18500;
    state.lanesLit = [true, true, false];
    state.targetsDown = [true, false, false];
    state.bumperFlash = [0.9, 1, 0.55];
    state.slingFlash.left = 0.7;
    state.message = 'EMBER RAMP +100,000 — MULTIPLIER x4';
    ball.x = 631; ball.y = 512; ball.vx = 240; ball.vy = -320;
    flippers.left.held = true; flippers.left.angle = -0.58;
    spawnParticles(state, 631, 178, EMBER, 20, 340);
    spawnParticles(state, 540, 222, FROST, 14, 300);
    state.popups.push({ x: 631, y: 118, text: '+4,000', life: 1, maxLife: 1 });
  } else if (name === 'action') {
    state.phase = 'ramp';
    state.score = 186250; state.ballNumber = 1; state.multiplier = 3; state.bonusPool = 12000;
    state.lanesLit = [true, false, true];
    state.bumperFlash = [0.4, 0.85, 1];
    state.message = 'FROST RAMP +75,000!';
    state.rampRide = { index: 0, distance: 0, track: rampTracks[0], total: trackLength(rampTracks[0]) };
    const pos = pointAlongTrack(rampTracks[0], state.rampRide.total * 0.58);
    ball.x = pos.x; ball.y = pos.y;
    spawnParticles(state, ball.x, ball.y, FROST, 18, 260);
    state.popups.push({ x: ball.x, y: ball.y - 36, text: '+75,000', life: 1, maxLife: 1 });
  } else if (name === 'targets') {
    state.phase = 'playing';
    state.score = 324000; state.ballNumber = 3; state.multiplier = 6; state.bonusPool = 31000;
    state.lanesLit = [true, true, true];
    state.targetsDown = [true, true, false];
    state.bumperFlash = [0.7, 0.5, 0.9];
    state.slingFlash.right = 0.8;
    state.spinnerVelocity = 30; state.spinnerAngle = 0.7;
    state.message = 'ONE TARGET LEFT — BANK = 25,000 + MULTIPLIER UP';
    ball.x = 704; ball.y = 392; ball.vx = -60; ball.vy = -520;
    flippers.right.held = true; flippers.right.angle = Math.PI + 0.58;
    spawnParticles(state, 631, 326, '#ffb03d', 18, 300);
    state.popups.push({ x: 631, y: 286, text: '+30,000', life: 1, maxLife: 1 });
  } else if (name === 'gameover') {
    state.phase = 'gameover';
    state.score = 512750; state.ballNumber = 3; state.multiplier = 5; state.bonusPool = 0;
    state.lanesLit = [true, false, true];
    state.targetsDown = [false, true, false];
    state.message = 'GAME OVER — ENTER TO PLAY AGAIN';
    placeBallInPlunger();
  }
}

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  stageShot(shot);
  render(); // one frozen, deterministic frame for the screenshot
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(1 / 30, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
