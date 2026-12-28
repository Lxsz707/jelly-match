/* Level data: shared by the game (window.M3L) and the simulator (require). */
(function (root) {
  'use strict';
  const LEVELS = [
    { m: 16, col: 4, g: [{ k: 'c', c: 0, n: 80 }, { k: 'c', c: 1, n: 80 }] },
    { m: 16, col: 4, g: [{ k: 's', n: 5960 }] },
    { m: 16, col: 5, g: [{ k: 'c', c: 2, n: 27 }, { k: 'c', c: 3, n: 27 }, { k: 'c', c: 4, n: 27 }] },
    { m: 16, col: 5, g: [{ k: 's', n: 990 }, { k: 'c', c: 0, n: 34 }] },
    { m: 16, col: 5, g: [{ k: 'c', c: 0, n: 29 }, { k: 'c', c: 1, n: 29 }] },
    { m: 16, col: 5, g: [{ k: 's', n: 3370 }] },
    { m: 16, col: 5, g: [{ k: 'c', c: 2, n: 29 }, { k: 'c', c: 3, n: 29 }, { k: 'c', c: 4, n: 29 }] },
    { m: 16, col: 5, g: [{ k: 's', n: 990 }, { k: 'c', c: 0, n: 34 }] },
    { m: 16, col: 5, g: [{ k: 'c', c: 0, n: 29 }, { k: 'c', c: 1, n: 29 }] },
    { m: 16, col: 5, g: [{ k: 's', n: 3190 }] },
    { m: 18, col: 5, g: [{ k: 'c', c: 2, n: 33 }, { k: 'c', c: 3, n: 33 }, { k: 'c', c: 4, n: 33 }] },
    { m: 18, col: 5, g: [{ k: 's', n: 1110 }, { k: 'c', c: 0, n: 38 }] },
    { m: 18, col: 5, g: [{ k: 'c', c: 0, n: 34 }, { k: 'c', c: 1, n: 34 }] },
    { m: 18, col: 5, g: [{ k: 's', n: 4090 }] },
    { m: 18, col: 5, g: [{ k: 'c', c: 2, n: 35 }, { k: 'c', c: 3, n: 35 }, { k: 'c', c: 4, n: 35 }] },
    { m: 18, col: 5, g: [{ k: 's', n: 1250 }, { k: 'c', c: 0, n: 43 }] },
    { m: 18, col: 5, g: [{ k: 'c', c: 0, n: 39 }, { k: 'c', c: 1, n: 39 }] },
    { m: 18, col: 5, g: [{ k: 's', n: 4580 }] },
    { m: 18, col: 5, g: [{ k: 'c', c: 2, n: 36 }, { k: 'c', c: 3, n: 36 }, { k: 'c', c: 4, n: 36 }] },
    { m: 18, col: 5, g: [{ k: 's', n: 1370 }, { k: 'c', c: 0, n: 47 }] },
    { m: 20, col: 5, g: [{ k: 'c', c: 0, n: 45 }, { k: 'c', c: 1, n: 45 }] },
    { m: 20, col: 5, g: [{ k: 's', n: 5330 }] },
    { m: 20, col: 5, g: [{ k: 'c', c: 2, n: 41 }, { k: 'c', c: 3, n: 41 }, { k: 'c', c: 4, n: 41 }] },
    { m: 20, col: 5, g: [{ k: 's', n: 1430 }, { k: 'c', c: 0, n: 49 }] },
    { m: 20, col: 5, g: [{ k: 'c', c: 0, n: 48 }, { k: 'c', c: 1, n: 48 }] },
    { m: 20, col: 5, g: [{ k: 's', n: 4530 }] },
    { m: 20, col: 5, g: [{ k: 'c', c: 2, n: 41 }, { k: 'c', c: 3, n: 41 }, { k: 'c', c: 4, n: 41 }] },
    { m: 20, col: 5, g: [{ k: 's', n: 1360 }, { k: 'c', c: 0, n: 47 }] },
    { m: 20, col: 5, g: [{ k: 'c', c: 0, n: 48 }, { k: 'c', c: 1, n: 48 }] },
    { m: 20, col: 5, g: [{ k: 's', n: 5600 }] }
  ];
  // difficulty valleys: a breather after each hard level (goals are 15% smaller)
  [10, 11, 15, 16, 20, 21, 25, 26].forEach((i) => LEVELS[i].g.forEach((g) => { g.n = Math.round(g.n * 0.85); }));
  // gentle start: the first three levels get 2 extra moves, and levels 6-9 (the first step up) ask for 10% less
  [0, 1, 2].forEach((i) => { LEVELS[i].m += 2; });
  [5, 6, 7, 8].forEach((i) => LEVELS[i].g.forEach((g) => { g.n = Math.round(g.n * 0.9); }));

  /* ---- new mechanics (levels 31-40). Grids are 8 strings of 8 chars; shape '.' = hole;
     jelly 0-2 layers; blk 0-4 layers (fixed block); lock 0-2 chain layers on a colour piece; slime '1' = slime start.
     goals: c colour, s score, jelly / blk / lock (auto totals), item (n), slime (n) ---- */
  const SH_CORNERS = ['..####..', '.######.', '########', '########', '########', '########', '.######.', '..####..'];
  LEVELS.push(
    // 31: jelly (one layer)
    { tip: 'jelly', m: 18, col: 5, g: [{ k: 'jelly' }], jelly: ['00000000', '00111100', '01111110', '01111110', '01111110', '01111110', '00111100', '00000000'] },
    // 32: layered blocks
    { tip: 'blk', m: 14, col: 5, g: [{ k: 'blk' }], blk: ['00000000', '01200210', '00000000', '02000020', '02000020', '00000000', '01300310', '00000000'] },
    // 33: board shape
    { tip: 'shape', m: 20, col: 5, g: [{ k: 'c', c: 0, n: 36 }, { k: 'c', c: 1, n: 36 }], shape: SH_CORNERS },
    // 34: collectibles
    { tip: 'item', m: 24, col: 5, g: [{ k: 'item', n: 4 }], itemsStart: 2 },
    // 35: two-layer jelly and blocks
    { m: 18, col: 5, g: [{ k: 'jelly' }, { k: 'blk' }], jelly: ['00000000', '00000000', '01222210', '01222210', '01222210', '01222210', '00000000', '00000000'], blk: ['00000000', '02000020', '00000000', '00000000', '00000000', '00000000', '02000020', '00000000'] },
    // 36: chains
    { tip: 'lock', m: 17, col: 5, g: [{ k: 'lock' }, { k: 'c', c: 2, n: 28 }], lock: ['00000000', '01001001', '00000000', '02011020', '02011020', '01001001', '00000000', '00200200'] },
    // 37: creeping slime
    { tip: 'slime', m: 14, col: 5, g: [{ k: 'slime' }, { k: 'c', c: 0, n: 34 }], slime: ['00000000', '00000000', '00100100', '00011000', '00011000', '00100100', '00000000', '00000000'] },
    // 38: countdown bombs
    { tip: 'cd', m: 22, col: 5, g: [{ k: 'c', c: 3, n: 40 }, { k: 'c', c: 4, n: 40 }], cd: { n: 3, t: 13 } },
    // 39: shape, thick blocks and jelly
    { m: 16, col: 5, g: [{ k: 'jelly' }, { k: 'blk' }], shape: SH_CORNERS, jelly: ['00000000', '00011000', '00111100', '01111110', '01111110', '00111100', '00011000', '00000000'], blk: ['00000000', '00000000', '00300300', '00000000', '00000000', '00400400', '00000000', '00000000'] },
    // 40: finale: collectibles, jelly and chains
    { m: 33, col: 5, g: [{ k: 'item', n: 4 }, { k: 'jelly' }, { k: 'lock' }], itemsStart: 2, jelly: ['00000000', '00000000', '00111100', '01111110', '01111110', '00111100', '00000000', '00000000'], lock: ['00000000', '00100100', '00000000', '00000000', '00000000', '00000000', '00100100', '00000000'] }
  );
  /* ---- levels 41-50: new board shapes and mixed obstacles (same as the phone version) ---- */
  const SH_DIAMOND = ['...##...', '..####..', '.######.', '########', '########', '.######.', '..####..', '...##...'];
  const SH_CROSS = ['..####..', '..####..', '########', '########', '########', '########', '..####..', '..####..'];
  LEVELS.push(
    // 41: diamond board, jelly two layers deep in the middle
    { m: 17, col: 5, g: [{ k: 'jelly' }], shape: SH_DIAMOND, jelly: ['00000000', '00011000', '00111100', '01122110', '01122110', '00111100', '00011000', '00000000'] },
    // 42: two-hit blocks around the middle, plus a colour
    { m: 18, col: 5, g: [{ k: 'blk' }, { k: 'c', c: 1, n: 30 }], blk: ['00000000', '00000000', '00100100', '02000020', '02000020', '00100100', '00000000', '00000000'] },
    // 43: slime in the centre, chains in the corners
    { m: 16, col: 5, g: [{ k: 'slime' }, { k: 'lock' }], slime: ['00000000', '00000000', '00000000', '00011000', '00011000', '00000000', '00000000', '00000000'], lock: ['10000001', '00000000', '00100100', '00000000', '00000000', '00100100', '00000000', '10000001'] },
    // 44: five items to bring down, plus a colour
    { m: 26, col: 5, g: [{ k: 'item', n: 5 }, { k: 'c', c: 2, n: 30 }], itemsStart: 2 },
    // 45: countdown bombs while clearing a band of jelly
    { m: 22, col: 5, g: [{ k: 'jelly' }, { k: 'c', c: 3, n: 30 }], cd: { n: 4, t: 14 }, jelly: ['00000000', '00000000', '00000000', '11111111', '11111111', '00000000', '00000000', '00000000'] },
    // 46: a jelly frame with a double core, blocks guarding the inside
    { m: 20, col: 5, g: [{ k: 'jelly' }, { k: 'blk' }], jelly: ['00000000', '01111110', '01000010', '01022010', '01022010', '01000010', '01111110', '00000000'], blk: ['00000000', '00000000', '00200200', '00000000', '00000000', '00200200', '00000000', '00000000'] },
    // 47: cross board with double chains on every arm
    { m: 20, col: 5, g: [{ k: 'lock' }, { k: 'c', c: 4, n: 32 }], shape: SH_CROSS, lock: ['00000000', '00200200', '00000000', '20000002', '20000002', '00000000', '00200200', '00000000'] },
    // 48: slime spreading while items come down
    { m: 22, col: 5, g: [{ k: 'slime' }, { k: 'item', n: 3 }], itemsStart: 2, slime: ['00000000', '00000000', '01000010', '00011000', '00011000', '01000010', '00000000', '00000000'] },
    // 49: three-hit blocks with countdown bombs ticking
    { m: 20, col: 5, g: [{ k: 'blk' }, { k: 'c', c: 1, n: 36 }], cd: { n: 4, t: 12 }, blk: ['00000000', '00000000', '03000030', '00000000', '00000000', '03000030', '00000000', '00000000'] },
    // 50: finale on the rounded board: items, a double-core jelly and chains
    { m: 32, col: 5, g: [{ k: 'item', n: 3 }, { k: 'jelly' }, { k: 'lock' }], itemsStart: 2, shape: SH_CORNERS, jelly: ['00000000', '00000000', '00111100', '01122110', '01122110', '00111100', '00000000', '00000000'], lock: ['00000000', '00100100', '00000000', '00000000', '00000000', '00000000', '00100100', '00000000'] }
  );
  if (typeof module !== 'undefined' && module.exports) module.exports = LEVELS;
  root.M3L = LEVELS;
})(typeof window !== 'undefined' ? window : globalThis);
