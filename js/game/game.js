// Die Raumfahrtagentur: Geld, Forschung, Etappen, Orden, Zeit. Kennt keinen Bildschirm, meldet alles als Ereignis.
import { Emitter, DAY, rng, pick, menge, fmt0, fmtMoney } from '../core/util.js';
import { BODIES, clearSites, addSite, biomeId } from '../data/bodies.js';
import { TECH, canResearch } from '../data/techs.js';
import { STORY, STORY_BY, AWARDS, achievements } from '../data/story.js';
import { SAMPLES, SAMPLES_OF, FINDS, sampleValue } from '../data/samples.js';
import { makePerson } from '../data/people.js';
import { EAT, MODULES } from '../data/modules.js';
import * as B from './base.js';
import * as C from './contracts.js';
import { KASSE_FREI, gehalt, giveBackFee, praemie, satPay, schub, stationPay, wages } from '../data/wirtschaft.js';
import { ABWESEND } from '../data/anreize.js';
import { Der, auf, um } from '../data/sprache.js';
import { save } from './state.js';

export class Game extends Emitter {
  constructor(S) {
    super(); this.S = S; this.rnd = rng((S.seed ^ S.seq * 7919) >>> 0);
    clearSites();
    for (const b of S.bases) addSite(b.body, b.th, 130, 120);
    if (!S.offers.length && !S.sandbox) C.rollOffers(S);
  }
  /** Läuft gerade ein Flug, wird er mitgesichert und lässt sich später fortsetzen. */
  save() { this.S.flight = this.live?.snapshot() ?? null; return save(this.S); }

  // ---------- Kasse ----------
  earn(eur, why) { if (!eur) return; this.S.stats.verdient += eur; if (this.S.sandbox) return; this.S.money += eur; this.emit('geld', { eur, why }); if (this.S.money >= 1000) this.award('reich'); }
  /** Geld zurück für etwas, das wir selbst bezahlt haben: kein Verdienst, darum auch kein Ansehen */
  erstatte(eur, why) { if (!eur) return; this.S.neu.erstattet += eur; this.earn(eur, why); }
  spend(eur, why) { if (this.S.sandbox) { this.S.stats.ausgegeben += eur; return true; } if (this.S.money < eur) return false; this.S.money -= eur; this.S.stats.ausgegeben += eur; this.emit('geld', { eur: -eur, why }); return true; }
  learn(fp, why) { if (!fp) return; this.S.fp += fp; this.S.stats.fp += fp; this.emit('fp', { fp, why }); }
  news(text, kind = 'info') { this.S.news.unshift({ ut: this.S.ut, text, kind }); if (this.S.news.length > 60) this.S.news.pop(); this.emit('news', { text, kind }); }

  // ---------- Fortschritt ----------
  get goal() { return STORY.find((s) => !this.S.done[s.id]) ?? null; }
  milestone(id) {
    const S = this.S; if (!STORY_BY[id] || S.done[id]) return false; const m = { ...STORY_BY[id], eur: praemie(S, STORY_BY[id]) };
    S.done[id] = S.ut; if (id === 'orbit' && !S.sandbox) { C.rollOffers(S, 4, S.offers.filter((o) => !['hoehe', 'tempo'].includes(o.kind))); this.emit('angebote'); } // Hüpfer-Kundschaft ist nun unterfordert
    this.earn(m.eur, m.name); this.learn(m.fp, m.name);
    this.news(`Etappe geschafft: ${m.name}`, 'etappe'); this.emit('etappe', m); this.complete();
    return true;
  }
  award(id) { const S = this.S; if (S.awards[id] !== undefined || S.sandbox && id === 'reich') return; S.awards[id] = S.ut; const a = AWARDS.find((x) => x.id === id); if (a) { this.news(`Orden verliehen: ${a.name}`, 'orden'); this.emit('orden', a); this.complete(); } }
  /** Sandbox: Sind alle Erfolge beisammen, ist das Spiel gewonnen. */
  complete() { const S = this.S; if (!S.sandbox || S.won) return; const a = achievements(S); if (a.done < a.total) return; S.won = true; this.emit('alles', a); }

  research(id) {
    const S = this.S, t = TECH[id];
    if (!t || !canResearch(S, t) || S.fp < t.cost) return false;
    S.fp -= t.cost; S.tech.push(id);
    this.news(`Erforscht: ${t.name}`, 'forschung'); this.emit('technik', t);
    return true;
  }

  // ---------- Aufträge ----------
  accept(id) { const S = this.S, i = S.offers.findIndex((o) => o.id === id); if (i < 0 || S.contracts.length >= C.MAX_ACTIVE) return false; const [c] = S.offers.splice(i, 1); S.contracts.push(c); this.emit('auftrag-neu', c); return true; }
  drop(id) { const S = this.S, i = S.contracts.findIndex((o) => o.id === id); if (i < 0) return; S.contracts.splice(i, 1); this.emit('auftrag-weg', id); }
  /** Auftrag zurückgeben. Die Kundschaft verlangt eine Entschädigung, höchstens das, was da ist. */
  giveBack(id) { const S = this.S, c = S.contracts.find((o) => o.id === id); if (!c) return 0; const fee = Math.min(giveBackFee(c), Math.max(0, S.money)); this.spend(fee, 'Entschädigung'); this.drop(id); return fee; }
  /** Gäste, die noch auf einen Flug warten. Wer schon an Bord eines Schiffs ist, bucht nicht noch einmal. */
  bookable() { const S = this.S, fort = new Set([...S.ships.flatMap((s) => s.crew), ...(this.live?.f.craft?.crew ?? [])]); return S.contracts.filter((c) => c.goal.guest && !fort.has('gast:' + c.id)); }
  check(type, d) { for (const c of C.check(this.S, type, d)) { this.earn(c.eur, c.title); this.learn(c.fp, c.title); this.news(`Auftrag erfüllt: ${c.title}`, 'auftrag'); this.emit('auftrag', c); } }
  refreshOffers(force) { const S = this.S; if (S.sandbox) return; if (force || S.ut - S.offerUt > 12 * DAY || !S.offers.length) { C.rollOffers(S); this.emit('angebote'); } }

  // ---------- Sammlung ----------
  /** Proben kommen auf der Erde an. Liefert die Abrechnung. */
  deliver(ids, bonus = 0) {
    const S = this.S, res = [];
    for (const id of ids) {
      if (id.startsWith('fund.')) { const f = FINDS[id.slice(5)]; if (f && !S.finds[f.body]) { S.finds[f.body] = S.ut; const fp = Math.round(12 * Math.sqrt(BODIES[f.body].mult)); this.learn(fp, f.name); res.push({ find: f, fp, eur: 0 }); this.news(`Fundstück im Museum: ${f.name}`, 'orden'); } continue; }
      const s = SAMPLES[id]; if (!s) continue;
      const c = (S.coll[id] ??= { n: 0, ut: S.ut }), v = sampleValue(s, c.n), first = c.n === 0; v.eur *= schub(S);
      c.n++; S.stats.proben++;
      v.fp = Math.round(v.fp * (1 + bonus)); if (S.tech.includes('geologie')) v.fp = Math.ceil(v.fp * 1.1);
      this.learn(v.fp, s.name); this.earn(v.eur, s.name);
      res.push({ s, first, ...v });
    }
    if (ids.length) this.check('proben', { ids });
    const k = Object.keys(S.coll).length; if (k >= 20) this.award('sammler');
    if (Object.values(SAMPLES_OF).some((l) => l.every((s) => S.coll[s.id]))) this.award('vollstaendig');
    if (Object.keys(S.finds).length) this.award('finder'); if (Object.keys(S.finds).length >= 8) this.award('fundbuero');
    for (const [b, m] of [['mond', 'mondproben'], ['mars', 'marsproben']]) if (Object.entries(S.coll).filter(([id]) => SAMPLES[id].body === b).reduce((s, [, c]) => s + c.n, 0) >= 3) this.milestone(m);
    return res;
  }

  // ---------- Leute ----------
  person(id) { return this.S.crew.find((p) => p.id === id); }
  get free() { return this.S.crew.filter((p) => p.at === 'erde'); }
  hireCost() { return Math.round((1.2 + 0.5 * Math.max(0, this.S.crew.length - 3)) * 10) / 10; }
  hire() { const S = this.S, c = this.hireCost(); if (!this.spend(c, 'Neue Besatzung')) return null; const p = makePerson(this.rnd, S.seq++, new Set(S.crew.map((x) => x.name)), S.crew.map((x) => x.bio)); S.crew.push(p); this.emit('leute'); return p; }
  /** Erfahrung nach einer Mission. Liefert neue Stufen. */
  train(p, xp, kind) {
    p.xp += xp; const need = 10 * (p.skill.flug + p.skill.forschung + p.skill.technik - 3) ** 1.4 + 12;
    if (p.xp < need) return null;
    p.xp -= need; const k = kind && p.skill[kind] < 5 ? kind : pick(Object.keys(p.skill).filter((q) => p.skill[q] < 5)); if (!k) return null;
    p.skill[k]++; return k;
  }

  // ---------- Satelliten ----------
  addSat(body, name) {
    const S = this.S, n = S.sats.filter((s) => s.body === body.id).length;
    const sat = { id: 'k' + S.seq++, body: body.id, name, ut: S.ut, rate: 0.045 * Math.sqrt(Math.max(1, body.mult)) * 0.6 ** n, got: 0, ph: this.rnd() * 6.28 };
    S.sats.push(sat); this.check('sat', { body: body.id }); this.milestone('sat'); this.emit('satellit', sat);
    return sat;
  }

  // ---------- Zeit ----------
  /** dt Sekunden vergehen. Verarbeitet Basen, Einnahmen, Fristen in handlichen Schritten. */
  advance(dt) {
    const S = this.S; S.ut += dt;
    let left = (S.ut - S.tick) / DAY; if (left < 0.25) return;
    const n = Math.min(80, Math.ceil(left / 1)), d = left / n;
    for (let i = 0; i < n; i++) { S.tick += d * DAY; this.day(d); }
    this.emit('tag');
  }

  day(d) {
    const S = this.S, now = S.tick; let money = 0;
    for (const s of S.sats) {
      const m = satPay(S, s, now) * d; money += m; s.got += m;
      const b = BODIES[s.body]; if (b.landable && (S.scan[s.body] ?? 0) < 1) { S.scan[s.body] = Math.min(1, (S.scan[s.body] ?? 0) + d / 12); if (S.scan[s.body] >= 1) { this.learn(Math.max(4, Math.round(6 * Math.sqrt(b.mult))), 'Kartierung'); this.news(`${Der(b.id)} ist kartiert. Die Karte zeigt eine Auffälligkeit im Gebiet „${b.biomes[biomeId(b, thDeg(FINDS[b.id].deg))].name}“.`, 'forschung'); } }
    }
    for (const st of S.stations) if (st.crew.length) { const b = BODIES[st.body], g = 0.35 * st.lvl * Math.sqrt(b.mult) * Math.max(0.05, 1 - st.known / (60 * Math.sqrt(b.mult) * st.lvl)) * d; st.known += g; this.quietFp = (this.quietFp ?? 0) + g; money += stationPay(S, st) * d; }
    for (const b of S.bases) this.baseDay(b, d, (r) => { money += r.money; this.quietFp = (this.quietFp ?? 0) + r.fp; });
    this.pruefAusbau(); if (money) { S.money += money; S.stats.verdient += money; this.passive = (this.passive ?? 0) + money; if (S.money >= 1000) this.award('reich'); }
    const pay = wages(S, d); if (pay) { S.money -= pay; S.stats.ausgegeben += pay; }
    if (this.quietFp >= 1) { const f = Math.floor(this.quietFp); this.quietFp -= f; S.fp += f; S.stats.fp += f; }
    for (const p of S.crew) if (p.at === 'erholung' && now >= p.back) { p.at = 'erde'; delete p.back; this.emit('leute'); }
    for (const c of [...S.contracts]) if (now > c.due) { const fee = S.sandbox ? 0 : Math.min(giveBackFee(c), Math.max(0, S.money - KASSE_FREI)); this.spend(fee, 'Entschädigung'); this.drop(c.id); this.news(`Auftrag verfallen: ${c.title}${fee >= 0.05 ? `, Entschädigung ${fmtMoney(fee)}` : ''}`, 'warn'); }
    if (!this.live) this.rescueBudget(30); // im Flug entscheidet erst die Landung, ob das Geld reicht
    if (now - S.offerUt > 25 * DAY && !S.sandbox) { S.ut = Math.max(S.ut, now); C.rollOffers(S); this.emit('angebote'); }
  }

  /** Ist bei einer Sorte Module eine neue Ausbaustufe erreicht? Jede wird nur einmal gefeiert, auch wenn zwischendurch abgerissen wird. */
  pruefAusbau() { const S = this.S; for (const id of new Set(S.bases.flatMap((b) => Object.values(b.grid).map((c) => c.m)))) { const a = B.ausbau(S, id); if (a.mal > 1 && a.stufe > (S.ausbau[id] ?? 0)) { S.ausbau[id] = a.stufe; this.news(`${a.n} Stück „${MODULES[id].name}“: Jedes leistet nun das ${a.mal}-Fache.`, 'etappe'); this.emit('ausbau', { id, ...a }); } } }
  /** Laufende Einnahmen je Tag nach Abzug der Gehälter, dieselbe Rechnung wie in day() */
  get tagesertrag() {
    const S = this.S; let m = S.sats.reduce((s, x) => s + satPay(S, x, S.ut), 0); for (const st of S.stations) m += stationPay(S, st);
    for (const b of S.bases) { const r = B.report(S, b); if (b.res.vorrat > 0.01 || !r.list.some((c) => c.d.money && c.d.use)) m += r.money; } return Math.max(0, m - S.crew.length * gehalt(S));
  }
  /** Gutschrift für die Zeit seit dem letzten Lebenszeichen. Läuft bei jedem Bild, darum zählt jede Sekunde nur einmal: Der Zeitstempel rückt immer mit, auch ohne Gutschrift. */
  lebenszeichen(jetzt) {
    const S = this.S, weg = Number.isFinite(S.zuletzt) ? Math.max(0, (jetzt - S.zuletzt) / 1000) : 0; S.zuletzt = jetzt; if (weg < ABWESEND.ab || S.sandbox) return null;
    const zeit = Math.min(weg, ABWESEND.hoechstens), eur = this.tagesertrag * ABWESEND.tageJeStunde / 3600 * zeit; if (!(eur > 0)) return null;
    S.money += eur; S.stats.verdient += eur; if (S.money >= 1000) this.award('reich'); return { weg, zeit, eur };
  }

  baseDay(b, d, pay) {
    const S = this.S, say = (t, k) => { this.news(t, k); b.log.unshift({ ut: S.tick, text: t.replace(b.name + ': ', ''), kind: k }); if (b.log.length > 12) b.log.pop(); };
    pay(B.step(S, b, d, say));
    for (const o of [...b.orders]) if (S.tick >= o.eta) { b.orders.splice(b.orders.indexOf(o), 1); this.arrive(b, o, say); }
    // Dauerauftrag: rechtzeitig nachbestellen, damit der Eintopf nie ausgeht
    if (b.abo && b.crew.length && !b.orders.some((o) => o.kind === 'vorrat') && b.res.vorrat < b.crew.length * EAT * (this.orderDays(b) + 12) && S.money >= this.orderCost(b, 'vorrat')) { this.order(b, 'vorrat', [], S.tick); say(`${b.name}: Dauerauftrag, ein Linienflug mit Vorräten ist unterwegs.`, 'info'); }
    // Vor dem Mangel warnen, solange ein Linienflug noch rechtzeitig käme
    if (b.crew.length && b.res.vorrat > 0.001) { const netto = -B.report(S, b).day.vorrat, rest = netto > 1e-6 ? b.res.vorrat / netto : Infinity, frist = this.orderDays(b) + 3; if (rest > frist + 3) delete b.knapp; else if (rest <= frist && !b.knapp && !b.orders.some((o) => o.kind === 'vorrat')) { b.knapp = 1; say(`${b.name}: Die Vorräte reichen noch ${menge(Math.max(1, Math.round(rest)), 'Tag', 'Tage')}, ein Linienflug braucht ${fmt0(this.orderDays(b))}. Bestellt wird in der Basis unter „Liefern“.`, 'warn'); } }
    if (b.trip && S.tick >= b.trip.end) {
      const t = b.trip, list = B.forage(b, t.biome, 3 + (this.rnd() * 3 | 0), this.rnd); b.trip = null; b.samples.push(...list);
      for (const id of t.crew) { const p = this.person(id); if (p) this.train(p, 6, 'forschung'); }
      const f = FINDS[b.body]; if ((S.scan[b.body] ?? 0) >= 1 && !S.finds[b.body] && biomeId(BODIES[b.body], thDeg(f.deg)) === t.biome && this.rnd() < 0.6) { b.samples.push(f.id); say(`${b.name}: Die Expedition hat etwas Merkwürdiges gefunden: ${f.name}.`, 'orden'); }
      say(`${b.name}: Die Expedition ist zurück, mit ${menge(list.length, 'Probe', 'Proben')} und viel Staub.`, 'info'); this.emit('expedition', { b, list });
    }
    if (b.body === 'mond' || b.body === 'mars') { if (!S.done.autark && b.crew.length >= 4) { const r = B.report(S, b); if (r.day.vorrat >= 0 && r.list.some((c) => c.m === 'gewaechs')) this.milestone('autark'); } }
    if (S.tick > b.ev) { b.ev = S.tick + (28 + this.rnd() * 45) * DAY; this.baseEvent(b, say); }
    const pop = S.bases.reduce((s, x) => s + x.crew.length, 0); if (pop >= 12) this.award('dorf'); if (pop >= 40) this.award('stadt');
  }

  baseEvent(b, say) {
    const body = BODIES[b.body], r = this.rnd, list = B.cells(b).filter((c) => c.t <= 0), top = list.filter((c) => c.y === 0 && !c.d.fix && !c.kaputt);
    const ev = pick([
      body.atmo && 'sturm', !body.atmo && top.length && 'meteor', b.crew.length && 'fest', list.some((c) => c.m === 'mine') && 'wasser', b.crew.length && 'fund', list.some((c) => c.m === 'gewaechs') && 'ernte', b.crew.length > 1 && 'streit',
    ].filter(Boolean), r);
    if (ev === 'sturm') { b.storm = 4 + r() * 5; say(`${b.name}: ${b.body === 'titan' ? 'Methansturm' : 'Staubsturm'}. Die Solarfelder liefern vorerst kaum Strom.`, 'warn'); }
    if (ev === 'meteor') { const c = pick(top, r); c.ref.kaputt = true; say(`${b.name}: Meteoriteneinschlag. ${c.d.name} ist beschädigt und wartet auf Reparatur.`, 'warn'); }
    if (ev === 'fest') { this.learn(2, 'Gute Stimmung'); say(`${b.name}: Es gab eine Geburtstagsfeier. Die Torte war rechteckig, wegen der Verpackung.`, 'info'); }
    if (ev === 'wasser') { b.res.wasser += 1.5; say(`${b.name}: Wassereinbruch in der Mine. Zur allgemeinen Freude, 1,5 t gesichert.`, 'info'); }
    if (ev === 'fund') { const [id] = B.forage(b, biomeId(body, b.th), 1, r); b.samples.push(id); say(`${b.name}: Beim Spaziergang aufgelesen: ${SAMPLES[id].name}.`, 'info'); }
    if (ev === 'ernte') { b.res.vorrat += 0.6; say(`${b.name}: Rekordernte. Es wird wochenlang Zucchini geben.`, 'info'); }
    if (ev === 'streit') say(`${b.name}: Streit um das letzte Stück Käse. Der Bordrechner hat es geteilt und dabei eine Hälfte einbehalten.`, 'info');
  }

  // ---------- Linienflüge zu Basen ----------
  orderCost(b, kind) { const k = C.distOf(b.body); return Math.round({ material: 4 + k * 2.2, vorrat: 3 + k * 1.7, crew: 4 + k * 2.6 }[kind] * 10) / 10; }
  orderDays(b) { const x = BODIES[b.body]; return b.body === 'mond' ? 2 : Math.round({ mars: 55, phobos: 56, deimos: 56, venus: 38, merkur: 30, ceres: 110 }[b.body] ?? (x.par.id === 'jupiter' ? 210 : x.par.id === 'saturn' ? 470 : x.par.id === 'uranus' ? 900 : 1600)); }
  order(b, kind, crew = [], at = this.S.ut) {
    const c = this.orderCost(b, kind);
    if (kind === 'crew') { if (!crew.length || b.crew.length + crew.length + b.orders.reduce((s, o) => s + (o.crew?.length ?? 0), 0) > B.beds(b)) return 'Nicht genug Betten'; }
    if (!this.spend(c, 'Linienflug')) return 'Das Budget reicht nicht';
    for (const id of crew) this.person(id).at = 'unterwegs';
    b.orders.push({ kind, crew, eta: at + this.orderDays(b) * DAY }); this.emit('basis', b);
    return null;
  }
  arrive(b, o, say) {
    if (o.kind === 'material') { b.res.material += 6; say(`${b.name}: Linienflug gelandet, 6 t Baumaterial entladen.`, 'info'); }
    if (o.kind === 'vorrat') { b.res.vorrat += 4; b.res.wasser += 1; say(`${b.name}: Linienflug gelandet, Vorräte und Post sind da.`, 'info'); }
    if (o.kind === 'crew') { for (const id of o.crew) { const p = this.person(id); if (p) { p.at = b.id; b.crew.push(id); } } say(`${b.name}: ${o.crew.length === 1 ? 'Ein neuer Bewohner ist' : o.crew.length + ' neue Bewohner sind'} eingezogen.`, 'info'); }
    // Der Rückflug nimmt gesammelte Proben mit
    if (b.samples.length) { const s = b.samples.splice(0); this.news(`${b.name}: ${menge(s.length, 'Probe geht', 'Proben gehen')} mit dem Rückflug zur Erde.`, 'info'); this.deliver(s); }
    this.emit('basis', b);
  }
  /** Bewohner heimholen, im Linienflug enthalten. */
  recall(b, id) { const i = b.crew.indexOf(id); if (i < 0 || B.away(b, id)) return false; const c = this.orderCost(b, 'crew') * 0.5; if (!this.spend(c, 'Heimflug')) return false; b.crew.splice(i, 1); this.person(id).at = 'erde'; this.emit('basis', b); return true; }
  repair(b, x, y) { const c = B.at(b, x, y); if (!c?.kaputt || b.res.material < 0.5) return false; b.res.material -= 0.5; delete c.kaputt; this.emit('basis', b); return true; }
  expedition(b, biome) {
    if (b.trip || b.crew.length < 2 || !B.cells(b).some((c) => c.m === 'garage' && c.t <= 0 && !c.kaputt)) return false;
    b.trip = { biome, crew: b.crew.slice(0, 2), start: this.S.ut, end: this.S.ut + (5 + this.rnd() * 6) * DAY }; this.emit('basis', b); return true;
  }

  foundBase(body, th, name) {
    const b = B.makeBase(this.S, body, th, name);
    if (body.id === 'mond') this.milestone('mondbasis'); if (body.id === 'mars') this.milestone('marsbasis');
    this.news(`Neue Basis ${auf(body.id)}: ${name}`, 'bau'); this.emit('basis', b);
    return b;
  }
  foundStation(body, o, name) {
    const st = { id: 's' + this.S.seq++, body: body.id, name, a: o.a, ph: this.rnd() * 6.28, ut: this.S.ut, crew: [], fuel: 6, lvl: 1, known: 0 };
    this.S.stations.push(st); this.news(`Neue Orbitalstation ${um(body.id)}: ${name}`, 'bau'); this.emit('station', st); return st;
  }
  // ---------- Stationen und Flotte vom Schreibtisch aus ----------
  /** Eine Ausbaustufe mehr: Platz für drei weitere Bewohner, größerer Tank, mehr Forschung. */
  upgradeStation(st) { if (st.lvl >= 4) return 'Die Station ist voll ausgebaut'; if (!this.spend(this.upgradeCost(st), 'Ausbau der Station')) return 'Das Budget reicht nicht'; st.lvl++; this.news(`„${st.name}“ ist jetzt Ausbaustufe ${st.lvl}.`, 'bau'); this.emit('station', st); return null; }
  tankerCost(st) { return Math.round((2 + C.distOf(st.body) * 1.1) * 10) / 10; }
  /** Tanklieferung: 8 t Treibstoff, soweit Platz ist. */
  tanker(st) { const room = this.stationMax(st) - st.fuel; if (room < 0.5) return 'Der Tank ist voll'; if (!this.spend(this.tankerCost(st), 'Tanklieferung')) return 'Das Budget reicht nicht'; st.fuel += Math.min(8, room); this.emit('station', st); return null; }
  crewHome(st, id) { const i = st.crew.indexOf(id), c = this.homeCost(st); if (i < 0) return 'Niemand da'; if (!this.spend(c, 'Heimflug')) return 'Das Budget reicht nicht'; st.crew.splice(i, 1); this.person(id).at = 'erde'; this.emit('station', st); return null; }
  homeCost(st) { return Math.round((2 + C.distOf(st.body) * 1.3) * 10) / 10; }
  rescueCost(ship) { const n = ship.crew.filter((id) => !id.startsWith('gast:')).length; return n ? Math.round((1.5 + C.distOf(ship.body) * 1.4) * 10) / 10 : 0; }
  /** Der Rettungsdienst holt die Leute und die Proben, das Fahrzeug bleibt zurück und wird verschrottet. */
  rescue(ship) {
    const S = this.S, i = S.ships.indexOf(ship); if (i < 0) return 'Das Schiff ist nicht mehr da'; if (!this.spend(this.rescueCost(ship), 'Rettungsdienst') && this.rescueCost(ship) > 0) return 'Das Budget reicht nicht';
    S.ships.splice(i, 1); for (const id of ship.crew) { const p = this.person(id); if (p) { p.at = 'erholung'; p.back = S.ut + (3 + C.distOf(ship.body) * 3) * DAY; } if (id.startsWith('gast:')) this.drop(id.slice(5)); }
    this.news(ship.crew.length ? `Der Rettungsdienst bringt die Besatzung der „${ship.name}“ heim.` : `„${ship.name}“ wurde aufgegeben.`, 'info'); this.emit('leute'); if (ship.crew.length && ship.samples.length) this.deliver([...ship.samples]); return null;
  }
  /** Neue Angebote sofort, gegen eine kleine Gebühr für Porto und Geduld. */
  askOffers() { if (!this.spend(0.3, 'Kundenpflege')) return false; this.refreshOffers(true); return true; }

  stationMax(st) { return 10 + 14 * st.lvl; }
  upgradeCost(st) { return 14 * st.lvl + 4 * C.distOf(st.body); }

  /** Notgroschen, damit niemand festsitzt: Reicht das Geld nicht mehr für den kleinsten Start, springt der Förderverein ein.
   *  Wer noch Leute im All hat und ihre Heimholung bezahlen kann, sitzt nicht fest. pause: so viele Tage liegen mindestens zwischen zwei Sammlungen. */
  rescueBudget(pause = 0) {
    const S = this.S; if (S.sandbox || S.money >= 3.4 || S.ships.some((x) => x.crew.length && this.rescueCost(x) <= S.money) || pause && S.spende !== null && S.ut - S.spende < pause * DAY) return false; S.money = 6; S.spende = S.ut; this.news('Der Förderverein hat gesammelt: Das Konto ist wieder bei 6 Mio. €.', 'info'); return true;
  }
}
const thDeg = (deg) => { let t = deg * Math.PI / 180 - Math.PI / 2; if (t > Math.PI) t -= 2 * Math.PI; return t; };
