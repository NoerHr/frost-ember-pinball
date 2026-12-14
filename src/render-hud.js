// Frost Ember Pinball — HUD and side-panel art: the landscape frame around
// the portrait table carries the score, ball count, multiplier, mission
// lamps and controls, all in large type that survives being shrunk.

import { VIEW } from './table-geometry.js';
import { formatScore, BALLS_PER_GAME } from './rules-score.js';
import { FROST, EMBER } from './render-table.js';

function panel(ctx, x, y, w, h, accent) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, 'rgba(18,28,72,0.94)');
  grad.addColorStop(1, 'rgba(8,12,36,0.94)');
  ctx.fillStyle = grad; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = accent; ctx.stroke();
  ctx.restore();
}

function label(ctx, text, x, y, colour = '#9fc6ff', size = 16) {
  ctx.save();
  ctx.fillStyle = colour;
  ctx.font = `800 ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
  ctx.restore();
}

// Animated backdrop behind everything: split frost/ember aurora + stars.
export function drawBackdrop(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, VIEW.width, VIEW.height);
  grad.addColorStop(0, '#04122e');
  grad.addColorStop(0.5, '#0a1030');
  grad.addColorStop(1, '#2a0e04');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  for (let i = 0; i < 90; i++) {
    const x = (i * 167 + 53) % VIEW.width;
    const y = (i * 97 + 31) % VIEW.height;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(state.time * 1.6 + i));
    ctx.globalAlpha = 0.5 * twinkle;
    ctx.fillStyle = x < VIEW.width / 2 ? '#bdefff' : '#ffd9b0';
    ctx.beginPath(); ctx.arc(x, y, i % 5 === 0 ? 2.2 : 1.3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Aurora ribbons in the side gutters.
  for (const [baseX, colour] of [[120, FROST], [1160, EMBER]]) {
    ctx.save();
    ctx.strokeStyle = colour; ctx.globalAlpha = 0.22; ctx.lineWidth = 26; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let y = -20; y <= 740; y += 24) {
      const x = baseX + Math.sin(y * 0.012 + state.time * 0.7) * 46;
      if (y === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }
}

export function drawLeftHudPanel(ctx, state) {
  panel(ctx, 24, 24, 352, 672, FROST);
  ctx.save();
  ctx.textAlign = 'left';
  // Title block.
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillStyle = FROST; ctx.fillText('FROST', 48, 84);
  ctx.fillStyle = EMBER; ctx.fillText('EMBER', 48, 128);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText('PINBALL', 48, 164);
  ctx.fillStyle = 'rgba(200,228,255,0.85)'; ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('Two elements. One steel ball.', 48, 190);

  label(ctx, 'SCORE', 48, 244, '#9fc6ff', 18);
  ctx.fillStyle = '#ffe45e';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(255,228,94,0.55)'; ctx.shadowBlur = 16;
  ctx.fillText(formatScore(state.score), 46, 300);
  ctx.shadowBlur = 0;

  label(ctx, 'HIGH SCORE', 48, 348);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 32px system-ui, sans-serif';
  ctx.fillText(formatScore(state.highScore), 48, 386);

  label(ctx, 'BALL', 48, 438);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText(state.ballNumber + ' / ' + BALLS_PER_GAME, 48, 482);
  // Remaining-ball pips.
  for (let i = 0; i < BALLS_PER_GAME; i++) {
    ctx.beginPath(); ctx.arc(220 + i * 42, 466, 15, 0, Math.PI * 2);
    ctx.fillStyle = i < state.ballNumber ? '#ffe45e' : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke();
  }

  label(ctx, 'MULTIPLIER', 48, 532);
  ctx.fillStyle = state.multiplier > 1 ? '#7dff9a' : '#ffffff';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillText('x' + state.multiplier, 48, 580);
  label(ctx, 'BONUS POOL', 200, 532);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText(formatScore(state.bonusPool), 200, 572);

  // Status message strip.
  ctx.beginPath(); ctx.roundRect(44, 606, 312, 64, 12);
  ctx.fillStyle = 'rgba(255,228,94,0.14)'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,228,94,0.7)'; ctx.stroke();
  ctx.fillStyle = '#fff3b0';
  ctx.font = '800 17px system-ui, sans-serif';
  wrapText(ctx, state.message, 60, 634, 284, 21, 2);
  ctx.restore();
}

export function drawRightHudPanel(ctx, state) {
  panel(ctx, 920, 24, 336, 672, EMBER);
  ctx.save();
  ctx.textAlign = 'left';
  label(ctx, 'MISSIONS', 948, 72, '#ffc49a', 20);

  // I-C-E lamp row mirrors the rollover lanes.
  'ICE'.split('').forEach((letter, i) => {
    const lit = state.lanesLit[i];
    ctx.beginPath(); ctx.arc(982 + i * 62, 116, 24, 0, Math.PI * 2);
    ctx.fillStyle = lit ? '#ffe45e' : 'rgba(255,255,255,0.10)';
    ctx.shadowColor = lit ? '#ffe45e' : 'transparent'; ctx.shadowBlur = lit ? 18 : 0;
    ctx.fill(); ctx.shadowBlur = 0;
    ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    ctx.fillStyle = lit ? '#5a3d00' : '#cfe6ff';
    ctx.font = '900 24px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(letter, 982 + i * 62, 125);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = 'rgba(220,240,255,0.9)'; ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('Light I-C-E: multiplier up', 948, 166);

  label(ctx, 'DROP TARGETS', 948, 212, '#ffc49a', 17);
  state.targetsDown.forEach((down, i) => {
    ctx.beginPath(); ctx.roundRect(948 + i * 62, 228, 48, 36, 7);
    ctx.fillStyle = down ? 'rgba(255,255,255,0.14)' : '#ffb03d';
    ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    ctx.fillStyle = down ? '#8fa5c8' : '#4a2400';
    ctx.font = '900 20px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(down ? '—' : 'FEF'[i], 972 + i * 62, 254);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = 'rgba(220,240,255,0.9)'; ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('Clear the bank: 25,000 + x up', 948, 292);

  label(ctx, 'BIG SHOTS', 948, 340, '#ffc49a', 17);
  ctx.font = '700 17px system-ui, sans-serif'; ctx.fillStyle = '#ffffff';
  const shots = [
    'Frost / Ember ramp — 25,000',
    'Saucer scoop — 10,000',
    'Pop bumper — 1,000',
    'Spinner rip — 500 a tick',
  ];
  shots.forEach((line, i) => ctx.fillText('• ' + line, 948, 370 + i * 28));

  label(ctx, 'CONTROLS', 948, 512, '#ffc49a', 17);
  ctx.font = '700 17px system-ui, sans-serif'; ctx.fillStyle = '#ffffff';
  const controls = [
    'Z / ←  left flipper',
    '/ / →  right flipper',
    'Hold SPACE  plunger',
    'Click a side  flip that side',
    'P pause   M mute   Enter restart',
  ];
  controls.forEach((line, i) => ctx.fillText(line, 948, 542 + i * 27));
  if (state.muted) {
    ctx.fillStyle = '#ff8a9a'; ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText('SOUND MUTED (M)', 948, 688);
  }
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines += 1; line = word;
      if (lines >= maxLines) return;
    } else line = test;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}

export function drawPauseOverlay(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,8,26,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', VIEW.width / 2, 350);
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText('Press P to keep playing', VIEW.width / 2, 392);
  ctx.restore();
}

export function drawGameOverOverlay(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,8,26,0.55)';
  ctx.fillRect(392, 0, 516, VIEW.height);
  ctx.beginPath(); ctx.roundRect(448, 196, 404, 300, 22);
  const grad = ctx.createLinearGradient(448, 196, 852, 496);
  grad.addColorStop(0, 'rgba(14,60,92,0.96)');
  grad.addColorStop(1, 'rgba(92,34,8,0.96)');
  ctx.fillStyle = grad; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#ffe45e'; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillText('GAME OVER', 650, 268);
  ctx.fillStyle = '#9fc6ff'; ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', 650, 312);
  ctx.fillStyle = '#ffe45e'; ctx.font = '900 58px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(255,228,94,0.6)'; ctx.shadowBlur = 18;
  ctx.fillText(formatScore(state.score), 650, 374);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff'; ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText('HIGH SCORE  ' + formatScore(state.highScore), 650, 416);
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to play again', 650, 458);
  ctx.restore();
}
