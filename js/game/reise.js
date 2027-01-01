// Ganze Reisen: vom jetzigen Ort bis zur Landung am Ziel, samt Probeflug.
// Ob der Treibstoff für hin und zurück reicht, schätzt KONRAD nicht. Er fliegt die Reise mit einer Kopie des Schiffs vorab wirklich durch.
import { Flight } from '../sim/flight.js';
import { analyze } from '../sim/vessel.js';
import { Orbit } from '../sim/orbit.js';
import { BODIES } from '../data/bodies.js';
import { ascend, capture, land, goHome, transfer, rejoin, firstBurn, say } from '../sim/autopilot.js';
import { packCraft, unpackCraft } from './state.js';
import { um } from '../data/sprache.js';
import { jetzt } from '../core/takt.js';
import { wrapPi } from '../core/util.js';

/** So viele m/s müssen am Ende der Heimreise noch im Tank sein, denn kein Flug gleicht dem anderen aufs Haar: [auf der Startrampe, in der Umlaufbahn am Ziel].
 *  Dort oben ist weniger ungewiss, darum darf es knapper sein. Mit nur einer Grenze sagte KONRAD Flüge zu und kehrte dann vor der Landung grundlos um.
 *  Gemessen an je 34 bis 60 Landungen: Ohne Luft streut der Verbrauch um höchstens 45 m/s, wo Schirm und Triebwerk zugleich arbeiten (Mars), um fast 170. */
const RESERVE = [40, 12], RESERVE_LUFT = [180, 120];
export const reserve = (b, land, oben = false) => (land && b.atmo && b.atmo.rho0 <= 0.6 ? RESERVE_LUFT : RESERVE)[+oben];
const ORBITAL = ['satellit', 'station'], GOODS = ['material', 'vorrat'];
const copy = (f) => { const p = packCraft(f.craft, f.ut); return () => new Flight(unpackCraft(p, p.ut), p.ut); };
/** Kann das Schiff überhaupt heimkehren? Frachter ohne Schirm und Besatzung bleiben am Ziel. */
export const returns = (c) => c.crew.length > 0 || c.chutes.length > 0;

/** Nutzlast abladen: Das Teil bleibt, die Last ist weg. */
export function dropLoad(c, p) { p.load = null; c.massProps(); c.rail = null; if (c.landed) { c.ucx = c.cx; c.ucy = c.cy; c.placeOnKeep(); } else c.syncCom(); }

/** Bedarf für das Rendezvous mit einer Station auf Bahnradius a: { need: m/s, lost: kg, have: kg } */
export function rendezvous(c, ut, a) {
  const o = c.orbit(ut), need = Math.abs(Math.sqrt(c.body.mu / a) - Math.sqrt(c.body.mu / o.a)) + 35;
  return { need, lost: c.mass * (1 - Math.exp(-need / 2400)), have: c.live.reduce((s, p) => s + (p.d.eng?.solid ? 0 : p.fuel), 0) };
}
export const spend = (c, { lost, have }) => { for (const p of c.live) if (p.fuel && !p.d.eng?.solid) p.fuel *= 1 - lost / have; c.massProps(); c.ucx = c.cx; c.ucy = c.cy; };

/** Lange Rechnung innerhalb eines Bordprogramms, in Häppchen je Bild */
function* sliced(it) { for (;;) { const t = jetzt(); let r; do r = it.next(); while (!r.done && jetzt() - t < 9); if (r.done) return r.value; yield; } }

/** Der richtige Starttag: Der Aufstieg wird zur Probe geflogen, dann verschiebt sich der Start, bis der Weg zum Ziel
 *  gleich nach Erreichen der Umlaufbahn beginnt. So wartet niemand tagelang im All. Liefert die Startzeit. */
export function* launchTime(f, target, home = false) {
  const b = f.craft.body, now = f.ut; if (target === b) return now;
  const g = copy(f)(); if (yield* leg(g, ascend(g))) return now; const s = g.craft, o = s.orbit(g.ut), T = o.T, w = 2 * Math.PI / T;
  // Alle Körper stehen fest im Raum: Ein späterer Start führt auf dieselbe Bahn, nur zu anderer Zeit
  const at = (d) => { const p = firstBurn(b, new Orbit(b.mu, s.x, s.y, s.vx, s.vy, g.ut + d), g.ut + d, target, home); return p && p.q <= 9 ? { d, wait: p.node.t - g.ut - d, dv: Math.hypot(p.node.pro, p.node.rad) } : null; };
  const p0 = at(0); yield; if (!p0) return now; let best = p0; const tryAt = (d) => { if (d < 0) return null; const p = at(d); if (p && p.dv < p0.dv * 1.04 + 8 && p.wait < best.wait) best = p; return p; };
  for (const early of [0, 1, 6, 30]) { if (best.wait < T * 1.6) break; tryAt((Math.floor((p0.wait - 100) / T) - early) * T); yield; }
  const child = target.par === b ? target : null; // der eigene Mond wandert: warten, bis er zur Bahn passt
  if (child && best.wait > 240) { let p = best; for (let i = 0; i < 4 && p; i++) { const turn = ((p.wait - 130) * w) % (2 * Math.PI); if (Math.abs(p.wait - 130) < 60) break; p = tryAt(p.d + (turn > 0 && i === 0 ? 2 * Math.PI - turn : -turn) * child.period / (2 * Math.PI)); yield; } }
  return now + best.d;
}
/** Am Boden auf den Starttag warten, dann herunterzählen */
function* waitFor(f, t) { if (t - f.ut > 30) { say(f, 'Warte am Boden auf das Startfenster'); f.warpTo(t); while (f.warpEnd) yield; } f.stopWarp(); f.emit('gleich', {}); say(f, 'Startfenster offen'); const go = f.ut + 3.2; while (f.ut < go) yield; }

/** Heimflug auf Wunsch: Auch vom Boden eines fremden Planeten wird erst am richtigen Tag gestartet. */
export function* homeward(f) {
  const E = BODIES.erde, b = f.craft.body; if (f.craft.landed && b !== E && b.par !== E) { say(f, 'Berechne den Starttag'); const t = yield* sliced(launchTime(f, E, true)); if (t - f.ut > 30) yield* waitFor(f, t); }
  return yield* goHome(f);
}

/** Landung an einer bestimmten Stelle. In dichter Luft verglühen Tanks und Triebwerke, der Rest fällt anders als das ganze Schiff. Darum fliegt dort erst eine Kopie hinunter,
 *  und um so viel, wie sie danebenliegt, wird der Zielpunkt verschoben. gebiet: Es genügt, das Gebiet zu treffen, das spart in dünner Luft Treibstoff. */
export function* landeBei(f, th, gebiet = false) {
  const b = f.craft.body; let ziel = th;
  if (th !== null && b.atmo?.rho0 > 0.6 && !f.phys) {
    say(f, 'Berechne Anflug auf das Zielgebiet'); const neu = copy(f);
    for (let i = 0; i < 3; i++) { const g = neu(); if ((yield* sliced(leg(g, land(g, ziel)))) || !g.craft.landed) break; const weg = wrapPi(g.craft.th - th); if (Math.abs(weg) * b.R < 250) break; ziel = wrapPi(ziel - weg); }
  }
  return yield* land(f, ziel, { grob: gebiet && !!b.atmo });
}

/** Fliegt von überall zum Ziel und landet dort. Danach ist das Programm zu Ende, der Rückflug beginnt erst auf Wunsch.
 *  guard: vor der Landung nachrechnen und lieber in der Umlaufbahn bleiben, als den Rückflug zu verspielen.
 *  th: Landeplatz, etwa neben einer Basis oder in einem gewählten Gebiet. base: dort steht eine Basis. dock: legt in der Zielumlaufbahn an einer Station an. at: schon berechnete Startzeit. */
export function* expedition(f, target, { down = true, guard = false, th = null, base = th !== null, dock = null, at = null } = {}) {
  const c = f.craft, E = BODIES.erde; if (dock) down = false;
  for (let i = 0; i < 9; i++) {
    const b = c.body; let e;
    if (target === E && b !== E) { e = yield* goHome(f, { orbit: true }); if (e) return e; continue; }
    if (c.landed) {
      if (b === target) { if (!dock) return; yield* waitFor(f, f.ut); } else if (b.par.star || target.par === b) { let t = at; if (t === null || t < f.ut - 5) { say(f, 'Berechne den Starttag'); t = yield* sliced(launchTime(f, target)); } yield* waitFor(f, t); at = null; }
      e = yield* ascend(f); if (e) return e; continue;
    }
    if (f.phys) { if (b === target && down && c.vv < 0) break; e = yield* ascend(f); if (e) return e; continue; }
    if (!c.rail) { yield; if (!c.rail && !f.phys) { for (let k = 0; k < 6 && !c.rail; k++) yield; } }
    const o = c.orbit(f.ut), round = o.a > 0 && (b.star || o.ra < b.soi) && o.rp > b.R + (b.safeAlt ?? 0) * 0.9;
    if (b === target) { if (round) break; e = o.a > 0 && o.ra < b.soi ? yield* ascend(f) : yield* capture(f); if (e) return e; if (c.body === target) break; continue; }
    if (c.ev?.type === 'ein' && (c.ev.body === target || c.ev.body === target.par)) e = yield* rejoin(f, c.ev.body, target);
    else if (round || b === target.par) e = yield* transfer(f, target);
    else e = o.a > 0 && o.ra < b.soi ? yield* ascend(f) : yield* capture(f);
    if (e) return e;
  }
  if (c.body !== target) return 'Diese Reise führt nicht ans Ziel';
  if (dock) { say(f, 'Rendezvous mit der Station'); return dock(f) ?? undefined; }
  if (!down || !target.landable) return;
  if (guard && !f.phys) {
    say(f, 'Rechne den Rückflug nach'); const r = yield* sliced(trial(f, target, { th, base, oben: true }));
    if (!r.back) return `Ich bleibe in der Umlaufbahn ${um(target.id)}. Nach einer Landung reicht der Treibstoff wohl nicht mehr nach Hause`;
  }
  return yield* landeBei(f, th, !base);
}

/** Ein Abschnitt des Probeflugs. Liefert null oder den Grund des Scheiterns. */
export function* leg(g, gen) {
  let res = null; const off = g.on('auto-ende', (d) => { res = d; }); g.run('Probeflug', gen);
  for (let t = 0; g.auto && !g.over && t < 2500; t += 1 / 30) { g.update(1 / 30); yield; }
  off(); return g.over ? 'Das Schiff ginge dabei verloren' : g.auto ? 'Das dauert zu lange' : res?.error ?? (g.craft.controlled ? null : 'Das Schiff wäre danach steuerlos');
}
const fuel = (g) => analyze(g.craft).dv;
/** Heimflug auf Probe: Was wäre vor dem Eintritt in die Erdatmosphäre noch im Tank? */
function* home(g, least) {
  let spare = null; const off = g.on('auto-schritt', (t) => { if (spare === null && g.craft.body.id === 'erde' && /^(Falle|Werfe)/.test(t)) spare = fuel(g); });
  const why = yield* leg(g, homeward(g)); off(); spare ??= 0;
  return { ok: !why && spare >= least, spare, why: why ?? (spare >= least ? null : spare > 0 ? `Mit ${Math.round(spare)} m/s wäre mir die Reserve zu knapp` : 'Der Treibstoff ginge auf dem letzten Stück aus') };
}

/** Probeflug vom jetzigen Zustand aus. Als Generator, damit das Bild nicht stehen bleibt; gibt zwischendurch den Abschnitt aus.
 *  Fracht wird am Ziel abgeladen, ehe es heimgeht; Material und Vorräte aber nur, wo eine Basis steht (base). station: Bahnradius der Station, an der angelegt wird.
 *  oben: Das Schiff ist schon in der Umlaufbahn am Ziel, die kleinere Reserve genügt. at: Startzeit, there: Umlaufbahn erreicht, down: heil gelandet, back: danach wieder heim, orbitBack: heim ohne Landung. hin, heim, orbitHeim: Dauer in Sekunden, beim Heimweg samt Warten auf das Startfenster. */
export function* trial(f, target, { down = true, th = null, station = null, base = th !== null, oben = false } = {}) {
  const r = { there: false, down: false, back: false, orbitBack: false, spare: 0, orbitSpare: 0, why: null, used: {}, at: f.ut }, go = function* (it, name) { for (;;) { const s = it.next(); if (s.done) return s.value; yield name; } };
  if (station) down = false; if (f.craft.landed && f.craft.body !== target && (f.craft.body.par.star || target.par === f.craft.body)) r.at = yield* go(launchTime(f, target), 'hin');
  const unload = (c) => { for (const p of c.live.filter((q) => q.load && ORBITAL.includes(q.load) === !down && (base || !GOODS.includes(q.load)))) dropLoad(c, p); }, dock = station && ((q) => { const n = rendezvous(q.craft, q.ut, station); if (n.have < n.lost) return 'Für das Andocken fehlt Treibstoff'; spend(q.craft, n); q.craft.rail = null; return null; });
  let g = copy(f)(), a = fuel(g), b; const use = (k) => { b = fuel(g); r.used[k] = a - b; a = b; };
  r.why = yield* go(leg(g, expedition(g, target, { down: false, dock, at: r.at })), 'hin'); if (r.why) return r;
  r.there = true; r.hin = g.ut - r.at; use('hin'); const again = copy(g), back = returns(g.craft);
  if (down && target.landable) {
    r.why = yield* go(leg(g, landeBei(g, th, !base)), 'landung'); r.down = !r.why && !!g.craft.landed && Math.abs(g.craft.tilt) < 0.9; if (!r.down) r.why ??= 'Das Schiff kippte dabei um'; else { use('landung'); r.hin = g.ut - r.at; }
    if (r.down && back) { unload(g.craft); const los = g.ut, h = yield* go(home(g, reserve(target, true, oben)), 'zurueck'); r.back = h.ok; r.heim = g.ut - los; r.spare = h.spare; r.why = h.why; r.used.zurueck = a - h.spare; }
  }
  if (!r.back && back) { const q = again(); if (!down) unload(q.craft); const los = q.ut, h = yield* go(home(q, reserve(target, false, oben)), 'umkreist'); r.orbitBack = h.ok; r.orbitHeim = q.ut - los; r.orbitSpare = h.spare; r.why ??= h.why; }
  return r;
}
