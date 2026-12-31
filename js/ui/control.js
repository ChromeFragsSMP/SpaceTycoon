// Kontrollzentrum: Karte des Sonnensystems, Flotte, Basen, Stationen, Satelliten.
import { h, btn, icon, fill, tabs, toast, confirmBox } from './dom.js';
import { MapView } from '../render/mapview.js';
import { thumb } from '../render/rocketart.js';
import { portrait } from '../render/people.js';
import { BODIES, biomeAt } from '../data/bodies.js';
import { shipNow, unpackCraft } from '../game/state.js';
import { report } from '../game/base.js';
import { Orbit } from '../sim/orbit.js';
import { am, auf, um } from '../data/sprache.js';
import { globe, recovered } from './endings.js';
import { Mission, salvage } from '../game/mission.js';
import { menge, fmt0, fmt1, fmt2, fmtDist, fmtMoney } from '../core/util.js';
import { sfx } from '../core/audio.js';
import { gehalt, satPay } from '../data/wirtschaft.js';

export class Control {
  constructor(app, arg = {}) {
    this.app = app; this.g = app.g; const S = this.g.S; this.sel = arg.id ?? null; this.page = arg.page ?? (S.ships.length ? 'schiffe' : S.bases.length ? 'basen' : S.stations.length ? 'stationen' : S.sats.length ? 'satelliten' : 'schiffe');
    this.chart = h('div.kartenfeld'); this.list = h('div.inhalt.flottenliste'); this.card = h('div.kartenblatt', { hidden: true }); this.tabs = tabs(this.tabList(), this.page, (id) => { this.page = id; this.sel = null; this.draw(); });
    this.nav = h('div.kartennavi', btn('Sonnensystem', () => this.map.setFocus('sonne'), { ic: 'karte', cls: 'glas klein' }), btn('Erde', () => this.map.setFocus('erde'), { ic: 'haus', cls: 'glas klein' }));
    this.el = h('main.raum.kontrolle', app.bar('Kontrollzentrum', { ic: 'karte', clock: true }), h('div.leitstand', this.chart, h('aside.tafel.flotte', this.tabs, this.list)), this.nav, this.card); this.draw();
    this.offs = ['basis', 'station', 'leute', 'satellit'].map((e) => this.g.on(e, () => { this.dirty = true; }));
  }
  tabList() { const S = this.g.S, n = (l) => (l.length ? String(l.length) : null); return [['schiffe', 'Schiffe', 'rakete', n(S.ships)], ['basen', 'Basen', 'basis', n(S.bases)], ['stationen', 'Stationen', 'station', n(S.stations)], ['satelliten', 'Satelliten', 'satellit', n(S.sats)]]; }
  shown() {
    this.map = new MapView(this.chart, this.g, null, { onPick: (p) => this.picked(p) }); this.map.panels = [...this.el.querySelectorAll('.kartennavi > *, .kartenblatt')]; const s = this.g.S.ships[0]; if (s && !BODIES[s.body].star) this.map.setFocus(s.body); else this.map.setFocus(this.g.S.done.mond ? 'sonne' : 'erde'); this.map.z = this.map.zt;
    this.app.konrad.say('Hier sehen Sie alles, was unterwegs ist. Oben rechts lässt sich die Zeit vorspulen. Schiffe, die übernommen werden, warten geduldig, wo man sie abgestellt hat.', { key: 'kontrolle-1' });
  }
  destroy() { this.map?.destroy(); for (const o of this.offs) o(); }
  resize() { this.map?.resize(); }
  passed() { this.dirty = true; }
  frame(dt) { this.map?.frame(dt); if (this.dirty && (this.lazy = (this.lazy ?? 0) + dt) > 0.8 && !this.list.matches(':active')) { this.lazy = 0; this.dirty = false; this.draw(); } }
  focus(id) { this.map?.setFocus(id); }

  where(s) {
    const S = this.g.S, n = shipNow(s, S.ut), b = n.body; if (n.landed) return [b, `Steht ${auf(b.id)}, ${biomeAt(b, n.th)?.name ?? ''}`]; if (n.end === 'boden') return [b, `Wiedereintritt ${am(b.id)}, unbeaufsichtigt`]; if (b.star) return [b, 'Unterwegs im Sonnensystem'];
    const o = new Orbit(b.mu, n.x, n.y, n.vx, n.vy, S.ut); return [b, o.a > 0 && o.rp > b.R + b.safeAlt && o.ra < b.soi ? `Umlaufbahn ${um(b.id)}` : `Auf Reisen ${am(b.id)}`];
  }
  draw() { this.tabs.set && this.tabKey !== JSON.stringify(this.tabList()) && this.redrawTabs(); fill(this.list, this[this.page]()); }
  redrawTabs() { this.tabKey = JSON.stringify(this.tabList()); const t = tabs(this.tabList(), this.page, (id) => { this.page = id; this.sel = null; this.draw(); }); this.tabs.replaceWith(t); this.tabs = t; }
  row(id, art, name, sub, focus, more) { const on = this.sel === id; return h('article.posten', { class: on ? 'an' : '' }, h('button.postenkopf', { type: 'button', 'aria-expanded': String(on), onclick: () => { sfx('tipp'); this.sel = on ? null : id; if (!on) this.focus(focus); this.draw(); } }, h('span.bildchen', art), h('span', h('b', name), h('small', sub)), icon(on ? 'hoch' : 'runter', 16)), on ? h('div.mehr', more()) : null); }
  faces(ids) { const l = ids.map((id) => this.g.person(id)); return ids.length ? h('div.gesichter', l.map((p) => (p ? h('span', { data: { tip: p.name } }, portrait(p, 38)) : h('span.gastbild', { data: { tip: 'Zahlender Gast' } }, icon('koffer', 18))))) : h('p.matt', 'Niemand an Bord.'); }

  schiffe() {
    const S = this.g.S; if (!S.ships.length) return h('p.leer', 'Alle Schiffe sind zu Hause. Wer einen Flug im Menü verlässt, findet sein Schiff hier wieder.');
    return S.ships.map((s) => { const [b, t] = this.where(s); const home = s.landed && s.body === 'erde', worth = home ? salvage(unpackCraft(s, S.ut)) : null; return this.row(s.id, thumb(s.parts.map((q) => [q[0], q[1], q[2], !!q[3]]), 40, 52, 2), s.name, t, b.id, () => [this.faces(s.crew), s.samples.length ? h('p', icon('stein', 16), ` ${s.samples.length} ${s.samples.length === 1 ? 'Probe' : 'Proben'} an Bord`) : null, home ? h('p', `Zu Hause gelandet, ${fmtDist(worth.km * 1000)} vom Startplatz. Die Bergung bringt ${fmt0(worth.k * 100)} % des Materialwerts ein, dazu Leute und Proben.`) : null, h('div.zeile', home ? btn(S.sandbox ? 'Bergen' : `Bergen, +${fmtMoney(worth.val)}`, () => { const m = Mission.resume(this.g, s), r = m.recover(); if (r) { sfx('stempel'); recovered(this.app, r, m); } this.draw(); }, { cls: 'haupt klein', ic: 'bergen', once: true }) : null, btn('Übernehmen', () => this.app.go('flug', { ship: s }), { cls: home ? 'klein' : 'haupt klein', ic: 'play' }), home ? null : btn(s.crew.length ? `Rettungsdienst, ${fmtMoney(this.g.rescueCost(s))}` : 'Aufgeben', () => confirmBox(s.crew.length ? 'Rettungsdienst rufen?' : 'Schiff aufgeben?', s.crew.length ? 'Die Besatzung und ihre Proben kommen heim, das Schiff bleibt zurück und ist verloren.' : 'Das Schiff wird aus der Flotte gestrichen. Zurückholen lässt es sich danach nicht mehr.', s.crew.length ? 'Abholen lassen' : 'Aufgeben', () => { const e = this.g.rescue(s); if (e) { sfx('nein'); toast(e + '.', 'warn'); } else sfx('weg'); this.g.save(); this.draw(); }), { cls: 'klein', ic: s.crew.length ? 'helm' : 'muell' }))]); });
  }
  basen() {
    const S = this.g.S; if (!S.bases.length) return h('p.leer', 'Noch keine Basis. Der „Packesel“ bringt einen Bausatz zum Mond, sobald „Basisbau“ erforscht ist.');
    return S.bases.map((b) => { const r = report(S, b), hungry = b.crew.length && b.res.vorrat < 0.4, days = r.day.vorrat < 0 ? b.res.vorrat / -r.day.vorrat : Infinity; return this.row(b.id, globe(b.body, 42), b.name, `${BODIES[b.body].name}, ${b.crew.length} ${b.crew.length === 1 ? 'Bewohner' : 'Bewohner'}${hungry ? ', Vorräte fast leer' : ''}`, b.body, () => [this.faces(b.crew), h('p', `Strom: ${fmt0(r.use)} von ${fmt0(r.gen)} kW verbraucht${r.power < 1 ? ', das ist zu knapp' : ''}. Vorräte ${days === Infinity ? 'reichen dauerhaft' : `für ${menge(Math.round(days), 'Tag', 'Tage')}`}.`), h('div.zeile', btn('Basis öffnen', () => this.app.go('basis', { id: b.id }), { cls: 'haupt klein', ic: 'basis' }))]); });
  }
  stationen() {
    const S = this.g.S; if (!S.stations.length) return h('p.leer', 'Noch keine Station. Das Stationsmodul setzt man in einer Umlaufbahn aus. Danach dient es als Tankstelle und Labor.');
    const act = (e) => { if (e) { sfx('nein'); toast(e + '.', 'warn'); } else sfx('bauen'); this.g.save(); this.draw(); };
    return S.stations.map((st) => this.row(st.id, globe(st.body, 42), st.name, `${um(st.body)[0].toUpperCase() + um(st.body).slice(1)}, Stufe ${st.lvl}, ${st.crew.length} an Bord`, st.body, () => [this.faces(st.crew), h('p', `Treibstoff ${fmt1(st.fuel)} von ${fmt0(this.g.stationMax(st))} t, Platz für ${3 * st.lvl} Leute.${st.crew.length ? '' : ' Ohne Besatzung ruht die Forschung.'}`), h('div.zeile', btn(`Tanklieferung, ${fmtMoney(this.g.tankerCost(st))}`, () => act(this.g.tanker(st)), { cls: 'klein haupt', ic: 'zapfsaeule', once: true, off: st.fuel >= this.g.stationMax(st) - 0.5 }), st.lvl < 4 ? btn(`Ausbauen, ${fmtMoney(this.g.upgradeCost(st))}`, () => act(this.g.upgradeStation(st)), { cls: 'klein', ic: 'hammer', once: true, off: S.money < this.g.upgradeCost(st) }) : null, st.crew.length ? btn(`Heimflug, ${fmtMoney(this.g.homeCost(st))}`, () => act(this.g.crewHome(st, st.crew[0])), { cls: 'klein', ic: 'haus', once: true, tip: `Holt ${this.g.person(st.crew[0])?.name ?? 'jemanden'} zur Erde` }) : null)]));
  }
  satelliten() {
    const S = this.g.S, rate = (s) => satPay(S, s, S.ut); if (!S.sats.length) return h('p.leer', 'Noch keine Satelliten. Sie verdienen Geld, während andere schlafen, und kartieren nebenbei das Gelände.');
    return [h('p.summe', `Zusammen ${fmt2(S.sats.reduce((a, s) => a + rate(s), 0))} Mio. € am Tag. Die Einnahmen lassen mit den Jahren nach.${S.sandbox ? '' : ` Dagegen stehen ${fmt2(S.crew.length * gehalt(S))} Mio. € Gehälter am Tag.`}`), ...[...S.sats].reverse().map((s) => { const b = BODIES[s.body], k = S.scan[s.body] ?? 0; return this.row(s.id, globe(s.body, 42), s.name, `${um(s.body)[0].toUpperCase() + um(s.body).slice(1)}, ${fmt2(rate(s))} Mio. € am Tag`, s.body, () => [h('p', `Bisher ${fmtMoney(s.got)} verdient.`), b.landable && b.id !== 'erde' ? h('p', k >= 1 ? `${b.name} ist vollständig kartiert.` : `Karte ${des2(b)} zu ${fmt0(k * 100)} % fertig.`) : null]); })];
  }
  /** Antippen auf der Karte öffnet den passenden Eintrag oder das Datenblatt */
  picked(p) {
    const c = this.card; c.hidden = true; if (!p) return; const go = (page, id) => { this.page = page; this.sel = id; this.redrawTabs(); this.draw(); this.list.querySelector('.an')?.scrollIntoView({ block: 'nearest' }); };
    if (p.ship) go('schiffe', p.ship.id); else if (p.base) go('basen', p.base.id); else if (p.station) go('stationen', p.station.id); else if (p.sat) go('satelliten', p.sat.id);
    else if (p.body) { const b = p.body, S = this.g.S; c.hidden = false; fill(c, h('header', h('b', b.name), h('button.zu', { type: 'button', 'aria-label': 'Schließen', onclick: () => { c.hidden = true; } }, icon('zu', 16))), h('p', b.info), h('p.matt', [`Schwerkraft ${fmt2(b.g / 9.81)} g`, b.atmo ? 'mit Luft' : b.star ? null : 'ohne Luft', S.visited[b.id] !== undefined && b.id !== 'erde' ? 'schon besucht' : null].filter(Boolean).join(', ')), btn('Näher heran', () => this.focus(b.id), { cls: 'klein', ic: 'lupe' })); }
  }
}
const des2 = (b) => (['venus', 'erde'].includes(b.id) ? 'der ' + b.name : b.id === 'mond' ? 'des Mondes' : 'von ' + b.name);
