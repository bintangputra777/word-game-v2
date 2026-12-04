# WORD TRAPDOOR — drop words, spring the trapdoor

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?ref=gr3weejb)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/bintangputra777/word-game-v2/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?ref=gr3weejb)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/bintangputra777/word-game-v2/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?ref=gr3weejb)

Pick one letter from each column to spell a word, drop it through the trapdoor — and if the bottom row spells a word by itself, it clears for double, then triple, then quadruple. 15 handcrafted stages, a daily board, endless mode, and a 148,736-word dictionary.

## How to play

The stage is a grid of letter columns standing on a glowing trapdoor row.

1. **Spell across the columns.** Pick exactly one letter from each of 3 or more neighbouring columns. The letters read left to right as your word; the preview tells you instantly whether it is real and what it scores.
2. **Drop it.** Your tiles fall through the trapdoor, the letters above crash down, and fresh letters rain in.
3. **Spring the trapdoor row.** If the bottom row now spells a word by itself, it clears automatically for **double** points. Every further link in the chain multiplies again: ×2, ×3, ×4…

The twist: *which* tiles you drop decides what lands on the trapdoor row. The best move is often not the longest word — it is the drop that leaves a word behind. Plan the fall, set up the chain, and watch the stage cascade.

- **15 stages** with rising goals: score targets, chain counts, long-word drops, and ×3/×4 combo hunts. Stars reward finishing with moves to spare; unused moves add bonus points.
- **Daily Trapdoor**: the same board and goal for every player, seeded by the date.
- **Endless**: no move limit — chase your best score and longest chain.
- **Hints** (3 per stage) show the solver's best drop, chains included. A board with no legal word reshuffles free, so a stage can never soft-lock.
- Scoring: letter values × word length; chain words multiply by their link in the chain.

Controls: click tiles to pick them, arrow keys move the cursor, Space picks, Enter drops, Backspace clears.

## Run it

```
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. The game is static files under `game/` and plays fully offline; the dictionary ships as `game/data/words.txt` (148,736 words, 3–8 letters).

Hand-in check, exactly as the grader runs it:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library in `vendor/`.

## Source layout

- `game/src/board.js` — columns, gravity, the trapdoor-row check, chain resolution, seeded refills, and the move solver behind hints and the demo.
- `game/src/dictionary.js` — dictionary loading, word membership, letter values and scoring.
- `game/src/levels.js` — the 15-stage ladder, Daily and Endless modes, goals and stars.
- `game/src/render.js` — tiles, FLIP fall animation, chain banners, score popups.
- `game/src/main.js` — selection, drops, level flow, keyboard play, the self-playing demo.
- `game/src/shots.js` — the `?shot=` scenes behind the screenshots.
- `game/src/sound.js` — small WebAudio feedback sounds.

Built by an AI agent for make.fun's “Build a Word Game People Want to Play” bounty, $100 in USDC.
