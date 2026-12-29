// Alle Geräusche entstehen im Browser. Die Musik ist ein Stück aus musik/, auf Wunsch oder ohne Datei wird auch sie erzeugt.
import { clamp } from './util.js';

let ac = null, out, fxBus, musBus, noiseBuf, eng = null, wind = null, vol = { ton: 0.7, musik: 0.5, stueck: true }, mood = 'zentrum', nextNote = 0, chord = 0, step = 0;

/** Darf erst nach einer Berührung oder einem Tastendruck laufen. */
export function wake() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); cue(); return; }
  const C = window.AudioContext ?? window.webkitAudioContext; if (!C) return;
  try { ac = new C(); } catch { return; }
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(ac.destination);
  out = gain(1, comp); fxBus = gain(vol.ton, out); musBus = gain(vol.musik * 0.5, out);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = b * 0.94 + w * 0.06; d[i] = w * 0.45 + b * 2.6; }
  nextNote = ac.currentTime + 0.4; cue();
}
const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
export function setVolume(v) { vol = { ...vol, ...v }; if (!ac) return; fxBus.gain.setTargetAtTime(vol.ton, ac.currentTime, 0.05); musBus.gain.setTargetAtTime(vol.musik * 0.5, ac.currentTime, 0.1); cue(); }
export const setMood = (m) => { mood = m; };

function tone(f, t, len, { type = 'sine', v = 0.2, a = 0.005, to, bus = fxBus, q } = {}) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g);
  if (q) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = q; g.connect(l); l.connect(bus); } else g.connect(bus); o.start(t); o.stop(t + len + 0.05);
}
function hiss(t, len, { v = 0.3, f = 800, to, q = 0.8, type = 'lowpass', a = 0.004, bus = fxBus } = {}) {
  const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; l.type = type; l.frequency.setValueAtTime(f, t); if (to) l.frequency.exponentialRampToValueAtTime(to, t + len); l.Q.value = q;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(l); l.connect(g); g.connect(bus); s.start(t, Math.random()); s.stop(t + len + 0.05);
}

const S = {
  klick: (t) => { tone(1500, t, 0.03, { type: 'square', v: 0.035, q: 3200 }); hiss(t, 0.02, { v: 0.1, f: 3000, type: 'highpass' }); },
  tipp: (t) => tone(1050, t, 0.035, { type: 'triangle', v: 0.09 }),
  nein: (t) => { tone(190, t, 0.12, { type: 'square', v: 0.07, q: 900 }); tone(150, t + 0.09, 0.16, { type: 'square', v: 0.07, q: 800 }); },
  auf: (t) => hiss(t, 0.09, { v: 0.05, f: 700, to: 2400, type: 'bandpass' }),
  greifen: (t) => tone(420, t, 0.05, { type: 'triangle', v: 0.14, to: 560 }),
  rasten: (t) => { hiss(t, 0.05, { v: 0.35, f: 1800 }); tone(170, t, 0.09, { type: 'triangle', v: 0.3, to: 90 }); tone(2100, t, 0.03, { type: 'square', v: 0.03 }); },
  weg: (t) => { hiss(t, 0.16, { v: 0.16, f: 1600, to: 300 }); },
  quindar: (t) => tone(2525, t, 0.22, { v: 0.05 }), quindar2: (t) => tone(2475, t, 0.22, { v: 0.05 }),
  piep: (t) => tone(880, t, 0.12, { v: 0.1 }), start: (t) => tone(1320, t, 0.45, { v: 0.12 }),
  konrad: (t) => { const n = 3 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) tone(300 + Math.random() * 260, t + i * 0.075, 0.06, { type: 'square', v: 0.028, q: 1500 }); },
  stufe: (t) => { hiss(t, 0.35, { v: 0.6, f: 900, to: 120 }); tone(90, t, 0.4, { type: 'sine', v: 0.5, to: 38 }); hiss(t + 0.02, 0.08, { v: 0.35, f: 3500, type: 'highpass' }); },
  zuendung: (t) => { hiss(t, 0.9, { v: 0.5, f: 300, to: 1400, a: 0.12 }); tone(60, t, 0.8, { v: 0.4, to: 42 }); },
  knall: (t) => { hiss(t, 1.8, { v: 1, f: 2600, to: 60 }); tone(75, t, 1.2, { v: 0.8, to: 24 }); hiss(t + 0.12, 1.1, { v: 0.4, f: 900, to: 90 }); },
  stoss: (t) => { tone(80, t, 0.2, { v: 0.45, to: 38 }); hiss(t, 0.14, { v: 0.3, f: 500, to: 120 }); },
  schirm: (t) => { hiss(t, 0.7, { v: 0.45, f: 500, to: 1900, a: 0.05 }); tone(70, t + 0.12, 0.3, { v: 0.35, to: 45 }); },
  bein: (t) => { for (let i = 0; i < 6; i++) hiss(t + i * 0.09, 0.05, { v: 0.12, f: 1500, type: 'bandpass', q: 4 }); tone(130, t + 0.6, 0.1, { type: 'triangle', v: 0.25, to: 80 }); },
  messen: (t) => { for (let i = 0; i < 7; i++) tone(900 + (i * 397) % 900, t + i * 0.06, 0.05, { type: 'square', v: 0.035, q: 2600 }); },
  probe: (t) => { tone(523, t, 0.16, { type: 'triangle', v: 0.2 }); tone(784, t + 0.09, 0.22, { type: 'triangle', v: 0.2 }); hiss(t, 0.05, { v: 0.12, f: 1200 }); },
  selten: (t) => [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.08, 0.35, { type: 'triangle', v: 0.17 })),
  geld: (t) => { tone(1175, t, 0.09, { type: 'triangle', v: 0.13 }); tone(1568, t + 0.07, 0.22, { type: 'triangle', v: 0.13 }); },
  erfolg: (t) => { [392, 523, 659, 784].forEach((f, i) => { tone(f, t + i * 0.12, 0.5, { type: 'sawtooth', v: 0.09, q: 1700 }); tone(f / 2, t + i * 0.12, 0.5, { type: 'triangle', v: 0.12 }); }); [523, 659, 784, 1047].forEach((f) => tone(f, t + 0.5, 1.3, { type: 'sawtooth', v: 0.06, q: 2000, a: 0.03 })); },
  orden: (t) => { [784, 988, 1175].forEach((f, i) => tone(f, t + i * 0.09, 0.6, { type: 'triangle', v: 0.13 })); },
  fehl: (t) => { [294, 277, 262, 196].forEach((f, i) => tone(f, t + i * 0.26, i === 3 ? 0.9 : 0.3, { type: 'sawtooth', v: 0.08, q: 900 })); },
  alarm: (t) => { tone(740, t, 0.14, { type: 'square', v: 0.06, q: 1900 }); tone(740, t + 0.2, 0.14, { type: 'square', v: 0.06, q: 1900 }); },
  schritt: (t) => { hiss(t, 0.07, { v: 0.13, f: 420, to: 160 }); }, sprung: (t) => { hiss(t, 0.1, { v: 0.13, f: 600, to: 250 }); }, bauen: (t) => { for (let i = 0; i < 3; i++) { hiss(t + i * 0.13, 0.04, { v: 0.3, f: 2500 }); tone(340, t + i * 0.13, 0.06, { type: 'triangle', v: 0.2, to: 200 }); } },
  forschung: (t) => { [330, 440, 554, 659, 880].forEach((f, i) => tone(f, t + i * 0.07, 0.4, { type: 'triangle', v: 0.13 })); }, stempel: (t) => { tone(120, t, 0.12, { v: 0.5, to: 60 }); hiss(t, 0.06, { v: 0.35, f: 900 }); }, papier: (t) => hiss(t, 0.18, { v: 0.12, f: 2600, to: 4200, type: 'bandpass' }),
};
export function sfx(name, delay = 0) { if (!ac || ac.state !== 'running' || !vol.ton) return; try { S[name]?.(ac.currentTime + delay); } catch { /* Ton ist nie wichtig genug für einen Absturz */ } }

// ---------- Dauergeräusche ----------
function loop(f, q) { const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = gain(0, fxBus); s.buffer = noiseBuf; s.loop = true; l.type = 'lowpass'; l.frequency.value = f; l.Q.value = q; s.connect(l); l.connect(g); s.start(); return { s, l, g }; }
/** thrust 0..1 Triebwerkslautstärke, air 0..1 Luftschall, rush 0..1 Fahrtwind, jet 0..1 Düsenrucksack */
export function ambience({ thrust = 0, air = 1, rush = 0, jet = 0 } = {}) {
  if (!ac || ac.state !== 'running') return; const t = ac.currentTime;
  if (!eng) { if (thrust + rush + jet <= 0) return; eng = loop(200, 0.6); wind = loop(500, 0.9); }
  // Ohne Luft hört man nur noch das Brummen der eigenen Struktur
  const v = thrust * (0.2 + 0.8 * air); eng.g.gain.setTargetAtTime(v * 0.75 + jet * 0.08, t, 0.08); eng.l.frequency.setTargetAtTime(90 + 620 * thrust * air + 60 * thrust + jet * 700, t, 0.1);
  wind.g.gain.setTargetAtTime(clamp(rush, 0, 1) * 0.42, t, 0.15); wind.l.frequency.setTargetAtTime(260 + rush * 1500, t, 0.2);
}

// ---------- Musik: das Stück aus der Datei ----------
const LEVEL = 0.8; let piece = null, broken = false;
const wanted = () => vol.stueck && !broken && vol.musik >= 0.01;
/** Stück starten oder anhalten, je nach Einstellung. Geladen wird erst, wenn es gebraucht wird, und zwar fortlaufend beim Abspielen. */
function cue() {
  if (!ac) return; if (!wanted() || document.hidden) { piece?.pause(); return; }
  if (!piece) {
    piece = new Audio(new URL('../../musik/interstellar.mp3', import.meta.url).href); piece.loop = true; piece.addEventListener('error', () => { broken = true; }); // dann übernehmen die erzeugten Akkorde
    ac.createMediaElementSource(piece).connect(gain(LEVEL, musBus)); document.addEventListener('visibilitychange', cue);
  }
  if (piece.paused) piece.play().catch(() => {}); // Verweigert der Browser den Start, versucht es die nächste Berührung erneut
}

// ---------- Musik: ruhige Akkorde, zufällig umspielt ----------
const SETS = { zentrum: { ch: [[0, 4, 7, 11], [-3, 0, 4, 7], [5, 9, 12, 16], [-5, -1, 2, 5]], root: 196, bpm: 72, soft: 1500 }, weltall: { ch: [[0, 7, 14, 16], [-4, 3, 10, 12], [-7, 0, 7, 9], [-2, 5, 12, 14]], root: 146.8, bpm: 42, soft: 900 }, halle: { ch: [[0, 3, 7, 10], [5, 8, 12, 15], [-2, 2, 5, 9], [-4, 0, 3, 7]], root: 174.6, bpm: 84, soft: 1300 } };
export function tickMusic() {
  if (!ac || ac.state !== 'running' || vol.musik < 0.01 || wanted()) return; if (nextNote < ac.currentTime - 1) nextNote = ac.currentTime + 0.1;
  while (nextNote < ac.currentTime + 0.3) {
    const m = SETS[mood] ?? SETS.zentrum, beat = 60 / m.bpm, c = m.ch[chord % m.ch.length], hz = (n) => m.root * 2 ** (n / 12);
    if (step % 8 === 0) { chord++; const c2 = m.ch[chord % m.ch.length]; for (const n of c2) tone(hz(n), nextNote, beat * 8.5, { type: 'triangle', v: 0.05, a: beat * 1.6, bus: musBus, q: m.soft }); tone(hz(c2[0]) / 2, nextNote, beat * 7, { type: 'sine', v: 0.16, a: 0.08, bus: musBus }); }
    if (mood !== 'weltall' ? Math.random() < (step % 2 ? 0.34 : 0.55) : Math.random() < 0.3) { const n = c[Math.floor(Math.random() * c.length)] + (Math.random() < 0.6 ? 12 : 24); tone(hz(n), nextNote, 1.4, { type: 'sine', v: 0.085, a: 0.006, bus: musBus }); tone(hz(n) * 2.01, nextNote, 0.5, { type: 'sine', v: 0.02, bus: musBus }); if (mood === 'weltall') tone(hz(n), nextNote + beat * 0.75, 1.6, { type: 'sine', v: 0.03, a: 0.02, bus: musBus }); }
    if (mood === 'halle' && step % 4 === 2) hiss(nextNote, 0.05, { v: 0.05, f: 5000, type: 'highpass', bus: musBus });
    step++; nextNote += beat / 2;
  }
}
