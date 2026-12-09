// Frost Ember Pinball — table rendering: cabinet, playfield art, ramps,
// bumpers, targets, flippers, plunger and the ball. Pure canvas 2D,
// every shape drawn in code, glow via shadowBlur and radial gradients.

import {
  TABLE, BUMPERS, ROLLOVER_LANES, DROP_TARGETS, RAMPS, SPINNER, SAUCER,
} from './table-geometry.js';
import { sampleRampTrack } from './physics.js';
import { flipperTip, FLIPPER_RADIUS } from './flippers.js';

export const FROST = '#54e0ff';
export const EMBER = '#ff8a3d';
const rampTracks = RAMPS.map((r) => sampleRampTrack(r.points));

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function tableOutlinePath(ctx) {
  ctx.beginPath();
  ctx.moveTo(TABLE.left, 700);
  ctx.lineTo(TABLE.left, 162);
  ctx.ellipse(650, 162, 245, 140, 0, Math.PI, 0, false);
  ctx.lineTo(TABLE.right, 700);
  ctx.closePath();
}

export function drawCabinetAndPlayfield(ctx, state) {
  // Cabinet shell with a frost-to-ember rim.
  const rim = ctx.createLinearGradient(TABLE.left, 0, TABLE.right, 0);
  rim.addColorStop(0, '#0e5f7a'); rim.addColorStop(0.5, '#27306e'); rim.addColorStop(1, '#8a3a10');
  tableOutlinePath(ctx);
  ctx.fillStyle = rim;
  ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = '#d9f6ff'; ctx.stroke();

  ctx.save();
  tableOutlinePath(ctx);
  ctx.clip();
  // Playfield: deep-space blue, frost glow left, ember glow right.
  const field = ctx.createLinearGradient(0, 0, 0, 720);
  field.addColorStop(0, '#101d4d'); field.addColorStop(0.55, '#0a1230'); field.addColorStop(1, '#160d2e');
  ctx.fillStyle = field;
  ctx.fillRect(TABLE.left, 0, TABLE.right - TABLE.left, 720);
  const frostGlow = ctx.createRadialGradient(470, 240, 20, 470, 240, 330);
  frostGlow.addColorStop(0, 'rgba(84,224,255,0.34)'); frostGlow.addColorStop(1, 'rgba(84,224,255,0)');
  ctx.fillStyle = frostGlow; ctx.fillRect(TABLE.left, 0, 500, 720);
  const emberGlow = ctx.createRadialGradient(800, 240, 20, 800, 240, 330);
  emberGlow.addColorStop(0, 'rgba(255,122,40,0.34)'); emberGlow.addColorStop(1, 'rgba(255,122,40,0)');
  ctx.fillStyle = emberGlow; ctx.fillRect(560, 0, 340, 720);

  drawPlayfieldArt(ctx, state);
  drawLaneGuides(ctx);
  ctx.restore();
}

// Decorative art printed on the playfield: a frozen comet meeting a flame.
function drawPlayfieldArt(ctx, state) {
  ctx.save();
  ctx.globalAlpha = 0.5;
  // Snowflake starburst, left.
  ctx.strokeStyle = FROST; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + state.time * 0.05;
    ctx.beginPath();
    ctx.moveTo(505, 452);
    ctx.lineTo(505 + Math.cos(a) * 52, 452 + Math.sin(a) * 52);
    ctx.stroke();
  }
  // Flame swirl, right.
  ctx.strokeStyle = EMBER; ctx.lineWidth = 4;
  ctx.beginPath();
  for (let t = 0; t <= 1.001; t += 0.05) {
    const a = t * Math.PI * 3.2 + state.time * 0.4;
    const r = 8 + t * 46;
    const x = 758 + Math.cos(a) * r, y = 452 + Math.sin(a) * r * 0.82 - t * 22;
    if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Centre emblem ring between the two elements.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(631, 452, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('FROST', 631, 443);
  ctx.fillText('EMBER', 631, 461);
  ctx.restore();
}

function strokeSegment(ctx, x1, y1, x2, y2, colour, width) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.stroke();
}

// Wire guides, outlane dividers, inlane rails and the plunger divider.
function drawLaneGuides(ctx) {
  ctx.save();
  strokeSegment(ctx, TABLE.divider, 128, TABLE.divider, 682, '#cfe9ff', 5);
  strokeSegment(ctx, 455, 428, 455, 548, FROST, 5);
  strokeSegment(ctx, 807, 428, 807, 548, EMBER, 5);
  strokeSegment(ctx, 470, 548, 548, 638, '#ffffff', 6);
  strokeSegment(ctx, 792, 548, 714, 638, '#ffffff', 6);
  // Lane labels players actually read.
  ctx.font = '800 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#9fdcff'; ctx.fillText('OUT', 430, 500);
  ctx.fillStyle = '#ffc49a'; ctx.fillText('OUT', 832, 500);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('IN', 492, 505); ctx.fillText('IN', 770, 505);
  ctx.restore();
}

export function drawRolloverLanes(ctx, state) {
  ROLLOVER_LANES.forEach((lane, i) => {
    const lit = state.lanesLit[i];
    ctx.save();
    ctx.beginPath(); ctx.arc(lane.x, lane.y, 21, 0, Math.PI * 2);
    ctx.fillStyle = lit ? '#ffe45e' : 'rgba(20,34,80,0.9)';
    ctx.shadowColor = lit ? '#ffe45e' : 'transparent';
    ctx.shadowBlur = lit ? 22 : 0;
    ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = lit ? '#fff6bf' : '#7fb6ff'; ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = lit ? '#5a3d00' : '#cfe6ff';
    ctx.font = '900 22px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(lane.letter, lane.x, lane.y + 1);
    ctx.restore();
  });
  ctx.save();
  ctx.fillStyle = 'rgba(220,240,255,0.9)';
  ctx.font = '800 12px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('LIGHT I-C-E = MULTIPLIER UP', 631, 140);
  ctx.restore();
}

// Elevated crossover ramps: translucent track, bright rails, chevrons.
export function drawRamps(ctx, state) {
  RAMPS.forEach((ramp, idx) => {
    const track = rampTracks[idx];
    const colour = ramp.hue === 'frost' ? FROST : EMBER;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const trace = () => {
      ctx.beginPath();
      track.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    };
    trace(); ctx.strokeStyle = 'rgba(6,10,28,0.55)'; ctx.lineWidth = 30; ctx.stroke();
    trace(); ctx.strokeStyle = ramp.hue === 'frost' ? 'rgba(84,224,255,0.30)' : 'rgba(255,138,61,0.30)';
    ctx.lineWidth = 24; ctx.stroke();
    trace(); ctx.strokeStyle = colour; ctx.lineWidth = 3;
    ctx.shadowColor = colour; ctx.shadowBlur = 10; ctx.stroke();
    ctx.shadowBlur = 0;
    // Direction chevrons marching along the track.
    ctx.fillStyle = '#ffffff';
    for (let i = 14; i < track.length - 8; i += 26) {
      const a = track[i], b = track[i + 4];
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(ang);
      ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-5, -6); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // Mouth arch + label so the shot reads at a glance.
    ctx.beginPath(); ctx.arc(ramp.mouth.x, ramp.mouth.y, 24, Math.PI, 0);
    ctx.lineWidth = 6; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    ctx.font = '900 14px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = colour;
    const labelX = ramp.mouth.x + (ramp.hue === 'frost' ? 58 : -40);
    ctx.fillText(ramp.label, labelX, ramp.mouth.y + 34);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 12px system-ui, sans-serif';
    ctx.fillText('25,000', labelX, ramp.mouth.y + 50);
    ctx.restore();
  });
}

export function drawBumpers(ctx, state) {
  BUMPERS.forEach((bumper, i) => {
    const flash = state.bumperFlash[i];
    const base = bumper.hue === 'frost' ? FROST : EMBER;
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 4 + i * 2.1);
    ctx.save();
    ctx.beginPath(); ctx.arc(bumper.x, bumper.y, bumper.r + 8 + flash * 10, 0, Math.PI * 2);
    ctx.fillStyle = bumper.hue === 'frost'
      ? `rgba(84,224,255,${0.14 + flash * 0.4})` : `rgba(255,138,61,${0.14 + flash * 0.4})`;
    ctx.fill();
    const cap = ctx.createRadialGradient(bumper.x - 10, bumper.y - 12, 4, bumper.x, bumper.y, bumper.r);
    cap.addColorStop(0, '#ffffff');
    cap.addColorStop(0.45, flash > 0.25 ? '#fff3b0' : base);
    cap.addColorStop(1, bumper.hue === 'frost' ? '#0b6f92' : '#a83c05');
    ctx.beginPath(); ctx.arc(bumper.x, bumper.y, bumper.r, 0, Math.PI * 2);
    ctx.fillStyle = cap;
    ctx.shadowColor = base; ctx.shadowBlur = 16 + pulse * 10 + flash * 30;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    ctx.beginPath(); ctx.arc(bumper.x, bumper.y, bumper.r * 0.52, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(8,14,40,0.85)'; ctx.fill();
    ctx.strokeStyle = base; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 11px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('1000', bumper.x, bumper.y);
    ctx.restore();
  });
}

export function drawDropTargets(ctx, state) {
  DROP_TARGETS.forEach((target, i) => {
    const down = state.targetsDown[i];
    ctx.save();
    if (!down) {
      const grad = ctx.createLinearGradient(target.x, target.y - 22, target.x, target.y + 10);
      grad.addColorStop(0, '#ffe45e'); grad.addColorStop(1, '#ff7a1a');
      roundRect(ctx, target.x - target.w / 2, target.y - 24, target.w, 34, 6);
      ctx.fillStyle = grad;
      ctx.shadowColor = '#ffb03d'; ctx.shadowBlur = 14;
      ctx.fill(); ctx.shadowBlur = 0;
      ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke();
      ctx.fillStyle = '#4a2400';
      ctx.font = '900 18px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(target.label, target.x, target.y - 7);
    } else {
      roundRect(ctx, target.x - target.w / 2, target.y + 2, target.w, 8, 3);
      ctx.fillStyle = 'rgba(120,140,180,0.5)'; ctx.fill();
    }
    ctx.restore();
  });
  ctx.save();
  ctx.fillStyle = 'rgba(255,235,190,0.95)';
  ctx.font = '800 12px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('DROP TARGETS 5,000 EACH', 631, 366);
  ctx.restore();
}

export function drawSlingshots(ctx, state) {
  const shapes = [
    { pts: [[478, 462], [552, 538], [478, 538]], flash: state.slingFlash.left, colour: FROST },
    { pts: [[784, 462], [710, 538], [784, 538]], flash: state.slingFlash.right, colour: EMBER },
  ];
  for (const shape of shapes) {
    ctx.save();
    ctx.beginPath();
    shape.pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = shape.flash > 0.2 ? '#ffffff' : 'rgba(16,26,64,0.92)';
    ctx.shadowColor = shape.colour; ctx.shadowBlur = 8 + shape.flash * 26;
    ctx.fill(); ctx.shadowBlur = 0;
    ctx.lineWidth = 4; ctx.strokeStyle = shape.colour; ctx.stroke();
    const cx = shape.pts.reduce((s, p) => s + p[0], 0) / 3;
    const cy = shape.pts.reduce((s, p) => s + p[1], 0) / 3;
    ctx.fillStyle = shape.flash > 0.2 ? '#12204d' : '#ffffff';
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('250', cx, cy);
    ctx.restore();
  }
}

export function drawSpinnerAndSaucer(ctx, state) {
  ctx.save();
  // Spinner blade on the left orbit.
  ctx.translate(SPINNER.x, SPINNER.y);
  ctx.rotate(state.spinnerAngle);
  roundRect(ctx, -4, -21, 8, 42, 4);
  ctx.fillStyle = '#ffe45e'; ctx.shadowColor = '#ffe45e'; ctx.shadowBlur = 10; ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.fillStyle = '#fff3b0'; ctx.font = '800 11px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('SPIN', SPINNER.x + 24, SPINNER.y - 32);
  // Saucer scoop.
  const saucerGlow = 0.5 + 0.5 * Math.sin(state.time * 5);
  ctx.beginPath(); ctx.arc(SAUCER.x, SAUCER.y, SAUCER.r + 5, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255,228,94,${0.16 + saucerGlow * 0.14})`; ctx.fill();
  ctx.beginPath(); ctx.arc(SAUCER.x, SAUCER.y, SAUCER.r, 0, Math.PI * 2);
  const hole = ctx.createRadialGradient(SAUCER.x, SAUCER.y, 2, SAUCER.x, SAUCER.y, SAUCER.r);
  hole.addColorStop(0, '#000000'); hole.addColorStop(0.75, '#1a1030'); hole.addColorStop(1, '#ffe45e');
  ctx.fillStyle = hole; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#ffe45e'; ctx.stroke();
  ctx.fillStyle = '#ffe45e'; ctx.font = '800 11px system-ui, sans-serif';
  ctx.fillText('SAUCER 10K', SAUCER.x, SAUCER.y + 36);
  ctx.restore();
}

export function drawFlippers(ctx, flippers) {
  for (const flipper of [flippers.left, flippers.right]) {
    const tip = flipperTip(flipper);
    const colour = flipper.side === 'left' ? FROST : EMBER;
    ctx.save();
    ctx.lineCap = 'round';
    strokeSegment(ctx, flipper.pivot.x, flipper.pivot.y, tip.x, tip.y, 'rgba(0,0,0,0.45)', FLIPPER_RADIUS * 2 + 7);
    strokeSegment(ctx, flipper.pivot.x, flipper.pivot.y, tip.x, tip.y, '#ffffff', FLIPPER_RADIUS * 2 + 2);
    const grad = ctx.createLinearGradient(flipper.pivot.x, flipper.pivot.y, tip.x, tip.y);
    grad.addColorStop(0, colour); grad.addColorStop(1, '#ffe45e');
    ctx.shadowColor = colour; ctx.shadowBlur = 12;
    strokeSegment(ctx, flipper.pivot.x, flipper.pivot.y, tip.x, tip.y, grad, FLIPPER_RADIUS * 2 - 4);
    ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.arc(flipper.pivot.x, flipper.pivot.y, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#12204d'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    ctx.restore();
  }
}

// Plunger: spring that compresses with charge, plus a power meter.
export function drawPlunger(ctx, state) {
  ctx.save();
  const charge = state.plungerCharge;
  const topY = 664 + charge * 16;
  ctx.strokeStyle = '#d9f6ff'; ctx.lineWidth = 3;
  ctx.beginPath();
  const coils = 6;
  for (let i = 0; i <= coils * 2; i++) {
    const y = topY + (i / (coils * 2)) * (694 - topY);
    const x = TABLE.plungerX + (i % 2 === 0 ? -9 : 9);
    if (i === 0) ctx.moveTo(TABLE.plungerX, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  roundRect(ctx, TABLE.plungerX - 13, topY - 8, 26, 9, 3);
  ctx.fillStyle = '#ff4757'; ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
  // Power meter beside the lane.
  const meterTop = 470, meterH = 180;
  ctx.save();
  ctx.translate(876, 448);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#ffffff'; ctx.font = '800 12px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('PLUNGER', 0, 4);
  ctx.restore();
  if (state.phase === 'ready') {
    const barH = meterH * Math.max(0.04, charge);
    const grad = ctx.createLinearGradient(0, meterTop + meterH, 0, meterTop);
    grad.addColorStop(0, FROST); grad.addColorStop(0.6, '#ffe45e'); grad.addColorStop(1, '#ff4757');
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(866, meterTop, 20, meterH);
    ctx.fillStyle = grad;
    ctx.fillRect(866, meterTop + meterH - barH, 20, barH);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.strokeRect(866, meterTop, 20, meterH);
  }
  ctx.restore();
}

export function drawDrainAndApron(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,6,20,0.9)';
  ctx.fillRect(560, 688, 142, 14);
  ctx.fillStyle = '#ff6b81';
  ctx.font = '900 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('▼ DRAIN ▼', 631, 668);
  ctx.restore();
}

export function drawBall(ctx, ball, elevated = false) {
  ctx.save();
  const r = elevated ? ball.r * 0.92 : ball.r + 1.5;
  ctx.beginPath(); ctx.arc(ball.x, ball.y, r + 5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.20)'; ctx.fill();
  ctx.beginPath(); ctx.arc(ball.x + 3, ball.y + 5, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fill();
  const steel = ctx.createRadialGradient(ball.x - 4, ball.y - 5, 1, ball.x, ball.y, r);
  steel.addColorStop(0, '#ffffff');
  steel.addColorStop(0.45, '#dfe9f5');
  steel.addColorStop(0.8, '#7d8ea8');
  steel.addColorStop(1, '#39465e');
  ctx.beginPath(); ctx.arc(ball.x, ball.y, r, 0, Math.PI * 2);
  ctx.fillStyle = steel;
  ctx.shadowColor = 'rgba(255,255,255,0.8)'; ctx.shadowBlur = 8;
  ctx.fill(); ctx.shadowBlur = 0;
  ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(10,16,36,0.7)'; ctx.stroke();
  ctx.beginPath(); ctx.arc(ball.x - 4, ball.y - 5, 3, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.restore();
}

export function drawParticlesAndPopups(ctx, state) {
  ctx.save();
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fillStyle = p.colour; ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = '900 21px system-ui, sans-serif'; ctx.textAlign = 'center';
  for (const p of state.popups) {
    ctx.globalAlpha = Math.min(1, p.life / p.maxLife + 0.25);
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(6,10,30,0.85)';
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = '#ffe45e';
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.restore();
}
