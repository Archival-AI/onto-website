// UI sounds for the menu, synthesised with the Web Audio API (no audio files).
// The AudioContext is only created/resumed inside a user gesture, so browsers that
// block autoplay never see a blocked start; every call fails silently.

const STORAGE_KEY = 'onto-sound';      // 'on' | 'off' — only set when the user picks one
const TICK_GAP_MS = 70;                // hover ticks never fire faster than this
const WHOOSH_GAP_MS = 220;

let ctx = null;
let noise = null;                      // shared 1s white-noise buffer for whooshes
let lastTick = 0, lastWhoosh = 0;
const listeners = new Set();

const mq = (q) => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(q).matches : false);

function readStored() {
  try { return window.localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
}

// Default: on — but off under prefers-reduced-motion unless the user explicitly turned it on
export function soundEnabled() {
  const stored = readStored();
  if (stored === 'on') return true;
  if (stored === 'off') return false;
  return !mq('(prefers-reduced-motion: reduce)');
}

export function setSoundEnabled(on) {
  try { window.localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off'); } catch (e) { /* storage blocked */ }
  listeners.forEach((fn) => fn(on));
  if (on) unlock();
}

export function onSoundChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Must run inside a user gesture (pointerdown / keydown / touchend)
function unlock() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  } catch (e) { ctx = null; }
}

export function installSoundUnlock() {
  const events = ['pointerdown', 'keydown', 'touchend'];
  const handler = () => { if (soundEnabled()) unlock(); };
  events.forEach((ev) => window.addEventListener(ev, handler, { capture: true, passive: true }));
  return () => events.forEach((ev) => window.removeEventListener(ev, handler, { capture: true }));
}

function ready() {
  return soundEnabled() && ctx && ctx.state === 'running';
}

function noiseBuffer() {
  if (!noise) {
    const len = ctx.sampleRate;
    noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  return noise;
}

// Soft airy whoosh: band-passed noise whose centre sweeps up (open) or down (close)
export function playWhoosh(opening) {
  const now = performance.now();
  if (now - lastWhoosh < WHOOSH_GAP_MS) return;
  lastWhoosh = now;
  try {
    if (!ready()) return;
    const t = ctx.currentTime, dur = 0.26;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer();
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 0.9;
    bp.frequency.setValueAtTime(opening ? 380 : 1500, t);
    bp.frequency.exponentialRampToValueAtTime(opening ? 1500 : 380, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp).connect(g).connect(ctx.destination);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  } catch (e) { /* never let audio break the UI */ }
}

// Quiet, short tick for hovering menu items — fine pointers only
export function playTick() {
  if (!mq('(hover: hover) and (pointer: fine)')) return;
  const now = performance.now();
  if (now - lastTick < TICK_GAP_MS) return;
  lastTick = now;
  try {
    if (!ready()) return;
    const t = ctx.currentTime, dur = 0.045;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(2300, t);
    osc.frequency.exponentialRampToValueAtTime(1500, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.025, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.01);
  } catch (e) { /* ignore */ }
}
