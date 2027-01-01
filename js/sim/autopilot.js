// KONRAD, der Bordrechner. Jedes Programm ist ein Generator, der pro Physikschritt einmal weiterläuft.
// Rückgabe eines Texts bedeutet: abgebrochen, mit Begründung.
import { G0, clamp, wrapPi, lerp } from '../core/util.js';
import { BODIES, bodyAbs, density, pressure, surface, flatSpot, flatRegion } from '../data/bodies.js';
import { Orbit } from './orbit.js';
import { planCirc, planRadius, planChild, planSibling, planParent, planCorrection, fromNode, toNode, nodeDv, aim } from './planner.js';
import { planMoonEscape, planLambertTo, planArrive } from './planfar.js';
import { an, beim, den, des, um, vom, zum } from '../data/sprache.js';

const { cos, hypot, abs, max, min, atan2, sqrt, PI, exp, sign } = Math;

export const say = (f, text) => { if (f.auto && f.auto.step !== text) { f.auto.step = text; f.emit('auto-schritt', text); } };

function* idle(f, real) { for (let i = 0; i < real * 60; i++) yield; }

const thrustNow = (c) => { const p = pressure(c.body, density(c.body, c.alt)); return c.thrust(1, p); };

/** Sorgt dafür, dass ein Triebwerk mit Treibstoff bereitsteht. Stuft dafür nötigenfalls ab. */
function* ready(f) {
  const c = f.craft;
  for (let i = 0; i < 10; i++) {
    if (thrustNow(c).F > 0) return true;
    if (!c.live.some((e) => e.d.eng && c.hasFuel(e))) return false;
    const thr = f.ctl.throttle; f.ctl.throttle = 0;
    const r = f.stage(); if (!r) return false;
    yield* idle(f, c.body.atmo && c.alt < c.body.atmo.h ? 0.35 : 0.8);
    f.ctl.throttle = thr;
  }
  return false;
}

/** Zündet als Nächstes ein Feststofftriebwerk? Das brennt ab der Zündung mit vollem Schub und lässt sich nicht mehr abstellen, darum erst ausrichten und abwarten. */
function festVoran(c) {
  if (c.thrust(1, 0).F > 0) return false; const v = c.clone();
  for (let i = 0; i < 10 && !(v.thrust(1, 0).F > 0); i++) { const pl = v.plan(); if (!pl || pl.type === 'schirme') return false; v.stage(pl); }
  return v.live.some((e) => e.on && e.d.eng?.solid && v.hasFuel(e));
}

/** Leere Booster und Außentanks sofort loswerden, auch wenn der Kern noch brennt. */
function shed(f) {
  const c = f.craft;
  if (c.segs.length > 1 && c.segs.some((s) => s.leaf && s.depth > 0 && s.engines.some((e) => e.on) && c.spent(s)) && c.live.some((e) => e.d.eng && c.hasFuel(e))) f.stage();
}

/** Brenndauer für dv, über Stufengrenzen hinweg gerechnet. */
function burnTime(c, dv) {
  const p = pressure(c.body, density(c.body, c.alt)), v = c.clone();
  let t = 0, left = dv;
  for (let i = 0; i < 30 && left > 0; i++) {
    let { F, flow } = v.thrust(1, p);
    if (!F) { const pl = v.plan(); if (!pl || pl.type === 'schirme') break; v.stage(pl); t += 1; continue; }
    const run = brennt(v);
    const ve = F / flow, full = ve * Math.log(v.mass / max(v.mass - flow * run, 1));
    if (full >= left) return t + v.mass / flow * (1 - exp(-left / ve));
    left -= full; t += run; v.burn(run, 1, p); for (const q of v.live) if (q.fuel < 0.05) q.fuel = 0; v.massProps();
  }
  return t;
}

const aimAt = (f, dir) => { f.ctl.sas = 'ziel'; f.ctl.dir = dir; };
const offBy = (f) => abs(wrapPi((f.ctl.dir ?? f.craft.dir) - f.craft.dir));

/** Fliegt den aktuellen Manöverknoten ab. */
export function* burnNode(f, { quiet = false, text = 'Führe Manöver aus' } = {}) {
  const c = f.craft, n = f.node; if (!n) return 'Kein Manöver geplant';
  const s = c.orbit(f.ut).at(n.t), v = fromNode(s, n), dv = hypot(v.dvx, v.dvy);
  if (dv < 0.03) { f.node = null; return; }
  if (c.landed) return 'Erst abheben, dann Manöver fliegen';
  if (!festVoran(c) && !(yield* ready(f))) return 'Kein Triebwerk mit Treibstoff';
  const T = burnTime(c, dv), start = n.t - burnTime(c, dv / 2);
  if (!quiet) say(f, start - f.ut > 60 ? 'Warte auf den Zündzeitpunkt' : 'Richte aus');
  if (start - f.ut > 90) { f.warpTo(start - 45); while (f.warpEnd) yield; }
  aimAt(f, atan2(v.dvy, v.dvx));
  for (let i = 0; i < 60 * 40 && (offBy(f) > 0.02 || abs(c.w) > 0.02) && f.ut < start; i++) yield;
  if (start - f.ut > 3) { f.warpTo(start - 1.5); while (f.warpEnd) yield; }
  while (f.ut < start) yield;
  if (!quiet) say(f, text);
  f.burnDv.x = f.burnDv.y = 0;
  let rx = v.dvx, ry = v.dvy, guard = 0;
  f.warp = T > 30 ? 4 : T > 12 ? 2 : 1;
  while (true) {
    rx = v.dvx - f.burnDv.x; ry = v.dvy - f.burnDv.y;
    const rem = hypot(rx, ry), along = (rx * v.dvx + ry * v.dvy) / dv;
    // Feststoff brennt bis zum Schluss: Was über das Ziel hinausgeht, dreht das Schiff zurück, erst danach steht die Bahn fest
    if (along <= 0.02 || rem < 0.04) { if (!c.burning(0)) break; f.ctl.throttle = 0; if (rem > 3) f.ctl.dir = atan2(ry, rx); yield; continue; }
    const F = thrustNow(c).F;
    if (!F) { f.ctl.throttle = 0; if (!(yield* ready(f))) { f.stopWarp(); return `Treibstoff alle, für dieses Manöver fehlen ${Math.round(rem)} m/s`; } continue; }
    if (guard % 12 === 0) shed(f);
    if (rem > 3) f.ctl.dir = atan2(ry, rx);
    const a = F / c.mass, off = offBy(f);
    if (rem < a * 4 && f.warp > 1) f.warp = 1;
    f.ctl.throttle = off > 0.35 ? 0 : clamp(rem / (a * 0.7), 0.012, 1);
    if (c.live.every((e) => !e.on || e.d.eng.solid)) f.ctl.throttle = 1;
    if (guard++ > 60 * 60 * 40) break;
    yield;
  }
  f.ctl.throttle = 0; f.stopWarp(); f.node = null; f.ctl.sas = 'halten'; f.ctl.hold = null;
  yield;
}

const nodeFrom = (f, n) => { f.node = n; f.emit('knoten'); };

// ---------- Aufstieg ----------
export function* ascend(f, alt = null) {
  const c = f.craft, b = c.body, goal = alt ?? b.lowOrbit, ctl = f.ctl;
  say(f, 'Zündung');
  if (!(yield* ready(f))) return 'Kein Triebwerk mit Treibstoff';
  const g = b.mu / (c.r * c.r);
  if (c.landed && thrustNow(c).F / (c.mass * g) < 1.03) return 'Schub reicht nicht zum Abheben';
  ctl.throttle = 1; aimAt(f, c.th);
  const atm = b.atmo, h0 = c.alt;
  const hv = atm ? 350 : max(40, b.maxTerr * 0.02), hEnd = atm ? atm.h * (b.id === 'erde' ? 0.86 : 0.8) : max(goal * 0.3, (b.maxTerr - h0) * 0.8);
  let told = false, k = 0;
  while (true) {
    const o = c.orbit(f.ut), ap = o.ra - b.R, h = c.alt;
    if (ap >= goal || o.a < 0) break;
    if (!c.burning(1) || !thrustNow(c).F) {
      ctl.throttle = 0;
      if (!(yield* ready(f))) { ctl.sas = 'pro'; return ap > (atm ? atm.h : b.maxTerr) ? 'Treibstoff alle vor Erreichen der Umlaufbahn' : 'Treibstoff alle, das wird ein Parabelflug'; }
      ctl.throttle = 1;
    }
    if (k % 12 === 0) shed(f);
    // Neigung aus der Senkrechten: folgt der Höhe, bei starkem Schub zusätzlich dem steigenden Bahngipfel
    let tilt = 0;
    if (h - h0 > hv) {
      if (!told) { say(f, 'Neige in die Flugbahn'); told = true; if (c.legsOut) c.legsOut = false; }
      const xh = clamp((h - h0 - hv) / (hEnd - hv), 0, 1), xa = clamp(ap / goal, 0, 1);
      const x = max(xh, xa ** 1.5 * 0.92);
      tilt = PI / 2 * x ** (atm ? 0.5 : 0.42);
      const F = thrustNow(c).F, twr = F / (c.mass * b.mu / (c.r * c.r));
      // Schwache Oberstufe: Bahngipfel vor uns halten
      const tAp = o.nextAp(f.ut) - f.ut, late = tAp > o.T / 2;
      if (xh > 0.35) {
        const want = clamp(45 / max(twr, 0.35), 14, 80);
        if (late || tAp < want) tilt = min(tilt, PI / 2 - clamp((want - (late ? 0 : tAp)) / want, 0, 1) * clamp(0.95 / max(twr, 0.3), 0.15, 0.85));
      }
      // In dichter Luft nicht quer stellen
      const q = 0.5 * (c.rho ?? 0) * c.speed ** 2;
      if (q > 900) { const vt = atan2(c.vh, c.vv), lim = lerp(0.3, 0.07, clamp(q / 16e3, 0, 1)); tilt = clamp(tilt, vt - lim, vt + lim); }
    }
    ctl.dir = c.th + tilt;
    if (k++ % 10 === 0) {
      const { F } = thrustNow(c), a = F / c.mass, solid = c.live.some((e) => e.on && e.d.eng.solid && e.fuel > 1);
      let t = 1;
      if (atm && h < atm.h * 0.6 && !solid) t = clamp(2.2 * 9.81 / a, 0.35, 1);
      if (a > 45) t = min(t, 45 / a);
      if (ap > goal * 0.94 && h > hEnd * 0.5) t = min(t, 0.35);
      ctl.throttle = t;
    }
    f.warp = f.phys && h - h0 > 2500 ? 2 : 1;
    yield;
  }
  ctl.throttle = 0; f.stopWarp();
  return yield* insertion(f, goal);
}

/** Zum Bahngipfel gleiten und dort waagerecht auf Kreisbahngeschwindigkeit beschleunigen, Höhe wird aktiv gehalten. */
function* insertion(f, goal) {
  const c = f.craft, b = c.body, ctl = f.ctl;
  say(f, 'Gleite zum höchsten Punkt');
  ctl.sas = 'pro';
  const top = min(c.orbit(f.ut).ra, b.R + goal * 1.25), vc = sqrt(b.mu / top);
  const vAp = () => { const o = c.orbit(f.ut); return o.h / o.ra; };
  let T = burnTime(c, vc - vAp());
  while (true) {
    const o = c.orbit(f.ut), left = o.nextAp(f.ut) - f.ut;
    if (left > o.T / 2 || left <= T * 0.52 + 1.5) break;
    if (f.phys) {
      // Restluft kostet etwas Bahnhöhe, nachschieben
      if (o.ra - b.R < goal * 0.97 && thrustNow(c).F) ctl.throttle = 0.2; else ctl.throttle = 0;
      f.warp = left - T * 0.52 > 14 ? 4 : 1; yield; continue;
    }
    ctl.throttle = 0; T = burnTime(c, vc - vAp());
    aimAt(f, c.th + PI / 2 + (o.nextAp(f.ut) - f.ut) / o.T * PI * 2);
    f.warpTo(f.ut + max(0.5, left - T * 0.52 - 6));
    if (left - T * 0.52 < 8) f.stopWarp();
    yield;
  }
  f.stopWarp(); say(f, 'Beschleunige auf Kreisbahngeschwindigkeit');
  let k = 0; const hold = max(top, c.r);
  while (true) {
    const r = c.r, o = c.orbit(f.ut), rem = sqrt(b.mu / r) - c.vh;
    if (o.a < 0 || rem < 0.15 || (o.rp > b.R + goal * 0.985 && o.rp > b.R + b.safeAlt * 1.02)) break;
    const F = thrustNow(c).F;
    if (!F) { ctl.throttle = 0; if (!(yield* ready(f))) { f.stopWarp(); if (o.rp > b.R + b.safeAlt) return; ctl.sas = 'pro'; return `Treibstoff alle, ${Math.round(rem)} m/s bis zur Umlaufbahn fehlen`; } continue; }
    if (k % 12 === 0) shed(f);
    const a = F / c.mass, vd = clamp((hold - r) * 0.012, -30, 30), av = clamp((vd - c.vv) * 0.12, -4, 6), ge = b.mu / (r * r) - c.vh * c.vh / r;
    const up = clamp((av + ge) / a, -0.5, 0.96);
    aimAt(f, c.th + PI / 2 - Math.asin(up));
    ctl.throttle = offBy(f) > 0.6 ? 0.05 : clamp(rem / (a * 0.8), 0.02, 1);
    f.warp = rem > a * 12 ? 4 : rem > a * 5 ? 2 : 1;
    if (r < b.R + b.safeAlt * 0.4 && c.vv < -200) return 'Zu schwach für die Umlaufbahn';
    k++; yield;
  }
  ctl.throttle = 0; f.stopWarp(); ctl.sas = 'halten'; ctl.hold = null; yield;
  const o = c.orbit(f.ut);
  if (o.rp < b.R + b.safeAlt || o.e > 0.06) return yield* circularize(f);
}

export function* circularize(f) {
  const c = f.craft, b = c.body;
  for (let i = 0; i < 5; i++) {
    const o = c.orbit(f.ut);
    if (o.a > 0 && o.rp > b.R + b.safeAlt && o.e < 0.02) return;
    // Bei Fluchtbahnen am tiefsten Punkt bremsen, sonst am höchsten beschleunigen
    const n = o.a > 0 && o.ra < b.soi ? planCirc(b, o, f.ut, o.rp > b.R + b.safeAlt && o.nextPe(f.ut) < o.nextAp(f.ut) && i === 0 ? 'pe' : 'ap') : planCirc(b, o, f.ut, 'pe');
    if (!n) return 'Keine Kreisbahn möglich';
    nodeFrom(f, n);
    const e = yield* burnNode(f, { text: 'Runde die Umlaufbahn ab' });
    if (e) { const q = c.orbit(f.ut); return q.rp > b.R + b.safeAlt && q.a > 0 ? undefined : e; }
    yield* idle(f, 0.2);
  }
}

// ---------- Unterwegs ----------
/** Wartet, bis das Fahrzeug die Einflusssphäre von target betritt. */
function* travel(f, target, rp, tArr = null) {
  const c = f.craft;
  let fixes = 0, next = 0;
  while (c.body !== target) {
    const o = c.orbit(f.ut);
    // Kurs prüfen, sobald wir im System des Ziels unterwegs sind. Auf langen Reisen mehrmals,
    // denn ein Rest von wenigen Zentimetern pro Sekunde wird über Jahre zu tausenden Kilometern.
    if (c.body === target.par && fixes < 7 && f.ut >= next) {
      const a = aim(c.body, c, f.ut, target), left = a ? a.t - f.ut : 0;
      if (a && left > 1200 && (!a.enc || abs(a.rp - rp) > max(rp * 0.03, min(2500, target.lowOrbit * 0.3)))) {
        let p = planCorrection(c.body, o, f.ut + min(120 + left * 0.01, left * 0.2), target, rp);
        if (p && p.q >= 1) p = null;
        // Teure Korrektur? Dann lieber zur geplanten Ankunftszeit zielen, falls das billiger kommt.
        if ((!p || nodeDv(p.node) > 25) && tArr && tArr - f.ut > 2000) { const q = planArrive(c.body, o, f.ut + 200, target, rp, tArr); if (q && q.q < 1 && (!p || nodeDv(q.node) < nodeDv(p.node))) p = q; }
        fixes++; next = f.ut + left * 0.55;
        if (p && p.q < 1 && nodeDv(p.node) > 0.05) { say(f, 'Kurskorrektur'); nodeFrom(f, p.node); const e = yield* burnNode(f, { quiet: true }); if (e) return e; continue; }
      } else fixes = 9;
    }
    say(f, `Unterwegs ${zum(target.id)}`);
    if (!c.rail) { yield; if (!c.rail) { yield* idle(f, 0.1); if (f.phys) return 'Unterwegs in die Atmosphäre geraten'; } }
    const ev = c.ev;
    if (!ev || ev.type === 'boden') return 'Die Bahn führt in den Boden, breche ab';
    if (ev.type === 'nix' && !(next > f.ut && fixes < 7) && (!Number.isFinite(ev.t) || (tArr && f.ut > tArr + o.T * 0.5))) return `Diese Bahn trifft ${den(target.id)} nicht`;
    const from = c.body;
    f.warpTo(min(ev.t + 1, fixes < 7 && next > f.ut ? next : Infinity));
    while (c.body === from && f.warpEnd) yield;
    f.stopWarp();
    if (c.body !== from && c.body !== target) { say(f, c.body === target.par ? `Unterwegs ${zum(target.id)}` : `Fliege ${an(c.body.id)} vorbei`); fixes = 0; next = 0; }
    yield;
  }
}

/** Bremst nach der Ankunft in eine Kreisbahn. */
export function* capture(f) {
  const c = f.craft, b = c.body;
  say(f, `Ankunft ${beim(b.id)}`);
  const want = b.gas ? null : b.R + b.lowOrbit;
  let o = c.orbit(f.ut);
  if (want && (abs(o.rp - want) > want * 0.03 || o.rp < b.R + b.safeAlt * 1.02) && o.nextPe(f.ut) - f.ut > 45) {
    const left = o.nextPe(f.ut) - f.ut, p = planCorrection(b, o, f.ut + min(60, left * 0.1), b, want);
    if (p && nodeDv(p.node) < 200) { nodeFrom(f, p.node); say(f, 'Feinkorrektur der Ankunftshöhe'); const e = yield* burnNode(f, { quiet: true }); if (e) return e; }
    o = c.orbit(f.ut);
  }
  const n = planCirc(b, o, f.ut, 'pe'); let e = null;
  if (n) { nodeFrom(f, n); e = yield* burnNode(f, { text: `Bremse in die Umlaufbahn ${um(b.id)}` }); }
  // Bei Zwergmonden dauert das Bremsen länger als der Vorbeiflug. Dann an Ort und Stelle auf Kreisbahn gehen.
  for (let i = 0; i < 3 && !e; i++) {
    const q = c.orbit(f.ut); if (q.a > 0 && q.ra < b.soi * 0.95) break;
    if (c.r > b.soi * 0.9 && c.vv > 0 && i) return `Vorbeiflug ${an(b.id)}`;
    say(f, 'Fange die Restgeschwindigkeit ab');
    const t = f.ut + 8, s = q.at(t), r = hypot(s.x, s.y), v = sqrt(b.mu / r) * q.dir;
    nodeFrom(f, toNode(s, -s.y / r * v - s.vx, s.x / r * v - s.vy, t)); e = yield* burnNode(f, { quiet: true });
  }
  const q = c.orbit(f.ut);
  if (e && !(q.a > 0 && q.ra < b.soi)) return e;
  if (q.a < 0) return 'Einbremsen misslungen';
  if (q.e > 0.05 || q.rp < b.R + b.safeAlt) return yield* circularize(f);
}

/** Transfer von der Umlaufbahn zu einem Ziel im selben oder benachbarten System, inklusive Einbremsen. */
export function* transfer(f, target, { stop = true } = {}) {
  const c = f.craft, b = c.body;
  const hop = routeHop(b, target);
  if (!hop) {
    if (!b.par?.par || b.par.gas) return `Es gibt ${vom(b.id)} keinen direkten Weg ${zum(target.id)}`;
    // Vom Mond aus führt der Weg zu den Planeten erst in die Umlaufbahn des Mutterplaneten
    const P = b.par, rp0 = P.R + P.lowOrbit, q = planParent(b, c.orbit(f.ut), f.ut, rp0);
    if (!q || q.q > 0.2) return `Kein Weg ${vom(b.id)} ${zum(P.id)} gefunden`;
    say(f, `Zwischenstopp in der Umlaufbahn ${um(P.id)}`); nodeFrom(f, q.node);
    let e = yield* burnNode(f, { quiet: true }); if (e) return e;
    e = yield* toParent(f, P, rp0); if (e) return e;
    e = yield* capture(f); if (e) return e;
    return yield* transfer(f, target, { stop });
  }
  const o = c.orbit(f.ut);
  const rp = hop.gas ? hopRadius(hop, target) : hop.R + hop.lowOrbit;
  say(f, `Berechne Transfer ${zum(hop.id)}`); yield* idle(f, 0.15);
  const p = hop.par === b ? planChild(b, o, f.ut, hop, rp) : planSibling(b, o, f.ut, hop, rp);
  if (!p || p.q > 9) return `Kein Weg zu ${hop.name} gefunden`;
  nodeFrom(f, p.node);
  let e = yield* burnNode(f, { text: `Einschuss Richtung ${hop.name}` }); if (e) return e;
  // Finite Brenndauer verfälscht den Kurs, unterwegs wird korrigiert
  e = yield* travel(f, hop, rp, p.aim?.t); if (e) return e;
  return yield* onward(f, hop, target, stop);
}

/** Ankunft beim Etappenziel: weiter zum Mond dahinter oder einbremsen. */
function* onward(f, hop, target, stop = true) {
  const c = f.craft; let e;
  if (hop !== target && routeHop(hop, target) && hop.gas) {
    say(f, `Suche Bahn ${zum(target.id)}`); yield* idle(f, 0.15);
    const q = planChild(hop, c.orbit(f.ut), f.ut, target, target.R + target.lowOrbit);
    if (!q || q.q > 9) return `Kein Weg zu ${target.name} gefunden`;
    nodeFrom(f, q.node); e = yield* burnNode(f, { text: `Kurs auf ${target.name}` }); if (e) return e;
    e = yield* travel(f, target, target.R + target.lowOrbit, q.aim?.t); if (e) return e;
  }
  if (!stop) return;
  e = yield* capture(f); if (e) return e;
  // Phobos und Deimos: erst um den Mars, dann weiter zum Mond
  if (c.body !== target && routeHop(c.body, target)) { yield* idle(f, 0.4); return yield* transfer(f, target); }
}

/** Nimmt eine unterbrochene Reise wieder auf, deren Bahn das Etappenziel schon trifft. */
export function* rejoin(f, hop, target) {
  const e = yield* travel(f, hop, hop.gas ? hopRadius(hop, target) : hop.R + hop.lowOrbit); if (e) return e;
  return yield* onward(f, hop, target);
}

/** Wann und wo beginnt der Weg von einer Kreisbahn um b zum Ziel? Liefert den Plan der ersten Zündung. */
export function firstBurn(b, o, ut, target, home = false) {
  const hop = routeHop(b, target); if (!hop) return null;
  if (home && !b.par.star) return b.par === target ? null : { ...planMoonEscape(b, o, ut, target), q: 0 };
  if (home) return b.par === target.par ? planSibling(b, o, ut, target, target.R + ENTRY_ALT, { aero: true }) : null;
  const rp = hop.gas ? hopRadius(hop, target) : hop.R + hop.lowOrbit; return hop.par === b ? planChild(b, o, ut, hop, rp) : planSibling(b, o, ut, hop, rp);
}

const hopRadius = (gas, target) => (target.par === gas ? target.a * 0.97 : gas.R * 4);

/** Nächste Etappe auf dem Weg von a nach z: Trabant, Nachbar oder null. */
export function routeHop(a, z) {
  if (a === z || !z.par) return null;
  let t = z; const chain = [z];
  while (t.par) { t = t.par; chain.push(t); }
  for (const x of chain) if (x.par === a) return x; // liegt unter uns
  for (const x of chain) if (x.par === a.par && x !== a && a.par) return x; // Nachbar
  return null;
}

// ---------- Landung ----------
/** Schubverlauf bei Vollgas: Abschnitte { bis, F, flow, m } bis zum letzten Tropfen. Fällt ein Triebwerk aus oder wird abgestuft, beginnt ein neuer. */
const verlaeufe = new WeakMap();
function verlauf(c, k) {
  const p = pressure(c.body, density(c.body, c.alt)), key = [c.mass, c.live.length, c.live.filter((e) => e.on).length, p, k].join(), alt = verlaeufe.get(c); if (alt?.key === key) return alt.l;
  const v = c.clone(), l = []; let t = 0;
  for (let i = 0; i < 12; i++) {
    const { F, flow } = v.thrust(1, p), m = v.mass; if (!F) { const pl = v.plan(); if (!pl || pl.type === 'schirme' || !l.length) break; v.stage(pl); t += 1; l.push({ bis: t, F: 0, flow: 0, m }); continue; }
    const run = brennt(v); t += run / k; l.push({ bis: t, F: F * k, flow: flow * k, m }); v.burn(run, 1, p); for (const q of v.live) if (q.fuel < 0.05) q.fuel = 0; v.massProps();
  }
  verlaeufe.set(c, { key, l }); return l;
}
/** Wie lange brennt alles, was gerade läuft, unverändert weiter? */
function brennt(v) {
  let run = Infinity; const need = new Map();
  for (const e of v.live) if (e.on && v.hasFuel(e)) { const mf = e.d.eng.fv / (e.d.eng.iv * G0); if (e.d.eng.solid) run = min(run, e.fuel / mf); else need.set(e.seg, (need.get(e.seg) ?? 0) + mf); }
  for (const [s, mf] of need) run = min(run, v.segs[s].tanks.reduce((x, q) => x + q.fuel, 0) / mf);
  return run;
}

/** Fallschirme in der Vorausrechnung, dieselben Regeln wie gadgets() in flight.js: zu, gerefft, offen. s: Zustand aus einer früheren Rechnung oder das Schiff selbst. */
function schirm(c, s) {
  if (!c.body.atmo) return null; if (s.schirm !== undefined) return s.schirm && { ...s.schirm }; const l = c.chutes.filter((h) => h.chute < 4); if (!l.length) return null;
  return { A: l.reduce((n, h) => n + h.d.chute, 0), st: max(1, ...l.map((h) => h.chute)), dep: max(...l.map((h) => h.dep)) };
}
function entfalte(q, b, m, x, y, vx, vy, dt) {
  const r = hypot(x, y), alt = r - b.R; if (q.st === 1 && alt > 9000 + b.maxTerr) return; const v = hypot(vx, vy), rho = density(b, alt), sf = surface(b, atan2(y, x)), agl = alt - sf, p = 0.5 * rho * v * v;
  if (q.st === 1 && rho > 0.0015 && v < 1250 && agl < 9000 && (x * vx + y * vy) / r < 5) q.st = 2;
  if (q.st === 2) { q.dep = min(0.03, q.dep + dt * 0.03, 78 * m / (p * q.A + 1)); const vf = sqrt(2 * m * b.mu / (r * r) / (max(1e-4, density(b, max(0, sf))) * q.A)); if (p < 8e3 && agl < 30 * vf + 5 * v) q.st = 3; }
  if (q.st === 3) q.dep = min(1, q.dep + dt * 0.55);
}

/** Rechnet eine Vollbremsung gegen die Flugrichtung durch. */
function brake(c, s, k = 0.92) {
  const b = c.body; let { x, y, vx, vy } = s, t = 0, lowest = Infinity;
  const l = verlauf(c, k); if (!l.length) return null;
  let j = 0, { F, flow: fl, m } = l[0], T = 0, dv = hypot(vx, vy); for (const a of l) { const n = a.bis - T; if (a.F) { const ve = a.F / a.flow, voll = ve * Math.log(a.m / max(a.m - a.flow * n, 1)); if (voll >= dv) { T += a.m / a.flow * (1 - exp(-dv / ve)); break; } dv -= voll; } T = a.bis; }
  const q = schirm(c, s), dt = q ? clamp(T / 220, 0.08, 0.4) : max(0.08, T / 220); // ein offener Schirm greift schnell, grobe Schritte rechneten ihn falsch
  for (let i = 0; i < (q ? 2000 : 700); i++) {
    while (t >= l[j].bis && j < l.length - 1) { j++; ({ F, flow: fl, m } = l[j]); } if (t >= l[j].bis) F = fl = 0;
    const r = hypot(x, y), v = hypot(vx, vy), g = b.mu / r ** 3, alt = r - b.R, vv = (x * vx + y * vy) / r;
    if (v < 2 || (vv > 0 && i > 4 && v < 25)) break;
    let a = F / m; if (b.atmo) { if (q) entfalte(q, b, m, x, y, vx, vy, dt); const kk = 0.5 * density(b, alt) * v * (c.cdaB + (q ? q.A * q.dep : 0)) / m; a += kk * v / (1 + kk * dt); }
    vx -= (vx / v * a + g * x) * dt; vy -= (vy / v * a + g * y) * dt; x += vx * dt; y += vy * dt; m -= fl * dt; t += dt;
    if (i % 6 === 0) lowest = min(lowest, hypot(x, y) - b.R - surface(b, atan2(y, x)));
    if (m < c.mass * 0.05 || lowest < -400) break;
  }
  const th2 = atan2(y, x), agl = hypot(x, y) - b.R - surface(b, th2);
  return { agl: min(agl, lowest + 40), th: th2, t, dv: 0 };
}

/** Freier Fall ab tb, in der Luft mit Widerstand. Liefert Zustände bis zum Boden. */
function fall(c, q, tb) {
  const b = c.body, out = [];
  if (!b.atmo) {
    const tg = q.nextAt(b.R + max(0, surface(b, 0)), tb, false) ?? tb + q.T / 4;
    return { n: 1 << 20, at: (i) => q.at(tb + (tg - tb) * i / (1 << 20)) };
  }
  const te = q.at(tb), inside = hypot(te.x, te.y) < b.R + b.atmo.h, t0 = inside ? tb : q.nextAt(b.R + b.atmo.h, tb, false) ?? tb;
  let { x, y, vx, vy } = q.at(t0); const dt = 0.25;
  const q2 = schirm(c, c); let cd = 0.5 * c.cdaB / c.mass;
  const acc = (px, py, ux, uy) => { const r = hypot(px, py), k = cd * density(b, r - b.R) * hypot(ux, uy), g = b.mu / r ** 3; return [-k * ux - g * px, -k * uy - g * py]; };
  for (let i = 0; i < 6000; i++) {
    if (i % 2 === 0) out.push({ x, y, vx, vy, schirm: q2 && { ...q2 } });
    if (q2) { entfalte(q2, b, c.mass, x, y, vx, vy, dt); cd = 0.5 * (c.cdaB + q2.A * q2.dep) / c.mass; }
    // Mittelpunktverfahren, einfaches Aufsummieren läge am Ende um hundert Meter daneben
    const [a1, b1] = acc(x, y, vx, vy), mx = vx + a1 * dt / 2, my = vy + b1 * dt / 2;
    const [a2, b2] = acc(x + vx * dt / 2, y + vy * dt / 2, mx, my);
    x += mx * dt; y += my * dt; vx += a2 * dt; vy += b2 * dt;
    const r = hypot(x, y);
    if (r < b.R - 6000 || (r - b.R < b.maxTerr && r - b.R < surface(b, atan2(y, x)))) break;
  }
  const mix = (i) => { const k = min(Math.floor(i), out.length - 2), u = i - k, p = out[k], n = out[k + 1]; return { x: lerp(p.x, n.x, u), y: lerp(p.y, n.y, u), vx: lerp(p.vx, n.vx, u), vy: lerp(p.vy, n.vy, u), schirm: p.schirm }; };
  return { n: out.length - 1, at: mix };
}

/** Landepunkt einer Bahn, wenn so spät wie möglich voll gebremst wird. */
function impactPoint(c, q, tb) {
  const p = fall(c, q, tb); let lo = 0, hi = p.n;
  // Über Hügeln gibt es mehrere Stellen, an denen es knapp wird. Gebremst wird im Flug bei der ersten, also zählt sie auch hier.
  for (let i = 1; i <= 24; i++) { const m = p.n * i / 24, k = brake(c, p.at(m)); if (!k) return null; if (k.agl <= 90) { hi = m; break; } lo = m; }
  for (let i = 0; i < 26 && hi - lo > 0.01; i++) { const m = (lo + hi) / 2, k = brake(c, p.at(m)); if (!k) return null; if (k.agl > 90) lo = m; else hi = m; }
  return brake(c, p.at(lo))?.th ?? null;
}

/** Wo käme man herunter, wenn man bei tb den Abstieg einleitet? */
function forecast(c, o, tb, rpWant) {
  const b = c.body, n = planRadius(b, o, tb, rpWant), s = o.at(tb), v = fromNode(s, n);
  const th = impactPoint(c, new Orbit(b.mu, s.x, s.y, s.vx + v.dvx, s.vy + v.dvy, tb), tb);
  return th === null ? null : { n, th };
}

/** Kleiner Nachschuss nach der Abstiegszündung, damit der Landepunkt auf den Meter passt. Je Bild eine Vorausrechnung, sonst stockt es. */
function* trimLanding(c, ut, goal) {
  const b = c.body, o = c.orbit(ut), t = ut + 12, s = { ...o.at(t) }, v0 = hypot(s.vx, s.vy);
  const off = (dv) => { const th = impactPoint(c, new Orbit(b.mu, s.x, s.y, s.vx * (1 + dv / v0), s.vy * (1 + dv / v0), t), t); return th === null ? null : wrapPi(goal - th) * o.dir * b.R; };
  let a = 0, fa = off(0); if (fa === null || abs(fa) < 60) return null;
  let d = clamp(fa * 0.002, -4, 4), fd = off(d), best = [0, fa]; const merke = () => { if (fd !== null && abs(fd) < abs(best[1])) best = [d, fd]; }; merke();
  for (let i = 0; i < 9 && fd !== null && abs(fd) > 25 && abs(fd - fa) > 1e-6; i++) { const nx = clamp(d - fd * (d - a) / (fd - fa), -v0 * 0.12, v0 * 0.12); a = d; fa = fd; d = nx; fd = off(d); merke(); yield; }
  return abs(best[0]) > 0.03 ? { t, pro: best[0], rad: 0 } : null;
}

/** Läge der Landepunkt im Dunkeln, dann lieber weiter bis zum Vormittag. */
function daylight(b, th, dir, ut) {
  const p = bodyAbs(b, ut), sun = atan2(-p.y, -p.x);
  return abs(wrapPi(th - sun)) < 1.7 ? th : sun - dir * 1.25;
}

/** thGoal: Zielpunkt. grob: Nur der Abstieg wird darauf gerichtet. Wo Schirm und Triebwerk zusammenarbeiten, spart das rund 400 m/s, denn für die Punktlandung muss früh gebremst werden. */
export function* land(f, thGoal = null, { grob = false } = {}) {
  const c = f.craft, b = c.body, ctl = f.ctl;
  if (b.gas || b.star) return 'Hier gibt es keinen Boden';
  if (c.landed) return 'Wir stehen bereits';
  const dense = b.atmo && b.atmo.rho0 > 0.6;
  if (dense) return yield* landChute(f, thGoal);
  if (festVoran(c)) return 'Feststofftriebwerke lassen sich nicht drosseln, damit setze ich nicht auf. Erst zünden oder abwerfen';
  if (!(yield* ready(f))) return 'Kein Triebwerk mit Treibstoff';
  const g = b.mu / b.R ** 2;
  if (thrustNow(c).F / (c.mass * g) < 1.25) return 'Schub reicht nicht für eine Landung';
  let o = c.orbit(f.ut);
  if (o.a < 0 || o.ra > b.soi) { const e = yield* capture(f); if (e) return e; o = c.orbit(f.ut); }
  // Erst auf eine niedrige Bahn, falls wir weit draußen kreisen
  if (o.rp > b.R + b.safeAlt && o.ra > b.R + b.lowOrbit * 2.2) {
    say(f, 'Senke die Umlaufbahn');
    const n = planRadius(b, o, o.e > 0.02 ? o.nextAp(f.ut) : f.ut + 60, b.R + b.lowOrbit);
    nodeFrom(f, n); let e = yield* burnNode(f, { quiet: true }); if (e) return e;
    o = c.orbit(f.ut); nodeFrom(f, planCirc(b, o, f.ut, 'pe')); e = yield* burnNode(f, { quiet: true }); if (e) return e;
    o = c.orbit(f.ut);
  }
  if (o.rp > b.R + b.safeAlt * 0.6) {
    say(f, thGoal === null ? 'Suche einen Landeplatz' : 'Berechne Anflug auf den Zielpunkt'); yield* idle(f, 0.1);
    const rpW = b.R * (b.R < 2e4 ? 0.5 : b.atmo ? 0.9 : 0.74);
    let tb = f.ut + 70, fc = forecast(c, o, tb, rpW); if (!fc) return 'Landung nicht berechenbar';
    const goal = thGoal ?? flatRegion(b, daylight(b, fc.th, o.dir, tb));
    for (let i = 0; i < 6; i++) {
      let d = wrapPi(goal - fc.th) * o.dir; if (i === 0 && d < 0) d += PI * 2;
      if (abs(d) * b.R < 20) break;
      tb += d / (2 * PI) * o.T; if (tb < f.ut + 40) tb += o.T;
      yield; fc = forecast(c, o, tb, rpW); if (!fc) return 'Landung nicht berechenbar';
    }
    nodeFrom(f, fc.n); let e = yield* burnNode(f, { text: 'Leite den Abstieg ein' }); if (e) return e;
    const tn = yield* trimLanding(c, f.ut, goal);
    if (tn) { nodeFrom(f, tn); e = yield* burnNode(f, { quiet: true }); if (e) return e; }
  }
  if (grob) thGoal = null;
  c.legsOut = true; for (const h of c.chutes) if (b.atmo && h.chute === 0) h.chute = 1;
  ctl.sas = 'retro'; ctl.throttle = 0;
  say(f, 'Im Abstieg');
  let k = 0, bk = null, on = false; const dir = c.orbit(f.ut).dir;
  // Bis kurz vor die Bremszündung vorspulen
  while (!f.phys && c.vv > 0) { const t = c.orbit(f.ut).nextAp(f.ut); f.warpTo(t + 1); while (f.warpEnd) yield; }
  while (true) {
    const h = c.alt - surface(b, c.th);
    if (k++ % 6 === 0) {
      bk = brake(c, c);
      if (!bk) { ctl.throttle = 0; if (!(yield* ready(f))) return 'Treibstoff alle im Anflug'; continue; }
      const weit = thGoal === null ? null : wrapPi(bk.th - thGoal) * dir * b.R; // so weit käme das Schiff hinter dem Ziel zum Stehen
      if (!on && (bk.agl < 90 || weit !== null && weit > 0 && weit < 2000 && bk.agl < 2500)) { on = true; f.stopWarp(); say(f, 'Bremsschub'); }
      if (on) ctl.throttle = clamp(0.92 + (weit === null || abs(weit) > 5000 ? (90 - bk.agl) / 240 : max(weit / 300, (90 - bk.agl) / (bk.agl < 90 ? 240 : 60))), 0, 1);
      if (!on) { const m = bk.agl; f.warp = f.phys ? (m > 1500 ? 4 : m > 600 ? 2 : 1) : m > 9000 ? 50 : m > 3000 ? 10 : 5; }
    }
    // Schwache Triebwerke bremsen minutenlang fast senkrecht. Die Zeit genügt, um sich leicht geneigt zum Ziel zu versetzen.
    const dx = thGoal === null ? 0 : wrapPi(thGoal - c.th) * b.R;
    if (on && abs(dx) > 300 && abs(dx) < 8000 && h > 260 && c.speed < 160 && c.vv < -8 && abs(c.vh) < 45 && g > 0.45) aimAt(f, c.th + clamp((clamp(dx * 0.02, -32, 32) - c.vh) * 0.04, -0.25, 0.25)); else ctl.sas = 'retro';
    if (h < 25 || (c.speed < (g < 0.45 ? 5 : 14) && h < 260) || (c.vv > -3 && c.vh < 14 && h < 400 && on)) break;
    if (on && c.vv > -1 && c.vh < 6) break;
    if (c.contacts) break;
    yield;
  }
  f.stopWarp();
  return yield* touchdown(f, thGoal);
}

/** Letzte Meter: flache Stelle suchen, seitlich versetzen, sanft aufsetzen. */
function* touchdown(f, thGoal) {
  const c = f.craft, b = c.body, ctl = f.ctl;
  say(f, 'Setze auf'); c.legsOut = true;
  let spot = null, k = 0, side = false;
  if (thGoal !== null && abs(wrapPi(thGoal - c.th)) * b.R < 400) spot = flatSpot(b, thGoal, 130);
  for (let i = 0; i < 60 * 400; i++) {
    if (c.landed) break;
    const r = c.r, g = b.mu / (r * r), h = c.agl;
    if (!spot || (k++ % 60 === 0 && h > 45 && thGoal === null)) spot = flatSpot(b, c.th + c.vh * 3 / b.R, clamp(h * 1.1, 14, 200));
    const { F } = thrustNow(c);
    if (!F) { ctl.throttle = 0; if (!(yield* ready(f))) { ctl.sas = 'oben'; for (const q of c.chutes) if (q.chute === 0) q.chute = 1; return 'Treibstoff alle kurz vor dem Aufsetzen'; } continue; }
    const amax = F / c.mass, dx = wrapPi(spot - c.th) * b.R, haengt = c.chutes.some((q) => q.chute > 1 && q.chute < 4 && q.dep > 0.1), net = max(0.05, amax - g), feather = g < 0.45;
    let vhW = feather ? clamp(dx * 0.03, -4, 4) : clamp(dx * clamp(net / 9, 0.05, 0.16), -14, 14);
    if (!feather) { const vmax = 0.6 * sqrt(0.6 * g * abs(dx)) + 0.3; vhW = clamp(vhW, -vmax, vmax); if (haengt) vhW = clamp(dx * 0.04, -3, 3); } // nur so schnell zur Seite, wie es sich geneigt wieder abbremsen lässt
    let vd = -clamp(min(0.16 * h + 0.7, 0.62 * sqrt(2 * net * max(h - 1, 0)) + 0.7), 0.7, 40);
    if (!feather && h < 14 && (abs(c.vh) > 1.5 || abs(c.tilt) > 0.2)) vd = max(vd, -0.4); // erst aufrichten, dann aufsetzen
    if (abs(dx) > 7 && h < 40) {
      // Seitlich versetzen, dabei über das Gelände voraus hinwegsteigen
      let top = -1e9; const here = surface(b, c.th);
      for (let j = 0; j <= 6; j++) top = max(top, surface(b, c.th + sign(dx) * min(abs(dx), j * 11) / b.R));
      const free = h + here - top;
      if (free < 16) vd = clamp((17 - free) * 0.35, -0.5, min(5, net * 2)); if (free < 7 && !feather) vhW = clamp(vhW, -1.5, 1.5);
    }
    const aH = clamp((vhW - c.vh) * 0.7, -net * 0.5, net * 0.5), aV = clamp((vd - c.vv) * 1.4, -g, net * 0.95) + g;
    if (feather) {
      // Fast schwerelos: Schub nur in kurzen Stößen in die nötige Richtung, dazwischen fallen lassen
      const upright = 2.4 * sqrt(1.2 / c.turnRate(0, 0)) + 2; // Zeit, um sich wieder aufzurichten
      side = abs(vhW - c.vh) > (side ? 0.12 : 0.5) && h > 5 && (c.vv > -0.2 || h / -c.vv > upright);
      const need = hypot(aH, aV), up = aV > g * 1.6;
      aimAt(f, c.th + (side ? clamp(atan2(aH, max(aV, 0.05)), -1.25, 1.25) : 0));
      ctl.throttle = (side || up) && offBy(f) < 0.25 ? clamp(need / amax, 0.01, 0.6) : 0;
      f.warp = h > 30 && !side ? 10 : h > 6 ? 4 : 2;
    } else {
      const schraeg = haengt ? 0.12 : 0.38, tilt = clamp(atan2(aH, max(aV, g * 0.55)), -schraeg, schraeg); // der Schirm hält die Rakete aufrecht, sie dreht sich darunter nur träge
      aimAt(f, c.th + (h < 3 ? clamp(tilt, -0.05, 0.05) : tilt));
      ctl.throttle = clamp(aV * c.mass / (F * max(0.5, cos(c.tilt))), 0, 1);
    }
    if (c.contacts > 0 && abs(c.vv) < 2) { ctl.throttle = 0; ctl.sas = 'oben'; for (let j = 0; j < (feather ? 60 * 90 : 60 * 14) && !c.landed; j++) { if (abs(c.tilt) > 0.7) ctl.sas = 'aus'; if (c.contacts) f.warp = 1; yield; } break; }
    yield;
  }
  f.stopWarp(); ctl.throttle = 0; ctl.sas = 'halten'; ctl.hold = null;
  if (abs(c.tilt) > 0.9) return 'Umgekippt. Technisch gesehen sind wir gelandet.';
}

/** Senkrecht hinauf, kurz staunen, am Schirm wieder herunter. Für kleine Raketen ohne Umlaufbahn-Ehrgeiz. */
export function* hop(f) {
  const c = f.craft, b = c.body, ctl = f.ctl, want = b.atmo ? b.atmo.h * 1.55 : 6e3;
  if (!(yield* ready(f))) return 'Kein Triebwerk mit Treibstoff';
  ctl.sas = 'oben'; ctl.throttle = 1; say(f, 'Senkrecht nach oben');
  while (c.orbit(f.ut).ra - b.R < want) { shed(f); if (!thrustNow(c).F && !(yield* ready(f))) break; f.warp = c.alt > 2500 ? 2 : 1; yield; }
  ctl.throttle = 0; say(f, 'Brennschluss, wir steigen weiter');
  while (c.vv > 0 && !c.landed) { ctl.sas = 'oben'; if (f.phys) f.warp = 4; else { const t = c.orbit(f.ut).nextAp(f.ut); if (t > f.ut + 1) f.warpTo(t + 1); } yield; }
  f.stopWarp(); say(f, 'Scheitelpunkt. Ab jetzt geht es abwärts');
  if (b.atmo?.rho0 > 0.6) return yield* landChute(f);
  return yield* land(f);
}

/** Der Heimweg streift das Schwerefeld eines Mondes: erst vorbeifliegen, dann den Eintritt neu ausrichten. */
function* passBy(f, b) {
  const c = f.craft; let dodged = 0; say(f, `Fliege ${an(c.ev.body.id)} vorbei`); f.warpTo(c.ev.t + 1); while (c.body === b && f.warpEnd) yield;
  while (c.body !== b) { if (f.phys) return 'Unerwartet in Bodennähe'; if (!c.rail) { yield; continue; } const m = c.body; if (c.ev.type !== 'aus') { if (dodged++ > 1) return 'Die Bahn führt in den Mond'; const e = yield* trimPe(f, m.R + 30e3); if (e) return e; yield; continue; } f.warpTo(c.ev.t + 1); while (c.body === m && f.warpEnd) yield; }
  f.stopWarp(); yield; if (b.id === 'erde' && c.live.some((e) => e.d.eng && c.hasFuel(e))) return yield* trimPe(f, b.R + ENTRY_ALT);
}

/** Wo käme die Kapsel am Schirm herunter, wenn der Bremsschub bei tb beginnt? */
function drift(c, o, tb, rp) {
  const b = c.body, n = planRadius(b, o, tb, rp), s = o.at(tb), v = fromNode(s, n), p = fall(c, new Orbit(b.mu, s.x, s.y, s.vx + v.dvx, s.vy + v.dvy, tb), tb), e = p.at(p.n);
  return { n, th: atan2(e.y, e.x) };
}

/** Schneller als so viele m/s soll keine Kapsel in die Erdatmosphäre eintauchen */
const HOT = 5600;
/** Landung in dichter Luft: Bremsschub, Ballast abwerfen, Hitzeschild voran, Schirm. thGoal: ungefähres Ziel, gesteuert wird nur über den Zeitpunkt des Bremsschubs. */
export function* landChute(f, thGoal = null) {
  const c = f.craft, b = c.body, ctl = f.ctl;
  let o = c.orbit(f.ut);
  if ((o.a < 0 || o.ra > b.soi) && c.vv > 0) { const e = yield* capture(f); if (e) return e; o = c.orbit(f.ut); } // auf dem Weg hinaus: erst einfangen, sonst kommt der Eintritt nie
  if (b.id === 'erde' && !c.chutes.length && !c.legs.length) say(f, 'Kein Fallschirm an Bord. Das wird interessant.');
  if (o.a > 0 && o.rp > b.R + b.atmo.h * 0.62) {
    if (!c.live.some((e) => e.d.eng && c.hasFuel(e))) return 'Kein Treibstoff zum Abbremsen';
    say(f, 'Bereite den Bremsschub vor');
    const rpW = b.R + b.atmo.h * 0.4; let n = planRadius(b, o, o.e > 0.1 ? o.nextAp(f.ut) : f.ut + 50, rpW);
    if (thGoal !== null && o.ra < b.soi) {
      say(f, 'Berechne Anflug auf das Zielgebiet'); let tb = f.ut + 70, fc = drift(c, o, tb, rpW);
      for (let i = 0; i < 9; i++) { let d = wrapPi(thGoal - fc.th) * o.dir; if (i === 0 && d < 0) d += PI * 2; if (abs(d) * b.R < 40) break; tb += d / (2 * PI) * o.T; if (tb < f.ut + 40) tb += o.T; yield; fc = drift(c, o, tb, rpW); }
      n = fc.n;
    }
    nodeFrom(f, n); const e = yield* burnNode(f, { text: 'Bremsschub' }); if (e && c.orbit(f.ut).rp > b.R + b.atmo.h * 0.7) return e;
  }
  ctl.sas = 'retro'; c.legsOut = false;
  while (!f.phys) {
    if (c.rail && c.ev?.type === 'ein') { const e = yield* passBy(f, b); if (e) return e; ctl.sas = 'retro'; continue; }
    say(f, 'Falle Richtung Atmosphäre'); if (!c.rail) { yield; continue; } const t = c.ev?.t; if (!Number.isFinite(t)) return 'Die Bahn verfehlt die Atmosphäre'; 
    // Zu schnell für den Hitzeschild? Dann mit dem restlichen Treibstoff bremsen, solange das Triebwerk noch dran ist
    const v = Math.hypot(...((q) => [q.vx, q.vy])(c.rail.at(t))), F = thrustNow(c).F, tb = b.id === 'erde' && v > HOT && F && c.live.some((q) => q.d.eng && c.hasFuel(q)) ? (v - HOT) * c.mass / F : 0;
    f.warpTo(t - 6 - tb * 1.15); while (f.warpEnd) yield;
    if (tb) { say(f, 'Bremse vor der Atmosphäre'); ctl.sas = 'retro'; for (let i = 0; i < 400 && Math.abs(wrapPi(Math.atan2(-c.vy, -c.vx) - c.dir)) > 0.08; i++) yield; ctl.throttle = 1; while (c.speed > HOT && c.burning(1) && c.alt > b.atmo.h * 0.75) yield; ctl.throttle = 0; yield; if (!f.phys) continue; }
    break; }
  // Alles abwerfen, was nicht zur Kapsel gehört, sofern die Kapsel allein zurechtkommt
  if (b.id === 'erde' && c.chutes.some((h) => h.seg === 0)) while (c.segs.length > 1) { say(f, 'Werfe das Servicemodul ab'); const pl = c.plan(); if (pl?.type !== 'trennen') { if (pl?.type === 'zuenden') { const lv = c.segs.filter((s) => s.leaf && s.depth > 0); if (!lv.length) break; const deep = max(...lv.map((s) => s.depth)); f.dropSegs(lv.filter((s) => s.depth === deep)); } else break; } else f.stage(); yield* idle(f, 0.5); }
  ctl.sas = 'retro'; ctl.throttle = 0; say(f, c.chutes.some((q) => q.chute === 1) ? 'Fallschirm ist scharf' : 'Wiedereintritt');
  while (!c.landed) {
    const h = c.alt - surface(b, c.th);
    if (h < 11e3 && c.vv < 0) for (const q of c.chutes) if (q.chute === 0) { q.chute = 1; say(f, 'Fallschirm ist scharf'); }
    if (c.chutes.some((q) => q.chute >= 2)) { ctl.sas = 'oben'; say(f, c.chutes.some((q) => q.chute > 2) ? 'Schweben am Fallschirm' : 'Fallschirm halb offen'); } else ctl.sas = 'retro';
    if (h < 400 && !c.legsOut && c.legs.length) c.legsOut = true;
    f.warp = f.phys ? (h < 60 ? 1 : c.chutes.some((q) => q.chute === 3 && q.dep > 0.95) ? 10 : c.chutes.some((q) => q.chute === 2) ? (h > 2500 ? 10 : 4) : c.heat > 900 ? 2 : c.speed < 260 && h > 2500 ? 50 : 4) : 10;
    if (!c.chutes.length && c.legs.length && thrustNow(c).F && h < 1500) { const bk = brake(c, c); if (bk && bk.agl < 80) { f.stopWarp(); ctl.sas = 'retro'; ctl.throttle = 1; while (c.vv < -12 && !c.contacts) yield; return yield* touchdown(f, null); } }
    yield;
  }
  f.stopWarp(); ctl.sas = 'halten';
}

/** Heimflug: vom Trabanten oder Nachbarplaneten zur Erde, direkt in den Wiedereintritt. */
export function* goHome(f, { orbit = false } = {}) {
  const c = f.craft, E = BODIES.erde; let e;
  if (c.landed) { e = yield* ascend(f); if (e) return e; }
  if (c.body === E) return orbit ? undefined : yield* landChute(f);
  for (let hop = 0; hop < 4 && c.body !== E; hop++) {
    const b = c.body, o = c.orbit(f.ut);
    if (o.a < 0 || o.ra > b.soi) { e = yield* capture(f); if (e) return e; }
    const rpE = E.R + (orbit ? E.lowOrbit : ENTRY_ALT);
    if (b.par === E) {
      say(f, 'Berechne den Heimweg'); yield* idle(f, 0.1);
      const p = planParent(b, c.orbit(f.ut), f.ut, rpE); if (!p || p.q > 0.2) return 'Kein Heimweg gefunden';
      nodeFrom(f, p.node); e = yield* burnNode(f, { text: 'Heimwärts' }); if (e) return e;
      e = yield* toParent(f, E, rpE); if (e) return e;
    } else if (b.par === E.par) {
      say(f, 'Suche das Startfenster zur Erde'); yield* idle(f, 0.1);
      const p = planSibling(b, c.orbit(f.ut), f.ut, E, rpE, { aero: !orbit }); if (!p || p.q > 9) return 'Kein Heimweg gefunden';
      nodeFrom(f, p.node); e = yield* burnNode(f, { text: 'Heimwärts' }); if (e) return e;
      e = yield* travel(f, E, rpE, p.aim?.t); if (e) return e;
      e = yield* trimPe(f, rpE); if (e) return e;
    } else {
      e = yield* leaveMoon(f, E); if (e) return e;
    }
  }
  if (orbit) return yield* capture(f);
  return yield* landChute(f);
}
export const ENTRY_ALT = 13e3;

function* toParent(f, P, rp) {
  const c = f.craft;
  while (c.body !== P) { if (!c.rail) { yield; if (f.phys) return 'Unerwartet in Bodennähe'; continue; } if (c.ev.type !== 'aus') return 'Die Bahn verlässt den Mond nicht'; say(f, 'Unterwegs'); f.warpTo(c.ev.t + 1); const b = c.body; while (c.body === b && f.warpEnd) yield; f.stopWarp(); }
  return yield* trimPe(f, rp);
}

/** Höchster Bahntiefpunkt, bei dem die Kapsel allein sicher in der Atmosphäre bleibt. Schnelle Ankünfte müssen tiefer eintauchen. */
function entryRadius(c, o) {
  const b = c.body, v = c.clone();
  if (v.segs.length > 1 && v.chutes.some((h) => h.seg === 0)) { for (const s of v.segs) if (s.depth === 1) v.cutAt(s.dec); v.rebuild(); v.compact((p) => p.seg >= 0); }
  const cd = 0.5 * v.cdaB / v.mass, e0 = o.a > 0 ? -b.mu / (2 * o.a) : b.mu / (2 * -o.a);
  const stays = (alt) => {
    // Durchflug ab der Atmosphärengrenze nachrechnen
    const rp = b.R + alt, r0 = b.R + b.atmo.h, v0 = sqrt(2 * (e0 + b.mu / r0)), vp = sqrt(2 * (e0 + b.mu / rp)), vt = rp * vp / r0;
    let x = r0, y = 0, vx = -sqrt(max(0, v0 * v0 - vt * vt)), vy = vt; const dt = 0.1;
    for (let i = 0; i < 6000; i++) {
      const r = hypot(x, y), k = cd * density(b, r - b.R) * hypot(vx, vy), g = b.mu / r ** 3;
      vx -= (k * vx + g * x) * dt; vy -= (k * vy + g * y) * dt; x += vx * dt; y += vy * dt;
      if (r < b.R + 5e3) return true;
      if (r > r0 + 10) { const e = (vx * vx + vy * vy) / 2 - b.mu / r; return e < 0 && b.mu / -e < b.R * 2.3; }
    }
    return true;
  };
  let lo = 2e3, hi = ENTRY_ALT;
  if (stays(hi)) return b.R + hi;
  for (let i = 0; i < 10; i++) { const m = (lo + hi) / 2; if (stays(m)) lo = m; else hi = m; }
  return b.R + lo - 500;
}

/** Periapsis nach dem Wechsel der Einflusssphäre genau einstellen. */
function* trimPe(f, rp) {
  const c = f.craft, o = c.orbit(f.ut), b = c.body;
  if (rp - b.R <= ENTRY_ALT) rp = entryRadius(c, o);
  if (abs(o.rp - rp) < 300) return;
  const left = (o.nextPe(f.ut) ?? f.ut + 4000) - f.ut, p = planCorrection(b, o, f.ut + min(90, left * 0.1), b, rp);
  if (p && nodeDv(p.node) > 0.04) { say(f, 'Kurskorrektur'); nodeFrom(f, p.node); return yield* burnNode(f, { quiet: true }); }
}

/** Von einem Mond aus (Ganymed, Titan …) direkt auf Sonnenbahn Richtung Erde. */
function* leaveMoon(f, E) {
  const c = f.craft, b = c.body, P = b.par;
  say(f, `Verlasse ${den(b.id)}`); yield* idle(f, 0.1);
  const p = planMoonEscape(b, c.orbit(f.ut), f.ut, E); if (!p) return 'Kein Fluchtweg gefunden';
  nodeFrom(f, p.node); let e = yield* burnNode(f, { text: `Flucht aus dem System ${des(P.id)}` }); if (e) return e;
  while (c.body !== P.par) { if (!c.rail) { yield; if (f.phys) return 'Unerwartet in Bodennähe'; continue; } if (c.ev.type === 'boden') return 'Bahn führt in den Planeten'; if (c.ev.type === 'nix' && !Number.isFinite(c.ev.t)) return 'Noch gefangen: Es fehlt Schub für die Flucht'; say(f, 'Unterwegs'); f.warpTo(c.ev.t + 1); const q = c.body; while (c.body === q && f.warpEnd) yield; f.stopWarp(); }
  const rp = E.R + ENTRY_ALT;
  e = yield* cruiseHome(f, E, rp); if (e) return e;
  e = yield* travel(f, E, rp, f.arrive); if (e) return e;
  return yield* trimPe(f, rp);
}

function* cruiseHome(f, E, rp) {
  const c = f.craft; say(f, 'Berechne die Reise zur Erde'); yield* idle(f, 0.1);
  const p = planLambertTo(c.body, c.orbit(f.ut), f.ut, E, rp); if (!p) return 'Kein Weg zur Erde gefunden';
  f.arrive = p.aim?.t;
  nodeFrom(f, p.node); return yield* burnNode(f, { text: 'Kurs Erde' });
}

export { burnTime };
