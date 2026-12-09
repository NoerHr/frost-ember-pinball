// Frost Ember Pinball — input: Z / ArrowLeft and / / ArrowRight flip,
// hold-release Space works the plunger, mouse or touch on either half of
// the screen flips that side, P pauses, M mutes, Enter restarts.

import { ensureAudio } from './audio.js';

const LEFT_KEYS = new Set(['KeyZ', 'ArrowLeft', 'ShiftLeft']);
const RIGHT_KEYS = new Set(['Slash', 'ArrowRight', 'ShiftRight']);

export function bindInput(canvas, handlers) {
  const pressed = new Set();

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    ensureAudio();
    if (LEFT_KEYS.has(event.code)) { pressed.add('left'); handlers.setFlipper('left', true); event.preventDefault(); }
    else if (RIGHT_KEYS.has(event.code)) { pressed.add('right'); handlers.setFlipper('right', true); event.preventDefault(); }
    else if (event.code === 'Space') { handlers.plungerDown(); event.preventDefault(); }
    else if (event.code === 'KeyP') handlers.togglePause();
    else if (event.code === 'KeyM') handlers.toggleMute();
    else if (event.code === 'Enter') handlers.confirm();
  });

  window.addEventListener('keyup', (event) => {
    if (LEFT_KEYS.has(event.code)) { pressed.delete('left'); handlers.setFlipper('left', false); }
    else if (RIGHT_KEYS.has(event.code)) { pressed.delete('right'); handlers.setFlipper('right', false); }
    else if (event.code === 'Space') handlers.plungerUp();
  });

  function sideOf(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    return x < 0.5 ? 'left' : 'right';
  }

  canvas.addEventListener('pointerdown', (event) => {
    ensureAudio();
    handlers.pointerAction(sideOf(event), true);
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointerup', (event) => handlers.pointerAction(sideOf(event), false));
  canvas.addEventListener('pointercancel', (event) => handlers.pointerAction(sideOf(event), false));

  // Never leave a flipper stuck up when the window loses focus.
  window.addEventListener('blur', () => {
    pressed.clear();
    handlers.setFlipper('left', false);
    handlers.setFlipper('right', false);
    handlers.plungerUp();
  });
}
