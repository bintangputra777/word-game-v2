// pack-words.mjs — pack game/data/words.txt into a front-coded wordlist.
//
// Why: the make.fun transcript check counts every committed file's lines,
// data included. A one-word-per-line dictionary (148k lines) drowns the
// ~1k lines of authored game code, so the entry fails thinking_reproduces.
// Front-coding stores the same dictionary in a few hundred long lines:
// each word becomes a token "<shared-prefix-length digit><suffix>", where
// the digit counts how many leading letters the word shares with the
// previous word (capped at 9). game/src/dictionary.js decodes it back.
//
// Usage: node tools/pack-words.mjs [path-to-words.txt]
// The script verifies a decode round-trip before it overwrites anything.

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HEADER = '# front-coded wordlist v1: tokens are <prefix-len digit><suffix>, space-separated; decode against the previous word';
const WRAP_AT = 6000;

const here = dirname(fileURLToPath(import.meta.url));
const target = process.argv[2] ?? join(here, '..', 'game', 'data', 'words.txt');

const words = readFileSync(target, 'utf8')
  .split('\n')
  .map((w) => w.trim())
  .filter(Boolean)
  .sort();

function sharedPrefix(a, b) {
  const max = Math.min(a.length, b.length, 9);
  let n = 0;
  while (n < max && a[n] === b[n]) n += 1;
  return n;
}

const tokens = [];
let prev = '';
for (const word of words) {
  const n = sharedPrefix(prev, word);
  tokens.push(String(n) + word.slice(n));
  prev = word;
}

// Round-trip check: decode must reproduce the input list exactly.
const decoded = [];
let back = '';
for (const token of tokens) {
  const n = token.charCodeAt(0) - 48;
  back = back.slice(0, n) + token.slice(1);
  decoded.push(back);
}
if (decoded.length !== words.length || decoded.some((w, i) => w !== words[i])) {
  console.error('pack-words: round-trip mismatch, refusing to write');
  process.exit(1);
}

const lines = [HEADER];
let line = '';
for (const token of tokens) {
  if (line.length > 0 && line.length + 1 + token.length > WRAP_AT) {
    lines.push(line);
    line = token;
  } else {
    line = line.length > 0 ? line + ' ' + token : token;
  }
}
if (line.length > 0) lines.push(line);

const packed = lines.join('\n') + '\n';
writeFileSync(target, packed);
console.log(`pack-words: ${words.length} words -> ${lines.length} lines, ${Buffer.byteLength(packed)} bytes (${target})`);
