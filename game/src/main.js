// main.js — WORD TRAPDOOR game controller: selection, drops, chain animation,
// level flow, hints, keyboard play, the self-playing demo, and screenshot staging.

import { Dictionary } from './dictionary.js';
import { makeRng, createBoard, resolveDrop, findMoves } from './board.js';
import { LEVELS, dailyLevel, endlessLevel, goalText, goalProgress, starsFor } from './levels.js';
import { Renderer, wait } from './render.js';
import { pickSound, dropSound, chainSound, invalidSound, winSound, loseSound } from './sound.js';
import { stageShot } from './shots.js';

const $ = (id) => document.getElementById(id);
const dict = new Dictionary();
const renderer = new Renderer($('stage'), $('banner'), $('popups'));

const state = {
  level: null, levelIndex: 0, board: null, rng: null,
  score: 0, movesUsed: 0, chains: 0, longest: 0, bestDepth: 0,
  selection: new Map(), // col -> row
  cursor: { col: 0, row: 0 },
  busy: false, over: false, hintsLeft: 3,
};

const progress = JSON.parse(localStorage.getItem('trapdoor-progress') || '{}');

function saveProgress() {
  localStorage.setItem('trapdoor-progress', JSON.stringify(progress));
}

export function selectionPicks() {
  return [...state.selection.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([col, row]) => ({ col, row }));
}

export function selectionWord() {
  return selectionPicks().map((p) => state.board.cols[p.col][p.row]).join('');
}

function selectionStatus() {
  const picks = selectionPicks();
  if (picks.length === 0) return { kind: 'empty' };
  const cols = picks.map((p) => p.col);
  const consecutive = cols.every((c, i) => i === 0 || c === cols[i - 1] + 1);
  if (!consecutive || picks.length < 3) return { kind: 'short' };
  const word = selectionWord();
  if (dict.isWord(word)) return { kind: 'valid', word, score: dict.wordScore(word) };
  return { kind: 'invalid', word };
}

function refresh() {
  renderer.markSelection(selectionPicks());
  renderer.markCursor(state.cursor.col, state.cursor.row);
  const picks = selectionPicks();
  const preview = $('preview');
  preview.innerHTML = picks.map((p) => `<div class="pv-tile">${state.board.cols[p.col][p.row]}</div>`).join('');
  const st = selectionStatus();
  const note = $('preview-note');
  preview.className = st.kind === 'valid' ? 'valid' : st.kind === 'invalid' ? 'invalid' : '';
  if (st.kind === 'valid') {
    note.textContent = `${st.word} — valid! Drops for +${st.score}. Watch the trapdoor row…`;
    note.className = 'good';
  } else if (st.kind === 'invalid') {
    note.textContent = `${st.word} is not in the dictionary. Swap a tile or pick other columns.`;
    note.className = 'bad';
  } else if (st.kind === 'short') {
    note.textContent = 'Pick one letter from each of 3+ neighbouring columns.';
    note.className = '';
  } else {
    note.textContent = 'Pick one letter from each of 3+ neighbouring columns.';
    note.className = '';
  }
  $('drop-btn').disabled = st.kind !== 'valid' || state.busy || state.over;
  $('hud-score').textContent = state.score;
  $('hud-moves').textContent = state.level.moves === Infinity ? '∞' : state.level.moves - state.movesUsed;
  $('hud-chains').textContent = state.chains;
  const prog = goalProgress(state.level, state);
  $('goal-text').textContent = goalText(state.level);
  $('goal-fill').style.width = Math.min(100, (prog.value / prog.target) * 100) + '%';
  $('goal-count').textContent = state.level.goal.type === 'combo'
    ? `Best chain ×${state.bestDepth + 1} of ×${prog.target + 1}`
    : `${prog.value} / ${prog.target}`;
  $('hint-btn').textContent = `Hint (${state.hintsLeft})`;
  $('hint-btn').disabled = state.hintsLeft <= 0 || state.busy || state.over;
}

function pickTile(col, row) {
  if (state.busy || state.over) return;
  state.cursor = { col, row };
  if (state.selection.get(col) === row) {
    state.selection.delete(col);
  } else if (state.selection.has(col)) {
    state.selection.set(col, row);
    pickSound();
  } else {
    const cols = [...state.selection.keys()];
    const adjacent = cols.length === 0 || cols.some((c) => Math.abs(c - col) === 1);
    if (!adjacent) state.selection.clear();
    state.selection.set(col, row);
    pickSound();
  }
  refresh();
}

async function drop() {
  const st = selectionStatus();
  if (st.kind !== 'valid' || state.busy || state.over) return;
  state.busy = true;
  refresh();
  const picks = selectionPicks();
  state.selection.clear();
  const events = resolveDrop(state.board, picks, dict, state.rng);
  state.movesUsed++;
  state.longest = Math.max(state.longest, st.word.length);

  for (const ev of events) {
    if (ev.type === 'drop') {
      dropSound();
      await renderer.dropOut(ev.picks);
      state.score += ev.gained;
      const mid = ev.picks[Math.floor(ev.picks.length / 2)];
      renderer.popup(mid.col, mid.row, `+${ev.gained}`);
      renderer.sync(ev.after);
      refresh();
      await wait(420);
    } else {
      state.chains++;
      state.bestDepth = Math.max(state.bestDepth, ev.depth);
      chainSound(ev.depth);
      renderer.flashBottom(ev.picks);
      renderer.showBanner(`CHAIN ×${ev.depth + 1}`, `${ev.word} springs the trapdoor!`);
      await wait(520);
      await renderer.dropOut(ev.picks);
      state.score += ev.gained;
      const mid = ev.picks[Math.floor(ev.picks.length / 2)];
      renderer.popup(mid.col, 0, `+${ev.gained}`, 'chain');
      renderer.sync(ev.after);
      refresh();
      await wait(420);
    }
  }

  state.busy = false;
  refresh();
  await afterDrop();
}

async function afterDrop() {
  const prog = goalProgress(state.level, state);
  if (prog.done && !state.level.endless) return endLevel(true);
  if (state.level.moves !== Infinity && state.movesUsed >= state.level.moves) return endLevel(prog.done);
  // A board with no legal word gets a free reshuffle so a level can never soft-lock.
  if (findMoves(state.board, dict, 1).length === 0) {
    renderer.showBanner('NO WORDS!', 'Reshuffling the stage…');
    await wait(700);
    state.board = createBoard(state.level, state.rng);
    renderer.setup(state.board);
    refresh();
  }
  coach();
}

function endLevel(won) {
  state.over = true;
  const bonus = won && state.level.moves !== Infinity ? (state.level.moves - state.movesUsed) * 25 : 0;
  state.score += bonus;
  const stars = won ? starsFor(state.level, state) : 0;
  if (won) {
    winSound();
    renderer.showBanner('LEVEL COMPLETE!', bonus ? `Move bonus +${bonus}` : '');
    if (state.levelIndex >= 0 && state.levelIndex < LEVELS.length) {
      progress[state.levelIndex] = Math.max(progress[state.levelIndex] || 0, stars);
      saveProgress();
    }
  } else {
    loseSound();
    renderer.showBanner('OUT OF MOVES', 'The trapdoor stays shut… this time.');
  }
  $('end-title').textContent = won ? 'Level complete!' : 'Out of moves';
  $('end-stars').textContent = won ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '☆☆☆';
  $('end-stats').innerHTML =
    `Score <b>${state.score}</b> · Chains sprung <b>${state.chains}</b><br>` +
    `Best chain <b>×${state.bestDepth + 1}</b> · Longest word <b>${state.longest} letters</b>` +
    (bonus ? `<br>Unused-move bonus <b>+${bonus}</b>` : '');
  $('end-next').style.display = state.levelIndex >= 0 && state.levelIndex < LEVELS.length - 1 ? '' : 'none';
  setTimeout(() => $('end').classList.remove('hidden'), 900);
  refresh();
}

function coach() {
  const el = $('coach');
  if (state.levelIndex !== 0) { el.textContent = ''; return; }
  if (state.movesUsed === 0) el.textContent = 'Coach: click one tile in each of three neighbouring columns to spell a word — try the Hint button if stuck.';
  else if (state.chains === 0) el.textContent = 'Coach: after your drop, watch the glowing bottom row. If it spells a word, the trapdoor springs for double points!';
  else el.textContent = 'Coach: plan your drops so the fall leaves a word on the trapdoor row. Chains multiply: ×2, ×3, ×4…';
}

export function startLevel(level, index) {
  state.level = level;
  state.levelIndex = index;
  state.rng = makeRng(level.seed);
  state.board = createBoard(level, state.rng);
  state.score = 0; state.movesUsed = 0; state.chains = 0;
  state.longest = 0; state.bestDepth = 0;
  state.selection.clear();
  state.cursor = { col: 0, row: 0 };
  state.busy = false; state.over = false; state.hintsLeft = 3;
  $('level-name').textContent = index >= 0 ? `Level ${index + 1} · ${level.name}` : level.name;
  $('end').classList.add('hidden');
  $('menu').classList.add('hidden');
  renderer.setup(state.board);
  refresh();
  coach();
}

function showMenu() {
  const grid = $('level-grid');
  grid.innerHTML = LEVELS.map((lv, i) => `
    <div class="level-cell" data-level="${i}">
      <div class="num">${i + 1}</div>
      <div class="nm">${lv.name}</div>
      <div class="stars">${'★'.repeat(progress[i] || 0)}${'☆'.repeat(3 - (progress[i] || 0))}</div>
    </div>`).join('');
  grid.querySelectorAll('.level-cell').forEach((cell) => {
    cell.addEventListener('click', () => startLevel(LEVELS[Number(cell.dataset.level)], Number(cell.dataset.level)));
  });
  $('menu').classList.remove('hidden');
}

function useHint() {
  if (state.hintsLeft <= 0 || state.busy || state.over) return;
  const moves = findMoves(state.board, dict, 1);
  if (!moves.length) return;
  state.hintsLeft--;
  state.selection.clear();
  for (const p of moves[0].picks) state.selection.set(p.col, p.row);
  refresh();
  $('preview-note').textContent = `Hint: ${moves[0].word} drops for +${moves[0].score}${moves[0].chains ? ' and springs a chain!' : ''}`;
  $('preview-note').className = 'good';
}

async function demoLoop() {
  await wait(600);
  while (!state.over) {
    const moves = findMoves(state.board, dict, 1);
    if (!moves.length) break;
    state.selection.clear();
    for (const p of moves[0].picks) {
      state.selection.set(p.col, p.row);
      state.cursor = { ...p };
      refresh();
      await wait(160);
    }
    await wait(250);
    await drop();
    await wait(300);
  }
}

function bindInput() {
  $('stage').addEventListener('click', (e) => {
    const tile = e.target.closest('.tile');
    if (tile) pickTile(Number(tile.dataset.col), Number(tile.dataset.row));
  });
  $('drop-btn').addEventListener('click', drop);
  $('clear-btn').addEventListener('click', () => { state.selection.clear(); refresh(); });
  $('hint-btn').addEventListener('click', useHint);
  $('howto-btn').addEventListener('click', () => $('howto').classList.remove('hidden'));
  $('howto-close').addEventListener('click', () => $('howto').classList.add('hidden'));
  $('menu-btn').addEventListener('click', showMenu);
  $('menu-close').addEventListener('click', () => $('menu').classList.add('hidden'));
  $('daily-btn').addEventListener('click', () => startLevel(dailyLevel(), -1));
  $('endless-btn').addEventListener('click', () => startLevel(endlessLevel(), -2));
  $('end-retry').addEventListener('click', () => startLevel(state.level, state.levelIndex));
  $('end-next').addEventListener('click', () => startLevel(LEVELS[state.levelIndex + 1], state.levelIndex + 1));
  $('end-menu').addEventListener('click', () => { $('end').classList.add('hidden'); showMenu(); });

  document.addEventListener('keydown', (e) => {
    if (state.busy || state.over) return;
    const c = state.cursor;
    if (e.key === 'ArrowLeft') c.col = Math.max(0, c.col - 1);
    else if (e.key === 'ArrowRight') c.col = Math.min(state.board.cols.length - 1, c.col + 1);
    else if (e.key === 'ArrowUp') c.row = Math.min(state.board.rows - 1, c.row + 1);
    else if (e.key === 'ArrowDown') c.row = Math.max(0, c.row - 1);
    else if (e.key === ' ') { pickTile(c.col, c.row); e.preventDefault(); return; }
    else if (e.key === 'Enter') { drop(); return; }
    else if (e.key === 'Backspace') { state.selection.clear(); refresh(); return; }
    else return;
    e.preventDefault();
    refresh();
  });
}

export const api = { state, dict, renderer, startLevel, refresh, selectionStatus, $, findMoves, resolveDrop, makeRng, createBoard };

async function boot() {
  bindInput();
  await dict.load();
  $('dict-line').textContent = `Dictionary: ${dict.size.toLocaleString('en-US')} words ready.`;
  const params = new URLSearchParams(location.search);
  startLevel(LEVELS[0], 0);
  if (params.has('shot')) {
    stageShot(params.get('shot'), api);
  } else if (params.has('demo')) {
    demoLoop();
  } else if (!localStorage.getItem('trapdoor-seen-howto')) {
    $('howto').classList.remove('hidden');
    localStorage.setItem('trapdoor-seen-howto', '1');
  }
}

boot();
