// render.js — WORD TRAPDOOR stage: letter tiles on a trapdoor floor, FLIP fall animation,
// chain banners and floating score popups. Pure DOM + CSS transitions, no canvas.

const GAP = 6;

export class Renderer {
  constructor(stageEl, bannerEl, popupEl) {
    this.stage = stageEl;
    this.banner = bannerEl;
    this.popups = popupEl;
    this.viewCols = []; // per column: [{id, letter, el}] bottom-first
    this.nextId = 1;
    this.cols = 0;
    this.rows = 0;
    this.tile = 64;
  }

  setup(board) {
    this.cols = board.cols.length;
    this.rows = board.rows;
    // Tall boards shrink their tiles so the whole stage fits a 720px-tall window.
    this.tile = this.rows >= 10 ? 50 : this.rows >= 9 ? 55 : 64;
    this.stage.style.width = this.cols * (this.tile + GAP) - GAP + 'px';
    this.stage.style.height = this.rows * (this.tile + GAP) - GAP + 'px';
    this.stage.innerHTML = '';
    this.viewCols = board.cols.map(() => []);
    this.sync(board, true);
  }

  pos(col, row) {
    return { x: col * (this.tile + GAP), y: row * (this.tile + GAP) };
  }

  makeTile(letter, col, row, spawnAbove = false) {
    const el = document.createElement('div');
    el.className = 'tile';
    el.dataset.col = col;
    el.dataset.row = row;
    el.style.width = this.tile + 'px';
    el.style.height = this.tile + 'px';
    el.innerHTML = `<span class="letter" style="font-size:${Math.round(this.tile * 0.53)}px">${letter}</span>`;
    const { x, y } = this.pos(col, row);
    el.style.left = x + 'px';
    el.style.bottom = (spawnAbove ? this.rows * (this.tile + GAP) + 40 : y) + 'px';
    this.stage.appendChild(el);
    const tile = { id: this.nextId++, letter, el };
    if (spawnAbove) {
      requestAnimationFrame(() => requestAnimationFrame(() => { el.style.bottom = y + 'px'; }));
    }
    return tile;
  }

  // Match view tiles to the board's letters per column (bottom-up), so surviving tiles
  // keep their identity and visibly fall; new letters spawn above and drop in.
  sync(board, instant = false) {
    for (let c = 0; c < this.cols; c++) {
      const letters = board.cols[c];
      const old = this.viewCols[c];
      const used = new Set();
      const next = [];
      for (let r = 0; r < letters.length; r++) {
        let tile = null;
        for (const t of old) {
          if (!used.has(t.id) && t.letter === letters[r]) { tile = t; break; }
        }
        if (!tile) tile = this.makeTile(letters[r], c, r, !instant);
        used.add(tile.id);
        tile.el.dataset.col = c;
        tile.el.dataset.row = r;
        const { x, y } = this.pos(c, r);
        tile.el.style.left = x + 'px';
        if (!instant) tile.el.style.bottom = y + 'px';
        else tile.el.style.bottom = y + 'px';
        next.push(tile);
      }
      for (const t of old) {
        if (!used.has(t.id)) t.el.remove();
      }
      this.viewCols[c] = next;
    }
  }

  markSelection(picks) {
    const chosen = new Set(picks.map((p) => p.col + ':' + p.row));
    for (let c = 0; c < this.cols; c++) {
      this.viewCols[c].forEach((t, r) => {
        t.el.classList.toggle('selected', chosen.has(c + ':' + r));
      });
    }
  }

  markCursor(col, row) {
    for (let c = 0; c < this.cols; c++) {
      this.viewCols[c].forEach((t, r) => {
        t.el.classList.toggle('cursor', c === col && r === row);
      });
    }
  }

  // Tiles dropping through the trapdoor: flip, sink and fade.
  async dropOut(picks) {
    const els = [];
    for (const p of picks) {
      const t = this.viewCols[p.col]?.[p.row];
      if (t) { t.el.classList.add('dropping'); els.push(t); }
    }
    await wait(280);
    for (const t of els) t.el.remove();
  }

  flashBottom(picks) {
    for (const p of picks) {
      const t = this.viewCols[p.col]?.[p.row];
      if (t) t.el.classList.add('chain-flash');
    }
  }

  showBanner(text, sub = '') {
    this.banner.innerHTML = `<div class="banner-main">${text}</div>${sub ? `<div class="banner-sub">${sub}</div>` : ''}`;
    this.banner.classList.remove('show');
    void this.banner.offsetWidth;
    this.banner.classList.add('show');
  }

  popup(col, row, text, cls = '') {
    const el = document.createElement('div');
    el.className = 'popup ' + cls;
    el.textContent = text;
    const { x, y } = this.pos(col, row);
    el.style.left = x + this.tile / 2 + 'px';
    el.style.bottom = y + this.tile + 'px';
    this.popups.appendChild(el);
    setTimeout(() => el.remove(), 1100);
  }

  shake() {
    this.stage.classList.remove('shake');
    void this.stage.offsetWidth;
    this.stage.classList.add('shake');
  }
}

export function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
