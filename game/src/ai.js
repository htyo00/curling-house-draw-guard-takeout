// The CPU skip: reads the house, calls a draw, guard or takeout, then finds
// the line and weight for it by simulating deliveries against the real physics.
import { SHEET, STONE_R, drawWeight, OPPONENTS, ICE } from './config.js';
import { predictPath, countStones } from './physics.js';

// Search angle/weight/turn for a delivery that stops nearest (tx, ty).
function solveStop(tx, ty, ice) {
  let best = null;
  for (const spin of [1, -1]) {
    for (let ai = -14; ai <= 14; ai++) {
      const angle = ai * 0.011;
      for (let w = 200; w <= 420; w += 14) {
        const p = predictPath(angle, w, spin, ice);
        const err = Math.hypot(p.stop.x - tx, p.stop.y - ty) + (p.out ? 400 : 0);
        if (!best || err < best.err) best = { angle, weight: w, spin, err };
      }
    }
  }
  return best;
}
// Search for a delivery whose path runs through (tx, ty) with pace to spare:
// a takeout line, judged by closest approach while still moving fast.
function solveHit(tx, ty, ice) {
  let best = null;
  for (const spin of [1, -1]) {
    for (let ai = -16; ai <= 16; ai++) {
      const angle = ai * 0.010;
      for (const w of [400, 440, 480]) {
        const p = predictPath(angle, w, spin, ice);
        let closest = 1e9;
        for (const pt of p.points) closest = Math.min(closest, Math.hypot(pt.x - tx, pt.y - ty));
        if (!best || closest < best.err) best = { angle, weight: w, spin, err: closest };
      }
    }
  }
  return best;
}

const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

// Decide the CPU's shot. Returns { angle, weight, spin, call } with human error
// folded in, so the CPU is beatable but punishes a loose end.
export function chooseCpuShot(stones, stonesLeftForCpu, opponent = OPPONENTS[1], ice = ICE[1]) {
  const count = countStones(stones);
  const inHouse = stones.filter((s) => !s.out &&
    Math.hypot(s.x - SHEET.houseX, s.y - SHEET.centreY) <= SHEET.houseR + STONE_R);
  const yourBest = inHouse.filter((s) => s.team === 'you')
    .sort((a, b) => Math.hypot(a.x - SHEET.houseX, a.y - SHEET.centreY) -
                    Math.hypot(b.x - SHEET.houseX, b.y - SHEET.centreY))[0];
  const guards = stones.filter((s) => !s.out && s.x > SHEET.hogX && s.x < SHEET.houseX - SHEET.houseR);

  let shot, call;
  if (count.team === 'you' && yourBest && stonesLeftForCpu <= 3) {
    // You are counting late in the end: take your stone out.
    shot = solveHit(yourBest.x, yourBest.y, ice);
    call = 'CPU calls the TAKEOUT';
  } else if (count.team === 'cpu' && guards.length === 0 && stonesLeftForCpu > 1) {
    // CPU counting with no cover: put a guard in front of the house.
    shot = solveStop(SHEET.houseX - SHEET.houseR - 78, SHEET.centreY + (Math.random() < 0.5 ? -34 : 34), ice);
    call = 'CPU calls a GUARD';
  } else if (count.team === 'you' && yourBest &&
      Math.random() < (opponent.style.includes('takeout') ? 0.75 : 0.45)) {
    shot = solveHit(yourBest.x, yourBest.y, ice);
    call = 'CPU calls the TAKEOUT';
  } else {
    // Draw to the button, favouring the open side of the house.
    const side = inHouse.length && inHouse[0].y < SHEET.centreY ? 30 : -30;
    shot = solveStop(SHEET.houseX - 6, SHEET.centreY + side * Math.random(), ice);
    call = 'CPU calls a DRAW';
  }
  // Execution error: line a little, weight a little more — scaled by the
  // skip's skill, so Pippa sprays and Vera barely misses.
  shot.angle += gauss() * 0.009 * opponent.errorScale;
  shot.weight = Math.max(180, Math.min(500,
    shot.weight * (1 + gauss() * 0.05 * opponent.errorScale)));
  return { ...shot, call };
}

export { drawWeight };
