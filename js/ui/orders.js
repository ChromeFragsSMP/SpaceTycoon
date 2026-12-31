// Auftragsbüro: Pinnwand mit Kundschaft, dazu die großen Etappen.
import { h, btn, icon, fill, tabs, confirmBox, toast } from './dom.js';
import { STORY, achievements } from '../data/story.js';
import { awardWall } from './museum.js';
import { PRESETS } from '../data/presets.js';
import { MAX_ACTIVE } from '../game/contracts.js';
import { DAY, menge, fmt0, fmtMoney, fmtDate } from '../core/util.js';
import { sfx } from '../core/audio.js';
import { giveBackFee, praemie } from '../data/wirtschaft.js';

export class Orders {
  constructor(app) {
    this.app = app; this.g = app.g; this.g.refreshOffers(); this.body = h('div.brett'); const S = this.g.S, a = achievements(S); this.page = S.sandbox ? 'etappen' : 'post';
    this.el = h('main.raum.buero', app.bar(S.sandbox ? `Erfolge, ${a.done} von ${a.total}` : 'Aufträge', { ic: S.sandbox ? 'orden' : 'post', clock: true }), tabs(S.sandbox ? [['etappen', 'Etappen', 'stern'], ['orden', 'Orden', 'orden']] : [['post', 'Aufträge', 'post'], ['etappen', 'Etappen', 'stern']], this.page, (id) => { this.page = id; this.draw(); }), this.body); this.draw(); this.offs = ['auftrag', 'angebote', 'auftrag-weg'].map((e) => this.g.on(e, () => { this.dirty = true; }));
  }
  shown() { const k = this.app.konrad; if (this.g.S.sandbox) k.say('Geld und Forschung sind geregelt. Übrig bleiben die Etappen und Orden, in beliebiger Reihenfolge.', { key: 'erfolge-1' }); else if (!this.g.S.contracts.length) k.say('Bis zu vier Aufträge nehmen wir gleichzeitig an. Bezahlt wird bei Erfüllung, automatisch und meistens pünktlich.', { key: 'buero-1' }); }
  destroy() { for (const o of this.offs) o(); }
  passed() { this.dirty = true; }
  frame(dt) { if (this.dirty && (this.lazy = (this.lazy ?? 0) + dt) > 0.7) { this.lazy = 0; this.dirty = false; this.draw(); } }
  draw() { fill(this.body, this.page === 'post' ? this.board() : this.page === 'orden' ? awardWall(this.g.S) : this.story()); }
  sheet(c, active) {
    const S = this.g.S, left = Math.max(0, Math.ceil((c.due - S.ut) / DAY)), full = S.contracts.length >= MAX_ACTIVE;
    return h('article.zettel', { class: active ? 'laeuft' : '' }, h('header', h('span.bild', icon(c.icon, 24)), h('div', h('small', c.client), h('h3', c.title))), h('p', c.text), c.goal.n && c.goal.samples && active ? h('div.fortschritt', h('div.balken', h('i', { style: { width: Math.min(100, (c.have ?? 0) / c.goal.n * 100) + '%' } })), h('small', `${c.have ?? 0} von ${c.goal.n}`)) : null,
      h('div.lohn', h('b', '+' + fmtMoney(c.eur)), h('b', `+${fmt0(c.fp)} FP`), h('span', { class: active && left < 15 ? 'eilig' : '' }, icon('uhr', 15), active ? (left > 1 ? `noch ${menge(Math.round(left), 'Tag', 'Tage')}` : 'letzter Tag') : `${menge(Math.round(left), 'Tag', 'Tage')} Zeit`), S.sandbox ? null : h('small.pfand', `sonst −${fmtMoney(giveBackFee(c))}`)),
      h('footer', active ? btn('Zurückgeben', () => confirmBox('Auftrag zurückgeben?', `${c.client} wird enttäuscht sein, aber gefasst. Als Entschädigung zahlen wir ${fmtMoney(giveBackFee(c))}.`, 'Zurückgeben', () => { this.g.giveBack(c.id); sfx('weg'); this.draw(); }, { ic: 'post' }), { cls: 'klein hell' }) : btn('Annehmen', () => { if (this.g.accept(c.id)) { sfx('stempel'); toast(`Angenommen: ${c.title}`, 'gut', 'post'); this.g.save(); this.draw(); } }, { cls: 'klein haupt', ic: 'stift', off: full, tip: full ? 'Mehr als vier Aufträge gleichzeitig nimmt das Büro nicht an.' : undefined })));
  }
  board() {
    const S = this.g.S, wait = Math.max(0, Math.ceil(12 - (S.ut - S.offerUt) / DAY));
    return [h('section', h('h2', 'Laufend', h('span.marke', `${S.contracts.length} von ${MAX_ACTIVE}`)), S.contracts.length ? h('div.zettelwand', S.contracts.map((c) => this.sheet(c, true))) : h('p.leer', 'Noch nichts angenommen. Die Kundschaft wartet unten, teils mit Kuchen.')),
      h('section', h('h2', 'Angebote', h('span.marke', wait ? `neue Post in ${wait} ${wait === 1 ? 'Tag' : 'Tagen'}` : 'neue Post ist da'), btn('Kundschaft anrufen, 0,3 Mio. €', () => { if (this.g.askOffers()) { sfx('papier'); this.draw(); } else sfx('nein'); }, { cls: 'klein glas', ic: 'funk', once: true, off: S.money < 0.3, tip: 'Holt sofort vier neue Angebote ein' })), S.offers.length ? h('div.zettelwand', S.offers.map((c) => this.sheet(c, false))) : h('p.leer', 'Alle Angebote sind vergeben. Neue Post kommt regelmäßig.'))];
  }
  story() {
    const S = this.g.S, cur = this.g.goal;
    return h('ol.etappenliste', STORY.map((m) => { const t = S.done[m.id], now = m === cur, tip = m.tip && PRESETS.find((p) => p.id === m.tip); return h('li', { class: t !== undefined ? 'fertig' : now ? 'jetzt' : '' }, h('span.bild', icon(t !== undefined ? 'haken' : now ? 'ziel' : 'stern', 22)), h('div', h('h3', m.name), h('p', t !== undefined ? m.done : m.goal), now && tip ? h('div.zeile', btn(`„${tip.name}“ bauen`, () => this.app.go('halle', { preset: tip.id }), { cls: 'klein haupt', ic: 'rakete' })) : null), h('small', t !== undefined ? fmtDate(t) : S.sandbox ? 'noch offen' : `+${fmtMoney(praemie(S, m))}, +${fmt0(m.fp)} FP`)); }));
  }
}
