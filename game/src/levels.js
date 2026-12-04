// levels.js — WORD TRAPDOOR level ladder: 15 handcrafted stages plus Daily and Endless.
// Goal types: score (reach points), chains (trigger N trapdoor chain clears),
// longword (drop one word of N+ letters), combo (reach a chain depth of N in one drop).

export const LEVELS = [
  { name: 'First Drop', cols: 5, rows: 7, moves: 8, goal: { type: 'score', target: 120 }, seed: 101 },
  { name: 'Warm Boards', cols: 5, rows: 7, moves: 8, goal: { type: 'score', target: 180 }, seed: 202 },
  { name: 'First Trapdoor', cols: 5, rows: 8, moves: 8, goal: { type: 'chains', target: 1 }, seed: 303 },
  { name: 'Longer Words', cols: 6, rows: 8, moves: 8, goal: { type: 'longword', target: 5 }, seed: 404 },
  { name: 'Chain Reaction', cols: 6, rows: 8, moves: 9, goal: { type: 'chains', target: 2 }, seed: 505 },
  { name: 'Point Hunter', cols: 6, rows: 8, moves: 8, goal: { type: 'score', target: 320 }, seed: 606 },
  { name: 'Deep Board', cols: 6, rows: 9, moves: 9, goal: { type: 'chains', target: 3 }, seed: 707 },
  { name: 'Six Letters', cols: 6, rows: 9, moves: 9, goal: { type: 'longword', target: 6 }, seed: 808 },
  { name: 'Double Trouble', cols: 6, rows: 9, moves: 9, goal: { type: 'combo', target: 2 }, seed: 909 },
  { name: 'Score Rush', cols: 7, rows: 9, moves: 9, goal: { type: 'score', target: 450 }, seed: 1111 },
  { name: 'Trapdoor Alley', cols: 7, rows: 9, moves: 10, goal: { type: 'chains', target: 4 }, seed: 1212 },
  { name: 'Seven Wide', cols: 7, rows: 9, moves: 10, goal: { type: 'longword', target: 7 }, seed: 1313 },
  { name: 'Triple Threat', cols: 7, rows: 10, moves: 10, goal: { type: 'combo', target: 3 }, seed: 1414 },
  { name: 'Grand Cascade', cols: 7, rows: 10, moves: 10, goal: { type: 'score', target: 650 }, seed: 1515 },
  { name: 'The Final Trapdoor', cols: 7, rows: 10, moves: 12, goal: { type: 'chains', target: 6 }, seed: 1616 },
];

export function dailyLevel(date = new Date()) {
  const key = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  return {
    name: 'Daily Trapdoor',
    cols: 6, rows: 9, moves: 12,
    goal: { type: 'score', target: 500 },
    seed: key,
    daily: true,
  };
}

export function endlessLevel() {
  return {
    name: 'Endless',
    cols: 6, rows: 9, moves: Infinity,
    goal: { type: 'score', target: Infinity },
    seed: Math.floor(Math.random() * 1e9),
    endless: true,
  };
}

export function goalText(level) {
  const g = level.goal;
  switch (g.type) {
    case 'score': return `Score ${g.target} points`;
    case 'chains': return `Trigger ${g.target} trapdoor chain${g.target > 1 ? 's' : ''}`;
    case 'longword': return `Drop a word of ${g.target}+ letters`;
    case 'combo': return `Reach a ×${g.target + 1} chain in one drop`;
    default: return '';
  }
}

export function goalProgress(level, state) {
  const g = level.goal;
  switch (g.type) {
    case 'score': return { value: state.score, target: g.target, done: state.score >= g.target };
    case 'chains': return { value: state.chains, target: g.target, done: state.chains >= g.target };
    case 'longword': return { value: state.longest, target: g.target, done: state.longest >= g.target };
    case 'combo': return { value: state.bestDepth, target: g.target, done: state.bestDepth >= g.target };
    default: return { value: 0, target: 1, done: false };
  }
}

export function starsFor(level, state) {
  if (!goalProgress(level, state).done) return 0;
  const movesLeft = level.moves === Infinity ? 0 : level.moves - state.movesUsed;
  if (movesLeft >= 4) return 3;
  if (movesLeft >= 2) return 2;
  return 1;
}
