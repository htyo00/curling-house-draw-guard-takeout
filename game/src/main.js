// Curling House Tournament — climb a ladder of three CPU skips, each match
// four ends on its own ice condition, with a replay ghost of your last stone.
// Six stones a team, hammer to the team that does not score. Draws curl
// around guards, takeouts clear the house, sweeping bends the line.
import { VIEW, SHEET, MATCH, TEAMS, OPPONENTS, ICE, drawWeight } from './config.js';
import { makeStone, stepStone, collideStones, anyMoving, countStones, speedOf } from './physics.js';
import { chooseCpuShot } from './ai.js';
import { drawScene } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';
import * as sound from './audio.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.w; canvas.height = VIEW.h;
const g = canvas.getContext('2d');
const status = document.getElementById('status');

const state = {
  stones: [], end: 1, hammer: 'you',
  scores: { you: 0, cpu: 0 }, endScores: [],
  stonesLeft: { you: MATCH.stonesPerTeam, cpu: MATCH.stonesPerTeam },
  turnTeam: 'cpu', phase: 'aim',           // aim | cpuAim | sliding | endScore | gameOver
  aim: { angle: 0, weight: drawWeight(ICE[0]), spin: 1 },
  message: '', subMessage: '', overlayTitle: '', overlayLines: [],
  shotStone: null, sweeping: false, sweepHeld: false,
  brushTrail: [], help: false, pointer: null, frozen: false,
  // Tournament ladder: which skip, which ice, and the replay ghost — the
  // recorded path of the last stone thrown, shown while you aim the next.
  matchIndex: 0, opponent: OPPONENTS[0], ice: ICE[0], ladderWins: [],
  ghostPath: [], ghostTeam: 'you', ghostOn: true, shotPath: [],
};
let phaseTimer = 0;
let cpuPlan = null;

function say(message, sub = '') {
  state.message = message; state.subMessage = sub;
  status.textContent = message + (sub ? '. ' + sub : '');
}

function startEnd() {
  state.stones = [];
  state.brushTrail = [];
  state.shotStone = null;
  state.stonesLeft = { you: MATCH.stonesPerTeam, cpu: MATCH.stonesPerTeam };
  // The hammer team throws last, so the other team leads off.
  state.turnTeam = state.hammer === 'you' ? 'cpu' : 'you';
  beginTurn();
  say(`End ${state.end} — ${state.hammer === 'you' ? 'you have' : 'CPU has'} the hammer`,
    state.turnTeam === 'you' ? 'You lead off: set a guard or draw to the button' : 'CPU leads off');
}

function beginTurn() {
  state.aim = { angle: 0, weight: drawWeight(state.ice), spin: 1 };
  state.sweeping = false;
  if (state.turnTeam === 'cpu') {
    cpuPlan = chooseCpuShot(state.stones, state.stonesLeft.cpu, state.opponent, state.ice);
    state.aim = { angle: cpuPlan.angle, weight: cpuPlan.weight, spin: cpuPlan.spin };
    state.phase = 'cpuAim';
    phaseTimer = 1.15;
    say(cpuPlan.call, 'Watch the line — then plan your reply');
  } else {
    state.phase = 'aim';
    const count = countStones(state.stones);
    say(count.team ? `${TEAMS[count.team].name} counting ${count.count} — your stone` : 'Your stone',
      'Aim with the mouse, wheel for weight, SPACE to throw');
  }
}

function throwStone() {
  if (state.phase !== 'aim' && state.phase !== 'cpuAim') return;
  const s = makeStone(state.turnTeam, SHEET.hackX, SHEET.centreY);
  s.vx = Math.cos(state.aim.angle) * state.aim.weight;
  s.vy = Math.sin(state.aim.angle) * state.aim.weight;
  s.spin = state.aim.spin;
  s.moving = true;
  state.stones.push(s);
  state.shotStone = s;
  state.shotPath = [{ x: s.x, y: s.y }]; // recorded for the replay ghost
  state.stonesLeft[state.turnTeam]--;
  state.phase = 'sliding';
  state.brushTrail = [];
  sound.releaseSound();
  say(state.turnTeam === 'you' ? 'Stone away — hold S to sweep!' : 'CPU stone away',
    'Sweeping makes it run farther and straighter');
}

function finishShot() {
  // The stone just thrown becomes the replay ghost for the next aim.
  if (state.shotPath.length > 4) {
    state.ghostPath = state.shotPath;
    state.ghostTeam = state.turnTeam;
  }
  // Hog-line rule: a delivered stone that never crossed the hog line is removed.
  const s = state.shotStone;
  if (s && !s.out && s.x < SHEET.hogX) {
    s.out = true;
    say('Short of the hog line — stone removed', '');
  }
  state.shotStone = null;
  state.sweeping = false;
  const thrown = MATCH.stonesPerTeam * 2 - state.stonesLeft.you - state.stonesLeft.cpu;
  if (thrown >= MATCH.stonesPerTeam * 2) return finishEnd();
  state.turnTeam = state.turnTeam === 'you' ? 'cpu' : 'you';
  beginTurn();
}

function finishEnd() {
  const count = countStones(state.stones);
  const scored = { you: 0, cpu: 0 };
  if (count.team) scored[count.team] = count.count;
  state.endScores[state.end - 1] = scored;
  state.scores.you += scored.you;
  state.scores.cpu += scored.cpu;
  // Hammer goes to the team that did not score; a blank end keeps it.
  const nextHammer = count.team === 'you' ? 'cpu' : count.team === 'cpu' ? 'you' : state.hammer;
  sound.scoreChime(count.team === 'you');
  if (state.end >= MATCH.ends) {
    state.phase = 'gameOver';
    const won = state.scores.you > state.scores.cpu;
    const tied = state.scores.you === state.scores.cpu;
    const champion = won && state.matchIndex >= OPPONENTS.length - 1;
    if (won) state.ladderWins[state.matchIndex] = true;
    state.overlayTitle = champion ? 'TOURNAMENT CHAMPION 🏆'
      : tied ? 'MATCH TIED'
      : won ? `YOU BEAT ${state.opponent.short}!` : `${state.opponent.short} WINS THE MATCH`;
    state.overlayLines = [
      `YOU ${state.scores.you} — ${state.scores.cpu} ${state.opponent.short}`,
      champion ? 'Three skips beaten — the house is yours'
        : won ? `Next: ${OPPONENTS[state.matchIndex + 1].name} on ${ICE[state.matchIndex + 1].name}`
        : tied ? 'A tie does not climb the ladder — play it again'
        : 'The ladder stops here until you win this match',
    ];
    say(state.overlayTitle, `Final score YOU ${state.scores.you} — ${state.scores.cpu} ${state.opponent.short}`);
    return;
  }
  state.phase = 'endScore';
  phaseTimer = 3.4;
  state.overlayTitle = count.team
    ? `END ${state.end} — ${TEAMS[count.team].name} SCORE${count.team === 'you' ? '' : 'S'} ${count.count}`
    : `END ${state.end} — BLANK`;
  state.overlayLines = [
    `YOU ${state.scores.you} — ${state.scores.cpu} CPU`,
    `Hammer ${nextHammer === state.hammer ? 'stays with' : 'passes to'} ${TEAMS[nextHammer].name} for end ${state.end + 1}`,
  ];
  say(state.overlayTitle, state.overlayLines[0]);
  state.hammer = nextHammer;
  state.end++;
}

// R is context-aware: after a win it climbs the ladder, after a loss or tie
// it retries the same skip, mid-match it restarts the match, and after the
// championship it starts a fresh tournament.
function restart() {
  if (state.phase === 'gameOver') {
    const won = state.scores.you > state.scores.cpu;
    if (won && state.matchIndex < OPPONENTS.length - 1) state.matchIndex++;
    else if (won) { state.matchIndex = 0; state.ladderWins = []; }
  }
  state.opponent = OPPONENTS[state.matchIndex];
  state.ice = ICE[state.matchIndex];
  state.end = 1; state.hammer = 'you';
  state.scores = { you: 0, cpu: 0 }; state.endScores = [];
  state.ghostPath = []; state.shotPath = [];
  state.frozen = false;
  startEnd();
  say(`Match ${state.matchIndex + 1} of ${OPPONENTS.length} — ${state.opponent.name}, ${state.opponent.style}`,
    `${state.ice.name}: ${state.ice.note}`);
}

attachInput(canvas, state, {
  throwStone,
  restart,
  unlock: sound.unlockAudio,
  mute: () => say(sound.toggleMute() ? 'Sound off' : 'Sound on', ''),
});

// Screenshot scenes freeze the action so the cover is a real, readable moment.
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  applyShot(state, shot);
  state.frozen = true;
} else {
  restart();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!state.frozen) update(dt);
  drawScene(g, state, now / 1000);
  requestAnimationFrame(frame);
}

function update(dt) {
  if (state.phase === 'cpuAim') {
    phaseTimer -= dt;
    if (phaseTimer <= 0) throwStone();
  } else if (state.phase === 'endScore') {
    phaseTimer -= dt;
    if (phaseTimer <= 0) startEnd();
  } else if (state.phase === 'sliding') {
    // Sweeping: the player sweeps their own stone; the CPU sweeps draws that
    // look light, which the player can watch bend the line.
    const s = state.shotStone;
    state.sweeping = !!s && speedOf(s) > 30 &&
      (state.turnTeam === 'you' ? state.sweepHeld
        : cpuPlan && cpuPlan.call.includes('DRAW') && s.x < SHEET.houseX - 160 && speedOf(s) < 190);
    const steps = 3;
    for (let i = 0; i < steps; i++) {
      for (const stone of state.stones) {
        if (!stone.out && speedOf(stone) > 0) {
          stepStone(stone, dt / steps, stone === s && state.sweeping, state.ice);
        }
      }
      const impact = collideStones(state.stones);
      if (impact > 45) sound.stoneClick(impact);
    }
    if (s && speedOf(s) > 20) {
      const lastPt = state.shotPath[state.shotPath.length - 1];
      if (!lastPt || Math.hypot(s.x - lastPt.x, s.y - lastPt.y) > 30) {
        state.shotPath.push({ x: s.x, y: s.y });
      }
      state.brushTrail.push({ x: s.x - 14, y: s.y, a: state.sweeping ? 0.95 : 0.4, rot: Math.atan2(s.vy, s.vx) });
      if (state.brushTrail.length > 90) state.brushTrail.shift();
    }
    for (const t of state.brushTrail) t.a *= 0.995;
    sound.setRumble(s ? speedOf(s) : 0, state.sweeping);
    if (!anyMoving(state.stones)) { sound.setRumble(0, false); finishShot(); }
  }
}
requestAnimationFrame(frame);
