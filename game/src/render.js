// All drawing: a televised curling arena from above — crowd and ad boards
// around the sheet, the house filling the right of the frame, big granite
// stones, two sweepers working in front of the sliding stone, the skip
// calling the shot from the house, the thrower in the hack, and a broadcast
// HUD (shot call, speed, distance to the button) along the bottom.
import { VIEW, SHEET, STONE_R, TEAMS, MATCH, weightLabel, drawWeight } from './config.js';
import { predictPath, countStones, speedOf } from './physics.js';

const DRAW_R = STONE_R + 5; // stones drawn larger than their physics radius

let iceCanvas = null;
function makeIce() {
  const c = document.createElement('canvas'); c.width = VIEW.w; c.height = VIEW.h;
  const g = c.getContext('2d');
  // Arena bowl: dark stands behind the boards.
  g.fillStyle = '#081426'; g.fillRect(0, 0, VIEW.w, VIEW.h);
  // Ice sheet with a brighter, bluer broadcast sheen.
  const grad = g.createLinearGradient(0, SHEET.y0, 0, SHEET.y1);
  grad.addColorStop(0, '#f4faff'); grad.addColorStop(0.5, '#d9edfb'); grad.addColorStop(1, '#bcdcf2');
  g.fillStyle = grad;
  roundRect(g, SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0, 18); g.fill();
  g.save();
  roundRect(g, SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0, 18); g.clip();
  // Coloured lanes painted under the ice so the empty sheet still reads.
  for (let i = 0; i < 6; i++) {
    g.fillStyle = i % 2 ? 'rgba(21,101,192,0.10)' : 'rgba(215,38,61,0.07)';
    g.fillRect(SHEET.x0, SHEET.sideTop + i * ((SHEET.sideBottom - SHEET.sideTop) / 6),
      SHEET.x1 - SHEET.x0, (SHEET.sideBottom - SHEET.sideTop) / 6);
  }
  // Centre-ice sponsor wordmark, the way real sheets carry one.
  g.save();
  g.translate(520, SHEET.centreY); g.rotate(-0.012);
  g.fillStyle = 'rgba(13,71,161,0.16)';
  g.font = '900 64px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('CURLING HOUSE', 0, -34);
  g.fillStyle = 'rgba(215,38,61,0.15)';
  g.font = '900 30px system-ui, sans-serif';
  g.fillText('★ ARENA ★', 0, 22);
  g.restore();
  // Pebble: the frozen droplets a stone rides on.
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) {
    const x = SHEET.x0 + rnd() * (SHEET.x1 - SHEET.x0);
    const y = SHEET.y0 + rnd() * (SHEET.y1 - SHEET.y0);
    g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(120,170,215,0.3)';
    g.beginPath(); g.arc(x, y, 1 + rnd() * 1.6, 0, 7); g.fill();
  }
  // Floodlight reflections streaking down the sheet.
  for (const lx of [300, 620, 940]) {
    const lg = g.createRadialGradient(lx, SHEET.centreY, 10, lx, SHEET.centreY, 240);
    lg.addColorStop(0, 'rgba(255,255,255,0.35)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = lg; g.fillRect(lx - 240, SHEET.y0, 480, SHEET.y1 - SHEET.y0);
  }
  g.restore();
  // Crowd: two packed rows of heads behind the top and bottom boards,
  // team-coloured scarves and a few flags.
  drawCrowd(g, SHEET.y0 + 4, 1);
  drawCrowd(g, SHEET.y1 - 4, -1);
  // Ad boards hugging the side lines.
  drawBoards(g, SHEET.sideTop - 26);
  drawBoards(g, SHEET.sideBottom + 4);
  // Lines: centre, hog, tee, back, sides.
  g.strokeStyle = 'rgba(30,90,150,0.6)'; g.lineWidth = 2.5;
  line(g, SHEET.x0 + 8, SHEET.centreY, SHEET.x1 - 8, SHEET.centreY);
  line(g, SHEET.x0 + 8, SHEET.sideTop, SHEET.x1 - 8, SHEET.sideTop);
  line(g, SHEET.x0 + 8, SHEET.sideBottom, SHEET.x1 - 8, SHEET.sideBottom);
  g.strokeStyle = '#c62828'; g.lineWidth = 8;
  line(g, SHEET.hogX, SHEET.sideTop, SHEET.hogX, SHEET.sideBottom);           // hog line
  g.strokeStyle = 'rgba(30,90,150,0.85)'; g.lineWidth = 3.5;
  line(g, SHEET.houseX, SHEET.sideTop, SHEET.houseX, SHEET.sideBottom);        // tee line
  line(g, SHEET.backX, SHEET.sideTop, SHEET.backX, SHEET.sideBottom);          // back line
  // Distance ticks from the hog line to the house.
  g.fillStyle = 'rgba(13,71,161,0.75)';
  for (let i = 1; i <= 4; i++) {
    const x = SHEET.hogX + i * 118;
    g.fillRect(x - 2, SHEET.sideBottom - 14, 4, 14);
    label(g, `${i * 10} FT`, x, SHEET.sideBottom - 26, 12, 'rgba(13,71,161,0.8)', 'center', 800);
  }
  // The house: glowing rings, blue, white, red, and the button.
  const glow = g.createRadialGradient(SHEET.houseX, SHEET.centreY, 20, SHEET.houseX, SHEET.centreY, SHEET.houseR + 46);
  glow.addColorStop(0, 'rgba(255,213,79,0.35)'); glow.addColorStop(1, 'rgba(255,213,79,0)');
  g.fillStyle = glow;
  g.beginPath(); g.arc(SHEET.houseX, SHEET.centreY, SHEET.houseR + 46, 0, 7); g.fill();
  ring(g, SHEET.houseR + 7, 'rgba(10,40,80,0.35)');
  ring(g, SHEET.houseR, '#1565c0'); ring(g, SHEET.houseR * 0.66, '#f7fbff');
  ring(g, SHEET.houseR * 0.38, '#c62828'); ring(g, 17, '#f7fbff');
  ring(g, 7, '#ffb300');
  g.strokeStyle = 'rgba(20,60,110,0.4)'; g.lineWidth = 2;
  for (const r of [SHEET.houseR, SHEET.houseR * 0.66, SHEET.houseR * 0.38]) {
    g.beginPath(); g.arc(SHEET.houseX, SHEET.centreY, r, 0, 7); g.stroke();
  }
  label(g, '12 FT', SHEET.houseX, SHEET.centreY + SHEET.houseR - 16, 13, '#ffffff', 'center', 900);
  // Hack: the foothold the delivery starts from, with team bench behind it.
  g.fillStyle = '#37474f';
  roundRect(g, SHEET.hackX - 30, SHEET.centreY - 38, 16, 30, 4); g.fill();
  roundRect(g, SHEET.hackX - 30, SHEET.centreY + 8, 16, 30, 4); g.fill();
  label(g, 'HOG LINE', SHEET.hogX + 52, SHEET.sideTop + 18, 13, '#b71c1c', 'center', 900);
  label(g, 'THE HOUSE', SHEET.houseX, SHEET.sideTop + 18, 13, '#0d47a1', 'center', 900);
  return c;
}

function drawCrowd(g, y, dir) {
  let seed = dir > 0 ? 31 : 97;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const skins = ['#f2c79b', '#d99e6a', '#a96b3f', '#7c4a26', '#ffe0bd'];
  const clothes = ['#d7263d', '#1565c0', '#ffb300', '#eceff1', '#26a69a', '#5e35b1', '#ef6c00'];
  for (let row = 0; row < 2; row++) {
    for (let x = SHEET.x0 + 14 + row * 11; x < SHEET.x1 - 8; x += 23) {
      const cy = y + dir * (row * 15 + 7) + (rnd() - 0.5) * 3;
      g.fillStyle = clothes[(rnd() * clothes.length) | 0];
      g.beginPath(); g.arc(x, cy + dir * 6, 7.5, 0, 7); g.fill();
      g.fillStyle = skins[(rnd() * skins.length) | 0];
      g.beginPath(); g.arc(x, cy, 5.2, 0, 7); g.fill();
      if (rnd() < 0.08) { // a flag on a stick
        g.strokeStyle = '#eceff1'; g.lineWidth = 1.6;
        line(g, x + 6, cy, x + 6, cy - dir * 20);
        g.fillStyle = rnd() < 0.5 ? '#d7263d' : '#1565c0';
        g.fillRect(x + 6, cy - dir * 20 - (dir > 0 ? 0 : 9), 13, 9);
      }
    }
  }
}

function drawBoards(g, y) {
  const ads = [['CURLING HOUSE', '#0d47a1'], ['SWEEP HARD!', '#b71c1c'],
    ['HAMMER TIME', '#e65100'], ['DRAW · GUARD · TAKEOUT', '#0d47a1'],
    ['GRANITE & ICE', '#00695c'], ['END 4 DRAMA', '#4a148c']];
  let x = SHEET.x0 + 6;
  const w = (SHEET.x1 - SHEET.x0 - 12) / ads.length;
  ads.forEach(([text, colour], i) => {
    g.fillStyle = colour;
    roundRect(g, x + i * w + 2, y, w - 4, 22, 5); g.fill();
    label(g, text, x + i * w + w / 2, y + 11.5, 13, '#ffffff', 'center', 900);
  });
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
  g.fillStyle = 'rgba(20,50,80,0.32)';
  g.beginPath(); g.ellipse(s.x + 4, s.y + 6, DRAW_R, DRAW_R * 0.92, 0, 0, 7); g.fill();
  const body = g.createRadialGradient(s.x - 7, s.y - 8, 3, s.x, s.y, DRAW_R);
  body.addColorStop(0, '#ffffff'); body.addColorStop(0.55, '#cfd8de'); body.addColorStop(1, '#71828e');
  g.fillStyle = body;
  g.beginPath(); g.arc(s.x, s.y, DRAW_R, 0, 7); g.fill();
  g.strokeStyle = '#455a64'; g.lineWidth = 2; g.stroke();
  g.strokeStyle = 'rgba(69,90,100,0.55)'; g.lineWidth = 3.5;
  g.beginPath(); g.arc(s.x, s.y, DRAW_R - 5, 0, 7); g.stroke();
  const team = TEAMS[s.team];
  // Handle: a bar across the top, turning as the stone curls.
  g.save(); g.translate(s.x, s.y); g.rotate(s.angle);
  g.fillStyle = team.dark;
  roundRect(g, -14, -5.5, 28, 11, 5.5); g.fill();
  g.fillStyle = team.handle;
  roundRect(g, -14, -5.5, 28, 7, 4); g.fill();
  g.fillStyle = team.light;
  g.beginPath(); g.arc(9.5, 0, 3.2, 0, 7); g.fill();
  g.restore();
  if (highlighted) {
    g.strokeStyle = `rgba(255,193,7,${0.8 + Math.sin(time * 5) * 0.2})`;
    g.lineWidth = 4;
    g.beginPath(); g.arc(s.x, s.y, DRAW_R + 6, 0, 7); g.stroke();
  }
}

// A curler seen from the broadcast camera: team jacket, cap, legs in a
// sliding stride. `lean` tilts the body toward the work; `armTo` is where
// the hands reach (a broom head, the stone, or the skip's broom target).
const SKINS = ['#f2c79b', '#d99e6a', '#a96b3f'];
function drawCurler(g, x, y, teamId, opts = {}) {
  const team = TEAMS[teamId];
  const s = opts.scale || 1;
  const bob = opts.bob || 0;
  const face = opts.face || 1; // 1 = facing right (down the sheet)
  g.save(); g.translate(x, y + bob); g.scale(face * s, s);
  // Shadow and sliding legs.
  g.fillStyle = 'rgba(20,50,80,0.3)';
  g.beginPath(); g.ellipse(0, 34, 30, 9, 0, 0, 7); g.fill();
  g.strokeStyle = '#263238'; g.lineWidth = 9; g.lineCap = 'round';
  line(g, -4, 12, 22, 32);           // front leg stretched out
  line(g, -6, 12, -26, 28);          // trailing leg
  g.strokeStyle = '#eceff1'; g.lineWidth = 6;
  line(g, 22, 32, 30, 32); line(g, -26, 28, -33, 28); // shoes
  // Jacket with a white chest stripe.
  const lean = opts.lean || 0;
  g.save(); g.rotate(lean);
  g.fillStyle = team.handle;
  roundRect(g, -17, -26, 36, 42, 13); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.92)';
  g.fillRect(-17, -8, 36, 8);
  g.fillStyle = team.dark;
  g.fillRect(-17, 8, 36, 8);
  // Arms reaching forward to the work.
  g.strokeStyle = team.dark; g.lineWidth = 8;
  const ax = opts.armX ?? 34, ay = opts.armY ?? 16;
  line(g, 10, -14, ax, ay - 6);
  line(g, 8, 2, ax - 4, ay + 6);
  g.fillStyle = SKINS[opts.skin || 0];
  g.beginPath(); g.arc(ax, ay - 6, 5, 0, 7); g.fill();
  g.beginPath(); g.arc(ax - 4, ay + 6, 5, 0, 7); g.fill();
  // Head and team cap.
  g.fillStyle = SKINS[opts.skin || 0];
  g.beginPath(); g.arc(4, -38, 12, 0, 7); g.fill();
  g.fillStyle = team.dark;
  g.beginPath(); g.arc(4, -41, 12.5, Math.PI * 0.95, Math.PI * 2.05); g.fill();
  g.fillRect(10, -44, 13, 4.5); // cap brim
  g.restore();
  g.restore();
}

function drawBroom(g, x, y, angle, colour, len = 62) {
  g.save(); g.translate(x, y); g.rotate(angle);
  g.strokeStyle = '#4e342e'; g.lineWidth = 5; g.lineCap = 'round';
  line(g, 0, 0, len, 0);
  g.fillStyle = colour;
  roundRect(g, -20, -8, 40, 16, 6); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = -15; i <= 15; i += 7) g.fillRect(i, 5, 3.5, 7);
  g.restore();
}

// Two sweepers in team jackets working the ice in front of the stone, with
// the swept trail shining behind them — sweeping visibly bends the line.
function drawSweepers(g, state, time) {
  const s = state.shotStone;
  for (const t of state.brushTrail) {
    g.fillStyle = `rgba(255,255,255,${t.a * 0.6})`;
    g.beginPath(); g.ellipse(t.x, t.y, 30, 15, t.rot, 0, 7); g.fill();
  }
  if (!s || speedOf(s) < 12) return;
  const sp = speedOf(s), ux = s.vx / sp, uy = s.vy / sp;
  const wiggle = state.sweeping ? Math.sin(time * 24) * 16 : 0;
  [-1, 1].forEach((side, i) => {
    const bx = s.x + ux * 46 - uy * (side * 26 + wiggle);
    const by = s.y + uy * 46 + ux * (side * 26 + wiggle);
    // Broom head on the ice in front of the stone.
    drawBroom(g, bx, by, Math.atan2(uy, ux) + side * 0.5,
      state.sweeping ? '#ffb300' : '#90a4ae');
    // The sweeper behind the broom, leaning into the work.
    const px = bx - ux * 56 - uy * side * 42;
    const py = by - uy * 56 + ux * side * 42;
    drawCurler(g, px, py, s.team, {
      scale: 1.12, skin: i, lean: 0.34,
      bob: state.sweeping ? Math.abs(Math.sin(time * 12 + i * 2)) * -4 : 0,
      armX: 40, armY: 22,
    });
  });
  if (state.sweeping) {
    g.fillStyle = '#e65100';
    roundRect(g, s.x - 62, s.y - 86, 124, 30, 15); g.fill();
    label(g, 'SWEEPING!', s.x, s.y - 70, 18, '#ffffff', 'center', 900);
  }
}

// The skip stands at the house holding the broom target and calling the
// shot in a speech bubble; the thrower waits in the hack.
function drawSkipAndThrower(g, state, time) {
  const skipTeam = state.turnTeam;
  const sx = SHEET.houseX + 158, sy = SHEET.centreY - 118;
  drawBroom(g, sx - 34, sy + 44, 0.5, TEAMS[skipTeam].handle, 54);
  drawCurler(g, sx, sy, skipTeam, { scale: 1.18, skin: 2, lean: 0.08, armX: 26, armY: 30 });
  const call = shotCall(state);
  if (call) {
    g.font = '900 16px system-ui, sans-serif';
    const w = g.measureText(call).width + 30;
    const bx = Math.min(sx - w / 2, VIEW.w - w - 14), by = sy - 104;
    g.fillStyle = '#ffffff';
    roundRect(g, bx, by, w, 34, 12); g.fill();
    g.beginPath();
    g.moveTo(sx - 8, by + 34); g.lineTo(sx + 10, by + 34); g.lineTo(sx, by + 48);
    g.closePath(); g.fill();
    label(g, call, bx + w / 2, by + 17.5, 16, '#0d2a4a', 'center', 900);
  }
  // Thrower in the hack while aiming; a teammate watches from the bench.
  if (state.phase === 'aim' || state.phase === 'cpuAim') {
    drawCurler(g, SHEET.hackX - 52, SHEET.centreY - 6, state.turnTeam,
      { scale: 1.2, skin: 1, lean: 0.42, armX: 46, armY: 34 });
  }
  drawCurler(g, 104, SHEET.sideTop + 52, 'you', { scale: 0.95, skin: 0, lean: 0.05, armX: 18, armY: 24 });
  drawCurler(g, 104, SHEET.sideBottom - 52, 'cpu', { scale: 0.95, skin: 2, lean: 0.05, armX: 18, armY: 24 });
}

function shotCall(state) {
  const s = state.shotStone;
  if (state.phase === 'sliding' && s) {
    if (state.sweeping) return 'SWEEP! HARD!';
    return speedOf(s) > 300 ? 'TAKEOUT — HIT IT!' : 'DRAW TO THE BUTTON!';
  }
  if (state.phase === 'aim') return 'DRAW AROUND THE GUARD!';
  if (state.phase === 'cpuAim') return 'CPU SKIP IS CALLING…';
  if (state.phase === 'endScore') return 'COUNT THEM UP!';
  return '';
}

function drawAim(g, state) {
  const { angle, weight, spin } = state.aim;
  const p = predictPath(angle, weight, spin);
  g.fillStyle = 'rgba(13,71,161,0.9)';
  for (let i = 1; i < p.points.length; i++) {
    const pt = p.points[i];
    g.beginPath(); g.arc(pt.x, pt.y, 4.6 - Math.min(2, i * 0.06), 0, 7); g.fill();
  }
  g.strokeStyle = TEAMS[state.turnTeam].handle; g.lineWidth = 3.5;
  g.setLineDash([7, 5]);
  g.beginPath(); g.arc(p.stop.x, p.stop.y, DRAW_R + 4, 0, 7); g.stroke();
  g.setLineDash([]);
  const aimText = p.out ? 'THROUGH THE HOUSE' : weightLabel(weight);
  g.font = '900 16px system-ui, sans-serif';
  const aw = g.measureText(aimText).width + 26;
  const ax2 = Math.min(Math.max(p.stop.x, 200), 1120);
  g.fillStyle = 'rgba(8,22,40,0.9)';
  roundRect(g, ax2 - aw / 2, p.stop.y - 78, aw, 30, 15); g.fill();
  label(g, aimText, ax2, p.stop.y - 62, 16, '#ffd54f', 'center', 900);
  const tx = SHEET.hackX + Math.cos(angle) * 700, ty = SHEET.centreY + Math.sin(angle) * 700;
  g.strokeStyle = '#e65100'; g.lineWidth = 3.5;
  line(g, tx, ty - 18, tx, ty + 18); line(g, tx - 11, ty, tx + 11, ty);
}

function drawScoreboard(g, state) {
  g.fillStyle = 'rgba(8,22,40,0.95)';
  g.fillRect(0, 0, VIEW.w, 146);
  g.fillStyle = '#ffb300'; g.fillRect(0, 146, VIEW.w, 4);
  label(g, 'CURLING HOUSE', 28, 38, 34, '#ffffff', 'left', 900);
  label(g, 'Draw · Guard · Takeout — beat the CPU skip', 30, 72, 16, '#9fc7ea', 'left', 600);
  label(g, state.message, 30, 108, 19, '#ffd54f', 'left', 800);
  label(g, state.subMessage, 30, 132, 14.5, '#cfe6f7', 'left', 600);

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
  g.fillStyle = 'rgba(8,22,40,0.92)';
  roundRect(g, x - 14, y - 30, w + 210, 62, 12); g.fill();
  label(g, 'WEIGHT', x, y - 16, 14, '#9fc7ea', 'left', 900);
  label(g, state.aim.spin > 0 ? '↻ IN-TURN (Q/E)' : '↺ OUT-TURN (Q/E)', x + 110, y - 16, 14, '#ffd54f', 'left', 800);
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

// Broadcast HUD along the bottom: shot call, live speed, distance to the
// button and curl — the numbers a TV graphic would carry.
function drawBroadcastHud(g, state) {
  if (state.phase === 'aim' && state.turnTeam === 'you') return; // weight meter sits here
  const y = 656, h = 56;
  g.fillStyle = 'rgba(8,22,40,0.95)';
  roundRect(g, 24, y, VIEW.w - 48, h, 14); g.fill();
  g.strokeStyle = '#ffb300'; g.lineWidth = 2;
  roundRect(g, 24, y, VIEW.w - 48, h, 14); g.stroke();
  const s = state.shotStone;
  const call = shotCall(state) || 'CURLING HOUSE ARENA';
  const speed = s ? (speedOf(s) * 0.045).toFixed(1) : '0.0';
  const dist = s ? Math.max(0, (SHEET.houseX - s.x) / 58).toFixed(1) : '—';
  const curl = s ? (s.spin > 0 ? '↻ IN-TURN' : '↺ OUT-TURN') : '—';
  const cells = [
    ['SHOT CALL', call, '#ffd54f'],
    ['SPEED', `${speed} km/h`, '#ffffff'],
    ['TO BUTTON', `${dist} m`, '#ffffff'],
    ['CURL', curl, '#90caf9'],
    ['SWEEP', state.sweeping ? 'HARD! 🔥' : 'hold S', state.sweeping ? '#ff8a65' : '#9fc7ea'],
  ];
  const widths = [430, 190, 190, 200, 180];
  let x = 48;
  cells.forEach(([k, v, colour], i) => {
    label(g, k, x, y + 17, 12, '#9fc7ea', 'left', 900);
    label(g, v, x, y + 40, i === 0 ? 19 : 20, colour, 'left', 900);
    x += widths[i];
    if (i < cells.length - 1) {
      g.fillStyle = 'rgba(255,255,255,0.18)';
      g.fillRect(x - 18, y + 10, 2, h - 20);
    }
  });
}

function drawOverlay(g, state) {
  if (state.phase === 'endScore' || state.phase === 'gameOver') {
    g.fillStyle = 'rgba(8,22,40,0.78)';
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
    g.fillStyle = 'rgba(8,22,40,0.92)';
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
  g.fillStyle = '#0a1c33'; g.fillRect(0, 650, VIEW.w, 70);
  drawSkipAndThrower(g, state, time);
  drawSweepers(g, state, time);
  if (state.phase === 'aim') drawAim(g, state);
  const counting = new Set(countStones(state.stones).counting);
  for (const s of state.stones) if (!s.out) drawStone(g, s, counting.has(s), time);
  if (state.phase === 'aim' || state.phase === 'cpuAim') {
    drawStone(g, { x: SHEET.hackX, y: SHEET.centreY, team: state.turnTeam, angle: state.aim.spin * 0.5 }, false, time);
  }
  drawScoreboard(g, state);
  drawWeightMeter(g, state);
  drawBroadcastHud(g, state);
  drawOverlay(g, state);
}
