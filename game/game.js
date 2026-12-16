'use strict';
/* =====================================================================
   Mirror Isles — Spot the Difference
   Five hand-drawn procedural canvas scenes. Each scene is painted twice
   (variant A / variant B); eight deliberate differences are toggled by
   the variant flag, everything else is seeded so both panels match.
   No external assets, fonts, libraries or network. Pure Canvas 2D.
   ===================================================================== */

const W = 1280, H = 720;
const PANEL = { y: 118, w: 596, h: 496, leftX: 32, rightX: 652 };
const GOLD = '#f2c14e', GOLD_D = '#b9822e', CREAM = '#fff6e0', INK = '#101830';

/* ---------- deterministic randomness (same seed => identical panels) ---------- */
function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- small painting helpers ---------- */
function skyGrad(c, w, h, stops) {
  const g = c.createLinearGradient(0, 0, 0, h);
  for (const [t, col] of stops) g.addColorStop(t, col);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
}
function circ(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
function ell(c, x, y, rx, ry, col, rot) {
  c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, 7); c.fill();
}
function poly(c, pts, col) {
  c.fillStyle = col; c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath(); c.fill();
}
function rrect(c, x, y, w, h, r, col) {
  c.fillStyle = col; c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
  c.closePath(); c.fill();
}
function glow(c, x, y, r, col, alpha) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.save(); c.globalAlpha = alpha; c.fillStyle = g;
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.restore();
}
function stars(c, w, h, seed, n, ymax, col) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = R() * w, y = R() * h * ymax, r = 0.6 + R() * 1.7;
    c.save(); c.globalAlpha = 0.35 + R() * 0.65; circ(c, x, y, r, col || '#ffffff');
    if (R() > 0.86) { // sparkle cross on the brightest few
      c.strokeStyle = col || '#ffffff'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(x - r * 3, y); c.lineTo(x + r * 3, y);
      c.moveTo(x, y - r * 3); c.lineTo(x, y + r * 3); c.stroke();
    }
    c.restore();
  }
}
function grain(c, w, h, seed, n) {
  const R = rng(seed);
  c.save();
  for (let i = 0; i < n; i++) {
    c.globalAlpha = 0.03 + R() * 0.05;
    circ(c, R() * w, R() * h, 0.8 + R() * 1.4, R() > 0.5 ? '#ffffff' : '#000000');
  }
  c.restore();
}
function vignette(c, w, h, strength) {
  const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.78);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(4,6,20,${strength})`);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
}
function cloud(c, x, y, s, col, alpha) {
  c.save(); c.globalAlpha = alpha; c.fillStyle = col;
  for (const [dx, dy, r] of [[0, 0, 26], [-30, 6, 19], [30, 7, 20], [-12, -10, 18], [14, -9, 17]]) {
    c.beginPath(); c.ellipse(x + dx * s, y + dy * s, r * s, r * 0.52 * s, 0, 0, 7); c.fill();
  }
  c.restore();
}
function bird(c, x, y, s, col) {
  c.strokeStyle = col; c.lineWidth = 2.2 * s; c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x - 11 * s, y); c.quadraticCurveTo(x - 4 * s, y - 7 * s, x, y);
  c.quadraticCurveTo(x + 4 * s, y - 7 * s, x + 11 * s, y);
  c.stroke();
}
function stringLights(c, x0, y0, x1, y1, sag, n, cols, seed, skip) {
  const R = rng(seed);
  c.strokeStyle = 'rgba(20,16,30,0.75)'; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(x0, y0);
  c.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag, x1, y1); c.stroke();
  for (let i = 0; i < n; i++) {
    if (skip === i) continue;
    const t = (i + 0.5) / n;
    const x = lerp(lerp(x0, (x0 + x1) / 2, t), lerp((x0 + x1) / 2, x1, t), t);
    const y = lerp(lerp(y0, Math.max(y0, y1) + sag, t), lerp(Math.max(y0, y1) + sag, y1, t), t);
    const col = cols[Math.floor(R() * cols.length)];
    c.strokeStyle = 'rgba(20,16,30,0.8)'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 7); c.stroke();
    glow(c, x, y + 13, 17, col, 0.5);
    ell(c, x, y + 13, 4.6, 6, col);
    circ(c, x - 1.4, y + 10.5, 1.5, 'rgba(255,255,255,0.85)');
  }
}
function litWindow(c, x, y, w, h, lit, frame) {
  rrect(c, x - 2, y - 2, w + 4, h + 4, 2, frame || '#2a1f18');
  if (lit) { glow(c, x + w / 2, y + h / 2, w * 1.5, '#ffca6a', 0.45); rrect(c, x, y, w, h, 1, '#ffd98a'); }
  else rrect(c, x, y, w, h, 1, '#1c2a44');
  c.strokeStyle = 'rgba(42,31,24,0.9)'; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h);
  c.moveTo(x, y + h / 2); c.lineTo(x + w, y + h / 2); c.stroke();
}
function pine(c, x, y, s, col, snow) {
  c.fillStyle = '#3a2618'; c.fillRect(x - 3 * s, y - 14 * s, 6 * s, 14 * s);
  for (let i = 0; i < 4; i++) {
    const wdt = (34 - i * 7) * s, top = y - (18 + i * 20) * s;
    poly(c, [[x - wdt / 2, top + 24 * s], [x + wdt / 2, top + 24 * s], [x, top]], col);
    if (snow) poly(c, [[x - wdt * 0.3, top + 15 * s], [x + wdt * 0.3, top + 15 * s], [x, top]], 'rgba(240,248,255,0.85)');
  }
}
function moon(c, x, y, r, crescent, col) {
  glow(c, x, y, r * 3.1, '#ffe9b0', 0.4);
  circ(c, x, y, r, col || '#ffedb8');
  circ(c, x - r * 0.34, y - r * 0.2, r * 0.16, 'rgba(214,182,110,0.55)');
  circ(c, x + r * 0.3, y + r * 0.36, r * 0.12, 'rgba(214,182,110,0.5)');
  if (crescent) circ(c, x + r * 0.52, y - r * 0.3, r * 0.86, 'rgba(24,28,64,0.96)');
}
function reflectionStreaks(c, w, y0, y1, seed, cols, n) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = R() * w, y = y0 + R() * (y1 - y0), len = 8 + R() * 42;
    c.save(); c.globalAlpha = 0.12 + R() * 0.4;
    c.fillStyle = cols[Math.floor(R() * cols.length)];
    rrect(c, x - len / 2, y, len, 2.2, 1.1, c.fillStyle);
    c.restore();
  }
}

/* =====================================================================
   SCENE 1 — Harbor at Dusk
   ===================================================================== */
function drawHarbor(c, w, h, v) {
  const B = v === 1, k = w / 596;
  skyGrad(c, w, h, [[0, '#1d2456'], [0.34, '#5b2a6e'], [0.58, '#c94f6d'], [0.74, '#f08a4b'], [0.82, '#f7b267'], [1, '#274b73']]);
  stars(c, w, h, 101, 90, 0.4);
  // sun (A) becomes a crescent moon (B) — difference 0
  if (!B) {
    glow(c, w * 0.82, h * 0.17, 95 * k, '#ffd98a', 0.75);
    circ(c, w * 0.82, h * 0.17, 30 * k, '#ffe3a1');
    circ(c, w * 0.82, h * 0.17, 24 * k, '#fff3cf');
  } else moon(c, w * 0.82, h * 0.17, 27 * k, true);
  cloud(c, w * 0.2, h * 0.13, k, '#3a2a63', 0.85);
  cloud(c, w * 0.55, h * 0.09, k * 0.8, '#4a2f6e', 0.8);
  cloud(c, w * 0.38, h * 0.24, k * 0.65, '#8a4468', 0.65);
  cloud(c, w * 0.92, h * 0.3, k * 0.6, '#6e3560', 0.7);
  // distant headlands, three layers
  poly(c, [[0, h * 0.62], [w * 0.16, h * 0.47], [w * 0.34, h * 0.58], [w * 0.5, h * 0.62]], '#3d2b5c');
  poly(c, [[w * 0.55, h * 0.62], [w * 0.78, h * 0.5], [w, h * 0.6], [w, h * 0.64], [w * 0.55, h * 0.64]], '#472f63');
  poly(c, [[0, h * 0.66], [w * 0.22, h * 0.56], [w * 0.4, h * 0.66]], '#2c2149');
  // sea
  const sea = c.createLinearGradient(0, h * 0.62, 0, h);
  sea.addColorStop(0, '#e8845a'); sea.addColorStop(0.25, '#8a4a72'); sea.addColorStop(1, '#1d3a63');
  c.fillStyle = sea; c.fillRect(0, h * 0.62, w, h * 0.38);
  reflectionStreaks(c, w, h * 0.64, h * 0.97, 102, ['#ffd98a', '#ff9e6a', '#f7b267', '#cfe4ff'], 130);
  // sun glitter path
  const Rg = rng(103);
  for (let i = 0; i < 46; i++) {
    const y = h * (0.64 + Rg() * 0.33), spread = 14 + (y / h - 0.62) * 130;
    c.save(); c.globalAlpha = 0.25 + Rg() * 0.5;
    rrect(c, w * 0.82 + (Rg() - 0.5) * spread * k, y, (10 + Rg() * 30) * k, 2.4, 1.2, '#ffe3a1');
    c.restore();
  }
  // lighthouse on the left point; its beam vanishes in B — difference 2
  const lx = w * 0.13, ly = h * 0.66;
  poly(c, [[lx - 52 * k, ly + 8 * k], [lx - 26 * k, ly - 26 * k], [lx + 30 * k, ly - 22 * k], [lx + 56 * k, ly + 10 * k]], '#241a3d');
  if (!B) {
    const beam = c.createLinearGradient(lx, ly - 128 * k, w * 0.62, ly - 60 * k);
    beam.addColorStop(0, 'rgba(255,233,160,0.5)'); beam.addColorStop(1, 'rgba(255,233,160,0)');
    c.fillStyle = beam;
    poly(c, [[lx + 6 * k, ly - 132 * k], [w * 0.64, ly - 96 * k], [w * 0.64, ly - 30 * k], [lx + 6 * k, ly - 118 * k]], beam);
  }
  for (let i = 0; i < 5; i++) {
    const tw = (30 - i * 2.4) * k, ty = ly - 22 * k - i * 21 * k;
    rrect(c, lx - tw / 2, ty - 21 * k, tw, 21 * k, 2, i % 2 ? '#e8e2d4' : '#c9403d');
  }
  rrect(c, lx - 15 * k, ly - 140 * k, 30 * k, 16 * k, 2, '#2c2149');
  glow(c, lx, ly - 132 * k, 34 * k, '#ffe9a0', 0.85);
  circ(c, lx, ly - 132 * k, 7.5 * k, '#fff3cf');
  poly(c, [[lx - 18 * k, ly - 140 * k], [lx + 18 * k, ly - 140 * k], [lx, ly - 162 * k]], '#8a2f3d');
  litWindow(c, lx - 5 * k, ly - 74 * k, 10 * k, 13 * k, true);
  // harbor houses, right shore
  const houses = [[0.8, 0.545, '#5c3a5e'], [0.865, 0.52, '#6e4258'], [0.925, 0.55, '#4e3460']];
  houses.forEach(([hx, hy, col], hi) => {
    const x = w * hx, y = h * hy, hw = 52 * k, hh = 62 * k;
    rrect(c, x, y, hw, hh, 2, col);
    poly(c, [[x - 5 * k, y], [x + hw + 5 * k, y], [x + hw / 2, y - 24 * k]], '#33204a');
    for (let r2 = 0; r2 < 3; r2++) for (let c2 = 0; c2 < 2; c2++) {
      // one window goes dark in B — difference 5
      const dark = B && hi === 1 && r2 === 0 && c2 === 1;
      litWindow(c, x + (9 + c2 * 26) * k, y + (10 + r2 * 19) * k, 11 * k, 13 * k, !dark && (r2 + c2 + hi) % 3 !== 2);
    }
  });
  // pier with posts, crates, barrels and lamps
  const py = h * 0.845;
  c.fillStyle = '#3a2440'; c.fillRect(w * 0.3, py, w * 0.7, 9 * k);
  c.fillStyle = '#54334e'; c.fillRect(w * 0.3, py, w * 0.7, 3 * k);
  for (let i = 0; i < 8; i++) c.fillRect(w * (0.33 + i * 0.09), py, 7 * k, 52 * k);
  const R = rng(104);
  for (let i = 0; i < 9; i++) { // crates & barrels along the pier
    const x = w * (0.36 + R() * 0.58);
    if (R() > 0.5) { rrect(c, x, py - 17 * k, 17 * k, 17 * k, 1.5, '#7a5230'); c.strokeStyle = '#54371e'; c.lineWidth = 1.4; c.strokeRect(x, py - 17 * k, 17 * k, 17 * k); }
    else { rrect(c, x, py - 20 * k, 14 * k, 20 * k, 5 * k, '#6e4a2e'); c.fillStyle = '#4a3018'; c.fillRect(x, py - 14 * k, 14 * k, 2.4 * k); c.fillRect(x, py - 6 * k, 14 * k, 2.4 * k); }
  }
  // string of festival lanterns over the pier; one big lantern missing in B — difference 3
  stringLights(c, w * 0.34, h * 0.66, w * 0.97, h * 0.63, 34 * k, 11, ['#ffb35c', '#ff7e67', '#ffd98a', '#7ee0c3'], 105, -1);
  if (!B) {
    glow(c, w * 0.66, h * 0.735, 42 * k, '#ffb35c', 0.8);
    ell(c, w * 0.66, h * 0.735, 13 * k, 16 * k, '#ff9e4f');
    c.strokeStyle = 'rgba(140,60,20,0.7)'; c.lineWidth = 1.6;
    for (const dx of [-8, -4, 0, 4, 8]) { c.beginPath(); c.moveTo(w * 0.66 + dx * k, h * 0.735 - 15 * k); c.quadraticCurveTo(w * 0.66 + dx * 1.25 * k, h * 0.735, w * 0.66 + dx * k, h * 0.735 + 15 * k); c.stroke(); }
    c.fillStyle = '#7a3a1a'; c.fillRect(w * 0.66 - 6 * k, h * 0.735 - 19 * k, 12 * k, 4 * k);
  }
  // hero sailboat; sail colour changes (1) and mast flag vanishes (4) in B
  const bx = w * 0.4, by = h * 0.8;
  ell(c, bx, by + 26 * k, 74 * k, 9 * k, 'rgba(20,16,44,0.45)');
  poly(c, [[bx - 62 * k, by], [bx + 66 * k, by], [bx + 44 * k, by + 24 * k], [bx - 40 * k, by + 24 * k]], '#5c2e3d');
  c.fillStyle = '#8a4a3a'; c.fillRect(bx - 62 * k, by - 4 * k, 128 * k, 6 * k);
  c.strokeStyle = '#2c1a20'; c.lineWidth = 4 * k;
  c.beginPath(); c.moveTo(bx, by); c.lineTo(bx, by - 148 * k); c.stroke();
  const sailCol = B ? '#e2547a' : '#2fb3a6';
  const sail = c.createLinearGradient(bx, by - 148 * k, bx + 60 * k, by);
  sail.addColorStop(0, sailCol); sail.addColorStop(1, B ? '#a8325c' : '#1d7a74');
  poly(c, [[bx + 4 * k, by - 144 * k], [bx + 4 * k, by - 8 * k], [bx + 58 * k, by - 8 * k]], sail);
  poly(c, [[bx - 4 * k, by - 132 * k], [bx - 4 * k, by - 8 * k], [bx - 46 * k, by - 8 * k]], '#f3e5c8');
  c.strokeStyle = 'rgba(60,30,30,0.5)'; c.lineWidth = 1.6;
  for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(bx + 4 * k, by - 144 * k + i * 34 * k); c.lineTo(bx + (58 - i * 13) * k, by - 8 * k - (3 - i) * 2 * k); c.stroke(); }
  if (!B) poly(c, [[bx, by - 148 * k], [bx + 30 * k, by - 141 * k], [bx, by - 133 * k]], '#f2c14e');
  glow(c, bx + 40 * k, by - 16 * k, 22 * k, '#ffca6a', 0.7);
  circ(c, bx + 40 * k, by - 16 * k, 4.5 * k, '#ffe9a0');
  // two small boats
  for (const [sx, sy, sc] of [[0.6, 0.72, 0.55], [0.2, 0.76, 0.42]]) {
    const x = w * sx, y = h * sy;
    poly(c, [[x - 34 * k * sc * 2, y], [x + 36 * k * sc * 2, y], [x + 22 * k * sc * 2, y + 13 * k * sc * 2], [x - 20 * k * sc * 2, y + 13 * k * sc * 2]], '#3d2b4e');
    c.strokeStyle = '#241a30'; c.lineWidth = 2.6 * k;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 62 * k * sc * 2); c.stroke();
    poly(c, [[x + 3 * k, y - 58 * k * sc * 2], [x + 3 * k, y - 4 * k], [x + 30 * k * sc * 2, y - 4 * k]], '#e8d9b8');
  }
  // buoy changes colour in B — difference 7
  const ux = w * 0.73, uy = h * 0.93;
  ell(c, ux, uy + 10 * k, 26 * k, 5 * k, 'rgba(20,16,44,0.4)');
  poly(c, [[ux - 13 * k, uy + 8 * k], [ux + 13 * k, uy + 8 * k], [ux + 6 * k, uy - 16 * k], [ux - 6 * k, uy - 16 * k]], B ? '#37b06a' : '#d64541');
  c.fillStyle = '#f3e5c8'; c.fillRect(ux - 9.5 * k, uy - 4 * k, 19 * k, 5 * k);
  glow(c, ux, uy - 20 * k, 16 * k, B ? '#7ee0a3' : '#ff9e8a', 0.8);
  circ(c, ux, uy - 20 * k, 4 * k, '#fff3cf');
  // gulls; an extra big gull in B — difference 6
  const Rb = rng(106);
  for (let i = 0; i < 9; i++) bird(c, w * (0.12 + Rb() * 0.7), h * (0.1 + Rb() * 0.26), k * (0.7 + Rb() * 0.7), 'rgba(30,22,54,0.85)');
  if (B) bird(c, w * 0.55, h * 0.2, k * 2.1, '#241a3d');
  grain(c, w, h, 107, 700); vignette(c, w, h, 0.34);
}

/* =====================================================================
   SCENE 2 — The Firefly Hollow (magic forest)
   ===================================================================== */
function drawForest(c, w, h, v) {
  const B = v === 1, k = w / 596;
  skyGrad(c, w, h, [[0, '#0a1a3a'], [0.4, '#123a4e'], [0.68, '#17594e'], [1, '#0d2f2a']]);
  stars(c, w, h, 201, 130, 0.5, '#d8f4ff');
  moon(c, w * 0.66, h * 0.12, 26 * k, B); // full (A) -> crescent (B): difference 2
  cloud(c, w * 0.3, h * 0.11, k * 0.85, '#12304e', 0.8);
  cloud(c, w * 0.62, h * 0.2, k * 0.6, '#16405a', 0.7);
  // layered hills and far treeline
  poly(c, [[0, h * 0.52], [w * 0.25, h * 0.4], [w * 0.55, h * 0.5], [w * 0.8, h * 0.42], [w, h * 0.52], [w, h], [0, h]], '#11403e');
  const Rt = rng(202);
  for (let i = 0; i < 26; i++) pine(c, Rt() * w, h * (0.5 + Rt() * 0.06), k * (0.55 + Rt() * 0.6), '#0d3336');
  poly(c, [[0, h * 0.66], [w * 0.3, h * 0.56], [w * 0.7, h * 0.64], [w, h * 0.58], [w, h], [0, h]], '#14503f');
  // meadow
  const meadow = c.createLinearGradient(0, h * 0.66, 0, h);
  meadow.addColorStop(0, '#1d6a4a'); meadow.addColorStop(1, '#0e3d2c');
  c.fillStyle = meadow; c.fillRect(0, h * 0.7, w, h * 0.3);
  // winding stream with moon glitter
  c.strokeStyle = '#2a7a9e'; c.lineWidth = 30 * k; c.lineCap = 'round';
  c.beginPath(); c.moveTo(w * 0.08, h); c.quadraticCurveTo(w * 0.3, h * 0.84, w * 0.52, h * 0.8);
  c.quadraticCurveTo(w * 0.78, h * 0.76, w * 1.02, h * 0.84); c.stroke();
  c.strokeStyle = 'rgba(190,235,255,0.55)'; c.lineWidth = 3 * k;
  const Rs = rng(203);
  for (let i = 0; i < 26; i++) {
    const t = Rs(), x = lerp(w * 0.08, w, t) + (Rs() - 0.5) * 20 * k;
    const y = h * (0.8 + Math.sin(t * 5.2) * 0.035 + Rs() * 0.05);
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + (10 + Rs() * 26) * k, y); c.stroke();
  }
  // stepping stones
  for (const [sx, sy, sr] of [[0.4, 0.845, 17], [0.47, 0.825, 14], [0.54, 0.815, 16]])
    ell(c, w * sx, h * sy, sr * k, sr * 0.42 * k, '#5a6a72');
  // giant framing trees with canopy blobs and hanging moss
  for (const side of [0, 1]) {
    const tx = side ? w * 0.965 : w * 0.035;
    c.fillStyle = '#2a1c12';
    poly(c, [[tx - 17 * k, h], [tx - 9 * k, h * 0.3], [tx + 9 * k, h * 0.3], [tx + 19 * k, h]], '#2a1c12');
    const Rc = rng(204 + side);
    for (let i = 0; i < 15; i++) {
      const cx = tx + (Rc() - 0.5) * 150 * k, cy = h * 0.16 + (Rc() - 0.5) * 120 * k;
      circ(c, cx, cy, (26 + Rc() * 34) * k, ['#14503f', '#1a6549', '#0f4234'][i % 3]);
    }
    for (let i = 0; i < 12; i++) { // canopy highlights
      const cx = tx + (Rc() - 0.5) * 140 * k, cy = h * 0.14 + (Rc() - 0.5) * 100 * k;
      c.save(); c.globalAlpha = 0.5; circ(c, cx, cy, (7 + Rc() * 12) * k, '#3f9e6e'); c.restore();
    }
    c.strokeStyle = 'rgba(90,160,110,0.55)'; c.lineWidth = 2 * k;
    for (let i = 0; i < 7; i++) {
      const mx = tx + (Rc() - 0.5) * 120 * k;
      c.beginPath(); c.moveTo(mx, h * 0.22); c.quadraticCurveTo(mx + 6 * k, h * 0.3, mx, h * (0.34 + Rc() * 0.08)); c.stroke();
    }
  }
  // cottage with thatch roof; window dark in B (1), chimney smoke gone in B (6)
  const hx = w * 0.56, hy = h * 0.56, hw = 150 * k, hh = 104 * k;
  ell(c, hx + hw / 2, hy + hh + 8 * k, hw * 0.62, 12 * k, 'rgba(4,20,14,0.5)');
  if (!B) {
    const Rsm = rng(205);
    for (let i = 0; i < 7; i++) {
      c.save(); c.globalAlpha = 0.34 - i * 0.035;
      circ(c, hx + hw * 0.78 + i * 9 * k + (Rsm() - 0.5) * 8 * k, hy - 52 * k - i * 15 * k, (9 + i * 3.4) * k, '#cfe4ea');
      c.restore();
    }
  }
  rrect(c, hx + hw * 0.72, hy - 56 * k, 20 * k, 40 * k, 2, '#6e4a3a');
  const wall = c.createLinearGradient(hx, hy, hx, hy + hh);
  wall.addColorStop(0, '#a87a52'); wall.addColorStop(1, '#7a5636');
  rrect(c, hx, hy, hw, hh, 4, wall);
  c.strokeStyle = 'rgba(70,45,25,0.65)'; c.lineWidth = 2 * k;
  for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(hx, hy + i * hh / 5); c.lineTo(hx + hw, hy + i * hh / 5); c.stroke(); }
  poly(c, [[hx - 16 * k, hy + 6 * k], [hx + hw + 16 * k, hy + 6 * k], [hx + hw * 0.72, hy - 52 * k], [hx + hw * 0.28, hy - 52 * k]], '#8a5a2e');
  const Rth = rng(206);
  c.strokeStyle = 'rgba(120,80,35,0.8)'; c.lineWidth = 1.6;
  for (let i = 0; i < 42; i++) {
    const x = hx - 8 * k + Rth() * (hw + 16 * k), y = hy - 44 * k + Rth() * 46 * k;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 3 * k, y + 11 * k); c.stroke();
  }
  rrect(c, hx + hw * 0.42, hy + 42 * k, 34 * k, hh - 42 * k, 14 * k, '#4e3018');
  circ(c, hx + hw * 0.42 + 26 * k, hy + 74 * k, 3.4 * k, '#f2c14e');
  litWindow(c, hx + 16 * k, hy + 30 * k, 30 * k, 34 * k, true);
  litWindow(c, hx + hw - 46 * k, hy + 30 * k, 30 * k, 34 * k, !B); // difference 1
  // flower boxes + path stones
  for (const fx of [hx + 14 * k, hx + hw - 48 * k]) {
    rrect(c, fx, hy + 66 * k, 34 * k, 9 * k, 2, '#5c3a1e');
    const Rf = rng(fx | 0);
    for (let i = 0; i < 7; i++) circ(c, fx + 4 * k + Rf() * 27 * k, hy + 64 * k, 3.4 * k, ['#ff8ab0', '#ffd98a', '#c39aff'][i % 3]);
  }
  for (let i = 0; i < 5; i++) ell(c, hx + hw * 0.55 + (i % 2 ? 8 : -6) * k, hy + hh + 14 * k + i * 15 * k, 15 * k, 6 * k, '#7a8a80');
  // owl on a branch, gone in B — difference 3
  c.strokeStyle = '#2a1c12'; c.lineWidth = 9 * k; c.lineCap = 'round';
  c.beginPath(); c.moveTo(w * 0.1, h * 0.4); c.quadraticCurveTo(w * 0.24, h * 0.36, w * 0.38, h * 0.385); c.stroke();
  if (!B) {
    const ox = w * 0.3, oy = h * 0.335;
    ell(c, ox, oy, 17 * k, 22 * k, '#7a5a3a');
    ell(c, ox, oy + 7 * k, 11 * k, 14 * k, '#c8a878');
    circ(c, ox - 7 * k, oy - 9 * k, 6.5 * k, '#fff6e0'); circ(c, ox + 7 * k, oy - 9 * k, 6.5 * k, '#fff6e0');
    circ(c, ox - 7 * k, oy - 9 * k, 3 * k, '#1a1208'); circ(c, ox + 7 * k, oy - 9 * k, 3 * k, '#1a1208');
    poly(c, [[ox - 3.5 * k, oy - 2 * k], [ox + 3.5 * k, oy - 2 * k], [ox, oy + 3.5 * k]], '#f2a03d');
    poly(c, [[ox - 15 * k, oy - 16 * k], [ox - 7 * k, oy - 26 * k], [ox - 4 * k, oy - 14 * k]], '#7a5a3a');
    poly(c, [[ox + 15 * k, oy - 16 * k], [ox + 7 * k, oy - 26 * k], [ox + 4 * k, oy - 14 * k]], '#7a5a3a');
  }
  // hanging lantern from the branch, gone in B — difference 4
  if (!B) {
    c.strokeStyle = 'rgba(20,14,8,0.9)'; c.lineWidth = 2 * k;
    c.beginPath(); c.moveTo(w * 0.48, h * 0.3); c.lineTo(w * 0.48, h * 0.385); c.stroke();
    glow(c, w * 0.48, h * 0.42, 46 * k, '#ffca6a', 0.8);
    rrect(c, w * 0.48 - 13 * k, h * 0.385, 26 * k, 34 * k, 5 * k, '#3a2a18');
    rrect(c, w * 0.48 - 9 * k, h * 0.392, 18 * k, 20 * k, 3 * k, '#ffd98a');
    circ(c, w * 0.48, h * 0.412, 5 * k, '#fff3cf');
  } else {
    c.strokeStyle = 'rgba(20,14,8,0.9)'; c.lineWidth = 2 * k;
    c.beginPath(); c.moveTo(w * 0.48, h * 0.3); c.lineTo(w * 0.48, h * 0.385); c.stroke();
  }
  // glowing mushroom grove; one giant extra mushroom in B — difference 0
  const mushroom = (x, y, s, cap) => {
    glow(c, x, y - 14 * s, 30 * s, cap, 0.55);
    poly(c, [[x - 6 * s, y], [x + 6 * s, y], [x + 4 * s, y - 16 * s], [x - 4 * s, y - 16 * s]], '#e8dcc0');
    c.fillStyle = cap; c.beginPath(); c.ellipse(x, y - 15 * s, 17 * s, 11 * s, 0, Math.PI, 0); c.fill();
    circ(c, x - 7 * s, y - 20 * s, 2.6 * s, 'rgba(255,255,255,0.9)');
    circ(c, x + 5 * s, y - 23 * s, 2 * s, 'rgba(255,255,255,0.9)');
    circ(c, x + 10 * s, y - 17 * s, 1.7 * s, 'rgba(255,255,255,0.85)');
  };
  const Rm = rng(207);
  for (let i = 0; i < 14; i++) {
    const x = w * (0.06 + Rm() * 0.4), y = h * (0.8 + Rm() * 0.17);
    mushroom(x, y, k * (0.55 + Rm() * 0.8), ['#37c8b4', '#7ee0c3', '#4aa8e0'][i % 3]);
  }
  if (B) mushroom(w * 0.18, h * 0.86, k * 2.5, '#e2547a');
  // flower patch changes colour in B — difference 5
  const Rp = rng(208);
  for (let i = 0; i < 34; i++) {
    const x = w * (0.72 + Rp() * 0.24), y = h * (0.82 + Rp() * 0.15);
    c.strokeStyle = '#2a7a4e'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(x, y + 8 * k); c.lineTo(x, y); c.stroke();
    circ(c, x, y, 4.2 * k, B ? '#5aa8ff' : '#ff8ab0');
    circ(c, x, y, 1.8 * k, '#fff3cf');
  }
  // big butterfly only in B — difference 7
  if (B) {
    const bx2 = w * 0.45, by2 = h * 0.65;
    ell(c, bx2 - 15 * k, by2 - 8 * k, 16 * k, 10 * k, '#c39aff', -0.6);
    ell(c, bx2 + 15 * k, by2 - 8 * k, 16 * k, 10 * k, '#c39aff', 0.6);
    ell(c, bx2 - 12 * k, by2 + 8 * k, 12 * k, 8 * k, '#9a6aff', 0.5);
    ell(c, bx2 + 12 * k, by2 + 8 * k, 12 * k, 8 * k, '#9a6aff', -0.5);
    ell(c, bx2, by2, 4 * k, 14 * k, '#2a1a4a');
    circ(c, bx2 - 16 * k, by2 - 9 * k, 3.4 * k, '#ffd98a'); circ(c, bx2 + 16 * k, by2 - 9 * k, 3.4 * k, '#ffd98a');
  }
  // grass blades + fireflies everywhere
  const Rgr = rng(209);
  c.strokeStyle = 'rgba(70,190,120,0.6)'; c.lineWidth = 1.6;
  for (let i = 0; i < 160; i++) {
    const x = Rgr() * w, y = h * (0.72 + Rgr() * 0.27);
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 3 * k, y - 9 * k, x + (Rgr() - 0.5) * 10 * k, y - 14 * k); c.stroke();
  }
  const Rff = rng(210);
  for (let i = 0; i < 60; i++) {
    const x = Rff() * w, y = h * (0.3 + Rff() * 0.62);
    glow(c, x, y, 11 * k, '#ffe98a', 0.65);
    circ(c, x, y, 1.9 * k, '#fff6c0');
  }
  grain(c, w, h, 211, 700); vignette(c, w, h, 0.38);
}

/* =====================================================================
   SCENE 3 — Neon Alley Rain
   ===================================================================== */
function drawAlley(c, w, h, v) {
  const B = v === 1, k = w / 596;
  skyGrad(c, w, h, [[0, '#0b1030'], [0.45, '#1a1a4a'], [0.75, '#2a2058'], [1, '#141433']]);
  stars(c, w, h, 301, 50, 0.25, '#bcd8ff');
  moon(c, w * 0.5, h * 0.09, 19 * k, true, '#e8f0ff');
  // far skyline silhouette with lit windows
  const Rsky = rng(302);
  for (let i = 0; i < 9; i++) {
    const bw = (46 + Rsky() * 40) * k, bx = i * w / 8.4 - 10 * k, bh = h * (0.34 + Rsky() * 0.22);
    c.fillStyle = '#12123a'; c.fillRect(bx, h * 0.62 - bh, bw, bh);
    for (let wy = 0; wy < 7; wy++) for (let wx = 0; wx < 3; wx++)
      if (Rsky() > 0.45) { c.save(); c.globalAlpha = 0.5 + Rsky() * 0.5; c.fillStyle = Rsky() > 0.5 ? '#ffd98a' : '#9ad8ff'; c.fillRect(bx + 7 * k + wx * bw / 3, h * 0.62 - bh + 10 * k + wy * bh / 7.5, 6 * k, 8 * k); c.restore(); }
  }
  // side buildings (perspective walls)
  poly(c, [[0, 0], [w * 0.34, h * 0.16], [w * 0.34, h * 0.86], [0, h]], '#1e1c4e');
  poly(c, [[w, 0], [w * 0.66, h * 0.16], [w * 0.66, h * 0.86], [w, h]], '#241a52');
  // brick courses on both walls
  c.strokeStyle = 'rgba(120,110,200,0.18)'; c.lineWidth = 1.4;
  for (let i = 0; i < 16; i++) {
    const y = h * (0.06 + i * 0.055);
    c.beginPath(); c.moveTo(0, y); c.lineTo(w * 0.34, y + h * 0.045); c.stroke();
    c.beginPath(); c.moveTo(w, y); c.lineTo(w * 0.66, y + h * 0.045); c.stroke();
  }
  // windows up the walls; one goes dark in B — difference 2
  const winL = [[0.07, 0.14], [0.19, 0.17], [0.07, 0.3], [0.2, 0.33], [0.08, 0.46]];
  const winR = [[0.76, 0.18], [0.88, 0.15], [0.77, 0.34], [0.89, 0.31], [0.88, 0.46]];
  winL.forEach(([x, y], i) => litWindow(c, w * x, h * y, 26 * k, 34 * k, i % 2 === 0, '#14102e'));
  winR.forEach(([x, y], i) => litWindow(c, w * x, h * y, 26 * k, 34 * k, !(B && i === 0) && i % 2 === 1, '#14102e'));
  // overhead wires with hanging bulbs; extra lantern in B — difference 4
  stringLights(c, w * 0.06, h * 0.1, w * 0.94, h * 0.08, 40 * k, 9, ['#ffb35c', '#ff7eb0', '#7ee0ff'], 303, -1);
  stringLights(c, w * 0.14, h * 0.24, w * 0.86, h * 0.22, 30 * k, 7, ['#ffd98a', '#c39aff', '#7ee0c3'], 304, -1);
  if (B) {
    glow(c, w * 0.68, h * 0.19, 44 * k, '#ff5c8a', 0.85);
    ell(c, w * 0.68, h * 0.19, 15 * k, 19 * k, '#ff5c8a');
    c.strokeStyle = 'rgba(120,20,50,0.8)'; c.lineWidth = 1.8;
    for (const dx of [-9, -4.5, 0, 4.5, 9]) { c.beginPath(); c.moveTo(w * 0.68 + dx * k, h * 0.19 - 18 * k); c.quadraticCurveTo(w * 0.68 + dx * 1.3 * k, h * 0.19, w * 0.68 + dx * k, h * 0.19 + 18 * k); c.stroke(); }
  }
  // hero neon sign, left: ramen bowl (A) becomes a star (B), pink -> cyan — difference 0
  const signCol = B ? '#37e0ff' : '#ff5c9e';
  rrect(c, w * 0.1, h * 0.5, 104 * k, 118 * k, 10 * k, '#161238');
  c.save(); c.shadowColor = signCol; c.shadowBlur = 22 * k;
  c.strokeStyle = signCol; c.lineWidth = 3.4 * k;
  rrectStroke(c, w * 0.1 + 5 * k, h * 0.5 + 5 * k, 94 * k, 108 * k, 8 * k);
  c.restore();
  glow(c, w * 0.187, h * 0.585, 62 * k, signCol, 0.4);
  c.save(); c.shadowColor = signCol; c.shadowBlur = 16 * k;
  c.strokeStyle = '#ffffff'; c.lineWidth = 3.6 * k; c.lineCap = 'round';
  if (!B) { // steaming bowl
    c.beginPath(); c.arc(w * 0.187, h * 0.6, 30 * k, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    c.beginPath(); c.moveTo(w * 0.187 - 32 * k, h * 0.6); c.lineTo(w * 0.187 + 32 * k, h * 0.6); c.stroke();
    for (const dx of [-14, 0, 14]) {
      c.beginPath(); c.moveTo(w * 0.187 + dx * k, h * 0.565);
      c.quadraticCurveTo(w * 0.187 + (dx + 7) * k, h * 0.54, w * 0.187 + dx * k, h * 0.52); c.stroke();
    }
    c.beginPath(); c.moveTo(w * 0.187 + 12 * k, h * 0.585); c.lineTo(w * 0.187 + 38 * k, h * 0.525); c.stroke();
  } else { // five-point star
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + i * Math.PI / 5, rad = (i % 2 ? 15 : 34) * k;
      const px = w * 0.187 + Math.cos(ang) * rad, py = h * 0.585 + Math.sin(ang) * rad;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.closePath(); c.stroke();
  }
  c.restore();
  // vertical sign, right
  rrect(c, w * 0.855, h * 0.52, 44 * k, 150 * k, 8 * k, '#161238');
  c.save(); c.shadowColor = '#ffb35c'; c.shadowBlur = 18 * k;
  c.strokeStyle = '#ffb35c'; c.lineWidth = 3 * k;
  rrectStroke(c, w * 0.855 + 4 * k, h * 0.52 + 4 * k, 36 * k, 142 * k, 6 * k);
  c.fillStyle = '#ffe9c0'; c.font = `bold ${25 * k}px Georgia, serif`; c.textAlign = 'center';
  'BAR'.split('').forEach((ch, i) => c.fillText(ch, w * 0.892, h * (0.585 + i * 0.085)));
  c.restore();
  // glowing shopfront under the awning, with shelves of jars in the window
  glow(c, w * 0.405, h * 0.68, 86 * k, '#ffb35c', 0.5);
  rrect(c, w * 0.325, h * 0.565, 96 * k, 118 * k, 4, '#3a2418');
  rrect(c, w * 0.325 + 7 * k, h * 0.565 + 8 * k, 82 * k, 84 * k, 3, '#ffd98a');
  const Rjar = rng(311);
  for (let shelf = 0; shelf < 3; shelf++) {
    c.fillStyle = '#8a5a2e';
    c.fillRect(w * 0.325 + 7 * k, h * 0.565 + (34 + shelf * 28) * k, 82 * k, 4 * k);
    for (let j = 0; j < 5; j++)
      rrect(c, w * 0.325 + (12 + j * 16) * k, h * 0.565 + (16 + shelf * 28) * k, 10 * k, 18 * k, 2.5,
        ['#c9405e', '#37b8a6', '#f08a2e', '#7a4a9e', '#37a8e0'][Math.floor(Rjar() * 5)]);
  }
  rrect(c, w * 0.325 + 7 * k, h * 0.565 + 98 * k, 82 * k, 12 * k, 2, '#5c3a1e');
  // awning mid-left with a cat on it, gone in B — difference 3
  for (let i = 0; i < 6; i++)
    poly(c, [[w * (0.3 + i * 0.035), h * 0.5], [w * (0.335 + i * 0.035), h * 0.5], [w * (0.345 + i * 0.035), h * 0.555], [w * (0.31 + i * 0.035), h * 0.555]], i % 2 ? '#c9405e' : '#f3e5c8');
  for (let i = 0; i < 6; i++) // scalloped awning edge
    circ(c, w * (0.3175 + i * 0.035), h * 0.555, 10.5 * k, i % 2 ? '#c9405e' : '#f3e5c8');
  if (!B) {
    const cx = w * 0.4, cy = h * 0.475;
    glow(c, cx, cy - 6 * k, 40 * k, '#ffb35c', 0.45);
    ell(c, cx, cy, 20 * k, 11 * k, '#0e0c22');
    circ(c, cx + 18 * k, cy - 8 * k, 9.5 * k, '#0e0c22');
    poly(c, [[cx + 11 * k, cy - 15 * k], [cx + 13 * k, cy - 24 * k], [cx + 17 * k, cy - 15 * k]], '#0e0c22');
    poly(c, [[cx + 20 * k, cy - 15 * k], [cx + 24 * k, cy - 24 * k], [cx + 26 * k, cy - 14 * k]], '#0e0c22');
    c.strokeStyle = '#0e0c22'; c.lineWidth = 4.4 * k; c.lineCap = 'round';
    c.beginPath(); c.moveTo(cx - 19 * k, cy); c.quadraticCurveTo(cx - 32 * k, cy - 14 * k, cx - 26 * k, cy - 26 * k); c.stroke();
    c.strokeStyle = 'rgba(255,201,120,0.85)'; c.lineWidth = 1.8; // warm rim light
    c.beginPath(); c.ellipse(cx, cy - 1 * k, 20 * k, 11 * k, 0, Math.PI * 1.08, Math.PI * 1.72); c.stroke();
    circ(c, cx + 21 * k, cy - 9 * k, 2 * k, '#ffe98a');
    circ(c, cx + 15.5 * k, cy - 9 * k, 2 * k, '#ffe98a');
  }
  // poster on the left wall: sun face (A) -> moon (B) — difference 7
  rrect(c, w * 0.035, h * 0.68, 62 * k, 84 * k, 3, '#e8dcc0');
  rrect(c, w * 0.035 + 5 * k, h * 0.68 + 5 * k, 52 * k, 74 * k, 2, B ? '#2a3a7a' : '#f7b267');
  if (!B) {
    circ(c, w * 0.087, h * 0.745, 15 * k, '#fff3cf');
    c.strokeStyle = '#c96a2e'; c.lineWidth = 2.6 * k;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      c.beginPath();
      c.moveTo(w * 0.087 + Math.cos(a) * 19 * k, h * 0.745 + Math.sin(a) * 19 * k);
      c.lineTo(w * 0.087 + Math.cos(a) * 25 * k, h * 0.745 + Math.sin(a) * 25 * k);
      c.stroke();
    }
  } else moon(c, w * 0.087, h * 0.745, 15 * k, true, '#e8f0ff');
  c.fillStyle = '#3a2a1a'; c.font = `bold ${11 * k}px Georgia, serif`; c.textAlign = 'center';
  c.fillText(B ? 'NIGHT' : 'DAY', w * 0.087, h * 0.825);
  // wet street with neon reflections
  const street = c.createLinearGradient(0, h * 0.82, 0, h);
  street.addColorStop(0, '#2a2a5e'); street.addColorStop(1, '#12122e');
  poly(c, [[w * 0.3, h * 0.82], [w * 0.7, h * 0.82], [w, h], [0, h]], street);
  reflectionStreaks(c, w, h * 0.84, h * 0.985, 305, ['#ff5c9e', '#37e0ff', '#ffb35c', '#c39aff'], 90);
  // hero puddle mirrors the sign colour — difference 5 (follows sign)
  ell(c, w * 0.3, h * 0.925, 74 * k, 15 * k, 'rgba(40,50,110,0.85)');
  const Rpud = rng(306);
  for (let i = 0; i < 22; i++) {
    c.save(); c.globalAlpha = 0.3 + Rpud() * 0.55;
    rrect(c, w * 0.3 + (Rpud() - 0.5) * 120 * k, h * 0.925 + (Rpud() - 0.5) * 18 * k, (12 + Rpud() * 34) * k, 2.6, 1.3, signCol);
    c.restore();
  }
  ell(c, w * 0.72, h * 0.95, 58 * k, 12 * k, 'rgba(40,50,110,0.8)');
  // vending machine, right; its glow panel changes colour in B — difference 6
  const vx = w * 0.83, vy = h * 0.7;
  rrect(c, vx, vy, 62 * k, 104 * k, 5 * k, '#8a2438');
  glow(c, vx + 24 * k, vy + 38 * k, 42 * k, B ? '#37e0a3' : '#9ad8ff', 0.55);
  rrect(c, vx + 7 * k, vy + 10 * k, 34 * k, 58 * k, 3, B ? '#b8ffd8' : '#cfeaff');
  const Rcan = rng(307);
  for (let r2 = 0; r2 < 3; r2++) for (let c2 = 0; c2 < 3; c2++)
    rrect(c, vx + (11 + c2 * 10) * k, vy + (15 + r2 * 18) * k, 7 * k, 13 * k, 1.5, ['#ff5c5c', '#ffb35c', '#37c8b4', '#c39aff'][Math.floor(Rcan() * 4)]);
  rrect(c, vx + 46 * k, vy + 14 * k, 10 * k, 16 * k, 2, '#2a1a2e');
  circ(c, vx + 51 * k, vy + 40 * k, 3.4 * k, '#f2c14e');
  rrect(c, vx + 8 * k, vy + 78 * k, 46 * k, 16 * k, 3, '#2a1a2e');
  // crates, bin and steam vent
  rrect(c, w * 0.17, h * 0.86, 34 * k, 34 * k, 2, '#5c4630');
  rrect(c, w * 0.2, h * 0.815, 28 * k, 28 * k, 2, '#6e5438');
  rrect(c, w * 0.68, h * 0.845, 30 * k, 46 * k, 4 * k, '#2e4a52');
  ell(c, w * 0.68 + 15 * k, h * 0.845, 16 * k, 5 * k, '#3d626e');
  const Rst = rng(308);
  for (let i = 0; i < 8; i++) {
    c.save(); c.globalAlpha = 0.16 - i * 0.014;
    circ(c, w * 0.5 + (Rst() - 0.5) * 26 * k, h * 0.84 - i * 17 * k, (10 + i * 4) * k, '#cfe4ff');
    c.restore();
  }
  // umbrella figure; umbrella red (A) -> yellow (B) — difference 1
  const ux = w * 0.58, uy = h * 0.86;
  ell(c, ux, uy + 58 * k, 30 * k, 6 * k, 'rgba(6,6,24,0.55)');
  poly(c, [[ux - 11 * k, uy + 56 * k], [ux - 4 * k, uy + 8 * k], [ux + 6 * k, uy + 8 * k], [ux + 13 * k, uy + 56 * k]], '#16122e');
  circ(c, ux + 1 * k, uy, 9.5 * k, '#16122e');
  c.strokeStyle = '#0e0c22'; c.lineWidth = 3 * k;
  c.beginPath(); c.moveTo(ux + 8 * k, uy + 22 * k); c.lineTo(ux + 16 * k, uy - 26 * k); c.stroke();
  const umb = B ? '#f7c948' : '#d64541';
  c.fillStyle = umb; c.beginPath(); c.ellipse(ux + 2 * k, uy - 24 * k, 52 * k, 26 * k, 0, Math.PI, 0); c.fill();
  c.strokeStyle = 'rgba(90,30,20,0.55)'; c.lineWidth = 1.8;
  for (const dx of [-36, -18, 0, 18, 36]) { c.beginPath(); c.moveTo(ux + 2 * k, uy - 49 * k); c.quadraticCurveTo(ux + (2 + dx * 0.8) * k, uy - 36 * k, ux + (2 + dx * 1.4) * k, uy - 24 * k); c.stroke(); }
  glow(c, ux, uy - 30 * k, 54 * k, umb, 0.3);
  // rain streaks (seeded, identical in both panels)
  const Rrain = rng(309);
  c.strokeStyle = 'rgba(190,220,255,0.4)'; c.lineWidth = 1.3;
  c.beginPath();
  for (let i = 0; i < 240; i++) {
    const x = Rrain() * w, y = Rrain() * h;
    c.moveTo(x, y); c.lineTo(x - 5 * k, y + 15 * k);
  }
  c.stroke();
  grain(c, w, h, 310, 650); vignette(c, w, h, 0.4);
}
function rrectStroke(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
  c.closePath(); c.stroke();
}

/* =====================================================================
   SCENE 4 — Oasis Market at Dusk
   ===================================================================== */
function drawOasis(c, w, h, v) {
  const B = v === 1, k = w / 596;
  skyGrad(c, w, h, [[0, '#141c4e'], [0.36, '#4a2a6e'], [0.6, '#b84a6e'], [0.76, '#f08a5a'], [1, '#e8a86a']]);
  stars(c, w, h, 401, 120, 0.42, '#ffe9d0');
  moon(c, w * 0.15, h * 0.15, 25 * k, !B, '#ffedb8'); // crescent (A) -> full (B): difference 2
  cloud(c, w * 0.62, h * 0.12, k * 0.8, '#3a2560', 0.8);
  cloud(c, w * 0.88, h * 0.24, k * 0.6, '#6e3560', 0.65);
  // dune layers
  const dune = (yBase, amp, col, seed) => {
    const R = rng(seed); c.fillStyle = col; c.beginPath(); c.moveTo(0, h);
    c.lineTo(0, yBase);
    for (let i = 1; i <= 4; i++)
      c.quadraticCurveTo(w * (i - 0.5) / 4, yBase - amp * (0.5 + R()), w * i / 4, yBase - amp * R() * 0.5);
    c.lineTo(w, h); c.closePath(); c.fill();
  };
  dune(h * 0.56, 40 * k, '#8a4a5e', 402);
  dune(h * 0.64, 34 * k, '#b86a52', 403);
  dune(h * 0.74, 26 * k, '#d98e56', 404);
  const sand = c.createLinearGradient(0, h * 0.74, 0, h);
  sand.addColorStop(0, '#e8aa66'); sand.addColorStop(1, '#c97e42');
  c.fillStyle = sand; c.fillRect(0, h * 0.78, w, h * 0.22);
  // oasis pool with palm reflections
  ell(c, w * 0.5, h * 0.93, 150 * k, 26 * k, '#2a7a8e');
  ell(c, w * 0.5, h * 0.925, 132 * k, 20 * k, '#37a8b8');
  reflectionStreaks(c, w, h * 0.9, h * 0.965, 405, ['#ffd98a', '#b8f0ff', '#ff9e6a'], 40);
  // palms (one carries a coconut cluster only in A — difference 3)
  const palm = (x, y, s, lean, coconuts) => {
    c.strokeStyle = '#6e4a2a'; c.lineWidth = 9 * s; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y);
    c.quadraticCurveTo(x + lean * 0.4, y - 70 * s, x + lean, y - 128 * s); c.stroke();
    c.strokeStyle = 'rgba(90,58,30,0.8)'; c.lineWidth = 2 * s;
    for (let i = 1; i < 6; i++) {
      const t = i / 6, px = lerp(x, x + lean, t * t * 0.6 + t * 0.4), py = y - 128 * s * t;
      c.beginPath(); c.moveTo(px - 5 * s, py); c.lineTo(px + 5 * s, py - 3 * s); c.stroke();
    }
    const tx = x + lean, ty = y - 128 * s;
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.05 + i * 0.115);
      c.strokeStyle = i % 2 ? '#1d7a4e' : '#27a05e'; c.lineWidth = 5 * s;
      c.beginPath(); c.moveTo(tx, ty);
      c.quadraticCurveTo(tx + Math.cos(a) * 52 * s, ty - Math.sin(a) * 44 * s,
        tx + Math.cos(a) * 78 * s, ty - Math.sin(a) * 30 * s + 26 * s);
      c.stroke();
    }
    if (coconuts) for (const [dx, dy] of [[-11, 9], [1, 14], [13, 8]])
      circ(c, tx + dx * s, ty + dy * s, 9.5 * s, '#7a9e35');
  };
  palm(w * 0.62, h * 0.82, k * 1.15, 34 * k, !B);   // difference 3 at its crown
  palm(w * 0.9, h * 0.78, k * 0.9, -26 * k, true);
  palm(w * 0.08, h * 0.8, k * 0.8, 22 * k, true);
  // market tents; hero tent stripes change colour in B — difference 0
  const tent = (x, y, s, colA, colB) => {
    ell(c, x, y + 4 * s, 74 * s, 9 * s, 'rgba(90,45,20,0.4)');
    for (let i = 0; i < 7; i++) {
      const t0 = i / 7, t1 = (i + 1) / 7;
      poly(c, [[x - 72 * s + 144 * s * t0, y], [x - 72 * s + 144 * s * t1, y], [x, y - 86 * s]], i % 2 ? colA : colB);
    }
    poly(c, [[x - 20 * s, y], [x + 20 * s, y], [x, y - 52 * s]], '#2a1830');
    glow(c, x, y - 18 * s, 26 * s, '#ffca6a', 0.65);
    circ(c, x, y - 18 * s, 4.5 * s, '#ffe9a0');
    c.strokeStyle = '#4a2c14'; c.lineWidth = 3 * s;
    c.beginPath(); c.moveTo(x, y - 86 * s); c.lineTo(x, y - 104 * s); c.stroke();
    poly(c, [[x, y - 104 * s], [x + 24 * s, y - 98 * s], [x, y - 91 * s]], colA);
  };
  tent(w * 0.28, h * 0.72, k * 1.12, B ? '#37b8a6' : '#c9405e', '#f3e5c8'); // difference 0
  tent(w * 0.52, h * 0.66, k * 0.72, '#7a4a9e', '#f3e5c8');
  tent(w * 0.8, h * 0.68, k * 0.82, '#2a7a9e', '#f3e5c8');
  // bunting between poles; one flag changes colour in B — difference 7
  c.strokeStyle = '#4a2c14'; c.lineWidth = 4 * k;
  c.beginPath(); c.moveTo(w * 0.14, h * 0.72); c.lineTo(w * 0.14, h * 0.42); c.stroke();
  c.beginPath(); c.moveTo(w * 0.58, h * 0.7); c.lineTo(w * 0.58, h * 0.4); c.stroke();
  const flagCols = ['#ff7e67', '#f2c14e', '#37c8b4', '#c39aff', '#ff8ab0'];
  c.strokeStyle = 'rgba(40,24,16,0.85)'; c.lineWidth = 1.8;
  c.beginPath(); c.moveTo(w * 0.14, h * 0.43);
  c.quadraticCurveTo(w * 0.36, h * 0.52, w * 0.58, h * 0.41); c.stroke();
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9;
    const x = lerp(lerp(w * 0.14, w * 0.36, t), lerp(w * 0.36, w * 0.58, t), t);
    const y = lerp(lerp(h * 0.43, h * 0.52, t), lerp(h * 0.52, h * 0.41, t), t);
    const col = (B && i === 4) ? '#37e0ff' : flagCols[i % flagCols.length];
    poly(c, [[x - 11 * k, y], [x + 11 * k, y], [x, y + 24 * k]], col);
  }
  // hanging lantern under the bunting, gone in B — difference 4
  if (!B) {
    c.strokeStyle = 'rgba(40,24,16,0.9)'; c.lineWidth = 2 * k;
    c.beginPath(); c.moveTo(w * 0.45, h * 0.475); c.lineTo(w * 0.45, h * 0.53); c.stroke();
    glow(c, w * 0.45, h * 0.575, 44 * k, '#ffb35c', 0.85);
    ell(c, w * 0.45, h * 0.575, 13 * k, 17 * k, '#ff9e4f');
    c.strokeStyle = 'rgba(140,60,20,0.75)'; c.lineWidth = 1.6;
    for (const dx of [-8, -4, 0, 4, 8]) { c.beginPath(); c.moveTo(w * 0.45 + dx * k, h * 0.575 - 16 * k); c.quadraticCurveTo(w * 0.45 + dx * 1.3 * k, h * 0.575, w * 0.45 + dx * k, h * 0.575 + 16 * k); c.stroke(); }
  }
  // stalls with goods: fruit piles, jars, carpets
  const stall = (x, y, s) => {
    rrect(c, x - 46 * s, y - 26 * s, 92 * s, 26 * s, 2, '#7a4a26');
    c.fillStyle = '#5c3618'; c.fillRect(x - 46 * s, y - 30 * s, 92 * s, 6 * s);
    const Rf = rng((x * 7) | 0);
    for (let pile = 0; pile < 3; pile++)
      for (let i = 0; i < 7; i++)
        circ(c, x + (-30 + pile * 30) * s + (Rf() - 0.5) * 16 * s, y - (34 + Rf() * 9) * s, 5.5 * s,
          ['#ff8a3d', '#d64541', '#f2c14e'][pile]);
  };
  stall(w * 0.16, h * 0.86, k);
  stall(w * 0.86, h * 0.88, k * 0.9);
  // amphora jars; an extra tall jar in B — difference 6
  const jar = (x, y, s, col) => {
    ell(c, x, y - 16 * s, 13 * s, 17 * s, col);
    rrect(c, x - 5 * s, y - 40 * s, 10 * s, 12 * s, 2, col);
    ell(c, x, y - 41 * s, 8 * s, 3.4 * s, '#4a2c14');
    c.strokeStyle = 'rgba(255,240,210,0.7)'; c.lineWidth = 2 * s;
    c.beginPath(); c.moveTo(x - 12 * s, y - 20 * s); c.quadraticCurveTo(x, y - 13 * s, x + 12 * s, y - 20 * s); c.stroke();
  };
  jar(w * 0.68, h * 0.87, k, '#b85c38');
  jar(w * 0.72, h * 0.885, k * 0.8, '#9e4a6e');
  if (B) jar(w * 0.88, h * 0.8, k * 1.5, '#37a8b8');
  // patterned carpet on the sand; centre medallion colour flips in B — difference 5
  const cxp = w * 0.5, cyp = h * 0.845;
  poly(c, [[cxp - 78 * k, cyp + 16 * k], [cxp + 78 * k, cyp + 16 * k], [cxp + 58 * k, cyp - 18 * k], [cxp - 58 * k, cyp - 18 * k]], '#8a2438');
  poly(c, [[cxp - 64 * k, cyp + 11 * k], [cxp + 64 * k, cyp + 11 * k], [cxp + 48 * k, cyp - 13 * k], [cxp - 48 * k, cyp - 13 * k]], '#c9405e');
  poly(c, [[cxp, cyp - 14 * k], [cxp + 26 * k, cyp], [cxp, cyp + 13 * k], [cxp - 26 * k, cyp]], B ? '#37e0ff' : '#f2c14e');
  circ(c, cxp, cyp, 6 * k, '#8a2438');
  for (const dx of [-44, 44]) poly(c, [[cxp + dx * k, cyp - 8 * k], [cxp + (dx + 12) * k, cyp], [cxp + dx * k, cyp + 8 * k], [cxp + (dx - 12) * k, cyp]], '#f3e5c8');
  // camel silhouette, only in B — difference 1
  if (B) {
    const cx2 = w * 0.78, cy2 = h * 0.66, s = k;
    c.fillStyle = '#3a1f2e';
    ell(c, cx2, cy2, 44 * s, 20 * s, '#3a1f2e');
    ell(c, cx2 - 16 * s, cy2 - 18 * s, 17 * s, 15 * s, '#3a1f2e'); // hump
    ell(c, cx2 + 12 * s, cy2 - 16 * s, 15 * s, 13 * s, '#3a1f2e');
    c.strokeStyle = '#3a1f2e'; c.lineWidth = 11 * s; c.lineCap = 'round';
    c.beginPath(); c.moveTo(cx2 + 38 * s, cy2 - 8 * s); c.quadraticCurveTo(cx2 + 56 * s, cy2 - 34 * s, cx2 + 62 * s, cy2 - 46 * s); c.stroke();
    ell(c, cx2 + 68 * s, cy2 - 48 * s, 13 * s, 7.5 * s, '#3a1f2e', 0.35);
    c.lineWidth = 7 * s;
    for (const dx of [-32, -20, 24, 36]) {
      c.beginPath(); c.moveTo(cx2 + dx * s, cy2 + 14 * s);
      c.lineTo(cx2 + dx * s, cy2 + 52 * s); c.stroke();
    }
    c.lineWidth = 4.5 * s;
    c.beginPath(); c.moveTo(cx2 - 44 * s, cy2 - 6 * s); c.quadraticCurveTo(cx2 - 54 * s, cy2 + 16 * s, cx2 - 50 * s, cy2 + 34 * s); c.stroke();
    rrect(c, cx2 - 24 * s, cy2 - 34 * s, 34 * s, 16 * s, 3, '#c9405e'); // saddle blanket
    c.fillStyle = '#f2c14e'; c.fillRect(cx2 - 24 * s, cy2 - 21 * s, 34 * s, 3.4 * s);
  }
  // rocks, tufts, footprints
  const Rr = rng(406);
  for (let i = 0; i < 16; i++) {
    const x = Rr() * w, y = h * (0.8 + Rr() * 0.18);
    ell(c, x, y, (6 + Rr() * 12) * k, (4 + Rr() * 5) * k, Rr() > 0.5 ? '#a86a44' : '#8a5636');
  }
  c.strokeStyle = 'rgba(90,140,70,0.8)'; c.lineWidth = 1.8;
  for (let i = 0; i < 40; i++) {
    const x = Rr() * w, y = h * (0.78 + Rr() * 0.2);
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + (Rr() - 0.5) * 8 * k, y - 11 * k); c.stroke();
  }
  const Rb = rng(407);
  for (let i = 0; i < 6; i++) bird(c, w * (0.3 + Rb() * 0.6), h * (0.1 + Rb() * 0.2), k * 0.8, 'rgba(40,22,54,0.8)');
  grain(c, w, h, 408, 800); vignette(c, w, h, 0.34);
}

/* =====================================================================
   SCENE 5 — Aurora Village
   ===================================================================== */
function drawAurora(c, w, h, v) {
  const B = v === 1, k = w / 596;
  skyGrad(c, w, h, [[0, '#060d2e'], [0.42, '#10224e'], [0.7, '#1a3a63'], [1, '#274b73']]);
  stars(c, w, h, 501, 170, 0.55, '#e8f4ff');
  moon(c, w * 0.88, h * 0.14, 24 * k, B, '#f0f6ff'); // full (A) -> crescent (B): difference 6
  // aurora ribbons; the violet ribbon only appears in B — difference 0
  const ribbon = (yBase, amp, col, alpha, seed) => {
    const R = rng(seed);
    for (let band = 0; band < 3; band++) {
      c.save(); c.globalAlpha = alpha * (1 - band * 0.28);
      c.fillStyle = col; c.beginPath();
      c.moveTo(-10, yBase + band * 13 * k);
      for (let i = 1; i <= 5; i++)
        c.quadraticCurveTo(w * (i - 0.5) / 5, yBase - amp * (0.4 + R()) + band * 13 * k, w * i / 5, yBase - amp * R() * 0.4 + band * 13 * k);
      for (let i = 5; i >= 1; i--)
        c.quadraticCurveTo(w * (i - 0.5) / 5, yBase + 34 * k + band * 13 * k, w * (i - 1) / 5, yBase + 30 * k + band * 13 * k);
      c.closePath(); c.fill(); c.restore();
    }
    // vertical rays
    const Rr = rng(seed + 9);
    c.save(); c.globalAlpha = alpha * 0.5; c.strokeStyle = col; c.lineWidth = 3 * k;
    for (let i = 0; i < 34; i++) {
      const x = Rr() * w, y = yBase - amp * Rr() * 0.7;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 6 * k, y + (26 + Rr() * 30) * k); c.stroke();
    }
    c.restore();
  };
  ribbon(h * 0.2, 52 * k, '#37e0a3', 0.4, 502);
  ribbon(h * 0.3, 40 * k, '#37c8e0', 0.3, 503);
  if (B) ribbon(h * 0.13, 44 * k, '#c39aff', 0.5, 504);
  // snowy mountain ranges
  const range = (yBase, peak, col, seed) => {
    const R = rng(seed); const pts = [[0, yBase]];
    for (let i = 1; i < 8; i++) pts.push([w * i / 8, yBase - peak * (0.35 + R() * 0.85)]);
    pts.push([w, yBase]);
    poly(c, [...pts, [w, h], [0, h]], col);
    for (let i = 1; i < 8; i++) { // snow caps
      const [px, py] = pts[i];
      poly(c, [[px - 17 * k, py + 20 * k], [px + 17 * k, py + 20 * k], [px, py]], 'rgba(240,248,255,0.92)');
    }
  };
  range(h * 0.58, 120 * k, '#2a4470', 505);
  range(h * 0.66, 84 * k, '#1d3358', 506);
  // snowfield
  const snow = c.createLinearGradient(0, h * 0.66, 0, h);
  snow.addColorStop(0, '#cfe2f4'); snow.addColorStop(0.4, '#e8f2fc'); snow.addColorStop(1, '#b8d2ea');
  c.fillStyle = snow; c.fillRect(0, h * 0.68, w, h * 0.32);
  const Rsp = rng(507);
  for (let i = 0; i < 130; i++) { // sparkle on the snow
    c.save(); c.globalAlpha = 0.35 + Rsp() * 0.6;
    circ(c, Rsp() * w, h * (0.7 + Rsp() * 0.29), 1.3 * k, '#ffffff'); c.restore();
  }
  // frozen lake with aurora sheen
  ell(c, w * 0.5, h * 0.94, 170 * k, 24 * k, '#9ac4e4');
  ell(c, w * 0.5, h * 0.935, 150 * k, 18 * k, '#b8dcf4');
  reflectionStreaks(c, w, h * 0.915, h * 0.965, 508, ['#37e0a3', '#37c8e0', '#ffffff'], 34);
  // pine forest edges
  const Rp2 = rng(509);
  for (let i = 0; i < 15; i++) pine(c, w * (0.02 + Rp2() * 0.2), h * (0.72 + Rp2() * 0.1), k * (0.8 + Rp2() * 0.9), '#14402e', true);
  for (let i = 0; i < 13; i++) pine(c, w * (0.8 + Rp2() * 0.19), h * (0.72 + Rp2() * 0.1), k * (0.8 + Rp2() * 0.9), '#14402e', true);
  // decorated hero pine; its star topper only in B — difference 4
  const tx = w * 0.18, ty = h * 0.86;
  pine(c, tx, ty, k * 2.1, '#17573a', true);
  const Rdec = rng(510);
  const baubles = ['#ff5c5c', '#f2c14e', '#37c8e0', '#ff8ab0', '#c39aff'];
  for (let i = 0; i < 26; i++) {
    const t = Rdec(), bx = tx + (Rdec() - 0.5) * 62 * k * (1 - t * 0.75), by = ty - (26 + t * 128) * k;
    glow(c, bx, by, 9 * k, baubles[i % 5], 0.7);
    circ(c, bx, by, 3.6 * k, baubles[i % 5]);
  }
  if (B) {
    const sx = tx, sy = ty - 176 * k;
    glow(c, sx, sy, 34 * k, '#ffd98a', 0.9);
    c.fillStyle = '#f7c948'; c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rad = (i % 2 ? 8 : 19) * k;
      const px = sx + Math.cos(a) * rad, py = sy + Math.sin(a) * rad;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.closePath(); c.fill();
  }
  // cabins; hero window dark in B (1), chimney smoke gone in B (3)
  const cabin = (x, y, s, darkWin, smoke) => {
    ell(c, x, y + 4 * s, 66 * s, 9 * s, 'rgba(90,120,170,0.45)');
    if (smoke) {
      const Rsm = rng(511);
      for (let i = 0; i < 7; i++) {
        c.save(); c.globalAlpha = 0.4 - i * 0.045;
        circ(c, x + 34 * s + i * 8 * s + (Rsm() - 0.5) * 7 * s, y - 84 * s - i * 14 * s, (8 + i * 3.2) * s, '#e8f2fc');
        c.restore();
      }
    }
    rrect(c, x + 26 * s, y - 86 * s, 16 * s, 34 * s, 2, '#6e4a3a');
    const wall = c.createLinearGradient(x, y - 62 * s, x, y);
    wall.addColorStop(0, '#8a5a36'); wall.addColorStop(1, '#65401f');
    rrect(c, x - 56 * s, y - 62 * s, 112 * s, 62 * s, 3, wall);
    c.strokeStyle = 'rgba(60,38,18,0.7)'; c.lineWidth = 2 * s;
    for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x - 56 * s, y - 62 * s + i * 15.5 * s); c.lineTo(x + 56 * s, y - 62 * s + i * 15.5 * s); c.stroke(); }
    poly(c, [[x - 68 * s, y - 58 * s], [x + 68 * s, y - 58 * s], [x, y - 104 * s]], '#5c3a22');
    poly(c, [[x - 68 * s, y - 58 * s], [x + 68 * s, y - 58 * s], [x + 52 * s, y - 72 * s], [x - 52 * s, y - 72 * s]], '#f0f6ff');
    poly(c, [[x - 30 * s, y - 84 * s], [x + 30 * s, y - 84 * s], [x, y - 104 * s]], '#f0f6ff');
    rrect(c, x - 13 * s, y - 42 * s, 26 * s, 42 * s, 8 * s, '#4e3018');
    circ(c, x + 7 * s, y - 20 * s, 3 * s, '#f2c14e');
    // wreath on the door
    c.strokeStyle = '#1d7a4e'; c.lineWidth = 5 * s;
    c.beginPath(); c.arc(x, y - 32 * s, 8 * s, 0, 7); c.stroke();
    circ(c, x, y - 24 * s, 3 * s, '#d64541');
    litWindow(c, x - 44 * s, y - 48 * s, 24 * s, 26 * s, !darkWin);
    litWindow(c, x + 22 * s, y - 48 * s, 24 * s, 26 * s, true);
  };
  cabin(w * 0.42, h * 0.8, k * 1.05, B, !B);   // differences 1 + 3
  cabin(w * 0.72, h * 0.74, k * 0.72, false, true);
  // string lights between cabins
  stringLights(c, w * 0.47, h * 0.6, w * 0.68, h * 0.585, 26 * k, 8, ['#ffb35c', '#ff7e67', '#7ee0c3', '#ffd98a'], 512, -1);
  // snowman; scarf colour flips in B — difference 2
  const mx = w * 0.68, my = h * 0.9;
  ell(c, mx, my + 6 * k, 34 * k, 7 * k, 'rgba(90,120,170,0.5)');
  circ(c, mx, my - 16 * k, 24 * k, '#f4faff');
  circ(c, mx, my - 50 * k, 17 * k, '#f4faff');
  circ(c, mx, my - 76 * k, 12.5 * k, '#ffffff');
  circ(c, mx - 4.5 * k, my - 79 * k, 1.9 * k, '#1a2030');
  circ(c, mx + 4.5 * k, my - 79 * k, 1.9 * k, '#1a2030');
  poly(c, [[mx, my - 75 * k], [mx + 17 * k, my - 71 * k], [mx, my - 69 * k]], '#f08a2e');
  c.strokeStyle = '#5c3a1e'; c.lineWidth = 3.4 * k; c.lineCap = 'round';
  c.beginPath(); c.moveTo(mx - 15 * k, my - 54 * k); c.lineTo(mx - 38 * k, my - 72 * k); c.stroke();
  c.beginPath(); c.moveTo(mx + 15 * k, my - 54 * k); c.lineTo(mx + 36 * k, my - 66 * k); c.stroke();
  const scarf = B ? '#37b8a6' : '#d64541';
  rrect(c, mx - 13 * k, my - 66 * k, 26 * k, 8 * k, 4 * k, scarf);
  rrect(c, mx + 5 * k, my - 60 * k, 9 * k, 24 * k, 3, scarf);
  c.fillStyle = '#f3e5c8';
  c.fillRect(mx + 5 * k, my - 42 * k, 9 * k, 3 * k);
  circ(c, mx, my - 46 * k, 2.6 * k, '#1a2030');
  circ(c, mx, my - 34 * k, 2.6 * k, '#1a2030');
  rrect(c, mx - 13 * k, my - 92 * k, 26 * k, 5 * k, 2.5, '#2a2a3e');
  rrect(c, mx - 9 * k, my - 108 * k, 18 * k, 17 * k, 2, '#2a2a3e');
  c.fillStyle = '#c9405e'; c.fillRect(mx - 9 * k, my - 95 * k, 18 * k, 4 * k);
  // gift boxes by the hero cabin; ribbon colour flips in B — difference 5
  const gift = (x, y, s, box, ribbonCol) => {
    rrect(c, x - 16 * s, y - 24 * s, 32 * s, 24 * s, 2, box);
    c.fillStyle = ribbonCol; c.fillRect(x - 3.5 * s, y - 24 * s, 7 * s, 24 * s);
    c.fillRect(x - 16 * s, y - 15 * s, 32 * s, 5 * s);
    ell(c, x - 7 * s, y - 28 * s, 7 * s, 4.5 * s, ribbonCol, -0.5);
    ell(c, x + 7 * s, y - 28 * s, 7 * s, 4.5 * s, ribbonCol, 0.5);
  };
  gift(w * 0.55, h * 0.845, k, '#c9405e', B ? '#37e0ff' : '#f2c14e'); // difference 5
  gift(w * 0.595, h * 0.855, k * 0.75, '#2a7a9e', '#f3e5c8');
  // deer silhouette, only in B — difference 7
  if (B) {
    const dx = w * 0.3, dy = h * 0.735, s = k;
    c.fillStyle = '#16243e';
    ell(c, dx, dy, 30 * s, 15 * s, '#16243e');
    c.strokeStyle = '#16243e'; c.lineWidth = 9 * s; c.lineCap = 'round';
    c.beginPath(); c.moveTo(dx + 24 * s, dy - 8 * s); c.lineTo(dx + 38 * s, dy - 34 * s); c.stroke();
    ell(c, dx + 44 * s, dy - 38 * s, 11 * s, 6.5 * s, '#16243e', 0.4);
    c.lineWidth = 3 * s;
    for (const sgn of [-1, 1]) {
      c.beginPath(); c.moveTo(dx + 40 * s, dy - 44 * s);
      c.quadraticCurveTo(dx + (40 + sgn * 4) * s, dy - 62 * s, dx + (34 + sgn * 12) * s, dy - 70 * s); c.stroke();
      c.beginPath(); c.moveTo(dx + (38 + sgn * 3) * s, dy - 56 * s); c.lineTo(dx + (30 + sgn * 12) * s, dy - 60 * s); c.stroke();
    }
    c.lineWidth = 5.5 * s;
    for (const lx2 of [-22, -13, 16, 25]) {
      c.beginPath(); c.moveTo(dx + lx2 * s, dy + 11 * s); c.lineTo(dx + lx2 * s, dy + 42 * s); c.stroke();
    }
    poly(c, [[dx - 30 * s, dy - 8 * s], [dx - 40 * s, dy + 2 * s], [dx - 28 * s, dy + 4 * s]], '#16243e');
  }
  // fence + lamps + footprints
  c.fillStyle = '#5c4630';
  for (let i = 0; i < 7; i++) {
    const fx = w * (0.06 + i * 0.045), fy = h * 0.9;
    c.fillRect(fx, fy - 26 * k, 5 * k, 26 * k);
    circ(c, fx + 2.5 * k, fy - 27 * k, 4.5 * k, '#f0f6ff');
  }
  c.fillRect(w * 0.055, h * 0.9 - 19 * k, w * 0.29, 4 * k);
  for (const lx3 of [0.34, 0.82]) {
    c.fillStyle = '#2a2a3e'; c.fillRect(w * lx3, h * 0.78, 4.5 * k, 52 * k);
    glow(c, w * lx3 + 2 * k, h * 0.765, 34 * k, '#ffca6a', 0.85);
    circ(c, w * lx3 + 2 * k, h * 0.765, 7 * k, '#ffe9a0');
    poly(c, [[w * lx3 - 8 * k, h * 0.752], [w * lx3 + 12 * k, h * 0.752], [w * lx3 + 2 * k, h * 0.73]], '#2a2a3e');
  }
  const Rfp = rng(513);
  c.fillStyle = 'rgba(120,155,195,0.55)';
  for (let i = 0; i < 12; i++)
    ell(c, w * (0.36 + i * 0.028), h * (0.86 + (i % 2) * 0.016 + Rfp() * 0.008), 6 * k, 3 * k, 'rgba(120,155,195,0.55)', 0.4);
  // falling snow (seeded)
  const Rsn = rng(514);
  for (let i = 0; i < 150; i++) {
    c.save(); c.globalAlpha = 0.35 + Rsn() * 0.65;
    circ(c, Rsn() * w, Rsn() * h, (1 + Rsn() * 2.2) * k, '#ffffff'); c.restore();
  }
  grain(c, w, h, 515, 600); vignette(c, w, h, 0.36);
}

/* =====================================================================
   Levels — eight differences each, in normalised panel coordinates.
   ===================================================================== */
const LEVELS = [
  {
    name: 'Harbor at Dusk', draw: drawHarbor, accent: '#f08a4b',
    diffs: [
      { x: 0.820, y: 0.170, r: 0.078, label: 'The sun became a crescent moon' },
      { x: 0.450, y: 0.650, r: 0.085, label: 'The great sail changed colour' },
      { x: 0.310, y: 0.465, r: 0.105, label: 'The lighthouse beam went out' },
      { x: 0.660, y: 0.735, r: 0.062, label: 'A festival lantern is missing' },
      { x: 0.425, y: 0.512, r: 0.058, label: 'The mast flag vanished' },
      { x: 0.933, y: 0.553, r: 0.055, label: 'A harbor window went dark' },
      { x: 0.550, y: 0.200, r: 0.070, label: 'An extra gull joined the flock' },
      { x: 0.730, y: 0.900, r: 0.060, label: 'The buoy changed colour' },
    ],
  },
  {
    name: 'The Firefly Hollow', draw: drawForest, accent: '#37e0a3',
    diffs: [
      { x: 0.180, y: 0.790, r: 0.085, label: 'A giant pink mushroom appeared' },
      { x: 0.760, y: 0.655, r: 0.062, label: 'The cottage window went dark' },
      { x: 0.660, y: 0.120, r: 0.075, label: 'The full moon became a crescent' },
      { x: 0.300, y: 0.335, r: 0.070, label: 'The owl flew away' },
      { x: 0.480, y: 0.420, r: 0.065, label: 'The hanging lantern is gone' },
      { x: 0.840, y: 0.885, r: 0.085, label: 'The flower patch changed colour' },
      { x: 0.780, y: 0.365, r: 0.090, label: 'The chimney smoke stopped' },
      { x: 0.450, y: 0.650, r: 0.075, label: 'A violet butterfly arrived' },
    ],
  },
  {
    name: 'Neon Alley Rain', draw: drawAlley, accent: '#ff5c9e',
    diffs: [
      { x: 0.187, y: 0.585, r: 0.098, label: 'The ramen sign became a star' },
      { x: 0.583, y: 0.812, r: 0.090, label: 'The umbrella changed colour' },
      { x: 0.782, y: 0.214, r: 0.058, label: 'A window went dark' },
      { x: 0.400, y: 0.470, r: 0.075, label: 'The awning cat slipped away' },
      { x: 0.680, y: 0.190, r: 0.068, label: 'An extra pink lantern appeared' },
      { x: 0.300, y: 0.925, r: 0.095, label: 'The puddle mirrors a new colour' },
      { x: 0.882, y: 0.805, r: 0.075, label: 'The vending machine glows green' },
      { x: 0.087, y: 0.745, r: 0.070, label: 'The poster switched to night' },
    ],
  },
  {
    name: 'Oasis Market', draw: drawOasis, accent: '#f2c14e',
    diffs: [
      { x: 0.280, y: 0.620, r: 0.105, label: 'The great tent changed its stripes' },
      { x: 0.790, y: 0.630, r: 0.105, label: 'A camel wandered in' },
      { x: 0.150, y: 0.150, r: 0.075, label: 'The crescent moon filled out' },
      { x: 0.677, y: 0.535, r: 0.065, label: 'The coconuts are gone' },
      { x: 0.450, y: 0.575, r: 0.062, label: 'The hanging lantern vanished' },
      { x: 0.500, y: 0.845, r: 0.085, label: 'The carpet medallion changed colour' },
      { x: 0.880, y: 0.755, r: 0.075, label: 'A tall blue jar appeared' },
      { x: 0.360, y: 0.475, r: 0.058, label: 'One bunting flag changed colour' },
    ],
  },
  {
    name: 'Aurora Village', draw: drawAurora, accent: '#7ee0ff',
    diffs: [
      { x: 0.500, y: 0.145, r: 0.115, label: 'A violet aurora ribbon appeared' },
      { x: 0.364, y: 0.726, r: 0.060, label: 'A cabin window went dark' },
      { x: 0.680, y: 0.767, r: 0.065, label: "The snowman's scarf changed colour" },
      { x: 0.500, y: 0.520, r: 0.092, label: 'The chimney smoke stopped' },
      { x: 0.180, y: 0.505, r: 0.068, label: 'A star topped the pine' },
      { x: 0.550, y: 0.820, r: 0.065, label: 'The gift ribbon changed colour' },
      { x: 0.880, y: 0.140, r: 0.075, label: 'The full moon became a crescent' },
      { x: 0.310, y: 0.700, r: 0.092, label: 'A deer stepped into the clearing' },
    ],
  },
];

/* =====================================================================
   State, persistence, audio
   ===================================================================== */
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const DPR = Math.min(window.devicePixelRatio || 1, 2);
canvas.width = W * DPR; canvas.height = H * DPR;

const store = {
  load() {
    try { return JSON.parse(localStorage.getItem('mirrorIsles.progress')) || {}; }
    catch (e) { return {}; }
  },
  save(p) { try { localStorage.setItem('mirrorIsles.progress', JSON.stringify(p)); } catch (e) { /* private mode */ } },
};
const progress = Object.assign({ stars: {}, best: {}, unlocked: 1, muted: false }, store.load());

const S = {
  screen: 'title', level: 0, found: new Set(), score: 0, combo: 0, bestCombo: 0,
  mistakes: 0, hintsLeft: 3, hintsUsed: 0, elapsed: 0, paused: false,
  magnifier: false, mouse: { x: -99, y: -99 }, cursor: { x: 330, y: 360 }, kb: false,
  hintIdx: -1, hintUntil: 0, wrongMark: null, shakeUntil: 0, toast: '', toastUntil: 0,
  frozen: false, finalStats: null, buttons: [], sceneCache: {},
};

let audioCtx = null;
function tone(freq, dur, type, gain, delay) {
  if (progress.muted) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t0 = audioCtx.currentTime + (delay || 0);
    const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
    osc.type = type || 'sine'; osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(gain || 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(audioCtx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  } catch (e) { /* audio unavailable */ }
}
const sfx = {
  click: () => tone(540, 0.08, 'triangle', 0.08),
  good: (combo) => { const base = 620 + Math.min(combo, 7) * 45; [0, 4, 7].forEach((s, i) => tone(base * Math.pow(2, s / 12), 0.22, 'sine', 0.13, i * 0.07)); },
  bad: () => { tone(165, 0.24, 'sawtooth', 0.09); tone(147, 0.28, 'sawtooth', 0.07, 0.03); },
  hint: () => { tone(990, 0.16, 'sine', 0.1); tone(1320, 0.2, 'sine', 0.09, 0.1); },
  fanfare: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.14, i * 0.13)),
};

/* ---------- scene pre-render (crisp, cached, identical every frame) ---------- */
function sceneCanvas(levelIdx, variant) {
  const key = levelIdx + ':' + variant;
  if (!S.sceneCache[key]) {
    const cv = document.createElement('canvas');
    cv.width = PANEL.w * 2; cv.height = PANEL.h * 2;
    const c = cv.getContext('2d');
    c.scale(2, 2);
    LEVELS[levelIdx].draw(c, PANEL.w, PANEL.h, variant);
    S.sceneCache[key] = cv;
  }
  return S.sceneCache[key];
}
const bgCanvas = (() => {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  const g = c.createRadialGradient(W / 2, H * 0.32, 120, W / 2, H / 2, 900);
  g.addColorStop(0, '#22315e'); g.addColorStop(0.55, '#131d3d'); g.addColorStop(1, '#080d20');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  stars(c, W, H, 999, 160, 1, '#cfe0ff');
  grain(c, W, H, 998, 900);
  vignette(c, W, H, 0.5);
  return cv;
})();

/* =====================================================================
   Game flow
   ===================================================================== */
function startLevel(idx) {
  S.level = clamp(idx, 0, LEVELS.length - 1);
  S.screen = 'play'; S.found = new Set(); S.score = 0; S.combo = 0; S.bestCombo = 0;
  S.mistakes = 0; S.hintsLeft = 3; S.hintsUsed = 0; S.elapsed = 0; S.paused = false;
  S.hintIdx = -1; S.wrongMark = null; S.toast = ''; S.finalStats = null;
  S.cursor = { x: PANEL.leftX + PANEL.w / 2, y: PANEL.y + PANEL.h / 2 };
  sceneCanvas(S.level, 0); sceneCanvas(S.level, 1);
}
function leftCount() { return LEVELS[S.level].diffs.length - S.found.size; }
function fmtTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return m + ':' + String(s).padStart(2, '0');
}
function toast(msg, now) { S.toast = msg; S.toastUntil = now + 2600; }

function markAt(px, py, now) {
  if (S.screen !== 'play' || S.paused) return;
  let panel = -1, lx = 0;
  if (px >= PANEL.leftX && px <= PANEL.leftX + PANEL.w) { panel = 0; lx = px - PANEL.leftX; }
  else if (px >= PANEL.rightX && px <= PANEL.rightX + PANEL.w) { panel = 1; lx = px - PANEL.rightX; }
  if (panel < 0 || py < PANEL.y || py > PANEL.y + PANEL.h) return;
  const nx = lx / PANEL.w, ny = (py - PANEL.y) / PANEL.h;
  const diffs = LEVELS[S.level].diffs;
  let hit = -1, best = 1e9;
  diffs.forEach((d, i) => {
    if (S.found.has(i)) return;
    const dist = Math.hypot((nx - d.x) * PANEL.w, (ny - d.y) * PANEL.h);
    if (dist < Math.max(d.r * PANEL.w, 34) && dist < best) { best = dist; hit = i; }
  });
  if (hit >= 0) {
    S.found.add(hit);
    S.combo++; S.bestCombo = Math.max(S.bestCombo, S.combo);
    const pts = 100 + (S.combo - 1) * 25;
    S.score += pts;
    if (S.hintIdx === hit) S.hintIdx = -1;
    toast('+' + pts + '  ·  ' + diffs[hit].label, now);
    sfx.good(S.combo);
    if (leftCount() === 0) completeLevel(now);
  } else {
    S.mistakes++; S.combo = 0;
    S.score = Math.max(0, S.score - 25);
    S.wrongMark = { x: px, y: py, until: now + 650 };
    S.shakeUntil = now + 320;
    toast('Not there — −25 points', now);
    sfx.bad();
  }
}
function useHint(now) {
  if (S.screen !== 'play' || S.paused || S.hintsLeft <= 0) return;
  const remaining = LEVELS[S.level].diffs.map((d, i) => i).filter((i) => !S.found.has(i));
  if (!remaining.length) return;
  S.hintsLeft--; S.hintsUsed++;
  S.hintIdx = remaining[Math.floor(Math.random() * remaining.length)];
  S.hintUntil = now + 3000;
  S.score = Math.max(0, S.score - 15);
  toast('A hint glows on both panels (−15)', now);
  sfx.hint();
}
function completeLevel(now) {
  const accuracy = S.found.size / Math.max(1, S.found.size + S.mistakes);
  const timeBonus = Math.max(0, 300 - Math.floor(S.elapsed) * 2);
  S.score += timeBonus;
  const starsEarned = (S.mistakes <= 1 && S.hintsUsed === 0) ? 3 : (S.mistakes <= 4 ? 2 : 1);
  S.finalStats = { stars: starsEarned, accuracy, time: S.elapsed, score: S.score, timeBonus, bestCombo: S.bestCombo };
  const li = S.level;
  progress.stars[li] = Math.max(progress.stars[li] || 0, starsEarned);
  progress.best[li] = Math.max(progress.best[li] || 0, S.score);
  progress.unlocked = Math.max(progress.unlocked, Math.min(LEVELS.length, li + 2));
  store.save(progress);
  S.screen = 'complete';
  sfx.fanfare();
}

/* =====================================================================
   Drawing the interface
   ===================================================================== */
function text(str, x, y, size, col, align, weight, spacing) {
  ctx.fillStyle = col; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
  ctx.font = (weight || '') + ' ' + size + 'px Georgia, "Times New Roman", serif';
  if (spacing && 'letterSpacing' in ctx) ctx.letterSpacing = spacing + 'px';
  ctx.fillText(str, x, y);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}
function button(id, x, y, w, h, label, opts) {
  opts = opts || {};
  S.buttons.push({ id, x, y, w, h });
  const hover = S.mouse.x >= x && S.mouse.x <= x + w && S.mouse.y >= y && S.mouse.y <= y + h;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (opts.primary) { g.addColorStop(0, hover ? '#ffd98a' : '#f2c14e'); g.addColorStop(1, hover ? '#e8a83d' : '#c98a2e'); }
  else { g.addColorStop(0, hover ? '#33457e' : '#26335e'); g.addColorStop(1, hover ? '#26335e' : '#1a2547'); }
  rrect(ctx, x, y, w, h, h / 2, g);
  ctx.strokeStyle = opts.primary ? '#8a5f14' : 'rgba(242,193,78,0.55)'; ctx.lineWidth = 1.6;
  rrectStroke(ctx, x + 1, y + 1, w - 2, h - 2, h / 2 - 1);
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 17, opts.primary ? '#3a2703' : CREAM, 'center', 'bold');
}
function ornateFrame(x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 8;
  rrect(ctx, x - 7, y - 7, w + 14, h + 14, 12, '#1a1430');
  ctx.restore();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.6;
  rrectStroke(ctx, x - 7, y - 7, w + 14, h + 14, 12);
  ctx.strokeStyle = 'rgba(242,193,78,0.45)'; ctx.lineWidth = 1.2;
  rrectStroke(ctx, x - 2.5, y - 2.5, w + 5, h + 5, 8);
  for (const [cx, cy] of [[x - 7, y - 7], [x + w + 7, y - 7], [x - 7, y + h + 7], [x + w + 7, y + h + 7]]) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = GOLD; ctx.fillRect(-6, -6, 12, 12);
    ctx.fillStyle = '#8a5f14'; ctx.fillRect(-2.6, -2.6, 5.2, 5.2);
    ctx.restore();
  }
}
function drawMarker(cx, cy, rPx, now, phase) {
  const pulse = 1 + Math.sin(now / 260 + (phase || 0)) * 0.07;
  ctx.save();
  ctx.shadowColor = 'rgba(242,193,78,0.9)'; ctx.shadowBlur = 16;
  ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, rPx * pulse, 0, 7); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,246,224,0.95)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(cx, cy, rPx * pulse - 5, 0, 7); ctx.stroke();
  ctx.fillStyle = 'rgba(242,193,78,0.13)';
  ctx.beginPath(); ctx.arc(cx, cy, rPx * pulse, 0, 7); ctx.fill();
  // check badge at upper right of the ring
  const bx = cx + rPx * 0.72, by = cy - rPx * 0.72;
  circ(ctx, bx, by, 13, GOLD);
  ctx.strokeStyle = '#3a2703'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(bx - 6, by); ctx.lineTo(bx - 1.5, by + 5); ctx.lineTo(bx + 7, by - 5.5); ctx.stroke();
  ctx.restore();
}
function drawStar(cx, cy, r, filled, now, delay) {
  const pop = delay ? clamp((now - delay) / 350, 0, 1) : 1;
  const rr2 = r * (0.4 + 0.6 * pop);
  ctx.save();
  if (filled) { ctx.shadowColor = 'rgba(247,201,72,0.95)'; ctx.shadowBlur = 26; }
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? rr2 * 0.46 : rr2;
    const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = filled ? '#f7c948' : 'rgba(120,135,180,0.35)';
  ctx.fill();
  ctx.strokeStyle = filled ? '#a8741a' : 'rgba(160,175,220,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

function drawPlay(now) {
  const lvl = LEVELS[S.level];
  ctx.drawImage(bgCanvas, 0, 0);
  // header
  text('MIRROR ISLES', 40, 34, 15, 'rgba(242,193,78,0.85)', 'left', 'bold', 3);
  text('Level ' + (S.level + 1) + ' — ' + lvl.name, 40, 64, 27, CREAM, 'left', 'bold');
  text('⏱ ' + fmtTime(S.elapsed), 40, 94, 17, '#bcd0f4', 'left');
  // big counter pill, centre
  const left = leftCount();
  const pillW = 300, pillX = W / 2 - pillW / 2;
  const pg = ctx.createLinearGradient(pillX, 14, pillX, 78);
  pg.addColorStop(0, '#2c3d75'); pg.addColorStop(1, '#1a2547');
  rrect(ctx, pillX, 14, pillW, 64, 32, pg);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
  rrectStroke(ctx, pillX + 1, 15, pillW - 2, 62, 31);
  text(left + ' of 8 left', W / 2, 47, 36, CREAM, 'center', 'bold');
  // progress dots
  for (let i = 0; i < 8; i++) {
    const dx = W / 2 - 7 * 17 + i * 34;
    if (i < S.found.size) { glow(ctx, dx, 96, 13, '#f2c14e', 0.8); circ(ctx, dx, 96, 7, GOLD); }
    else { ctx.strokeStyle = 'rgba(180,198,240,0.6)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(dx, 96, 7, 0, 7); ctx.stroke(); }
  }
  // score block, right
  text('SCORE', W - 40, 30, 13, 'rgba(242,193,78,0.85)', 'right', 'bold', 3);
  text(String(S.score), W - 40, 58, 32, CREAM, 'right', 'bold');
  if (S.combo >= 2) text('Combo ×' + S.combo + '  🔥', W - 40, 92, 17, '#ffb35c', 'right', 'bold');
  else text('Best combo ×' + Math.max(1, S.bestCombo), W - 40, 92, 15, '#8fa5d4', 'right');
  // panels (with a little shake after a wrong click)
  let shakeX = 0;
  if (now < S.shakeUntil) shakeX = Math.sin(now / 18) * 5 * ((S.shakeUntil - now) / 320);
  const panels = [[PANEL.leftX, 0], [PANEL.rightX, 1]];
  for (const [px, variant] of panels) {
    ornateFrame(px + shakeX, PANEL.y, PANEL.w, PANEL.h);
    ctx.save();
    ctx.beginPath(); ctx.rect(px + shakeX, PANEL.y, PANEL.w, PANEL.h); ctx.clip();
    ctx.drawImage(sceneCanvas(S.level, variant), px + shakeX, PANEL.y, PANEL.w, PANEL.h);
    ctx.restore();
    text(variant === 0 ? 'A' : 'B', px + shakeX + 22, PANEL.y + 24, 17, 'rgba(255,246,224,0.92)', 'center', 'bold');
    circ(ctx, px + shakeX + 22, PANEL.y + 24, 15, 'rgba(10,14,34,0.45)');
    text(variant === 0 ? 'A' : 'B', px + shakeX + 22, PANEL.y + 25, 17, CREAM, 'center', 'bold');
  }
  // found markers on BOTH panels
  S.found.forEach((i) => {
    const d = lvl.diffs[i];
    for (const [px] of panels)
      drawMarker(px + shakeX + d.x * PANEL.w, PANEL.y + d.y * PANEL.h, Math.max(d.r * PANEL.w, 30), now, i);
  });
  // hint ring
  if (S.hintIdx >= 0 && now < S.hintUntil) {
    const d = lvl.diffs[S.hintIdx];
    for (const [px] of panels) {
      const cx = px + d.x * PANEL.w, cy = PANEL.y + d.y * PANEL.h;
      ctx.save();
      ctx.shadowColor = 'rgba(55,224,255,0.95)'; ctx.shadowBlur = 18;
      ctx.strokeStyle = '#37e0ff'; ctx.lineWidth = 3.6;
      ctx.setLineDash([12, 9]); ctx.lineDashOffset = -now / 22;
      ctx.beginPath(); ctx.arc(cx, cy, 44 + Math.sin(now / 180) * 6, 0, 7); ctx.stroke();
      ctx.restore();
    }
  }
  // wrong-click X
  if (S.wrongMark && now < S.wrongMark.until) {
    const { x, y } = S.wrongMark, a = (S.wrongMark.until - now) / 650;
    ctx.save(); ctx.globalAlpha = a;
    ctx.strokeStyle = '#ff5c5c'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(255,60,60,0.9)'; ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(x - 17, y - 17); ctx.lineTo(x + 17, y + 17);
    ctx.moveTo(x + 17, y - 17); ctx.lineTo(x - 17, y + 17);
    ctx.stroke(); ctx.restore();
  }
  // keyboard reticle
  if (S.kb && !S.paused) {
    const { x, y } = S.cursor;
    ctx.save();
    ctx.strokeStyle = '#37e0ff'; ctx.lineWidth = 2.6;
    ctx.shadowColor = 'rgba(55,224,255,0.9)'; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(x, y, 21, 0, 7); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 30, y); ctx.lineTo(x - 12, y); ctx.moveTo(x + 12, y); ctx.lineTo(x + 30, y);
    ctx.moveTo(x, y - 30); ctx.lineTo(x, y - 12); ctx.moveTo(x, y + 12); ctx.lineTo(x, y + 30);
    ctx.stroke(); circ(ctx, x, y, 2.6, '#37e0ff');
    ctx.restore();
  }
  // magnifier lens
  if (S.magnifier && !S.paused) drawMagnifier();
  // bottom bar: toast + buttons + help
  if (S.toast && now < S.toastUntil)
    text(S.toast, W / 2, 640, 19, '#ffe9b0', 'center', 'bold');
  else
    text('Click either picture where they differ — find all 8!', W / 2, 640, 17, '#a9bde6', 'center');
  const by = 662, bh = 42;
  button('hint', 40, by, 150, bh, '💡 Hint × ' + S.hintsLeft);
  button('lens', 204, by, 182, bh, (S.magnifier ? '🔍 Lens ON' : '🔍 Magnifier'));
  button('pause', 400, by, 122, bh, '⏸ Pause');
  button('restart', 536, by, 142, bh, '↻ Restart');
  button('sound', 692, by, 142, bh, progress.muted ? '🔇 Muted' : '🔊 Sound');
  button('menu', 848, by, 122, bh, '☰ Levels');
  text('H · Z · P · R · M · Arrows+Enter', W - 40, by + 21, 14.5, '#7e93c4', 'right');
  if (S.paused) drawPause();
}
function drawMagnifier() {
  const { x, y } = S.mouse;
  let variant = -1, px = 0;
  if (x >= PANEL.leftX && x <= PANEL.leftX + PANEL.w) { variant = 0; px = PANEL.leftX; }
  else if (x >= PANEL.rightX && x <= PANEL.rightX + PANEL.w) { variant = 1; px = PANEL.rightX; }
  if (variant < 0 || y < PANEL.y || y > PANEL.y + PANEL.h) return;
  const R = 98, zoom = 2.3;
  const lx = x - px, ly = y - PANEL.y;
  const srcW = (R * 2 / zoom) * 2, srcH = (R * 2 / zoom) * 2; // offscreen is 2x
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 24;
  circ(ctx, x, y, R, '#101830');
  ctx.shadowBlur = 0;
  ctx.beginPath(); ctx.arc(x, y, R - 3, 0, 7); ctx.clip();
  ctx.drawImage(sceneCanvas(S.level, variant),
    clamp(lx * 2 - srcW / 2, 0, PANEL.w * 2 - srcW), clamp(ly * 2 - srcH / 2, 0, PANEL.h * 2 - srcH),
    srcW, srcH, x - R, y - R, R * 2, R * 2);
  ctx.restore();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,246,224,0.8)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(x, y, R - 6, 0, 7); ctx.stroke();
  circ(ctx, x, y, 3, 'rgba(255,92,92,0.95)');
}
function drawPause() {
  ctx.fillStyle = 'rgba(6,9,24,0.72)'; ctx.fillRect(0, 0, W, H);
  const cw = 440, ch = 330, cx = W / 2 - cw / 2, cy = H / 2 - ch / 2;
  const g = ctx.createLinearGradient(cx, cy, cx, cy + ch);
  g.addColorStop(0, '#26335e'); g.addColorStop(1, '#141d3d');
  rrect(ctx, cx, cy, cw, ch, 22, g);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; rrectStroke(ctx, cx + 1, cy + 1, cw - 2, ch - 2, 21);
  text('Paused', W / 2, cy + 58, 42, CREAM, 'center', 'bold');
  text(LEVELS[S.level].name + '  ·  ' + leftCount() + ' of 8 left  ·  ' + fmtTime(S.elapsed), W / 2, cy + 102, 17, '#a9bde6');
  button('resume', W / 2 - 130, cy + 132, 260, 50, '▶  Resume', { primary: true, size: 19 });
  button('restart', W / 2 - 130, cy + 196, 260, 46, '↻  Restart level');
  button('menu', W / 2 - 130, cy + 254, 260, 46, '☰  Level select');
}

let titleBackdrop = null;
function drawTitle(now) {
  // harbor backdrop, full bleed, dimmed (painted once, then cached)
  if (!titleBackdrop) {
    titleBackdrop = document.createElement('canvas');
    titleBackdrop.width = W; titleBackdrop.height = H;
    drawHarbor(titleBackdrop.getContext('2d'), W, H, 0);
  }
  ctx.drawImage(titleBackdrop, 0, 0);
  const dim = ctx.createLinearGradient(0, 0, 0, H);
  dim.addColorStop(0, 'rgba(8,10,32,0.62)'); dim.addColorStop(0.5, 'rgba(8,10,32,0.42)'); dim.addColorStop(1, 'rgba(8,10,32,0.78)');
  ctx.fillStyle = dim; ctx.fillRect(0, 0, W, H);
  text('✦  A  S P O T - T H E - D I F F E R E N C E  V O Y A G E  ✦', W / 2, 52, 16, '#ffd98a', 'center', 'bold');
  ctx.save();
  ctx.shadowColor = 'rgba(242,193,78,0.55)'; ctx.shadowBlur = 34;
  text('Mirror Isles', W / 2, 118, 88, CREAM, 'center', 'bold');
  ctx.restore();
  text('Two pictures, eight secrets. Find every difference hiding in plain sight.', W / 2, 172, 21, '#e8ecff');
  const totalStars = Object.values(progress.stars).reduce((a, b) => a + b, 0);
  text('★ ' + totalStars + ' / 15 stars collected', W / 2, 204, 17, '#ffd98a', 'center', 'bold');
  // level cards with live scene thumbnails
  const cw = 224, gap = 16, x0 = (W - (cw * 5 + gap * 4)) / 2, cy = 238, ch = 308;
  LEVELS.forEach((lvl, i) => {
    const x = x0 + i * (cw + gap);
    const locked = i + 1 > progress.unlocked;
    const hover = S.mouse.x >= x && S.mouse.x <= x + cw && S.mouse.y >= cy && S.mouse.y <= cy + ch;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = hover && !locked ? 30 : 16; ctx.shadowOffsetY = 6;
    const g = ctx.createLinearGradient(x, cy, x, cy + ch);
    g.addColorStop(0, hover && !locked ? '#33457e' : '#26335e'); g.addColorStop(1, '#141d3d');
    rrect(ctx, x, cy, cw, ch, 16, g);
    ctx.restore();
    ctx.strokeStyle = hover && !locked ? GOLD : 'rgba(242,193,78,0.5)'; ctx.lineWidth = hover && !locked ? 2.6 : 1.6;
    rrectStroke(ctx, x + 1, cy + 1, cw - 2, ch - 2, 15);
    ctx.save();
    ctx.beginPath(); ctx.rect(x + 10, cy + 10, cw - 20, 150); ctx.clip();
    // centre-crop the scene so the thumbnail keeps its true proportions
    ctx.drawImage(sceneCanvas(i, 0), 0, 56, PANEL.w * 2, PANEL.w * 2 * 150 / (cw - 20), x + 10, cy + 10, cw - 20, 150);
    if (locked) { ctx.fillStyle = 'rgba(8,10,28,0.72)'; ctx.fillRect(x + 10, cy + 10, cw - 20, 150); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(242,193,78,0.65)'; ctx.lineWidth = 1.4;
    ctx.strokeRect(x + 10, cy + 10, cw - 20, 150);
    text('LEVEL ' + (i + 1), x + cw / 2, cy + 182, 13, lvl.accent, 'center', 'bold', 2);
    text(lvl.name, x + cw / 2, cy + 206, 19.5, CREAM, 'center', 'bold');
    const st = progress.stars[i] || 0;
    for (let sIdx = 0; sIdx < 3; sIdx++)
      drawStar(x + cw / 2 - 34 + sIdx * 34, cy + 240, 15, sIdx < st, now, 0);
    if (locked) text('🔒 Finish level ' + i + ' first', x + cw / 2, cy + 278, 14.5, '#8fa5d4');
    else if (progress.best[i]) text('Best score ' + progress.best[i], x + cw / 2, cy + 278, 14.5, '#a9bde6');
    else text('8 differences · 3 hints', x + cw / 2, cy + 278, 14.5, '#a9bde6');
    if (!locked) S.buttons.push({ id: 'level:' + i, x, y: cy, w: cw, h: ch });
  });
  text('Click a level — or press 1–5.   In game: click either panel · H hint · Z magnifier · arrows + Enter · P pause · M mute', W / 2, 592, 16.5, '#d6def8');
  button('sound', W / 2 - 90, 622, 180, 42, progress.muted ? '🔇 Sound off' : '🔊 Sound on');
  text('Every scene is painted live in code — no two voyages look quite alike.', W / 2, 692, 14.5, 'rgba(200,212,248,0.75)');
}

function drawComplete(now) {
  drawPlay(now);
  ctx.fillStyle = 'rgba(6,9,24,0.66)'; ctx.fillRect(0, 0, W, H);
  const st = S.finalStats || { stars: 3, accuracy: 1, time: 0, score: 0, timeBonus: 0, bestCombo: 1 };
  const cw = 560, ch = 452, cx = W / 2 - cw / 2, cy = H / 2 - ch / 2;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 10;
  const g = ctx.createLinearGradient(cx, cy, cx, cy + ch);
  g.addColorStop(0, '#2c3d75'); g.addColorStop(1, '#141d3d');
  rrect(ctx, cx, cy, cw, ch, 24, g);
  ctx.restore();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.6; rrectStroke(ctx, cx + 1, cy + 1, cw - 2, ch - 2, 23);
  ctx.strokeStyle = 'rgba(242,193,78,0.4)'; ctx.lineWidth = 1.2; rrectStroke(ctx, cx + 9, cy + 9, cw - 18, ch - 18, 18);
  text('✦  LEVEL COMPLETE  ✦', W / 2, cy + 46, 16, '#ffd98a', 'center', 'bold', 2);
  text(LEVELS[S.level].name, W / 2, cy + 84, 36, CREAM, 'center', 'bold');
  for (let i = 0; i < 3; i++)
    drawStar(W / 2 - 92 + i * 92, cy + 152, i === 1 ? 46 : 38, i < st.stars, now, S.frozen ? 0 : now - 900 + i * 260);
  const rows = [
    ['Score', String(st.score)],
    ['Time', fmtTime(st.time) + '   (speed bonus +' + st.timeBonus + ')'],
    ['Accuracy', Math.round(st.accuracy * 100) + '%'],
    ['Best combo', '×' + st.bestCombo],
  ];
  rows.forEach(([label, value], i) => {
    const ry = cy + 216 + i * 34;
    text(label, cx + 96, ry, 18, '#a9bde6', 'left');
    text(value, cx + cw - 96, ry, 19, CREAM, 'right', 'bold');
    if (i < rows.length - 1) {
      ctx.strokeStyle = 'rgba(160,180,230,0.22)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx + 96, ry + 17); ctx.lineTo(cx + cw - 96, ry + 17); ctx.stroke();
    }
  });
  const last = S.level >= LEVELS.length - 1;
  button('next', W / 2 - 262, cy + ch - 72, 250, 50, last ? '🏆 Finish voyage' : 'Next level  ▶', { primary: true, size: 19 });
  button('replay', W / 2 + 12, cy + ch - 72, 118, 50, '↻ Replay');
  button('menu', W / 2 + 142, cy + ch - 72, 120, 50, '☰ Levels');
}
function drawFinished(now) {
  ctx.drawImage(bgCanvas, 0, 0);
  const totalStars = Object.values(progress.stars).reduce((a, b) => a + b, 0);
  const totalScore = Object.values(progress.best).reduce((a, b) => a + b, 0);
  text('✦  V O Y A G E  C O M P L E T E  ✦', W / 2, 150, 17, '#ffd98a', 'center', 'bold');
  ctx.save(); ctx.shadowColor = 'rgba(242,193,78,0.55)'; ctx.shadowBlur = 34;
  text('Master of the Mirror Isles!', W / 2, 214, 58, CREAM, 'center', 'bold');
  ctx.restore();
  for (let i = 0; i < 5; i++) drawStar(W / 2 - 176 + i * 88, 300, 34, i < Math.round(totalStars / 3), now, 0);
  text(totalStars + ' / 15 stars   ·   best-score total ' + totalScore, W / 2, 362, 24, '#e8ecff', 'center', 'bold');
  text('All five isles searched, every secret found. Replay any level to chase a perfect three stars.', W / 2, 408, 18, '#a9bde6');
  button('menu', W / 2 - 150, 462, 300, 54, '☰  Choose a level', { primary: true, size: 19 });
  button('replay0', W / 2 - 150, 532, 300, 48, '↻  Sail again from level 1');
}

/* =====================================================================
   Input
   ===================================================================== */
function toLogical(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) / rect.width * W,
    y: (ev.clientY - rect.top) / rect.height * H,
  };
}
function pressButton(id, now) {
  sfx.click();
  if (id.startsWith('level:')) startLevel(Number(id.slice(6)));
  else if (id === 'hint') useHint(now);
  else if (id === 'lens') S.magnifier = !S.magnifier;
  else if (id === 'pause') S.paused = true;
  else if (id === 'resume') S.paused = false;
  else if (id === 'restart') startLevel(S.level);
  else if (id === 'replay') startLevel(S.level);
  else if (id === 'replay0') startLevel(0);
  else if (id === 'menu') { S.screen = 'title'; S.paused = false; }
  else if (id === 'sound') { progress.muted = !progress.muted; store.save(progress); }
  else if (id === 'next') {
    if (S.level >= LEVELS.length - 1) S.screen = 'finished';
    else startLevel(S.level + 1);
  }
}
canvas.addEventListener('pointermove', (ev) => { S.mouse = toLogical(ev); });
canvas.addEventListener('pointerdown', (ev) => {
  const p = toLogical(ev); S.mouse = p;
  const now = performance.now();
  // topmost button wins (later registrations draw on top)
  for (let i = S.buttons.length - 1; i >= 0; i--) {
    const b = S.buttons[i];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      pressButton(b.id, now);
      return;
    }
  }
  S.kb = false;
  markAt(p.x, p.y, now);
});
window.addEventListener('keydown', (ev) => {
  const now = performance.now();
  const key = ev.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) ev.preventDefault();
  if (key === 'm') { progress.muted = !progress.muted; store.save(progress); return; }
  if (S.screen === 'title') {
    const n = Number(key);
    if (n >= 1 && n <= 5 && n <= progress.unlocked) startLevel(n - 1);
    if (key === 'enter' || key === ' ') startLevel(0);
    return;
  }
  if (S.screen === 'complete') {
    if (key === 'enter' || key === ' ') pressButton('next', now);
    if (key === 'r') startLevel(S.level);
    if (key === 'escape') S.screen = 'title';
    return;
  }
  if (S.screen === 'finished') {
    if (key === 'enter' || key === ' ' || key === 'escape') S.screen = 'title';
    return;
  }
  // play screen
  const step = ev.shiftKey ? 52 : 19;
  const moves = {
    arrowleft: [-step, 0], a: [-step, 0], arrowright: [step, 0], d: [step, 0],
    arrowup: [0, -step], w: [0, -step], arrowdown: [0, step], s: [0, step],
  };
  if (moves[key]) {
    S.kb = true;
    S.cursor.x = clamp(S.cursor.x + moves[key][0], 20, W - 20);
    S.cursor.y = clamp(S.cursor.y + moves[key][1], PANEL.y + 8, PANEL.y + PANEL.h - 8);
    // hop the reticle across the gutter between panels
    if (S.cursor.x > PANEL.leftX + PANEL.w && S.cursor.x < PANEL.rightX)
      S.cursor.x = moves[key][0] > 0 ? PANEL.rightX + 14 : PANEL.leftX + PANEL.w - 14;
    return;
  }
  if (key === 'enter' || key === ' ') { S.kb = true; markAt(S.cursor.x, S.cursor.y, now); }
  else if (key === 'h') useHint(now);
  else if (key === 'z' || key === 'l') S.magnifier = !S.magnifier;
  else if (key === 'r') startLevel(S.level);
  else if (key === 'p' || key === 'escape') S.paused = !S.paused;
});

/* =====================================================================
   Screenshot / test hooks: ?shot=title | play&level=1&found=3 | complete&level=1
   ===================================================================== */
(function applyShotParams() {
  const q = new URLSearchParams(location.search);
  const shot = q.get('shot');
  if (!shot) return;
  S.frozen = true;
  const level = clamp((Number(q.get('level')) || 1) - 1, 0, LEVELS.length - 1);
  if (shot === 'title') { S.screen = 'title'; progress.unlocked = 5; }
  else if (shot === 'play') {
    startLevel(level);
    const found = clamp(Number(q.get('found')) || 0, 0, 7);
    const spread = [0, 3, 6, 1, 4, 7, 2, 5]; // well-spread markers for screenshots
    for (let i = 0; i < found; i++) S.found.add(spread[i]);
    S.score = found * 125; S.combo = found; S.bestCombo = found;
    S.elapsed = 84; S.hintsLeft = 2; S.hintsUsed = 1;
    toast('+' + (100 + Math.max(0, found - 1) * 25) + '  ·  ' + LEVELS[level].diffs[spread[Math.max(0, found - 1)]].label, performance.now() + 1e9);
    S.toastUntil = performance.now() + 1e9;
  } else if (shot === 'complete') {
    startLevel(level);
    for (let i = 0; i < 8; i++) S.found.add(i);
    S.elapsed = 96; S.mistakes = 1; S.combo = 8; S.bestCombo = 8; S.score = 1150;
    S.finalStats = { stars: 3, accuracy: 8 / 9, time: 96, score: 1150, timeBonus: 108, bestCombo: 8 };
    S.screen = 'complete';
  }
})();
window.__mirror = {
  get state() {
    return {
      screen: S.screen, level: S.level + 1, found: S.found.size, left: leftCount(),
      score: S.score, hintsLeft: S.hintsLeft, mistakes: S.mistakes, paused: S.paused,
      magnifier: S.magnifier, muted: progress.muted,
    };
  },
  diffPos(i, panel) {
    const d = LEVELS[S.level].diffs[i];
    return { x: (panel ? PANEL.rightX : PANEL.leftX) + d.x * PANEL.w, y: PANEL.y + d.y * PANEL.h };
  },
};

/* =====================================================================
   Main loop
   ===================================================================== */
let lastT = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastT) / 1000);
  lastT = now;
  if (S.screen === 'play' && !S.paused && !S.frozen) S.elapsed += dt;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  S.buttons = [];
  if (S.screen === 'title') drawTitle(now);
  else if (S.screen === 'play') drawPlay(now);
  else if (S.screen === 'complete') drawComplete(now);
  else drawFinished(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
