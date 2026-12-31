/* Canvas renderer and effects for the match-3 board: jelly gems with faces, tweens, particles, beams, rings, shake. */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const PAL = [
    { hi: '#ff9fae', mid: '#ff4d6d', lo: '#c01f48', rim: '#ffd0d8' },
    { hi: '#94ccff', mid: '#3d8bff', lo: '#1f52c4', rim: '#d0e6ff' },
    { hi: '#92f2b8', mid: '#2fcf7d', lo: '#13905a', rim: '#d2ffe6' },
    { hi: '#ffe88f', mid: '#ffc21f', lo: '#df8700', rim: '#fff3c6' },
    { hi: '#dcabff', mid: '#a15cf0', lo: '#6a2fc4', rim: '#efd8ff' }
  ];
  const RAINBOW = ['#ff5d73', '#ffd24a', '#4fd18b', '#4aa3ff', '#b57bff'];
  const FACE = [{ dy: 0.05, s: 1 }, { dy: 0.1, s: 0.88 }, { dy: 0.3, s: 0.74 }, { dy: 0.02, s: 1 }, { dy: 0.06, s: 0.8 }];

  const ease = {
    linear: (t) => t,
    outQuad: (t) => 1 - (1 - t) * (1 - t),
    inQuad: (t) => t * t,
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    inOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    outBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    inBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return c3 * t * t * t - c1 * t * t; }
  };

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function poly(ctx, pts, r) {
    const n = pts.length;
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    ctx.beginPath();
    const m0 = mid(pts[n - 1], pts[0]);
    ctx.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) {
      const m = mid(pts[i], pts[(i + 1) % n]);
      ctx.arcTo(pts[i][0], pts[i][1], m[0], m[1], r);
    }
    ctx.closePath();
  }
  function gemPath(ctx, type, R) {
    switch (type) {
      case 0: ctx.beginPath(); ctx.ellipse(0, R * 0.02, R * 1.0, R * 0.94, 0, 0, TAU); break;
      case 1: poly(ctx, [[0, -R * 1.1], [R * 1.0, 0], [0, R * 1.04], [-R * 1.0, 0]], R * 0.36); break;
      case 2: poly(ctx, [[0, -R * 1.04], [R * 1.04, R * 0.84], [-R * 1.04, R * 0.84]], R * 0.3); break;
      case 3: poly(ctx, [[-R * 0.88, -R * 0.88], [R * 0.88, -R * 0.88], [R * 0.88, R * 0.88], [-R * 0.88, R * 0.88]], R * 0.44); break;
      default: {
        const pts = [];
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          const rad = i % 2 ? R * 0.58 : R * 1.1;
          pts.push([Math.cos(a) * rad, Math.sin(a) * rad + R * 0.04]);
        }
        poly(ctx, pts, R * 0.09);
      }
    }
  }
  function drawFace(ctx, R, mode, type) {
    const f = FACE[type] || FACE[0];
    const dark = '#3b1d33';
    ctx.save();
    ctx.translate(0, R * f.dy);
    ctx.scale(f.s, f.s);
    const ex = R * 0.3, ey = -R * 0.04;
    ctx.fillStyle = 'rgba(255,110,150,.35)';
    [-1, 1].forEach((s) => { ctx.beginPath(); ctx.ellipse(s * R * 0.52, R * 0.22, R * 0.13, R * 0.075, 0, 0, TAU); ctx.fill(); });
    if (mode === 0) {
      ctx.fillStyle = dark;
      [-1, 1].forEach((s) => { ctx.beginPath(); ctx.ellipse(s * ex, ey, R * 0.1, R * 0.14, 0, 0, TAU); ctx.fill(); });
      ctx.fillStyle = '#fff';
      [-1, 1].forEach((s) => { ctx.beginPath(); ctx.arc(s * ex + R * 0.035, ey - R * 0.05, R * 0.04, 0, TAU); ctx.fill(); });
      ctx.strokeStyle = dark; ctx.lineWidth = R * 0.065; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, R * 0.1, R * 0.16, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke();
    } else {
      ctx.strokeStyle = dark; ctx.lineWidth = R * 0.075; ctx.lineCap = 'round';
      [-1, 1].forEach((s) => { ctx.beginPath(); ctx.arc(s * ex, ey + R * 0.07, R * 0.1, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); });
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.arc(0, R * 0.1, R * 0.17, 0, Math.PI); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff7a98';
      ctx.beginPath(); ctx.ellipse(0, R * 0.25, R * 0.09, R * 0.05, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }


  /* ---------- obstacle drawings (shared by the board and the goal icons) ---------- */
  const BLK_COL = [null, { hi: '#f3c98f', mid: '#d9953f', lo: '#a2631f' }, { hi: '#ffb27a', mid: '#f0713a', lo: '#b8441a' }, { hi: '#ff9aa8', mid: '#e0475f', lo: '#a22040' }, { hi: '#d0a6ff', mid: '#9456e0', lo: '#62309e' }];
  function drawBlock(ctx, R, layers, cell, cheap, orig) {
    const P = BLK_COL[Math.max(1, Math.min(4, layers))];
    const h = R * 0.98;
    ctx.save();
    ctx.shadowColor = 'rgba(10,20,60,.4)'; ctx.shadowBlur = cheap ? 0 : cell * 0.08; ctx.shadowOffsetY = cell * 0.05;
    const g = ctx.createLinearGradient(0, -h, 0, h);
    g.addColorStop(0, P.hi); g.addColorStop(0.45, P.mid); g.addColorStop(1, P.lo);
    ctx.fillStyle = g; rr(ctx, -h, -h, h * 2, h * 2, h * 0.28); ctx.fill();
    ctx.restore();
    ctx.save();
    rr(ctx, -h, -h, h * 2, h * 2, h * 0.28); ctx.clip();
    // ribbon
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.fillRect(-h * 0.14, -h, h * 0.28, h * 2); ctx.fillRect(-h, -h * 0.14, h * 2, h * 0.28);
    ctx.fillStyle = 'rgba(0,0,0,.12)';
    ctx.fillRect(h * 0.14, -h, h * 0.06, h * 2); ctx.fillRect(-h, h * 0.14, h * 2, h * 0.06);
    // gloss
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-h * 0.45, -h * 0.62, h * 0.34, h * 0.13, -0.5, 0, TAU); ctx.fill();
    // extra layers show as inner frames
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = h * 0.07;
    for (let i = 1; i < layers; i++) { const k = h * (1 - 0.2 * i); rr(ctx, -k, -k, k * 2, k * 2, k * 0.25); ctx.stroke(); }
    ctx.restore();
    if (orig > layers) {
      ctx.save(); rr(ctx, -h, -h, h * 2, h * 2, h * 0.28); ctx.clip(); ctx.translate(-h, -h);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      crackPath(ctx, h * 2, 7); ctx.strokeStyle = 'rgba(50,20,10,.9)'; ctx.lineWidth = Math.max(1.5, cell * 0.045); ctx.stroke();
      ctx.translate(cell * 0.02, cell * 0.015); crackPath(ctx, h * 2, 7); ctx.strokeStyle = 'rgba(255,235,200,.7)'; ctx.lineWidth = Math.max(1, cell * 0.02); ctx.stroke(); ctx.restore();
    }
    ctx.lineWidth = cell * 0.026; ctx.strokeStyle = 'rgba(60,20,20,.4)'; rr(ctx, -h, -h, h * 2, h * 2, h * 0.28); ctx.stroke();
    // bow
    ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(60,20,20,.35)'; ctx.lineWidth = cell * 0.02;
    [-1, 1].forEach((k) => { ctx.beginPath(); ctx.ellipse(k * h * 0.2, -h * 0.02, h * 0.22, h * 0.13, k * -0.5, 0, TAU); ctx.fill(); ctx.stroke(); });
    ctx.beginPath(); ctx.arc(0, -h * 0.02, h * 0.1, 0, TAU); ctx.fill(); ctx.stroke();
    if (layers > 1) {
      const bx = h * 0.62, by = h * 0.62, br = h * 0.36;
      ctx.fillStyle = '#2b2d42'; ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.fill();
      ctx.lineWidth = cell * 0.02; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '800 ' + Math.round(br * 1.35) + 'px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(layers), bx, by + br * 0.06);
    }
  }
  function drawItem(ctx, R, cell, t) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 4);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.28 + pulse * 0.2;
    const gl = ctx.createRadialGradient(0, 0, R * 0.2, 0, 0, R * 1.5); gl.addColorStop(0, '#ffe9a0'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, 0, R * 1.5, 0, TAU); ctx.fill(); ctx.restore();
    // stems and leaf
    ctx.strokeStyle = '#3f8f3a'; ctx.lineWidth = R * 0.1; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-R * 0.42, R * 0.08); ctx.quadraticCurveTo(-R * 0.3, -R * 0.7, R * 0.08, -R * 0.92); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(R * 0.42, R * 0.2); ctx.quadraticCurveTo(R * 0.4, -R * 0.6, R * 0.08, -R * 0.92); ctx.stroke();
    ctx.fillStyle = '#58b84f'; ctx.beginPath(); ctx.ellipse(R * 0.32, -R * 0.9, R * 0.3, R * 0.14, -0.35, 0, TAU); ctx.fill();
    [[-0.42, 0.2], [0.42, 0.32]].forEach(([x, y]) => {
      const g = ctx.createRadialGradient(x * R - R * 0.14, y * R - R * 0.16, R * 0.05, x * R, y * R, R * 0.5);
      g.addColorStop(0, '#ff9fae'); g.addColorStop(0.5, '#ff3f5f'); g.addColorStop(1, '#a8153a');
      ctx.fillStyle = g; ctx.shadowColor = 'rgba(10,20,60,.35)'; ctx.shadowBlur = cell * 0.05; ctx.shadowOffsetY = cell * 0.03;
      ctx.beginPath(); ctx.arc(x * R, y * R, R * 0.5, 0, TAU); ctx.fill(); ctx.shadowColor = 'transparent';
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(x * R - R * 0.17, y * R - R * 0.2, R * 0.13, R * 0.07, -0.6, 0, TAU); ctx.fill();
    });
  }
  function drawSlime(ctx, R, t, ph, cell) {
    ctx.save();
    const pts = [];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, w = 1 + 0.07 * Math.sin(t * 2.4 + i * 1.7 + ph) + (i % 2 ? 0.05 : -0.02); pts.push([Math.cos(a) * R * 1.0 * w, Math.sin(a) * R * 0.94 * w]); }
    poly(ctx, pts, R * 0.5);
    const g = ctx.createLinearGradient(0, -R, 0, R); g.addColorStop(0, '#b8f58a'); g.addColorStop(0.5, '#62c93f'); g.addColorStop(1, '#2c8a2c');
    ctx.shadowColor = 'rgba(10,40,10,.45)'; ctx.shadowBlur = cell * 0.08; ctx.shadowOffsetY = cell * 0.05;
    ctx.fillStyle = g; ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.lineWidth = cell * 0.026; ctx.strokeStyle = 'rgba(10,60,20,.45)'; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(-R * 0.35, -R * 0.55, R * 0.3, R * 0.12, -0.5, 0, TAU); ctx.fill();
    // bubbles
    ctx.fillStyle = 'rgba(255,255,255,.35)'; [[0.45, -0.25, 0.1], [0.2, 0.55, 0.07]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x * R, y * R, r * R, 0, TAU); ctx.fill(); });
    // grumpy eyes
    ctx.fillStyle = '#fff'; [-1, 1].forEach((k) => { ctx.beginPath(); ctx.ellipse(k * R * 0.3, -R * 0.02, R * 0.17, R * 0.2, 0, 0, TAU); ctx.fill(); });
    ctx.fillStyle = '#1b3a1b'; [-1, 1].forEach((k) => { ctx.beginPath(); ctx.arc(k * R * 0.3 + R * 0.03, R * 0.04, R * 0.08, 0, TAU); ctx.fill(); });
    ctx.strokeStyle = '#1b3a1b'; ctx.lineWidth = R * 0.07; ctx.lineCap = 'round';
    [-1, 1].forEach((k) => { ctx.beginPath(); ctx.moveTo(k * R * 0.5, -R * 0.34); ctx.lineTo(k * R * 0.14, -R * 0.22); ctx.stroke(); });
    ctx.beginPath(); ctx.arc(0, R * 0.62, R * 0.2, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.restore();
  }
  function drawChain(ctx, R, layers, cell) {
    ctx.save();
    const gold = layers > 1;
    const bars = [[-0.72, -0.72, 0.72, 0.72], [0.72, -0.72, -0.72, 0.72]];
    bars.forEach(([x1, y1, x2, y2]) => {
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(30,30,40,.55)'; ctx.lineWidth = R * (gold ? 0.36 : 0.3); ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(x1 * R, y1 * R); ctx.lineTo(x2 * R, y2 * R); ctx.stroke();
      ctx.strokeStyle = gold ? '#ffd45a' : '#d5dbe6'; ctx.lineWidth = R * (gold ? 0.26 : 0.2); ctx.setLineDash([R * 0.3, R * 0.12]);
      ctx.beginPath(); ctx.moveTo(x1 * R, y1 * R); ctx.lineTo(x2 * R, y2 * R); ctx.stroke();
    });
    ctx.setLineDash([]);
    // padlock
    ctx.fillStyle = gold ? '#d9972a' : '#8a93a6'; ctx.strokeStyle = 'rgba(20,20,30,.7)'; ctx.lineWidth = cell * 0.025;
    rr(ctx, -R * 0.26, -R * 0.12, R * 0.52, R * 0.42, R * 0.08); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -R * 0.12, R * 0.17, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(0, R * 0.1, R * 0.06, 0, TAU); ctx.fill();
    if (layers > 1) { ctx.fillStyle = '#fff'; ctx.font = '800 ' + Math.round(R * 0.38) + 'px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(layers), R * 0.62, R * 0.6); }
    ctx.restore();
  }
  function drawCd(ctx, R, n, t, cell) {
    const bx = R * 0.62, by = R * 0.62, br = R * 0.46;
    const hot = n <= 3, pulse = 0.5 + 0.5 * Math.sin(t * (hot ? 10 : 3));
    ctx.save();
    if (hot) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.25 + 0.35 * pulse; ctx.fillStyle = '#ff3b3b'; ctx.beginPath(); ctx.arc(bx, by, br * 1.7, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    ctx.fillStyle = hot ? '#b3122b' : '#2b2d42'; ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = cell * 0.05;
    ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.lineWidth = cell * 0.03; ctx.strokeStyle = '#fff'; ctx.stroke();
    // fuse
    ctx.strokeStyle = '#d9b36a'; ctx.lineWidth = cell * 0.035; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx + br * 0.5, by - br * 0.86); ctx.quadraticCurveTo(bx + br * 0.9, by - br * 1.3, bx + br * 1.2, by - br * 1.1); ctx.stroke();
    ctx.fillStyle = 'rgba(255,190,60,' + (0.6 + 0.4 * pulse) + ')'; ctx.beginPath(); ctx.arc(bx + br * 1.2, by - br * 1.1, br * 0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '800 ' + Math.round(br * 1.25) + 'px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(n), bx, by + br * 0.06);
    ctx.restore();
  }
  // cracks are fixed per cell so they do not flicker
  function crackPath(ctx, w, seed) {
    const r = (k) => { const s = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
    const a = r(1) * 0.6 + 0.2;
    const pts = [[w * a, 0], [w * (a + 0.12 * (r(2) - 0.5)), w * 0.22], [w * (0.5 + 0.25 * (r(3) - 0.5)), w * 0.45], [w * (0.45 + 0.3 * (r(4) - 0.5)), w * 0.7], [w * (0.3 + 0.5 * r(5)), w]];
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    const m = pts[2];
    ctx.moveTo(m[0], m[1]); ctx.lineTo(w * (r(6) > 0.5 ? 0.95 : 0.05), w * (0.35 + 0.2 * r(7)));
    ctx.moveTo(pts[3][0], pts[3][1]); ctx.lineTo(w * (r(8) > 0.5 ? 0.9 : 0.1), w * (0.75 + 0.15 * r(9)));
  }
  // pass 0 = tint under the piece, pass 1 = glass wrapping drawn over the piece (the piece stays visible through it)
  function drawJellyCell(ctx, x, y, cell, layers, t, orig, pass, seed) {
    const pad = cell * 0.04, w = cell - pad * 2, cracked = orig > layers;
    ctx.save();
    ctx.translate(x + pad, y + pad);
    if (!pass) {
      rr(ctx, 0, 0, w, w, cell * 0.18);
      const g = ctx.createLinearGradient(0, 0, 0, w);
      if (layers > 1) { g.addColorStop(0, 'rgba(150,235,255,.55)'); g.addColorStop(1, 'rgba(70,170,230,.5)'); }
      else { g.addColorStop(0, 'rgba(190,245,255,.38)'); g.addColorStop(1, 'rgba(120,205,240,.32)'); }
      ctx.fillStyle = g; ctx.fill();
      ctx.restore(); return;
    }
    rr(ctx, 0, 0, w, w, cell * 0.18);
    ctx.save(); ctx.clip();
    // frosted film
    ctx.fillStyle = layers > 1 ? 'rgba(215,245,255,.24)' : 'rgba(215,245,255,.12)'; ctx.fillRect(0, 0, w, w);
    // diagonal sheen
    const sg = ctx.createLinearGradient(0, 0, w, w); sg.addColorStop(0, 'rgba(255,255,255,.5)'); sg.addColorStop(0.28, 'rgba(255,255,255,0)'); sg.addColorStop(0.7, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(255,255,255,.22)');
    ctx.fillStyle = sg; ctx.fillRect(0, 0, w, w);
    if (cracked) {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      crackPath(ctx, w, seed); ctx.strokeStyle = 'rgba(30,80,130,.85)'; ctx.lineWidth = Math.max(1.5, cell * 0.04); ctx.stroke();
      ctx.save(); ctx.translate(cell * 0.025, cell * 0.02); crackPath(ctx, w, seed); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = Math.max(1, cell * 0.022); ctx.stroke(); ctx.restore();
    }
    ctx.restore();
    // outer rim (thicker for two layers) + an inner rim that shows the second layer
    rr(ctx, 0, 0, w, w, cell * 0.18);
    ctx.lineWidth = cell * (layers > 1 ? 0.07 : 0.04); ctx.strokeStyle = layers > 1 ? 'rgba(240,253,255,.97)' : 'rgba(235,252,255,.75)'; ctx.stroke();
    if (layers > 1) { const k = cell * 0.1; rr(ctx, k, k, w - k * 2, w - k * 2, cell * 0.12); ctx.lineWidth = cell * 0.028; ctx.strokeStyle = 'rgba(200,240,255,.7)'; ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(w * 0.3, w * 0.13, w * 0.2, w * 0.05, -0.2, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // small round icon for the goal chips
  // picture pieces (the 'mine' skin): loaded once, drawn instead of the vector gems when ready
  const SKIN_IMG = []; let skinReady = false; const skinWait = [];
  const SP_IMG = {}; let spReady = false;
  // obstacle pictures: chocolate (whole / cracked), conveyor belt tile, portal ring (grey, tinted per pair)
  const OB_IMG = {};
  const PORTAL_COL = ['#ff8a3d', '#3dc7ff', '#c06bff', '#5be36b'];
  const portalTint = {}; // one small canvas per colour, made once
  function portalPic(i) {
    const col = PORTAL_COL[i % PORTAL_COL.length];
    if (portalTint[col]) return portalTint[col];
    const im = OB_IMG.portal; if (!im || !im.complete || !im.naturalWidth) return null;
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const c = cv.getContext('2d');
    c.drawImage(im, 0, 0, 128, 128);
    c.globalCompositeOperation = 'multiply'; c.fillStyle = col; c.fillRect(0, 0, 128, 128);
    c.globalCompositeOperation = 'destination-in'; c.drawImage(im, 0, 0, 128, 128);
    return (portalTint[col] = cv);
  }
  // errors inside the animation loop are kept (for checking) instead of freezing the board
  const fxErr = (e) => { try { const l = (window.__fxErrs = window.__fxErrs || []); if (l.length < 30) { l.push(String(e && (e.stack || e.message) || e)); console.error('[fx]', e); } } catch (x) {} };
  function loadSkinImgs(base, cb) {
    if (skinReady) { if (cb) cb(); return; }
    if (cb) skinWait.push(cb);
    if (SKIN_IMG.length) return;
    for (let t = 0; t < 5; t++) {
      const im = new Image();
      im.onload = () => { if (SKIN_IMG.every((i) => i.complete && i.naturalWidth)) { skinReady = true; skinWait.splice(0).forEach((f) => f()); } };
      im.src = base + 'piece' + t + '.webp?v=1';
      SKIN_IMG.push(im);
    }
    // the signature special-piece stickers (line clearers, bomb, rocket, rainbow orb), drawn over the pieces
    for (const k of ['choc2', 'choc1', 'belt', 'portal']) { const im = new Image(); im.src = base + k + '.webp?v=1'; OB_IMG[k] = im; }
    for (const k of ['row', 'col', 'bomb', 'plane', 'rainbow']) {
      const im = new Image(); im.onload = () => { if (Object.values(SP_IMG).every((i) => i.complete && i.naturalWidth)) spReady = true; };
      im.src = base + 'sp_' + k + '.webp?v=1'; SP_IMG[k] = im;
    }
  }
  function drawChoc(ctx, R, cell, layers, orig) {
    const im = layers < orig ? OB_IMG.choc1 : OB_IMG.choc2, S = cell * 0.98;
    if (im && im.complete && im.naturalWidth) { ctx.drawImage(im, -S / 2, -S / 2, S, S); return; }
    ctx.fillStyle = '#7b4426'; rr(ctx, -R, -R, R * 2, R * 2, R * 0.3); ctx.fill();
  }
  function makeIcon(kind, px, skinCell) {
    const cv = document.createElement('canvas'); cv.width = cv.height = px;
    const c = cv.getContext('2d'); c.translate(px / 2, px / 2);
    const cell = px * 1.5, R = px * 0.36;
    if (kind === 'blk') drawBlock(c, R, 1, cell, true);
    else if (kind === 'item') drawItem(c, R, cell, 0);
    else if (kind === 'slime') drawSlime(c, R, 0, 0, cell);
    else if (kind === 'choc') drawChoc(c, R, px * 1.1, 2, 2);
    else if (kind === 'lock') { c.fillStyle = '#6b7280'; c.beginPath(); c.arc(0, 0, R * 1.0, 0, TAU); c.fill(); drawChain(c, R, 1, cell); }
    else if (kind === 'jelly') { c.translate(-px / 2, -px / 2); drawJellyCell(c, 0, 0, px, 2, 0, 2, 0, 1); drawJellyCell(c, 0, 0, px, 2, 0, 2, 1, 1); }
    return cv;
  }

  class Stage {
    constructor(canvas) {
      this.cv = canvas;
      this.ctx = canvas.getContext('2d');
      this.rows = 8; this.cols = 8;
      this.sprites = new Map();
      this.parts = []; this.fxs = []; this.anims = []; this.timers = [];
      this.time = 0; this.cell = 44; this.pad = 30; this.dpr = 1;
      this.shakeAmp = 0; this.shakeT = 0; this.shakeDur = 0;
      this.onShake = null; this.onFrame = null;
      this.reduce = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
      this.running = false; this.cache = []; this.skin = 'jelly'; this.cheap = false; this.board = null; this.jv = null;
    }

    /* ---------- layout ---------- */
    resize(cell, force) {
      // iPhone Safari caps the memory all canvases may use and frees old ones late: past the cap new canvases
      // draw blank (pieces vanish) and the page is killed. So nothing is reallocated when nothing changed,
      // and replaced canvases are emptied at once.
      const dpr = Math.min(2, root.devicePixelRatio || 1);
      const key = cell + '|' + dpr + '|' + this.skin + '|' + skinReady;
      if (!force && key === this.cacheKey && this.cache.length) return;
      this.cacheKey = key;
      this.cell = cell;
      this.pad = Math.round(cell * 0.9);
      this.dpr = dpr;
      const size = cell * this.cols + this.pad * 2;
      this.size = size;
      this.cv.style.width = size + 'px';
      this.cv.style.height = size + 'px';
      const pw = Math.round(size * this.dpr);
      if (this.cv.width !== pw || this.cv.height !== pw) { this.cv.width = pw; this.cv.height = pw; }
      this.cache.forEach((row) => row.forEach((c) => { c.width = c.height = 0; }));
      this.cache = [];
      for (let t = 0; t < 5; t++) this.cache.push([this.renderGem(t, 0), this.renderGem(t, 1), this.renderGem(t, 2)]);
      this.icons = {};
      this.sprites.forEach((s) => { if (!s.busy) { s.x = (s.c + 0.5) * cell; s.y = (s.r + 0.5) * cell; } });
    }
    renderGem(type, face) {
      const cell = this.cell, dpr = this.dpr, W = cell * 1.3;
      const cv = document.createElement('canvas');
      cv.width = cv.height = Math.ceil(W * dpr);
      const c = cv.getContext('2d');
      c.scale(dpr, dpr);
      c.translate(W / 2, W / 2);
      if (this.skin === 'mine' && skinReady) {
        const S = cell * 1.02 * (face === 1 ? 1.07 : 1);
        c.save(); c.shadowColor = 'rgba(10,20,60,.35)'; c.shadowBlur = cell * 0.08; c.shadowOffsetY = cell * 0.04;
        c.drawImage(SKIN_IMG[type], -S / 2, -S / 2, S, S); c.restore();
        if (face === 1) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.16; c.drawImage(SKIN_IMG[type], -S / 2, -S / 2, S, S); c.restore(); }
        return cv;
      }
      const R = cell * 0.44;
      let P = PAL[type];
      if (this.skin === 'pastel') { const mixc = (hex) => { const n = parseInt(hex.slice(1), 16), m = (v) => Math.round(v + (255 - v) * 0.38); return 'rgb(' + m(n >> 16) + ',' + m((n >> 8) & 255) + ',' + m(n & 255) + ')'; }; P = { hi: mixc(P.hi), mid: mixc(P.mid), lo: mixc(P.lo), rim: '#fff' }; }
      c.save();
      c.shadowColor = 'rgba(10,20,60,.38)'; c.shadowBlur = cell * 0.09; c.shadowOffsetY = cell * 0.05;
      const g = c.createLinearGradient(0, -R, 0, R);
      g.addColorStop(0, P.hi); g.addColorStop(0.42, P.mid); g.addColorStop(1, P.lo);
      c.fillStyle = g; gemPath(c, type, R); c.fill();
      c.restore();
      c.save();
      gemPath(c, type, R); c.clip();
      const sh = c.createLinearGradient(0, -R * 0.1, 0, R);
      sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(50,0,50,.3)');
      c.fillStyle = sh; c.fillRect(-R * 1.3, -R * 1.3, R * 2.6, R * 2.6);
      c.globalAlpha = 0.4; c.lineWidth = R * 0.24; c.strokeStyle = P.rim; gemPath(c, type, R); c.stroke(); c.globalAlpha = 1;
      c.save(); c.rotate(-0.5); c.translate(-R * 0.18, -R * 0.55);
      c.fillStyle = 'rgba(255,255,255,.66)'; c.beginPath(); c.ellipse(0, 0, R * 0.36, R * 0.16, 0, 0, TAU); c.fill();
      c.restore();
      c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(-R * 0.62, -R * 0.1, R * 0.06, 0, TAU); c.fill();
      c.restore();
      if (this.skin === 'crystal') {
        c.save(); gemPath(c, type, R); c.clip();
        c.strokeStyle = 'rgba(255,255,255,.34)'; c.lineWidth = cell * 0.022; c.lineJoin = 'round';
        for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + 0.3; c.beginPath(); c.moveTo(Math.cos(a) * R * 0.32, Math.sin(a) * R * 0.32); c.lineTo(Math.cos(a) * R * 1.3, Math.sin(a) * R * 1.3); c.stroke(); }
        c.beginPath(); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + 0.3; c.lineTo(Math.cos(a) * R * 0.32, Math.sin(a) * R * 0.32); } c.closePath(); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.moveTo(0, -R * 1.2); c.lineTo(R * 0.5, -R * 0.2); c.lineTo(-R * 0.5, -R * 0.2); c.closePath(); c.fill();
        c.restore();
      }
      gemPath(c, type, R); c.lineWidth = cell * 0.026; c.strokeStyle = this.skin === 'crystal' ? 'rgba(255,255,255,.55)' : 'rgba(60,10,50,.3)'; c.stroke();
      if (face < 2 && this.skin !== 'crystal') drawFace(c, R, face, type);
      return cv;
    }

    /* ---------- time ---------- */
    start() {
      if (this.running) return;
      this.running = true;
      let last = performance.now();
      const loop = (now) => {
        if (!this.running) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        requestAnimationFrame(loop); // schedule first: one bad frame must never stop the game
        try { this.update(dt); } catch (e) { fxErr(e); }
        try { this.draw(); } catch (e) { fxErr(e); this.resetCtx(); }
      };
      requestAnimationFrame(loop);
    }
    stop() { this.running = false; }
    resetCtx() { const c = this.ctx; if (c.reset) { try { c.reset(); return; } catch (e) {} } const w = this.cv.width; this.cv.width = 0; this.cv.width = w; }
    // a goal or obstacle icon as an <img>, made once per kind and board size (images do not count against the canvas cap)
    iconImg(kind) {
      this.icons = this.icons || {};
      const k = kind;
      if (!this.icons[k]) {
        let cv;
        if (typeof kind === 'number') { cv = document.createElement('canvas'); cv.width = cv.height = 56; const src = this.cache[kind] && this.cache[kind][0]; if (src) cv.getContext('2d').drawImage(src, 0, 0, 56, 56); }
        else cv = makeIcon(kind, 56);
        try { this.icons[k] = cv.toDataURL('image/png'); } catch (e) { this.icons[k] = ''; }
        cv.width = cv.height = 0;
      }
      const im = new Image(); im.src = this.icons[k]; im.width = im.height = 56; im.style.cssText = 'width:100%;height:100%'; im.alt = ''; return im;
    }
    wait(ms) { return new Promise((res) => this.timers.push({ t: ms / 1000, fn: res })); }
    after(ms, fn) { this.timers.push({ t: ms / 1000, fn }); }
    animate(dur, delay, fn, done) { this.anims.push({ t: -delay / 1000, dur: Math.max(0.001, dur), fn, done }); }
    tween(obj, to, durMs, ez = 'outQuad', delayMs = 0) {
      return new Promise((res) => {
        const from = {};
        let init = false;
        this.animate(durMs / 1000, delayMs, (p) => {
          if (!init) { init = true; for (const k in to) from[k] = obj[k]; }
          const e = (ease[ez] || ease.linear)(p);
          for (const k in to) obj[k] = from[k] + (to[k] - from[k]) * e;
        }, () => { for (const k in to) obj[k] = to[k]; res(); });
      });
    }
    update(dt) {
      const raw = dt; dt *= this.speed || 1; // speed: the game can run every animation faster
      this.time += dt;
      for (let i = this.timers.length - 1; i >= 0; i--) {
        const t = this.timers[i];
        t.t -= dt;
        if (t.t <= 0) { this.timers.splice(i, 1); try { t.fn(); } catch (e) { fxErr(e); } }
      }
      const done = [];
      for (let i = this.anims.length - 1; i >= 0; i--) {
        const a = this.anims[i];
        a.t += dt;
        if (a.t < 0) continue;
        let p = Math.min(1, a.t / a.dur);
        try { a.fn(p); } catch (e) { fxErr(e); p = 1; } // a broken animation ends at once, so nothing waits on it forever
        if (p >= 1) { this.anims.splice(i, 1); if (a.done) done.push(a.done); }
      }
      done.forEach((f) => { try { f(); } catch (e) { fxErr(e); } });
      for (let i = this.fxs.length - 1; i >= 0; i--) { const f = this.fxs[i]; f.t += dt; if (f.t >= f.life) this.fxs.splice(i, 1); }
      const g = this.cell * 30;
      for (let i = this.parts.length - 1; i >= 0; i--) {
        const p = this.parts[i];
        p.life -= dt;
        if (p.life <= 0) { this.parts.splice(i, 1); continue; }
        p.vy += (p.g === undefined ? g : p.g) * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      }
      if (this.shakeT < this.shakeDur) {
        this.shakeT += dt;
        const k = 1 - this.shakeT / this.shakeDur;
        const a = this.shakeAmp * k * k;
        if (this.onShake) this.onShake((Math.random() * 2 - 1) * a, (Math.random() * 2 - 1) * a);
        if (this.shakeT >= this.shakeDur && this.onShake) this.onShake(0, 0);
      }
      if (this.onFrame) this.onFrame(raw);
    }
    setSkin(name) { if (this.skin === name) return; this.skin = name; if (this.cell) this.resize(this.cell, true); }
    // finish every running animation at once (used when a level is restarted)
    flush() {
      const a = this.anims; this.anims = [];
      a.forEach((x) => { try { x.fn(1); } catch (e) { fxErr(e); } try { if (x.done) x.done(); } catch (e) { fxErr(e); } });
      const t = this.timers; this.timers = [];
      t.forEach((x) => { try { x.fn(); } catch (e) { fxErr(e); } });
    }

    /* ---------- sprites ---------- */
    reset() {
      this.flush();
      this.sprites.clear(); this.parts = []; this.fxs = [];
    }
    add(p, r, c, fromRow) {
      const s = { p, id: p.id, t: p.t, s: p.s, r, c, x: (c + 0.5) * this.cell, y: ((fromRow === undefined ? r : fromRow) + 0.5) * this.cell, sx: 1, sy: 1, rot: 0, a: 1, z: 0, ph: Math.random() * TAU, face: 0, sel: false, hint: false, gone: false, busy: false };
      s.vblk = p.blk || 0; s.vblk0 = p.blk0 || 0; s.vlock = p.lock || 0; s.vcd = p.cd || 0;
      this.sprites.set(p.id, s);
      return s;
    }
    // obstacle state shown on the sprite follows the piece when the game says so (after the animation delay)
    sync(p) { const s = p && this.get(p); if (s) { s.vblk = p.blk || 0; s.vblk0 = p.blk0 || 0; s.vlock = p.lock || 0; s.vcd = p.cd || 0; } }
    setBoard(b) { this.board = b; this.jv = b && b.jelly ? b.jelly.map((row) => row.slice()) : null; this.jv0 = b && b.jelly ? b.jelly.map((row) => row.slice()) : null; }
    setJelly(r, c, v) { if (this.jv) this.jv[r][c] = v; }
    hit(p, delayMs = 0) {
      this.after(delayMs, () => {
        const s = this.get(p); if (!s) return;
        this.sync(p);
        this.animate(0.32, 0, (k) => { s.rot = Math.sin(k * Math.PI * 5) * 0.2 * (1 - k); const q = 1 + 0.16 * Math.sin(k * Math.PI); s.sx = q; s.sy = q; }, () => { s.rot = 0; s.sx = 1; s.sy = 1; });
        this.sparks(s.x, s.y, 8, 0.9); this.ring(s.x, s.y, this.cell * 0.2, this.cell * 0.9, '#ffffff', 0.35, 4);
      });
    }
    appear(p, delayMs = 0) {
      const s = this.get(p); if (!s) return Promise.resolve();
      s.sx = s.sy = 0.05;
      return this.tween(s, { sx: 1, sy: 1 }, 320, 'outBack', delayMs);
    }
    get(p) { return p ? this.sprites.get(p.id) : undefined; } // empty cells (holes in shaped boards) have no sprite
    center(r, c) { return [(c + 0.5) * this.cell, (r + 0.5) * this.cell]; }
    moveTo(p, r, c, ms = 170) {
      const s = this.get(p); if (!s) return Promise.resolve();
      s.r = r; s.c = c; s.z = 1;
      const x = (c + 0.5) * this.cell, y = (r + 0.5) * this.cell;
      return Promise.all([this.tween(s, { x, y }, ms, 'outCubic')]).then(() => { s.z = 0; });
    }
    wiggle(p) {
      const s = this.get(p); if (!s) return;
      this.animate(0.3, 0, (k) => { s.rot = Math.sin(k * Math.PI * 4) * 0.22 * (1 - k); }, () => { s.rot = 0; });
    }
    setSel(p, on) { const s = p && this.get(p); if (s) { s.sel = on; s.face = on ? 1 : 0; } }
    setHint(ps, on) { ps.forEach((p) => { const s = this.get(p); if (s) s.hint = on; }); }
    fall(p, toR, delayMs = 0) {
      const s = this.get(p);
      if (!s) return Promise.resolve();
      s.r = toR; s.busy = true;
      const y0 = s.y, y1 = (toR + 0.5) * this.cell, dist = y1 - y0;
      if (Math.abs(dist) < 1) { s.busy = false; return Promise.resolve(); }
      const dur = Math.sqrt((2 * Math.abs(dist)) / (this.cell * 85));
      return new Promise((res) => {
        this.animate(dur, delayMs, (k) => { s.y = y0 + dist * k * k; }, () => {
          s.y = y1; s.busy = false;
          this.squash(s, Math.min(1, 0.25 + Math.abs(dist) / this.cell / 5));
          res();
        });
      });
    }
    squash(s, amp) {
      this.animate(0.34, 0, (k) => {
        const w = Math.exp(-5.5 * k) * Math.cos(k * 14) * 0.22 * amp;
        s.sy = 1 - w; s.sx = 1 + w * 0.9;
      }, () => { s.sx = 1; s.sy = 1; });
    }
    pop(p, delayMs = 0) {
      const s = this.get(p);
      if (!s) return Promise.resolve();
      return new Promise((res) => {
        this.after(delayMs, () => {
          s.face = 1; s.gone = true; s.z = 2;
          this.tween(s, { sx: 1.28, sy: 1.28 }, 90, 'outQuad').then(() => {
            this.burst(s.x, s.y, s.t === -2 ? ['#f3c98f', '#d9953f', '#fff'] : s.t === -4 ? ['#b8f58a', '#62c93f', '#fff'] : s.t === -5 ? ['#8a4b28', '#c27a45', '#5a2e17'] : s.t === -3 ? ['#ff9fae', '#ff3f5f', '#58b84f'] : (s.s === 'rainbow' || s.t < 0 ? null : s.t), 1);
            return this.tween(s, { sx: 0, sy: 0, a: 0 }, 150, 'inBack');
          }).then(() => { this.sprites.delete(s.id); res(); });
        });
      });
    }
    morph(p, kind) {
      const s = this.get(p); if (!s) return;
      s.s = kind; if (kind === 'rainbow') s.t = -1;
      s.sx = s.sy = 0.4;
      this.tween(s, { sx: 1, sy: 1 }, 380, 'outBack');
      this.ring(s.x, s.y, this.cell * 0.2, this.cell * 1.1, '#ffffff', 0.4, 4);
      this.sparks(s.x, s.y, 10, 1);
    }

    /* ---------- particles and effects ---------- */
    burst(x, y, type, power) {
      const n = Math.min(Math.max(0, 180 - this.parts.length), this.reduce ? 3 : Math.round(8 * power)), cell = this.cell;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, sp = cell * (1.6 + Math.random() * 3.6) * power;
        const col = Array.isArray(type) ? type[i % type.length] : type === null ? RAINBOW[i % 5] : (i % 3 === 0 ? PAL[type].hi : PAL[type].mid);
        this.parts.push({ k: i % 4 === 0 ? 'drop' : 'shard', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - cell * 2, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 14, life: 0.5 + Math.random() * 0.4, max: 0.9, size: cell * (0.09 + Math.random() * 0.09), col });
      }
    }
    sparks(x, y, n, power) {
      if (this.reduce) n = Math.min(n, 3);
      n = Math.min(n, Math.max(0, 180 - this.parts.length));
      const cell = this.cell;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, sp = cell * (1 + Math.random() * 4) * power;
        this.parts.push({ k: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: cell * 6, rot: 0, vr: 0, life: 0.35 + Math.random() * 0.4, max: 0.75, size: cell * (0.1 + Math.random() * 0.14), col: '#fff6c8' });
      }
    }
    addFx(life, draw, delayMs = 0) { this.fxs.push({ t: -delayMs / 1000, life, draw }); }
    ring(x, y, r0, r1, color, life, lw = 6, delayMs = 0) {
      this.addFx(life, (ctx, p) => {
        const e = ease.outCubic(p), r = r0 + (r1 - r0) * e;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 1 - p; ctx.lineWidth = Math.max(1, lw * (1 - p)); ctx.strokeStyle = color;
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
        ctx.restore();
      }, delayMs);
    }
    flash(color, alpha, life) {
      this.addFx(life, (ctx, p) => {
        ctx.save(); ctx.globalAlpha = alpha * (1 - p) * (1 - p); ctx.fillStyle = color;
        ctx.fillRect(0, 0, this.cols * this.cell, this.rows * this.cell);
        ctx.restore();
      });
    }
    beam(dir, idx, origin, color, delayMs = 0, thick = 1) {
      const cell = this.cell, len = this.cols * cell;
      this.addFx(0.46, (ctx, p) => {
        const reach = ease.outCubic(Math.min(1, p * 2.6)) * len;
        const h = cell * 0.95 * thick * Math.pow(Math.sin(Math.PI * Math.min(1, p * 1.05)), 0.6);
        const c0 = (idx + 0.5) * cell, o = (origin + 0.5) * cell;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        if (dir === 'h') { ctx.translate(0, c0); } else { ctx.translate(c0, 0); ctx.rotate(Math.PI / 2); ctx.translate(0, 0); }
        const x0 = o - reach, x1 = o + reach;
        const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.3, color); g.addColorStop(0.5, '#ffffff'); g.addColorStop(0.7, color); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; if (!this.cheap) { ctx.shadowColor = color; ctx.shadowBlur = cell * 0.5; }
        ctx.globalAlpha = Math.min(1, 1.6 - p * 1.4);
        ctx.fillRect(Math.max(-cell, x0), -h / 2, Math.min(len + cell, x1) - Math.max(-cell, x0), h);
        ctx.restore();
      }, delayMs);
      if (!this.reduce && this.fxs.length < 8) this.after(delayMs, () => {
        for (let i = 0; i < 10; i++) {
          const along = Math.random() * len;
          const [x, y] = dir === 'h' ? [along, (idx + 0.5) * cell] : [(idx + 0.5) * cell, along];
          this.sparks(x, y, 1, 0.5);
        }
      });
    }
    lightning(x1, y1, x2, y2, color, delayMs = 0) {
      const segs = 7, seed = Math.random() * 100, cell = this.cell;
      this.addFx(0.3, (ctx, p) => {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
        ctx.beginPath(); ctx.moveTo(x1, y1);
        for (let i = 1; i < segs; i++) {
          const t = i / segs, j = (Math.sin(seed + i * 12.9 + this.time * 40) * 0.5) * cell * 0.5 * Math.sin(Math.PI * t);
          ctx.lineTo(x1 + dx * t + nx * j, y1 + dy * t + ny * j);
        }
        ctx.lineTo(x2, y2);
        ctx.globalAlpha = 1 - p * 0.8;
        ctx.shadowColor = color; ctx.shadowBlur = this.cheap ? 0 : cell * 0.4; ctx.strokeStyle = color; ctx.lineWidth = cell * 0.2 * (1 - p) + 1; ctx.stroke();
        ctx.shadowBlur = 0; ctx.strokeStyle = '#fff'; ctx.lineWidth = cell * 0.07 * (1 - p) + 0.5; ctx.stroke();
        ctx.restore();
      }, delayMs);
    }
    text(str, x, y, o = {}) {
      const size = o.size || this.cell * 0.9, life = o.life || 0.95, rise = o.rise === undefined ? this.cell * 1.2 : o.rise;
      const c1 = o.color || '#ffe27a', c2 = o.color2 || '#ff9a1f';
      this.addFx(life, (ctx, p) => {
        const sc = p < 0.18 ? ease.outBack(p / 0.18) : 1;
        const a = p > 0.72 ? 1 - (p - 0.72) / 0.28 : 1;
        ctx.save(); ctx.translate(x, y - rise * ease.outQuad(p)); ctx.scale(sc, sc); ctx.globalAlpha = a;
        ctx.rotate(o.tilt || 0);
        ctx.font = '800 ' + size + 'px "Baloo Bhaijaan 2", system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.2; ctx.strokeStyle = 'rgba(40,20,70,.85)'; ctx.strokeText(str, 0, 0);
        const g = ctx.createLinearGradient(0, -size / 2, 0, size / 2); g.addColorStop(0, c1); g.addColorStop(1, c2);
        ctx.fillStyle = g; ctx.fillText(str, 0, 0);
        ctx.restore();
      }, o.delay || 0);
    }
    shake(amp, dur) {
      if (this.reduce) return;
      this.shakeAmp = Math.max(amp, this.shakeT < this.shakeDur ? this.shakeAmp * 0.5 : 0); this.shakeDur = dur; this.shakeT = 0;
    }

    /* ---------- drawing ---------- */
    draw() {
      const ctx = this.ctx, cell = this.cell, dpr = this.dpr, pad = this.pad;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, this.size, this.size);
      let ns = 0; this.sprites.forEach((sp) => { if (sp.s) ns++; });
      this.cheap = this.fxs.length > 8 || this.parts.length > 120 || ns > 5;
      ctx.save();
      ctx.translate(pad, pad);
      // cell checker (holes in a board shape are skipped)
      const hole = this.board && this.board.hole;
      const isH = (r, c) => r < 0 || c < 0 || r >= this.rows || c >= this.cols || (hole && hole[r][c]);
      ctx.save();
      if (!hole) { rr(ctx, 0, 0, this.cols * cell, this.rows * cell, cell * 0.12); ctx.clip(); }
      for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) {
        if (hole && hole[r][c]) continue;
        ctx.fillStyle = (r + c) % 2 ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.025)';
        ctx.fillRect(c * cell, r * cell, cell, cell);
      }
      if (hole) {
        ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = Math.max(2, cell * 0.05); ctx.lineCap = 'round';
        for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) {
          if (hole[r][c]) continue;
          const x = c * cell, y = r * cell;
          if (isH(r - 1, c)) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + cell, y); ctx.stroke(); }
          if (isH(r + 1, c)) { ctx.beginPath(); ctx.moveTo(x, y + cell); ctx.lineTo(x + cell, y + cell); ctx.stroke(); }
          if (isH(r, c - 1)) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + cell); ctx.stroke(); }
          if (isH(r, c + 1)) { ctx.beginPath(); ctx.moveTo(x + cell, y); ctx.lineTo(x + cell, y + cell); ctx.stroke(); }
        }
      }
      const belt = this.board && this.board.belt, bim = OB_IMG.belt;
      if (belt && bim && bim.complete && bim.naturalWidth) belt.forEach(([r, c], i) => {
        const [r2, c2] = belt[(i + 1) % belt.length];
        ctx.save(); ctx.translate((c + 0.5) * cell, (r + 0.5) * cell); ctx.rotate(Math.atan2(r2 - r, c2 - c));
        ctx.globalAlpha = 0.85; ctx.drawImage(bim, -cell / 2, -cell / 2, cell, cell); ctx.restore();
      });
      if (this.jv) for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) { const v = this.jv[r][c]; if (v > 0) drawJellyCell(ctx, c * cell, r * cell, cell, v, this.time, this.jv0[r][c], 0, r * 8 + c + 1); }
      const list = [...this.sprites.values()];
      let bad = false;
      const dsp = (s) => { if (bad) return; ctx.save(); try { this.drawSprite(s); ctx.restore(); } catch (e) { fxErr(e); bad = true; } };
      list.filter((s) => s.z === 0).forEach(dsp);
      list.filter((s) => s.z > 0).sort((a, b) => a.z - b.z).forEach(dsp);
      if (this.jv) for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) { const v = this.jv[r][c]; if (v > 0) drawJellyCell(ctx, c * cell, r * cell, cell, v, this.time, this.jv0[r][c], 1, r * 8 + c + 1); }
      const portals = this.board && this.board.portals;
      if (portals) portals.forEach(([r1, c1, r2, c2], i) => {
        const pic = portalPic(i); if (!pic) return;
        const w = cell * 0.92, h = cell * 0.34, spin = 1 + Math.sin(this.time * 4 + i) * 0.04;
        ctx.drawImage(pic, (c1 + 0.5) * cell - (w * spin) / 2, (r1 + 1) * cell - h / 2, w * spin, h); // way in: bottom edge
        ctx.drawImage(pic, (c2 + 0.5) * cell - (w * spin) / 2, r2 * cell - h / 2, w * spin, h); // way out: top edge
      });
      ctx.restore();
      if (bad) throw new Error('sprite draw failed'); // the loop resets the context, so saved states never pile up
      for (const f of this.fxs) { if (f.t < 0) continue; ctx.save(); try { f.draw(ctx, f.t / f.life); ctx.restore(); } catch (e) { f.t = f.life; throw e; } }
      this.drawParts();
      ctx.restore();
    }
    drawParts() {
      const ctx = this.ctx;
      for (const p of this.parts) {
        const k = Math.max(0, p.life / p.max);
        ctx.save();
        ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        if (p.k === 'spark') {
          ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, k * 1.6);
          const s = p.size * (0.5 + k);
          ctx.fillStyle = p.col;
          ctx.beginPath();
          for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = i % 2 ? s * 0.28 : s; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
          ctx.closePath(); ctx.fill();
        } else if (p.k === 'drop') {
          ctx.globalAlpha = Math.min(1, k * 1.8); ctx.fillStyle = p.col;
          ctx.beginPath(); ctx.ellipse(0, 0, p.size * 0.7, p.size, 0, 0, TAU); ctx.fill();
        } else {
          ctx.globalAlpha = Math.min(1, k * 1.8); ctx.fillStyle = p.col;
          rr(ctx, -p.size, -p.size, p.size * 2, p.size * 2, p.size * 0.6); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(-p.size * 0.3, -p.size * 0.3, p.size * 0.3, 0, TAU); ctx.fill();
        }
        ctx.restore();
      }
    }
    drawSprite(s) {
      if (s.a <= 0.01) return;
      const ctx = this.ctx, cell = this.cell, W = cell * 1.3;
      let sx = s.sx, sy = s.sy;
      if (!s.gone) { const w = Math.sin(this.time * 2.6 + s.ph); sx *= 1 + w * 0.02; sy *= 1 - w * 0.02; }
      if (s.sel) { const b = 1.1 + Math.sin(this.time * 9) * 0.04; sx *= b; sy *= b; }
      if (s.hint) { const h = Math.abs(Math.sin(this.time * 5)); sx *= 1 + h * 0.13; sy *= 1 + h * 0.13; }
      ctx.save();
      ctx.translate(s.x, s.y);
      if (s.rot) ctx.rotate(s.rot);
      ctx.scale(sx, sy);
      ctx.globalAlpha = s.a;
      const R = cell * 0.44;
      if (s.s) this.drawSpecial(s);
      else if (s.t === -2) drawBlock(ctx, R, s.vblk || 1, cell, this.cheap, s.vblk0 || 0);
      else if (s.t === -3) drawItem(ctx, R, cell, this.time + s.ph);
      else if (s.t === -4) drawSlime(ctx, R, this.time, s.ph, cell);
      else if (s.t === -5) drawChoc(ctx, R, cell, s.vblk || 1, s.vblk0 || 1);
      else if (s.t >= 0 && this.cache[s.t]) ctx.drawImage(this.cache[s.t][s.face], -W / 2, -W / 2, W, W);
      if (s.t >= 0 && s.vlock > 0) drawChain(ctx, R, s.vlock, cell);
      if (s.t >= 0 && s.vcd > 0) drawCd(ctx, R, s.vcd, this.time, cell);
      ctx.restore();
    }
    paperPlane(ctx, S, a) {
      ctx.save(); ctx.globalAlpha *= a;
      ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = S * 0.2; ctx.shadowOffsetY = S * 0.08;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(S * 0.62, 0); ctx.lineTo(-S * 0.55, -S * 0.42); ctx.lineTo(-S * 0.22, 0); ctx.lineTo(-S * 0.55, S * 0.42); ctx.closePath(); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#cfe0ff'; ctx.beginPath(); ctx.moveTo(S * 0.62, 0); ctx.lineTo(-S * 0.22, 0); ctx.lineTo(-S * 0.55, S * 0.42); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(60,80,150,.5)'; ctx.lineWidth = S * 0.05; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(S * 0.62, 0); ctx.lineTo(-S * 0.55, -S * 0.42); ctx.lineTo(-S * 0.22, 0); ctx.lineTo(-S * 0.55, S * 0.42); ctx.closePath(); ctx.stroke();
      ctx.restore();
    }
    rocketShape(ctx, S, a) {
      ctx.save(); ctx.globalAlpha *= a;
      ctx.fillStyle = '#ffb02e'; ctx.beginPath(); ctx.moveTo(-S * 0.5, 0); ctx.lineTo(-S * 1.0, -S * 0.22); ctx.lineTo(-S * 0.85, 0); ctx.lineTo(-S * 1.0, S * 0.22); ctx.closePath(); ctx.fill();
      ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = S * 0.2; ctx.shadowOffsetY = S * 0.08;
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(S * 0.75, 0); ctx.quadraticCurveTo(S * 0.35, -S * 0.34, -S * 0.5, -S * 0.3); ctx.lineTo(-S * 0.5, S * 0.3); ctx.quadraticCurveTo(S * 0.35, S * 0.34, S * 0.75, 0); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#ff5d73'; ctx.beginPath(); ctx.moveTo(S * 0.75, 0); ctx.quadraticCurveTo(S * 0.55, -S * 0.24, S * 0.3, -S * 0.3); ctx.lineTo(S * 0.3, S * 0.3); ctx.quadraticCurveTo(S * 0.55, S * 0.24, S * 0.75, 0); ctx.fill();
      ctx.fillStyle = '#6bb8ff'; ctx.beginPath(); ctx.arc(-S * 0.05, 0, S * 0.14, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // a paper plane flying along an arc from (x0,y0) to (x1,y1)
    plane(x0, y0, x1, y1, delayMs = 0, kind) {
      const cell = this.cell, life = 0.55, self = this;
      const mx = (x0 + x1) / 2 + (y1 - y0) * 0.25, my = (y0 + y1) / 2 - Math.abs(x1 - x0) * 0.25 - cell * 1.2;
      const at = (t) => { const u = 1 - t; return [u * u * x0 + 2 * u * t * mx + t * t * x1, u * u * y0 + 2 * u * t * my + t * t * y1]; };
      this.addFx(life, (ctx, p) => {
        const t = ease.inOutQuad(Math.min(1, p / 0.92));
        const [x, y] = at(t), [xa, ya] = at(Math.min(1, t + 0.02));
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let i = 1; i <= 8; i++) { const [tx, ty] = at(Math.max(0, t - i * 0.035)); ctx.globalAlpha = 0.5 * (1 - i / 9); ctx.fillStyle = '#bfe0ff'; ctx.beginPath(); ctx.arc(tx, ty, cell * 0.14 * (1 - i / 10), 0, TAU); ctx.fill(); }
        ctx.restore();
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(ya - y, xa - x) || 0);
        const sc = 1 + 0.35 * Math.sin(Math.PI * t); ctx.scale(sc, sc);
        if (kind !== 'rocket' && spReady) { const Z = cell * 0.95; ctx.rotate(Math.PI / 4); ctx.globalAlpha *= p > 0.92 ? Math.max(0, 1 - (p - 0.92) / 0.08) : 1; ctx.drawImage(SP_IMG.plane, -Z / 2, -Z / 2, Z, Z); ctx.restore(); return; }
        (kind === 'rocket' ? self.rocketShape : self.paperPlane).call(self, ctx, cell * 0.62, p > 0.92 ? Math.max(0, 1 - (p - 0.92) / 0.08) : 1);
        ctx.restore();
      }, delayMs);
      this.after(delayMs + life * 920, () => { this.ring(x1, y1, cell * 0.2, cell * 1.8, '#ffffff', 0.4, 7); this.sparks(x1, y1, 14, 1.2); this.shake(cell * 0.1, 0.2); });
    }
    drawSpecialImg(s, R, W, t, pulse) {
      const ctx = this.ctx, cell = this.cell, im = SP_IMG[s.s], k = s.s;
      // soft glow behind, in the piece's colour (white for the rainbow orb)
      const P = k === 'rainbow' ? { hi: '#ffffff' } : PAL[Math.max(0, s.t)];
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.3 + pulse * 0.3;
      const gl = ctx.createRadialGradient(0, 0, R * 0.4, 0, 0, R * 1.6); gl.addColorStop(0, P.hi); gl.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, 0, R * 1.6, 0, TAU); ctx.fill(); ctx.restore();
      ctx.save();
      if (k === 'rainbow') {
        const Z = cell * (1.0 + pulse * 0.04); ctx.rotate(t * 0.8); ctx.drawImage(im, -Z / 2, -Z / 2, Z, Z); ctx.restore(); return;
      }
      ctx.drawImage(this.cache[Math.max(0, s.t)][2], -W / 2, -W / 2, W, W); // the coloured piece underneath
      ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = this.cheap ? 0 : cell * 0.06; ctx.shadowOffsetY = cell * 0.03;
      let Z = cell * 0.86;
      if (k === 'row') ctx.translate(Math.sin(t * 6 + s.ph) * cell * 0.05, 0);
      else if (k === 'col') ctx.translate(0, Math.sin(t * 6 + s.ph) * cell * 0.05);
      else if (k === 'plane') { ctx.translate(0, Math.sin(t * 4 + s.ph) * cell * 0.04); ctx.rotate(Math.sin(t * 3 + s.ph) * 0.08); }
      else if (k === 'bomb') { Z *= 1 + pulse * 0.06; ctx.rotate(Math.sin(t * 7 + s.ph) * 0.06); }
      ctx.drawImage(im, -Z / 2, -Z / 2, Z, Z);
      if (k === 'bomb') { // flickering spark on the fuse
        ctx.shadowColor = 'transparent'; ctx.globalCompositeOperation = 'lighter';
        const fx = Z * 0.3, fy = -Z * 0.33, g = ctx.createRadialGradient(fx, fy, 0, fx, fy, Z * 0.2);
        g.addColorStop(0, 'rgba(255,240,170,' + (0.45 + 0.45 * Math.sin(t * 22)) + ')'); g.addColorStop(1, 'rgba(255,200,80,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(fx, fy, Z * 0.2, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    drawSpecial(s) {
      const ctx = this.ctx, cell = this.cell, R = cell * 0.44, W = cell * 1.3, t = this.time;
      const pulse = 0.5 + 0.5 * Math.sin(t * 5 + s.ph);
      if (spReady && SP_IMG[s.s]) { this.drawSpecialImg(s, R, W, t, pulse); return; }
      if (s.s === 'rainbow') {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.35 + pulse * 0.25;
        const gl = ctx.createRadialGradient(0, 0, R * 0.5, 0, 0, R * 1.6); gl.addColorStop(0, '#fff'); gl.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, 0, R * 1.6, 0, TAU); ctx.fill(); ctx.restore();
        let g;
        if (ctx.createConicGradient) {
          g = ctx.createConicGradient(t * 1.8, 0, 0);
          RAINBOW.forEach((c, i) => g.addColorStop(i / 5, c)); g.addColorStop(1, RAINBOW[0]);
        } else { g = ctx.createLinearGradient(-R, -R, R, R); RAINBOW.forEach((c, i) => g.addColorStop(i / 4, c)); }
        ctx.shadowColor = 'rgba(10,20,60,.35)'; ctx.shadowBlur = this.cheap ? 0 : cell * 0.09; ctx.shadowOffsetY = cell * 0.05;
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 1.02, 0, TAU); ctx.fill();
        ctx.shadowColor = 'transparent';
        const sh = ctx.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.1, 0, 0, R);
        sh.addColorStop(0, 'rgba(255,255,255,.75)'); sh.addColorStop(0.6, 'rgba(255,255,255,.1)'); sh.addColorStop(1, 'rgba(60,0,60,.25)');
        ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(0, 0, R * 1.02, 0, TAU); ctx.fill();
        ctx.lineWidth = cell * 0.05; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, R * 1.0, 0, TAU); ctx.stroke();
        drawFace(ctx, R, s.face === 1 ? 1 : 0, 0);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 3; i++) {
          const a = t * 2 + (i * TAU) / 3, x = Math.cos(a) * R * 1.15, y = Math.sin(a) * R * 1.15, k = R * (0.12 + 0.08 * Math.sin(t * 6 + i));
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x, y - k * 2); ctx.lineTo(x + k * 0.5, y); ctx.lineTo(x, y + k * 2); ctx.lineTo(x - k * 0.5, y); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
        return;
      }
      const P = PAL[Math.max(0, s.t)];
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.3 + pulse * 0.3;
      const gl = ctx.createRadialGradient(0, 0, R * 0.4, 0, 0, R * 1.55); gl.addColorStop(0, P.hi); gl.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, 0, R * 1.55, 0, TAU); ctx.fill(); ctx.restore();
      ctx.drawImage(this.cache[Math.max(0, s.t)][2], -W / 2, -W / 2, W, W);
      if (s.s === 'row' || s.s === 'col') {
        ctx.save();
        if (s.s === 'col') ctx.rotate(Math.PI / 2);
        ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = this.cheap ? 0 : cell * 0.05;
        [-1, 1].forEach((k) => { rr(ctx, -R * 0.74, k * R * 0.3 - R * 0.075, R * 1.48, R * 0.15, R * 0.075); ctx.fill(); });
        const sh = ((t * 0.9 + s.ph) % 1) * R * 2.2 - R * 1.1;
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,255,255,.55)';
        ctx.fillRect(sh - R * 0.12, -R * 0.55, R * 0.24, R * 1.1);
        ctx.globalCompositeOperation = 'source-over'; ctx.shadowBlur = 0; ctx.fillStyle = '#fff';
        [-1, 1].forEach((k) => { ctx.beginPath(); ctx.moveTo(k * R * 0.95, 0); ctx.lineTo(k * R * 0.55, -R * 0.26); ctx.lineTo(k * R * 0.55, R * 0.26); ctx.closePath(); ctx.fill(); });
        ctx.restore();
      } else if (s.s === 'plane') {
        ctx.save();
        ctx.translate(0, Math.sin(t * 4 + s.ph) * R * 0.05); ctx.rotate(-0.35);
        this.paperPlane(ctx, R * 0.95, 1);
        ctx.restore();
      } else {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = cell * 0.035;
        ctx.beginPath(); ctx.arc(0, 0, R * (0.96 + pulse * 0.07), 0, TAU); ctx.stroke();
        ctx.rotate(t * 0.9);
        const n = 8, a = R * (0.62 + pulse * 0.06), b = R * 0.3;
        ctx.beginPath();
        for (let i = 0; i < n * 2; i++) { const ang = (i * Math.PI) / n, rad = i % 2 ? b : a; ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad); }
        ctx.closePath();
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, a); g.addColorStop(0, '#fff'); g.addColorStop(0.55, '#fff3b0'); g.addColorStop(1, '#ff9a1f');
        ctx.fillStyle = g; ctx.shadowColor = 'rgba(255,200,80,.9)'; ctx.shadowBlur = this.cheap ? 0 : cell * 0.18; ctx.fill();
        ctx.restore();
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const fx = R * 0.62, fy = -R * 0.8;
        ctx.fillStyle = 'rgba(255,230,140,' + (0.5 + 0.5 * Math.sin(t * 22)) + ')';
        ctx.beginPath(); ctx.arc(fx, fy, R * 0.12, 0, TAU); ctx.fill(); ctx.restore();
      }
    }
  }

  root.FX = { Stage, PAL, RAINBOW, ease, makeIcon, loadSkinImgs };
})(typeof window !== 'undefined' ? window : globalThis);
