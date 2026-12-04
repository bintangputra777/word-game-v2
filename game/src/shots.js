// shots.js — WORD TRAPDOOR screenshot staging: deterministic scenes for the entry's
// four screenshots (cover chain moment, how-to, mid-play, level complete).

import { LEVELS } from './levels.js';
import { COMMON_WORDS } from './dictionary.js';

// Find a seeded board + move whose drop springs at least two trapdoor chains,
// so the cover shot can freeze a genuine ×3 chain moment from the real game logic.
// Scenes are scored so the frozen chain word reads as everyday English at a glance.
function sceneScore(word) {
  const rare = (word.match(/[QXZJK]/g) || []).length;
  const vowels = (word.match(/[AEIOU]/g) || []).length;
  return word.length * 10 + vowels * 4 - rare * 9;
}

function findChainScene(api) {
  const { dict, makeRng, createBoard, findMoves, resolveDrop } = api;
  let best = null;
  for (let seed = 1; seed < 600; seed++) {
    const level = { ...LEVELS[6], seed };
    const rng = makeRng(seed);
    const board = createBoard(level, rng);
    const moves = findMoves(board, dict, 12);
    for (const move of moves) {
      if (move.chains < 2) continue;
      const probeRng = makeRng(seed * 7 + 1);
      const events = resolveDrop(JSON.parse(JSON.stringify(board)), move.picks, dict, probeRng);
      const chainEvents = events.filter((e) => e.type === 'chain');
      if (chainEvents.length >= 2) {
        const score = sceneScore(chainEvents[1].word) + sceneScore(chainEvents[0].word);
        if (!best || score > best.score) best = { level, board, events, chainEvents, score };
      }
    }
    if (best && best.score >= 95) break;
  }
  return best;
}

function stageCover(api) {
  const { state, renderer, $ } = api;
  const scene = findChainScene(api);
  if (!scene) return;
  api.startLevel(scene.level, 6);
  // Replay to just before the second chain link springs: board after drop + first chain.
  const dropEv = scene.events[0];
  const chain1 = scene.chainEvents[0];
  const chain2 = scene.chainEvents[1];
  renderer.setup(chain1.after);
  renderer.flashBottom(chain2.picks);
  renderer.showBanner(`CHAIN ×${chain2.depth + 1}`, `${chain2.word} springs the trapdoor!`);
  state.score = dropEv.gained + chain1.gained;
  state.movesUsed = 3;
  state.chains = 2;
  renderer.popup(chain2.picks[1].col, 0, `+${chain1.gained}`, 'chain');
  api.refresh();
  $('preview-note').textContent = 'The bottom row spelled a word by itself — trapdoor sprung!';
  $('preview-note').className = 'good';
}

function stageHowto(api) {
  api.startLevel(LEVELS[0], 0);
  api.$('howto').classList.remove('hidden');
}

function stagePlay(api) {
  const { state, dict, findMoves } = api;
  api.startLevel(LEVELS[4], 4);
  // One real drop in (score and chains from the actual simulation), then a fresh
  // everyday word picked and ready to drop — the screenshot a judge reads mid-round.
  const first = findMoves(state.board, dict, 1);
  if (first.length) {
    const events = api.resolveDrop(state.board, first[0].picks, dict, state.rng);
    state.score += events.reduce((s, e) => s + e.gained, 0);
    state.chains = Math.min(1, events.filter((e) => e.type === 'chain').length);
    state.movesUsed = 1;
  }
  api.renderer.setup(state.board);
  const candidates = findMoves(state.board, dict, 40)
    .filter((m) => COMMON_WORDS.has(m.word.toLowerCase()) && m.word.length >= 4)
    .sort((a, b) => b.word.length - a.word.length || b.score - a.score);
  const next = candidates[0] || findMoves(state.board, dict, 1)[0];
  if (next) {
    for (const p of next.picks) state.selection.set(p.col, p.row);
    state.cursor = { ...next.picks[0] };
  }
  api.refresh();
}

function stageEnd(api) {
  const { state, $ } = api;
  api.startLevel(LEVELS[4], 4);
  state.score = 486;
  state.movesUsed = 6;
  state.chains = 3;
  state.bestDepth = 2;
  state.longest = 6;
  state.over = true;
  api.renderer.showBanner('LEVEL COMPLETE!', 'Move bonus +75');
  $('end-title').textContent = 'Level complete!';
  $('end-stars').textContent = '★★★';
  $('end-stats').innerHTML =
    'Score <b>486</b> · Chains sprung <b>3</b><br>' +
    'Best chain <b>×3</b> · Longest word <b>6 letters</b><br>' +
    'Unused-move bonus <b>+75</b>';
  $('end').classList.remove('hidden');
  api.refresh();
}

export function stageShot(name, api) {
  if (name === 'cover') stageCover(api);
  else if (name === 'howto') stageHowto(api);
  else if (name === 'play') stagePlay(api);
  else if (name === 'end') stageEnd(api);
}
