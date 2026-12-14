// Frost Ember Pinball — table layout: every wall, lane, bumper, ramp and
// target lives here as plain data so physics and rendering share one truth.

export const VIEW = { width: 1280, height: 720 };
export const BALL_RADIUS = 11;
export const GRAVITY = 1420; // px / s^2 — heavy steel-ball feel

// Playfield bounds. The table is portrait, centred in the landscape frame;
// the plunger lane is the narrow channel on the far right.
export const TABLE = {
  left: 405,
  right: 895, // outer plunger wall
  divider: 858, // wall between playfield and plunger lane
  top: 22,
  bottom: 700,
  centreX: 631,
  plungerX: 876,
  plungerRestY: 648,
};

const seg = (x1, y1, x2, y2, kind = 'wall') => ({ x1, y1, x2, y2, kind });

// The arched top of the cabinet, approximated with short segments so the
// launched ball rolls smoothly around the orbit instead of bouncing.
function topArchSegments() {
  const cx = 650, cy = 162, rx = 245, ry = 140, out = [];
  let prev = null;
  for (let i = 0; i <= 28; i++) {
    const a = Math.PI + (i / 28) * Math.PI; // left wall -> over the top -> right wall
    const p = { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry };
    if (prev) out.push(seg(prev.x, prev.y, p.x, p.y, 'arch'));
    prev = p;
  }
  return out;
}

// All static colliders. kind drives restitution / kick behaviour in physics.
export const WALLS = [
  ...topArchSegments(),
  seg(TABLE.left, 162, TABLE.left, 700), // left outer wall (contains the outlane)
  seg(TABLE.right, 162, TABLE.right, 682), // plunger outer wall
  seg(TABLE.divider, 128, TABLE.divider, 505), // plunger divider (upper)
  seg(TABLE.divider, 505, TABLE.divider, 682), // plunger divider (lower)
  seg(TABLE.divider, 682, TABLE.right, 682, 'floor'), // plunger floor
  // Rollover-lane divider pegs under the arch (I-C-E lanes).
  seg(576, 66, 576, 128, 'peg'),
  seg(687, 66, 687, 128, 'peg'),
  // Outlane dividers: outside them the ball is gone, inside is the inlane.
  seg(455, 428, 455, 548, 'guide'),
  seg(807, 428, 807, 548, 'guide'),
  // Inlane guides funnelling the ball down to the flippers.
  seg(470, 548, 548, 638, 'guide'),
  seg(792, 548, 714, 638, 'guide'),
  // Outlanes stay open to the bottom: a ball outside a divider drains.
  // Slingshot triangles (the long face is the kicking face).
  seg(478, 462, 552, 538, 'sling-left'),
  seg(552, 538, 478, 538, 'sling-side'),
  seg(478, 538, 478, 462, 'sling-side'),
  seg(784, 462, 710, 538, 'sling-right'),
  seg(710, 538, 784, 538, 'sling-side'),
  seg(784, 538, 784, 462, 'sling-side'),
  // Small rebound posts guarding the ramp mouths.
  seg(492, 392, 492, 430, 'post'),
  seg(770, 392, 770, 430, 'post'),
];

// Three pop bumpers in the classic triangle, frost / ember / frost-ember.
export const BUMPERS = [
  { x: 540, y: 222, r: 33, name: 'FROST', hue: 'frost' },
  { x: 631, y: 178, r: 35, name: 'EMBER', hue: 'ember' },
  { x: 722, y: 222, r: 33, name: 'FROST', hue: 'frost' },
];

// Rollover lanes across the top: light I-C-E to raise the multiplier.
export const ROLLOVER_LANES = [
  { x: 520, y: 104, r: 30, letter: 'I' },
  { x: 631, y: 92, r: 30, letter: 'C' },
  { x: 742, y: 104, r: 30, letter: 'E' },
];

// Drop-target bank below the bumpers. Clear all three for a multiplier step.
export const DROP_TARGETS = [
  { x: 558, y: 336, w: 34, h: 14, label: 'F' },
  { x: 631, y: 336, w: 34, h: 14, label: 'E' },
  { x: 704, y: 336, w: 34, h: 14, label: 'F' },
];

// Elevated crossover ramps. A fast ball through a mouth rides the track
// (Catmull-Rom through these points) and drops into the opposite inlane.
export const RAMPS = [
  {
    id: 'frost-ramp', label: 'FROST RAMP', hue: 'frost',
    mouth: { x: 452, y: 348, r: 27 },
    points: [[452, 348], [432, 244], [468, 142], [578, 90], [718, 96], [812, 172], [820, 300], [792, 468], [764, 566]],
    exitVelocity: { x: -40, y: 260 },
  },
  {
    id: 'ember-ramp', label: 'EMBER RAMP', hue: 'ember',
    mouth: { x: 798, y: 348, r: 27 },
    points: [[798, 348], [826, 244], [792, 142], [684, 90], [544, 96], [448, 172], [440, 300], [470, 468], [500, 566]],
    exitVelocity: { x: 40, y: 260 },
  },
];

// Spinner on the left orbit: the ball rips through it on the way down.
export const SPINNER = { x: 438, y: 196, r: 24 };

// Saucer scoop on the right: captures the ball, pays out, ejects it upward.
export const SAUCER = { x: 800, y: 402, r: 20 };

// Flipper pivots; the drain gap sits between the resting tips.
export const FLIPPER_PIVOTS = {
  left: { x: 548, y: 652 },
  right: { x: 714, y: 652 },
};
export const FLIPPER_LENGTH = 80;
export const DRAIN_Y = 694;
