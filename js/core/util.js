// Kleine Helfer, die überall gebraucht werden: Mathematik, Zufall, Zahlenformat.
import { zufall, jetzt } from './takt.js';
export const TAU = Math.PI * 2;
export const G0 = 9.80665;
export const DAY = 86400;

export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const wrapPi = (a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
export const wrapTau = (a) => { a %= TAU; return a < 0 ? a + TAU : a; };
export const mod = (a, n) => ((a % n) + n) % n;

/** Reproduzierbarer Zufall (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Streuwert 0..1 aus zwei ganzen Zahlen. */
export function hash2(a, b) {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Periodisches 1D-Rauschen, -1..1. x läuft in Gitterschritten, period ist ganzzahlig. */
export function noise1(seed, x, period) {
  const i = Math.floor(x), f = x - i;
  const a = hash2(seed, mod(i, period)), b = hash2(seed, mod(i + 1, period));
  const t = f * f * f * (f * (f * 6 - 15) + 10);
  return (a + (b - a) * t) * 2 - 1;
}

export const pick = (arr, r = zufall) => arr[Math.floor(r() * arr.length) % arr.length];

// ---------- Zahlen für Menschen ----------
// \u00a0 ist ein geschütztes Leerzeichen: Zahl und Einheit bleiben in einer Zeile
const nf0 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// „+ 0“ macht aus einer gerundeten negativen Null eine schlichte Null
export const fmt0 = (x) => nf0.format(Math.round(x) + 0);
export const fmt1 = (x) => nf1.format(Math.round(x * 10) / 10 + 0);
export const fmt2 = (x) => nf2.format(Math.round(x * 100) / 100 + 0);

/** „1 Probe“, „3 Proben“ */
/** Zuschlag in Prozent: 0.5 wird zu „+50 %“ */
export const prozent = (x) => `+${fmt0(x * 100)} %`;
export const menge = (n, eins, viele) => `${fmt0(n)} ${n === 1 ? eins : viele}`;

export function fmtMoney(m) {
  const a = Math.abs(m);
  if (a >= 1000) return nf2.format(m / 1000) + '\u00a0Mrd.\u00a0€';
  return nf1.format(m) + '\u00a0Mio.\u00a0€';
}

export function fmtDist(m) {
  const a = Math.abs(m);
  if (a < 1000) return nf0.format(m) + '\u00a0m';
  if (a < 1e5) return nf1.format(m / 1e3) + '\u00a0km';
  if (a < 1e9) return nf0.format(m / 1e3) + '\u00a0km';
  return (a < 1e10 ? nf2 : nf1).format(m / 1e9) + '\u00a0Mio.\u00a0km';
}

export function fmtSpeed(v) {
  const a = Math.abs(v);
  if (a < 20) return nf1.format(v) + '\u00a0m/s';
  return nf0.format(v) + '\u00a0m/s';
}

export function fmtMass(kg) {
  return kg < 1000 ? nf0.format(kg) + '\u00a0kg' : nf1.format(kg / 1000) + '\u00a0t';
}

/** Dauer: 3 T 4 Std, 12:05 min … */
export function fmtDur(s) {
  if (!Number.isFinite(s)) return '–';
  s = Math.max(0, Math.round(s));
  const d = Math.floor(s / DAY), h = Math.floor((s % DAY) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  if (d >= 100) return nf0.format(d) + '\u00a0Tage';
  if (d > 0) return `${d}\u00a0T ${h}\u00a0Std`;
  if (h > 0) return `${h}\u00a0Std ${m}\u00a0min`;
  if (m > 0) return `${m}:${String(sec).padStart(2, '0')}\u00a0min`;
  return sec + '\u00a0s';
}

/** Missionsuhr T+ 1:02:03 */
export function fmtClock(s) {
  s = Math.max(0, Math.floor(s));
  const d = Math.floor(s / DAY), h = Math.floor((s % DAY) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const p = (x) => String(x).padStart(2, '0');
  return (d ? d + 'T ' : '') + `${p(h)}:${p(m)}:${p(sec)}`;
}

export const fmtDate = (ut) => `Tag ${nf0.format(Math.floor(ut / DAY) + 1)}`;


/** Winziger Ereignisverteiler. */
export class Emitter {
  constructor() { this.map = new Map(); }
  on(type, fn) {
    if (!this.map.has(type)) this.map.set(type, new Set());
    this.map.get(type).add(fn);
    return () => this.map.get(type)?.delete(fn);
  }
  emit(type, data) {
    for (const fn of this.map.get(type) ?? []) fn(data);
    for (const fn of this.map.get('*') ?? []) fn(type, data);
  }
}

/** Lange Rechnung als Generator in Häppchen abarbeiten, damit das Bild nicht stehen bleibt. Liefert eine Funktion zum Abbrechen. */
export function crunch(it, step, done, ms = 40) {
  let stop = false; const work = () => {
    if (stop) return; const t = jetzt(); let s; try { do s = it.next(); while (!s.done && jetzt() - t < ms); } catch (e) { console.error(e); done(null); return; }
    if (s.done) done(s.value); else { step(s.value); setTimeout(work, 0); }
  }; setTimeout(work, 60); return () => { stop = true; };
}
