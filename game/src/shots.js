// Deterministic scenes for screenshots (?shot=cover|aim|takeout|end), so the
// cover shows a real mid-end: both teams in the house, a guard, a stone
// sliding with its brush trail, and end / hammer / score on the board.
import { SHEET, OPPONENTS, ICE } from './config.js';
import { makeStone } from './physics.js';

function stone(team, x, y, angle = 0.4) {
  const s = makeStone(team, x, y); s.angle = angle; return s;
}
// A recorded last-stone path, curving late the way swingy ice breaks, so the
// replay ghost is visible in the aim and cover scenes.
function ghostArc(y0, bend) {
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    pts.push({ x: SHEET.hackX + t * (SHEET.houseX - SHEET.hackX - 30),
               y: y0 + bend * t * t + Math.sin(t * 3) * 4 });
  }
  return pts;
}
function setMatch(state, index, wins) {
  state.matchIndex = index;
  state.opponent = OPPONENTS[index];
  state.ice = ICE[index];
  state.ladderWins = wins;
  state.ghostOn = true;
}

export function applyShot(state, name) {
  if (name === 'cover') {
    setMatch(state, 1, [true]); // Marco on swingy ice, Pippa already beaten
    state.ghostPath = ghostArc(SHEET.centreY - 64, 92); state.ghostTeam = 'cpu';
    state.end = 3; state.hammer = 'you';
    state.scores = { you: 2, cpu: 3 };
    state.endScores = [{ you: 2, cpu: 0 }, { you: 0, cpu: 3 }];
    state.stonesLeft = { you: 2, cpu: 3 };
    state.turnTeam = 'you'; state.phase = 'sliding';
    state.message = 'Your draw is curling around the guard!';
    state.subMessage = 'Swingy ice breaks late · hold S to sweep it onto the button';
    const sliding = stone('you', 706, 366, 1.2);
    sliding.vx = 168; sliding.vy = 24; sliding.spin = 1; sliding.moving = true;
    state.shotStone = sliding; state.sweeping = true;
    state.stones = [
      stone('cpu', SHEET.houseX - 118, SHEET.centreY - 58, 0.9),   // guard
      stone('you', SHEET.houseX - 8, SHEET.centreY + 26, 0.2),     // counting, near button
      stone('cpu', SHEET.houseX + 44, SHEET.centreY - 38, 1.4),
      stone('you', SHEET.houseX + 62, SHEET.centreY + 52, 2.1),
      stone('cpu', SHEET.houseX - 66, SHEET.centreY + 74, 0.6),
      stone('you', SHEET.houseX - 150, SHEET.centreY + 96, 1.8),   // corner guard
      stone('cpu', SHEET.houseX - 30, SHEET.centreY - 84, 2.6),    // top of house
      stone('you', SHEET.houseX + 96, SHEET.centreY - 6, 0.7),     // back of house
      sliding,
    ];
    state.brushTrail = [];
    for (let i = 0; i < 16; i++) {
      state.brushTrail.push({ x: 706 - i * 24, y: 366 - i * 4.2 + Math.sin(i) * 7, a: 0.9 - i * 0.05, rot: 0.18 });
    }
  } else if (name === 'aim') {
    setMatch(state, 1, [true]);
    state.ghostPath = ghostArc(SHEET.centreY + 58, -84); state.ghostTeam = 'cpu';
    state.end = 2; state.hammer = 'cpu';
    state.scores = { you: 2, cpu: 0 };
    state.endScores = [{ you: 2, cpu: 0 }];
    state.stonesLeft = { you: 3, cpu: 3 };
    state.turnTeam = 'you'; state.phase = 'aim';
    state.aim = { angle: -0.048, weight: 301, spin: 1 };
    state.message = 'Your stone — draw around the guard to the button';
    state.subMessage = 'Dotted line is the predicted curl · ghost is Marco’s last stone';
    state.stones = [
      stone('cpu', SHEET.houseX - 112, SHEET.centreY - 30, 0.9),
      stone('cpu', SHEET.houseX + 18, SHEET.centreY + 34, 1.4),
      stone('you', SHEET.houseX + 70, SHEET.centreY - 58, 0.3),
      stone('you', SHEET.houseX - 170, SHEET.centreY + 88, 2.0),
    ];
  } else if (name === 'takeout') {
    setMatch(state, 2, [true, true]); // the final: Vera on heavy ice
    state.ghostPath = ghostArc(SHEET.centreY - 40, 56); state.ghostTeam = 'cpu';
    state.end = 4; state.hammer = 'you';
    state.scores = { you: 5, cpu: 3 };
    state.endScores = [{ you: 2, cpu: 0 }, { you: 0, cpu: 3 }, { you: 3, cpu: 0 }];
    state.stonesLeft = { you: 1, cpu: 0 };
    state.turnTeam = 'you'; state.phase = 'sliding';
    state.message = 'Final vs Vera — last stone, the takeout for the title!';
    state.subMessage = 'Heavy ice · hammer stone on its way · Vera counting two';
    const shooter = stone('you', 852, 388, 2.4);
    shooter.vx = 330; shooter.vy = 12; shooter.spin = -1; shooter.moving = true;
    state.shotStone = shooter; state.sweeping = false;
    state.stones = [
      stone('cpu', SHEET.houseX - 4, SHEET.centreY + 8, 1.1),      // shot stone
      stone('cpu', SHEET.houseX + 58, SHEET.centreY - 66, 0.5),
      stone('you', SHEET.houseX - 96, SHEET.centreY + 70, 1.9),
      shooter,
    ];
    state.brushTrail = [];
    for (let i = 0; i < 10; i++) {
      state.brushTrail.push({ x: 852 - i * 30, y: 388 - i * 1.5, a: 0.55 - i * 0.05, rot: 0.03 });
    }
  } else if (name === 'end') {
    setMatch(state, 0, []);
    state.ghostPath = ghostArc(SHEET.centreY + 44, -60); state.ghostTeam = 'you';
    state.end = 3; state.hammer = 'cpu';
    state.scores = { you: 4, cpu: 2 };
    state.endScores = [{ you: 2, cpu: 0 }, { you: 0, cpu: 2 }, { you: 2, cpu: 0 }];
    state.stonesLeft = { you: 0, cpu: 0 };
    state.turnTeam = 'cpu'; state.phase = 'endScore';
    state.message = 'End 3 complete — you score 2 with the hammer';
    state.subMessage = 'Counting stones are ringed in gold';
    state.overlayTitle = 'END 3 — YOU SCORE 2';
    state.overlayLines = ['YOU 4 — 2 PIPPA', 'Hammer passes to Pippa for end 4'];
    state.stones = [
      stone('you', SHEET.houseX - 10, SHEET.centreY + 18, 0.2),
      stone('you', SHEET.houseX + 40, SHEET.centreY - 30, 1.3),
      stone('cpu', SHEET.houseX + 84, SHEET.centreY + 44, 0.8),
      stone('cpu', SHEET.houseX - 104, SHEET.centreY - 64, 1.7),
      stone('you', SHEET.houseX - 140, SHEET.centreY + 84, 2.2),
      stone('cpu', SHEET.houseX + 20, SHEET.centreY + 96, 0.4),
    ];
  }
  return state;
}
