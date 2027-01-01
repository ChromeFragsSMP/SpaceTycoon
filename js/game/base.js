// Basen: Bauen, Stromhaushalt, Produktion, Ereignisse. Rechnet in Tagen und Tonnen.
import { MODULES, GRID_X, GRID_Y, EAT } from '../data/modules.js';
import { BODIES, biomeId, addSite } from '../data/bodies.js';
import { SAMPLES_OF } from '../data/samples.js';
import { AUSBAU } from '../data/anreize.js';
import { schub } from '../data/wirtschaft.js';
import { wayTo } from '../data/techs.js';
import { DAY, clamp, wrapPi } from '../core/util.js';

export const key = (x, y) => x + ',' + y;
export const at = (b, x, y) => b.grid[key(x, y)] ?? null;
export const cells = (b) => Object.entries(b.grid).map(([k, m]) => { const [x, y] = k.split(',').map(Number); return { x, y, k, ...m, d: MODULES[m.m], ref: m }; });

export function makeBase(S, body, th, name) {
  addSite(body.id, th, 130, 120);
  const b = {
    id: 'b' + S.seq++, name, body: body.id, th, ut: S.ut, crew: [], samples: [],
    grid: { [key(0, 0)]: { m: 'zentrale', t: 0 } },
    res: { material: 6, vorrat: 0.8, wasser: 0.5, erz: 0, treibstoff: 0 },
    known: 0, trip: null, orders: [], storm: 0, ev: S.ut + 20 * DAY, log: [],
  };
  S.bases.push(b);
  return b;
}

export const biomeOf = (b) => BODIES[b.body].biomes[biomeId(BODIES[b.body], b.th)];
export const iceOf = (b) => biomeOf(b).ice ?? 0;
export const sunOf = (b) => BODIES[b.body].sun ?? 1;
/** Lagerplatz je Rohstoff in Tonnen. Lieferungen dürfen darüber hinausgehen, die eigene Förderung nicht. */
export const capacity = (b) => cells(b).reduce((s, c) => s + (c.t <= 0 ? c.d.store ?? 0 : 0), 0);
/** Freier Landeplatz neben der Basis, für jedes weitere Schiff ein Stück weiter außen */
export function landingSpot(S, b) { const R = BODIES[b.body].R, k = S.ships.filter((s) => s.landed && s.body === b.body && Math.abs(wrapPi(s.landed.th - b.th)) * R < 420).length; return wrapPi(b.th + (100 + 34 * k) / R); }
/** Ist diese Person gerade mit dem Rover unterwegs? */
export const away = (b, id) => !!b.trip?.crew.includes(id);
/** Freie Plätze in Basis oder Station. Wer schon im Linienflug sitzt, hat sein Bett sicher. */
export const room = (b) => (b.lvl !== undefined ? 3 * b.lvl : beds(b)) - b.crew.length - (b.orders ?? []).reduce((s, o) => s + (o.crew?.length ?? 0), 0);
export const beds = (b) => cells(b).reduce((s, c) => s + (c.t <= 0 ? c.d.beds ?? 0 : 0), 0);

/** Darf das Modul an diese Stelle? Liefert null oder den Grund dagegen. */
export function why(S, b, id, x, y) {
  const m = MODULES[id];
  if (Math.abs(x) > GRID_X || y < 0 || y > GRID_Y) return 'Außerhalb des Baugeländes';
  if (at(b, x, y)) return 'Hier steht schon etwas';
  if (m.ort === 'oben' && y > 0) return 'Gehört an die Oberfläche';
  if (m.ort === 'unten' && y === 0) return 'Gehört unter die Erde';
  if (m.tech && !S.tech.includes(m.tech) && !S.sandbox) return 'Technik fehlt';
  if (m.only && !m.only.includes(b.body)) return 'Hier lohnt es sich nicht';
  if (m.ice && iceOf(b) <= 0) return 'Hier gibt es kein Eis';
  if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(b, x + dx, y + dy))) return 'Braucht Anschluss an ein Nachbarmodul';
  if (b.res.material < m.mat) return `Es fehlen ${(m.mat - b.res.material).toFixed(1).replace('.', ',')} t Baumaterial`;
  if (S.money < m.cost) return 'Das Budget reicht nicht';
  return null;
}

export function build(S, b, id, x, y) {
  const e = why(S, b, id, x, y); if (e) return e;
  const m = MODULES[id];
  b.res.material -= m.mat; S.money -= m.cost; S.stats.ausgegeben += m.cost;
  b.grid[key(x, y)] = { m: id, t: m.days };
  return null;
}

/** Gebiete eines Himmelskörpers, in denen sich ein Eisbohrer lohnt */
export const eisorte = (id) => Object.values(BODIES[id].biomes ?? {}).filter((z) => z.ice > 0).map((z) => z.name);
/** Stehen nach dem Abriss noch genug Betten für alle Bewohner? */
export const bedsNeeded = (b, x, y) => { const c = at(b, x, y); return !!c && c.t <= 0 && !!MODULES[c.m].beds && room(b) < MODULES[c.m].beds; };
/** Geht der Abriss, ohne dass jemand sein Bett oder ein Modul den Anschluss verliert? */
export function canRemove(b, x, y) {
  const c = at(b, x, y); if (!c || MODULES[c.m].fix || bedsNeeded(b, x, y)) return false;
  const seen = new Set([key(0, 0)]), q = [[0, 0]];
  while (q.length) { const [a, d] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(a + dx, d + dy); if (b.grid[k] && !seen.has(k) && k !== key(x, y)) { seen.add(k); q.push([a + dx, d + dy]); } } }
  return seen.size === Object.keys(b.grid).length - 1;
}
export function remove(b, x, y) {
  if (!canRemove(b, x, y)) return false;
  const m = MODULES[at(b, x, y).m]; delete b.grid[key(x, y)];
  b.res.material += m.mat * 0.6;
  return true;
}

/** Module, deren Leistung sich mit der Stückzahl verdoppelt */
export const leistet = (d) => !d.fix && !!(d.make || d.money || d.fp || d.kw > 0);
/** Das nächste noch gesperrte Modul für diese Basis: jenes, dem am wenigsten Forschung fehlt. kosten: FP bis dahin, samt Voraussetzungen. anteil: wie viel davon schon auf dem Konto liegt. */
export function vorschau(S, b) {
  const l = Object.values(MODULES).filter((m) => m.tech && !S.tech.includes(m.tech) && (!m.only || m.only.includes(b.body)) && (!m.ice || iceOf(b) > 0)).map((m) => { const weg = wayTo(S, [m.tech]); return { id: m.id, weg, kosten: weg.reduce((s, t) => s + t.cost, 0) }; }).sort((x, y) => x.kosten - y.kosten)[0];
  return l ? { ...l, anteil: Math.min(1, S.fp / l.kosten), fehlt: Math.max(0, l.kosten - Math.floor(S.fp)) } : null;
}
/** Wie viele fertige Module dieser Sorte stehen in allen Basen, und was fehlt zur nächsten Verdopplung? */
export function ausbau(S, id) {
  const n = (S.bases ?? []).reduce((s, b) => s + Object.values(b.grid).filter((c) => c.m === id && c.t <= 0).length, 0), stufe = AUSBAU.ab.filter((x) => n >= x).length, ziel = AUSBAU.ab[stufe] ?? null, von = stufe ? AUSBAU.ab[stufe - 1] : 0;
  return { n, stufe, mal: leistet(MODULES[id]) ? AUSBAU.mal ** stufe : 1, ziel, rest: ziel === null ? 0 : ziel - n, anteil: ziel === null ? 1 : (n - von) / (ziel - von) };
}

/** Strom, Personal, Tagesbilanz. Grundlage für Anzeige und Simulation. */
export function report(S, b) {
  const list = cells(b).filter((c) => c.t <= 0 && !c.off && !c.kaputt), sun = sunOf(b) * (b.storm > 0 ? 0.3 : 1);
  let gen = 0, use = 0, need = 0, mood = 0; const M = {}, mal = (c) => (M[c.m] ??= ausbau(S, c.m).mal);
  for (const c of list) {
    const kw = c.d.sun ? c.d.kw * sun : c.d.kw;
    if (kw > 0) gen += kw * mal(c); else use -= kw;
    if (c.d.make || c.d.money || c.d.fp) need += 0.5;
    if (c.d.mood) mood = Math.max(mood, c.d.mood);
  }
  const power = use > 0 ? clamp(gen / use, 0, 1) : 1, n = b.crew.length;
  const staff = need > 0 ? clamp(0.25 + 0.75 * n / Math.ceil(need), 0, 1) : 1;
  const ppl = b.crew.map((id) => S.crew.find((p) => p.id === id)).filter(Boolean);
  const tech = ppl.length ? Math.max(...ppl.map((p) => p.skill.technik)) : 1, sci = ppl.length ? Math.max(...ppl.map((p) => p.skill.forschung)) : 1;
  const hungry = n > 0 && b.res.vorrat <= 0.001;
  const work = power * staff * (1 + mood) * (1 + 0.05 * (tech - 1)), eff = work * (hungry ? 0.3 : 1);
  // Mit leerem Magen wird zuerst für Wasser und Essen gearbeitet
  const speed = (c) => (c.m === 'eis' || c.m === 'gewaechs' ? work : eff) * (c.d.ice ? Math.min(iceOf(b), 2.4) : 1);
  const day = { material: 0, vorrat: -n * EAT, wasser: 0, erz: 0, treibstoff: 0 }; let money = 0, fp = 0;
  const pot = potential(b);
  for (const c of list) {
    const k = speed(c);
    for (const [r, v] of Object.entries(c.d.make ?? {})) day[r] += v * k * mal(c);
    for (const [r, v] of Object.entries(c.d.use ?? {})) day[r] -= v * k;
    if (c.d.money) money += c.d.money * schub(S) * mal(c) * eff * (c.d.view ? 0.7 + 0.3 * Math.min(4, BODIES[b.body].mult) : 1);
    if (c.d.fp) fp += c.d.fp * mal(c) * eff * pot * (1 + 0.12 * (sci - 1)) * (list.some((o) => o.m === 'funk') ? 1.2 : 1);
  }
  return { list, mal, gen, use, power, staff, need: Math.ceil(need), eff, speed, day, money, fp, hungry, mood, pot, store: capacity(b), beds: beds(b) };
}

/** Labore holen aus jedem Himmelskörper nur eine begrenzte Menge Wissen. */
export const potential = (b) => { const m = BODIES[b.body].mult, max = 90 * Math.sqrt(m) * m ** 0.5; return clamp(1 - b.known / max, 0.05, 1) * Math.sqrt(m); };

/** Simuliert d Tage. say(text, art) meldet Ereignisse. */
export function step(S, b, d, say) {
  const tech = Math.max(1, ...b.crew.map((id) => S.crew.find((p) => p.id === id)?.skill.technik ?? 1));
  for (const c of cells(b)) if (c.t > 0) { c.ref.t = Math.max(0, c.t - d * (b.crew.length ? 1 + 0.12 * tech : 0.7)); if (c.ref.t === 0) say(`${b.name}: ${c.d.name} ist fertig.`, 'bau'); }
  if (b.storm > 0) b.storm = Math.max(0, b.storm - d);
  if (b.crew.length) for (const c of cells(b)) if (c.kaputt && b.res.material >= 0.5) { c.ref.rep = (c.ref.rep ?? 0) + d * 0.3; if (c.ref.rep >= 1) { b.res.material -= 0.5; delete c.ref.kaputt; delete c.ref.rep; say(`${b.name}: ${c.d.name} ist repariert.`, 'bau'); } }
  const r = report(S, b), cap = r.store;
  const before = b.res.vorrat; b.res.vorrat = Math.max(0, b.res.vorrat - b.crew.length * EAT * d);
  if (before > 0.001 && b.res.vorrat <= 0.001 && b.crew.length) say(`${b.name}: Die Vorräte sind aufgebraucht. Es gibt nur noch Reste und schlechte Laune.`, 'warn');
  // Reihenfolge wie im Betrieb: erst fördern, dann verarbeiten
  for (const id of ['eis', 'mine', 'gewaechs', 'schmelze', 'raffinerie']) for (const c of r.list) {
    if (c.m !== id) continue;
    let k = r.speed(c) * d; const mal = r.mal(c);
    for (const [q, v] of Object.entries(c.d.use ?? {})) k = Math.min(k, b.res[q] / v);
    for (const [q, v] of Object.entries(c.d.make)) k = Math.min(k, Math.max(0, cap - b.res[q]) / (v * mal));
    if (!(k > 0)) continue;
    for (const [q, v] of Object.entries(c.d.use ?? {})) b.res[q] -= v * k;
    for (const [q, v] of Object.entries(c.d.make)) b.res[q] += v * k * mal;
  }
  let money = 0, fp = 0;
  for (const c of r.list) if (c.d.money && (!c.d.use || b.res.vorrat > 0.01)) {
    money += c.d.money * schub(S) * r.mal(c) * r.eff * d * (c.d.view ? 0.7 + 0.3 * Math.min(4, BODIES[b.body].mult) : 1);
    if (c.d.use) b.res.vorrat = Math.max(0, b.res.vorrat - c.d.use.vorrat * d);
  }
  if (r.fp) { fp = r.fp * d; b.known += fp / Math.sqrt(BODIES[b.body].mult); }
  return { money, fp, r };
}

/** Proben, die eine Expedition mitbringt. */
export function forage(b, biome, n, rnd) {
  const list = SAMPLES_OF[b.body].filter((s) => !s.bio || s.bio.includes(biome)), out = [];
  for (let i = 0; i < n; i++) {
    const w = list.map((s) => [0, 6, 2.2, 0.9][s.rar]), sum = w.reduce((a, c) => a + c, 0); let q = rnd() * sum, k = 0;
    while (q > w[k] && k < list.length - 1) q -= w[k++];
    out.push(list[k].id);
  }
  return out;
}
