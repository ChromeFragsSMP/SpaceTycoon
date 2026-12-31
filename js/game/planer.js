// KONRADs Konstruktionsbüro: sucht zu einem Ziel die günstigste Rakete aus den erforschten Teilen.
// Erst rechnet er alle sinnvollen Stufenfolgen mit der Raketengleichung durch, dann müssen die besten auf Probeflug.
import { PARTS } from '../data/parts.js';
import { BODIES, LAUNCH_THETA, density, pressure } from '../data/bodies.js';
import { PRESETS, stack } from '../data/presets.js';
import { hasPart } from '../data/techs.js';
import { Craft } from '../sim/craft.js';
import { Flight } from '../sim/flight.js';
import { Vessel, analyze, designCost } from '../sim/vessel.js';
import { ascend, goHome, hop } from '../sim/autopilot.js';
import { G0 } from '../core/util.js';
import { hits, isWhole } from './assembly.js';
import { needs, TO_ORBIT } from './reach.js';
import { dropLoad, leg, reserve, returns, trial } from './reise.js';

const { log, max, min } = Math, g0 = 9.81;
const M_TANKS = [['tm2'], ['tm4'], ['tm4', 'tm2'], ['tm8'], ['tm8', 'tm2'], ['tm8', 'tm4'], ['tm8', 'tm8'], ['tm8', 'tm8', 'tm4'], ['tm8', 'tm8', 'tm8']], L_TANKS = [['tl4'], ['tl8'], ['tl8', 'tl4'], ['tl8', 'tl8'], ['tl8', 'tl8', 'tl4'], ['tl8', 'tl8', 'tl8'], ['tl8', 'tl8', 'tl8', 'tl8']];
const force = (e, p) => max(e.fv * 0.03, e.fv - (e.fv - e.fs) * p), wet = (id) => PARTS[id].m + (PARTS[id].fuel ?? 0) + (PARTS[id].lm ?? 0), sum = (l, f) => l.reduce((s, x) => s + f(x), 0);

/** Unbemannte Fracht bleibt am Ziel, alles andere soll wieder heimkommen. */
export const roundTrip = (job) => !job.load || job.seats > 0;

/** Kopf der Rakete, von unten nach oben. seats 0 heißt unbemannt, load ist eine Nutzlast.
 *  Mit Besatzung sitzt die Fracht unter dem Trennring: Am Ziel wird sie ausgeladen, vor der Erde fällt das leere Modul mit ab. */
function heads(has, { seats, load, far }) {
  if (load && !has(load)) return []; if (load && !seats) return has('fink') ? [{ w: 4, list: [load, 'fink', 'nasem'] }] : [];
  if (load) { const [cap, ring, shield, chute] = seats === 3 ? ['adler', 'dl', 'schildl', 'schirmg'] : ['spatz', 'dm', 'schildm', 'schirm']; return has(cap) ? [{ w: 4, list: [load, ring, ...(far && has(shield) ? [shield] : []), cap, chute] }] : []; }
  if (seats === 3) return has('adler') ? [{ w: 6, ring: 'dl', list: [...(far && has('schildl') ? ['schildl'] : []), 'adler', 'schirmg'] }] : [];
  const cap = seats ? 'spatz' : 'fink'; return has(cap) ? [{ w: 4, ring: 'dm', list: [...(far && has('schildm') ? ['schildm'] : []), cap, 'schirm'] }] : [];
}

/** Alle Stufen, die sich aus einem Triebwerk und einem Satz Tanks bauen lassen */
function blocks(has) {
  const out = [];
  for (const e of ['zephir', 'mistral', 'foehn', 'bora', 'passat', 'orkan', 'polarlicht']) if (has(e)) for (const [w, sets] of [[4, M_TANKS], [6, L_TANKS]]) {
    if (PARTS[e].w > w || w === 6 && ['zephir', 'foehn'].includes(e)) continue;
    for (const set of sets) { const tanks = has('tm8') ? set : set.flatMap((t) => (t === 'tm8' ? ['tm4', 'tm4'] : [t])); if (tanks.every(has)) out.push({ e, w, tanks }); }
  }
  return out;
}

/** Eine Stufe unter eine Last setzen und durchrechnen. above: { m, w } */
function put(b, above, o) {
  const d = PARTS[b.e], wide = b.w > above.w, tanks = wide ? [...b.tanks, 'alm'] : b.tanks, ring = o.ring ? (min(b.w, above.w) > 4 ? 'dl' : 'dm') : null;
  let dry = d.m + sum(tanks, (t) => PARTS[t].m) + (ring ? PARTS[ring].m : 0) + (o.legs ? 2 * PARTS[o.legs].m : 0) + (o.fins ? 2 * PARTS[o.fins].m : 0), fuel = sum(tanks, (t) => PARTS[t].fuel), cost = d.cost + sum(tanks, (t) => PARTS[t].cost) + (ring ? PARTS[ring].cost : 0) + (o.legs ? 2 * PARTS[o.legs].cost : 0) + (o.fins ? 2 * PARTS[o.fins].cost : 0), dv = 0, Fs = d.eng.fs;
  let m = above.m + dry + fuel; const bo = o.boost && PARTS[o.boost];
  if (bo) { // Booster und Kern brennen gleichzeitig, dann fallen die Booster ab
    const extra = 2 * (bo.m + bo.fuel + 2 * PARTS.dr.m + PARTS[o.boost === 'kanone' ? 'nasem' : 'nases'].m), fb = 2 * bo.eng.fv / (bo.eng.iv * G0), fc = d.eng.fv / (d.eng.iv * G0), t = 2 * bo.fuel / fb, used = min(fuel, fc * t); m += extra; cost += 2 * (bo.cost + 2 * PARTS.dr.cost + 0.08); Fs += 2 * bo.eng.fs;
    const all = 2 * bo.fuel + used; dv += (2 * bo.eng.fv + d.eng.fv) / (fb + fc) * log(m / (m - all)); fuel -= used; o = { ...o, m0: m }; m = above.m + dry + fuel;
  }
  dv += d.eng.iv * G0 * log(m / (m - fuel)); return { ...b, tanks, ring, o, dv, m: o.m0 ?? m, w: b.w, twr: Fs / ((o.m0 ?? m) * g0), twrV: d.eng.fv / ((o.m0 ?? m) * g0), cost: cost + above.cost };
}

const legFor = (has, e) => { const h = PARTS[e].h; return h > 3 && has('beinl') ? 'beinl' : has('beins') ? 'beins' : null; };

/** Entwurfszeilen aus den Stufen, die unterste zuerst */
function rowsOf(has, head, stages) {
  const list = [];
  stages.forEach((s, i) => {
    const eng = [], first = [], d = PARTS[s.e], top = i === stages.length - 1, g = s.o.legs;
    if (s.o.fins) eng.push([s.o.fins, 0]);
    if (g) { const onEngine = d.h > (g === 'beinl' ? 5 : 3); if (onEngine) eng.push([g, 1, d.w < s.w ? 0 : 0]); else first.push([g, d.h < PARTS[s.tanks[0]].h || PARTS[s.tanks[0]].h > 3 ? 0 : 1 - PARTS[g].h]); }
    if (s.o.boost) { const big = s.o.boost === 'kanone', H = PARTS[s.tanks[0]].h, dy = big ? 0 : 0; first.push(['dr', 1], ...(H >= 7 ? [['dr', 5]] : []), [s.o.boost, dy, 1], [big ? 'nasem' : 'nases', dy + PARTS[s.o.boost].h, 1]); }
    list.push([s.e, eng]); s.tanks.forEach((t, k) => { const side = k === 0 ? first : [], last = top && k === (s.tanks.at(-1) === 'alm' ? s.tanks.length - 2 : s.tanks.length - 1), h = PARTS[t].h; if (last) side.push(['thermo', h - 1, 0, true]); list.push([t, side]); }); if (s.ring) list.push(s.ring);
  });
  return stack([...list, ...head.list]);
}

/** Auftrag: { to: Körper oder 'raum', land, seats, load }. Liefert nach Preis geordnete Entwürfe, die auf dem Papier genügen.
 *  f: Zuschlag auf den Bedarf, thrust: Zuschlag auf den Schub am Ziel */
function* sketches(has, job, f = 1, thrust = 1) {
  const b = BODIES[job.to], erde = job.to === 'erde', space = job.to === 'raum', n = space ? null : needs(job.to), home = roundTrip(job), lm = job.load ? PARTS[job.load].lm : 0, land = !!job.land && !erde && !space && b.landable, dense = b?.atmo?.rho0 > 0.6, out = [];
  const arrive = space ? 1150 : n.orbit, climbHome = n && n.back !== null ? n.back - n.land : 0, drop = land ? n.land - n.orbit : 0, back = !home || space ? 0 : erde ? 90 : land ? climbHome : max(300, arrive - TO_ORBIT - 150);
  // Ohne die Fracht ist der Heimweg billiger: umgerechnet in das Vermögen, das man mit ihr an Bord bräuchte
  const lighter = (s) => { if (!lm || !back) return back; const ve = PARTS[s.e].eng.iv * G0, dry = s.m * Math.exp(-s.dv / ve); return ve * log(1 + (dry - lm) / dry * (Math.exp(back / ve) - 1)); }, p = land && b.atmo ? pressure(b, density(b, 0)) : 0, gT = b && !space ? b.mu / b.R ** 2 : 0, all = blocks(has), fins = (w) => (w > 4 && has('leitwerk') ? 'leitwerk' : 'flosse'), boosts = [null, 'boeller', ...(has('kanone') ? ['kanone'] : [])];
  const lifts = (s) => s.twr >= 1.3 && s.twr < 3.4, igniteOk = (s, before) => s.twrV >= (before < 1000 ? 1.1 : before < 1700 ? 0.7 : before < 2300 ? 0.42 : 0.22);
  const done = (stages) => { const c = stages[0].cost; out.push({ stages, cost: c, dv: sum(stages, (s) => s.dv) }); };
  for (const hd of heads(has, { ...job, far: !erde && !space })) {
    const load = { m: sum(hd.list, wet), w: hd.w, cost: sum(hd.list, (id) => PARTS[id].cost) };
    for (const t of all) {
      if (t.w < hd.w) continue; const legs = land ? legFor(has, t.e) : null; if (land && !legs) continue; yield;
      const top = put(t, load, { ring: !!hd.ring, legs }), ret = lighter(top), total = (arrive + drop + ret) * f, last = erde || space ? 0 : (drop + ret) * f;
      for (const bo of boosts) { if (land || bo === 'kanone' && t.w < 6) break; const s = put(t, load, { ring: !!hd.ring, fins: fins(t.w), boost: bo }); if (lifts(s) && s.dv >= total && !(bo && (PARTS[s.tanks[0]].h < 4))) done([s]); }
      if (space || top.dv < last) continue;
      if (land) { const F = force(PARTS[t.e].eng, p) * thrust, m1 = top.m; if (dense ? F < 1.25 * gT * m1 : F < 1.7 * gT * m1) continue; }
      const under = (s2, dvUp, up) => { for (const l of all) { if (l.w < s2.w) continue; for (const bo of boosts) { if (bo === 'kanone' && l.w < 6 || bo && PARTS[l.tanks[0]].h < 4) continue; const s = put(l, s2, { ring: true, fins: fins(l.w), boost: bo }); if (!lifts(s) || s.dv + dvUp < total) continue; const below = s.dv + dvUp - top.dv; if (land && below > arrive * 1.02 || !igniteOk(up[0], s.dv) || up[1] && !igniteOk(up[1], s.dv + up[0].dv)) continue; done([s, ...up]); } } };
      under(top, top.dv, [top]);
      if (!erde) for (const m of all) { if (m.w < top.w || ['zephir'].includes(m.e)) continue; const mid = put(m, top, { ring: true }); if (land && mid.dv > arrive - 900) continue; under(mid, mid.dv + top.dv, [mid, top]); }
    }
    for (const o of out) o.head ??= hd;
  }
  return out.sort((a, c) => a.cost - c.cost);
}

/** Flugbereites Schiff auf der Startrampe, ohne den Spielstand anzurühren */
export function padFlight(rows, name, ut, crew = true) { const c = new Craft(rows, name); c.placeOn(BODIES.erde, LAUNCH_THETA); c.crew = crew && c.crewMax ? ['probe'] : []; return new Flight(c, ut); }

/** Hält der Entwurf, was er verspricht? Liefert { ok, spare, why }. */
export function* prove(rows, job, ut) {
  const f = padFlight(rows, 'Probe', ut), c = f.craft, near = job.to === 'raum' || job.to === 'erde';
  if (near) {
    let why = yield* leg(f, job.to === 'raum' ? hop(f) : ascend(f)); const spare = analyze(c).dv; if (!why && job.to === 'erde' && returns(c)) { for (const p of c.live.filter((q) => q.load)) dropLoad(c, p); why = yield* leg(f, goHome(f)); } return { ok: !why && (!returns(c) || !!c.landed), spare, why };
  }
  const oneWay = !returns(c), r = yield* trial(f, BODIES[job.to], { down: !!job.land, base: true }), land = job.land && BODIES[job.to].landable, ok = oneWay ? (land ? r.down : r.there) : land ? r.back : r.orbitBack;
  return { ok, spare: land ? r.spare : r.orbitSpare, why: ok ? null : r.why, r };
}

/** Der ganze Auftrag als Generator. Zwischendurch: { step, n }. Ergebnis: { rows, cost, spare } oder { why }. */
export function* design(S, job, ut = S.ut) {
  const has = (id) => hasPart(S, PARTS[id]); let f = 1, thrust = 1, why = null, tried = 0, best = null; const seen = new Set(), ban = new Set(), type = (s) => s.stages.slice(-2).map((x) => x.e).join();
  for (let round = 0; round < 9; round++) {
    const it = sketches(has, job, f, thrust); let q; for (;;) { q = it.next(); if (q.done) break; yield { step: 'entwurf', n: tried }; }
    const list = q.value; let pick = null, kind = '';
    for (const s of list) { if (ban.has(type(s))) continue; const rows = rowsOf(has, s.head, s.stages), key = rows.map((r) => r.join()).join('|'); if (seen.has(key)) continue; seen.add(key); if (rows.some((a, i) => rows.some((b, j) => j > i && hits(a, b))) || !isWhole(rows)) continue; if (new Vessel(rows).controlled) { pick = rows; kind = type(s); break; } }
    if (!pick) break;
    tried++; const pr = prove(pick, job, ut); let r; for (;;) { r = pr.next(); if (r.done) break; yield { step: 'probe', n: tried, rows: pick }; }
    if (r.value.ok && roundTrip(job) && job.to !== 'raum' && job.to !== 'erde' && r.value.spare < reserve(BODIES[job.to], !!job.land) + 60) { f *= 1.02; best ??= { rows: pick, cost: designCost(pick), spare: r.value.spare, tried }; if (round > 5) return best; continue; } // etwas Luft soll bleiben
    if (r.value.ok) return { rows: pick, cost: designCost(pick), spare: r.value.spare, tried };
    why = r.value.why; if (best) continue; // Eine knappe Lösung gibt es schon: der Reihe nach die nächstteurere probieren, ohne Bauarten auszusortieren
    if (/Schub/.test(why ?? '')) thrust *= 0.8; else if (/verloren|steuerlos|kippte/.test(why ?? '')) ban.add(kind); else f *= /reibstoff|fehlen|fehlt|Reserve/.test(why ?? '') ? 1.045 : 1.015;
  }
  if (best || job.load || job.seats !== 1) return best ?? { why, tried };
  // Nichts Eigenes gefunden: vielleicht schafft es ein Werksentwurf
  for (const p of PRESETS) if (['marsvogel', 'albatros'].includes(p.id) && p.rows.every((r) => has(r[0]))) { tried++; const pr = prove(p.rows, job, ut); let r; for (;;) { r = pr.next(); if (r.done) break; yield { step: 'probe', n: tried, rows: p.rows }; } if (r.value.ok) return { rows: p.rows, cost: designCost(p.rows), spare: r.value.spare, tried, preset: p.name }; }
  return { why, tried };
}
