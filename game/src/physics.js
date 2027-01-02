// Stone physics: ice friction, curl from the turn, sweeping, and collisions.
// A stone is { x, y, vx, vy, spin, team, moving, out, angle } in sheet pixels.
import { SHEET, STONE_R, PHYSICS, ICE } from './config.js';

export function makeStone(team, x, y) {
  return { x, y, vx: 0, vy: 0, spin: 0, team, moving: false, out: false, angle: 0, id: Math.random() };
}
export function speedOf(s) { return Math.hypot(s.vx, s.vy); }

// Curl: the turn bends the stone sideways, more as it slows — the late break
// that makes a draw swing around a guard. spin is +1 (in-turn) or -1 (out-turn).
function curlAccel(speed, spin, sweeping, ice) {
  const base = Math.min(9.5, 1350 / (speed + 90));
  return spin * base * ice.curl * (sweeping ? PHYSICS.sweptCurl : 1);
}

// Advance one stone by dt. `sweeping` only helps the stone being swept, and
// the ice condition scales both drag and curl for every stone on the sheet.
export function stepStone(s, dt, sweeping, ice = ICE[1]) {
  const speed = speedOf(s);
  if (speed <= 0) { s.moving = false; return; }
  const ux = s.vx / speed, uy = s.vy / speed;
  const drag = PHYSICS.friction * ice.friction * (sweeping ? PHYSICS.sweptFriction : 1);
  const lat = curlAccel(speed, s.spin, sweeping, ice);
  // Lateral direction is perpendicular to travel; spin picks the side.
  s.vx += (-uy * lat - ux * drag) * dt;
  s.vy += (ux * lat - uy * drag) * dt;
  const newSpeed = speedOf(s);
  if (newSpeed < PHYSICS.stopSpeed || (drag * dt >= speed && newSpeed < 14)) {
    s.vx = 0; s.vy = 0; s.moving = false;
  }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.angle += s.spin * dt * 1.6;
  // Out of play: past the back line, over a side line, or off the sheet.
  if (s.x - STONE_R > SHEET.backX || s.y - STONE_R < SHEET.sideTop - 26 ||
      s.y + STONE_R > SHEET.sideBottom + 26 || s.x > SHEET.x1 + 40) {
    s.out = true;
  }
}

// Equal-mass elastic collisions with a little energy loss: a takeout sends the
// struck stone away and the shooter rolls to the side, as on real ice.
// Returns the hardest impact speed this step (for sound and screen feel).
export function collideStones(stones) {
  let hardest = 0;
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.out || b.out) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const dist = Math.hypot(dx, dy), min = STONE_R * 2;
      if (dist === 0 || dist >= min) continue;
      const nx = dx / dist, ny = dy / dist;
      const overlap = (min - dist) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) continue;
      const impulse = rel * (1 + PHYSICS.restitution) / 2;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.moving = speedOf(a) > PHYSICS.stopSpeed;
      b.moving = speedOf(b) > PHYSICS.stopSpeed;
      hardest = Math.max(hardest, rel);
    }
  }
  return hardest;
}

export function anyMoving(stones) {
  return stones.some((s) => !s.out && speedOf(s) > PHYSICS.stopSpeed);
}

// Simulate a delivery with no other stones: the dotted aim line the player
// reads before throwing, and the AI's way of checking a shot.
export function predictPath(angle, weight, spin, ice = ICE[1]) {
  const s = makeStone('you', SHEET.hackX, SHEET.centreY);
  s.vx = Math.cos(angle) * weight;
  s.vy = Math.sin(angle) * weight;
  s.spin = spin; s.moving = true;
  const points = [];
  let t = 0;
  while (s.moving && !s.out && t < 14) {
    stepStone(s, 1 / 60, false, ice);
    t += 1 / 60;
    if (points.length === 0 || Math.hypot(s.x - points[points.length - 1].x, s.y - points[points.length - 1].y) > 26) {
      points.push({ x: s.x, y: s.y });
    }
  }
  return { points, stop: { x: s.x, y: s.y }, out: s.out };
}

// Which team is counting, and by how many: stones in the house closer to the
// button than the opponent's best. This is the score of the end so far.
export function countStones(stones) {
  const inHouse = stones
    .filter((s) => !s.out && Math.hypot(s.x - SHEET.houseX, s.y - SHEET.centreY) <= SHEET.houseR + STONE_R)
    .map((s) => ({ s, d: Math.hypot(s.x - SHEET.houseX, s.y - SHEET.centreY) }))
    .sort((a, b) => a.d - b.d);
  if (inHouse.length === 0) return { team: null, count: 0, counting: [] };
  const team = inHouse[0].s.team;
  const counting = [];
  for (const e of inHouse) {
    if (e.s.team !== team) break;
    counting.push(e.s);
  }
  return { team, count: counting.length, counting };
}
