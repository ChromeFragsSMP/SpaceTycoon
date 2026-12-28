// Ganze Reisen: vom jetzigen Ort bis zur Landung am Ziel, samt Probeflug.
// Ob der Treibstoff für hin und zurück reicht, schätzt KONRAD nicht. Er fliegt die Reise mit einer Kopie des Schiffs vorab wirklich durch.
import { Flight } from '../sim/flight.js';
import { analyze } from '../sim/vessel.js';
import { ascend, capture, land, goHome, transfer, rejoin, say } from '../sim/autopilot.js';
import { packCraft, unpackCraft } from './state.js';
import { um } from '../data/sprache.js';

/** Knapper als so viele m/s darf die Heimkehr nicht ausgehen, denn kein Flug gleicht dem anderen aufs Haar. */
export const RESERVE = 40;
const copy = (f) => { const p = packCraft(f.craft, f.ut); return () => new Flight(unpackCraft(p, p.ut), p.ut); };
/** Kann das Schiff überhaupt heimkehren? Frachter ohne Schirm und Besatzung bleiben am Ziel. */
export const returns = (c) => c.crew.length > 0 || c.chutes.length > 0;

/** Fliegt von überall zum Ziel und landet dort. Danach ist das Programm zu Ende, der Rückflug beginnt erst auf Wunsch.
 *  guard: vor der Landung nachrechnen und lieber in der Umlaufbahn bleiben, als den Rückflug zu verspielen. */
export function* expedition(f, target, { down = true, guard = false } = {}) {
  const c = f.craft;
  for (let i = 0; i < 9; i++) {
    const b = c.body; let e;
    if (c.landed) { if (b === target) return; e = yield* ascend(f); if (e) return e; continue; }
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
  if (!down || !target.landable) return;
  if (guard && !f.phys) {
    say(f, 'Rechne den Rückflug nach'); const it = trial(f, target); let r;
    for (;;) { const t = performance.now(); do r = it.next(); while (!r.done && performance.now() - t < 9); if (r.done) break; yield; }
    if (!r.value.back) return `Ich bleibe in der Umlaufbahn ${um(target.id)}. Nach einer Landung reichte es nicht mehr nach Hause`;
  }
  return yield* land(f);
}

/** Ein Abschnitt des Probeflugs. Liefert null oder den Grund des Scheiterns. */
export function* leg(g, gen) {
  let res = null; const off = g.on('auto-ende', (d) => { res = d; }); g.run('Probeflug', gen);
  for (let t = 0; g.auto && !g.over && t < 2500; t += 1 / 30) { g.update(1 / 30); yield; }
  off(); return g.over ? 'Das Schiff ginge dabei verloren' : g.auto ? 'Das dauert zu lange' : res?.error ?? (g.craft.controlled ? null : 'Das Schiff wäre danach steuerlos');
}
const fuel = (g) => analyze(g.craft).dv;
/** Heimflug auf Probe: Was wäre vor dem Eintritt in die Erdatmosphäre noch im Tank? */
function* home(g) {
  let spare = null; const off = g.on('auto-schritt', (t) => { if (spare === null && g.craft.body.id === 'erde' && /^(Falle|Werfe)/.test(t)) spare = fuel(g); });
  const why = yield* leg(g, goHome(g)); off(); spare ??= 0;
  return { ok: !why && spare >= RESERVE, spare, why: why ?? (spare < RESERVE ? 'Der Treibstoff ginge auf dem letzten Stück aus' : null) };
}

/** Probeflug vom jetzigen Zustand aus. Als Generator, damit das Bild nicht stehen bleibt; gibt zwischendurch den Abschnitt aus.
 *  there: Umlaufbahn erreicht, down: heil gelandet, back: danach wieder heim, orbitBack: heim ohne Landung. */
export function* trial(f, target, { down = true } = {}) {
  const r = { there: false, down: false, back: false, orbitBack: false, spare: 0, orbitSpare: 0, why: null, used: {} }, go = function* (it, name) { for (;;) { const s = it.next(); if (s.done) return s.value; yield name; } };
  let g = copy(f)(), a = fuel(g), b; const use = (k) => { b = fuel(g); r.used[k] = a - b; a = b; };
  r.why = yield* go(leg(g, expedition(g, target, { down: false })), 'hin'); if (r.why) return r;
  r.there = true; use('hin'); const again = copy(g), back = returns(g.craft);
  if (down && target.landable) {
    r.why = yield* go(leg(g, land(g)), 'landung'); r.down = !r.why && !!g.craft.landed && Math.abs(g.craft.tilt) < 0.9; if (!r.down) r.why ??= 'Das Schiff kippte dabei um'; else use('landung');
    if (r.down && back) { const h = yield* go(home(g), 'zurueck'); r.back = h.ok; r.spare = h.spare; r.why = h.why; r.used.zurueck = a - h.spare; }
  }
  if (!r.back && back) { const h = yield* go(home(again()), 'umkreist'); r.orbitBack = h.ok; r.orbitSpare = h.spare; r.why ??= h.why; }
  return r;
}
