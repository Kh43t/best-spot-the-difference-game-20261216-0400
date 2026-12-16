'use strict';
/* Lantern Atlas — audio.js
 * All sound is synthesised with WebAudio: no audio files, no network.
 * A soft two-oscillator pad breathes under the game; finds chime up a
 * pentatonic ladder as the combo grows; mistakes buzz low; finishing a
 * scene plays a short fanfare. The context is created lazily on the
 * first user gesture, as browsers require. */

window.LanternAtlas = window.LanternAtlas || {};

const GameAudio = (() => {
  let ctx = null;
  let master = null;
  let padNodes = null;
  let muted = false;
  try {
    muted = window.localStorage.getItem('lantern-atlas-muted') === '1';
  } catch (err) {
    muted = false;
  }

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    ctx = new AudioCtor();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    const compressor = ctx.createDynamicsCompressor();
    master.connect(compressor);
    compressor.connect(ctx.destination);
    return true;
  }

  function tone(freq, startIn, duration, type, volume, glideTo) {
    if (!ensureContext()) return;
    const t0 = ctx.currentTime + startIn;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + duration);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  function noiseBurst(startIn, duration, volume, filterFreq) {
    if (!ensureContext()) return;
    const t0 = ctx.currentTime + startIn;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.9;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(t0);
  }

  /* --- Game events --------------------------------------------------- */

  function playClick() {
    tone(740, 0, 0.09, 'triangle', 0.12);
  }

  function playFind(combo) {
    const step = Math.min(combo, PENTATONIC.length - 1);
    const base = PENTATONIC[step];
    tone(base, 0, 0.55, 'sine', 0.26);
    tone(base * 2, 0.02, 0.4, 'sine', 0.1);
    tone(base * 1.5, 0.09, 0.5, 'triangle', 0.14);
    noiseBurst(0, 0.18, 0.05, 5200);
  }

  function playWrong() {
    tone(196, 0, 0.28, 'sawtooth', 0.1, 147);
    tone(185, 0.02, 0.28, 'square', 0.045, 139);
  }

  function playHint() {
    tone(1318.51, 0, 0.7, 'sine', 0.14, 1760);
    tone(1975.53, 0.12, 0.6, 'sine', 0.07, 2349.32);
  }

  function playTick() {
    tone(1180, 0, 0.06, 'square', 0.05);
  }

  function playFanfare(stars) {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      tone(freq, i * 0.13, 0.7, 'triangle', 0.22);
      tone(freq * 2, i * 0.13, 0.45, 'sine', 0.07);
    });
    if (stars >= 3) {
      tone(1318.51, 0.56, 0.9, 'triangle', 0.2);
      tone(1567.98, 0.7, 1.0, 'sine', 0.14);
    }
    noiseBurst(0.1, 0.5, 0.035, 6800);
  }

  function playFail() {
    tone(392, 0, 0.5, 'triangle', 0.16, 330);
    tone(330, 0.22, 0.7, 'triangle', 0.16, 262);
  }

  /* --- Ambient pad ---------------------------------------------------- */

  function startPad(rootFreq) {
    if (!ensureContext() || padNodes) return;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(0.045, ctx.currentTime + 2.4);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 720;
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    oscA.type = 'sine';
    oscB.type = 'triangle';
    oscA.frequency.value = rootFreq;
    oscB.frequency.value = rootFreq * 1.5;
    oscB.detune.value = 6;
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.07;
    lfoGain.gain.value = 240;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    oscA.start();
    oscB.start();
    lfo.start();
    padNodes = { gain, oscA, oscB, lfo };
  }

  function retunePad(rootFreq) {
    if (!padNodes || !ctx) return;
    const t = ctx.currentTime;
    padNodes.oscA.frequency.linearRampToValueAtTime(rootFreq, t + 1.6);
    padNodes.oscB.frequency.linearRampToValueAtTime(rootFreq * 1.5, t + 1.6);
  }

  function setMuted(next) {
    muted = next;
    try {
      window.localStorage.setItem('lantern-atlas-muted', muted ? '1' : '0');
    } catch (err) { /* private mode: mute just will not persist */ }
    if (master && ctx) {
      master.gain.linearRampToValueAtTime(muted ? 0 : 0.9, ctx.currentTime + 0.12);
    }
    return muted;
  }

  function isMuted() {
    return muted;
  }

  /* Called on the first pointer/key gesture so the pad can start. */
  function unlock(rootFreq) {
    if (ensureContext()) startPad(rootFreq || 196);
  }

  return {
    unlock, playClick, playFind, playWrong, playHint, playTick,
    playFanfare, playFail, retunePad, setMuted, isMuted,
  };
})();

window.LanternAtlas.Audio = GameAudio;
