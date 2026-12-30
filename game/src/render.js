// All drawing: the sheet from above, house rings, granite stones, brush trail,
// aim line, weight meter and the scoreboard in the sport's own spirit.
import { VIEW, SHEET, STONE_R, TEAMS, MATCH, weightLabel, drawWeight } from './config.js';
import { predictPath, countStones, speedOf } from './physics.js';

let iceCanvas = null;
function makeIce() {
  const c = document.createElement('canvas'); c.width = VIEW.w; c.height = VIEW.h;
  const g = c.getContext('2d');
  // Arena: dark stands and boards around a bright sheet.
  g.fillStyle = '#0d1b2e'; g.fillRect(0, 0, VIEW.w, VIEW.h);
  const grad = g.createLinearGradient(0, SHEET.y0, 0, SHEET.y1);
  grad.addColorStop(0, '#eef6fc'); grad.addColorStop(0.5, '#dceef9'); grad.addColorStop(1, '#cfe6f4');
  g.fillStyle = grad;
  roundRect(g, SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0, 18); g.fill();
  // Pebble: the frozen droplets a stone rides on.
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) {
    const x = SHEET.x0 + rnd() * (SHEET.x1 - SHEET.x0);
    const y = SHEET.y0 + rnd() * (SHEET.y1 - SHEET.y0);
    g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(140,180,215,0.28)';
    g.beginPath(); g.arc(x, y, 1 + rnd() * 1.6, 0, 7); g.fill();
  }
  // Skate-polished lanes running the length of the sheet.
  for (let i = 0; i < 7; i++) {
    g.fillStyle = `rgba(255,255,255,${0.05 + (i % 2) * 0.04})`;
    g.fillRect(SHEET.x0 + 10, SHEET.y0 + 26 + i * 64, SHEET.x1 - SHEET.x0 - 20, 30);
  }
  // Lines: centre, hog, tee, back, sides.
  g.strokeStyle = 'rgba(30,90,150,0.55)'; g.lineWidth = 2;
  line(g, SHEET.x0 + 8, SHEET.centreY, SHEET.x1 - 8, SHEET.centreY);
  line(g, SHEET.x0 + 8, SHEET.sideTop, SHEET.x1 - 8, SHEET.sideTop);
  line(g, SHEET.x0 + 8, SHEET.sideBottom, SHEET.x1 - 8, SHEET.sideBottom);
  g.strokeStyle = '#c62828'; g.lineWidth = 7;
  line(g, SHEET.hogX, SHEET.sideTop, SHEET.hogX, SHEET.sideBottom);           // hog line
  g.strokeStyle = 'rgba(30,90,150,0.8)'; g.lineWidth = 3;
  line(g, SHEET.houseX, SHEET.sideTop, SHEET.houseX, SHEET.sideBottom);        // tee line
  line(g, SHEET.backX, SHEET.sideTop, SHEET.backX, SHEET.sideBottom);          // back line
  // The house: blue, white, red rings and the button.
  ring(g, SHEET.houseR, '#1565c0'); ring(g, SHEET.houseR * 0.66, '#f7fbff');
  ring(g, SHEET.houseR * 0.38, '#c62828'); ring(g, 15, '#f7fbff');
  g.strokeStyle = 'rgba(20,60,110,0.35)'; g.lineWidth = 1.5;
  for (const r of [SHEET.houseR, SHEET.houseR * 0.66, SHEET.houseR * 0.38]) {
    g.beginPath(); g.arc(SHEET.houseX, SHEET.centreY, r, 0, 7); g.stroke();
  }
  // Hack: the foothold the delivery starts from.
  g.fillStyle = '#37474f';
  roundRect(g, SHEET.hackX - 26, SHEET.centreY - 34, 14, 26, 4); g.fill();
  roundRect(g, SHEET.hackX - 26, SHEET.centreY + 8, 14, 26, 4); g.fill();
  label(g, 'HOG LINE', SHEET.hogX, SHEET.sideTop - 12, 13, '#7fb2dd', 'center');
  label(g, 'THE HOUSE', SHEET.houseX, SHEET.sideTop - 12, 13, '#7fb2dd', 'center');
  return c;
}
function ring(g, r, colour) {
  g.fillStyle = colour;
  g.beginPath(); g.arc(SHEET.houseX, SHEET.centreY, r, 0, 7); g.fill();
}
function line(g, x0, y0, x1, y1) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
export function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function label(g, text, x, y, size, colour, align = 'left', weight = 700) {
  g.fillStyle = colour; g.font = `${weight} ${size}px system-ui, sans-serif`;
  g.textAlign = align; g.textBaseline = 'middle'; g.fillText(text, x, y);
}

function drawStone(g, s, highlighted, time) {
  // Shadow, granite body with a polished running band, coloured handle.
  g.fillStyle = 'rgba(20,50,80,0.28)';
  g.beginPath(); g.ellipse(s.x + 3, s.y + 5, STONE_R, STONE_R * 0.92, 0, 0, 7); g.fill();
  const body = g.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R);
  body.addColorStop(0, '#fdfdfd'); body.addColorStop(0.55, '#c9d2d9'); body.addColorStop(1, '#7d8b96');
  g.fillStyle = body;
  g.beginPath(); g.arc(s.x, s.y, STONE_R, 0, 7); g.fill();
  g.strokeStyle = '#546e7a'; g.lineWidth = 1.6; g.stroke();
  g.strokeStyle = 'rgba(84,110,122,0.55)'; g.lineWidth = 3;
  g.beginPath(); g.arc(s.x, s.y, STONE_R - 4.5, 0, 7); g.stroke();
  const team = TEAMS[s.team];
  // Handle: a bar across the top, turning as the stone curls.
  g.save(); g.translate(s.x, s.y); g.rotate(s.angle);
  g.fillStyle = team.dark;
  roundRect(g, -11, -4.5, 22, 9, 4.5); g.fill();
  g.fillStyle = team.handle;
  roundRect(g, -11, -4.5, 22, 5.5, 3); g.fill();
  g.fillStyle = team.light;
  g.beginPath(); g.arc(7.5, 0, 2.6, 0, 7); g.fill();
  g.restore();
  if (highlighted) {
    g.strokeStyle = `rgba(255,193,7,${0.75 + Math.sin(time * 5) * 0.25})`;
    g.lineWidth = 3.5;
    g.beginPath(); g.arc(s.x, s.y, STONE_R + 5, 0, 7); g.stroke();
  }
}

// Two brush heads working the ice in front of the stone, with the swept trail
// left shining behind them — the visible sign that sweeping bends the line.
function drawBrushes(g, state, time) {
  const s = state.shotStone;
  for (const t of state.brushTrail) {
    g.fillStyle = `rgba(255,255,255,${t.a * 0.55})`;
    g.beginPath(); g.ellipse(t.x, t.y, 26, 13, t.rot, 0, 7); g.fill();
  }
  if (!s || speedOf(s) < 12) return;
  const sp = speedOf(s), ux = s.vx / sp, uy = s.vy / sp;
  const wiggle = state.sweeping ? Math.sin(time * 26) * 13 : 0;
  for (const side of [-1, 1]) {
    const bx = s.x + ux * 34 - uy * (side * 20 + wiggle);
    const by = s.y + uy * 34 + ux * (side * 20 + wiggle);
    g.save(); g.translate(bx, by); g.rotate(Math.atan2(uy, ux));
    g.strokeStyle = '#5d4037'; g.lineWidth = 4;
    line(g, 0, 0, 34, side * 16);
    g.fillStyle = state.sweeping ? '#ffb300' : '#90a4ae';
    roundRect(g, -16, -6, 32, 12, 5); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = -12; i <= 12; i += 6) g.fillRect(i, 3, 3, 5);
    g.restore();
  }
  if (state.sweeping) label(g, 'SWEEPING!', s.x, s.y - 44, 17, '#e65100', 'center', 900);
}

function drawAim(g, state) {
  const { angle, weight, spin } = state.aim;
  const p = predictPath(angle, weight, spin);
  g.fillStyle = 'rgba(13,71,161,0.85)';
  for (let i = 1; i < p.points.length; i++) {
    const pt = p.points[i];
    g.beginPath(); g.arc(pt.x, pt.y, 4.2 - Math.min(2, i * 0.06), 0, 7); g.fill();
  }
  // Predicted resting place, ringed in the throwing team's colour.
  g.strokeStyle = TEAMS[state.turnTeam].handle; g.lineWidth = 3;
  g.setLineDash([6, 5]);
  g.beginPath(); g.arc(p.stop.x, p.stop.y, STONE_R + 3, 0, 7); g.stroke();
  g.setLineDash([]);
  label(g, p.out ? 'THROUGH THE HOUSE' : weightLabel(weight),
    Math.min(p.stop.x, 1120), p.stop.y - 36, 15, '#0d47a1', 'center', 900);
  // Broom target: where the skip holds the brush.
  const tx = SHEET.hackX + Math.cos(angle) * 700, ty = SHEET.centreY + Math.sin(angle) * 700;
  g.strokeStyle = '#e65100'; g.lineWidth = 3;
  line(g, tx, ty - 16, tx, ty + 16); line(g, tx - 10, ty, tx + 10, ty);
}

function drawScoreboard(g, state) {
  // Top bar: title left, end + hammer centre, score table right.
  g.fillStyle = 'rgba(8,22,40,0.92)';
  g.fillRect(0, 0, VIEW.w, 146);
  g.fillStyle = '#ffb300'; g.fillRect(0, 146, VIEW.w, 4);
  label(g, 'CURLING HOUSE', 28, 38, 34, '#ffffff', 'left', 900);
  label(g, 'Draw · Guard · Takeout — beat the CPU skip', 30, 72, 16, '#9fc7ea', 'left', 600);
  label(g, state.message, 30, 108, 19, '#ffd54f', 'left', 800);
  label(g, state.subMessage, 30, 132, 14.5, '#cfe6f7', 'left', 600);

  // End and hammer, big enough to read across the rink.
  const cx = 640;
  label(g, `END ${Math.min(state.end, MATCH.ends)} / ${MATCH.ends}`, cx, 34, 22, '#ffffff', 'center', 900);
  const hammerTeam = TEAMS[state.hammer];
  g.fillStyle = hammerTeam.handle;
  roundRect(g, cx - 118, 52, 236, 34, 17); g.fill();
  label(g, `🔨 HAMMER: ${hammerTeam.name}`, cx, 70, 19, '#ffffff', 'center', 900);
  const count = countStones(state.stones);
  label(g, count.team ? `Counting: ${TEAMS[count.team].name} × ${count.count}` : 'House is open',
    cx, 108, 17, '#ffd54f', 'center', 800);
  label(g, state.phase === 'aim' && state.turnTeam === 'you'
    ? 'Your stone — aim, set weight, throw' : `To throw: ${TEAMS[state.turnTeam].name}`,
    cx, 132, 14.5, '#cfe6f7', 'center', 600);

  // Score table: one column per end, stones left as pips.
  const tx = 880, tw = 372;
  g.fillStyle = 'rgba(255,255,255,0.08)';
  roundRect(g, tx, 12, tw, 122, 12); g.fill();
  label(g, 'END', tx + 52, 32, 13, '#9fc7ea', 'center');
  for (let e = 0; e < MATCH.ends; e++) label(g, String(e + 1), tx + 96 + e * 44, 32, 15, '#ffffff', 'center', 900);
  label(g, 'TOTAL', tx + 96 + MATCH.ends * 44 + 8, 32, 13, '#ffd54f', 'center', 900);
  ['you', 'cpu'].forEach((id, row) => {
    const y = 64 + row * 40, team = TEAMS[id];
    g.fillStyle = team.handle;
    g.beginPath(); g.arc(tx + 24, y, 10, 0, 7); g.fill();
    label(g, team.name, tx + 52, y, 16, '#ffffff', 'center', 900);
    for (let e = 0; e < MATCH.ends; e++) {
      const v = state.endScores[e] ? state.endScores[e][id] : null;
      label(g, v === null ? '·' : String(v), tx + 96 + e * 44, y, 17,
        e + 1 === state.end ? '#ffd54f' : '#e3f2fd', 'center', 900);
    }
    label(g, String(state.scores[id]), tx + 96 + MATCH.ends * 44 + 8, y, 22, '#ffd54f', 'center', 900);
    // Stones still to throw this end.
    for (let i = 0; i < MATCH.stonesPerTeam; i++) {
      g.fillStyle = i < state.stonesLeft[id] ? team.handle : 'rgba(255,255,255,0.18)';
      g.beginPath(); g.arc(tx + 150 + i * 17, y + 15, 5.5, 0, 7); g.fill();
    }
  });
}

function drawWeightMeter(g, state) {
  if (state.phase !== 'aim' || state.turnTeam !== 'you') return;
  const x = 96, y = 682, w = 620, h = 16;
  const d = drawWeight();
  const frac = (v) => Math.max(0, Math.min(1, (v - 170) / (500 - 170)));
  g.fillStyle = 'rgba(8,22,40,0.88)';
  roundRect(g, x - 14, y - 30, w + 210, 62, 12); g.fill();
  label(g, 'WEIGHT', x, y - 16, 14, '#9fc7ea', 'left', 900);
  label(g, state.aim.spin > 0 ? '↻ IN-TURN (Q/E)' : '↺ OUT-TURN (Q/E)', x + 110, y - 16, 14, '#ffd54f', 'left', 800);
  // Zones: guard / draw / hit / takeout.
  const zones = [[170, d * 0.82, '#66bb6a'], [d * 0.82, d * 1.07, '#42a5f5'],
                 [d * 1.07, d * 1.22, '#ffa726'], [d * 1.22, 500, '#ef5350']];
  for (const [a, b, colour] of zones) {
    g.fillStyle = colour;
    g.fillRect(x + frac(a) * w, y, Math.max(2, (frac(b) - frac(a)) * w), h);
  }
  label(g, 'GUARD', x + frac(215) * w, y + h + 12, 11, '#a5d6a7', 'center');
  label(g, 'DRAW', x + frac(d) * w, y + h + 12, 11, '#90caf9', 'center');
  label(g, 'HIT', x + frac(d * 1.14) * w, y + h + 12, 11, '#ffcc80', 'center');
  label(g, 'TAKEOUT', x + frac(465) * w, y + h + 12, 11, '#ef9a9a', 'center');
  const mx = x + frac(state.aim.weight) * w;
  g.fillStyle = '#ffffff';
  g.beginPath(); g.moveTo(mx, y - 6); g.lineTo(mx - 8, y - 16); g.lineTo(mx + 8, y - 16); g.closePath(); g.fill();
  g.fillRect(mx - 2, y - 4, 4, h + 8);
  label(g, 'SPACE / release drag = THROW', x + w + 24, y + 2, 15, '#ffffff', 'left', 900);
  label(g, 'hold S = sweep · wheel = weight', x + w + 24, y + 22, 13, '#9fc7ea', 'left', 600);
}

function drawOverlay(g, state) {
  if (state.phase === 'endScore' || state.phase === 'gameOver') {
    g.fillStyle = 'rgba(8,22,40,0.72)';
    roundRect(g, 390, 238, 500, 210, 20); g.fill();
    g.strokeStyle = '#ffb300'; g.lineWidth = 3;
    roundRect(g, 390, 238, 500, 210, 20); g.stroke();
    label(g, state.overlayTitle, 640, 288, 34, '#ffffff', 'center', 900);
    state.overlayLines.forEach((t, i) =>
      label(g, t, 640, 336 + i * 34, 20, i === 0 ? '#ffd54f' : '#e3f2fd', 'center', 800));
    label(g, state.phase === 'gameOver' ? 'Press R for a new match' : 'Next end starting…',
      640, 420, 16, '#9fc7ea', 'center', 700);
  }
  if (state.help) {
    g.fillStyle = 'rgba(8,22,40,0.9)';
    roundRect(g, 300, 190, 680, 330, 18); g.fill();
    const lines = [
      'HOW TO PLAY', '',
      'Mouse aims the broom · wheel or ↑/↓ sets weight · ←/→ fine aim',
      'Q / E choose in-turn or out-turn — the stone curls that way',
      'Drag back from the stone and release, or press SPACE, to throw',
      'Hold S (or hold mouse) while it slides to SWEEP: farther + straighter',
      'Closest stone to the button scores; only one team scores per end',
      'The team that does not score keeps / gains the hammer (last stone)',
      'Stones short of the hog line or past the back line are removed',
      'R restart match · M mute · H close help',
    ];
    lines.forEach((t, i) => label(g, t, 640, 228 + i * 30, i === 0 ? 26 : 17,
      i === 0 ? '#ffd54f' : '#e3f2fd', 'center', i === 0 ? 900 : 600));
  }
}

export function drawScene(g, state, time) {
  if (!iceCanvas) iceCanvas = makeIce();
  g.drawImage(iceCanvas, 0, 0);
  // Ad boards under the sheet.
  g.fillStyle = '#10263f'; g.fillRect(0, 652, VIEW.w, 68);
  drawBrushes(g, state, time);
  if (state.phase === 'aim') drawAim(g, state);
  const counting = new Set(countStones(state.stones).counting);
  for (const s of state.stones) if (!s.out) drawStone(g, s, counting.has(s), time);
  // The stone about to be delivered waits on the hack.
  if (state.phase === 'aim' || state.phase === 'cpuAim') {
    drawStone(g, { x: SHEET.hackX, y: SHEET.centreY, team: state.turnTeam, angle: state.aim.spin * 0.5 }, false, time);
  }
  drawScoreboard(g, state);
  drawWeightMeter(g, state);
  if (state.phase !== 'aim') {
    label(g, 'Drag aim · wheel weight · Q/E turn · SPACE throw · hold S sweep · H help · R restart',
      640, 700, 14.5, '#9fc7ea', 'center', 600);
  }
  drawOverlay(g, state);
}
