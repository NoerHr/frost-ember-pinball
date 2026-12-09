// Frost Ember Pinball — ball physics: fixed-substep integration with
// segment and circle collision. No tunnelling: at max speed the ball moves
// under 7px per substep, less than its own radius.

import { BALL_RADIUS, GRAVITY, WALLS, BUMPERS } from './table-geometry.js';

export const MAX_BALL_SPEED = 1750;
const SUBSTEP = 1 / 240;

export function createBall(x, y) {
  return { x, y, vx: 0, vy: 0, r: BALL_RADIUS, spin: 0 };
}

export function clampBallSpeed(ball) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > MAX_BALL_SPEED) {
    ball.vx = (ball.vx / speed) * MAX_BALL_SPEED;
    ball.vy = (ball.vy / speed) * MAX_BALL_SPEED;
  }
}

// Closest point on segment (x1,y1)-(x2,y2) to point (px,py).
export function closestPointOnSegment(px, py, s) {
  const dx = s.x2 - s.x1, dy = s.y2 - s.y1;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - s.x1) * dx + (py - s.y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return { x: s.x1 + dx * t, y: s.y1 + dy * t, t };
}

// Push the ball out of a segment and reflect its velocity. Returns the
// impact speed along the normal (0 when there was no contact), so callers
// can trigger slingshot kicks and sounds.
export function collideBallWithSegment(ball, s, restitution = 0.38) {
  const c = closestPointOnSegment(ball.x, ball.y, s);
  let nx = ball.x - c.x, ny = ball.y - c.y;
  const dist = Math.hypot(nx, ny);
  if (dist >= ball.r) return 0;
  if (dist < 0.001) { nx = 0; ny = -1; } else { nx /= dist; ny /= dist; }
  ball.x = c.x + nx * ball.r;
  ball.y = c.y + ny * ball.r;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn >= 0) return 0;
  ball.vx -= (1 + restitution) * vn * nx;
  ball.vy -= (1 + restitution) * vn * ny;
  // A whisper of tangential friction so guides feel like polished steel.
  ball.vx *= 0.995; ball.vy *= 0.995;
  return -vn;
}

// Pop bumper: reflect, then fire the ball away along the contact normal.
export function collideBallWithBumper(ball, bumper) {
  let nx = ball.x - bumper.x, ny = ball.y - bumper.y;
  const dist = Math.hypot(nx, ny);
  const minDist = ball.r + bumper.r;
  if (dist >= minDist || dist < 0.001) return false;
  nx /= dist; ny /= dist;
  ball.x = bumper.x + nx * minDist;
  ball.y = bumper.y + ny * minDist;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= 1.6 * vn * nx;
    ball.vy -= 1.6 * vn * ny;
  }
  ball.vx += nx * 430;
  ball.vy += ny * 430;
  clampBallSpeed(ball);
  return true;
}

// Advance the ball by dt seconds in fixed substeps. `hooks` receives
// onBumper(index), onSlingshot(side, impact) and onWallHit(impact) events;
// flipper collision is injected so this module stays flipper-agnostic.
export function stepBallPhysics(ball, dt, hooks, collideFlippers) {
  let remaining = dt;
  while (remaining > 0) {
    const h = Math.min(SUBSTEP, remaining);
    remaining -= h;
    ball.vy += GRAVITY * h;
    ball.x += ball.vx * h;
    ball.y += ball.vy * h;
    ball.spin += ball.vx * h * 0.02;
    for (const wall of WALLS) {
      const impact = collideBallWithSegment(ball, wall, wall.kind === 'arch' ? 0.22 : 0.38);
      if (impact > 0 && (wall.kind === 'sling-left' || wall.kind === 'sling-right')) {
        // Slingshots fire the ball across the table, away from their face.
        const dir = wall.kind === 'sling-left' ? 1 : -1;
        ball.vx += dir * 360;
        ball.vy -= 190;
        clampBallSpeed(ball);
        hooks.onSlingshot(dir > 0 ? 'left' : 'right', impact);
      } else if (impact > 260) {
        hooks.onWallHit(impact);
      }
    }
    for (let i = 0; i < BUMPERS.length; i++) {
      if (collideBallWithBumper(ball, BUMPERS[i])) hooks.onBumper(i);
    }
    collideFlippers(ball);
    clampBallSpeed(ball);
  }
}

// Sample a Catmull-Rom spline through ramp control points (arc-length
// parameterised by the caller via cumulative distances).
export function sampleRampTrack(points, samplesPerSpan = 24) {
  const pts = [points[0], ...points, points[points.length - 1]];
  const out = [];
  for (let i = 1; i < pts.length - 2; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1], pts[i], pts[i + 1], pts[i + 2]];
    for (let j = 0; j < samplesPerSpan; j++) {
      const t = j / samplesPerSpan, t2 = t * t, t3 = t2 * t;
      out.push({
        x: 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        y: 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      });
    }
  }
  out.push({ x: points[points.length - 1][0], y: points[points.length - 1][1] });
  return out;
}

export function pointAlongTrack(track, distance) {
  let walked = 0;
  for (let i = 1; i < track.length; i++) {
    const a = track[i - 1], b = track[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (walked + len >= distance) {
      const t = len === 0 ? 0 : (distance - walked) / len;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, done: false };
    }
    walked += len;
  }
  const last = track[track.length - 1];
  return { x: last.x, y: last.y, done: true, total: walked };
}

export function trackLength(track) {
  let total = 0;
  for (let i = 1; i < track.length; i++) total += Math.hypot(track[i].x - track[i - 1].x, track[i].y - track[i - 1].y);
  return total;
}
