// Basis: Querschnitt, Bauen, Bewohner, Nachschub, Expeditionen.
import { h, btn, icon, fill, tabs, toast, askText, confirmBox } from './dom.js';
import { BaseView } from '../render/baseview.js';
import { moduleThumb } from '../render/baseart.js';
import { portrait } from '../render/people.js';
import { itemCanvas } from '../render/itemart.js';
import { MODULES, MODULE_LIST, RES, EAT } from '../data/modules.js';
import { TECH } from '../data/techs.js';
import { AUSBAU } from '../data/anreize.js';
import { schub } from '../data/wirtschaft.js';
import { BODIES } from '../data/bodies.js';
import { SAMPLES, SAMPLES_OF, FINDS } from '../data/samples.js';
import * as B from '../game/base.js';
import { auf } from '../data/sprache.js';
import { DAY, clamp, fmt0, fmt1, fmt2, fmtMoney, fmtDate } from '../core/util.js';
import { sfx } from '../core/audio.js';

const GROUPS = [['Strom', ['solar', 'reaktor']], ['Leben', ['quartier', 'eis', 'gewaechs', 'lager', 'biergarten']], ['Industrie', ['mine', 'schmelze', 'raffinerie', 'rampe']], ['Ertrag', ['labor', 'garage', 'helium', 'hotel']]];
/** Tage bis zur Ankunft, angebrochene zählen mit */
const left = (o, S) => Math.max(1, Math.ceil((o.eta - S.ut) / DAY - 0.01));
const ICON = { material: 'hammer', vorrat: 'apfel', wasser: 'tropfen', erz: 'erz', treibstoff: 'zapfsaeule' }, sign = (x, f = fmt2) => (x < 0 ? '−' : '+') + f(Math.abs(x)), days = (n) => `${fmt0(n)} ${Math.round(n) === 1 ? 'Tag' : 'Tage'}`, daysIn = (n) => `${fmt0(n)} ${Math.round(n) === 1 ? 'Tag' : 'Tagen'}`;

export class BaseRoom {
  constructor(app, arg = {}) {
    const g = this.g = app.g, S = g.S; this.app = app; this.b = S.bases.find((x) => x.id === arg.id) ?? S.bases.at(-1); this.page = 'bauen'; this.sig = ''; this.picked = new Set(); this.ground = h('div.gelaendefeld'); this.stores = h('div.speicher'); this.state = h('div.lagebericht'); this.body = h('div.inhalt.bauinhalt'); this.name = h('span', ''); this.sub = h('small', ''); this.hint = h('div.bauhinweis', { hidden: true });
    this.tabs = tabs([['bauen', 'Bauen', 'hammer'], ['leute', 'Leute', 'leute'], ['liefern', 'Liefern', 'kiste'], ['expedition', 'Expedition', 'rover'], ['protokoll', 'Protokoll', 'post']], 'bauen', (id) => { this.page = id; this.setPick(null); this.view.sel = null; this.draw(true); });
    const many = S.bases.length > 1, step = (d) => () => { const i = S.bases.indexOf(this.b); this.swap(S.bases[(i + d + S.bases.length) % S.bases.length]); };
    this.side = h('aside.tafel.bauleitung', h('header', many ? btn('', step(-1), { ic: 'zurueck', cls: 'leise klein', label: 'Vorige Basis' }) : icon('basis', 22), h('button.basisname', { type: 'button', data: { tip: 'Umbenennen' }, onclick: () => askText('Basis umbenennen', 'Name', this.b.name, 'Umbenennen', (n) => { this.b.name = n; g.save(); this.title(); }) }, this.name, this.sub), many ? btn('', step(1), { ic: 'vor', cls: 'leise klein', label: 'Nächste Basis' }) : null), this.tabs, this.body);
    this.el = h('main.raum.basisraum', app.bar('Basis', { ic: 'basis', clock: true }), h('div.baustelle', h('div.gelaenderahmen', this.ground, h('div.messstand', this.stores, this.state), this.hint), this.side));
    this.offs = ['basis', 'expedition', 'technik'].map((e) => g.on(e, () => { this.sig = ''; })); this.side.addEventListener('pointerdown', () => { this.press = true; }); this.release = () => { this.press = false; }; window.addEventListener('pointerup', this.release); window.addEventListener('pointercancel', this.release);
  }
  shown() {
    this.view = new BaseView(this.ground, this.g, this.b); this.bind(); this.title(); this.draw(true); this.app.konrad.place = 'bauecke';
    this.app.konrad.say(['Das ist der Querschnitt durch das Gelände. Oben steht, was Sonne oder Aussicht braucht, unten wohnt und arbeitet es sich strahlungsarm.', 'Für den Anfang empfehle ich ein Solarfeld und ein Wohnquartier, danach ein Labor. Material und Leute kommen per Linienflug.'], { key: 'basis-1' });
  }
  destroy() { this.view?.destroy(); for (const o of this.offs) o(); window.removeEventListener('pointerup', this.release); window.removeEventListener('pointercancel', this.release); }
  swap(b) { this.b = b; this.picked.clear(); this.view.setBase(b); this.setPick(null); this.title(); this.draw(true); }
  title() { const b = this.b; this.name.textContent = b.name; this.sub.textContent = `${BODIES[b.body].name}, ${B.biomeOf(b).name}`; this.sig = ''; }
  resize() { this.view?.resize(); }
  passed() { this.moved = true; }
  frame(dt) { this.view?.frame(dt); if ((this.lazy = (this.lazy ?? 0) + dt) > 0.3) { this.lazy = 0; this.draw(); } }
  key(e, down) { if (down && e.key === 'Escape') this.setPick(null); }
  escape() { if (this.view?.pick || this.view?.sel) { this.setPick(null); this.view.sel = null; this.draw(true); return true; } return false; }

  // ---------- Gelände ----------
  bind() {
    const v = this.view, c = v.cv; let p = null, far = 0; const P = (e) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    c.addEventListener('pointerdown', (e) => { p = P(e); far = 0; try { c.setPointerCapture(e.pointerId); } catch { /* egal */ } });
    c.addEventListener('pointermove', (e) => { const q = P(e); if (e.pointerType !== 'touch') { v.hover = v.cell(q.x, q.y); c.style.cursor = v.hover && (v.pick ? !B.why(this.g.S, this.b, v.pick, v.hover.x, v.hover.y) : B.at(this.b, v.hover.x, v.hover.y)) ? 'pointer' : v.range > 0 ? 'grab' : 'default'; } if (!p) return; far += Math.abs(q.x - p.x) + Math.abs(q.y - p.y); if (far > 6) v.move(q.x - p.x); p = q; });
    c.addEventListener('pointerleave', () => { v.hover = null; }); const up = (e) => { if (p && far <= 6 && e.type === 'pointerup') { const q = P(e), k = v.cell(q.x, q.y); this.tap(k); } p = null; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  }
  tap(k) {
    const v = this.view, S = this.g.S, b = this.b; if (!k) { v.sel = null; this.draw(true); return; }
    if (v.pick) { const id = v.pick, e = B.build(S, b, id, k.x, k.y); if (e) { sfx('nein'); if (B.at(b, k.x, k.y)) { this.setPick(null); this.choose(k); } else toast(e + '.', 'warn'); return; } sfx('bauen'); this.g.save(); if (b.res.material < MODULES[id].mat || S.money < MODULES[id].cost) this.setPick(null); this.draw(true); return; }
    this.choose(B.at(b, k.x, k.y) ? k : null);
  }
  choose(k) { this.view.sel = k; if (k) { sfx('tipp'); if (this.page !== 'bauen') { this.page = 'bauen'; this.tabs.set('bauen'); } } this.draw(true); if (k) this.body.scrollTop = 0; }
  setPick(id) { if (!this.view) return; this.view.pick = id; this.view.sel = null; this.hint.hidden = !id; if (id) { const m = MODULES[id], short = this.b.res.material < m.mat; fill(this.hint, h('span', short ? `Für „${m.name}“ fehlen noch ${fmt1(m.mat - this.b.res.material)} t Baumaterial.` : `„${m.name}“: ein grünes Feld antippen.`), btn('Fertig', () => { this.setPick(null); this.draw(true); }, { cls: 'klein hell' })); } }

  // ---------- Anzeigen ----------
  draw(force) {
    const b = this.b, S = this.g.S, r = B.report(S, b); this.r = r; this.gauges(r); if (this.press && !force) return;
    const c = this.view?.sel, sig = [this.page, b.id, this.view?.pick, c && c.x + ',' + c.y, { bauen: () => [fmt1(b.res.material), MODULE_LIST.map((m) => (S.money >= m.cost ? 1 : 0)).join(''), S.tech.length, Math.floor(S.fp), S.bases.reduce((n, x) => n + Object.values(x.grid).filter((q) => q.t <= 0).length, 0), c && JSON.stringify(B.at(b, c.x, c.y)), c && fmt1(r.eff), Object.keys(b.grid).length], leute: () => [b.crew.join(), r.beds, b.samples.length, this.g.free.length, [...this.picked].join(), b.orders.map((o) => o.kind + left(o, S)).join(), Math.floor(S.money / 2)], liefern: () => [b.orders.map((o) => o.kind + left(o, S)).join(), Math.floor(S.money / 2)], expedition: () => [b.crew.length, b.trip && Math.ceil((b.trip.end - S.ut) / DAY), b.samples.length, Object.keys(b.grid).length], protokoll: () => [b.log.length, b.log[0]?.ut] }[this.page]().join()].join('|');
    if (sig === this.sig && !force) return; this.sig = sig; const y = this.body.scrollTop; fill(this.body, this[this.page]()); this.body.scrollTop = y;
  }
  gauges(r) {
    const b = this.b, cap = r.store, set = (e, t) => { if (e.textContent !== t) e.textContent = t; };
    if (this.gb !== b.id) { this.gb = b.id; this.gg = Object.fromEntries(Object.entries(RES).map(([k, d]) => { const v = h('b'), t = h('small'), i = h('i', { style: { background: d.col } }); return [k, { v, t, i, el: h('div.fass', { data: { tip: `${d.name}: Bestand und Änderung je Tag` } }, icon(ICON[k], 18), h('div', h('span', d.name), v, t), h('div.balken', i)) }]; })); const kw = { v: h('b'), t: h('small'), i: h('i', { style: { background: 'var(--accent)' } }) }; this.gg.strom = { ...kw, el: h('div.fass', { data: { tip: 'Strom: Erzeugung und Bedarf' } }, icon('strom', 18), h('div', h('span', 'Strom'), kw.v, kw.t), h('div.balken', kw.i)) }; fill(this.stores, this.gg.strom.el, Object.keys(RES).map((k) => this.gg[k].el)); }
    for (const k of Object.keys(RES)) { const e = this.gg[k], d = r.day[k]; set(e.v, `${fmt1(b.res[k])} t`); set(e.t, Math.abs(d) < 0.005 ? '' : sign(d)); e.t.className = d < -0.005 ? 'runter' : 'rauf'; e.i.style.width = clamp(b.res[k] / Math.max(1, cap), 0, 1) * 100 + '%'; e.el.classList.toggle('knapp', k === 'vorrat' && b.crew.length > 0 && b.res.vorrat < b.crew.length * EAT * 20); }
    const p = this.gg.strom; set(p.v, `${fmt0(r.use)} kW`); set(p.t, `von ${fmt0(r.gen)}`); p.t.className = r.power < 1 ? 'runter' : ''; p.i.style.width = clamp(r.gen ? r.use / r.gen : r.use ? 1 : 0, 0, 1) * 100 + '%'; p.el.classList.toggle('knapp', r.power < 1);
    const l = []; if (!b.crew.length) l.push(['leute', 'Unbewohnt, läuft auf Sparflamme', 1]); else if (r.need > b.crew.length) l.push(['leute', `${b.crew.length} von ${r.need} Fachleuten`, 0]); if (r.power < 1) l.push(['strom', `Strom reicht zu ${fmt0(r.power * 100)} %`, 1]); if (r.hungry) l.push(['apfel', 'Nichts mehr zu essen', 1]); else if (b.crew.length && r.day.vorrat < 0 && b.res.vorrat / -r.day.vorrat < 60) l.push(['apfel', `Vorräte für ${days(b.res.vorrat / -r.day.vorrat)}`, b.res.vorrat / -r.day.vorrat < 20 ? 1 : 0]); if (b.storm > 0) l.push(['warn', `Sturm, noch ${days(Math.ceil(b.storm))}`, 1]); if (r.money > 0.004) l.push(['geld', `${sign(r.money)} Mio. € am Tag`, 2]); if (r.fp > 0.02) l.push(['fp', `${sign(r.fp)} FP am Tag`, 2]); const broken = B.cells(b).filter((c) => c.kaputt).length; if (broken) l.push(['warn', `${broken} ${broken === 1 ? 'Modul' : 'Module'} beschädigt`, 1]);
    const sig = l.map((x) => x[1]).join(); if (sig !== this.lsig) { this.lsig = sig; fill(this.state, l.map(([ic, t, bad]) => h('span', { class: bad === 1 ? 'schlecht' : bad === 2 ? 'gut' : '' }, icon(ic, 15), t))); }
  }

  /** Stückzahl und Weg zur nächsten Verdopplung */
  ausbau(id) { const a = B.ausbau(this.g.S, id); if (!a.n || !B.leistet(MODULES[id])) return null; return h('div.ausbau', h('div.balken', h('i', { style: { width: a.anteil * 100 + '%' } })), h('small', `${a.n} Stück${a.mal > 1 ? `, Leistung ×${a.mal}` : ''}${a.ziel ? `, noch ${a.rest} bis ×${a.mal * AUSBAU.mal}` : ', voll ausgebaut'}`)); }
  /** Das nächste gesperrte Modul: was es braucht und wie weit wir sind */
  vorschau(a) { return [h('small', icon('schloss', 14), ` Forschung: ${a.weg.length > 1 ? `${a.weg.slice(0, 2).map((t) => t.name).join(', ')}${a.weg.length > 2 ? ` und ${a.weg.length - 2} weitere` : ''}` : a.weg[0].name}`), h('div.ausbau', h('div.balken', h('i', { style: { width: a.anteil * 100 + '%' } })), h('small', a.fehlt ? `${fmt0(Math.floor(this.g.S.fp))} von ${fmt0(a.kosten)} FP, noch ${fmt0(a.fehlt)}` : `${fmt0(a.kosten)} FP, jetzt im Labor bezahlbar`))]; }
  /** Leistungsdaten eines Moduls in Worten */
  facts(m) { const b = this.b, out = [], mal = B.ausbau(this.g.S, m.id).mal, kw = (m.sun ? m.kw * B.sunOf(b) : m.kw) * (m.kw > 0 ? mal : 1); out.push([kw > 0 ? 'strom' : 'strom', `${sign(kw, fmt0)} kW`, kw > 0]); for (const [k, v] of Object.entries(m.make ?? {})) out.push([ICON[k], `${sign(v * mal * (m.ice ? Math.min(B.iceOf(b), 2.4) : 1))} t`, true]); for (const [k, v] of Object.entries(m.use ?? {})) out.push([ICON[k], `${sign(-v)} t`, false]); if (m.beds) out.push(['bett', `${m.beds} Betten`, true]); if (m.store) out.push(['kiste', `+${m.store} t`, true]); if (m.fp) out.push(['fp', `${sign(m.fp * mal * B.potential(b), fmt2)} FP`, true]); if (m.money) out.push(['geld', `${sign(m.money * schub(this.g.S) * mal * (m.view ? 0.7 + 0.3 * Math.min(4, BODIES[b.body].mult) : 1))} Mio. €`, true]); if (m.mood) out.push(['stern', '+10 %', true]); return h('div.leistung', out.map(([ic, t, good]) => h('span', { class: good ? 'gut' : '' }, icon(ic, 14), t))); }
  bauen() {
    const b = this.b, S = this.g.S, v = this.view, c = v?.sel, m = c && B.at(b, c.x, c.y); if (m) return this.detail(c, m); const next = S.sandbox ? null : B.vorschau(S, b);
    const karte = (id) => {
      const d = MODULES[id], lock = d.tech && !S.tech.includes(d.tech), no = d.only && !d.only.includes(b.body) ? `Lohnt sich nur ${d.only.map(auf).join(' und ')}` : d.ice && B.iceOf(b) <= 0 ? `Hier gibt es kein Eis${B.eisorte(b.body).length ? `, wohl aber hier: ${B.eisorte(b.body).join(', ')}` : ''}` : null, short = b.res.material < d.mat || S.money < d.cost;
      return h('button.modul', { type: 'button', class: [v?.pick === id ? 'an' : '', lock || no ? 'zu' + (next?.id === id ? ` naechstes${d.ort === 'oben' ? '' : ' innenriss'}` : '') : short ? 'knapp' : ''].join(' '), 'aria-pressed': String(v?.pick === id), onclick: () => { if (lock) { sfx('klick'); this.app.go('labor', { show: d.tech }); return; } if (no) { sfx('nein'); toast(no + '.', 'info'); return; } sfx('greifen'); this.setPick(v.pick === id ? null : id); this.draw(true); } }, moduleThumb(id, 74, 60, 2), h('span', h('b', d.name), lock && next?.id === id ? this.vorschau(next) : lock ? h('small', icon('schloss', 14), ` Forschung: ${TECH[d.tech].name}`) : no ? h('small', no) : [h('small', `${fmt1(d.mat)} t, ${fmtMoney(d.cost)}, ${days(d.days)}`), this.facts(d), this.ausbau(id)]));
    };
    return [b.res.material < 1 ? h('p.hinweis', 'Das Baumaterial ist verbaut. Nachschub kommt per Linienflug oder aus eigener Schmelze.') : null, next ? [h('h3', 'Als Nächstes'), h('div.modulliste', karte(next.id))] : null, GROUPS.map(([t, l]) => [h('h3', t), h('div.modulliste', l.filter((id) => id !== next?.id).map(karte))])];
  }
  detail(c, m) {
    const b = this.b, d = MODULES[m.m], busy = m.t > 0, rate = this.r.list.find((x) => x.x === c.x && x.y === c.y), k = rate && (d.make || d.fp || d.money) ? this.r.speed(rate) : null, can = B.canRemove(b, c.x, c.y), again = () => { this.g.save(); this.draw(true); };
    return h('div.modulblatt', h('div.modulbild', moduleThumb(m.m, 210, 168, 2)), h('h2', d.name), h('p', d.desc), busy ? h('div', h('p', `Im Bau, noch rund ${days(Math.ceil(m.t))}.`), h('div.balken', h('i', { style: { width: (1 - m.t / d.days) * 100 + '%', background: 'var(--accent)' } }))) : [this.facts(d), this.ausbau(m.m)], k !== null && !busy && !m.off && !m.kaputt ? h('p', `Auslastung ${fmt0(k * 100)} %. ${this.r.power < 1 ? 'Mehr Strom würde helfen.' : this.r.staff < 1 ? 'Mehr Fachleute würden helfen.' : 'Besser wird es nur mit fähigerem Personal.'}`) : null, m.kaputt ? h('p.hinweis', 'Beschädigt. Die Reparatur braucht 0,5 t Material, die Bewohner kümmern sich mit der Zeit selbst darum.') : null,
      h('div.zeile', m.kaputt ? btn('Reparieren', () => { if (this.g.repair(b, c.x, c.y)) sfx('bauen'); else { sfx('nein'); toast('Dafür fehlt Material.', 'warn'); } again(); }, { ic: 'hammer', cls: 'klein haupt', off: b.res.material < 0.5 }) : null, !d.fix && !busy ? btn(m.off ? 'Einschalten' : 'Ausschalten', () => { if (m.off) delete m.off; else m.off = true; sfx('klick'); again(); }, { ic: 'strom', cls: 'klein' }) : null, d.fix ? null : btn('Abreißen', () => confirmBox(`${d.name} abreißen?`, `Rund ${fmt1(d.mat * 0.6)} t Material lassen sich retten. Der Rest ist Erfahrung.`, 'Abreißen', () => { if (B.remove(b, c.x, c.y)) { sfx('weg'); this.view.sel = null; } again(); }, { ic: 'hammer' }), { ic: 'muell', cls: 'klein', off: !can, tip: can ? undefined : B.bedsNeeded(b, c.x, c.y) ? 'Hier schlafen noch Bewohner' : 'Andere Module hängen daran' }), btn('Zurück', () => { this.view.sel = null; this.draw(true); }, { ic: 'zurueck', cls: 'klein leise' })));
  }

  person(p, more, on, fn) { return h(fn ? 'button.mensch' : 'div.mensch', fn ? { type: 'button', class: on ? 'an' : '', 'aria-pressed': String(!!on), onclick: fn } : {}, portrait(p, 44), h('span', h('b', p.name), h('small', `Flug ${p.skill.flug}, Forschung ${p.skill.forschung}, Technik ${p.skill.technik}`)), more); }
  orders(kind) { const b = this.b, S = this.g.S; return b.orders.filter((o) => !kind || o.kind === kind).map((o) => h('div.lieferung', icon({ material: 'hammer', vorrat: 'apfel', crew: 'leute' }[o.kind], 18), h('span', { material: '6 t Baumaterial', vorrat: 'Vorräte und Wasser', crew: `${o.crew.length} ${o.crew.length === 1 ? 'Person' : 'Personen'}` }[o.kind]), h('b', `in ${daysIn(left(o, S))}`))); }
  leute() {
    const b = this.b, g = this.g, S = g.S, beds = B.beds(b), coming = b.orders.reduce((s, o) => s + (o.crew?.length ?? 0), 0), room = beds - b.crew.length - coming, cost = g.orderCost(b, 'crew'), home = cost * 0.5; for (const id of this.picked) if (!g.free.some((p) => p.id === id)) this.picked.delete(id); const n = this.picked.size;
    return [h('h3', 'Bewohner', h('span.marke', `${b.crew.length} von ${beds} Betten`)), b.crew.length ? h('div.leute', b.crew.map((id) => g.person(id)).filter(Boolean).map((p) => this.person(p, btn('', () => confirmBox(`${p.name} heimholen?`, `Der Rückflug kostet ${fmtMoney(home)}.`, 'Heimholen', () => { if (S.money < home) { sfx('nein'); toast('Das Budget reicht nicht.', 'warn'); return; } g.recall(b, p.id); sfx('rasten'); g.save(); this.draw(true); }, { ic: 'haus' }), { ic: 'haus', cls: 'klein leise', off: B.away(b, p.id), tip: B.away(b, p.id) ? 'Ist mit dem Rover unterwegs' : `Heimholen für ${fmtMoney(home)}`, label: `${p.name} heimholen` })))) : h('p.leer', 'Noch wohnt hier niemand. Ohne Leute arbeitet die Basis nur mit einem Viertel ihrer Kraft.'), this.orders('crew'),
      h('h3', 'Linienflug von der Erde'), g.free.length ? [h('div.leute', g.free.map((p) => this.person(p, icon(this.picked.has(p.id) ? 'haken' : 'plus', 18), this.picked.has(p.id), () => { if (this.picked.has(p.id)) this.picked.delete(p.id); else if (n < room) this.picked.add(p.id); else { sfx('nein'); toast(room > 0 ? 'Mehr Betten sind nicht frei.' : 'Es fehlt an Betten. Ein Wohnquartier schafft vier.', 'info', 'bett'); return; } sfx('tipp'); this.draw(true); }))), btn(n ? `${n} schicken für ${fmtMoney(cost)}` : 'Wer soll einziehen?', () => { const e = g.order(b, 'crew', [...this.picked]); if (e) { sfx('nein'); toast(e + '.', 'warn'); return; } this.picked.clear(); sfx('stempel'); toast(`Ankunft in ${daysIn(g.orderDays(b))}.`, 'gut', 'rakete'); g.save(); this.draw(true); }, { cls: 'haupt', ic: 'rakete', off: !n || S.money < cost })] : h('p.leer', 'Auf der Erde ist niemand frei. Im Quartier lässt sich neues Personal einstellen.')];
  }
  liefern() {
    const b = this.b, g = this.g, S = g.S, d = g.orderDays(b), card = (kind, t, text, ic) => { const c = g.orderCost(b, kind); return h('div.angebot', h('span.bild', icon(ic, 28)), h('div', h('b', t), h('p', text)), btn(fmtMoney(c), () => { const e = g.order(b, kind); if (e) { sfx('nein'); toast(e + '.', 'warn'); return; } sfx('stempel'); toast(`Bestellt. Ankunft in ${daysIn(d)}.`, 'gut', 'kiste'); g.save(); this.draw(true); }, { cls: 'haupt klein', ic: 'geld', off: S.money < c, once: true })); };
    return [h('p', `Linienflüge brauchen von der Erde ${days(d)}. Auf dem Rückweg nehmen sie gesammelte Proben mit.`), card('material', '6 t Baumaterial', 'Wände, Rohre, Schrauben. Zwei davon passen sogar.', 'hammer'), card('vorrat', '4 t Vorräte, 1 t Wasser', 'Eintopf, Knäckebrot und eine Tafel Schokolade je Person.', 'apfel'), this.standing(), h('h3', 'Unterwegs'), b.orders.length ? this.orders() : h('p.leer', 'Zurzeit ist nichts unterwegs.'), h('p.matt', 'Wer ohnehin herfliegt, nimmt Frachtmodule aus der Montagehalle mit und entlädt sie direkt neben der Basis. Eigens dafür zu starten kostet meist mehr als der Linienflug.')];
  }
  /** Schalter: Vorräte nachbestellen, bevor sie ausgehen. Praktisch bei langen Reisen. */
  standing() {
    const b = this.b, sw = h('button.schalter', { type: 'button', role: 'switch', 'aria-checked': String(!!b.abo), 'aria-label': 'Dauerauftrag für Vorräte', onclick: () => { b.abo = !b.abo; sw.setAttribute('aria-checked', String(b.abo)); sfx('klick'); this.g.save(); } }, h('i'));
    return h('label.dauerauftrag', h('span', h('b', 'Dauerauftrag'), h('small', 'Bestellt Vorräte nach, bevor sie ausgehen.')), sw);
  }
  expedition() {
    const b = this.b, g = this.g, S = g.S, body = BODIES[b.body], garage = B.cells(b).some((c) => c.m === 'garage' && c.t <= 0 && !c.kaputt), ok = garage && b.crew.length >= 2 && !b.trip, bag = b.samples.length ? [h('h3', 'Im Probenschrank', h('span.marke', String(b.samples.length))), h('div.schrank', b.samples.map((id) => { const x = id.startsWith('fund.') ? FINDS[id.slice(5)] : SAMPLES[id]; return x ? h('span', { data: { tip: x.name } }, itemCanvas(x, 40, 2)) : null; })), h('p.matt', 'Die Proben gehen mit dem nächsten Rückflug zur Erde, oder Sie holen sie mit einem eigenen Schiff ab.')] : null;
    return [b.trip ? h('div.reise', h('h3', `Unterwegs: ${body.biomes[b.trip.biome].name}`), h('div.balken', h('i', { style: { width: clamp((S.ut - b.trip.start) / (b.trip.end - b.trip.start), 0, 1) * 100 + '%', background: 'var(--success)' } })), h('p', `${b.trip.crew.map((id) => g.person(id)?.name).filter(Boolean).join(' und ')} sind in ${daysIn(Math.max(1, Math.ceil((b.trip.end - S.ut) / DAY)))} zurück.`)) : h('p', !garage ? 'Expeditionen brauchen eine Rover-Garage. Danach holen zwei Bewohner Proben aus jeder Gegend dieses Himmelskörpers.' : b.crew.length < 2 ? 'Der Rover steht bereit, aber es fehlen zwei Bewohner, die ihn fahren.' : 'Zwei Bewohner fahren los und bringen nach einigen Tagen Proben mit. Die Gegend bestimmt, welche.'),
      h('div.gegenden', Object.entries(body.biomes).map(([id, z]) => { const l = SAMPLES_OF[b.body].filter((s) => !s.bio || s.bio.includes(id)), have = l.filter((s) => S.coll[s.id]).length, hint = (S.scan[b.body] ?? 0) >= 1 && !S.finds[b.body] && this.findBiome() === id; return h('div.gegend', h('i', { style: { background: z.col[0] } }), h('span', h('b', z.name), h('small', `${have} von ${l.length} Proben bekannt${hint ? ', Auffälligkeit gemeldet' : ''}`)), btn('Losfahren', () => { if (g.expedition(b, id)) { sfx('start'); toast('Die Expedition ist unterwegs.', 'gut', 'rover'); g.save(); } else sfx('nein'); this.draw(true); }, { cls: 'klein ' + (hint ? 'haupt' : ''), off: !ok })); })), bag];
  }
  findBiome() { const f = FINDS[this.b.body], B1 = BODIES[this.b.body]; return f && B1.zones ? B1.zones.find(([to]) => f.deg <= to)?.[1] ?? null : null; }
  protokoll() { const b = this.b; return b.log.length ? h('ul.nachrichten.dunkel', b.log.map((n) => h('li', { class: n.kind }, h('time', fmtDate(n.ut)), h('span', n.text)))) : h('p.leer', 'Noch keine Einträge. Ruhe ist im Weltraum ein gutes Zeichen.'); }
}
