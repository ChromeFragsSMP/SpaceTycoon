// Eine Mission verbindet die Flugsimulation mit der Agentur: Messungen, Etappen, Fracht, Aussteigen, Bergung.
import { Emitter, DAY, clamp, wrapPi } from '../core/util.js';
import { zufall } from '../core/takt.js';
import { dropLoad, rendezvous, spend } from './reise.js';
import { BODIES, LAUNCH_THETA, biomeId, surface, isWater } from '../data/bodies.js';
import { SAMPLES_OF } from '../data/samples.js';
import { Craft } from '../sim/craft.js';
import { Flight } from '../sim/flight.js';
import { predict } from '../sim/orbit.js';
import { partsValue, designCost } from '../sim/vessel.js';
import { packCraft, unpackCraft } from './state.js';
import { Walker, Rover } from './eva.js';
import { rocksNear, findNear } from './rocks.js';
import { distOf, wanted } from './contracts.js';
import { room, away } from './base.js';
import { am } from '../data/sprache.js';

export const INSTRUMENTS = {
  bericht: { name: 'Bordbericht', fp: 3, crew: true, text: ['Alles sehr beeindruckend. Bitte wenden.', 'Die Aussicht ist außerordentlich. Das Frühstück nicht.', 'Es blinkt nichts, was nicht blinken soll.'] },
  thermo: { name: 'Thermometer', fp: 4 },
  kamera: { name: 'Kamera', fp: 6 },
  spektro: { name: 'Spektrometer', fp: 8 },
};
export const WHERE = { boden: 'am Boden', luft: 'in der Atmosphäre', nah: 'im nahen Weltraum', fern: 'im freien Raum' };

/** Was die Bergung auf der Erde einbringt: am Startplatz 90 % des Materialwerts, ab 270 km Entfernung noch 60 % */
export function salvage(c) { const km = Math.abs(wrapPi(c.landed.th - LAUNCH_THETA)) * c.body.R / 1e3, k = clamp(0.9 - km / 900, 0.6, 0.9); return { km, k, val: partsValue(c.live) * k }; }

export class Mission extends Emitter {
  constructor(game, craft, meta = {}) {
    super();
    const S = game.S;
    this.g = game; this.f = new Flight(craft, S.ut); this.f.pilot = () => Math.max(1, ...(this.f.craft?.crew ?? []).map((id) => game.person(id)?.skill.flug ?? 1));
    this.meta = { id: meta.id ?? 'v' + S.seq++, launch: meta.launch ?? S.ut, cost: meta.cost ?? 0, maxAlt: meta.maxAlt ?? 0, maxV: meta.maxV ?? 0, bodies: meta.bodies ?? [], guests: meta.guests ?? [], hand: meta.hand ?? true, space: !!meta.space, orbit: meta.orbit ?? [], landed: meta.landed ?? [], trip: meta.trip ?? null, trap: meta.trap ?? null }; // trip: laufende Reise, trap: hier käme man nach einer Landung nicht mehr weg
    this.walk = null; this.rover = null; this.t = 0; this.drills = 0; this.docked = null; this.ended = null;
    this.wire();
  }

  /** Neue Rakete auf die Rampe stellen. guests: Auftragsnummern der Gäste an Bord. */
  static launch(game, rows, name, crew = [], guests = [], pad = null) {
    const cost = designCost(rows), c = new Craft(rows, name);
    if (!game.spend(cost, `Bau „${name}“`)) return null;
    c.crew = [...guests.flatMap((g) => Array(game.S.contracts.find((x) => x.id === g)?.goal.n ?? 1).fill('gast:' + g)), ...crew]; // je Gast ein Platz
    for (const id of crew) game.person(id).at = 'flug';
    c.placeOn(BODIES.erde, LAUNCH_THETA);
    const m = new Mission(game, c, { cost, guests }); m.startMass = c.mass; m.pad = pad;
    return m;
  }
  static resume(game, ship) {
    const S = game.S, c = unpackCraft(ship, S.ut), i = S.ships.indexOf(ship); if (i >= 0) S.ships.splice(i, 1);
    const m = new Mission(game, c, { ...ship.meta, id: ship.id }); m.left = ship.left ?? (c.body.id === 'erde' && c.landed && m.meta.maxAlt < 50 ? undefined : c.body.id); if (ship.held) m.held = ship.held; m.drills = ship.drills ?? 0; m.docked = S.stations.find((s) => s.id === ship.docked) ?? null;
    const w = ship.walk; if (w && c.landed && c.crew.includes(w.who)) { m.walk = new Walker(c.body, w.th, w.who); Object.assign(m.walk, { air: w.air, jet: w.jet, face: w.face, pack: c.samples.splice(w.from) }); } return m; // wer draußen war, steht wieder dort
  }

  // ---------- Verdrahtung ----------
  wire() {
    const f = this.f, g = this.g, S = g.S;
    f.on('zeit', () => { if (f.ut > S.ut) g.advance(f.ut - S.ut); this.watch(); });
    f.on('auto-start', () => { this.meta.hand = false; });
    f.on('auto-ende', () => this.checkOrbit());
    f.on('abheben', ({ body }) => { if (this.onPad || !this.left && body.id === 'erde') this.started(); this.left = body.id; this.drills = 0; this.meta.hand = !f.auto; this.docked = null; });
    f.on('weltraum', ({ body }) => { if (body.id === 'erde') this.meta.space = true; });
    f.on('soi', ({ body }) => { if (!this.meta.bodies.includes(body.id)) this.meta.bodies.push(body.id); if (body.id === 'mond') g.milestone('mondnah'); });
    f.on('gelandet', (d) => this.touchdown(d));
    f.on('zerstoert', (d) => this.lost(d));
    f.on('schaden', () => { if (S.stats.starts) this.damaged = true; });
  }

  /** Erst das Abheben zählt als Start, nicht das Rollen zur Rampe. */
  started() { const g = this.g, n = ++g.S.stats.starts; g.award('erstflug'); if (n >= 10) g.award('zehn'); if (n >= 50) g.award('fuenfzig'); if (this.startMass > 200e3) g.award('schwer'); }

  /** Laufende Prüfung von Höhen, Geschwindigkeiten und Bahnen. */
  watch() {
    const c = this.f.craft; if (!c || this.f.over) return;
    if (this.docked && (this.f.thrusting || c.landed || c.body.id !== this.docked.body)) this.docked = null; // wer wegfliegt, hat abgelegt
    const m = this.meta, S = this.g.S;
    if (c.body.id === 'erde') m.maxAlt = Math.max(m.maxAlt, c.alt); else m.maxAlt = Math.max(m.maxAlt, 1e6);
    const v = c.landed ? 0 : c.speed;
    if (v > m.maxV) { m.maxV = v; if (c.body.id === 'erde') this.g.check('tempo', { v }); if (v > 5000) this.g.award('hoechst'); }
    S.stats.hoch = Math.max(S.stats.hoch, c.body.id === 'erde' ? c.alt : 0); S.stats.schnell = Math.max(S.stats.schnell, v); S.stats.fern = Math.max(S.stats.fern, distOf(c.body.id));
    if (!S.done.alt1 && c.body.id === 'erde' && c.alt > 1000) this.g.milestone('alt1');
    if (++this.t % 20 === 0) this.checkOrbit();
  }

  checkOrbit() {
    const c = this.f.craft, m = this.meta; if (!c || c.landed || this.f.over || this.f.thrusting || m.orbit.includes(c.body.id) || !this.stable()) return;
    m.orbit.push(c.body.id); if (c.body.id === 'erde') { this.g.milestone('orbit'); if (this.startMass < 20e3) this.g.award('winzig'); }
    this.emit('orbit', c.body);
  }

  stable() { const c = this.f.craft; if (c.landed) return false; const o = c.orbit(this.f.ut); return o.a > 0 && o.rp > c.body.R + c.body.safeAlt && o.ra < c.body.soi && !c.body.star; }
  /** Bleibt das Schiff ohne Eingriff heil? */
  safe() { const c = this.f.craft; if (c.landed) return true; if (this.f.phys) return false; return !predict(c.body, c, this.f.ut, { patches: 5 }).some((p) => p.end === 'boden'); }

  touchdown({ body, biome, wasser, kippt }) {
    const g = this.g, S = g.S, c = this.f.craft, m = this.meta; this.lastHit = c.touch ?? 0; c.touch = 0; // Tempo der härtesten Berührung, nicht das des letzten Nachfederns
    S.stats.landungen++;
    if (!m.landed.includes(body.id)) m.landed.push(body.id);
    if (body.id !== 'erde') {
      const first = !S.visited[body.id]; S.visited[body.id] ??= this.f.ut;
      if (first) { const fp = Math.round(8 * body.mult); g.learn(fp, `Erste Landung: ${body.name}`); this.emit('erstlandung', { body, fp }); g.news(`Erste Landung: ${body.name}`, 'etappe'); }
      if (body.id === 'mond') { g.milestone('mondnah'); g.milestone('mond'); } if (body.id === 'mars') g.milestone('mars'); if (body.id === 'titan') g.milestone('titan');
      if (body.par?.id === 'jupiter') g.milestone('jupiter'); if (body.id === 'triton' || body.id === 'pluto') g.milestone('rand');
      if (['merkur', 'venus', 'ceres'].every((k) => S.visited[k])) g.milestone('nachbarn');
      const n = Object.keys(S.visited).filter((k) => k !== 'erde').length; if (n >= 5) g.award('fernweh'); if (n >= 16) g.award('grandtour');
      if (m.hand && !kippt) g.award('handarbeit');
    } else if (wasser) g.award('daneben');
    if (this.lastHit > 0 && this.lastHit < 1 && !kippt) g.award('feder');
    if (body.id === 'erde' && m.space && c.crew.length) g.milestone('space');
    this.emit('gelandet', { body, biome, wasser, kippt });
  }

  // ---------- Messen ----------
  where() { const c = this.f.craft, b = c.body; return c.landed ? 'boden' : b.atmo && c.alt < b.atmo.h ? 'luft' : c.alt < Math.max(60e3, b.R * 0.6) ? 'nah' : 'fern'; }
  /** Verfügbare Geräte samt Ertrag an diesem Ort. */
  instruments() {
    const c = this.f.craft, have = new Set(c.live.map((p) => p.d.sci).filter(Boolean)); if (c.crew.length) have.add('bericht');
    const w = this.where(), bio = w === 'boden' ? biomeId(c.body, c.th) : '';
    const ppl = c.crew.map((id) => this.g.person(id)).filter(Boolean), sk = ppl.length ? Math.max(...ppl.map((p) => p.skill.forschung)) : 1;
    return Object.keys(INSTRUMENTS).filter((k) => have.has(k)).map((id) => {
      const key = [c.body.id, w, bio, id].join('.'), done = !!this.g.S.sci[key];
      const fp = Math.max(1, Math.round(INSTRUMENTS[id].fp * c.body.mult * { boden: 1, luft: 0.8, nah: 0.8, fern: 0.5 }[w] * (1 + 0.08 * (sk - 1))));
      return { id, key, done, fp: done ? 0 : fp, where: w, bio, job: wanted(this.g.S, id, c.body.id, w) }; // job: ein Auftrag zahlt dafür, auch wenn der Ort schon bekannt ist
    });
  }
  measure(id) {
    const list = this.instruments().filter((i) => !id || i.id === id); let sum = 0; const jobs = list.filter((i) => i.job).length;
    for (const i of list) {
      const c = this.f.craft; this.g.check('messung', { ins: i.id, body: c.body.id, where: i.where });
      if (i.done) continue;
      this.g.S.sci[i.key] = 1; sum += i.fp; this.g.learn(i.fp, INSTRUMENTS[i.id].name);
    }
    this.emit('messung', { sum, list, jobs }); return sum;
  }
  canDrill() { const c = this.f.craft; return !!c.landed && c.live.some((p) => p.d.drill) && this.drills < 3 && c.samples.length < c.slots && !!SAMPLES_OF[c.body.id]; }
  drill() {
    if (!this.canDrill()) return null; this.drills++;
    const c = this.f.craft, bio = biomeId(c.body, c.th), l = SAMPLES_OF[c.body.id].filter((s) => !s.bio || s.bio.includes(bio));
    const w = l.map((s) => [0, 4, 3, 1.6][s.rar]); let r = zufall() * w.reduce((a, x) => a + x, 0), k = 0; while (r > w[k] && k < l.length - 1) r -= w[k++];
    c.samples.push(l[k].id); this.emit('probe', { s: l[k], n: c.samples.length, max: c.slots }); return l[k];
  }

  // ---------- Aussteigen ----------
  /** Aufrichten braucht zwei Hände: ein Mitglied der Besatzung, draußen oder an Bord. */
  canUpright() { const c = this.f.craft; return this.f.tipped && !isWater(c.body, c.th) && (!!this.walk || c.crew.some((id) => !id.startsWith('gast:'))); }
  upright() { if (!this.canUpright()) return false; const w = this.walk, side = w ? wrapPi(w.th - this.f.craft.th) : 0; if (!this.f.upright()) return false; if (w) w.th = this.f.craft.th + side; return true; }
  canExit() { const c = this.f.craft; return !!c?.landed && !this.walk && c.body.landable && c.crew.some((id) => !id.startsWith('gast:')) && Math.abs(c.tilt) < 2.9 && !isWater(c.body, c.th); }
  exit(id) {
    if (!this.canExit()) return null;
    const c = this.f.craft, who = id ?? c.crew.find((x) => !x.startsWith('gast:')), w = (c.box.x1 - c.box.x0) * 0.25;
    this.f.stopWarp();
    this.walk = new Walker(c.body, c.th + (w + 2.2) / c.body.R, who); this.walk.pack = []; this.emit('aussteigen', this.walk); return this.walk;
  }
  /** Entfernung der Person zum Schiff in Metern */
  gap(th = this.walk?.th) { const c = this.f.craft; return wrapPi(th - c.th) * c.body.R; }
  /** Freie Plätze im Schiff. Fundstücke sind Einzelstücke und reisen immer mit, sie belegen keinen Platz. */
  room() { const c = this.f.craft; return Math.max(0, c.slots - c.samples.filter((id) => !id.startsWith('fund.')).length); }
  /** Beutel ins Schiff laden, soweit Platz ist. Der Rest bleibt im Beutel. */
  stow(w) { let room = this.room(); const put = [], rest = []; for (const id of w.pack) (id.startsWith('fund.') || room-- > 0 ? put : rest).push(id); w.pack = rest; this.f.craft.samples.push(...put); return put; }
  enter() {
    const w = this.walk; if (!w || Math.abs(this.gap()) > this.reach()) return false;
    const put = this.stow(w);
    const left = w.pack.length; this.walk = null; this.rover = null;
    this.emit('einsteigen', { put, left }); return true;
  }
  reach() { const c = this.f.craft; return (c.box.x1 - c.box.x0) * 0.25 + 4; }
  /** Was liegt in Griffweite? */
  near() {
    const w = this.walk; if (!w || !w.ground) return null; const S = this.g.S, b = w.body, tk = S.taken?.[b.id];
    const f = findNear(b, w.th, 3, { finds: S.finds, held: this.held }); if (f) return { find: f.find };
    let best = null; for (const r of rocksNear(b, w.th, 14, tk)) { const d = Math.abs(wrapPi(r.th - w.th)) * b.R; if (d < 1.7 && !r.wet && (!best || d < best.d)) best = { rock: r, d }; }
    return best;
  }
  pick() {
    const w = this.walk, n = this.near(); if (!n || w.act > 0) return null;
    if (w.pack.length >= 6) { this.emit('voll', {}); return null; }
    if (n.rock && this.room() <= w.pack.filter((id) => !id.startsWith('fund.')).length) { this.emit('voll', { schiff: true, slots: this.f.craft.slots }); return null; } // lieber liegen lassen als beim Einsteigen verlieren
    w.act = 0.9;
    if (n.find) { (this.held ??= {})[w.body.id] = true; w.pack.push(n.find.id); this.emit('fund', n.find); return n.find; }
    ((this.g.S.taken ??= {})[w.body.id] ??= {})[n.rock.cell] = 1; w.pack.push(n.rock.s.id);
    const p = this.g.person(w.who); if (p) this.g.train(p, 0.5, 'forschung');
    this.emit('probe', { s: n.rock.s, n: w.pack.length, max: 6 }); return n.rock.s;
  }
  /** Beim Schiff abladen, ohne einzusteigen. */
  drop() { const w = this.walk; if (!w || Math.abs(this.gap()) > this.reach()) return 0; const put = this.stow(w); if (put.length) this.emit('verstaut', { n: put.length, room: this.room() }); return put.length; }
  flag() {
    const w = this.walk; if (!w || !w.ground) return null; const S = this.g.S, b = w.body;
    if (S.flags.some((x) => x.body === b.id && Math.abs(wrapPi(x.th - w.th)) * b.R < 12)) return null;
    const con = S.contracts.find((c) => c.goal.flag === b.id), fl = { body: b.id, th: wrapPi(w.th + w.face * 1.1 / b.R), ut: this.f.ut, by: w.who, client: con?.client ?? null };
    const first = !S.flags.some((x) => x.body === b.id), fp = first && b.id !== 'erde' ? Math.round(5 * b.mult) : 0; S.flags.push(fl); w.act = 1.2;
    if (fp) this.g.learn(fp, 'Flagge gehisst');
    this.g.check('flagge', { body: b.id }); this.emit('flagge', { fl, first, fp }); return fl;
  }

  // ---------- Rover ----------
  roverHere() { const w = this.walk; if (!w || this.rover) return null; return this.g.S.rovers.find((r) => r.body === w.body.id && Math.abs(wrapPi(r.th - w.th)) * w.body.R < 4) ?? null; }
  mount() { const r = this.roverHere(); if (!r || !this.walk.ground) return false; this.rover = new Rover(this.walk.body, r.th); this.rover.ref = r; this.emit('rover', true); return true; }
  dismount() { const r = this.rover; if (!r || !r.ground || Math.abs(r.v) > 2) return false; this.walk.th = wrapPi(r.th + 1.9 / r.body.R); this.walk.h = 0; this.walk.vx = 0; this.walk.ground = true; r.ref.th = r.th; this.rover = null; this.emit('rover', false); return true; }

  /** Person oder Rover einen Schritt weiter. */
  stepOut(dt, ctl) {
    const w = this.walk; if (!w) return;
    if (this.rover) { this.rover.update(dt, ctl); this.rover.ref.th = this.rover.th; w.th = this.rover.th; w.air = Math.max(0, w.air - dt * 0.5); } else w.update(dt, ctl);
    if (Math.abs(this.gap()) < this.reach() + 6) w.air = Math.min(w.airMax, w.air + dt * 40);
    if (w.air <= 0) { this.walk = null; this.rover = null; this.stow(w); this.emit('luft-alle', w); }
  }

  // ---------- Nutzlast ----------
  loads() { return this.f.craft.live.filter((p) => p.load); }
  hasLoad(kind) { return this.loads().find((p) => p.load === kind) ?? null; }
  strip(p) { dropLoad(this.f.craft, p); }

  deploySat(name) { const p = this.hasLoad('satellit'); if (!p || !this.stable()) return null; this.strip(p); const s = this.g.addSat(this.f.craft.body, name ?? `Piepser ${this.g.S.sats.length + 1}`); this.emit('ausgesetzt', { p, s }); return s; }
  deployRover() { const p = this.hasLoad('rover'), c = this.f.craft; if (!p || !c.landed) return null; this.strip(p); const r = { id: 'r' + this.g.S.seq++, body: c.body.id, th: wrapPi(c.th + (this.reach() + 5) / c.body.R) }; this.g.S.rovers.push(r); this.emit('rover-da', r); return r; }
  deployStation(name) { const p = this.hasLoad('station'); if (!p || !this.stable()) return null; const o = this.f.craft.orbit(this.f.ut); this.strip(p); const st = this.g.foundStation(this.f.craft.body, o, name); this.docked = st; return st; }
  canFound() { const c = this.f.craft; return !!this.hasLoad('basis') && !!c.landed && c.body.id !== 'erde' && !isWater(c.body, c.th) && !this.g.S.bases.some((b) => b.body === c.body.id && Math.abs(wrapPi(b.th - c.th)) * c.body.R < 1200); }
  deployBase(name) {
    if (!this.canFound()) return null; const p = this.hasLoad('basis'), c = this.f.craft; this.strip(p);
    const th = wrapPi(c.th + 46 / c.body.R), before = this.g.S.ships.filter((s) => s.landed && s.body === c.body.id).map((s) => [s, surface(c.body, s.landed.th)]);
    const b = this.g.foundBase(c.body, th, name);
    for (const [s, h] of before) { const d = surface(c.body, s.landed.th) - h; s.landed.r += d; s.s[0] = s.landed.r * Math.cos(s.landed.th); s.s[1] = s.landed.r * Math.sin(s.landed.th); }
    c.placeOnKeep(); this.emit('basis', b); return b;
  }

  // ---------- Basis und Station ----------
  baseHere() { const c = this.f.craft; if (!c?.landed) return null; return this.g.S.bases.find((b) => b.body === c.body.id && Math.abs(wrapPi(b.th - c.th)) * c.body.R < 420) ?? null; }
  unload(b) {
    let n = 0; for (const p of this.loads()) { if (p.load === 'material') { b.res.material += p.d.amount; n++; } else if (p.load === 'vorrat') { b.res.vorrat += p.d.amount * 0.75; b.res.wasser += p.d.amount * 0.25; n++; } else continue; this.strip(p); }
    if (n) { this.g.check('fracht', { base: b.id }); this.emit('entladen', { b, n }); } return n;
  }
  moveIn(b, id) { const c = this.f.craft, i = c.crew.indexOf(id); if (i < 0 || room(b) < 1) return false; c.crew.splice(i, 1); b.crew.push(id); this.g.person(id).at = b.id; return true; }
  moveOut(b, id) { const c = this.f.craft; if (c.crew.length >= c.crewMax || !b.crew.includes(id) || away(b, id)) return false; b.crew.splice(b.crew.indexOf(id), 1); c.crew.push(id); this.g.person(id).at = 'flug'; return true; }
  loadSamples(b) { const c = this.f.craft, n = b.samples.splice(0, c.slots - c.samples.length); c.samples.push(...n); return n.length; }
  /** Tankt aus einem Vorrat (Tonnen). Liefert die getankte Menge in t. */
  refuel(have) {
    const c = this.f.craft; let used = 0;
    for (const p of c.live) if (p.d.fuel && !p.d.eng?.solid) { const n = Math.min(p.d.fuel - p.fuel, (have - used) * 1000); if (n > 0) { p.fuel += n; used += n / 1000; } }
    c.massProps(); c.rail = null; if (c.landed) { c.ucx = c.cx; c.ucy = c.cy; c.placeOnKeep(); } else c.syncCom(); this.emit('getankt', used); return used;
  }
  stationHere() { const c = this.f.craft; if (!c || c.landed || this.f.phys || !this.stable()) return null; const l = this.g.S.stations.filter((s) => s.body === c.body.id); return l.find((s) => s === this.docked) ?? l[0] ?? null; }
  /** Rendezvous und Andocken, vereinfacht: kostet Zeit und einen Schluck Treibstoff. */
  dock(st) {
    const c = this.f.craft, v = Math.sqrt(c.body.mu / st.a), n = rendezvous(c, this.f.ut, st.a);
    if (n.have < n.lost) return `Für das Rendezvous fehlt Treibstoff (${Math.round(n.need)} m/s nötig)`; spend(c, n);
    const dt = 5400 + zufall() * 5400; this.f.ut += dt; this.g.advance(this.f.ut - this.g.S.ut);
    const th = st.ph + this.f.ut * v / st.a; Object.assign(c, { x: st.a * Math.cos(th), y: st.a * Math.sin(th), vx: -v * Math.sin(th), vy: v * Math.cos(th), rail: null, w: 0, dir: th + Math.PI / 2 }); this.f.node = null;
    this.docked = st; this.emit('angedockt', st); return null;
  }

  // ---------- Ende ----------
  /** Auf der Erde gelandet: Fahrzeug, Leute und Proben bergen. */
  recover() {
    const c = this.f.craft, g = this.g, S = g.S; if (this.ended || !c?.landed || c.body.id !== 'erde') return null;
    const { km, k, val } = salvage(c);
    const res = { value: val, km, share: k, crew: [], samples: [], guests: [], flight: this.f.ut - this.meta.launch };
    g.erstatte(val, 'Bergung');
    const sci = Math.max(0, ...c.crew.map((id) => g.person(id)?.skill.forschung ?? 0));
    const far = Math.max(1, ...this.meta.landed.map(distOf), ...this.meta.orbit.map((b) => distOf(b) * 0.6));
    for (const id of c.crew) {
      if (id.startsWith('gast:')) { const cid = id.slice(5); if (!res.guests.includes(cid)) res.guests.push(cid); continue; }
      const p = g.person(id); if (!p) continue; p.at = 'erde'; p.trips++; p.days += res.flight / DAY; p.far = Math.max(p.far, far);
      const up = this.meta.maxAlt > 3000 ? g.train(p, 4 + far * 4, this.meta.hand ? 'flug' : null) : null; res.crew.push({ p, up });
    }
    for (const cid of res.guests) { const con = S.contracts.find((x) => x.id === cid); if (con) g.check('gast', { id: cid, ok: this.guestHappy(con) }); }
    res.samples = g.deliver(c.samples.splice(0), 0.05 * Math.max(0, sci - 1));
    g.check('heim', { maxAlt: this.meta.maxAlt, crew: res.crew.length + res.guests.length > 0 });
    this.ended = 'geborgen'; g.refreshOffers(); g.save(); this.emit('ende', res); return res;
  }
  guestHappy(con) { const g = con.goal, m = this.meta; return g.guest === 'weltraum' ? m.space : g.guest === 'orbit' ? m.orbit.includes(g.body) || m.landed.includes(g.body) && g.body !== 'erde' : m.landed.includes(g.body); }

  /** Mission verlassen, Schiff bleibt, wo es ist. */
  leave() {
    const c = this.f.craft, S = this.g.S; if (this.ended) return; if (this.walk) { this.walk.th = c.th; this.rover = null; this.enter(); }
    if (this.f.over || !c) { this.ended = 'weg'; return; }
    if (!this.safe()) { this.f.destroy('Unbemannt in die Atmosphäre gefallen'); return; }
    S.ships.push(packCraft(c, this.f.ut, this.extras())); this.ended = 'verlassen'; this.g.save(); this.emit('ende', null);
  }
  /** Unbemannter Träger ohne Schirm, dessen Fracht abgeliefert ist: er darf planmäßig verglühen. */
  spentCarrier() { const c = this.f.craft; return !!c && !c.landed && !c.crew.length && !c.chutes.length && !this.loads().length && !c.samples.length && this.safe(); }
  retire() { if (this.ended || !this.spentCarrier()) return false; this.ended = 'entsorgt'; const c = this.f.craft; this.g.news(`„${c.name}“ ${c.body.id === 'erde' ? 'ist nach getaner Arbeit planmäßig verglüht' : `bleibt nach getaner Arbeit ${am(c.body.id)} zurück`}`); this.g.save(); this.emit('ende', null); return true; }
  /** Was außer dem Fahrzeug selbst aufgehoben werden muss */
  extras() { return { id: this.meta.id, meta: { ...this.meta }, held: this.held ?? null, drills: this.drills, docked: this.docked?.id ?? null }; }
  /** Momentaufnahme für die Sicherung mitten im Flug. */
  snapshot() {
    const c = this.f.craft; if (this.ended || this.f.over || !c) return null;
    const o = packCraft(c, this.f.ut, { ...this.extras(), left: this.left ?? null }); const w = this.walk, r = this.rover; if (!w) return o; if (r) r.ref.th = r.th;
    o.walk = { th: r ? wrapPi(r.th + 1.9 / r.body.R) : w.th, who: w.who, air: w.air, jet: w.jet, face: w.face, from: o.samples.length }; o.samples = [...o.samples, ...w.pack]; return o; // was im Beutel ist, steht hinten in der Liste, ab `from`
  }
  get onPad() { const c = this.f.craft; return !!c?.landed && !this.left && c.body.id === 'erde'; }
  /** Start abbrechen, solange die Rakete unberührt auf der Rampe steht. */
  scrub() { const c = this.f.craft; if (this.ended || !this.onPad) return false; for (const id of c.crew) { const p = this.g.person(id); if (p) p.at = 'erde'; } this.g.erstatte(this.meta.cost, 'Start abgesagt'); this.ended = 'abgesagt'; this.emit('ende', null); return true; }

  lost({ why, c }) {
    const g = this.g, S = g.S; if (this.ended) return; this.ended = 'verloren'; S.stats.verloren++; g.award('feuerwerk'); if (c.body.star) g.award('sonne');
    const far = distOf(c.body.id), home = c.body.id === 'erde', crew = c.crew.filter((id) => !id.startsWith('gast:')); let fee = 0;
    // Niemand stirbt: Schleudersitz und Rettungskapsel sind Serienausstattung. Es dauert nur, und es kostet.
    for (const id of crew) { const p = g.person(id); if (!p) continue; p.at = 'erholung'; p.back = this.f.ut + (home ? 2 : 6 + far * 6) * DAY; fee += home ? 0.2 : far * 0.8; }
    fee = Math.min(fee, Math.max(0, S.money - 4)); if (fee > 0.05) g.spend(fee, 'Rettungsdienst');
    g.news(`„${c.name}“ ist verloren: ${why}.`, 'warn'); g.rescueBudget(); g.save();
    this.emit('ende', { lost: true, why, crew, fee, samples: c.samples.length, body: c.body, v: c.speed });
  }
}
