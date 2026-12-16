'use strict';
/* Lantern Atlas — painter.js
 * Shared canvas painting primitives. Every scene is drawn in a fixed
 * 1000 x 860 "scene space"; callers scale the context before painting,
 * so all coordinates below are resolution independent.
 * One job per function: colour maths, sky furniture, trees, lanterns,
 * water, and the final grain/vignette pass that unifies a panel. */

window.LanternAtlas = window.LanternAtlas || {};

const Painter = (() => {
  const SCENE_W = 1000;
  const SCENE_H = 860;

  /* Deterministic RNG so the left and right panels of a scene are
   * pixel-identical except for the deliberate differences. */
  function makeRng(seed) {
    let state = seed >>> 0;
    return function next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgba(hex, alpha) {
    const [r, g, b] = hexToRgb(hex);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  /* Blend two hex colours; t=0 gives a, t=1 gives b. */
  function mix(a, b, t) {
    const ca = hexToRgb(a);
    const cb = hexToRgb(b);
    const out = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
    return `rgb(${out[0]},${out[1]},${out[2]})`;
  }

  function verticalGradient(ctx, stops, y0 = 0, y1 = SCENE_H) {
    const grad = ctx.createLinearGradient(0, y0, 0, y1);
    for (const [offset, colour] of stops) grad.addColorStop(offset, colour);
    return grad;
  }

  function fillSky(ctx, stops) {
    ctx.fillStyle = verticalGradient(ctx, stops);
    ctx.fillRect(0, 0, SCENE_W, SCENE_H);
  }

  /* Soft radial halo — lantern glow, moon glow, lamp glow. */
  function glowDisc(ctx, x, y, radius, colour, alpha) {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
    grad.addColorStop(0, rgba(colour, alpha));
    grad.addColorStop(0.55, rgba(colour, alpha * 0.35));
    grad.addColorStop(1, rgba(colour, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  function disc(ctx, x, y, radius, colour) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  function ellipse(ctx, x, y, rx, ry, colour, rotation = 0) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
    ctx.fill();
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.arcTo(x + w, y, x + w, y + rr, rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
    ctx.lineTo(x + rr, y + h);
    ctx.arcTo(x, y + h, x, y + h - rr, rr);
    ctx.lineTo(x, y + rr);
    ctx.arcTo(x, y, x + rr, y, rr);
    ctx.closePath();
  }

  function fillRoundRect(ctx, x, y, w, h, r, colour) {
    ctx.fillStyle = colour;
    roundRectPath(ctx, x, y, w, h, r);
    ctx.fill();
  }

  /* Filled silhouette from a list of [x, y] ridge points, closed at baseY. */
  function ridge(ctx, points, baseY, colour) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(points[0][0], baseY);
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.lineTo(points[points.length - 1][0], baseY);
    ctx.closePath();
    ctx.fill();
  }

  function starField(ctx, rng, count, yMax, colour = '#ffffff') {
    for (let i = 0; i < count; i++) {
      const x = rng() * SCENE_W;
      const y = rng() * yMax;
      const r = 0.8 + rng() * 1.9;
      const twinkle = 0.35 + rng() * 0.65;
      ctx.fillStyle = rgba(colour, twinkle * (1 - y / (yMax * 1.6)));
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      if (r > 2.2) {
        ctx.strokeStyle = rgba(colour, twinkle * 0.5);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x - r * 3, y);
        ctx.lineTo(x + r * 3, y);
        ctx.moveTo(x, y - r * 3);
        ctx.lineTo(x, y + r * 3);
        ctx.stroke();
      }
    }
  }

  /* Moon with optional crescent bite and crater shading. The crescent
   * is a clipped path (outer arc minus inner arc), never an erase, so
   * the halo behind it survives. */
  function moonDisc(ctx, x, y, radius, options = {}) {
    const colour = options.colour || '#f6ecd2';
    glowDisc(ctx, x, y, radius * 3.4, colour, 0.35);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    if (options.crescent) {
      ctx.arc(x + radius * 0.55, y - radius * 0.28, radius * 0.88, 0, Math.PI * 2, true);
    }
    ctx.clip();
    disc(ctx, x, y, radius, colour);
    const rng = makeRng(4242);
    for (let i = 0; i < 7; i++) {
      const a = rng() * Math.PI * 2;
      const d = rng() * radius * 0.62;
      ellipse(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d,
        radius * (0.08 + rng() * 0.13), radius * (0.06 + rng() * 0.1),
        rgba('#cbb98f', 0.35));
    }
    ctx.restore();
  }

  /* Puffy layered cloud; lit underside via a second offset pass. */
  function cloudPuff(ctx, x, y, scale, colour, alpha, rng) {
    ctx.save();
    ctx.globalAlpha = alpha;
    const puffs = 7;
    for (let i = 0; i < puffs; i++) {
      const px = x + (i - puffs / 2) * 34 * scale + (rng() - 0.5) * 18 * scale;
      const py = y + Math.sin(i * 1.7) * 9 * scale + (rng() - 0.5) * 8 * scale;
      const pr = (26 + rng() * 22) * scale * (1 - Math.abs(i - puffs / 2) / (puffs * 0.85));
      ellipse(ctx, px, py, pr * 1.5, pr * 0.62, colour);
    }
    ctx.restore();
  }

  /* Distant bird: two arcs, flap lifts the wingtips. */
  function birdSilhouette(ctx, x, y, size, colour, flap = 0) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = Math.max(1.6, size * 0.14);
    ctx.lineCap = 'round';
    const lift = flap * size * 0.35;
    ctx.beginPath();
    ctx.moveTo(x - size, y - lift);
    ctx.quadraticCurveTo(x - size * 0.45, y + size * 0.32, x, y);
    ctx.quadraticCurveTo(x + size * 0.45, y + size * 0.32, x + size, y - lift);
    ctx.stroke();
  }

  function pineTree(ctx, x, baseY, height, colours, rng, snow = false) {
    const trunkW = height * 0.045;
    ctx.fillStyle = colours.trunk;
    ctx.fillRect(x - trunkW / 2, baseY - height * 0.16, trunkW, height * 0.16);
    const tiers = 5;
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers;
      const tierY = baseY - height * (0.1 + t * 0.78);
      const tierW = height * 0.46 * (1 - t * 0.72);
      const tierH = height * 0.3;
      ctx.fillStyle = mix(colours.dark, colours.light, t * 0.8);
      ctx.beginPath();
      ctx.moveTo(x - tierW / 2, tierY);
      ctx.quadraticCurveTo(x - tierW * 0.18, tierY - tierH * 0.55, x, tierY - tierH);
      ctx.quadraticCurveTo(x + tierW * 0.18, tierY - tierH * 0.55, x + tierW / 2, tierY);
      ctx.quadraticCurveTo(x, tierY + tierH * 0.14, x - tierW / 2, tierY);
      ctx.fill();
      if (snow) {
        ctx.fillStyle = 'rgba(240,247,255,0.85)';
        ctx.beginPath();
        ctx.moveTo(x - tierW * 0.3, tierY - tierH * 0.34);
        ctx.quadraticCurveTo(x, tierY - tierH * 1.02, x + tierW * 0.3, tierY - tierH * 0.34);
        ctx.quadraticCurveTo(x, tierY - tierH * 0.18, x - tierW * 0.3, tierY - tierH * 0.34);
        ctx.fill();
      }
    }
    if (rng) {
      for (let i = 0; i < 6; i++) {
        const px = x + (rng() - 0.5) * height * 0.3;
        const py = baseY - height * (0.25 + rng() * 0.6);
        disc(ctx, px, py, 2.2, rgba('#ffffff', 0.25));
      }
    }
  }

  /* Cherry / blossom tree: gnarled trunk, cloud canopy of petal discs. */
  function blossomTree(ctx, x, baseY, height, rng, petal, petalDark) {
    ctx.strokeStyle = '#3a2a33';
    ctx.lineCap = 'round';
    ctx.lineWidth = height * 0.055;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + height * 0.05, baseY - height * 0.4, x - height * 0.04, baseY - height * 0.62);
    ctx.stroke();
    ctx.lineWidth = height * 0.032;
    const branches = [[-0.3, 0.78], [0.26, 0.84], [-0.08, 0.95], [0.34, 0.66]];
    for (const [dx, dy] of branches) {
      ctx.beginPath();
      ctx.moveTo(x - height * 0.02, baseY - height * 0.55);
      ctx.quadraticCurveTo(
        x + dx * height * 0.55, baseY - height * (dy - 0.12),
        x + dx * height, baseY - height * dy);
      ctx.stroke();
    }
    const canopy = [[-0.3, 0.82, 0.3], [0.26, 0.88, 0.32], [-0.04, 1.0, 0.34], [0.36, 0.7, 0.24], [-0.38, 0.66, 0.22]];
    for (const [dx, dy, r] of canopy) {
      const cx = x + dx * height;
      const cy = baseY - dy * height;
      const cr = r * height;
      for (let i = 0; i < 26; i++) {
        const a = rng() * Math.PI * 2;
        const d = Math.sqrt(rng()) * cr;
        const shade = rng();
        disc(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.72,
          cr * (0.16 + rng() * 0.2), mix(petalDark, petal, shade));
      }
      glowDisc(ctx, cx, cy, cr * 1.15, petal, 0.16);
    }
  }

  function palmTree(ctx, x, baseY, height, rng, options = {}) {
    const lean = options.lean ?? 0.22;
    const topX = x + lean * height;
    const topY = baseY - height;
    ctx.strokeStyle = options.trunk || '#6b4a2f';
    ctx.lineCap = 'round';
    ctx.lineWidth = height * 0.045;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + lean * height * 0.3, baseY - height * 0.55, topX, topY);
    ctx.stroke();
    ctx.lineWidth = height * 0.016;
    ctx.strokeStyle = rgba('#3d2817', 0.55);
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      const px = x + lean * height * t * t * 1.4;
      const py = baseY - height * t;
      ctx.beginPath();
      ctx.moveTo(px - height * 0.03, py);
      ctx.lineTo(px + height * 0.03, py - height * 0.012);
      ctx.stroke();
    }
    const fronds = options.fronds ?? 9;
    for (let i = 0; i < fronds; i++) {
      const angle = (i / fronds) * Math.PI * 1.15 - Math.PI * 0.08;
      const len = height * (0.42 + rng() * 0.14);
      const endX = topX + Math.cos(angle) * len;
      const endY = topY - Math.sin(angle) * len * 0.55 + len * 0.34;
      ctx.strokeStyle = mix(options.frondDark || '#1d5c3a', options.frond || '#2e8b57', rng());
      ctx.lineWidth = height * 0.02;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(
        topX + Math.cos(angle) * len * 0.55,
        topY - Math.sin(angle) * len * 0.62,
        endX, endY);
      ctx.stroke();
      ctx.lineWidth = height * 0.008;
      for (let j = 1; j <= 4; j++) {
        const t = j / 5;
        const fx = topX + (endX - topX) * t;
        const fy = topY + (endY - topY) * t - Math.sin(t * Math.PI) * len * 0.16;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx + height * 0.05, fy + height * 0.07);
        ctx.stroke();
      }
    }
    const coconuts = options.coconuts ?? 3;
    for (let i = 0; i < coconuts; i++) {
      disc(ctx, topX + (i - (coconuts - 1) / 2) * height * 0.055,
        topY + height * 0.045, height * 0.032, options.coconut || '#7a5a33');
    }
    if (options.dates) {
      for (let i = 0; i < 12; i++) {
        disc(ctx, topX - height * 0.07 + (rng() - 0.5) * height * 0.05,
          topY + height * (0.06 + rng() * 0.1), height * 0.016, options.dates);
      }
    }
  }

  /* Paper lantern with ribs, caps and a warm halo when lit. */
  function lanternOrb(ctx, x, y, radius, colour, lit = true) {
    if (lit) glowDisc(ctx, x, y, radius * 3.1, colour, 0.5);
    const grad = ctx.createRadialGradient(
      x - radius * 0.3, y - radius * 0.35, radius * 0.1, x, y, radius * 1.15);
    grad.addColorStop(0, lit ? mix(colour, '#ffffff', 0.55) : mix(colour, '#222222', 0.25));
    grad.addColorStop(1, lit ? colour : mix(colour, '#111111', 0.45));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 0.86, radius, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba('#000000', 0.18);
    ctx.lineWidth = 1.4;
    for (const t of [-0.55, -0.28, 0, 0.28, 0.55]) {
      ctx.beginPath();
      ctx.ellipse(x, y, radius * 0.86 * Math.cos(t * 1.2), radius, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#2b1d16';
    ctx.fillRect(x - radius * 0.34, y - radius - 4, radius * 0.68, 6);
    ctx.fillRect(x - radius * 0.34, y + radius - 2, radius * 0.68, 6);
    ctx.strokeStyle = rgba('#2b1d16', 0.8);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + radius + 4);
    ctx.lineTo(x, y + radius + radius * 0.55);
    ctx.stroke();
    disc(ctx, x, y + radius + radius * 0.62, radius * 0.12, '#c0392b');
  }

  /* Catenary string of small glowing bulbs between two anchor points. */
  function stringLights(ctx, x1, y1, x2, y2, sag, count, colours, options = {}) {
    ctx.strokeStyle = rgba('#101018', 0.65);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2);
    ctx.stroke();
    for (let i = 0; i < count; i++) {
      if (options.skip === i) continue;
      const t = count === 1 ? 0.5 : i / (count - 1);
      const mt = 1 - t;
      const bx = mt * mt * x1 + 2 * mt * t * ((x1 + x2) / 2) + t * t * x2;
      const by = mt * mt * y1 + 2 * mt * t * (Math.max(y1, y2) + sag) + t * t * y2;
      const colour = colours[i % colours.length];
      ctx.strokeStyle = rgba('#101018', 0.7);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx, by + 9);
      ctx.stroke();
      glowDisc(ctx, bx, by + 16, 26, colour, 0.55);
      disc(ctx, bx, by + 16, 6.5, mix(colour, '#ffffff', 0.45));
      disc(ctx, bx, by + 16, 3.4, '#fff8e6');
    }
  }

  /* Warm lit window with frame, cross mullions and optional curtains. */
  function litWindow(ctx, x, y, w, h, options = {}) {
    const lit = options.lit !== false;
    if (lit) glowDisc(ctx, x + w / 2, y + h / 2, Math.max(w, h) * 1.15, options.glow || '#ffb84d', 0.34);
    ctx.fillStyle = options.frame || '#241a20';
    ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    if (lit) {
      grad.addColorStop(0, options.top || '#ffe3a3');
      grad.addColorStop(1, options.bottom || '#ff9d45');
    } else {
      grad.addColorStop(0, '#2c3444');
      grad.addColorStop(1, '#171d29');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
    if (lit && options.curtain) {
      ctx.fillStyle = rgba(options.curtain, 0.85);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w * 0.34, y);
      ctx.quadraticCurveTo(x + w * 0.16, y + h * 0.5, x + w * 0.3, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + w, y);
      ctx.lineTo(x + w * 0.66, y);
      ctx.quadraticCurveTo(x + w * 0.84, y + h * 0.5, x + w * 0.7, y + h);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = options.frame || '#241a20';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w / 2, y + h);
    ctx.moveTo(x, y + h / 2);
    ctx.lineTo(x + w, y + h / 2);
    ctx.stroke();
  }

  /* Horizontal shimmer streaks on a water band. */
  function waterStreaks(ctx, rng, y0, y1, colour, count, alpha = 0.5) {
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const y = y0 + rng() * (y1 - y0);
      const depth = (y - y0) / (y1 - y0);
      const len = 14 + rng() * 70 * (0.4 + depth);
      const x = rng() * SCENE_W;
      ctx.strokeStyle = rgba(colour, alpha * (0.25 + rng() * 0.75));
      ctx.lineWidth = 1.4 + depth * 2.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y);
      ctx.stroke();
    }
  }

  /* Vertical broken reflection column under a light source. */
  function reflectionColumn(ctx, rng, x, y0, y1, width, colour) {
    ctx.lineCap = 'round';
    const rows = Math.floor((y1 - y0) / 11);
    for (let i = 0; i < rows; i++) {
      const t = i / rows;
      const y = y0 + t * (y1 - y0);
      const w = width * (0.35 + t * 0.9) * (0.5 + rng() * 0.8);
      const cx = x + (rng() - 0.5) * width * 0.7;
      ctx.strokeStyle = rgba(colour, 0.55 * (1 - t * 0.75));
      ctx.lineWidth = 2.4 + t * 3;
      ctx.beginPath();
      ctx.moveTo(cx - w / 2, y);
      ctx.lineTo(cx + w / 2, y);
      ctx.stroke();
    }
  }

  /* Film grain + vignette: the unifying finish for every panel. */
  function grainAndVignette(ctx, rng) {
    const vignette = ctx.createRadialGradient(
      SCENE_W / 2, SCENE_H / 2, SCENE_H * 0.42,
      SCENE_W / 2, SCENE_H / 2, SCENE_H * 0.95);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(5,4,18,0.42)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, SCENE_W, SCENE_H);
    for (let i = 0; i < 900; i++) {
      const x = rng() * SCENE_W;
      const y = rng() * SCENE_H;
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(x, y, 1.6, 1.6);
    }
  }

  return {
    SCENE_W, SCENE_H, makeRng, rgba, mix, verticalGradient, fillSky,
    glowDisc, disc, ellipse, roundRectPath, fillRoundRect, ridge,
    starField, moonDisc, cloudPuff, birdSilhouette, pineTree,
    blossomTree, palmTree, lanternOrb, stringLights, litWindow,
    waterStreaks, reflectionColumn, grainAndVignette,
  };
})();

window.LanternAtlas.Painter = Painter;
