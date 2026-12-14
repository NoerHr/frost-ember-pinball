// Frost Ember Pinball — flippers: snap rotation, surface-velocity collision
// so a shot's direction depends on where along the bat the ball connects,
// and a held flipper can cradle (trap) the ball against the inlane guide.

import { FLIPPER_PIVOTS, FLIPPER_LENGTH } from './table-geometry.js';
import { closestPointOnSegment, clampBallSpeed } from './physics.js';

const REST_DROP = 0.55; // radians below horizontal at rest
const RAISED = -0.58; // radians above horizontal when held
const SNAP_UP = 24; // rad/s — fast enough to feel like a real coil
const SNAP_DOWN = 15;
export const FLIPPER_RADIUS = 10;

export function createFlippers() {
  return {
    left: { side: 'left', pivot: FLIPPER_PIVOTS.left, angle: REST_DROP, omega: 0, held: false },
    right: { side: 'right', pivot: FLIPPER_PIVOTS.right, angle: Math.PI - REST_DROP, omega: 0, held: false },
  };
}

function targetAngle(flipper) {
  if (flipper.side === 'left') return flipper.held ? RAISED : REST_DROP;
  return flipper.held ? Math.PI - RAISED : Math.PI - REST_DROP;
}

export function updateFlipper(flipper, dt) {
  const target = targetAngle(flipper);
  const speed = flipper.held ? SNAP_UP : SNAP_DOWN;
  const delta = target - flipper.angle;
  const step = Math.max(-speed * dt, Math.min(speed * dt, delta));
  flipper.angle += step;
  flipper.omega = dt > 0 ? step / dt : 0;
}

export function flipperTip(flipper) {
  return {
    x: flipper.pivot.x + Math.cos(flipper.angle) * FLIPPER_LENGTH,
    y: flipper.pivot.y + Math.sin(flipper.angle) * FLIPPER_LENGTH,
  };
}

// Collide the ball with one flipper bat. The bat's surface velocity at the
// contact point is added back after reflection — that is what launches the
// ball up-table on a flip and lets a still bat dead-bounce a slow ball.
export function collideBallWithFlipper(ball, flipper) {
  const tip = flipperTip(flipper);
  const seg = { x1: flipper.pivot.x, y1: flipper.pivot.y, x2: tip.x, y2: tip.y };
  const c = closestPointOnSegment(ball.x, ball.y, seg);
  let nx = ball.x - c.x, ny = ball.y - c.y;
  const dist = Math.hypot(nx, ny);
  const minDist = ball.r + FLIPPER_RADIUS;
  if (dist >= minDist || dist < 0.001) return false;
  nx /= dist; ny /= dist;
  ball.x = c.x + nx * minDist;
  ball.y = c.y + ny * minDist;
  // Surface velocity of the rotating bat at the contact point.
  const rx = c.x - flipper.pivot.x, ry = c.y - flipper.pivot.y;
  const surfVx = -flipper.omega * ry;
  const surfVy = flipper.omega * rx;
  const relVx = ball.vx - surfVx, relVy = ball.vy - surfVy;
  const vn = relVx * nx + relVy * ny;
  if (vn < 0) {
    const restitution = 0.28;
    ball.vx = relVx - (1 + restitution) * vn * nx + surfVx * 1.12;
    ball.vy = relVy - (1 + restitution) * vn * ny + surfVy * 1.12;
    // Extra coil punch when the bat is actively swinging up.
    if (Math.abs(flipper.omega) > 4) {
      ball.vx += nx * 130;
      ball.vy += ny * 130;
    }
    clampBallSpeed(ball);
  }
  return true;
}

export function collideBallWithBothFlippers(ball, flippers) {
  collideBallWithFlipper(ball, flippers.left);
  collideBallWithFlipper(ball, flippers.right);
}
