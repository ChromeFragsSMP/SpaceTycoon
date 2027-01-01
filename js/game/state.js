// Spielstand: anlegen, laden, sichern, als Text weitergeben. Alles hier ist reines JSON.
import { ANSEHEN } from '../data/anreize.js';
import { GRADE } from '../data/wirtschaft.js';
import { TECHS } from '../data/techs.js';
import { rng } from '../core/util.js';
import { zufall } from '../core/takt.js';
import { Craft } from '../sim/craft.js';
import { coast } from '../sim/orbit.js';
import { BODIES } from '../data/bodies.js';
import { PARTS } from '../data/parts.js';
import { makePerson } from '../data/people.js';

export const KEY = 'space-tycoon.stand', VERSION = 1;

export function newState(seed = (zufall() * 1e9) | 0, grad = 'leicht') {
  const r = rng(seed), crew = [], names = new Set();
  for (let i = 0; i < 3; i++) { const p = makePerson(r, i + 1, names, crew.map((x) => x.bio)); names.add(p.name); crew.push(p); }
  // Damit jede Fachrichtung einmal vertreten ist
  ['flug', 'forschung', 'technik'].forEach((k, i) => { crew[i].skill = { flug: 1, forschung: 1, technik: 1, [k]: 2 }; });
  return {
    v: VERSION, seed, seq: 10, ut: 0, tick: 0, grad, money: GRADE[grad].start, fp: 0,
    tech: [], designs: [], recent: [], draft: null, crew,
    flight: null, ships: [], bases: [], stations: [], sats: [], flags: [], rovers: [],
    coll: {}, finds: {}, sci: {}, scan: {}, visited: {},
    done: {}, awards: {}, contracts: [], offers: [], offerUt: 0, spende: null, zuletzt: null, ausbau: {}, neu: { punkte: 0, mal: 0, erstattet: 0 },
    news: [], hints: {}, dead: [],
    stats: { starts: 0, landungen: 0, verloren: 0, verdient: 0, ausgegeben: 0, fp: 0, proben: 0, hoch: 0, schnell: 0, fern: 0 },
    set: { ton: 0.7, musik: 0.5, stueck: true, hilfe: true, grafik: 'hoch' },
  };
}

// ---------- Fahrzeuge ----------
const r2 = (x) => Math.round(x * 100) / 100;

export function packCraft(c, ut, extra = {}) {
  return {
    ...extra, name: c.name, body: c.body.id, ut,
    s: [c.x, c.y, c.vx, c.vy, c.dir], landed: c.landed ? { th: c.landed.th, r: c.landed.r, tilt: c.landed.tilt } : null, legs: !!c.legsOut,
    crew: [...c.crew], samples: [...c.samples], data: [...c.data],
    parts: c.live.map((p) => [p.d.id, p.x, p.y, p.flip ? 1 : 0, r2(p.fuel), p.on ? 1 : 0, p.chute, p.load ? 1 : 0, r2(p.dep)]),
  };
}

export function unpackCraft(o, ut) {
  const c = new Craft(o.parts.map((q) => [q[0], q[1], q[2], !!q[3]]), o.name);
  let k = 0;
  for (const q of o.parts) { if (!PARTS[q[0]]) continue; const p = c.parts[k++]; p.fuel = q[4]; p.on = !!q[5]; p.chute = q[6]; if (!q[7]) p.load = null; p.dep = q[8] ?? 0; }
  c.rebuild();
  c.ucx = c.cx; c.ucy = c.cy;
  c.body = BODIES[o.body]; [c.x, c.y, c.vx, c.vy, c.dir] = o.s; c.legsOut = o.legs;
  c.crew = [...o.crew]; c.samples = [...o.samples]; c.data = [...o.data];
  if (o.landed) c.landed = { ...o.landed };
  else if (ut > o.ut) {
    const s = coast(c.body, { x: c.x, y: c.y, vx: c.vx, vy: c.vy }, o.ut, ut);
    Object.assign(c, { body: s.body, x: s.x, y: s.y, vx: s.vx, vy: s.vy });
    if (s.end === 'boden') c.fell = true;
  }
  return c;
}

/** Wo befindet sich ein gespeichertes Schiff jetzt? Für Listen und Karte. */
export function shipNow(o, ut) {
  if (o.landed) return { body: BODIES[o.body], landed: true, th: o.landed.th, x: o.s[0], y: o.s[1], vx: 0, vy: 0 };
  return coast(BODIES[o.body], { x: o.s[0], y: o.s[1], vx: o.s[2], vy: o.s[3] }, o.ut, ut);
}

// ---------- Sichern ----------
// Sandbox und normales Spiel haben getrennte Plätze und kommen sich nicht in die Quere.
const slot = (sandbox) => (sandbox ? KEY + '.sandbox' : KEY);
/** Wer wissen will, dass gespeichert wurde, trägt sich hier ein. Aufruf mit 'normal' oder 'sandbox'. */
export const watch = { saved: null };
const memory = {}; // Ersatz, falls der Browser keinen Speicher hergibt
export function save(S) {
  const ok = write(!!S.sandbox, JSON.stringify(S)); watch.saved?.(S.sandbox ? 'sandbox' : 'normal'); return ok;
}
/** Derselbe Stand als Text, für den Abgleich mit einem Konto. spare: Sicherungsplatz daneben */
export function read(sandbox = false, spare = false) { const k = slot(sandbox) + (spare ? '.sicherung' : ''); try { return localStorage.getItem(k) ?? memory[k] ?? null; } catch { return memory[k] ?? null; } }
export function write(sandbox, t, spare = false) { const k = slot(sandbox) + (spare ? '.sicherung' : ''); memory[k] = t; try { localStorage.setItem(k, t); return true; } catch { return false; } }
export function load(sandbox = false) {
  return parse(read(sandbox));
}
export function parse(t) { if (!t) return null; try { return migrate(JSON.parse(t)); } catch { return null; } }
/** Merkt sich der Browser überhaupt etwas? In privaten Fenstern mitunter nicht. */
export function storable() { try { localStorage.setItem(KEY + '.probe', '1'); localStorage.removeItem(KEY + '.probe'); return true; } catch { return false; } }
export function wipe(sandbox = false) { const k = slot(sandbox); delete memory[k]; try { localStorage.removeItem(k); } catch { /* egal */ } }

/** Sandbox: alles erforscht, Geld ohne Ende. Zu tun bleiben die Erfolge. */
export const ENDLESS = 1e9;
export function newSandbox(seed) { const S = newState(seed); S.sandbox = true; S.tech = TECHS.map((t) => t.id); S.money = ENDLESS; return S; }

/** Ansehen: was der Lebensertrag insgesamt wert ist, was davon neu dazukäme und ob sich die Neugründung schon anbietet */
export function ansehen(S) {
  const wert = (x) => Math.floor(ANSEHEN.k * Math.sqrt(x / ANSEHEN.mass) + 1e-9), ertrag = Math.max(0, S.stats.verdient - S.neu.erstattet), gesamt = wert(ertrag), gewinn = Math.max(0, gesamt - S.neu.punkte), fuer = Math.max(ANSEHEN.ab, S.neu.punkte + 1);
  return { ertrag, gesamt, gewinn, offen: !S.sandbox && gewinn > 0 && gesamt >= ANSEHEN.ab, ziel: ANSEHEN.mass * (Math.max(fuer, gesamt + 1) / ANSEHEN.k) ** 2, start: ANSEHEN.mass * (fuer / ANSEHEN.k) ** 2 };
}
/** Neugründung: eine neue Agentur mit dem Ansehen der alten. Orden, Entwürfe, Gedenken, Lebenslauf und Einstellungen bleiben, alles Übrige beginnt von vorn. */
export function neugruendung(S) {
  const a = ansehen(S); if (!a.offen) return null; const N = newState(undefined, S.grad);
  for (const k of ['stats', 'awards', 'designs', 'dead', 'hints', 'set', 'zuletzt']) N[k] = structuredClone(S[k]);
  N.neu = { ...S.neu, punkte: a.gesamt, mal: S.neu.mal + 1 }; return N;
}

/** Hat das Feld die Art, die das Spiel erwartet? Aus einer kaputten Zahl macht JSON null. Wo null erlaubt ist, darf alles stehen. */
const passt = (x, soll) => (soll === null ? x !== undefined : typeof soll === 'object' ? !!x && typeof x === 'object' && Array.isArray(x) === Array.isArray(soll) : typeof soll === 'number' ? Number.isFinite(x) : typeof x === typeof soll);
/** Ergänzt fehlende Felder älterer Spielstände und ersetzt unbrauchbare. */
export function migrate(S) {
  if (!S || typeof S !== 'object' || !Array.isArray(S.crew)) return null;
  const n = newState(1);
  for (const k of Object.keys(n)) if (!passt(S[k], n[k])) S[k] = n[k];
  for (const k of ['stats', 'set', 'neu']) for (const j of Object.keys(n[k])) if (!passt(S[k][j], n[k][j])) S[k][j] = n[k][j];
  // Wer unterwegs sein soll, aber in keinem Flug, Schiff, Haus und keiner Lieferung sitzt, wäre für immer verschollen. Er steht wieder auf der Erde.
  const orte = [S.flight, ...S.ships, ...S.bases, ...S.bases.flatMap((b) => b?.orders ?? []), ...S.stations], da = new Set(orte.flatMap((o) => o?.crew ?? []));
  for (const p of S.crew) if (p && p.at !== 'erde' && p.at !== 'erholung' && !da.has(p.id)) p.at = 'erde';
  if (!Object.hasOwn(GRADE, S.grad) || S.sandbox) S.grad = 'leicht'; // Stände von früher liefen mit diesen Zahlen
  if (S.sandbox) { S.money = ENDLESS; S.tech = TECHS.map((t) => t.id); }
  for (const c of [...S.contracts, ...S.offers]) if (typeof c?.text === 'string') c.text = c.text.replace('im niedrigen Orbit', 'im nahen Weltraum'); // alte Fassung klang nach Umlaufbahn
  S.v = VERSION;
  return S;
}

export function exportText(S) {
  const b = new TextEncoder().encode(JSON.stringify(S)); let s = '';
  for (const x of b) s += String.fromCharCode(x);
  return 'ST1:' + btoa(s);
}
export function importText(t) {
  t = t.trim();
  if (!t.startsWith('ST1:')) return null;
  try { const s = atob(t.slice(4)), b = Uint8Array.from(s, (c) => c.charCodeAt(0)); return migrate(JSON.parse(new TextDecoder().decode(b))); } catch { return null; }
}
