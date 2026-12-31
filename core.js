/* Match-3 core: pure board logic, no DOM. Works in the browser (window.M3) and in Node (module.exports). */
(function (root) {
  'use strict';

  const ROWS = 8;
  const COLS = 8;
  let uid = 1;

  const key = (r, c) => r * COLS + c;
  const unkey = (k) => [Math.floor(k / COLS), k % COLS];
  const inb = (r, c) => r >= 0 && r < ROWS && c >= 0 && c < COLS;
  const rnd = (n) => Math.floor(Math.random() * n);
  // t = colour index (0..n-1), or -1 for a rainbow piece. s = null | 'row' | 'col' | 'bomb' | 'rainbow'
  const mk = (t, s = null) => ({ t, s, id: uid++ });

  // ---- obstacles: piece kinds ----
  // t >= 0 colour piece (may carry .lock chain layers and .cd countdown) | t -1 rainbow | t -2 layered block (.blk) |
  // t -3 collectible item | t -4 slime (.blk = 1, spreads) | t -5 chocolate (.blk = 1..2 layers, spreads)
  const isFixed = (p) => !!p && (p.blk > 0 || p.lock > 0);
  const isHole = (b, r, c) => !!(b.hole && b.hole[r][c]);
  const matchable = (p) => !!p && p.t >= 0;
  const allLocked = (b, cells) => cells.every(([r, c]) => b[r][c].lock > 0);
  const tAt = (b, r, c) => (r >= 0 && c >= 0 && b[r][c] && matchable(b[r][c]) ? b[r][c].t : -9);
  const mkBlock = (n) => { const p = mk(-2); p.blk = n; p.blk0 = n; return p; };
  const mkSlime = () => { const p = mk(-4); p.blk = 1; p.slime = true; return p; };
  const mkChoc = (n) => { const p = mk(-5); p.blk = n; p.blk0 = n; p.choc = true; return p; };
  const mkItem = () => { const p = mk(-3); p.item = true; return p; };

  // Can the player swap these two cells? Fixed obstacles and chained pieces stay put; a rainbow needs a colour piece.
  function canSwap(A, B) {
    if (!A || !B) return false;
    if (A.blk > 0 || B.blk > 0 || A.lock > 0 || B.lock > 0) return false;
    const rbA = A.s === 'rainbow', rbB = B.s === 'rainbow';
    if ((rbA && !rbB && B.t < 0) || (rbB && !rbA && A.t < 0)) return false;
    return true;
  }

  // Builds a board. lv (optional) may carry: shape, jelly, blk, lock, slime, items, cd (see game.js LEVELS).
  function newBoard(nColors, lv) {
    lv = lv || {};
    const cellOf = (grid, r, c) => (grid && grid[r] ? grid[r][c] : undefined);
    for (let attempt = 0; attempt < 400; attempt++) {
      const b = [];
      const hole = lv.shape ? [] : null;
      const jelly = lv.jelly ? [] : null;
      for (let r = 0; r < ROWS; r++) {
        b.push([]);
        if (hole) hole.push([]);
        if (jelly) jelly.push([]);
        for (let c = 0; c < COLS; c++) {
          const isH = cellOf(lv.shape, r, c) === '.';
          if (hole) hole[r].push(isH);
          if (jelly) jelly[r].push(isH ? 0 : +(cellOf(lv.jelly, r, c) || 0));
          if (isH) { b[r].push(null); continue; }
          const bl = +(cellOf(lv.blk, r, c) || 0);
          if (bl > 0) { b[r].push(mkBlock(bl)); continue; }
          if (cellOf(lv.slime, r, c) === '1') { b[r].push(mkSlime()); continue; }
          const ch = +(cellOf(lv.choc, r, c) || 0);
          if (ch > 0) { b[r].push(mkChoc(ch)); continue; }
          let t;
          do {
            t = rnd(nColors);
          } while (
            (c >= 2 && tAt(b, r, c - 1) === t && tAt(b, r, c - 2) === t) ||
            (r >= 2 && tAt(b, r - 1, c) === t && tAt(b, r - 2, c) === t) ||
            (r >= 1 && c >= 1 && tAt(b, r - 1, c) === t && tAt(b, r, c - 1) === t && tAt(b, r - 1, c - 1) === t)
          );
          b[r].push(mk(t));
        }
      }
      if (hole) b.hole = hole;
      if (jelly) b.jelly = jelly;
      if (lv.belt) b.belt = lv.belt.map((x) => x.slice());
      if (lv.portals) b.portals = lv.portals.map((x) => x.slice());
      // chains on colour pieces
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const n = +(cellOf(lv.lock, r, c) || 0);
        if (n > 0 && b[r][c] && b[r][c].t >= 0) b[r][c].lock = n;
      }
      const free = [];
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const p = b[r][c]; if (p && p.t >= 0 && !p.lock) free.push([r, c]); }
      const take = (pred) => { const f = free.filter(pred); if (!f.length) return null; const x = f[rnd(f.length)]; free.splice(free.findIndex((y) => y[0] === x[0] && y[1] === x[1]), 1); return x; };
      // collectibles start near the top
      const nItems = lv.itemsStart !== undefined ? lv.itemsStart : 0;
      for (let i = 0; i < nItems; i++) { const x = take((q) => q[0] <= 1); if (x) b[x[0]][x[1]] = mkItem(); }
      // countdown bombs (spread out, not in the top two rows)
      (lv.cd ? [lv.cd] : []).forEach((cd) => {
        for (let i = 0; i < cd.n; i++) { const x = take((q) => q[0] >= 2); if (x) b[x[0]][x[1]].cd = cd.t; }
      });
      if (!findRuns(b).length && !findSquares(b).length && hasMoves(b)) return b;
    }
    throw new Error('newBoard: could not build a valid board');
  }

  // Totals used to size goals: jelly layers and block pieces on a fresh board.
  function totals(b) {
    let jelly = 0, blk = 0, slime = 0, items = 0, lock = 0, choc = 0;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (b.jelly) jelly += b.jelly[r][c] || 0;
      const p = b[r][c];
      if (!p) continue;
      if (p.slime) slime++; else if (p.choc) choc++; else if (p.blk > 0) blk++;
      if (p.item) items++;
      if (p.lock > 0) lock += p.lock;
    }
    return { jelly, blk, slime, items, lock, choc };
  }
  const countItems = (b) => totals(b).items;

  // Every straight run of 3+ same-colour pieces.
  function findRuns(b) {
    const runs = [];
    for (let r = 0; r < ROWS; r++) {
      let c = 0;
      while (c < COLS) {
        const p = b[r][c];
        if (!matchable(p)) { c++; continue; }
        let e = c + 1;
        while (e < COLS && matchable(b[r][e]) && b[r][e].t === p.t) e++;
        if (e - c >= 3) {
          const cells = [];
          for (let k = c; k < e; k++) cells.push([r, k]);
          if (!allLocked(b, cells)) runs.push({ cells, dir: 'h', t: p.t });
        }
        c = e;
      }
    }
    for (let c = 0; c < COLS; c++) {
      let r = 0;
      while (r < ROWS) {
        const p = b[r][c];
        if (!matchable(p)) { r++; continue; }
        let e = r + 1;
        while (e < ROWS && matchable(b[e][c]) && b[e][c].t === p.t) e++;
        if (e - r >= 3) {
          const cells = [];
          for (let k = r; k < e; k++) cells.push([k, c]);
          if (!allLocked(b, cells)) runs.push({ cells, dir: 'v', t: p.t });
        }
        r = e;
      }
    }
    return runs;
  }

  // Runs that share a cell belong to one group (L, T and + shapes).
  function groupRuns(runs) {
    const g = runs.map((_, i) => i);
    const find = (i) => (g[i] === i ? i : (g[i] = find(g[i])));
    const owner = new Map();
    runs.forEach((run, i) =>
      run.cells.forEach(([r, c]) => {
        const k = key(r, c);
        if (owner.has(k)) g[find(i)] = find(owner.get(k));
        else owner.set(k, i);
      })
    );
    const groups = new Map();
    runs.forEach((run, i) => {
      const rt = find(i);
      if (!groups.has(rt)) groups.set(rt, []);
      groups.get(rt).push(run);
    });
    return [...groups.values()];
  }

  // Row / column / 3x3 pieces set off the others in a chain. fx.activated records the order (for effects).
  // Cells a homing piece may aim at: pieces of the colours the level still needs, else anything.
  // Where a homing piece (the rocket) should land: every free cell gets a score for what the level still needs
  // there (goal colours, the piece under a falling item, jelly, blocks, chains, slime). With plus = true the score
  // counts the whole + the rocket clears. Returns the cells best first; best(pool) picks among the top ones.
  function cellValue(b, y, x) {
    if (!inb(y, x)) return 0;
    const o = b[y][x]; let v = 0;
    const jl = b.jelly && b.jelly[y] ? b.jelly[y][x] || 0 : 0;
    if (b.goalJelly && jl > 0 && !(o && o.blk > 0)) v += 3 + jl;
    if (!o) return v;
    if (o.item) return v;
    if (b.itemsLeft > 0 || countItems(b) > 0) { if (y > 0 && b[y - 1][x] && b[y - 1][x].item) v += 6; }
    if (o.slime) { if (b.goalSlime) v += 4; }
    else if (o.choc) { if (b.goalChoc) v += 4; }
    else if (o.blk > 0 || o.lock > 0) { if (b.goalObst) v += 4; }
    else if (b.goalColors && o.t >= 0 && b.goalColors.indexOf(o.t) >= 0) v += 3;
    return v + 0.05;
  }
  function targetPool(b, skip, plus) {
    const out = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const o = b[y][x];
      if (!o || o.item || skip(y, x)) continue;
      let v = cellValue(b, y, x);
      if (plus) [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, c]) => { if (inb(y + a, x + c) && b[y + a][x + c] && !skip(y + a, x + c)) v += 0.7 * cellValue(b, y + a, x + c); });
      out.push({ y, x, v: v + Math.random() * 0.01 });
    }
    out.sort((p, q) => q.v - p.v);
    return out.map((o) => Object.assign([o.y, o.x], { v: o.v }));
  }
  // a pick among the best-scored cells (anything within 10% of the top), so it aims well but not always at one spot
  function best(pool) {
    if (!pool.length) return null;
    const top = pool[0].v || 0;
    const n = Math.max(1, pool.filter((c) => (c.v || 0) >= top * 0.9).length);
    return pool[rnd(Math.min(n, pool.length))];
  }

  function expand(b, keys, fx) {
    const out = new Set(keys);
    const q = [...keys].map((k) => [k, 0]);
    for (let qi = 0; qi < q.length; qi++) {
      const [k, d] = q[qi];
      const [r, c] = unkey(k);
      const p = b[r][c];
      if (!p || !p.s) continue;
      const add = [];
      let act = { r, c, s: p.s, depth: d };
      if (p.carried) {
        act.extra = 440;
        if (fx && fx.consumeCarry) p.carried = false;
      }
      if (p.s === 'plane') {
        const pool = p.ft ? [p.ft] : targetPool(b, (y, x) => (y === r && x === c) || out.has(key(y, x)), true);
        if (pool.length) {
          const [ty, tx] = p.ft ? p.ft : best(pool);
          act.tr = ty; act.tc = tx;
          [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, bb]) => add.push([ty + a, tx + bb]));
        }
      }
      if (p.s === 'rainbow') {
        // caught in another special's blast: it fires on a random colour left on the board
        const cnt = {};
        for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const o = b[y][x]; if (o && o.t >= 0 && !out.has(key(y, x))) cnt[o.t] = (cnt[o.t] || 0) + 1; }
        const cols = Object.keys(cnt);
        const best = cols.length ? +cols[rnd(cols.length)] : -1;
        act.targets = [];
        if (best >= 0) for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const o = b[y][x]; if (o && o.t === best && !out.has(key(y, x))) { act.targets.push([y, x]); add.push([y, x]); } }
      }
      if (fx) fx.activated.push(act);
      if (p.s === 'row') for (let x = 0; x < COLS; x++) add.push([r, x]);
      else if (p.s === 'col') for (let y = 0; y < ROWS; y++) add.push([y, c]);
      else if (p.s === 'bomb') for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) add.push([r + dr, c + dc]);
      for (const [rr, cc] of add) {
        if (!inb(rr, cc) || !b[rr][cc]) continue;
        const kk = key(rr, cc);
        if (!out.has(kk)) { out.add(kk); q.push([kk, d + 1]); }
      }
    }
    return out;
  }

  // 2x2 blocks of one colour. Returns top-left cells.
  function findSquares(b) {
    const out = [];
    for (let r = 0; r < ROWS - 1; r++) for (let c = 0; c < COLS - 1; c++) {
      const p = b[r][c];
      if (!matchable(p)) continue;
      const q = [b[r][c + 1], b[r + 1][c], b[r + 1][c + 1]];
      if (q.every((x) => matchable(x) && x.t === p.t) && !(p.lock > 0 && q.every((x) => x.lock > 0))) out.push([r, c]);
    }
    return out;
  }
  const matchAny = (b) => findRuns(b).length > 0 || findSquares(b).length > 0;

  // Finds the matches currently on the board. Returns { clear:Set, creates:[{r,c,kind}] } or null.
  // swapped = the two cells the player just swapped, so a new special appears where they moved.
  function resolveStep(b, swapped) {
    const runs = findRuns(b);
    const squares = findSquares(b);
    if (!runs.length && !squares.length) return null;
    const groups = runs.length ? groupRuns(runs) : [];
    const swapKeys = new Set((swapped || []).map(([r, c]) => key(r, c)));
    const clear = new Set();
    const creates = [];

    for (const g of groups) {
      const cells = new Set();
      g.forEach((run) => run.cells.forEach(([r, c]) => cells.add(key(r, c))));
      cells.forEach((k) => clear.add(k));

      const longest = g.reduce((a, x) => (x.cells.length > a.cells.length ? x : a), g[0]);
      const hasH = g.some((x) => x.dir === 'h');
      const hasV = g.some((x) => x.dir === 'v');
      let kind = null;
      let candidates = [];
      if (longest.cells.length >= 5) {
        kind = 'rainbow';
        candidates = longest.cells.map(([r, c]) => key(r, c));
      } else if (hasH && hasV) {
        kind = 'bomb';
        const hk = new Set();
        g.filter((x) => x.dir === 'h').forEach((x) => x.cells.forEach(([r, c]) => hk.add(key(r, c))));
        const vk = new Set();
        g.filter((x) => x.dir === 'v').forEach((x) => x.cells.forEach(([r, c]) => vk.add(key(r, c))));
        candidates = [...hk].filter((k) => vk.has(k));
      } else if (longest.cells.length === 4) {
        kind = longest.dir === 'h' ? 'col' : 'row'; // matching sideways makes a piece that clears a column
        candidates = longest.cells.map(([r, c]) => key(r, c));
      }
      if (!kind) continue;

      const free = candidates.filter((k) => { const [r, c] = unkey(k); return !b[r][c].s && !(b[r][c].lock > 0); });
      if (!free.length) continue;
      let pick = free.find((k) => swapKeys.has(k));
      if (pick === undefined) pick = free[Math.floor((free.length - 1) / 2)];
      const [pr, pc] = unkey(pick);
      creates.push({ r: pr, c: pc, kind, t: b[pr][pc].t });
      clear.delete(pick);
    }

    // 2x2 squares make a plane
    const usedSq = new Set();
    for (const [sr, sc] of squares) {
      const cells = [key(sr, sc), key(sr, sc + 1), key(sr + 1, sc), key(sr + 1, sc + 1)];
      if (cells.some((k) => usedSq.has(k))) continue;
      cells.forEach((k) => { usedSq.add(k); clear.add(k); });
      const taken = new Set(creates.map((cr) => key(cr.r, cr.c)));
      const free = cells.filter((k) => { const [r, c] = unkey(k); return !b[r][c].s && !(b[r][c].lock > 0) && !taken.has(k); });
      if (!free.length) continue;
      let pick = free.find((k) => swapKeys.has(k));
      if (pick === undefined) pick = free[0];
      const [pr, pc] = unkey(pick);
      creates.push({ r: pr, c: pc, kind: 'plane', t: b[pr][pc].t });
      clear.delete(pick);
    }

    const fx = { activated: [], type: 'match', consumeCarry: true };
    const full = expand(b, clear, fx);
    // a piece made by this very match (rainbow, bomb...) must survive even if a special in the match sweeps its cell
    creates.forEach((cr) => full.delete(key(cr.r, cr.c)));
    return { clear: full, creates, fx };
  }

  const isLine = (p) => p.s === 'row' || p.s === 'col';

  // Swapping with a rainbow piece, or two special pieces together. Returns null for an ordinary swap.
  // Pieces are neutralised or converted here because they are cleared straight away.
  function comboSwap(b, cellA, cellB) {
    const A = b[cellA[0]][cellA[1]];
    const B = b[cellB[0]][cellB[1]];
    if (!A || !B) return null;
    const bothSpecial = !!A.s && !!B.s;
    if (A.s !== 'rainbow' && B.s !== 'rainbow' && !bothSpecial) return null;
    const fx = { activated: [], type: 'combo', center: cellB, convert: [], targets: [], consumeCarry: true };
    const clear = new Set([key(cellA[0], cellA[1]), key(cellB[0], cellB[1])]);

    if (A.s === 'rainbow' && B.s === 'rainbow') {
      fx.type = 'rainbowrainbow';
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) clear.add(key(r, c));
      A.s = null; B.s = null;
      return { clear, creates: [], fx };
    }
    if (A.s === 'rainbow' || B.s === 'rainbow') {
      const rbCell = A.s === 'rainbow' ? cellA : cellB;
      const other = A.s === 'rainbow' ? B : A;
      fx.center = rbCell;
      (A.s === 'rainbow' ? A : B).s = null;
      if (!other.s) {
        fx.type = 'rainbow';
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (b[r][c] && b[r][c].t === other.t) { clear.add(key(r, c)); fx.targets.push([r, c]); }
        return { clear: expand(b, clear, fx), creates: [], fx };
      }
      // rainbow + special: every piece of that colour becomes that special, then they all go off
      fx.type = 'rainbowspecial';
      const kind = other.s;
      other.s = null;
      let i = 0;
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const p = b[r][c];
        if (!p || p.t !== other.t) continue;
        const s = kind === 'bomb' || kind === 'plane' ? kind : (i++ % 2 ? 'col' : 'row');
        p.s = s;
        fx.convert.push({ r, c, s });
        fx.targets.push([r, c]);
        clear.add(key(r, c));
      }
      return { clear: expand(b, clear, fx), creates: [], fx };
    }
    // plane + another special: both fire on their own
    if (A.s === 'plane' || B.s === 'plane') {
      fx.type = 'multi';
      if (A.s === 'plane' && B.s === 'plane') {
        // two planes: three planes take off, each removes just one piece (aimed at what the level needs)
        A.s = null; B.s = null;
        const pool = targetPool(b, (y, x) => clear.has(key(y, x)) || !!b[y][x].s);
        for (let k = 0; k < 3 && pool.length; k++) {
          const pick = best(pool); pool.splice(pool.indexOf(pick), 1); const [ty, tx] = pick;
          clear.add(key(ty, tx));
          fx.activated.push({ r: cellB[0], c: cellB[1], s: 'plane', depth: 0, extra: k * 140, tr: ty, tc: tx });
        }
      } else if (A.s !== B.s) {
        // plane + line/bomb: the plane carries the other piece to a spot the level needs and it goes off there
        const plane = A.s === 'plane' ? A : B;
        const cargo = A.s === 'plane' ? B : A;
        const pool = targetPool(b, (y, x) => clear.has(key(y, x)) || !!b[y][x].s, true);
        if (pool.length) {
          const [ty, tx] = best(pool);
          plane.ft = [ty, tx];
          b[ty][tx].s = cargo.s; b[ty][tx].carried = true;
          cargo.s = null;
          fx.type = 'carry';
        }
      }
      return { clear: expand(b, clear, fx), creates: [], fx };
    }
    // two specials, none rainbow
    const [r0, c0] = cellB;
    const addRC = (rows, cols) => {
      rows.forEach((r) => { if (r >= 0 && r < ROWS) for (let c = 0; c < COLS; c++) if (b[r][c]) clear.add(key(r, c)); });
      cols.forEach((c) => { if (c >= 0 && c < COLS) for (let r = 0; r < ROWS; r++) if (b[r][c]) clear.add(key(r, c)); });
    };
    const bombs = (A.s === 'bomb' ? 1 : 0) + (B.s === 'bomb' ? 1 : 0);
    if (bombs === 2) {
      fx.type = 'megabomb';
      for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) { const r = r0 + dr, c = c0 + dc; if (inb(r, c) && b[r][c]) clear.add(key(r, c)); }
    } else if (bombs === 1) {
      fx.type = 'bigcross';
      addRC([r0 - 1, r0, r0 + 1], [c0 - 1, c0, c0 + 1]);
    } else {
      // any two line clearers (row/column, same or different) make a plus sign across the board
      fx.type = 'cross';
      addRC([r0], [c0]);
    }
    A.s = null; B.s = null;
    fx.activated.push({ r: r0, c: c0, s: fx.type, depth: 0, targets: fx.rocketTargets });
    return { clear: expand(b, clear, fx), creates: [], fx };
  }

  // Sets off one special piece by itself (used for the level-end finale).
  function fireSpecial(b, r, c) {
    const fx = { activated: [], type: 'fire', consumeCarry: true };
    return { clear: expand(b, new Set([key(r, c)]), fx), creates: [], fx };
  }

  // Works out what a clear really does: which pieces go, which obstacles only take a hit, which jelly cracks.
  // Cached on info.plan so the game can animate before it applies.
  function planClear(b, info) {
    if (info.plan) return info.plan;
    const plan = { remove: new Set(), hits: new Map(), broken: [], jelly: [], counts: {}, nBroken: 0, nSlime: 0, nLock: 0, nChoc: 0, chocHit: false };
    const hit = (k, src) => {
      if (plan.hits.has(k)) return;
      const [r, c] = unkey(k);
      const p = b[r][c];
      if (!p) return;
      if (p.blk > 0) {
        plan.hits.set(k, { r, c, kind: p.slime ? 'slime' : p.choc ? 'choc' : 'blk', left: p.blk - 1, src });
        if (p.choc) plan.chocHit = true;
        if (p.blk - 1 <= 0) { plan.remove.add(k); plan.broken.push({ r, c, slime: !!p.slime, choc: !!p.choc }); if (p.slime) plan.nSlime++; else if (p.choc) plan.nChoc++; else plan.nBroken++; }
      } else if (p.lock > 0) {
        plan.hits.set(k, { r, c, kind: 'lock', left: p.lock - 1, src });
        plan.nLock++;
      }
    };
    info.clear.forEach((k) => {
      const [r, c] = unkey(k);
      const p = b[r][c];
      if (!p || p.item) return;
      if (p.blk > 0 || p.lock > 0) { hit(k, k); return; }
      plan.remove.add(k);
    });
    // a normal piece going away also hits obstacles right next to it (once per step)
    [...plan.remove].forEach((k) => {
      const [r, c] = unkey(k);
      const p = b[r][c];
      if (!p || p.blk > 0) return;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => {
        const y = r + dr, x = c + dc;
        if (inb(y, x) && b[y][x] && !info.clear.has(key(y, x)) && (b[y][x].blk > 0 || b[y][x].lock > 0)) hit(key(y, x), k);
      });
    });
    plan.remove.forEach((k) => {
      const [r, c] = unkey(k);
      const p = b[r][c];
      if (!p) return;
      if (p.t >= 0) plan.counts[p.t] = (plan.counts[p.t] || 0) + 1;
      if (b.jelly && b.jelly[r][c] > 0 && !(p.blk > 0)) plan.jelly.push({ r, c, left: b.jelly[r][c] - 1 });
    });
    info.plan = plan;
    return plan;
  }

  // Empties the cleared cells, damages obstacles, cracks jelly and upgrades the pieces that become specials.
  function applyClear(b, info) {
    const plan = planClear(b, info);
    let n = 0;
    plan.hits.forEach((h) => {
      const p = b[h.r][h.c];
      if (!p) return;
      if (h.kind === 'lock') p.lock = h.left; else p.blk = h.left;
    });
    plan.remove.forEach((k) => {
      const [r, c] = unkey(k);
      if (b[r][c]) { n++; b[r][c] = null; }
    });
    plan.jelly.forEach((j) => { b.jelly[j.r][j.c] = j.left; });
    info.creates.forEach((cr) => {
      const p = b[cr.r][cr.c];
      if (!p) return;
      p.s = cr.kind;
      if (cr.kind === 'rainbow') p.t = -1;
    });
    return { counts: plan.counts, n, blocks: plan.nBroken, slime: plan.nSlime, jelly: plan.jelly.length, locks: plan.nLock };
  }

  // Drops pieces and fills the top with new ones. Fixed obstacles (blocks, slime) and holes are walls: every column
  // is split into segments that fall and refill on their own. Each move: { piece, from, to, c, isNew, appear }.
  // Portals: [r1, c1, r2, c2] sends what falls out of the bottom of (r1, c1) in through the top of (r2, c2).
  // A segment fed by a portal takes its pieces from there, and only gets new ones when the portal has none to give.
  function gravity(b, nColors) {
    const wall = (r, c) => isHole(b, r, c) || isFixed(b[r][c]);
    const segs = [];
    for (let c = 0; c < COLS; c++) {
      let r = ROWS - 1;
      while (r >= 0) {
        if (wall(r, c)) { r--; continue; }
        let top = r;
        while (top - 1 >= 0 && !wall(top - 1, c)) top--;
        segs.push({ c, top, bot: r });
        r = top - 1;
      }
    }
    const segAt = (r, c) => segs.find((g) => g.c === c && g.top <= r && r <= g.bot);
    const links = (b.portals || []).map(([r1, c1, r2, c2]) => ({ from: segAt(r1, c1), to: segAt(r2, c2), pr: [r1, c1, r2, c2] }))
      .filter((l) => l.from && l.to && l.from !== l.to);
    const fed = new Set(links.map((l) => l.to));
    const start = new Map(), tp = new Map(), born = new Map();
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const p = b[r][c]; if (p) start.set(p, [r, c]); }
    const compact = (g) => {
      let write = g.bot;
      for (let y = g.bot; y >= g.top; y--) { const p = b[y][g.c]; if (p) { if (y !== write) { b[write][g.c] = p; b[y][g.c] = null; } write--; } }
      return write; // rows top..write are empty
    };
    const pass = () => {
      let moved = true, guard = 0;
      while (moved && guard++ < 200) {
        moved = false;
        segs.forEach(compact);
        for (const l of links) {
          const p = b[l.from.bot][l.from.c];
          if (p && !isFixed(p) && !b[l.to.top][l.to.c]) {
            b[l.from.bot][l.from.c] = null; b[l.to.top][l.to.c] = p; tp.set(p, l.pr); moved = true;
          }
        }
      }
    };
    const spawn = (g) => {
      const write = compact(g), k = write - g.top + 1;
      for (let y = write; y >= g.top; y--) {
        let p;
        if (g.top === 0 && b.itemsLeft > 0 && countItems(b) < 2 && (countItems(b) === 0 || Math.random() < 0.35)) {
          p = mkItem(); b.itemsLeft--;
        } else {
          let col = rnd(nColors);
          // optional bias (set by the game near the end of a level): refills dodge the colours still needed
          if (b.avoid && b.avoid.colors.length && nColors > b.avoid.colors.length && Math.random() < b.avoid.p) {
            const ok = []; for (let q = 0; q < nColors; q++) if (b.avoid.colors.indexOf(q) < 0) ok.push(q);
            col = ok[rnd(ok.length)];
          }
          p = mk(col);
        }
        b[y][g.c] = p;
        born.set(p, { from: y - k, appear: g.top > 0 });
      }
    };
    pass();
    for (let round = 0; round < 12; round++) {
      segs.forEach((g) => { if (!fed.has(g)) spawn(g); });
      pass();
      if (segs.every((g) => compact(g) < g.top)) break;
    }
    // whatever is still empty (a portal with nothing to give, or the last pieces it took) fills from the top
    segs.forEach((g) => { if (fed.has(g)) spawn(g); });
    segs.forEach((g) => { if (!fed.has(g)) spawn(g); });
    // what moved, for the animation
    const moves = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const p = b[r][c]; if (!p) continue;
      if (tp.has(p)) { moves.push({ piece: p, to: r, c, isNew: !start.has(p), tp: tp.get(p), from: r }); continue; }
      if (born.has(p)) { const n = born.get(p); moves.push({ piece: p, from: n.from, to: r, c, isNew: true, appear: n.appear }); continue; }
      const s0 = start.get(p);
      if (s0 && s0[0] !== r) moves.push({ piece: p, from: s0[0], to: r, c, isNew: false });
    }
    return moves;
  }

  // Collectibles that reached the bottom of their column leave the board. Returns [{r,c,piece}].
  function collectItems(b) {
    const out = [];
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
      const p = b[r][c];
      if (p && p.item && (r === ROWS - 1 || isHole(b, r + 1, c)) && !(b.portals || []).some((q) => q[0] === r && q[1] === c)) { out.push({ r, c, piece: p }); b[r][c] = null; }
    }
    return out;
  }

  // Slime creeps onto a neighbouring colour piece. Returns the swap [{r,c,old,piece}] or null.
  function spreadSlime(b, cap) {
    const cells = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (b[r][c] && b[r][c].slime) cells.push([r, c]);
    if (!cells.length || cells.length >= (cap || 14)) return null;
    const opts = [];
    cells.forEach(([r, c]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => {
      const y = r + dr, x = c + dc;
      const q = inb(y, x) && b[y][x];
      if (q && q.t >= 0 && !q.s && !q.lock) opts.push([y, x]);
    }));
    if (!opts.length) return null;
    const [y, x] = opts[rnd(opts.length)];
    const old = b[y][x];
    const piece = mkSlime();
    b[y][x] = piece;
    return { r: y, c: x, old, piece };
  }

  // Chocolate grows onto a neighbouring colour piece when none of it was hit this move. Never onto a belt or portal cell.
  function spreadChoc(b, cap) {
    const cells = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (b[r][c] && b[r][c].choc) cells.push([r, c]);
    if (!cells.length || cells.length >= (cap || 16)) return null;
    const busy = new Set();
    (b.belt || []).forEach(([r, c]) => busy.add(key(r, c)));
    (b.portals || []).forEach(([r1, c1, r2, c2]) => { busy.add(key(r1, c1)); busy.add(key(r2, c2)); });
    const opts = [];
    cells.forEach(([r, c]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => {
      const y = r + dr, x = c + dc;
      const q = inb(y, x) && b[y][x];
      if (q && q.t >= 0 && !q.s && !q.lock && !q.cd && !busy.has(key(y, x))) opts.push([y, x]);
    }));
    if (!opts.length) return null;
    const [y, x] = opts[rnd(opts.length)];
    const old = b[y][x];
    const piece = mkChoc(1);
    b[y][x] = piece;
    return { r: y, c: x, old, piece };
  }

  // Conveyor: every piece on the belt moves one step along its loop. Returns [{piece, r, c}] (new spots).
  function beltStep(b) {
    const path = b.belt; if (!path || path.length < 2) return [];
    const ps = path.map(([r, c]) => b[r][c]);
    if (ps.some((p) => !p || p.blk > 0 || p.lock > 0)) return []; // a belt holding a fixed piece stays still
    const out = [];
    path.forEach(([r, c], i) => { const p = ps[(i - 1 + path.length) % path.length]; b[r][c] = p; out.push({ piece: p, r, c }); });
    return out;
  }

  // One move passed: countdown pieces tick. Returns the cells that hit zero.
  function tickCd(b) {
    const boom = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const p = b[r][c];
      if (p && p.cd > 0) { p.cd--; if (p.cd <= 0) boom.push([r, c]); }
    }
    return boom;
  }

  function swappable(A, B) {
    return canSwap(A, B);
  }

  function hasMoves(b) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        for (const [dr, dc] of [[0, 1], [1, 0]]) {
          const r2 = r + dr, c2 = c + dc;
          if (!inb(r2, c2)) continue;
          const A = b[r][c], B = b[r2][c2];
          if (!swappable(A, B)) continue;
          if (A.s === 'rainbow' || B.s === 'rainbow' || (A.s && B.s)) return true;
          b[r][c] = B; b[r2][c2] = A;
          const ok = matchAny(b);
          b[r][c] = A; b[r2][c2] = B;
          if (ok) return true;
        }
      }
    }
    return false;
  }

  // Every valid swap as [r1, c1, r2, c2].
  function allMoves(b) {
    const out = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        for (const [dr, dc] of [[0, 1], [1, 0]]) {
          const r2 = r + dr, c2 = c + dc;
          if (!inb(r2, c2)) continue;
          const A = b[r][c], B = b[r2][c2];
          if (!swappable(A, B)) continue;
          if (A.s === 'rainbow' || B.s === 'rainbow' || (A.s && B.s)) { out.push([r, c, r2, c2]); continue; }
          b[r][c] = B; b[r2][c2] = A;
          const ok = matchAny(b);
          b[r][c] = A; b[r2][c2] = B;
          if (ok) out.push([r, c, r2, c2]);
        }
      }
    }
    return out;
  }

  // Reshuffles the free pieces in place (fixed obstacles, chained pieces and collectibles stay). False if no good layout.
  function shuffle(b) {
    const spots = [], orig = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const p = b[r][c];
      if (p && !(p.blk > 0) && !(p.lock > 0) && !p.item) { spots.push([r, c]); orig.push(p); }
    }
    const pcs = orig.slice();
    const fill = () => { spots.forEach(([r, c], i) => { b[r][c] = pcs[i]; }); };
    for (let phase = 0; phase < 2; phase++) {
      for (let tries = 0; tries < 1500; tries++) {
        for (let i = pcs.length - 1; i > 0; i--) {
          const j = rnd(i + 1);
          [pcs[i], pcs[j]] = [pcs[j], pcs[i]];
        }
        fill();
        // phase 0: no runs and no 2x2 squares; phase 1: no runs only (squares are rare and harmless)
        const bad = phase === 0 ? matchAny(b) : findRuns(b).length > 0;
        if (!bad && hasMoves(b)) return true;
      }
    }
    spots.forEach(([r, c], i) => { b[r][c] = orig[i]; });
    return false;
  }

  const api = { ROWS, COLS, key, unkey, inb, mk, newBoard, findRuns, findSquares, groupRuns, expand, resolveStep, comboSwap, fireSpecial, planClear, applyClear, gravity, hasMoves, allMoves, shuffle, canSwap, collectItems, spreadSlime, spreadChoc, beltStep, tickCd, totals, countItems, targetPool };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.M3 = api;
})(typeof window !== 'undefined' ? window : globalThis);
