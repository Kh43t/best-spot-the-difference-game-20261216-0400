'use strict';
/* Lantern Atlas — scenes.js
 * The six illustrated places. Each scene is data plus one paint function:
 *   diffs  the eight deliberate differences (normalised x/y, r in panel
 *          widths) with a player-facing label for the found toast
 *   paint  draws the whole panel in 1000x860 scene space; `on(id)` is
 *          true only for the right-hand panel, where that difference is
 *          switched on. Everything else must be identical on both sides,
 *          so all randomness comes from a per-scene seeded RNG. */

window.LanternAtlas = window.LanternAtlas || {};

const Scenes = (() => {
  const P = window.LanternAtlas.Painter;

  /* Small helpers shared by several scenes. */

  function glyphStrokes(ctx, x, y, w, h, colour, seed) {
    /* Abstract sign-writing: a few confident brush strokes. */
    const rng = P.makeRng(seed);
    ctx.strokeStyle = colour;
    ctx.lineCap = 'round';
    const rows = 3;
    for (let r = 0; r < rows; r++) {
      const cy = y + (r + 0.5) * (h / rows);
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.2, cy - h / rows * 0.28);
      ctx.lineTo(x + w * 0.8, cy - h / rows * 0.28);
      ctx.stroke();
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(x + w * (0.35 + rng() * 0.3), cy - h / rows * 0.34);
      ctx.lineTo(x + w * (0.3 + rng() * 0.35), cy + h / rows * 0.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + w * 0.25, cy + h / rows * 0.05);
      ctx.quadraticCurveTo(x + w * 0.55, cy + h / rows * 0.32, x + w * 0.78, cy - h / rows * 0.02);
      ctx.stroke();
    }
  }

  function roofTiles(ctx, x, y, w, h, colour, rng) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(x - 14, y + h);
    ctx.quadraticCurveTo(x + w / 2, y - h * 0.55, x + w + 14, y + h);
    ctx.lineTo(x + w + 4, y + h + 12);
    ctx.quadraticCurveTo(x + w / 2, y - h * 0.3, x - 4, y + h + 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 2;
    for (let i = 1; i < 7; i++) {
      const tx = x + (w / 7) * i;
      ctx.beginPath();
      ctx.moveTo(tx, y + h * 0.12);
      ctx.lineTo(tx + (i - 3.5) * 3, y + h + 8);
      ctx.stroke();
    }
    if (rng) {
      for (let i = 0; i < 8; i++) {
        P.disc(ctx, x + rng() * w, y + rng() * h * 0.7, 2.4, 'rgba(255,220,180,0.20)');
      }
    }
  }

  function stoneLantern(ctx, x, baseY, height, lit) {
    const stone = '#4c4a58';
    const stoneDark = '#37354a';
    ctx.fillStyle = stoneDark;
    ctx.fillRect(x - height * 0.16, baseY - height * 0.08, height * 0.32, height * 0.08);
    ctx.fillStyle = stone;
    ctx.fillRect(x - height * 0.055, baseY - height * 0.52, height * 0.11, height * 0.46);
    ctx.fillRect(x - height * 0.15, baseY - height * 0.58, height * 0.3, height * 0.07);
    if (lit) P.glowDisc(ctx, x, baseY - height * 0.72, height * 0.42, '#ffb84d', 0.55);
    ctx.fillStyle = lit ? '#ffd98a' : '#2c2a3a';
    ctx.fillRect(x - height * 0.11, baseY - height * 0.84, height * 0.22, height * 0.24);
    ctx.strokeStyle = stoneDark;
    ctx.lineWidth = 3;
    ctx.strokeRect(x - height * 0.11, baseY - height * 0.84, height * 0.22, height * 0.24);
    ctx.fillStyle = stone;
    ctx.beginPath();
    ctx.moveTo(x - height * 0.24, baseY - height * 0.84);
    ctx.quadraticCurveTo(x, baseY - height * 1.12, x + height * 0.24, baseY - height * 0.84);
    ctx.closePath();
    ctx.fill();
    P.disc(ctx, x, baseY - height * 1.04, height * 0.05, stoneDark);
  }

  function catSilhouette(ctx, x, baseY, size, colour) {
    /* Sitting cat, tail curled around its paws. */
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(x, baseY - size * 0.34, size * 0.34, size * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    P.disc(ctx, x + size * 0.08, baseY - size * 0.86, size * 0.27, colour);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + size * 0.08 + s * size * 0.2, baseY - size * 1.02);
      ctx.lineTo(x + size * 0.08 + s * size * 0.26, baseY - size * 1.3);
      ctx.lineTo(x + size * 0.08 + s * size * 0.02, baseY - size * 1.08);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = colour;
    ctx.lineWidth = size * 0.13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - size * 0.3, baseY - size * 0.12);
    ctx.quadraticCurveTo(x - size * 0.72, baseY - size * 0.02, x + size * 0.34, baseY - size * 0.04);
    ctx.stroke();
  }

  /* ------------------------------------------------------------------ */
  /* 1 · Kyoto Lantern Street — dusk canal, torii, paper lanterns.      */
  /* ------------------------------------------------------------------ */

  function paintKyoto(ctx, on) {
    const rng = P.makeRng(1101);
    P.fillSky(ctx, [[0, '#141b38'], [0.34, '#3c2a58'], [0.58, '#8a4468'], [0.76, '#e07a52'], [1, '#f2a65a']]);
    P.starField(ctx, rng, 130, 300, '#ffe9c9');
    P.moonDisc(ctx, 815, 118, 44, { crescent: on('moon-crescent') });
    P.cloudPuff(ctx, 240, 120, 1.15, '#5a3a63', 0.75, rng);
    P.cloudPuff(ctx, 560, 84, 0.9, '#4a3060', 0.7, rng);
    P.cloudPuff(ctx, 120, 210, 0.8, '#7a4468', 0.55, rng);
    for (let i = 0; i < 6; i++) {
      P.birdSilhouette(ctx, 150 + i * 52 + rng() * 20, 150 + (i % 3) * 26, 13, 'rgba(20,16,38,0.8)', rng());
    }

    /* Layered mountain silhouettes. */
    P.ridge(ctx, [[0, 470], [150, 372], [300, 448], [470, 352], [640, 442], [800, 366], [1000, 452]], 640, '#43305e');
    P.ridge(ctx, [[0, 540], [190, 452], [380, 528], [580, 446], [790, 530], [1000, 470]], 660, '#31234c');

    /* Five-storey pagoda, right background. */
    (function pagoda(cx, baseY, h) {
      ctx.fillStyle = '#241a3d';
      ctx.fillRect(cx - 7, baseY - h - 34, 14, 40);
      P.disc(ctx, cx, baseY - h - 40, 7, '#e8b34b');
      for (let i = 0; i < 5; i++) {
        const t = i / 5;
        const w = 118 * (1 - t * 0.52);
        const y = baseY - (i + 1) * (h / 5);
        ctx.fillStyle = i % 2 ? '#2e2150' : '#382863';
        ctx.fillRect(cx - w * 0.32, y + 16, w * 0.64, h / 5 - 14);
        ctx.fillStyle = '#1c1433';
        ctx.beginPath();
        ctx.moveTo(cx - w / 2, y + 20);
        ctx.quadraticCurveTo(cx, y - 16, cx + w / 2, y + 20);
        ctx.quadraticCurveTo(cx, y + 6, cx - w / 2, y + 20);
        ctx.fill();
        P.litWindow(ctx, cx - 9, y + 30, 18, 24, { frame: '#1c1433' });
      }
    })(884, 618, 300);

    /* Machiya townhouses lining the street. */
    function townhouse(x, w, topY, baseY, wall, signColour, seed) {
      const r = P.makeRng(seed);
      ctx.fillStyle = wall;
      ctx.fillRect(x, topY, w, baseY - topY);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      for (let i = 0; i < 5; i++) ctx.fillRect(x + (w / 5) * i, topY, 3, baseY - topY);
      roofTiles(ctx, x - 6, topY - 34, w + 12, 40, '#2a2140', r);
      const cols = Math.max(2, Math.round(w / 62));
      for (let row = 0; row < 2; row++) {
        for (let c = 0; c < cols; c++) {
          const wx = x + 16 + c * ((w - 32) / cols);
          const wy = topY + 34 + row * 92;
          if (wy + 58 > baseY - 96) continue;
          P.litWindow(ctx, wx, wy, 34, 52, { lit: r() > 0.3, curtain: '#7a2e3f' });
        }
      }
      /* Vertical shop sign with brush glyphs. */
      const signX = x + w - 40;
      P.fillRoundRect(ctx, signX, topY + 30, 30, 118, 5, signColour);
      glyphStrokes(ctx, signX + 3, topY + 38, 24, 102, '#fff3d6', seed + 7);
    }
    townhouse(-16, 196, 330, 706, '#5a3b4a', '#a83232', 21);
    townhouse(178, 150, 386, 706, '#4c3550', '#1f6f6b', 22);
    townhouse(676, 142, 392, 706, '#53394f', '#b45a1b', 23);
    townhouse(826, 190, 336, 706, '#5f3d47', '#31549e', 24);

    /* Big glowing shop window, lower left (difference: goes dark). */
    P.litWindow(ctx, 34, 556, 118, 118, {
      lit: !on('shop-window-dark'), curtain: '#8a2e3f',
      top: '#ffe9b0', bottom: '#ff9d45',
    });
    if (!on('shop-window-dark')) {
      /* Silhouetted jars and a hanging lamp inside the shop. */
      ctx.fillStyle = 'rgba(90,40,30,0.75)';
      for (let i = 0; i < 4; i++) {
        const jx = 52 + i * 27;
        ctx.beginPath();
        ctx.ellipse(jx, 648, 10, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(jx - 5, 626, 10, 8);
      }
      P.lanternOrb(ctx, 93, 592, 15, '#ffcf7a', true);
    }
    /* Matching window lower right, always lit. */
    P.litWindow(ctx, 852, 560, 112, 112, { curtain: '#274b63', top: '#ffe9b0', bottom: '#ff9d45' });
    P.lanternOrb(ctx, 908, 596, 14, '#7ad0c9', true);

    /* Vermillion torii at the end of the street. */
    (function torii(cx, baseY) {
      const red = '#c73e2e';
      const redDark = '#9c2b20';
      ctx.fillStyle = redDark;
      ctx.fillRect(cx - 86, baseY - 238, 30, 238);
      ctx.fillRect(cx + 56, baseY - 238, 30, 238);
      ctx.fillStyle = 'rgba(255,190,140,0.35)';
      ctx.fillRect(cx - 86, baseY - 238, 7, 238);
      ctx.fillRect(cx + 56, baseY - 238, 7, 238);
      ctx.fillStyle = red;
      ctx.beginPath();
      ctx.moveTo(cx - 150, baseY - 252);
      ctx.quadraticCurveTo(cx, baseY - 292, cx + 150, baseY - 252);
      ctx.lineTo(cx + 142, baseY - 222);
      ctx.quadraticCurveTo(cx, baseY - 256, cx - 142, baseY - 222);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(cx - 112, baseY - 196, 224, 20);
      ctx.fillRect(cx - 13, baseY - 222, 26, 30);
      P.glowDisc(ctx, cx, baseY - 240, 150, '#ff9d5c', 0.20);
      if (!on('torii-banner')) {
        /* Indigo noren banner hanging from the top beam. */
        ctx.fillStyle = '#2b3a7a';
        ctx.fillRect(cx - 26, baseY - 220, 52, 104);
        ctx.fillStyle = '#22305f';
        ctx.fillRect(cx - 26, baseY - 220, 52, 12);
        ctx.strokeStyle = '#f2e3bb';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, baseY - 168, 17, 0, Math.PI * 2);
        ctx.stroke();
        glyphStrokes(ctx, cx - 13, baseY - 152, 26, 30, '#f2e3bb', 99);
      }
    })(500, 700);

    /* Sunset glow pooling behind the torii. */
    P.glowDisc(ctx, 500, 560, 300, '#ff9d5c', 0.4);
    P.glowDisc(ctx, 500, 600, 170, '#ffb35c', 0.35);

    /* Blossom trees framing the street. */
    P.blossomTree(ctx, 322, 712, 278, P.makeRng(31), '#f6b8cd', '#c96f96');
    if (on('blossom-green')) {
      P.blossomTree(ctx, 892, 716, 302, P.makeRng(32), '#7fc46a', '#3e7d46');
    } else {
      P.blossomTree(ctx, 892, 716, 302, P.makeRng(32), '#f6b8cd', '#c96f96');
    }

    /* Two catenary strings of bulbs across the street. */
    P.stringLights(ctx, 52, 196, 948, 176, 96, 13,
      ['#ffb84d', '#ff7a6b', '#ffd98a', '#7ad0c9'],
      { skip: on('string-bulb-missing') ? 4 : -1 });
    P.stringLights(ctx, 96, 306, 904, 292, 74, 11,
      ['#ffd98a', '#ff9db0', '#ffb84d', '#9fd8ff'], {});

    /* Foreground paper lanterns on poles. */
    function poleLantern(x, baseY, topY, radius, colour) {
      ctx.strokeStyle = '#241a2e';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.lineTo(x, topY);
      ctx.stroke();
      P.lanternOrb(ctx, x, topY + radius + 8, radius, colour, true);
    }
    poleLantern(150, 716, 232, 54, on('big-lantern-pink') ? '#ff6fa5' : '#ffb84d');
    poleLantern(742, 716, 272, 42, '#3fbfae');

    /* Stone embankment and the cat who owns it. */
    ctx.fillStyle = '#3d3654';
    ctx.fillRect(0, 700, 1000, 30);
    ctx.fillStyle = 'rgba(255,205,160,0.16)';
    ctx.fillRect(0, 700, 1000, 5);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    for (let x = 40; x < 1000; x += 84) {
      ctx.beginPath();
      ctx.moveTo(x, 702);
      ctx.lineTo(x - 8, 728);
      ctx.stroke();
    }
    stoneLantern(ctx, 402, 706, 108, true);
    stoneLantern(ctx, 612, 706, 108, true);
    if (!on('cat-missing')) catSilhouette(ctx, 748, 702, 62, '#191426');

    /* Canal with lantern reflections and a moored boat. */
    const canal = P.verticalGradient(ctx, [[0, '#2c3a63'], [0.4, '#1d2c50'], [1, '#101c38']], 730, 860);
    ctx.fillStyle = canal;
    ctx.fillRect(0, 730, 1000, 130);
    P.reflectionColumn(ctx, P.makeRng(41), 150, 736, 852, 66, on('big-lantern-pink') ? '#ff6fa5' : '#ffb84d');
    P.reflectionColumn(ctx, P.makeRng(42), 742, 736, 848, 52, '#3fbfae');
    P.reflectionColumn(ctx, P.makeRng(43), 500, 736, 850, 84, '#ff9d5c');
    P.reflectionColumn(ctx, P.makeRng(44), 815, 736, 846, 44, '#f6ecd2');
    P.waterStreaks(ctx, P.makeRng(45), 738, 854, '#ffd9a0', 46, 0.4);
    if (!on('boat-missing')) {
      (function boat(cx, cy) {
        ctx.fillStyle = '#33241f';
        ctx.beginPath();
        ctx.moveTo(cx - 96, cy);
        ctx.quadraticCurveTo(cx, cy + 40, cx + 96, cy);
        ctx.lineTo(cx + 74, cy - 16);
        ctx.quadraticCurveTo(cx, cy + 2, cx - 74, cy - 16);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#4a3428';
        ctx.fillRect(cx - 74, cy - 20, 148, 7);
        ctx.strokeStyle = '#241a16';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cx + 8, cy - 18);
        ctx.lineTo(cx + 8, cy - 92);
        ctx.stroke();
        P.lanternOrb(ctx, cx + 8, cy - 66, 19, '#ffcf7a', true);
        ctx.fillStyle = '#6b4a35';
        ctx.fillRect(cx - 58, cy - 34, 40, 18);
        ctx.fillRect(cx + 30, cy - 32, 34, 16);
        P.reflectionColumn(ctx, P.makeRng(46), cx + 8, cy + 30, 856, 40, '#ffcf7a');
      })(300, 800);
    }

    /* Drifting petals and fireflies. */
    const drift = P.makeRng(51);
    for (let i = 0; i < 42; i++) {
      const x = drift() * 1000;
      const y = 240 + drift() * 460;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(drift() * Math.PI);
      P.ellipse(ctx, 0, 0, 6, 3.4, P.rgba('#f9c9d8', 0.75));
      ctx.restore();
    }
    for (let i = 0; i < 26; i++) {
      const x = drift() * 1000;
      const y = 430 + drift() * 280;
      P.glowDisc(ctx, x, y, 12, '#ffe98a', 0.5);
      P.disc(ctx, x, y, 2.2, '#fff6c9');
    }
    P.grainAndVignette(ctx, P.makeRng(61));
  }

  const kyoto = {
    id: 'kyoto',
    name: 'Kyoto Lantern Street',
    subtitle: 'Dusk on the canal, paper lanterns lit',
    timeLimit: 180,
    particle: 'petals',
    accent: '#ffb84d',
    diffs: [
      { id: 'moon-crescent', x: 0.815, y: 0.137, r: 0.062, label: 'The moon turned crescent' },
      { id: 'string-bulb-missing', x: 0.353, y: 0.284, r: 0.05, label: 'A string bulb went out' },
      { id: 'big-lantern-pink', x: 0.15, y: 0.349, r: 0.068, label: 'The big lantern blushed pink' },
      { id: 'blossom-green', x: 0.892, y: 0.5, r: 0.082, label: 'Blossom turned to green leaf' },
      { id: 'torii-banner', x: 0.5, y: 0.619, r: 0.06, label: 'The torii banner vanished' },
      { id: 'shop-window-dark', x: 0.093, y: 0.715, r: 0.076, label: 'The shop window went dark' },
      { id: 'cat-missing', x: 0.748, y: 0.773, r: 0.054, label: 'The canal cat slipped away' },
      { id: 'boat-missing', x: 0.3, y: 0.905, r: 0.078, label: 'The moored boat is gone' },
    ],
    paint: paintKyoto,
  };

  /* ------------------------------------------------------------------ */
  /* 2 · Pirate Cove Sunset — galleon, palms, buried gold.              */
  /* ------------------------------------------------------------------ */

  function paintPirateCove(ctx, on) {
    const rng = P.makeRng(2202);
    P.fillSky(ctx, [[0, '#2e1a47'], [0.32, '#7a3560'], [0.55, '#d95f4e'], [0.72, '#f49a5c'], [1, '#f7c873']]);
    P.starField(ctx, rng, 60, 170, '#ffe9c9');
    P.glowDisc(ctx, 472, 512, 260, '#ffb35c', 0.65);
    P.disc(ctx, 472, 512, 74, '#ffd98a');
    P.disc(ctx, 472, 512, 62, '#ffeec2');
    P.cloudPuff(ctx, 190, 150, 1.25, '#8a4468', 0.8, rng);
    P.cloudPuff(ctx, 720, 110, 1.0, '#6b3560', 0.75, rng);
    P.cloudPuff(ctx, 430, 230, 0.85, '#c95f63', 0.6, rng);
    P.cloudPuff(ctx, 880, 260, 0.8, '#a34a63', 0.55, rng);

    /* Gulls wheeling over the cove (difference: one is missing). */
    const gulls = [[330, 168, 17], [420, 128, 20], [512, 176, 15], [262, 228, 14], [596, 118, 16]];
    gulls.forEach(([x, y, s], i) => {
      if (on('gull-missing') && i === 1) return;
      P.birdSilhouette(ctx, x, y, s, 'rgba(38,20,48,0.9)', (i % 3) * 0.4);
    });

    /* Distant island with a lone palm. */
    P.ridge(ctx, [[-20, 528], [70, 486], [170, 502], [250, 528]], 560, '#4a2c50');
    P.palmTree(ctx, 118, 508, 118, P.makeRng(71), {
      lean: 0.3, trunk: '#3a2438', frond: '#2c4a44', frondDark: '#1d332f', coconuts: 2,
    });

    /* Sea with the sun's glitter path. */
    const sea = P.verticalGradient(ctx, [[0, '#e8835c'], [0.18, '#9c5570'], [0.55, '#3d4a7a'], [1, '#27355e']], 528, 716);
    ctx.fillStyle = sea;
    ctx.fillRect(0, 528, 1000, 188);
    P.reflectionColumn(ctx, P.makeRng(72), 472, 536, 712, 130, '#ffcf7a');
    P.waterStreaks(ctx, P.makeRng(73), 540, 708, '#ffd9a0', 60, 0.45);
    P.waterStreaks(ctx, P.makeRng(74), 540, 708, '#9fd8ff', 30, 0.3);

    /* The galleon at anchor. */
    (function galleon() {
      const hullY = 652;
      /* Sails behind the hull line. */
      function sail(cx, topY, w, h, patch) {
        const grad = ctx.createLinearGradient(cx - w / 2, topY, cx + w / 2, topY + h);
        grad.addColorStop(0, '#f7ead2');
        grad.addColorStop(1, '#e0c49c');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(cx - w / 2, topY);
        ctx.quadraticCurveTo(cx, topY + h * 0.42, cx + w / 2, topY);
        ctx.quadraticCurveTo(cx + w * 0.34, topY + h * 0.72, cx + w * 0.4, topY + h);
        ctx.quadraticCurveTo(cx, topY + h * 0.82, cx - w * 0.4, topY + h);
        ctx.quadraticCurveTo(cx - w * 0.34, topY + h * 0.72, cx - w / 2, topY);
        ctx.fill();
        ctx.strokeStyle = 'rgba(140,100,60,0.45)';
        ctx.lineWidth = 2;
        for (let i = 1; i < 4; i++) {
          ctx.beginPath();
          ctx.moveTo(cx - w / 2 + (w / 4) * i, topY + 6);
          ctx.quadraticCurveTo(cx - w / 2 + (w / 4) * i + 8, topY + h * 0.5, cx - w * 0.4 + (w * 0.8 / 4) * i, topY + h - 4);
          ctx.stroke();
        }
        if (patch) {
          ctx.fillStyle = '#b45a4a';
          ctx.save();
          ctx.translate(cx + w * 0.16, topY + h * 0.52);
          ctx.rotate(0.14);
          ctx.fillRect(-21, -17, 42, 34);
          ctx.strokeStyle = '#7a3a2e';
          ctx.setLineDash([5, 4]);
          ctx.lineWidth = 2.4;
          ctx.strokeRect(-21, -17, 42, 34);
          ctx.restore();
        }
      }
      ctx.strokeStyle = '#3a2418';
      ctx.lineCap = 'round';
      for (const [mx, top] of [[706, 300], [800, 208], [884, 322]]) {
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(mx, hullY - 30);
        ctx.lineTo(mx, top);
        ctx.stroke();
      }
      sail(706, 318, 132, 150, false);
      sail(800, 238, 168, 176, !on('sail-patch-missing'));
      sail(800, 428, 140, 128, false);
      sail(884, 340, 108, 128, false);
      /* Rigging. */
      ctx.strokeStyle = 'rgba(30,18,24,0.55)';
      ctx.lineWidth = 2;
      for (const [x1, y1, x2, y2] of [[800, 208, 622, 636], [800, 208, 962, 620], [706, 300, 800, 238], [884, 322, 800, 238], [706, 300, 640, 640]]) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      /* Crow's nest and the captain's flag (difference: skull → plain). */
      ctx.fillStyle = '#4a2e1c';
      ctx.fillRect(778, 262, 44, 20);
      ctx.fillStyle = on('flag-plain') ? '#c0392b' : '#1d1a26';
      ctx.beginPath();
      ctx.moveTo(800, 208);
      ctx.quadraticCurveTo(838, 196, 876, 210);
      ctx.quadraticCurveTo(838, 224, 800, 234);
      ctx.closePath();
      ctx.fill();
      if (!on('flag-plain')) {
        P.disc(ctx, 830, 214, 10, '#f2ead8');
        ctx.fillStyle = '#1d1a26';
        P.disc(ctx, 826, 212, 2.6, '#1d1a26');
        P.disc(ctx, 834, 212, 2.6, '#1d1a26');
        ctx.strokeStyle = '#f2ead8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(818, 230);
        ctx.lineTo(844, 222);
        ctx.moveTo(818, 222);
        ctx.lineTo(844, 230);
        ctx.stroke();
      }
      /* Hull with gold trim, cannon ports and stern lantern. */
      const hullGrad = ctx.createLinearGradient(0, hullY - 60, 0, hullY + 60);
      hullGrad.addColorStop(0, '#6b4226');
      hullGrad.addColorStop(1, '#3d2415');
      ctx.fillStyle = hullGrad;
      ctx.beginPath();
      ctx.moveTo(612, hullY - 44);
      ctx.quadraticCurveTo(600, hullY + 34, 676, hullY + 52);
      ctx.lineTo(902, hullY + 52);
      ctx.quadraticCurveTo(962, hullY + 30, 968, hullY - 66);
      ctx.lineTo(928, hullY - 78);
      ctx.quadraticCurveTo(790, hullY - 44, 660, hullY - 52);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e8b34b';
      ctx.fillRect(622, hullY - 30, 330, 7);
      for (let i = 0; i < 6; i++) {
        const px = 664 + i * 48;
        P.disc(ctx, px, hullY + 8, 11, '#241610');
        ctx.strokeStyle = '#e8b34b';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(px, hullY + 8, 11, 0, Math.PI * 2);
        ctx.stroke();
      }
      P.lanternOrb(ctx, 946, hullY - 96, 17, '#ffcf7a', true);
      ctx.strokeStyle = '#3a2418';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(612, hullY - 44);
      ctx.lineTo(548, hullY - 96);
      ctx.stroke();
      P.reflectionColumn(ctx, P.makeRng(75), 800, hullY + 58, 716, 190, '#8a5a3a');
    })();

    /* Sandy beach foreground. */
    const sand = P.verticalGradient(ctx, [[0, '#f2c98a'], [0.5, '#e0aa6e'], [1, '#c98d54']], 700, 860);
    ctx.fillStyle = sand;
    ctx.beginPath();
    ctx.moveTo(0, 716);
    ctx.quadraticCurveTo(300, 688, 560, 712);
    ctx.quadraticCurveTo(820, 734, 1000, 712);
    ctx.lineTo(1000, 860);
    ctx.lineTo(0, 860);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,246,220,0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 716);
    ctx.quadraticCurveTo(300, 688, 560, 712);
    ctx.quadraticCurveTo(820, 734, 1000, 712);
    ctx.stroke();
    const sandRng = P.makeRng(76);
    for (let i = 0; i < 130; i++) {
      P.disc(ctx, sandRng() * 1000, 724 + sandRng() * 128, 1.8, 'rgba(120,74,40,0.35)');
    }
    /* Grass tufts and shells. */
    ctx.strokeStyle = '#4a7d4f';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const [gx, gy] of [[60, 790], [520, 768], [960, 800], [350, 756]]) {
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.quadraticCurveTo(gx + i * 6, gy - 22, gx + i * 11, gy - 34 - Math.abs(i) * -4);
        ctx.stroke();
      }
    }
    for (const [sx, sy, sc] of [[150, 838, '#f6d8c9'], [640, 842, '#f2b8a0'], [760, 776, '#f9e3c9']]) {
      ctx.fillStyle = sc;
      ctx.beginPath();
      ctx.arc(sx, sy, 13, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(160,100,70,0.6)';
      ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + i * 6, sy - 12);
        ctx.stroke();
      }
    }

    /* Leaning palms framing the beach. */
    P.palmTree(ctx, 128, 806, 452, P.makeRng(77), {
      lean: 0.3, coconuts: on('coconuts-fewer') ? 1 : 3,
    });
    P.palmTree(ctx, 966, 792, 330, P.makeRng(78), { lean: -0.26, coconuts: 2 });

    /* Treasure chest (difference: open gold → shut). */
    (function chest(cx, baseY) {
      if (!on('chest-closed')) {
        P.glowDisc(ctx, cx, baseY - 52, 96, '#ffcf5c', 0.6);
        ctx.fillStyle = '#5a3a20';
        ctx.beginPath();
        ctx.moveTo(cx - 58, baseY - 44);
        ctx.quadraticCurveTo(cx - 66, baseY - 104, cx - 8, baseY - 108);
        ctx.lineTo(cx + 52, baseY - 96);
        ctx.quadraticCurveTo(cx + 40, baseY - 58, cx + 58, baseY - 44);
        ctx.closePath();
        ctx.fill();
        const gold = P.makeRng(79);
        for (let i = 0; i < 34; i++) {
          const gx = cx - 48 + gold() * 96;
          const gy = baseY - 46 - Math.sin((gx - cx + 58) / 116 * Math.PI) * 20 - gold() * 8;
          P.disc(ctx, gx, gy, 6.5, gold() > 0.4 ? '#ffcf5c' : '#e8a83b');
        }
        for (const [jx, jy, jc] of [[cx - 26, baseY - 58, '#e84a6b'], [cx + 14, baseY - 66, '#3fbfae'], [cx + 34, baseY - 52, '#7a6be8']]) {
          ctx.fillStyle = jc;
          ctx.beginPath();
          ctx.moveTo(jx, jy - 10);
          ctx.lineTo(jx + 8, jy);
          ctx.lineTo(jx, jy + 11);
          ctx.lineTo(jx - 8, jy);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.fillStyle = '#6b4226';
      ctx.fillRect(cx - 60, baseY - 46, 120, 46);
      ctx.fillStyle = '#54331d';
      for (let i = 0; i < 3; i++) ctx.fillRect(cx - 60, baseY - 46 + i * 16, 120, 3);
      if (on('chest-closed')) {
        ctx.fillStyle = '#5a3a20';
        ctx.beginPath();
        ctx.moveTo(cx - 60, baseY - 46);
        ctx.quadraticCurveTo(cx, baseY - 92, cx + 60, baseY - 46);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.3)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 60, baseY - 46);
        ctx.quadraticCurveTo(cx, baseY - 92, cx + 60, baseY - 46);
        ctx.stroke();
      }
      ctx.fillStyle = '#2e2a33';
      ctx.fillRect(cx - 60, baseY - 46, 12, 46);
      ctx.fillRect(cx + 48, baseY - 46, 12, 46);
      P.fillRoundRect(ctx, cx - 13, baseY - 52, 26, 30, 5, '#e8b34b');
      P.disc(ctx, cx, baseY - 40, 5, '#5a3a10');
    })(238, 838);

    /* Message bottle (difference: washed away). */
    if (!on('bottle-missing')) {
      ctx.save();
      ctx.translate(414, 830);
      ctx.rotate(-0.5);
      ctx.fillStyle = 'rgba(63,150,120,0.85)';
      P.fillRoundRect(ctx, -13, -30, 26, 58, 9, 'rgba(63,150,120,0.85)');
      ctx.fillRect(-6, -46, 12, 18);
      ctx.fillStyle = '#c98d54';
      ctx.fillRect(-6, -50, 12, 8);
      ctx.fillStyle = '#f2e3bb';
      ctx.fillRect(-8, -18, 16, 34);
      ctx.strokeStyle = 'rgba(90,60,30,0.7)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(-5, -10 + i * 8);
        ctx.lineTo(5, -10 + i * 8);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillRect(-10, -26, 5, 48);
      ctx.restore();
    }

    /* Crab (difference: turns purple). */
    (function crab(cx, cy, colour) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(cx + s * 24, cy + 6 + i * 4);
          ctx.quadraticCurveTo(cx + s * 46, cy - 2 + i * 8, cx + s * 54, cy + 16 + i * 5);
          ctx.stroke();
        }
        P.disc(ctx, cx + s * 42, cy - 22, 15, colour);
        ctx.fillStyle = '#f7ead2';
        ctx.beginPath();
        ctx.moveTo(cx + s * 42, cy - 22);
        ctx.lineTo(cx + s * 56, cy - 34);
        ctx.lineTo(cx + s * 50, cy - 16);
        ctx.closePath();
        ctx.fill();
      }
      P.ellipse(ctx, cx, cy, 34, 22, colour);
      P.ellipse(ctx, cx, cy - 6, 26, 14, P.mix(colour, '#ffffff', 0.22));
      for (const s of [-1, 1]) {
        ctx.strokeStyle = colour;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx + s * 10, cy - 18);
        ctx.lineTo(cx + s * 13, cy - 32);
        ctx.stroke();
        P.disc(ctx, cx + s * 13, cy - 35, 6, '#ffffff');
        P.disc(ctx, cx + s * 13, cy - 35, 3, '#241a20');
      }
    })(582, 812, on('crab-purple') ? '#8a5ac9' : '#e05252');

    /* Rum barrels (difference: one rolled away) and a leaning anchor. */
    function barrel(cx, baseY, s) {
      const grad = ctx.createLinearGradient(cx - 30 * s, 0, cx + 30 * s, 0);
      grad.addColorStop(0, '#7a5230');
      grad.addColorStop(0.5, '#9c6b3d');
      grad.addColorStop(1, '#6b4226');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx - 26 * s, baseY);
      ctx.quadraticCurveTo(cx - 34 * s, baseY - 38 * s, cx - 24 * s, baseY - 72 * s);
      ctx.lineTo(cx + 24 * s, baseY - 72 * s);
      ctx.quadraticCurveTo(cx + 34 * s, baseY - 38 * s, cx + 26 * s, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#33303a';
      ctx.lineWidth = 5 * s;
      for (const t of [0.16, 0.52, 0.86]) {
        ctx.beginPath();
        ctx.moveTo(cx - 30 * s, baseY - 72 * s * t);
        ctx.quadraticCurveTo(cx, baseY - 72 * s * t + 5 * s, cx + 30 * s, baseY - 72 * s * t);
        ctx.stroke();
      }
      P.ellipse(ctx, cx, baseY - 72 * s, 24 * s, 6 * s, '#b98a56');
    }
    barrel(852, 848, 1);
    barrel(916, 848, 1);
    if (!on('barrel-missing')) barrel(884, 778, 0.92);
    ctx.strokeStyle = '#3d3a45';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(716, 752);
    ctx.lineTo(716, 836);
    ctx.moveTo(682, 776);
    ctx.lineTo(750, 776);
    ctx.moveTo(676, 806);
    ctx.quadraticCurveTo(716, 852, 756, 806);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(716, 740, 13, 0, Math.PI * 2);
    ctx.stroke();

    P.grainAndVignette(ctx, P.makeRng(81));
  }

  const pirateCove = {
    id: 'pirate-cove',
    name: 'Pirate Cove Sunset',
    subtitle: 'A galleon at anchor, gold on the sand',
    timeLimit: 170,
    particle: 'sparkle',
    accent: '#f49a5c',
    diffs: [
      { id: 'flag-plain', x: 0.838, y: 0.25, r: 0.056, label: 'The skull flag turned plain red' },
      { id: 'gull-missing', x: 0.42, y: 0.149, r: 0.052, label: 'One gull flew off' },
      { id: 'sail-patch-missing', x: 0.827, y: 0.386, r: 0.058, label: 'The sail patch was mended away' },
      { id: 'coconuts-fewer', x: 0.263, y: 0.43, r: 0.056, label: 'Coconuts dropped from the palm' },
      { id: 'chest-closed', x: 0.238, y: 0.912, r: 0.068, label: 'The treasure chest slammed shut' },
      { id: 'bottle-missing', x: 0.414, y: 0.953, r: 0.046, label: 'The message bottle washed away' },
      { id: 'crab-purple', x: 0.582, y: 0.925, r: 0.058, label: 'The crab turned purple' },
      { id: 'barrel-missing', x: 0.884, y: 0.859, r: 0.06, label: 'A rum barrel rolled away' },
    ],
    paint: paintPirateCove,
  };

  /* ------------------------------------------------------------------ */
  /* 3 · Alpine Village Snow — chalets, gondola, aurora.                */
  /* ------------------------------------------------------------------ */

  function paintAlpine(ctx, on) {
    const rng = P.makeRng(3303);
    P.fillSky(ctx, [[0, '#081228'], [0.4, '#16305c'], [0.72, '#2c5580'], [1, '#4a7aa8']]);
    P.starField(ctx, rng, 220, 420, '#eaf4ff');
    P.moonDisc(ctx, 138, 122, 42, { crescent: !on('moon-full'), colour: '#eef3ff' });

    /* Aurora ribbons (difference: the sky goes quiet). */
    if (!on('aurora-gone')) {
      for (let band = 0; band < 3; band++) {
        const baseY = 74 + band * 44;
        const grad = ctx.createLinearGradient(0, baseY - 30, 0, baseY + 90);
        grad.addColorStop(0, 'rgba(90,255,190,0)');
        grad.addColorStop(0.35, `rgba(90,255,190,${0.24 - band * 0.055})`);
        grad.addColorStop(0.7, `rgba(120,140,255,${0.15 - band * 0.04})`);
        grad.addColorStop(1, 'rgba(120,140,255,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(240, baseY + 60);
        for (let x = 240; x <= 1000; x += 60) {
          ctx.lineTo(x, baseY + Math.sin(x / 150 + band) * 34);
        }
        for (let x = 1000; x >= 240; x -= 60) {
          ctx.lineTo(x, baseY + 96 + Math.sin(x / 150 + band) * 34);
        }
        ctx.closePath();
        ctx.fill();
      }
    }

    /* Snow peaks with lit ridges. */
    function peak(points, colour, snowColour) {
      P.ridge(ctx, points, 620, colour);
      ctx.fillStyle = snowColour;
      for (let i = 1; i < points.length - 1; i += 2) {
        const [px, py] = points[i];
        ctx.beginPath();
        ctx.moveTo(px - 58, py + 74);
        ctx.lineTo(px, py);
        ctx.lineTo(px + 58, py + 74);
        ctx.lineTo(px + 26, py + 52);
        ctx.lineTo(px + 4, py + 78);
        ctx.lineTo(px - 24, py + 50);
        ctx.closePath();
        ctx.fill();
      }
    }
    peak([[-20, 560], [170, 300], [330, 500], [520, 262], [700, 492], [880, 318], [1020, 540]], '#33507c', '#dfeaf8');
    peak([[-20, 620], [240, 430], [430, 580], [640, 408], [830, 576], [1020, 470]], '#243c63', '#c9dcf2');

    /* Pine forest band. */
    const forest = P.makeRng(91);
    for (let i = 0; i < 26; i++) {
      const x = 10 + i * 39 + forest() * 18;
      const h = 92 + forest() * 84;
      P.pineTree(ctx, x, 648, h, { trunk: '#2c1f18', dark: '#14342e', light: '#1f5245' }, null, true);
    }

    /* Ski lift cable, towers and the gondola (difference: repainted). */
    ctx.strokeStyle = 'rgba(220,235,255,0.75)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(30, 330);
    ctx.lineTo(970, 196);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(30, 346);
    ctx.lineTo(970, 212);
    ctx.stroke();
    for (const tx of [120, 560, 900]) {
      const ty = 330 + (196 - 330) * ((tx - 30) / 940);
      ctx.strokeStyle = '#5a6c8c';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(tx, ty + 150);
      ctx.lineTo(tx, ty);
      ctx.moveTo(tx - 30, ty + 6);
      ctx.lineTo(tx + 30, ty + 6);
      ctx.stroke();
    }
    (function gondola(cx, cableY, colour) {
      ctx.strokeStyle = '#dfeaf8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, cableY);
      ctx.lineTo(cx, cableY + 34);
      ctx.stroke();
      P.fillRoundRect(ctx, cx - 34, cableY + 34, 68, 56, 12, colour);
      P.fillRoundRect(ctx, cx - 26, cableY + 44, 52, 26, 7, '#ffe3a3');
      ctx.strokeStyle = 'rgba(30,30,50,0.6)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cableY + 44);
      ctx.lineTo(cx, cableY + 70);
      ctx.stroke();
      P.glowDisc(ctx, cx, cableY + 57, 52, '#ffb84d', 0.35);
    })(336, 288, on('gondola-yellow') ? '#f2c93b' : '#d94f4f');
    (function gondolaFar(cx, cableY) {
      ctx.strokeStyle = '#dfeaf8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, cableY);
      ctx.lineTo(cx, cableY + 26);
      ctx.stroke();
      P.fillRoundRect(ctx, cx - 25, cableY + 26, 50, 42, 10, '#3f7fbf');
      P.fillRoundRect(ctx, cx - 18, cableY + 34, 36, 19, 6, '#ffe3a3');
    })(716, 234);

    /* Snowy ground. */
    const snowGrad = P.verticalGradient(ctx, [[0, '#e8f1fc'], [0.6, '#c9dcf2'], [1, '#a8c2e2']], 630, 860);
    ctx.fillStyle = snowGrad;
    ctx.beginPath();
    ctx.moveTo(0, 648);
    ctx.quadraticCurveTo(280, 622, 540, 644);
    ctx.quadraticCurveTo(800, 664, 1000, 640);
    ctx.lineTo(1000, 860);
    ctx.lineTo(0, 860);
    ctx.closePath();
    ctx.fill();

    /* Chalets with glowing windows and snowy roofs. */
    function chalet(x, w, baseY, wall, roof, seed, smoke) {
      const r = P.makeRng(seed);
      const topY = baseY - w * 0.78;
      ctx.fillStyle = wall;
      ctx.fillRect(x, topY + w * 0.3, w, baseY - topY - w * 0.3);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      for (let i = 0; i < 4; i++) ctx.fillRect(x, topY + w * 0.42 + i * w * 0.13, w, 3);
      /* Balcony rail. */
      ctx.fillStyle = '#4a3220';
      ctx.fillRect(x + 8, topY + w * 0.58, w - 16, 8);
      for (let i = 0; i < 9; i++) ctx.fillRect(x + 14 + i * ((w - 28) / 8), topY + w * 0.58, 4, 22);
      /* Steep roof with snow cap. */
      ctx.fillStyle = roof;
      ctx.beginPath();
      ctx.moveTo(x - 22, topY + w * 0.34);
      ctx.lineTo(x + w / 2, topY - w * 0.16);
      ctx.lineTo(x + w + 22, topY + w * 0.34);
      ctx.lineTo(x + w + 8, topY + w * 0.4);
      ctx.lineTo(x + w / 2, topY - w * 0.08);
      ctx.lineTo(x - 8, topY + w * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#f2f8ff';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 16, topY + w * 0.32);
      ctx.lineTo(x + w / 2, topY - w * 0.15);
      ctx.lineTo(x + w + 16, topY + w * 0.32);
      ctx.stroke();
      /* Chimney and curling smoke. */
      const chimX = x + w * 0.72;
      const chimY = topY + w * 0.02;
      ctx.fillStyle = '#6b4a44';
      ctx.fillRect(chimX, chimY - 34, 24, 44);
      ctx.fillStyle = '#f2f8ff';
      ctx.fillRect(chimX - 3, chimY - 40, 30, 9);
      if (smoke) {
        for (let i = 0; i < 6; i++) {
          const sx = chimX + 12 + i * 13 + Math.sin(i * 1.4) * 7;
          const sy = chimY - 52 - i * 21;
          P.ellipse(ctx, sx, sy, 13 + i * 5, 9 + i * 3.4, `rgba(226,238,252,${0.5 - i * 0.06})`);
        }
      }
      /* Windows and door. */
      P.litWindow(ctx, x + w * 0.14, topY + w * 0.4, 36, 44, { curtain: '#8a2e3f' });
      P.litWindow(ctx, x + w * 0.68, topY + w * 0.4, 36, 44, { lit: r() > 0.25, curtain: '#274b63' });
      ctx.fillStyle = '#3d2817';
      P.fillRoundRect(ctx, x + w / 2 - 21, baseY - 78, 42, 78, 16, '#3d2817');
      P.disc(ctx, x + w / 2 + 12, baseY - 40, 4, '#e8b34b');
      P.lanternOrb(ctx, x + w / 2 - 40, baseY - 88, 12, '#ffcf7a', true);
      return { topY };
    }
    chalet(66, 252, 724, '#7a5238', '#4a2e22', 101, !on('smoke-gone'));
    const mid = chalet(418, 196, 730, '#8a5f3d', '#54331d', 102, true);
    chalet(664, 210, 726, '#75502f', '#42291c', 103, true);
    /* The middle chalet's attic window (difference: lights out). */
    P.litWindow(ctx, 418 + 196 / 2 - 19, mid.topY + 58, 38, 44, {
      lit: !on('attic-dark'), curtain: '#8a2e3f',
    });

    /* Festoon lights between the chalets. */
    P.stringLights(ctx, 318, 596, 418, 612, 40, 7, ['#ffb84d', '#ff7a6b', '#7ad0c9', '#ffd98a'], {});
    P.stringLights(ctx, 614, 610, 664, 600, 30, 5, ['#ffd98a', '#ff9db0', '#ffb84d'], {});

    /* The great decorated pine (difference: its lights go out). */
    P.pineTree(ctx, 928, 756, 404, { trunk: '#33241a', dark: '#123a30', light: '#1f5c47' }, P.makeRng(104), true);
    if (!on('pine-lights-out')) {
      const bulbRng = P.makeRng(105);
      const bulbColours = ['#ff5a5a', '#ffcf5c', '#5ac9ff', '#ff8ac2', '#8aff9d'];
      for (let i = 0; i < 42; i++) {
        const t = bulbRng();
        const by = 756 - 60 - t * 310;
        const spread = 86 * (1 - t * 0.75);
        const bx = 928 + (bulbRng() - 0.5) * 2 * spread;
        const colour = bulbColours[i % bulbColours.length];
        P.glowDisc(ctx, bx, by, 15, colour, 0.7);
        P.disc(ctx, bx, by, 4.2, P.mix(colour, '#ffffff', 0.4));
      }
      /* Star on top. */
      P.glowDisc(ctx, 928, 344, 40, '#ffcf5c', 0.75);
      ctx.fillStyle = '#ffdf7a';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5;
        const r = i % 2 ? 8 : 19;
        const sx = 928 + Math.cos(a) * r;
        const sy = 344 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
    }

    /* Frozen pond with skate marks and lantern reflections. */
    P.ellipse(ctx, 330, 806, 268, 44, '#bcd6f2');
    P.ellipse(ctx, 330, 802, 240, 36, '#d4e6fa');
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2.4;
    const skate = P.makeRng(106);
    for (let i = 0; i < 9; i++) {
      const sx = 130 + skate() * 400;
      const sy = 782 + skate() * 44;
      ctx.beginPath();
      ctx.arc(sx, sy, 16 + skate() * 30, skate() * 2, skate() * 2 + 1.6);
      ctx.stroke();
    }
    P.reflectionColumn(ctx, P.makeRng(107), 192, 776, 842, 60, '#ffb84d');
    P.reflectionColumn(ctx, P.makeRng(108), 516, 778, 844, 52, '#ffcf7a');

    /* Wooden sled (difference: taken for a ride). */
    if (!on('sled-gone')) {
      ctx.save();
      ctx.translate(408, 812);
      ctx.strokeStyle = '#8a5a34';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-62, 16);
      ctx.quadraticCurveTo(58, 22, 76, -6);
      ctx.stroke();
      ctx.fillStyle = '#b4452f';
      for (let i = 0; i < 4; i++) ctx.fillRect(-54 + i * 4, -16 + i * 9, 112 - i * 6, 7);
      ctx.fillStyle = '#7a3a20';
      ctx.fillRect(-46, -4, 8, 18);
      ctx.fillRect(38, -4, 8, 18);
      ctx.strokeStyle = '#5a3a20';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(66, -12);
      ctx.quadraticCurveTo(96, -2, 108, 14);
      ctx.stroke();
      ctx.restore();
    }

    /* Snowman (difference: a new scarf). */
    (function snowman(cx, baseY) {
      P.ellipse(ctx, cx, baseY + 6, 62, 13, 'rgba(140,170,215,0.55)');
      P.disc(ctx, cx, baseY - 34, 44, '#f4f9ff');
      P.disc(ctx, cx, baseY - 96, 32, '#fbfdff');
      P.disc(ctx, cx, baseY - 142, 24, '#ffffff');
      ctx.fillStyle = '#d9e8fa';
      ctx.beginPath();
      ctx.arc(cx, baseY - 34, 44, 0.3, 1.5);
      ctx.arc(cx, baseY - 34, 36, 1.5, 0.3, true);
      ctx.fill();
      for (const by of [-104, -88]) P.disc(ctx, cx, baseY + by, 4.4, '#2c3444');
      P.disc(ctx, cx - 8, baseY - 148, 3.6, '#2c3444');
      P.disc(ctx, cx + 8, baseY - 148, 3.6, '#2c3444');
      ctx.fillStyle = '#e8842c';
      ctx.beginPath();
      ctx.moveTo(cx, baseY - 140);
      ctx.lineTo(cx + 34, baseY - 134);
      ctx.lineTo(cx, baseY - 132);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#5a4230';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 28, baseY - 102);
      ctx.lineTo(cx - 66, baseY - 138);
      ctx.moveTo(cx - 52, baseY - 126);
      ctx.lineTo(cx - 62, baseY - 146);
      ctx.moveTo(cx + 28, baseY - 102);
      ctx.lineTo(cx + 64, baseY - 84);
      ctx.stroke();
      const scarf = on('scarf-green') ? '#2e9e6b' : '#d94f4f';
      ctx.fillStyle = scarf;
      P.fillRoundRect(ctx, cx - 26, baseY - 126, 52, 15, 7, scarf);
      ctx.fillRect(cx + 10, baseY - 114, 15, 42);
      ctx.fillStyle = P.mix(scarf, '#ffffff', 0.35);
      for (let i = 0; i < 3; i++) ctx.fillRect(cx + 10, baseY - 104 + i * 13, 15, 5);
      ctx.fillStyle = '#2c3444';
      ctx.fillRect(cx - 22, baseY - 168, 44, 8);
      ctx.fillRect(cx - 15, baseY - 196, 30, 30);
      ctx.fillStyle = scarf;
      ctx.fillRect(cx - 15, baseY - 172, 30, 7);
    })(768, 838);

    /* Falling snow, frozen into the illustration. */
    const flakes = P.makeRng(109);
    for (let i = 0; i < 150; i++) {
      const x = flakes() * 1000;
      const y = flakes() * 860;
      P.disc(ctx, x, y, 1.4 + flakes() * 2.6, `rgba(255,255,255,${0.35 + flakes() * 0.55})`);
    }
    P.grainAndVignette(ctx, P.makeRng(111));
  }

  const alpine = {
    id: 'alpine',
    name: 'Alpine Village Snow',
    subtitle: 'Chalets, a gondola and the aurora',
    timeLimit: 165,
    particle: 'snow',
    accent: '#7ac9ff',
    diffs: [
      { id: 'moon-full', x: 0.138, y: 0.142, r: 0.056, label: 'The crescent moon filled out' },
      { id: 'aurora-gone', x: 0.64, y: 0.163, r: 0.095, label: 'The aurora faded away' },
      { id: 'gondola-yellow', x: 0.336, y: 0.404, r: 0.06, label: 'The gondola was repainted yellow' },
      { id: 'smoke-gone', x: 0.275, y: 0.49, r: 0.062, label: 'Chimney smoke stopped curling' },
      { id: 'pine-lights-out', x: 0.928, y: 0.558, r: 0.082, label: 'The great pine went dark' },
      { id: 'attic-dark', x: 0.516, y: 0.764, r: 0.054, label: 'The attic window went dark' },
      { id: 'sled-gone', x: 0.408, y: 0.937, r: 0.068, label: 'The sled was taken for a ride' },
      { id: 'scarf-green', x: 0.768, y: 0.833, r: 0.058, label: 'The snowman changed his scarf' },
    ],
    paint: paintAlpine,
  };

  /* ------------------------------------------------------------------ */
  /* 4 · Desert Caravan Night — dunes, camels, campfire.                */
  /* ------------------------------------------------------------------ */

  function paintDesert(ctx, on) {
    const rng = P.makeRng(4404);
    P.fillSky(ctx, [[0, '#0a0e2e'], [0.42, '#2b2350'], [0.68, '#5c3460'], [0.86, '#a85a52'], [1, '#d98a5a']]);
    P.starField(ctx, rng, 320, 470, '#fff3d6');
    P.moonDisc(ctx, 768, 168, 76, { colour: '#f8ecd0' });

    /* Shooting star (difference: it never fell). */
    if (!on('shooting-star-gone')) {
      const grad = ctx.createLinearGradient(196, 74, 356, 168);
      grad.addColorStop(0, 'rgba(255,246,220,0)');
      grad.addColorStop(1, 'rgba(255,246,220,0.95)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(196, 74);
      ctx.lineTo(356, 168);
      ctx.stroke();
      P.glowDisc(ctx, 362, 172, 34, '#fff3d6', 0.85);
      P.disc(ctx, 362, 172, 5, '#ffffff');
    }

    /* Layered dunes, cool shadow to warm sand. */
    function dune(yBase, amp, colour, seed, phase) {
      const r = P.makeRng(seed);
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(0, 860);
      ctx.lineTo(0, yBase);
      for (let x = 0; x <= 1000; x += 50) {
        ctx.lineTo(x, yBase + Math.sin(x / 230 + phase) * amp + (r() - 0.5) * 8);
      }
      ctx.lineTo(1000, 860);
      ctx.closePath();
      ctx.fill();
    }
    dune(512, 42, '#46305e', 121, 0.4);
    dune(586, 38, '#6b3f5c', 122, 2.1);
    /* Crest highlight on the middle dune. */
    ctx.strokeStyle = 'rgba(255,190,140,0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= 1000; x += 50) {
      const y = 586 + Math.sin(x / 230 + 2.1) * 38;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    dune(676, 34, '#9c5a52', 123, 4.0);
    const frontSand = P.verticalGradient(ctx, [[0, '#c97e52'], [0.5, '#b06a48'], [1, '#8a4f3a']], 720, 860);
    ctx.fillStyle = frontSand;
    ctx.beginPath();
    ctx.moveTo(0, 860);
    ctx.lineTo(0, 742);
    for (let x = 0; x <= 1000; x += 50) {
      ctx.lineTo(x, 742 + Math.sin(x / 260 + 1.2) * 26);
    }
    ctx.lineTo(1000, 860);
    ctx.closePath();
    ctx.fill();
    /* Wind ripples on the front dune. */
    ctx.strokeStyle = 'rgba(90,45,35,0.35)';
    ctx.lineWidth = 2.4;
    const ripple = P.makeRng(124);
    for (let i = 0; i < 26; i++) {
      const x = ripple() * 920;
      const y = 760 + ripple() * 88;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 34, y - 7, x + 72, y);
      ctx.stroke();
    }

    /* Camel silhouette with saddle, packs and a swaying head. */
    function camel(cx, baseY, s, blanket, seed) {
      const body = '#3d2a4e';
      const rim = 'rgba(255,190,130,0.7)';
      ctx.fillStyle = body;
      /* Legs mid-stride. */
      ctx.strokeStyle = body;
      ctx.lineCap = 'round';
      ctx.lineWidth = 15 * s;
      const legs = [[-52, 26], [-34, -16], [40, -20], [58, 22]];
      for (const [dx, swing] of legs) {
        ctx.beginPath();
        ctx.moveTo(cx + dx * s, baseY - 74 * s);
        ctx.quadraticCurveTo(cx + (dx + swing * 0.4) * s, baseY - 38 * s, cx + (dx + swing) * s, baseY);
        ctx.stroke();
      }
      /* Body with one proud hump. */
      ctx.beginPath();
      ctx.moveTo(cx - 78 * s, baseY - 96 * s);
      ctx.quadraticCurveTo(cx - 60 * s, baseY - 138 * s, cx - 22 * s, baseY - 140 * s);
      ctx.quadraticCurveTo(cx - 6 * s, baseY - 176 * s, cx + 16 * s, baseY - 172 * s);
      ctx.quadraticCurveTo(cx + 44 * s, baseY - 166 * s, cx + 58 * s, baseY - 138 * s);
      ctx.quadraticCurveTo(cx + 84 * s, baseY - 128 * s, cx + 80 * s, baseY - 96 * s);
      ctx.quadraticCurveTo(cx + 40 * s, baseY - 72 * s, cx - 10 * s, baseY - 74 * s);
      ctx.quadraticCurveTo(cx - 58 * s, baseY - 74 * s, cx - 78 * s, baseY - 96 * s);
      ctx.fill();
      /* Neck and head. */
      ctx.strokeStyle = body;
      ctx.lineWidth = 26 * s;
      ctx.beginPath();
      ctx.moveTo(cx + 66 * s, baseY - 124 * s);
      ctx.quadraticCurveTo(cx + 100 * s, baseY - 170 * s, cx + 106 * s, baseY - 208 * s);
      ctx.stroke();
      ctx.fillStyle = body;
      ctx.save();
      ctx.translate(cx + 118 * s, baseY - 212 * s);
      ctx.rotate(0.5);
      ctx.beginPath();
      ctx.ellipse(0, 0, 30 * s, 15 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      P.disc(ctx, cx + 102 * s, baseY - 228 * s, 7.5 * s, body);
      P.disc(ctx, cx + 116 * s, baseY - 216 * s, 3.4 * s, '#ffd9a0');
      /* Tail. */
      ctx.strokeStyle = body;
      ctx.lineWidth = 6 * s;
      ctx.beginPath();
      ctx.moveTo(cx - 78 * s, baseY - 118 * s);
      ctx.quadraticCurveTo(cx - 94 * s, baseY - 84 * s, cx - 88 * s, baseY - 56 * s);
      ctx.stroke();
      /* Moonlit rim along the back. */
      ctx.strokeStyle = rim;
      ctx.lineWidth = 3.4 * s;
      ctx.beginPath();
      ctx.moveTo(cx - 58 * s, baseY - 136 * s);
      ctx.quadraticCurveTo(cx - 4 * s, baseY - 178 * s, cx + 20 * s, baseY - 170 * s);
      ctx.quadraticCurveTo(cx + 52 * s, baseY - 162 * s, cx + 72 * s, baseY - 132 * s);
      ctx.stroke();
      /* Saddle blanket with fringe and packs. */
      ctx.fillStyle = blanket;
      ctx.beginPath();
      ctx.moveTo(cx - 34 * s, baseY - 158 * s);
      ctx.lineTo(cx + 40 * s, baseY - 156 * s);
      ctx.lineTo(cx + 34 * s, baseY - 104 * s);
      ctx.lineTo(cx - 28 * s, baseY - 106 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = P.mix(blanket, '#ffffff', 0.4);
      ctx.fillRect(cx - 30 * s, baseY - 146 * s, 66 * s, 6 * s);
      ctx.fillRect(cx - 28 * s, baseY - 120 * s, 60 * s, 6 * s);
      ctx.strokeStyle = blanket;
      ctx.lineWidth = 3 * s;
      for (let i = 0; i < 7; i++) {
        const fx = cx - 26 * s + i * 10 * s;
        ctx.beginPath();
        ctx.moveTo(fx, baseY - 105 * s);
        ctx.lineTo(fx, baseY - 92 * s);
        ctx.stroke();
      }
      ctx.fillStyle = '#7a5230';
      P.fillRoundRect(ctx, cx - 52 * s, baseY - 150 * s, 26 * s, 34 * s, 6 * s, '#7a5230');
      P.fillRoundRect(ctx, cx + 34 * s, baseY - 148 * s, 24 * s, 30 * s, 6 * s, '#8a5f38');
      const r = P.makeRng(seed);
      if (r() > 0.3) P.lanternOrb(ctx, cx - 66 * s, baseY - 118 * s, 10 * s, '#ffcf7a', true);
    }
    /* The caravan crossing the middle dune (difference: one camel less). */
    camel(330, 648, 0.78, '#2e7d8c', 131);
    if (!on('camel-missing')) camel(486, 660, 0.88, '#8c3a5c', 132);
    camel(656, 676, 1.0, on('blanket-teal') ? '#1f9e8c' : '#c0392b', 133);
    /* Footprints trailing behind. */
    ctx.fillStyle = 'rgba(70,38,40,0.5)';
    for (let i = 0; i < 16; i++) {
      P.ellipse(ctx, 120 + i * 26, 668 + Math.sin(i) * 6 + i * 1.6, 7, 3.4, 'rgba(70,38,40,0.45)');
    }

    /* Camp tents with warm doorways. */
    function tent(cx, baseY, w, h, flagColour) {
      const grad = ctx.createLinearGradient(cx - w / 2, baseY - h, cx + w / 2, baseY);
      grad.addColorStop(0, '#8a5a44');
      grad.addColorStop(0.55, '#a87050');
      grad.addColorStop(1, '#6e4634');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx - w / 2, baseY);
      ctx.quadraticCurveTo(cx - w * 0.18, baseY - h * 0.72, cx, baseY - h);
      ctx.quadraticCurveTo(cx + w * 0.18, baseY - h * 0.72, cx + w / 2, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(60,32,24,0.5)';
      ctx.lineWidth = 3;
      for (const t of [-0.62, -0.3, 0.3, 0.62]) {
        ctx.beginPath();
        ctx.moveTo(cx, baseY - h);
        ctx.quadraticCurveTo(cx + t * w * 0.34, baseY - h * 0.5, cx + t * w * 0.5, baseY);
        ctx.stroke();
      }
      ctx.strokeStyle = '#4a2e20';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, baseY - h);
      ctx.lineTo(cx, baseY - h - 34);
      ctx.stroke();
      if (flagColour) {
        ctx.fillStyle = flagColour;
        ctx.beginPath();
        ctx.moveTo(cx, baseY - h - 34);
        ctx.quadraticCurveTo(cx + 26, baseY - h - 28, cx + 48, baseY - h - 20);
        ctx.quadraticCurveTo(cx + 24, baseY - h - 14, cx, baseY - h - 10);
        ctx.closePath();
        ctx.fill();
      }
      /* Glowing doorway. */
      P.glowDisc(ctx, cx, baseY - h * 0.3, w * 0.34, '#ffb84d', 0.5);
      ctx.fillStyle = '#ffd98a';
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.13, baseY);
      ctx.quadraticCurveTo(cx, baseY - h * 0.62, cx + w * 0.13, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#8a4a2a';
      ctx.beginPath();
      ctx.moveTo(cx, baseY - h * 0.58);
      ctx.quadraticCurveTo(cx + w * 0.1, baseY - h * 0.3, cx + w * 0.13, baseY);
      ctx.lineTo(cx, baseY);
      ctx.closePath();
      ctx.fill();
    }
    tent(206, 828, 300, 208, on('tent-flag-gold') ? '#f2c93b' : '#c0392b');
    tent(84, 842, 176, 128, null);
    /* Small tent's round window (difference: dark). */
    if (!on('tent-window-dark')) {
      P.glowDisc(ctx, 128, 776, 40, '#ffb84d', 0.55);
      P.disc(ctx, 128, 776, 15, '#ffd98a');
      ctx.strokeStyle = '#4a2e20';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.arc(128, 776, 15, 0, Math.PI * 2);
      ctx.moveTo(113, 776);
      ctx.lineTo(143, 776);
      ctx.moveTo(128, 761);
      ctx.lineTo(128, 791);
      ctx.stroke();
    } else {
      P.disc(ctx, 128, 776, 15, '#3a2a33');
      ctx.strokeStyle = '#241a20';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.arc(128, 776, 15, 0, Math.PI * 2);
      ctx.stroke();
    }

    /* Lantern on a pole by the path (difference: snuffed out). */
    ctx.strokeStyle = '#3a2618';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(392, 846);
    ctx.lineTo(392, 726);
    ctx.quadraticCurveTo(392, 706, 420, 704);
    ctx.stroke();
    P.lanternOrb(ctx, 424, 742, 26, '#ffb84d', !on('lantern-snuffed'));

    /* Campfire with kettle (difference: cold ashes). */
    (function campfire(cx, baseY) {
      ctx.fillStyle = '#5c4a44';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI;
        P.ellipse(ctx, cx + Math.cos(a) * 56, baseY - Math.sin(a) * 10 + 4, 13, 9, i % 2 ? '#6b5750' : '#4e3f3a');
      }
      ctx.strokeStyle = '#4a2e1c';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      for (const [dx, dy] of [[-38, 2], [38, 2], [-8, -8], [16, -6]]) {
        ctx.beginPath();
        ctx.moveTo(cx + dx, baseY + dy);
        ctx.lineTo(cx - dx * 0.4, baseY - 16);
        ctx.stroke();
      }
      if (!on('campfire-cold')) {
        P.glowDisc(ctx, cx, baseY - 34, 120, '#ff9d45', 0.6);
        const flame = (fx, fh, colour) => {
          ctx.fillStyle = colour;
          ctx.beginPath();
          ctx.moveTo(fx - fh * 0.34, baseY - 8);
          ctx.quadraticCurveTo(fx - fh * 0.3, baseY - fh * 0.6, fx, baseY - fh);
          ctx.quadraticCurveTo(fx + fh * 0.3, baseY - fh * 0.6, fx + fh * 0.34, baseY - 8);
          ctx.quadraticCurveTo(fx, baseY + 2, fx - fh * 0.34, baseY - 8);
          ctx.fill();
        };
        flame(cx, 96, '#e86a2c');
        flame(cx - 20, 66, '#f49a3c');
        flame(cx + 22, 58, '#f49a3c');
        flame(cx, 56, '#ffd98a');
        const ember = P.makeRng(141);
        for (let i = 0; i < 16; i++) {
          P.disc(ctx, cx + (ember() - 0.5) * 70, baseY - 30 - ember() * 110, 2.4, 'rgba(255,190,90,0.9)');
        }
      } else {
        P.ellipse(ctx, cx, baseY - 6, 40, 12, '#8a8378');
        ctx.strokeStyle = 'rgba(200,205,220,0.5)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx, baseY - 24);
        ctx.quadraticCurveTo(cx + 14, baseY - 58, cx - 4, baseY - 92);
        ctx.stroke();
      }
      /* Tripod kettle. */
      ctx.strokeStyle = '#33261e';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx - 52, baseY + 6);
      ctx.lineTo(cx, baseY - 104);
      ctx.lineTo(cx + 52, baseY + 6);
      ctx.stroke();
      P.fillRoundRect(ctx, cx - 17, baseY - 84, 34, 28, 8, '#3d3a45');
      ctx.strokeStyle = '#3d3a45';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, baseY - 84, 14, Math.PI, 0);
      ctx.stroke();
    })(668, 832);

    /* Oasis palms and the moon's reflection (dates change colour). */
    P.ellipse(ctx, 896, 828, 128, 30, '#2c4a6e');
    P.ellipse(ctx, 896, 824, 104, 22, '#3d6390');
    P.reflectionColumn(ctx, P.makeRng(151), 896, 812, 850, 44, '#f8ecd0');
    P.waterStreaks(ctx, P.makeRng(152), 812, 848, '#bcd6f2', 14, 0.5);
    P.palmTree(ctx, 942, 824, 318, P.makeRng(153), {
      lean: -0.24, coconuts: 0, dates: on('dates-violet') ? '#9a6be8' : '#e8842c',
      trunk: '#5c3d28', frond: '#2e7d5c', frondDark: '#1d5240',
    });
    P.palmTree(ctx, 838, 830, 216, P.makeRng(154), {
      lean: 0.18, coconuts: 2, trunk: '#5c3d28', frond: '#358a66', frondDark: '#215c46',
    });
    /* Shrubs and rocks. */
    const scrub = P.makeRng(161);
    for (const [sx, sy] of [[520, 812], [96, 726], [770, 748], [300, 716]]) {
      for (let i = 0; i < 9; i++) {
        ctx.strokeStyle = i % 2 ? '#5c6e46' : '#485a38';
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx + (scrub() - 0.5) * 44, sy - 22, sx + (scrub() - 0.5) * 62, sy - 34 - scrub() * 14);
        ctx.stroke();
      }
    }
    for (const [rx, ry, rs] of [[584, 846, 26], [176, 700, 18], [812, 706, 22]]) {
      ctx.fillStyle = '#6b4a44';
      ctx.beginPath();
      ctx.moveTo(rx - rs, ry);
      ctx.lineTo(rx - rs * 0.4, ry - rs * 0.8);
      ctx.lineTo(rx + rs * 0.5, ry - rs * 0.62);
      ctx.lineTo(rx + rs, ry);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,190,140,0.3)';
      ctx.beginPath();
      ctx.moveTo(rx - rs * 0.4, ry - rs * 0.8);
      ctx.lineTo(rx + rs * 0.5, ry - rs * 0.62);
      ctx.lineTo(rx + rs * 0.1, ry - rs * 0.3);
      ctx.closePath();
      ctx.fill();
    }
    P.grainAndVignette(ctx, P.makeRng(171));
  }

  const desert = {
    id: 'desert',
    name: 'Desert Caravan Night',
    subtitle: 'Camels crossing under a huge moon',
    timeLimit: 160,
    particle: 'fireflies',
    accent: '#f2c93b',
    diffs: [
      { id: 'shooting-star-gone', x: 0.3, y: 0.15, r: 0.075, label: 'The shooting star never fell' },
      { id: 'camel-missing', x: 0.486, y: 0.62, r: 0.075, label: 'A camel left the caravan' },
      { id: 'blanket-teal', x: 0.656, y: 0.633, r: 0.056, label: 'The lead saddle turned teal' },
      { id: 'tent-flag-gold', x: 0.228, y: 0.7, r: 0.048, label: 'The tent flag turned gold' },
      { id: 'tent-window-dark', x: 0.128, y: 0.902, r: 0.05, label: 'The small tent window went dark' },
      { id: 'lantern-snuffed', x: 0.424, y: 0.863, r: 0.052, label: 'The path lantern was snuffed' },
      { id: 'campfire-cold', x: 0.668, y: 0.9, r: 0.064, label: 'The campfire burned down to ash' },
      { id: 'dates-violet', x: 0.844, y: 0.623, r: 0.056, label: 'The dates ripened violet' },
    ],
    paint: paintDesert,
  };

  /* ------------------------------------------------------------------ */
  /* 5 · Coral Reef Lagoon — turtle, clownfish, sunken gold.            */
  /* ------------------------------------------------------------------ */

  function paintReef(ctx, on) {
    const rng = P.makeRng(5505);
    P.fillSky(ctx, [[0, '#1a7a9e'], [0.3, '#11648c'], [0.62, '#0a4a72'], [1, '#063354']]);
    /* Sun rays slanting through the water. */
    for (let i = 0; i < 7; i++) {
      const x = 60 + i * 140 + rng() * 40;
      const grad = ctx.createLinearGradient(x, 0, x + 180, 700);
      grad.addColorStop(0, 'rgba(190,240,255,0.20)');
      grad.addColorStop(1, 'rgba(190,240,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 64, 0);
      ctx.lineTo(x + 268, 720);
      ctx.lineTo(x + 150, 720);
      ctx.closePath();
      ctx.fill();
    }
    /* Plankton motes. */
    for (let i = 0; i < 140; i++) {
      P.disc(ctx, rng() * 1000, rng() * 760, 1.3 + rng() * 1.8, `rgba(210,245,255,${0.18 + rng() * 0.4})`);
    }
    /* Far rock silhouettes. */
    P.ridge(ctx, [[-20, 700], [120, 470], [280, 620], [430, 500], [600, 640], [780, 480], [1020, 660]], 860, 'rgba(8,52,80,0.75)');
    P.ridge(ctx, [[-20, 760], [200, 600], [420, 720], [680, 590], [1020, 740]], 860, 'rgba(6,42,68,0.85)');

    /* Sandy floor with caustic light. */
    const sand = P.verticalGradient(ctx, [[0, '#d9c493'], [0.6, '#bfa87c'], [1, '#9c8a66']], 716, 860);
    ctx.fillStyle = sand;
    ctx.beginPath();
    ctx.moveTo(0, 748);
    ctx.quadraticCurveTo(280, 712, 560, 738);
    ctx.quadraticCurveTo(820, 760, 1000, 736);
    ctx.lineTo(1000, 860);
    ctx.lineTo(0, 860);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,252,230,0.4)';
    ctx.lineWidth = 3;
    const caustic = P.makeRng(181);
    for (let i = 0; i < 22; i++) {
      const x = caustic() * 940;
      const y = 752 + caustic() * 92;
      ctx.beginPath();
      ctx.arc(x, y, 16 + caustic() * 30, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }

    /* Coral builders. */
    function staghorn(cx, baseY, h, colour, seed) {
      const r = P.makeRng(seed);
      ctx.strokeStyle = colour;
      ctx.lineCap = 'round';
      function branch(x, y, angle, len, width, depth) {
        if (depth === 0 || len < 9) {
          P.disc(ctx, x, y, width * 0.85, P.mix(colour, '#ffffff', 0.45));
          return;
        }
        const nx = x + Math.cos(angle) * len;
        const ny = y + Math.sin(angle) * len;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + Math.cos(angle + 0.3) * len * 0.5, y + Math.sin(angle + 0.3) * len * 0.5, nx, ny);
        ctx.stroke();
        branch(nx, ny, angle - 0.42 - r() * 0.25, len * 0.76, width * 0.72, depth - 1);
        branch(nx, ny, angle + 0.36 + r() * 0.25, len * 0.72, width * 0.7, depth - 1);
        if (r() > 0.55) branch(nx, ny, angle + (r() - 0.5) * 0.3, len * 0.62, width * 0.62, depth - 1);
      }
      branch(cx, baseY, -Math.PI / 2, h * 0.34, 13, 5);
    }
    function brainCoral(cx, baseY, r, colour) {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.arc(cx, baseY, r, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = P.rgba('#000000', 0.22);
      ctx.lineWidth = 3;
      const rr = P.makeRng(Math.floor(cx));
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.arc(cx + (rr() - 0.5) * r, baseY - rr() * r * 0.55, r * (0.24 + rr() * 0.3), rr() * 3, rr() * 3 + 2.4);
        ctx.stroke();
      }
      P.ellipse(ctx, cx - r * 0.3, baseY - r * 0.72, r * 0.34, r * 0.16, 'rgba(255,255,255,0.28)', -0.4);
    }
    function seaFan(cx, baseY, h, colour) {
      ctx.save();
      ctx.translate(cx, baseY);
      ctx.strokeStyle = colour;
      ctx.lineWidth = 2.2;
      for (let i = -6; i <= 6; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(i * h * 0.06, -h * 0.55, i * h * 0.11, -h);
        ctx.stroke();
      }
      for (let j = 1; j <= 6; j++) {
        const t = j / 7;
        ctx.beginPath();
        ctx.moveTo(-h * 0.66 * t, -h * t);
        ctx.quadraticCurveTo(0, -h * t - h * 0.07, h * 0.66 * t, -h * t);
        ctx.stroke();
      }
      ctx.restore();
    }
    function seaweed(cx, baseY, h, colour, seed) {
      const r = P.makeRng(seed);
      for (let i = 0; i < 5; i++) {
        const x = cx + (i - 2) * 15;
        const sway = (r() - 0.5) * 60;
        ctx.strokeStyle = P.mix(colour, '#0a3d2e', r() * 0.5);
        ctx.lineWidth = 8 - Math.abs(i - 2);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, baseY);
        ctx.bezierCurveTo(x + sway, baseY - h * 0.36, x - sway, baseY - h * 0.66, x + sway * 0.7, baseY - h);
        ctx.stroke();
      }
    }

    staghorn(118, 806, 240, '#e87a5c', 191);
    staghorn(330, 828, 170, '#f2a65a', 192);
    staghorn(742, 822, 196, '#d95f7a', 193);
    brainCoral(238, 838, 58, '#7ac46a');
    brainCoral(640, 846, 46, '#5aa88c');
    brainCoral(880, 842, 64, '#8a7ad9');
    seaFan(912, 812, 196, on('fan-teal') ? '#2ec4b6' : '#e85a9e');
    seaFan(52, 820, 140, '#b45ae8');
    seaweed(420, 842, 220, '#2e9e6b', 194);
    seaweed(806, 848, 180, '#35b57f', 195);
    seaweed(168, 848, 150, '#2e9e6b', 196);

    /* Anemone with its clownfish (difference: one fish hides). */
    (function anemone(cx, baseY) {
      const r = P.makeRng(201);
      for (let i = 0; i < 46; i++) {
        const a = (i / 46) * Math.PI - Math.PI;
        const len = 44 + r() * 30;
        const tx = cx + Math.cos(a) * len * 1.25;
        const ty = baseY + Math.sin(a) * len * 0.72;
        ctx.strokeStyle = i % 2 ? '#ff8ac2' : '#e85a9e';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 18, baseY - 6);
        ctx.quadraticCurveTo(cx + Math.cos(a) * len * 0.7, baseY + Math.sin(a) * len * 0.4 - 12, tx, ty);
        ctx.stroke();
        P.disc(ctx, tx, ty, 5, '#ffc2dd');
      }
      P.ellipse(ctx, cx, baseY + 2, 56, 18, '#c94a82');
    })(228, 742);
    function clownfish(cx, cy, s, flip) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(flip * s, s);
      ctx.fillStyle = '#f28c28';
      ctx.beginPath();
      ctx.moveTo(-26, 0);
      ctx.quadraticCurveTo(-8, -17, 20, -13);
      ctx.quadraticCurveTo(34, -6, 34, 0);
      ctx.quadraticCurveTo(34, 6, 20, 13);
      ctx.quadraticCurveTo(-8, 17, -26, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-24, 0);
      ctx.lineTo(-42, -14);
      ctx.quadraticCurveTo(-36, 0, -42, 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(12, -14, 9, 28);
      ctx.fillRect(-14, -13, 7, 26);
      ctx.strokeStyle = '#2c2c3a';
      ctx.lineWidth = 2;
      ctx.strokeRect(12, -14, 9, 28);
      P.disc(ctx, 27, -4, 3.6, '#1d1a26');
      ctx.fillStyle = '#f6a83c';
      ctx.beginPath();
      ctx.moveTo(-2, 4);
      ctx.quadraticCurveTo(8, 16, -6, 18);
      ctx.quadraticCurveTo(-10, 10, -2, 4);
      ctx.fill();
      ctx.restore();
    }
    clownfish(196, 676, 1, 1);
    if (!on('clownfish-hides')) clownfish(268, 700, 0.82, -1);

    /* Fish school sweeping overhead (difference: one straggler lost). */
    function reefFish(cx, cy, s, colour, flip = 1) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(flip * s, s);
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(-24, 0);
      ctx.quadraticCurveTo(-4, -15, 22, -9);
      ctx.quadraticCurveTo(32, -3, 32, 0);
      ctx.quadraticCurveTo(32, 3, 22, 9);
      ctx.quadraticCurveTo(-4, 15, -24, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(-38, -13);
      ctx.quadraticCurveTo(-32, 0, -38, 13);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(2, -11, 6, 22);
      P.disc(ctx, 24, -3, 3.2, '#10222e');
      ctx.restore();
    }
    const school = [
      [318, 196, 1.05, '#ffd93b'], [392, 168, 1.15, '#ffd93b'], [468, 182, 1.0, '#ffcf3b'],
      [352, 244, 0.92, '#ffd93b'], [438, 232, 1.08, '#ffd93b'], [516, 222, 0.9, '#ffcf3b'],
      [286, 150, 0.85, '#ffd93b'], [548, 168, 0.8, '#ffd93b'],
    ];
    school.forEach(([x, y, s, c], i) => {
      if (on('school-straggler') && i === 4) return;
      reefFish(x, y, s, c);
    });
    reefFish(150, 330, 1.1, '#3fb6e8');
    reefFish(212, 376, 0.9, '#5ac9ff');
    reefFish(864, 392, 1.0, '#b45ae8', -1);
    reefFish(800, 442, 0.85, '#9a6be8', -1);

    /* Sea turtle gliding by (difference: it turns around). */
    (function turtle(cx, cy, flip) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(flip, 1);
      /* Flippers. */
      ctx.fillStyle = '#3d8a6b';
      for (const [fx, fy, rot] of [[52, 34, 0.7], [-58, 30, -0.6], [40, -38, -0.5], [-64, -26, 0.5]]) {
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, 38, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      /* Shell with scute pattern. */
      const shell = ctx.createRadialGradient(-18, -22, 12, 0, 0, 104);
      shell.addColorStop(0, '#6bb57f');
      shell.addColorStop(0.65, '#3f8a5c');
      shell.addColorStop(1, '#2a5c40');
      ctx.fillStyle = shell;
      ctx.beginPath();
      ctx.ellipse(0, 0, 98, 62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(20,60,40,0.65)';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 76, 44, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 32, -56 + Math.abs(i) * 9);
        ctx.quadraticCurveTo(i * 38, 0, i * 32, 56 - Math.abs(i) * 9);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-88 + Math.abs(i) * 12, i * 22);
        ctx.quadraticCurveTo(0, i * 27, 88 - Math.abs(i) * 12, i * 22);
        ctx.stroke();
      }
      P.ellipse(ctx, -26, -30, 40, 16, 'rgba(220,255,230,0.35)', -0.35);
      /* Head. */
      P.disc(ctx, 112, -8, 21, '#4a9e74');
      P.disc(ctx, 120, -14, 4, '#10222e');
      ctx.strokeStyle = '#2a5c40';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(122, -2, 8, 0.2, 1.5);
      ctx.stroke();
      ctx.restore();
    })(688, 268, on('turtle-turns') ? -1 : 1);

    /* Jellyfish drifting (difference: it blushes blue). */
    (function jellyfish(cx, cy, colour) {
      P.glowDisc(ctx, cx, cy, 92, colour, 0.4);
      const grad = ctx.createRadialGradient(cx - 16, cy - 26, 8, cx, cy, 62);
      grad.addColorStop(0, P.mix(colour, '#ffffff', 0.65));
      grad.addColorStop(1, P.rgba(colour, 0.82));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 56, Math.PI, 0);
      ctx.quadraticCurveTo(cx + 30, cy + 16, cx, cy + 8);
      ctx.quadraticCurveTo(cx - 30, cy + 16, cx - 56, cy);
      ctx.fill();
      ctx.strokeStyle = P.rgba(colour, 0.75);
      ctx.lineCap = 'round';
      for (let i = -3; i <= 3; i++) {
        ctx.lineWidth = i === 0 ? 7 : 4.4;
        ctx.beginPath();
        ctx.moveTo(cx + i * 14, cy + 10);
        ctx.bezierCurveTo(
          cx + i * 17 + 12, cy + 52,
          cx + i * 13 - 12, cy + 92,
          cx + i * 16 + 6, cy + 132 - Math.abs(i) * 9);
        ctx.stroke();
      }
      P.ellipse(ctx, cx - 20, cy - 32, 17, 9, 'rgba(255,255,255,0.65)', -0.5);
    })(862, 186, on('jelly-blue') ? '#4aa8e8' : '#ff8ac2');

    /* Bubble column from the rocks (difference: it stops). */
    if (!on('bubbles-stop')) {
      const bubbles = P.makeRng(211);
      for (let i = 0; i < 26; i++) {
        const t = i / 26;
        const bx = 596 + Math.sin(t * 9) * 17 + (bubbles() - 0.5) * 14;
        const by = 716 - t * 430;
        const br = 4 + t * 9 + bubbles() * 4;
        ctx.strokeStyle = 'rgba(220,248,255,0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.stroke();
        P.disc(ctx, bx - br * 0.34, by - br * 0.34, br * 0.26, 'rgba(255,255,255,0.9)');
      }
    }

    /* Sunken treasure chest (difference: lid shut). */
    (function sunkenChest(cx, baseY) {
      if (!on('reef-chest-shut')) {
        P.glowDisc(ctx, cx, baseY - 56, 104, '#ffcf5c', 0.55);
        ctx.fillStyle = '#4a3520';
        ctx.beginPath();
        ctx.moveTo(cx - 62, baseY - 48);
        ctx.quadraticCurveTo(cx - 72, baseY - 112, cx - 10, baseY - 116);
        ctx.lineTo(cx + 56, baseY - 102);
        ctx.quadraticCurveTo(cx + 44, baseY - 62, cx + 62, baseY - 48);
        ctx.closePath();
        ctx.fill();
        const gold = P.makeRng(221);
        for (let i = 0; i < 36; i++) {
          const gx = cx - 52 + gold() * 104;
          const gy = baseY - 50 - Math.sin((gx - cx + 62) / 124 * Math.PI) * 22 - gold() * 8;
          P.disc(ctx, gx, gy, 7, gold() > 0.4 ? '#ffcf5c' : '#e8a83b');
        }
        for (const [jx, jy, jc] of [[cx - 28, baseY - 62, '#e84a6b'], [cx + 16, baseY - 72, '#3fbfae'], [cx + 38, baseY - 56, '#b45ae8']]) {
          ctx.fillStyle = jc;
          ctx.beginPath();
          ctx.moveTo(jx, jy - 11);
          ctx.lineTo(jx + 9, jy);
          ctx.lineTo(jx, jy + 12);
          ctx.lineTo(jx - 9, jy);
          ctx.closePath();
          ctx.fill();
        }
        /* Pearl necklace spilling out. */
        ctx.strokeStyle = '#f6ecdc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx + 30, baseY - 54);
        ctx.quadraticCurveTo(cx + 84, baseY - 20, cx + 78, baseY + 8);
        ctx.stroke();
        for (let i = 0; i < 8; i++) {
          const t = i / 7;
          P.disc(ctx, cx + 30 + Math.sin(t * 2.2) * 48, baseY - 54 + t * 60, 4.6, '#fbf3e2');
        }
      }
      ctx.fillStyle = '#5c4028';
      ctx.fillRect(cx - 64, baseY - 50, 128, 50);
      ctx.fillStyle = '#46301e';
      for (let i = 0; i < 3; i++) ctx.fillRect(cx - 64, baseY - 50 + i * 17, 128, 3);
      if (on('reef-chest-shut')) {
        ctx.fillStyle = '#4a3520';
        ctx.beginPath();
        ctx.moveTo(cx - 64, baseY - 50);
        ctx.quadraticCurveTo(cx, baseY - 100, cx + 64, baseY - 50);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#2e3a40';
      ctx.fillRect(cx - 64, baseY - 50, 13, 50);
      ctx.fillRect(cx + 51, baseY - 50, 13, 50);
      P.fillRoundRect(ctx, cx - 14, baseY - 56, 28, 32, 5, '#c9a83b');
      P.disc(ctx, cx, baseY - 42, 5.4, '#4a3a10');
      /* Seaweed draped over the chest. */
      ctx.strokeStyle = '#2e7d5c';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 58, baseY - 46);
      ctx.quadraticCurveTo(cx - 30, baseY - 18, cx - 44, baseY + 4);
      ctx.stroke();
    })(478, 836);

    /* Starfish (difference: turns violet) and scattered shells. */
    function starfish(cx, cy, r, colour) {
      ctx.fillStyle = colour;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5 + 0.4;
        const rad = i % 2 ? r * 0.48 : r;
        const x = cx + Math.cos(a) * rad;
        const y = cy + Math.sin(a) * rad * 0.82;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + i * (Math.PI * 2 / 5) + 0.4;
        for (let j = 1; j <= 3; j++) {
          P.disc(ctx, cx + Math.cos(a) * r * 0.26 * j, cy + Math.sin(a) * r * 0.21 * j, 3.4, 'rgba(255,255,255,0.55)');
        }
      }
      P.disc(ctx, cx, cy, 5, 'rgba(255,255,255,0.6)');
    }
    starfish(142, 812, 40, on('starfish-violet') ? '#9a6be8' : '#f28c28');
    starfish(700, 800, 26, '#e85a7a');
    for (const [sx, sy] of [[560, 848], [300, 852], [828, 852]]) {
      ctx.fillStyle = '#f6d8c9';
      ctx.beginPath();
      ctx.arc(sx, sy, 15, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(160,100,80,0.65)';
      ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + i * 7, sy - 14);
        ctx.stroke();
      }
    }
    P.grainAndVignette(ctx, P.makeRng(231));
  }

  const reef = {
    id: 'reef',
    name: 'Coral Reef Lagoon',
    subtitle: 'A turtle, clownfish and sunken gold',
    timeLimit: 155,
    particle: 'bubbles',
    accent: '#3fd0c9',
    diffs: [
      { id: 'jelly-blue', x: 0.862, y: 0.26, r: 0.066, label: 'The jellyfish blushed blue' },
      { id: 'school-straggler', x: 0.438, y: 0.27, r: 0.056, label: 'A fish left the school' },
      { id: 'turtle-turns', x: 0.688, y: 0.312, r: 0.088, label: 'The turtle turned around' },
      { id: 'bubbles-stop', x: 0.596, y: 0.581, r: 0.058, label: 'The bubble column stopped' },
      { id: 'clownfish-hides', x: 0.244, y: 0.8, r: 0.06, label: 'A clownfish hid in the anemone' },
      { id: 'fan-teal', x: 0.912, y: 0.826, r: 0.066, label: 'The sea fan turned teal' },
      { id: 'reef-chest-shut', x: 0.478, y: 0.908, r: 0.07, label: 'The sunken chest shut' },
      { id: 'starfish-violet', x: 0.142, y: 0.944, r: 0.052, label: 'The starfish turned violet' },
    ],
    paint: paintReef,
  };

  /* ------------------------------------------------------------------ */
  /* 6 · Parisian Café Morning — dawn, awnings, the tower.              */
  /* ------------------------------------------------------------------ */

  function paintParis(ctx, on) {
    const rng = P.makeRng(6606);
    P.fillSky(ctx, [[0, '#33477a'], [0.36, '#7a6a9b'], [0.62, '#d98a7a'], [0.84, '#f2b183'], [1, '#f7cf9e']]);
    P.starField(ctx, rng, 46, 190, '#ffe9c9');
    P.glowDisc(ctx, 120, 520, 240, '#ffb35c', 0.55);
    P.cloudPuff(ctx, 250, 130, 1.1, '#8a729e', 0.7, rng);
    P.cloudPuff(ctx, 700, 96, 0.95, '#7a6390', 0.65, rng);
    P.cloudPuff(ctx, 480, 210, 0.75, '#c98a8a', 0.5, rng);
    for (let i = 0; i < 7; i++) {
      P.birdSilhouette(ctx, 120 + i * 46 + rng() * 18, 190 + (i % 3) * 30, 12, 'rgba(40,32,66,0.8)', rng());
    }

    /* Hot-air balloon drifting over the rooftops (difference: repainted). */
    (function balloon(cx, cy, stripeA, stripeB) {
      P.glowDisc(ctx, cx, cy, 96, '#ffb35c', 0.3);
      for (let i = -3; i <= 3; i++) {
        ctx.fillStyle = i % 2 ? stripeA : stripeB;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 58 * Math.cos(i * 0.42), 66, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(60,36,40,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 58, 66, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#4a3226';
      ctx.lineWidth = 2.6;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + s * 30, cy + 56);
        ctx.lineTo(cx + s * 15, cy + 92);
        ctx.stroke();
      }
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(cx - 17, cy + 92, 34, 26);
      ctx.fillStyle = '#5c3d22';
      for (let i = 0; i < 3; i++) ctx.fillRect(cx - 17, cy + 98 + i * 8, 34, 3);
      P.disc(ctx, cx, cy + 86, 7, '#3a2a33');
    })(852, 168, on('balloon-teal') ? '#2ec4b6' : '#d94f6b', on('balloon-teal') ? '#f7ead2' : '#f2c93b');

    /* The tower, lattice and all, with its dawn beacon. */
    (function eiffel(cx, baseY, h) {
      const iron = '#3a3350';
      const ironLight = '#55496e';
      ctx.strokeStyle = iron;
      ctx.lineCap = 'round';
      const legSpread = h * 0.34;
      for (const s of [-1, 1]) {
        ctx.lineWidth = 17;
        ctx.beginPath();
        ctx.moveTo(cx + s * legSpread, baseY);
        ctx.quadraticCurveTo(cx + s * legSpread * 0.42, baseY - h * 0.52, cx + s * h * 0.045, baseY - h * 0.94);
        ctx.stroke();
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(cx + s * legSpread * 0.72, baseY - h * 0.2);
        ctx.quadraticCurveTo(cx + s * legSpread * 0.3, baseY - h * 0.58, cx + s * h * 0.03, baseY - h * 0.94);
        ctx.stroke();
      }
      /* Cross lattice between the legs. */
      ctx.lineWidth = 4.4;
      ctx.strokeStyle = ironLight;
      for (let i = 0; i < 7; i++) {
        const t0 = i / 7;
        const t1 = (i + 1) / 7;
        const y0 = baseY - h * (0.06 + t0 * 0.82);
        const y1 = baseY - h * (0.06 + t1 * 0.82);
        const w0 = legSpread * (1 - t0 * 0.86);
        const w1 = legSpread * (1 - t1 * 0.86);
        ctx.beginPath();
        ctx.moveTo(cx - w0, y0);
        ctx.lineTo(cx + w1, y1);
        ctx.moveTo(cx + w0, y0);
        ctx.lineTo(cx - w1, y1);
        ctx.moveTo(cx - w0, y0);
        ctx.lineTo(cx + w0, y0);
        ctx.stroke();
      }
      /* Two viewing decks and the spire. */
      ctx.fillStyle = iron;
      ctx.fillRect(cx - legSpread * 0.66, baseY - h * 0.34, legSpread * 1.32, 15);
      ctx.fillRect(cx - legSpread * 0.4, baseY - h * 0.66, legSpread * 0.8, 13);
      ctx.fillRect(cx - 26, baseY - h * 0.97, 52, 20);
      ctx.strokeStyle = iron;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(cx, baseY - h * 0.97);
      ctx.lineTo(cx, baseY - h * 1.1);
      ctx.stroke();
      /* Arch between the feet. */
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(cx, baseY - 6, legSpread * 0.62, Math.PI, 0);
      ctx.stroke();
      if (!on('beacon-off')) {
        P.glowDisc(ctx, cx, baseY - h * 1.1, 52, '#ffe98a', 0.9);
        P.disc(ctx, cx, baseY - h * 1.1, 7, '#fff6c9');
        ctx.strokeStyle = 'rgba(255,233,138,0.5)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 44, baseY - h * 1.1);
        ctx.lineTo(cx + 44, baseY - h * 1.1);
        ctx.stroke();
      }
      /* Warm windows twinkling up the tower. */
      const tw = P.makeRng(241);
      for (let i = 0; i < 22; i++) {
        const t = tw();
        const y = baseY - h * (0.1 + t * 0.8);
        const w = legSpread * (1 - t * 0.86) * 0.8;
        P.disc(ctx, cx + (tw() - 0.5) * 2 * w, y, 3, 'rgba(255,217,138,0.9)');
      }
    })(540, 656, 492);

    /* Mansard rooftops with chimneys and dormer windows. */
    function rooftop(x, w, topY, baseY, wall, seed) {
      const r = P.makeRng(seed);
      ctx.fillStyle = wall;
      ctx.fillRect(x, topY + 56, w, baseY - topY - 56);
      ctx.fillStyle = '#4a4460';
      ctx.beginPath();
      ctx.moveTo(x - 8, topY + 62);
      ctx.lineTo(x + 20, topY);
      ctx.lineTo(x + w - 20, topY);
      ctx.lineTo(x + w + 8, topY + 62);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.lineWidth = 2;
      for (let i = 1; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(x + (w / 6) * i, topY + 4);
        ctx.lineTo(x + (w / 6) * i + (i - 3) * 4, topY + 60);
        ctx.stroke();
      }
      /* Chimney pots. */
      for (const cx of [x + w * 0.24, x + w * 0.72]) {
        ctx.fillStyle = '#8a5a50';
        ctx.fillRect(cx - 11, topY - 34, 22, 38);
        ctx.fillStyle = '#a86a5c';
        ctx.fillRect(cx - 8, topY - 46, 6, 14);
        ctx.fillRect(cx + 3, topY - 46, 6, 14);
      }
      /* Dormers. */
      for (let i = 0; i < 3; i++) {
        const dx = x + 24 + i * ((w - 64) / 2);
        ctx.fillStyle = '#5c5474';
        ctx.fillRect(dx - 4, topY + 22, 34, 40);
        P.litWindow(ctx, dx, topY + 27, 26, 32, { lit: r() > 0.4, frame: '#3a3350' });
        ctx.fillStyle = '#3a3350';
        ctx.beginPath();
        ctx.moveTo(dx - 7, topY + 24);
        ctx.lineTo(dx + 13, topY + 6);
        ctx.lineTo(dx + 33, topY + 24);
        ctx.closePath();
        ctx.fill();
      }
      /* Facade windows with tiny balconies. */
      const cols = Math.max(3, Math.round(w / 58));
      for (let row = 0; row < 2; row++) {
        for (let c = 0; c < cols; c++) {
          const wx = x + 18 + c * ((w - 36) / cols);
          const wy = topY + 86 + row * 84;
          if (wy + 56 > baseY) continue;
          P.litWindow(ctx, wx, wy, 30, 52, { lit: r() > 0.45, curtain: '#6b4a63', frame: '#4a3a44' });
          ctx.strokeStyle = 'rgba(40,32,48,0.8)';
          ctx.lineWidth = 2.4;
          ctx.strokeRect(wx - 4, wy + 40, 38, 16);
        }
      }
    }
    rooftop(372, 210, 470, 700, '#c9a183', 251);
    rooftop(648, 196, 486, 700, '#b98f74', 252);
    rooftop(852, 168, 462, 700, '#c49a7d', 253);

    /* Cat in the top window of the right house (difference: gone out). */
    P.litWindow(ctx, 906, 556, 52, 72, { curtain: '#7a2e3f', frame: '#4a3a44' });
    if (!on('window-cat-gone')) catSilhouette(ctx, 932, 628, 46, '#2c2130');

    /* The café: awning, sign, terrace tables. */
    (function cafe() {
      const x = 36;
      const w = 330;
      const topY = 330;
      const baseY = 792;
      ctx.fillStyle = '#e3c39c';
      ctx.fillRect(x, topY, w, baseY - topY);
      ctx.fillStyle = 'rgba(140,90,60,0.25)';
      for (let i = 0; i < 6; i++) ctx.fillRect(x, topY + 60 + i * 68, w, 3);
      /* Mansard cap. */
      ctx.fillStyle = '#4a4460';
      ctx.beginPath();
      ctx.moveTo(x - 10, topY + 8);
      ctx.lineTo(x + 34, topY - 64);
      ctx.lineTo(x + w - 34, topY - 64);
      ctx.lineTo(x + w + 10, topY + 8);
      ctx.closePath();
      ctx.fill();
      for (const cx of [x + 70, x + w - 80]) {
        ctx.fillStyle = '#8a5a50';
        ctx.fillRect(cx - 11, topY - 96, 22, 36);
        ctx.fillStyle = '#a86a5c';
        ctx.fillRect(cx - 8, topY - 108, 6, 14);
        ctx.fillRect(cx + 3, topY - 108, 6, 14);
      }
      /* Upper windows with flower boxes. */
      for (let i = 0; i < 3; i++) {
        const wx = x + 34 + i * 104;
        P.litWindow(ctx, wx, topY + 30, 52, 78, { lit: i !== 1, curtain: '#8a4a5c', frame: '#5c4438' });
        ctx.fillStyle = '#5c4438';
        ctx.fillRect(wx - 4, topY + 110, 60, 13);
        const fr = P.makeRng(261 + i);
        for (let f = 0; f < 9; f++) {
          P.disc(ctx, wx + 2 + fr() * 50, topY + 104 + fr() * 8, 5.4,
            ['#e85a7a', '#ff8ac2', '#f2c93b', '#7ac46a'][f % 4]);
        }
      }
      /* Painted sign (difference: café becomes tea room). */
      P.fillRoundRect(ctx, x + 58, topY + 140, 214, 54, 10, '#2e4a3e');
      ctx.strokeStyle = '#e8c87a';
      ctx.lineWidth = 3;
      P.roundRectPath(ctx, x + 64, topY + 146, 202, 42, 8);
      ctx.stroke();
      ctx.fillStyle = '#f7ead2';
      ctx.font = '700 27px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(on('sign-the') ? 'THÉ · SALON' : 'CAFÉ LUMIÈRE', x + w / 2, topY + 168);
      /* Striped awning (difference: repainted teal). */
      const awnY = topY + 206;
      const stripeA = on('awning-teal') ? '#1f8a7d' : '#c0392b';
      for (let i = 0; i < 11; i++) {
        ctx.fillStyle = i % 2 ? '#f7ead2' : stripeA;
        const sx = x + 6 + i * ((w - 12) / 11);
        ctx.beginPath();
        ctx.moveTo(sx, awnY);
        ctx.lineTo(sx + (w - 12) / 11, awnY);
        ctx.lineTo(sx + (w - 12) / 11 + 10, awnY + 52);
        ctx.lineTo(sx - 10, awnY + 52);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + (w - 12) / 22, awnY + 52, (w - 12) / 22, 0, Math.PI);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(x + 6, awnY + 44, w - 12, 10);
      /* Glowing café interior. */
      P.litWindow(ctx, x + 26, awnY + 66, 128, 150, {
        curtain: '#8a2e3f', frame: '#2e4a3e', top: '#ffe9b0', bottom: '#ff9d45',
      });
      P.litWindow(ctx, x + 182, awnY + 66, 112, 150, {
        curtain: '#8a2e3f', frame: '#2e4a3e', top: '#ffe9b0', bottom: '#ff9d45',
      });
      /* Silhouetted patrons and hanging lamps inside. */
      ctx.fillStyle = 'rgba(80,40,34,0.8)';
      for (const [px, py] of [[x + 66, awnY + 168], [x + 116, awnY + 176], [x + 228, awnY + 170]]) {
        P.disc(ctx, px, py - 26, 13, 'rgba(80,40,34,0.85)');
        ctx.beginPath();
        ctx.ellipse(px, py + 16, 20, 26, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      P.lanternOrb(ctx, x + 90, awnY + 104, 15, '#ffcf7a', true);
      P.lanternOrb(ctx, x + 238, awnY + 104, 15, '#ffcf7a', true);
    })();

    /* Cobblestone street. */
    const street = P.verticalGradient(ctx, [[0, '#8a7a8c'], [0.5, '#6e6076'], [1, '#52465e']], 700, 860);
    ctx.fillStyle = street;
    ctx.fillRect(0, 700, 1000, 160);
    ctx.fillStyle = 'rgba(247,220,190,0.35)';
    ctx.fillRect(0, 700, 1000, 6);
    const cobble = P.makeRng(271);
    for (let row = 0; row < 5; row++) {
      const y = 722 + row * 30;
      for (let x = (row % 2) * 34; x < 1000; x += 68) {
        P.ellipse(ctx, x + cobble() * 10, y + cobble() * 6, 30, 11,
          `rgba(${120 + cobble() * 40},${104 + cobble() * 30},${128 + cobble() * 30},0.55)`);
      }
    }
    P.reflectionColumn(ctx, P.makeRng(272), 200, 716, 850, 150, '#ffb84d');
    P.reflectionColumn(ctx, P.makeRng(273), 650, 716, 846, 54, on('lamp-off') ? '#5c5474' : '#ffcf7a');

    /* Terrace tables with umbrellas and coffee cups. */
    function terraceTable(cx, baseY, umbrella) {
      ctx.strokeStyle = '#3a2e38';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, baseY);
      ctx.lineTo(cx, baseY - 118);
      ctx.stroke();
      ctx.fillStyle = umbrella;
      ctx.beginPath();
      ctx.moveTo(cx - 72, baseY - 104);
      ctx.quadraticCurveTo(cx, baseY - 162, cx + 72, baseY - 104);
      ctx.quadraticCurveTo(cx + 36, baseY - 118, cx, baseY - 106);
      ctx.quadraticCurveTo(cx - 36, baseY - 118, cx - 72, baseY - 104);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.moveTo(cx - 72, baseY - 104);
      ctx.quadraticCurveTo(cx - 30, baseY - 140, cx, baseY - 146);
      ctx.quadraticCurveTo(cx - 26, baseY - 118, cx, baseY - 106);
      ctx.quadraticCurveTo(cx - 36, baseY - 118, cx - 72, baseY - 104);
      ctx.fill();
      P.ellipse(ctx, cx, baseY - 52, 44, 10, '#f7ead2');
      ctx.strokeStyle = '#8a7a6b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 52, 44, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#3a2e38';
      ctx.fillRect(cx - 4, baseY - 52, 8, 44);
      /* Cups with steam curls. */
      for (const dx of [-20, 16]) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx + dx - 8, baseY - 66, 16, 11);
        ctx.fillStyle = '#6b4226';
        ctx.fillRect(cx + dx - 8, baseY - 66, 16, 4);
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(cx + dx, baseY - 72);
        ctx.quadraticCurveTo(cx + dx + 6, baseY - 84, cx + dx, baseY - 96);
        ctx.stroke();
      }
      /* Bentwood chairs. */
      for (const s of [-1, 1]) {
        ctx.strokeStyle = '#4a3628';
        ctx.lineWidth = 4.4;
        ctx.beginPath();
        ctx.moveTo(cx + s * 58, baseY);
        ctx.lineTo(cx + s * 58, baseY - 44);
        ctx.quadraticCurveTo(cx + s * 58, baseY - 72, cx + s * 40, baseY - 70);
        ctx.moveTo(cx + s * 40, baseY - 44);
        ctx.lineTo(cx + s * 62, baseY - 44);
        ctx.moveTo(cx + s * 44, baseY - 44);
        ctx.lineTo(cx + s * 44, baseY);
        ctx.stroke();
      }
    }
    terraceTable(150, 846, '#c0392b');
    terraceTable(330, 852, '#2e7d8c');

    /* Plane trees along the street. */
    for (const [tx, th] of [[452, 240], [742, 216]]) {
      ctx.strokeStyle = '#4a3a34';
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tx, 806);
      ctx.quadraticCurveTo(tx + 8, 806 - th * 0.5, tx - 4, 806 - th * 0.72);
      ctx.stroke();
      const leafRng = P.makeRng(tx);
      for (let i = 0; i < 60; i++) {
        const a = leafRng() * Math.PI * 2;
        const d = Math.sqrt(leafRng()) * th * 0.34;
        const lx = tx + Math.cos(a) * d;
        const ly = 806 - th * 0.82 + Math.sin(a) * d * 0.72;
        P.disc(ctx, lx, ly, 13 + leafRng() * 15,
          P.mix('#3e6e46', '#7ab56a', leafRng()));
      }
      P.glowDisc(ctx, tx - 20, 806 - th * 0.9, th * 0.4, '#ffd98a', 0.22);
    }

    /* Street lamp (difference: switched off). */
    (function streetLamp(cx, baseY) {
      ctx.strokeStyle = '#2c2838';
      ctx.lineCap = 'round';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(cx, baseY);
      ctx.lineTo(cx, baseY - 258);
      ctx.stroke();
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx - 20, baseY);
      ctx.lineTo(cx + 20, baseY);
      ctx.moveTo(cx, baseY - 120);
      ctx.lineTo(cx - 26, baseY - 168);
      ctx.moveTo(cx, baseY - 120);
      ctx.lineTo(cx + 26, baseY - 168);
      ctx.stroke();
      if (!on('lamp-off')) P.glowDisc(ctx, cx, baseY - 292, 104, '#ffcf7a', 0.65);
      ctx.fillStyle = '#2c2838';
      ctx.beginPath();
      ctx.moveTo(cx - 26, baseY - 268);
      ctx.lineTo(cx, baseY - 330);
      ctx.lineTo(cx + 26, baseY - 268);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = on('lamp-off') ? '#4a5468' : '#ffe3a3';
      ctx.beginPath();
      ctx.moveTo(cx - 19, baseY - 268);
      ctx.lineTo(cx - 13, baseY - 308);
      ctx.lineTo(cx + 13, baseY - 308);
      ctx.lineTo(cx + 19, baseY - 268);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2c2838';
      ctx.fillRect(cx - 22, baseY - 268, 44, 8);
      P.disc(ctx, cx, baseY - 336, 6, '#2c2838');
    })(650, 820);

    /* Bicycle with a flower basket (difference: flowers gone). */
    (function bicycle(cx, baseY) {
      ctx.strokeStyle = '#26303e';
      ctx.lineWidth = 5;
      for (const wx of [cx - 62, cx + 62]) {
        ctx.beginPath();
        ctx.arc(wx, baseY - 42, 42, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(38,48,62,0.6)';
        for (let i = 0; i < 6; i++) {
          const a = i * Math.PI / 3;
          ctx.beginPath();
          ctx.moveTo(wx, baseY - 42);
          ctx.lineTo(wx + Math.cos(a) * 40, baseY - 42 + Math.sin(a) * 40);
          ctx.stroke();
        }
        ctx.strokeStyle = '#26303e';
        ctx.lineWidth = 5;
      }
      ctx.strokeStyle = '#a83232';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 62, baseY - 42);
      ctx.lineTo(cx - 18, baseY - 104);
      ctx.lineTo(cx + 44, baseY - 100);
      ctx.lineTo(cx + 62, baseY - 42);
      ctx.moveTo(cx + 44, baseY - 100);
      ctx.lineTo(cx - 2, baseY - 44);
      ctx.lineTo(cx - 62, baseY - 42);
      ctx.moveTo(cx - 2, baseY - 44);
      ctx.lineTo(cx - 18, baseY - 104);
      ctx.stroke();
      ctx.strokeStyle = '#26303e';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx - 26, baseY - 112);
      ctx.lineTo(cx - 8, baseY - 112);
      ctx.moveTo(cx + 44, baseY - 100);
      ctx.quadraticCurveTo(cx + 58, baseY - 126, cx + 74, baseY - 120);
      ctx.stroke();
      P.disc(ctx, cx - 2, baseY - 44, 9, '#3d3a45');
      /* Wicker basket on the handlebars. */
      ctx.fillStyle = '#b98a56';
      ctx.beginPath();
      ctx.moveTo(cx + 48, baseY - 116);
      ctx.lineTo(cx + 92, baseY - 116);
      ctx.lineTo(cx + 86, baseY - 84);
      ctx.lineTo(cx + 54, baseY - 84);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#8a6438';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + 50, baseY - 108 + i * 9);
        ctx.lineTo(cx + 90, baseY - 108 + i * 9);
        ctx.stroke();
      }
      if (!on('basket-flowers-gone')) {
        const fr = P.makeRng(281);
        for (let i = 0; i < 14; i++) {
          const fx = cx + 52 + fr() * 38;
          const fy = baseY - 118 - fr() * 20;
          P.disc(ctx, fx, fy, 7, ['#e85a7a', '#ff8ac2', '#f2c93b', '#ffffff'][i % 4]);
          P.disc(ctx, fx, fy, 2.6, '#e8842c');
        }
        for (let i = 0; i < 8; i++) {
          P.ellipse(ctx, cx + 54 + fr() * 36, baseY - 116 - fr() * 12, 8, 4, '#4a8a52', fr());
        }
      }
    })(838, 842);

    /* Pigeons pecking the cobbles (difference: one flutters off). */
    function pigeon(cx, cy, s, flip) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(flip * s, s);
      ctx.fillStyle = '#7a8494';
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 17, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5c6675';
      ctx.beginPath();
      ctx.moveTo(-20, -4);
      ctx.lineTo(-46, 6);
      ctx.lineTo(-42, 14);
      ctx.lineTo(-16, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3f7d8c';
      ctx.beginPath();
      ctx.ellipse(4, -4, 15, 10, -0.3, 0, Math.PI * 2);
      ctx.fill();
      P.disc(ctx, 24, -16, 10, '#66707e');
      P.disc(ctx, 27, -19, 2.6, '#1d1a26');
      ctx.fillStyle = '#e8842c';
      ctx.beginPath();
      ctx.moveTo(33, -16);
      ctx.lineTo(42, -13);
      ctx.lineTo(33, -11);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#c95f4a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-4, 15);
      ctx.lineTo(-4, 26);
      ctx.moveTo(8, 14);
      ctx.lineTo(10, 26);
      ctx.stroke();
      ctx.restore();
    }
    pigeon(468, 812, 1, 1);
    pigeon(532, 830, 0.88, -1);
    if (!on('pigeon-gone')) pigeon(498, 782, 0.8, 1);
    /* Scattered crumbs. */
    const crumb = P.makeRng(291);
    for (let i = 0; i < 18; i++) {
      P.disc(ctx, 440 + crumb() * 130, 800 + crumb() * 44, 2.6, '#e8d3a8');
    }

    /* Bunting across the street. */
    P.stringLights(ctx, 366, 420, 648, 396, 56, 9,
      ['#ffb84d', '#ff7a6b', '#7ad0c9', '#ffd98a'], {});

    P.grainAndVignette(ctx, P.makeRng(301));
  }

  const paris = {
    id: 'paris',
    name: 'Parisian Café Morning',
    subtitle: 'Dawn over the rooftops and café terraces',
    timeLimit: 150,
    particle: 'leaves',
    accent: '#ff9db0',
    diffs: [
      { id: 'beacon-off', x: 0.54, y: 0.134, r: 0.05, label: 'The tower beacon went out' },
      { id: 'balloon-teal', x: 0.852, y: 0.195, r: 0.068, label: 'The balloon was repainted teal' },
      { id: 'sign-the', x: 0.201, y: 0.579, r: 0.066, label: 'The café became a tea room' },
      { id: 'awning-teal', x: 0.201, y: 0.679, r: 0.088, label: 'The awning turned teal' },
      { id: 'window-cat-gone', x: 0.932, y: 0.7, r: 0.052, label: 'The window cat went out' },
      { id: 'lamp-off', x: 0.65, y: 0.615, r: 0.056, label: 'The street lamp switched off' },
      { id: 'basket-flowers-gone', x: 0.91, y: 0.85, r: 0.056, label: 'The basket flowers vanished' },
      { id: 'pigeon-gone', x: 0.498, y: 0.9, r: 0.056, label: 'A pigeon fluttered off' },
    ],
    paint: paintParis,
  };

  return [kyoto, pirateCove, alpine, desert, reef, paris];
})();

window.LanternAtlas.Scenes = Scenes;
