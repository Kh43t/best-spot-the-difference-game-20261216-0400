'use strict';
/* Lantern Atlas — engine.js
 * Game state and everything that moves: screens (title / play / pause /
 * complete / fail), the countdown, scoring with combos, hints, the
 * magnifier, keyboard aiming, ambient particles, found markers and
 * localStorage progress. Scene artwork lives in scenes.js; this file
 * only composites the two pre-painted panels and the live overlays. */

window.LanternAtlas = window.LanternAtlas || {};

const Engine = (() => {
  const P = window.LanternAtlas.Painter;
  const Scenes = window.LanternAtlas.Scenes;
  const Audio = window.LanternAtlas.Audio;
  const W = P.SCENE_W;
  const H = P.SCENE_H;
  const PAD_ROOTS = [196, 174.61, 220, 146.83, 164.81, 261.63];
  const WRONG_LINES = [
    'Nothing changed there — minus 5 seconds.',
    'That spot is identical. Keep looking.',
    'A false lantern. The clock noticed.',
    'Not that one. Minus 5 seconds.',
  ];

  const el = (id) => document.getElementById(id);
  const dom = {
    sceneName: el('hud-scene'),
    counterBig: el('counter-big'),
    counterWords: el('counter-words'),
    counterDots: el('counter-dots'),
    statTime: el('stat-time'),
    timeFill: el('time-fill'),
    statScore: el('stat-score'),
    statCombo: el('stat-combo'),
    btnHint: el('btn-hint'),
    hintCount: el('hint-count'),
    btnMagnifier: el('btn-magnifier'),
    btnPause: el('btn-pause'),
    btnMute: el('btn-mute'),
    btnMenu: el('btn-menu'),
    screenTitle: el('screen-title'),
    screenPlay: el('screen-play'),
    levelGrid: el('level-grid'),
    heroCanvas: el('hero-canvas'),
    panelLeft: el('panel-left'),
    panelRight: el('panel-right'),
    canvasLeft: el('canvas-left'),
    canvasRight: el('canvas-right'),
    toast: el('toast'),
    overlayPause: el('overlay-pause'),
    overlayComplete: el('overlay-complete'),
    overlayFail: el('overlay-fail'),
  };

  /* --- Persistent progress ------------------------------------------- */

  const progress = loadProgress();

  function loadProgress() {
    try {
      const raw = window.localStorage.getItem('lantern-atlas-progress');
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          unlocked: Math.min(Math.max(parsed.unlocked || 0, 0), Scenes.length - 1),
          stars: parsed.stars || {},
          best: parsed.best || {},
        };
      }
    } catch (err) { /* storage unavailable: play without saving */ }
    return { unlocked: 0, stars: {}, best: {} };
  }

  function saveProgress() {
    try {
      window.localStorage.setItem('lantern-atlas-progress', JSON.stringify(progress));
    } catch (err) { /* ignore: progress is a nicety, not a requirement */ }
  }

  /* --- Run state ------------------------------------------------------ */

  let screen = 'title';
  let run = null;
  let toastTimer = 0;
  let lastFrameAt = 0;
  let lastTickSecond = -1;

  const baseLeft = document.createElement('canvas');
  const baseRight = document.createElement('canvas');
  baseLeft.width = W;
  baseLeft.height = H;
  baseRight.width = W;
  baseRight.height = H;

  function paintBase(scene, altered) {
    const canvas = altered ? baseRight : baseLeft;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    const active = new Set(altered ? scene.diffs.map((d) => d.id) : []);
    scene.paint(ctx, (id) => active.has(id));
    return canvas;
  }

  function newRun(sceneIndex) {
    const scene = Scenes[sceneIndex];
    paintBase(scene, false);
    paintBase(scene, true);
    return {
      sceneIndex,
      scene,
      found: new Set(),
      score: 0,
      mistakes: 0,
      hintsLeft: 3,
      hintsUsed: 0,
      timeLeft: scene.timeLimit,
      combo: 0,
      lastFindAt: -Infinity,
      paused: false,
      over: false,
      startedAt: performance.now(),
      hint: null,
      wrongMarks: [],
      bursts: [],
      floaters: [],
      particles: makeParticles(scene.particle),
      crosshair: { panel: 0, x: 0.5, y: 0.5, visible: false },
      pointer: { panel: -1, x: 0.5, y: 0.5, inside: false },
      magnifier: false,
      magnifierHeld: false,
    };
  }

  function makeParticles(kind) {
    const rng = P.makeRng(9000 + kind.length * 137);
    const list = [];
    for (let i = 0; i < 46; i++) {
      list.push({
        x: rng(),
        y: rng(),
        size: 0.6 + rng() * 1.1,
        speed: 0.5 + rng(),
        phase: rng() * Math.PI * 2,
        spin: (rng() - 0.5) * 2.4,
      });
    }
    return list;
  }

  /* --- HUD ------------------------------------------------------------ */

  function formatTime(seconds) {
    const total = Math.max(0, Math.ceil(seconds));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function refreshHud() {
    if (!run) {
      dom.sceneName.textContent = 'Spot the difference';
      dom.counterBig.textContent = '8';
      dom.counterWords.textContent = 'in every place';
      dom.counterDots.innerHTML = '';
      dom.statTime.textContent = '–:––';
      dom.timeFill.style.width = '100%';
      dom.statScore.textContent = '0';
      dom.statCombo.textContent = '';
      dom.btnHint.disabled = true;
      dom.btnPause.disabled = true;
      dom.btnMagnifier.disabled = true;
      return;
    }
    const total = run.scene.diffs.length;
    const remaining = total - run.found.size;
    dom.sceneName.textContent = `${run.sceneIndex + 1} · ${run.scene.name}`;
    dom.counterBig.textContent = String(remaining);
    dom.counterWords.textContent = remaining === 1 ? 'of 8 left — one more!' : 'of 8 left';
    if (dom.counterDots.children.length !== total) {
      dom.counterDots.innerHTML = '';
      for (let i = 0; i < total; i++) dom.counterDots.appendChild(document.createElement('i'));
    }
    [...dom.counterDots.children].forEach((dot, i) => {
      dot.classList.toggle('found', i < run.found.size);
    });
    dom.statTime.textContent = formatTime(run.timeLeft);
    const frac = Math.max(0, Math.min(1, run.timeLeft / run.scene.timeLimit));
    dom.timeFill.style.width = `${frac * 100}%`;
    dom.timeFill.classList.toggle('low', run.timeLeft <= 20);
    dom.statTime.classList.toggle('low-time', run.timeLeft <= 20 && !run.over);
    dom.statScore.textContent = run.score.toLocaleString('en-US');
    dom.statCombo.textContent = run.combo >= 2 ? `Combo ×${run.combo}` : '';
    dom.hintCount.textContent = String(run.hintsLeft);
    dom.btnHint.disabled = run.over || run.paused || run.hintsLeft <= 0;
    dom.btnPause.disabled = run.over;
    dom.btnMagnifier.disabled = run.over;
    dom.btnMagnifier.setAttribute('aria-pressed', String(run.magnifier || run.magnifierHeld));
    dom.btnMute.setAttribute('aria-pressed', String(Audio.isMuted()));
    dom.btnMute.textContent = Audio.isMuted() ? 'Muted' : 'Sound';
  }

  function showToast(text, bad = false) {
    dom.toast.textContent = text;
    dom.toast.classList.toggle('bad', bad);
    dom.toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => dom.toast.classList.remove('show'), 2600);
  }

  /* --- Screens -------------------------------------------------------- */

  function showTitle() {
    screen = 'title';
    run = null;
    dom.screenTitle.hidden = false;
    dom.screenPlay.hidden = true;
    dom.overlayPause.hidden = true;
    dom.overlayComplete.hidden = true;
    dom.overlayFail.hidden = true;
    buildLevelCards();
    refreshHud();
  }

  function startScene(sceneIndex) {
    screen = 'play';
    run = newRun(sceneIndex);
    dom.screenTitle.hidden = true;
    dom.screenPlay.hidden = false;
    dom.overlayPause.hidden = true;
    dom.overlayComplete.hidden = true;
    dom.overlayFail.hidden = true;
    lastTickSecond = -1;
    Audio.unlock(PAD_ROOTS[sceneIndex]);
    Audio.retunePad(PAD_ROOTS[sceneIndex]);
    refreshHud();
    showToast(`${run.scene.name} — find all 8 differences.`);
  }

  function sceneThumbnail(scene, canvas, cropY) {
    const off = document.createElement('canvas');
    off.width = W;
    off.height = H;
    scene.paint(off.getContext('2d'), () => false);
    const ctx = canvas.getContext('2d');
    const scale = canvas.width / W;
    const sourceH = canvas.height / scale;
    ctx.drawImage(off, 0, cropY, W, sourceH, 0, 0, canvas.width, canvas.height);
  }

  function buildLevelCards() {
    sceneThumbnail(Scenes[0], dom.heroCanvas, 120);
    dom.levelGrid.innerHTML = '';
    Scenes.forEach((scene, index) => {
      const locked = index > progress.unlocked;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `level-card${locked ? ' locked' : ''}`;
      card.disabled = locked;
      card.setAttribute('role', 'listitem');
      card.setAttribute('aria-label', locked
        ? `${scene.name}, locked. Finish the previous place to unlock.`
        : `Play ${scene.name}`);
      const thumb = document.createElement('canvas');
      thumb.width = 560;
      thumb.height = 256;
      const cropY = [150, 150, 150, 330, 190, 150][index];
      sceneThumbnail(scene, thumb, cropY);
      const meta = document.createElement('span');
      meta.className = 'level-meta';
      const stars = progress.stars[scene.id] || 0;
      const starHtml = [1, 2, 3]
        .map((n) => `<span class="${n <= stars ? 'lit' : ''}">★</span>`)
        .join('');
      meta.innerHTML =
        `<span class="level-number">${index + 1}</span>` +
        `<span><span class="level-name">${scene.name}</span>` +
        `<span class="level-sub">${scene.subtitle} · ${formatTime(scene.timeLimit)}</span></span>` +
        `<span class="level-stars">${starHtml}</span>`;
      card.appendChild(thumb);
      card.appendChild(meta);
      if (locked) {
        const lock = document.createElement('span');
        lock.className = 'level-lock';
        lock.textContent = 'Locked';
        card.appendChild(lock);
      }
      card.addEventListener('click', () => {
        Audio.unlock(PAD_ROOTS[index]);
        Audio.playClick();
        startScene(index);
      });
      dom.levelGrid.appendChild(card);
    });
  }

  /* --- Scoring events ------------------------------------------------- */

  function markAt(panel, nx, ny) {
    if (!run || run.over || run.paused || screen !== 'play') return;
    Audio.unlock(PAD_ROOTS[run.sceneIndex]);
    const px = nx * W;
    const py = ny * H;
    let best = null;
    let bestDist = Infinity;
    for (const diff of run.scene.diffs) {
      if (run.found.has(diff.id)) continue;
      const dx = px - diff.x * W;
      const dy = py - diff.y * H;
      const dist = Math.hypot(dx, dy);
      const reach = Math.max(diff.r * W, 40);
      if (dist <= reach && dist < bestDist) {
        best = diff;
        bestDist = dist;
      }
    }
    if (best) {
      registerFind(best);
    } else {
      registerMiss(panel, nx, ny);
    }
    refreshHud();
  }

  function registerFind(diff) {
    const now = performance.now();
    run.combo = now - run.lastFindAt <= 7000 ? run.combo + 1 : 1;
    run.lastFindAt = now;
    run.found.add(diff.id);
    const gained = 1000 + (run.combo - 1) * 200;
    run.score += gained;
    run.bursts.push({ x: diff.x, y: diff.y, born: now });
    run.floaters.push({ x: diff.x, y: diff.y, text: `+${gained.toLocaleString('en-US')}`, born: now });
    if (run.hint && run.hint.id === diff.id) run.hint = null;
    Audio.playFind(run.combo - 1);
    const remaining = run.scene.diffs.length - run.found.size;
    if (remaining > 0) {
      showToast(`✓ ${diff.label}  ·  ${remaining} to go`);
    }
    if (remaining === 0) completeScene();
  }

  function registerMiss(panel, nx, ny) {
    run.mistakes += 1;
    run.combo = 0;
    run.score = Math.max(0, run.score - 150);
    run.timeLeft = Math.max(0, run.timeLeft - 5);
    run.wrongMarks.push({ panel, x: nx, y: ny, born: performance.now() });
    const figure = panel === 0 ? dom.panelLeft : dom.panelRight;
    figure.classList.remove('shake');
    void figure.offsetWidth;
    figure.classList.add('shake');
    Audio.playWrong();
    showToast(WRONG_LINES[run.mistakes % WRONG_LINES.length], true);
    if (run.timeLeft <= 0) failScene();
  }

  function useHint() {
    if (!run || run.over || run.paused || run.hintsLeft <= 0) return;
    const remaining = run.scene.diffs.filter((d) => !run.found.has(d.id));
    if (!remaining.length) return;
    const pick = remaining[Math.floor(Math.random() * remaining.length)];
    run.hintsLeft -= 1;
    run.hintsUsed += 1;
    run.score = Math.max(0, run.score - 200);
    run.hint = { id: pick.id, until: performance.now() + 2800 };
    Audio.playHint();
    showToast('A lantern glows near one difference…');
    refreshHud();
  }

  function starsForRun() {
    let stars = 1;
    if (run.mistakes <= 2) stars += 1;
    if (run.timeLeft >= run.scene.timeLimit * 0.25) stars += 1;
    return stars;
  }

  function completeScene() {
    run.over = true;
    const timeBonus = Math.round(run.timeLeft) * 10;
    run.score += timeBonus;
    const stars = starsForRun();
    const id = run.scene.id;
    progress.stars[id] = Math.max(progress.stars[id] || 0, stars);
    progress.best[id] = Math.max(progress.best[id] || 0, run.score);
    progress.unlocked = Math.max(progress.unlocked, Math.min(run.sceneIndex + 1, Scenes.length - 1));
    saveProgress();
    Audio.playFanfare(stars);
    el('complete-title').textContent = `${run.scene.name} — complete`;
    el('complete-stars').innerHTML = [1, 2, 3]
      .map((n) => `<span class="${n <= stars ? 'lit' : ''}">★</span>`)
      .join('');
    el('complete-score').textContent = run.score.toLocaleString('en-US');
    el('complete-time').textContent = formatTime(run.timeLeft);
    el('complete-mistakes').textContent = String(run.mistakes);
    el('complete-best').textContent = (progress.best[id] || run.score).toLocaleString('en-US');
    const isLast = run.sceneIndex >= Scenes.length - 1;
    el('complete-note').textContent = isLast
      ? 'Every lantern in the atlas is lit. Replay any place to chase three stars.'
      : `Time bonus +${timeBonus.toLocaleString('en-US')}. The next place is unlocked.`;
    el('btn-next').hidden = isLast;
    window.setTimeout(() => {
      if (run && run.over) dom.overlayComplete.hidden = false;
    }, 650);
    refreshHud();
  }

  function failScene() {
    if (!run || run.over) return;
    run.over = true;
    Audio.playFail();
    const remaining = run.scene.diffs.length - run.found.size;
    el('fail-note').textContent =
      `${remaining} difference${remaining === 1 ? '' : 's'} still hiding in ${run.scene.name}. ` +
      'Hints and the magnifier are your friends.';
    dom.overlayFail.hidden = false;
    refreshHud();
  }

  function setPaused(next) {
    if (!run || run.over) return;
    run.paused = next;
    dom.overlayPause.hidden = !next;
    refreshHud();
  }

  /* --- Panel compositing ---------------------------------------------- */

  function drawFoundMarker(ctx, diff, now) {
    const cx = diff.x * W;
    const cy = diff.y * H;
    const pulse = 1 + Math.sin(now / 340) * 0.055;
    const radius = Math.max(diff.r * W * 0.94, 34) * pulse;
    P.glowDisc(ctx, cx, cy, radius * 1.55, '#ffcf5c', 0.34);
    ctx.strokeStyle = 'rgba(46,30,8,0.85)';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffd98a';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,246,220,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 6, 0, Math.PI * 2);
    ctx.stroke();
    /* Check badge riding the ring. */
    const bx = cx + radius * 0.72;
    const by = cy - radius * 0.72;
    P.disc(ctx, bx, by, 17, '#e8b34b');
    ctx.strokeStyle = '#2c1c08';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bx, by, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#2c1c08';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(bx - 8, by + 0.5);
    ctx.lineTo(bx - 2.5, by + 6.5);
    ctx.lineTo(bx + 8.5, by - 6.5);
    ctx.stroke();
  }

  function drawHintRing(ctx, diff, now) {
    const cx = diff.x * W;
    const cy = diff.y * H;
    const base = Math.max(diff.r * W * 1.5, 62);
    for (let i = 0; i < 3; i++) {
      const t = ((now / 900) + i / 3) % 1;
      ctx.strokeStyle = `rgba(255,217,138,${0.85 * (1 - t)})`;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(cx, cy, base * (0.55 + t * 0.75), 0, Math.PI * 2);
      ctx.stroke();
    }
    P.glowDisc(ctx, cx, cy, base * 1.15, '#ffcf5c', 0.3 + Math.sin(now / 200) * 0.12);
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 3;
    ctx.setLineDash([9, 8]);
    ctx.beginPath();
    ctx.arc(cx, cy, base * 0.72, now / 700, now / 700 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawWrongMark(ctx, mark, now) {
    const age = (now - mark.born) / 750;
    if (age >= 1) return;
    const cx = mark.x * W;
    const cy = mark.y * H;
    const size = 21 + age * 9;
    ctx.strokeStyle = `rgba(255,92,72,${0.95 * (1 - age)})`;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - size, cy - size);
    ctx.lineTo(cx + size, cy + size);
    ctx.moveTo(cx + size, cy - size);
    ctx.lineTo(cx - size, cy + size);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - age)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawBurst(ctx, burst, now) {
    const age = (now - burst.born) / 720;
    if (age >= 1) return;
    const cx = burst.x * W;
    const cy = burst.y * H;
    const rng = P.makeRng(Math.floor(burst.born) % 100000);
    for (let i = 0; i < 26; i++) {
      const angle = rng() * Math.PI * 2;
      const dist = (34 + rng() * 92) * (1 - Math.pow(1 - age, 2));
      const x = cx + Math.cos(angle) * dist;
      const y = cy + Math.sin(angle) * dist + age * age * 34;
      const r = (3.6 - age * 2.2) * (0.6 + rng() * 0.8);
      P.disc(ctx, x, y, Math.max(0.8, r), `rgba(255,${205 + Math.floor(rng() * 40)},110,${0.95 * (1 - age)})`);
    }
    ctx.strokeStyle = `rgba(255,230,170,${0.8 * (1 - age)})`;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(cx, cy, 26 + age * 96, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawFloater(ctx, floater, now) {
    const age = (now - floater.born) / 1300;
    if (age >= 1) return;
    const x = floater.x * W;
    const y = floater.y * H - 54 - age * 58;
    ctx.font = '700 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = `rgba(44,28,8,${0.85 * (1 - age)})`;
    ctx.strokeText(floater.text, x, y);
    ctx.fillStyle = `rgba(255,233,170,${1 - age * age})`;
    ctx.fillText(floater.text, x, y);
  }

  /* Ambient particles: identical on both panels so they never look like
   * a difference. Positions derive from elapsed time, not frame count. */
  function drawParticles(ctx, kind, now) {
    const t = now / 1000;
    for (const p of run.particles) {
      let x;
      let y;
      if (kind === 'bubbles') {
        x = (p.x + Math.sin(t * 0.7 + p.phase) * 0.012) * W;
        y = (1 - ((p.y + t * 0.045 * p.speed) % 1)) * H;
        ctx.strokeStyle = 'rgba(220,248,255,0.55)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(x, y, 4.5 * p.size, 0, Math.PI * 2);
        ctx.stroke();
        P.disc(ctx, x - 1.6 * p.size, y - 1.6 * p.size, 1.3 * p.size, 'rgba(255,255,255,0.8)');
      } else if (kind === 'fireflies' || kind === 'sparkle') {
        x = (p.x + Math.sin(t * 0.32 * p.speed + p.phase) * 0.035) * W;
        y = (p.y + Math.cos(t * 0.26 * p.speed + p.phase * 1.7) * 0.03) * H;
        const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.6 + p.phase * 3));
        P.glowDisc(ctx, x, y, 13 * p.size, '#ffe98a', 0.4 * twinkle);
        P.disc(ctx, x, y, 2.3 * p.size, `rgba(255,246,201,${twinkle})`);
      } else {
        const fall = kind === 'snow' ? 0.035 : 0.028;
        x = (p.x + Math.sin(t * 0.55 * p.speed + p.phase) * 0.03) * W;
        y = ((p.y + t * fall * p.speed) % 1) * H;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(p.phase + t * p.spin);
        if (kind === 'snow') {
          P.disc(ctx, 0, 0, 3.1 * p.size, 'rgba(255,255,255,0.88)');
        } else if (kind === 'petals') {
          P.ellipse(ctx, 0, 0, 7 * p.size, 4 * p.size, 'rgba(249,201,216,0.85)');
        } else {
          P.ellipse(ctx, 0, 0, 7.5 * p.size, 3.8 * p.size,
            p.phase > 3 ? 'rgba(232,160,80,0.85)' : 'rgba(122,181,106,0.85)');
        }
        ctx.restore();
      }
    }
  }

  function drawCrosshair(ctx) {
    const { x, y } = run.crosshair;
    const cx = x * W;
    const cy = y * H;
    P.glowDisc(ctx, cx, cy, 46, '#ffcf5c', 0.35);
    ctx.strokeStyle = '#2c1c08';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 27, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffd98a';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 27, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineCap = 'round';
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * 34, cy + dy * 34);
      ctx.lineTo(cx + dx * 48, cy + dy * 48);
      ctx.stroke();
    }
    P.disc(ctx, cx, cy, 3.6, '#fff3d6');
  }

  function drawMagnifier(ctx, panel) {
    const active = (run.magnifier || run.magnifierHeld) && run.pointer.inside && run.pointer.panel === panel;
    if (!active) return;
    const zoom = 2.15;
    const lensR = 118;
    const cx = run.pointer.x * W;
    const cy = run.pointer.y * H;
    const base = panel === 0 ? baseLeft : baseRight;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, lensR, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(
      base,
      cx - lensR / zoom, cy - lensR / zoom, (lensR * 2) / zoom, (lensR * 2) / zoom,
      cx - lensR, cy - lensR, lensR * 2, lensR * 2);
    /* Found markers, magnified with the picture. */
    for (const diff of run.scene.diffs) {
      if (!run.found.has(diff.id)) continue;
      const mx = cx + (diff.x * W - cx) * zoom;
      const my = cy + (diff.y * H - cy) * zoom;
      if (Math.hypot(mx - cx, my - cy) > lensR + 60) continue;
      ctx.strokeStyle = '#ffd98a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(mx, my, Math.max(diff.r * W * 0.94, 34) * zoom, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(44,28,8,0.9)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, lensR + 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#e8b34b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, lensR + 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#5c3d22';
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + lensR * 0.72, cy + lensR * 0.72);
    ctx.lineTo(cx + lensR * 1.12, cy + lensR * 1.12);
    ctx.stroke();
  }

  function drawPanel(canvas, base, panel, now) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(base, 0, 0);
    if (!run) return;
    drawParticles(ctx, run.scene.particle, now);
    if (run.hint && now < run.hint.until) {
      const diff = run.scene.diffs.find((d) => d.id === run.hint.id);
      if (diff && !run.found.has(diff.id)) drawHintRing(ctx, diff, now);
    }
    for (const diff of run.scene.diffs) {
      if (run.found.has(diff.id)) drawFoundMarker(ctx, diff, now);
    }
    for (const burst of run.bursts) drawBurst(ctx, burst, now);
    for (const floater of run.floaters) drawFloater(ctx, floater, now);
    for (const mark of run.wrongMarks) {
      if (mark.panel === panel) drawWrongMark(ctx, mark, now);
    }
    if (run.crosshair.visible && run.crosshair.panel === panel && !run.over) drawCrosshair(ctx);
    drawMagnifier(ctx, panel);
  }

  /* --- Main loop ------------------------------------------------------ */

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - lastFrameAt) / 1000 || 0);
    lastFrameAt = now;
    if (screen !== 'play' || !run) return;
    if (!run.paused && !run.over) {
      run.timeLeft = Math.max(0, run.timeLeft - dt);
      const whole = Math.ceil(run.timeLeft);
      if (run.timeLeft <= 15 && whole !== lastTickSecond && whole > 0) {
        lastTickSecond = whole;
        Audio.playTick();
      }
      if (run.timeLeft <= 0) failScene();
      refreshHud();
    }
    run.wrongMarks = run.wrongMarks.filter((m) => now - m.born < 800);
    run.bursts = run.bursts.filter((b) => now - b.born < 760);
    run.floaters = run.floaters.filter((f) => now - f.born < 1350);
    drawPanel(dom.canvasLeft, baseLeft, 0, now);
    drawPanel(dom.canvasRight, baseRight, 1, now);
  }

  /* --- Input ---------------------------------------------------------- */

  function canvasPoint(canvas, event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
    };
  }

  function bindPanel(canvas, panel) {
    canvas.addEventListener('pointerdown', (event) => {
      const point = canvasPoint(canvas, event);
      run && (run.pointer = { panel, x: point.x, y: point.y, inside: true });
      if (run) run.crosshair.visible = false;
      markAt(panel, point.x, point.y);
    });
    canvas.addEventListener('pointermove', (event) => {
      if (!run) return;
      const point = canvasPoint(canvas, event);
      run.pointer = { panel, x: point.x, y: point.y, inside: true };
    });
    canvas.addEventListener('pointerleave', () => {
      if (run && run.pointer.panel === panel) run.pointer.inside = false;
    });
  }

  function toggleMute() {
    const muted = Audio.setMuted(!Audio.isMuted());
    showToast(muted ? 'Sound off.' : 'Sound on.');
    refreshHud();
  }

  function bindControls() {
    bindPanel(dom.canvasLeft, 0);
    bindPanel(dom.canvasRight, 1);
    dom.btnHint.addEventListener('click', useHint);
    dom.btnMagnifier.addEventListener('click', () => {
      if (!run) return;
      run.magnifier = !run.magnifier;
      Audio.playClick();
      showToast(run.magnifier ? 'Magnifier on — move over a panel.' : 'Magnifier off.');
      refreshHud();
    });
    dom.btnPause.addEventListener('click', () => setPaused(true));
    dom.btnMute.addEventListener('click', toggleMute);
    dom.btnMenu.addEventListener('click', () => { Audio.playClick(); showTitle(); });
    el('btn-resume').addEventListener('click', () => setPaused(false));
    el('btn-restart-pause').addEventListener('click', () => startScene(run.sceneIndex));
    el('btn-menu-pause').addEventListener('click', showTitle);
    el('btn-next').addEventListener('click', () => startScene(Math.min(run.sceneIndex + 1, Scenes.length - 1)));
    el('btn-replay').addEventListener('click', () => startScene(run.sceneIndex));
    el('btn-menu-complete').addEventListener('click', showTitle);
    el('btn-retry').addEventListener('click', () => startScene(run.sceneIndex));
    el('btn-menu-fail').addEventListener('click', showTitle);

    document.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      if (key >= '1' && key <= '6') {
        const index = Number(key) - 1;
        if (index <= progress.unlocked) {
          Audio.unlock(PAD_ROOTS[index]);
          startScene(index);
        }
        return;
      }
      if (key === 'm') { toggleMute(); return; }
      if (screen !== 'play' || !run) return;
      if (key === 'p' || key === 'escape') {
        if (!run.over) setPaused(!run.paused);
        return;
      }
      if (run.paused || run.over) return;
      const step = event.shiftKey ? 0.012 : 0.045;
      const aim = run.crosshair;
      if (key === 'arrowleft' || key === 'a') { aim.x = Math.max(0, aim.x - step); aim.visible = true; }
      else if (key === 'arrowright' || key === 'd') { aim.x = Math.min(1, aim.x + step); aim.visible = true; }
      else if (key === 'arrowup' || key === 'w') { aim.y = Math.max(0, aim.y - step); aim.visible = true; }
      else if (key === 'arrowdown' || key === 's') { aim.y = Math.min(1, aim.y + step); aim.visible = true; }
      else if (key === 'tab') {
        aim.panel = aim.panel === 0 ? 1 : 0;
        aim.visible = true;
        event.preventDefault();
      } else if (key === 'enter' || key === ' ') {
        aim.visible = true;
        markAt(aim.panel, aim.x, aim.y);
        event.preventDefault();
      } else if (key === 'h') useHint();
      else if (key === 'r') startScene(run.sceneIndex);
      else if (key === 'z') {
        run.magnifierHeld = true;
        run.pointer = { panel: aim.panel, x: aim.x, y: aim.y, inside: true };
        refreshHud();
      } else return;
      if (key.startsWith('arrow')) event.preventDefault();
    });

    document.addEventListener('keyup', (event) => {
      if (event.key.toLowerCase() === 'z' && run) {
        run.magnifierHeld = false;
        refreshHud();
      }
    });

    document.addEventListener('pointerdown', () => {
      Audio.unlock(run ? PAD_ROOTS[run.sceneIndex] : 196);
    }, { once: true });
  }

  /* --- Deep-link staging (also used for the entry screenshots) -------- */

  function applyStaging() {
    const params = new URLSearchParams(window.location.search);
    if (![...params.keys()].length) return false;
    const sceneIndex = Math.min(
      Scenes.length - 1,
      Math.max(0, Number(params.get('scene') || 0) || 0));
    if (params.get('screen') === 'title') {
      showTitle();
      return true;
    }
    startScene(sceneIndex);
    const foundParam = params.get('found');
    if (foundParam) {
      for (const part of foundParam.split(',')) {
        const diff = run.scene.diffs[Number(part)];
        if (diff) run.found.add(diff.id);
      }
    }
    if (params.get('score')) run.score = Number(params.get('score')) || 0;
    if (params.get('time')) run.timeLeft = Number(params.get('time')) || run.timeLeft;
    if (params.get('mistakes')) run.mistakes = Number(params.get('mistakes')) || 0;
    if (params.get('hints')) run.hintsLeft = Number(params.get('hints'));
    if (params.get('combo')) {
      run.combo = Number(params.get('combo')) || 0;
      run.lastFindAt = performance.now();
    }
    if (params.get('screen') === 'complete') {
      for (const diff of run.scene.diffs) run.found.add(diff.id);
      run.over = true;
      const stars = Math.min(3, Math.max(1, Number(params.get('stars') || 3)));
      el('complete-title').textContent = `${run.scene.name} — complete`;
      el('complete-stars').innerHTML = [1, 2, 3]
        .map((n) => `<span class="${n <= stars ? 'lit' : ''}">★</span>`)
        .join('');
      el('complete-score').textContent = run.score.toLocaleString('en-US');
      el('complete-time').textContent = formatTime(run.timeLeft);
      el('complete-mistakes').textContent = String(run.mistakes);
      el('complete-best').textContent = run.score.toLocaleString('en-US');
      el('complete-note').textContent = 'The next place is unlocked.';
      dom.overlayComplete.hidden = false;
    }
    if (params.get('paused') === '1') setPaused(true);
    refreshHud();
    return true;
  }

  /* --- Boot ----------------------------------------------------------- */

  function debugState() {
    return {
      screen,
      scene: run ? run.scene.id : null,
      sceneIndex: run ? run.sceneIndex : -1,
      found: run ? [...run.found] : [],
      remaining: run ? run.scene.diffs.length - run.found.size : null,
      score: run ? run.score : 0,
      mistakes: run ? run.mistakes : 0,
      hintsLeft: run ? run.hintsLeft : null,
      timeLeft: run ? Math.round(run.timeLeft * 10) / 10 : null,
      paused: run ? run.paused : false,
      over: run ? run.over : false,
      unlocked: progress.unlocked,
      diffs: run
        ? run.scene.diffs.map((d) => ({ id: d.id, x: d.x, y: d.y, r: d.r, found: run.found.has(d.id) }))
        : [],
    };
  }

  bindControls();
  if (!applyStaging()) showTitle();
  refreshHud();
  requestAnimationFrame(frame);

  return { debugState, startScene, showTitle };
})();

window.LanternAtlas.Engine = Engine;
window.LanternAtlas.debug = Engine.debugState;
