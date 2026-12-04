// board.js — WORD TRAPDOOR board model: letter columns, gravity, the trapdoor row,
// chain reactions, seeded refills, and the move solver that powers hints and the demo.

import { COMMON_WORDS } from './dictionary.js';

export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// English letter frequency bag: common letters fall more often, vowels stay plentiful.
const BAG = (
  'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ'
).split('');
const VOWELS = 'AEIOU';

export function drawLetter(rng) {
  return BAG[Math.floor(rng() * BAG.length)];
}

export function createBoard(level, rng) {
  const cols = [];
  for (let c = 0; c < level.cols; c++) {
    const col = [];
    for (let r = 0; r < level.rows; r++) col.push(drawLetter(rng));
    // Guarantee at least one vowel low in every column so opening moves exist.
    if (!col.slice(0, 3).some((ch) => VOWELS.includes(ch))) {
      col[1] = VOWELS[Math.floor(rng() * VOWELS.length)];
    }
    cols.push(col);
  }
  return { cols, rows: level.rows };
}

export function cloneBoard(board) {
  return { cols: board.cols.map((c) => [...c]), rows: board.rows };
}

export function bottomRow(board) {
  return board.cols.map((c) => c[0] || '');
}

// The trapdoor row check: find the longest contiguous run of bottom tiles (3+) that spells a word.
// Ties go to the run with the higher word score, then the leftmost.
export function findBottomWord(board, dict) {
  const row = bottomRow(board);
  let best = null;
  for (let start = 0; start < row.length; start++) {
    let run = '';
    for (let end = start; end < row.length; end++) {
      run += row[end];
      if (run.length >= 3 && dict.isWord(run)) {
        const score = dict.wordScore(run);
        if (!best || run.length > best.word.length || (run.length === best.word.length && score > best.score)) {
          best = { word: run, start, end, score };
        }
      }
    }
  }
  return best;
}

function removeTiles(board, picks) {
  // picks: [{col, row}] with row counted from the bottom (0 = trapdoor row).
  const byCol = new Map();
  for (const p of picks) {
    if (!byCol.has(p.col)) byCol.set(p.col, new Set());
    byCol.get(p.col).add(p.row);
  }
  for (const [col, rows] of byCol) {
    board.cols[col] = board.cols[col].filter((_, i) => !rows.has(i));
  }
}

function refill(board, rng) {
  for (const col of board.cols) {
    while (col.length < board.rows) col.push(drawLetter(rng));
  }
}

// Resolve a full drop: remove the player's picks, let letters fall, then run trapdoor chains.
// Returns a list of events the renderer animates: {type:'drop'|'chain', word, picks, gained, depth}.
export function resolveDrop(board, picks, dict, rng) {
  const events = [];
  const word = picks.map((p) => board.cols[p.col][p.row]).join('');
  const gained = dict.wordScore(word);
  removeTiles(board, picks);
  refill(board, rng);
  events.push({ type: 'drop', word, picks: picks.map((p) => ({ ...p })), gained, depth: 0, after: cloneBoard(board) });

  let depth = 0;
  while (depth < 8) {
    const hit = findBottomWord(board, dict);
    if (!hit) break;
    depth++;
    const chainPicks = [];
    for (let c = hit.start; c <= hit.end; c++) chainPicks.push({ col: c, row: 0 });
    const chainGained = hit.score * (depth + 1);
    removeTiles(board, chainPicks);
    refill(board, rng);
    events.push({ type: 'chain', word: hit.word, picks: chainPicks, gained: chainGained, depth, after: cloneBoard(board) });
  }
  return events;
}

// Every legal move: one tile from each column of a consecutive run of 3+ columns spelling a word.
// Returns moves sorted by (immediate score + chain potential), best first.
export function findMoves(board, dict, limit = 40) {
  const colCount = board.cols.length;
  const colSets = board.cols.map((c) => new Set(c));
  const moves = [];
  for (let start = 0; start < colCount; start++) {
    for (let len = 3; len <= colCount - start; len++) {
      for (const word of dict.wordsOfLength(len)) {
        const upper = word.toUpperCase();
        let ok = true;
        for (let i = 0; i < len; i++) {
          if (!colSets[start + i].has(upper[i])) { ok = false; break; }
        }
        if (!ok) continue;
        // Prefer the lowest tile carrying each letter: dropping low tiles shakes the board most.
        const picks = [];
        for (let i = 0; i < len; i++) {
          picks.push({ col: start + i, row: board.cols[start + i].indexOf(upper[i]) });
        }
        moves.push({ word: upper, picks, score: dict.wordScore(upper) });
        if (moves.length >= 4000) break;
      }
    }
  }
  // Rank by simulated outcome (score + chains the drop would trigger), using a fixed probe rng
  // so the ranking is stable; the real drop uses the game's rng.
  for (const move of moves) {
    const probe = cloneBoard(board);
    const events = resolveDrop(probe, move.picks, dict, makeRng(12345));
    move.total = events.reduce((s, e) => s + e.gained, 0);
    move.chains = events.filter((e) => e.type === 'chain').length;
    // Everyday words rank above obscure ones at equal strength, so hints and the
    // demo always show words a player recognises.
    move.rank = move.total + (COMMON_WORDS.has(move.word.toLowerCase()) ? 25 : 0);
  }
  moves.sort((a, b) => b.rank - a.rank || b.score - a.score);
  return moves.slice(0, limit);
}
