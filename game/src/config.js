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
// Tournament ladder: three CPU skips of rising accuracy, each on its own ice.
// errorScale multiplies the CPU's execution error, so Vera is a real final.
export const OPPONENTS = [
  { name: 'PIPPA PEBBLE', short: 'PIPPA', style: 'draw artist', errorScale: 1.7 },
  { name: 'MARCO HAMMER', short: 'MARCO', style: 'takeout merchant', errorScale: 1.0 },
  { name: 'VERA BUTTON', short: 'VERA', style: 'champion skip', errorScale: 0.5 },
];
// Ice conditions change the physics, not just the paint: keen ice runs long,
// swingy ice breaks late, heavy ice dies early and begs for sweeping.
export const ICE = [
  { name: 'KEEN ICE', friction: 0.9, curl: 0.9, note: 'fast sheet — stones run long' },
  { name: 'SWINGY ICE', friction: 1.0, curl: 1.4, note: 'big late break around guards' },
  { name: 'HEAVY ICE', friction: 1.16, curl: 0.78, note: 'slow sheet — sweep early' },
];
export const TEAMS = {
  you: { id: 'you', name: 'YOU', handle: '#d7263d', dark: '#8f1424', light: '#ff7a8a' },
  cpu: { id: 'cpu', name: 'CPU', handle: '#1565c0', dark: '#0b3d75', light: '#6db3f2' },
};
// Weight that stops a stone right on the button, from v^2 = 2 * a * d,
// on the ice being played: heavy ice needs a heavier delivery.
export function drawWeight(ice = ICE[1]) {
  return Math.sqrt(2 * PHYSICS.friction * ice.friction * (SHEET.houseX - SHEET.hackX));
}
export function weightLabel(weight, ice = ICE[1]) {
  const d = drawWeight(ice);
  if (weight < d * 0.82) return 'GUARD weight';
  if (weight < d * 0.95) return 'DRAW weight — front house';
  if (weight < d * 1.07) return 'DRAW weight — button';
  if (weight < d * 1.22) return 'HIT weight — tap back';
  return 'TAKEOUT weight';
}
