// Sheet geometry, teams and match shape for Curling House.
// The sheet runs left (hack) to right (house) so the whole end reads at a glance.
export const VIEW = { w: 1280, h: 720 };
export const SHEET = {
  x0: 64, x1: 1216, y0: 158, y1: 646,      // ice surface
  centreY: 402,
  hackX: 158,                               // delivery point
  hogX: 356,                                // hog line: a stone must cross it
  houseX: 1006, houseR: 122,                // the house (target rings)
  backX: 1146,                              // back line: past it, a stone is out
  sideTop: 184, sideBottom: 620,            // side lines
};
export const STONE_R = 17;
export const PHYSICS = {
  friction: 52,          // px/s^2 of ice drag on a sliding stone
  sweptFriction: 0.52,   // sweeping multiplies drag by this (stone runs farther)
  sweptCurl: 0.42,       // sweeping straightens the line by this factor
  restitution: 0.92,     // stone-on-stone bounciness
  stopSpeed: 4,         // below this a stone is at rest
  minWeight: 170, maxWeight: 500, // delivery speed range, px/s
};
export const MATCH = { ends: 4, stonesPerTeam: 6 };
export const TEAMS = {
  you: { id: 'you', name: 'YOU', handle: '#d7263d', dark: '#8f1424', light: '#ff7a8a' },
  cpu: { id: 'cpu', name: 'CPU', handle: '#1565c0', dark: '#0b3d75', light: '#6db3f2' },
};
// Weight that stops a stone right on the button, from v^2 = 2 * a * d.
export function drawWeight() {
  return Math.sqrt(2 * PHYSICS.friction * (SHEET.houseX - SHEET.hackX));
}
export function weightLabel(weight) {
  const d = drawWeight();
  if (weight < d * 0.82) return 'GUARD weight';
  if (weight < d * 0.95) return 'DRAW weight — front house';
  if (weight < d * 1.07) return 'DRAW weight — button';
  if (weight < d * 1.22) return 'HIT weight — tap back';
  return 'TAKEOUT weight';
}
