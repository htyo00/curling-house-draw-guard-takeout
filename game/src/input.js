// Keyboard and mouse: aim with the mouse, weight with the wheel or arrows,
// turn with Q/E, throw with SPACE or a drag-back release, sweep by holding S.
import { SHEET } from './config.js';

export function attachInput(canvas, state, actions) {
  const toSheet = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  };
  let dragging = false;

  canvas.addEventListener('pointermove', (e) => {
    const p = toSheet(e);
    state.pointer = p;
    if (state.phase !== 'aim' || state.turnTeam !== 'you') return;
    if (dragging) {
      // Drag back from the hack: pull length is weight, pull line is aim.
      const dx = SHEET.hackX - p.x, dy = SHEET.centreY - p.y;
      const pull = Math.hypot(dx, dy);
      if (pull > 24) {
        // Throw direction is opposite the pull: pull down-left, stone goes up-right.
        state.aim.angle = clampAngle(Math.atan2(dy, dx));
        state.aim.weight = clampWeight(190 + pull * 1.55);
      }
    } else if (p.x > SHEET.hackX + 60) {
      state.aim.angle = clampAngle(Math.atan2(p.y - SHEET.centreY, p.x - SHEET.hackX));
    }
  });
  canvas.addEventListener('pointerdown', (e) => {
    actions.unlock();
    const p = toSheet(e);
    if (state.phase === 'sliding') { state.sweepHeld = true; return; }
    if (state.phase === 'aim' && state.turnTeam === 'you' &&
        Math.hypot(p.x - SHEET.hackX, p.y - SHEET.centreY) < 130) dragging = true;
  });
  window.addEventListener('pointerup', () => {
    state.sweepHeld = false;
    if (dragging) { dragging = false; actions.throwStone(); }
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (state.phase === 'aim' && state.turnTeam === 'you') {
      state.aim.weight = clampWeight(state.aim.weight - Math.sign(e.deltaY) * 7);
    }
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 's' || k === 'shift') state.sweepHeld = true;
    if (k === 'h') state.help = !state.help;
    if (k === 'g') state.ghostOn = !state.ghostOn; // replay ghost of the last stone
    if (k === 'm') actions.mute();
    if (k === 'r') actions.restart();
    if (state.phase !== 'aim' || state.turnTeam !== 'you') return;
    if (k === 'q') state.aim.spin = 1;
    if (k === 'e') state.aim.spin = -1;
    if (k === 'arrowleft') state.aim.angle = clampAngle(state.aim.angle - 0.004);
    if (k === 'arrowright') state.aim.angle = clampAngle(state.aim.angle + 0.004);
    if (k === 'arrowup') state.aim.weight = clampWeight(state.aim.weight + 6);
    if (k === 'arrowdown') state.aim.weight = clampWeight(state.aim.weight - 6);
    if (k === ' ' || k === 'enter') { e.preventDefault(); actions.unlock(); actions.throwStone(); }
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === 's' || k === 'shift') state.sweepHeld = false;
  });
}
export function clampAngle(a) { return Math.max(-0.30, Math.min(0.30, a)); }
export function clampWeight(w) { return Math.max(170, Math.min(500, w)); }
