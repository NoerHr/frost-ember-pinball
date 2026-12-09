// Frost Ember Pinball — rules and scoring: one state object, every award
// routed through addScore so the multiplier and bonus pool stay consistent.

export const POINTS = {
  bumper: 1000,
  slingshot: 250,
  rolloverLane: 2500,
  dropTarget: 5000,
  targetBankClear: 25000,
  ramp: 25000,
  spinnerTick: 500,
  saucer: 10000,
  wallTick: 10,
};
export const BALLS_PER_GAME = 3;
export const MAX_MULTIPLIER = 10;

export function createGameState() {
  return {
    phase: 'ready', // ready | playing | ramp | saucer | bonus | gameover
    score: 0,
    highScore: 0,
    ballNumber: 1,
    multiplier: 1,
    bonusPool: 0,
    lanesLit: [false, false, false],
    targetsDown: [false, false, false],
    bumperFlash: [0, 0, 0],
    slingFlash: { left: 0, right: 0 },
    message: 'HOLD SPACE TO CHARGE THE PLUNGER',
    messageTimer: 0,
    plungerCharge: 0,
    charging: false,
    paused: false,
    muted: false,
    spinnerAngle: 0,
    spinnerVelocity: 0,
    particles: [],
    popups: [],
    phaseTimer: 0,
    rampRide: null,
    saucerTimer: 0,
    time: 0,
  };
}

export function resetForNewGame(state) {
  const high = state.highScore;
  Object.assign(state, createGameState());
  state.highScore = high;
  state.message = 'BALL 1 — HOLD SPACE, RELEASE TO LAUNCH';
}

export function formatScore(n) {
  return Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// Central scoring funnel. `bonus` points also feed the end-of-ball pool,
// which is paid out multiplied when the ball drains.
export function addScore(state, basePoints, label, x, y, bonus = 0) {
  const awarded = basePoints * state.multiplier;
  state.score += awarded;
  state.bonusPool += bonus;
  if (state.score > state.highScore) state.highScore = state.score;
  if (label) {
    state.message = label;
    state.messageTimer = 2.2;
    if (x !== undefined) {
      state.popups.push({ x, y, text: '+' + formatScore(awarded), life: 1.1, maxLife: 1.1 });
    }
  }
  return awarded;
}

export function raiseMultiplier(state, reason) {
  if (state.multiplier < MAX_MULTIPLIER) {
    state.multiplier += 1;
    state.message = reason + ' — MULTIPLIER x' + state.multiplier;
  } else {
    state.message = reason + ' — MULTIPLIER MAX x' + MAX_MULTIPLIER;
  }
  state.messageTimer = 2.6;
}

// Rollover lane hit: light it; completing I-C-E raises the multiplier.
export function awardRolloverLane(state, index, x, y) {
  if (!state.lanesLit[index]) {
    state.lanesLit[index] = true;
    addScore(state, POINTS.rolloverLane, 'LANE LIT', x, y, 1000);
    if (state.lanesLit.every(Boolean)) {
      state.lanesLit = [false, false, false];
      raiseMultiplier(state, 'I-C-E COMPLETE');
      addScore(state, 10000, null, x, y - 26, 2000);
    }
  } else {
    addScore(state, 500, null, x, y, 250);
  }
}

// Drop target hit: knock it down; clearing the bank pays big + multiplier.
export function awardDropTarget(state, index, x, y) {
  state.targetsDown[index] = true;
  addScore(state, POINTS.dropTarget, 'DROP TARGET', x, y, 1500);
  if (state.targetsDown.every(Boolean)) {
    state.targetsDown = [false, false, false];
    addScore(state, POINTS.targetBankClear, 'TARGET BANK CLEAR!', x, y - 30, 5000);
    raiseMultiplier(state, 'TARGET BANK');
  }
}

// Ball drained: pay the bonus pool (multiplied), then next ball or game over.
export function settleDrainedBall(state) {
  const bonusPaid = state.bonusPool * state.multiplier;
  state.score += bonusPaid;
  if (state.score > state.highScore) state.highScore = state.score;
  state.bonusPool = 0;
  state.lanesLit = [false, false, false];
  state.targetsDown = [false, false, false];
  const wasLastBall = state.ballNumber >= BALLS_PER_GAME;
  state.message = bonusPaid > 0
    ? 'BONUS +' + formatScore(bonusPaid) + (wasLastBall ? '' : ' — BALL ' + (state.ballNumber + 1))
    : (wasLastBall ? 'GAME OVER' : 'BALL ' + (state.ballNumber + 1) + ' — LAUNCH WHEN READY');
  state.messageTimer = 3;
  if (wasLastBall) {
    state.phase = 'gameover';
  } else {
    state.ballNumber += 1;
    state.multiplier = 1;
    state.phase = 'ready';
  }
  return bonusPaid;
}

export function spawnParticles(state, x, y, colour, count = 14, speed = 260) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (state.time % 1);
    const v = speed * (0.35 + ((i * 37) % 10) / 14);
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0.55, maxLife: 0.55, colour, size: 2 + (i % 3),
    });
  }
  if (state.particles.length > 320) state.particles.splice(0, state.particles.length - 320);
}

export function updateEffects(state, dt) {
  state.time += dt;
  if (state.messageTimer > 0) state.messageTimer -= dt;
  for (let i = 0; i < 3; i++) state.bumperFlash[i] = Math.max(0, state.bumperFlash[i] - dt * 3.2);
  state.slingFlash.left = Math.max(0, state.slingFlash.left - dt * 4);
  state.slingFlash.right = Math.max(0, state.slingFlash.right - dt * 4);
  state.spinnerAngle += state.spinnerVelocity * dt;
  state.spinnerVelocity *= Math.pow(0.25, dt);
  for (const p of state.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const p of state.popups) { p.life -= dt; p.y -= 42 * dt; }
  state.popups = state.popups.filter((p) => p.life > 0);
}
