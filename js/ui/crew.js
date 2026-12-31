// Quartier: Dienstausweise der Besatzung, Einstellung neuer Leute.
import { h, btn, icon, fill, toast } from './dom.js';
import { portrait, jobOf } from '../render/people.js';
import { SKILLS } from '../data/people.js';
import { shipNow } from '../game/state.js';
import { am, auf } from '../data/sprache.js';
import { DAY, fmt0, fmt2, fmtMoney } from '../core/util.js';
import { sfx } from '../core/audio.js';
import { gehalt } from '../data/wirtschaft.js';

/** Was die Fähigkeiten bewirken, für alle sichtbar und nicht nur unter dem Mauszeiger */
export const skillLegend = () => h('dl.faehigkeiten', Object.values(SKILLS).map((s) => h('div', h('dt', s.name), h('dd', s.desc))));

const TITLE = { flug: 'Cockpit', forschung: 'Wissenschaft', technik: 'Bordtechnik' };

export class Crew {
  constructor(app) { this.app = app; this.g = app.g; this.list = h('div.ausweise'); this.head = h('div.kopfzeile'); this.el = h('main.raum.quartier', app.bar('Quartier', { ic: 'crew', clock: true }), h('div.rollraum', this.head, this.list)); this.draw(); this.off = this.g.on('leute', () => this.draw()); }
  destroy() { this.off(); }
  passed() { if (this.g.S.crew.some((p) => p.at === 'erholung')) this.dirty = true; }
  frame(dt) { if (this.dirty && (this.lazy = (this.lazy ?? 0) + dt) > 0.7) { this.lazy = 0; this.dirty = false; this.draw(); } }
  shown() { const k = this.app.konrad; if (this.g.S.stats.starts) k.say('Mit jeder Reise sammeln die Leute Erfahrung. Wer gut fliegt, wendet die Rakete schneller, wer gut forscht, bringt mehr Punkte heim, und wer Technik kann, hält eine Basis am Laufen.', { key: 'quartier-1' }); }
  /** Wo steckt die Person gerade? */
  place(p) {
    const S = this.g.S; if (p.at === 'erde') return ['bereit', 'haken', 'gut']; if (p.at === 'erholung') { const d = Math.max(1, Math.ceil((p.back - S.ut) / DAY)); return [`erholt sich noch ${fmt0(d)} ${d === 1 ? 'Tag' : 'Tage'}`, 'bett', 'gelb']; }
    if (p.at === 'unterwegs') return ['im Linienflug', 'rakete', '']; const b = S.bases.find((x) => x.crew.includes(p.id)); if (b) return [`Basis „${b.name}“`, 'basis', '']; const st = S.stations.find((x) => x.crew.includes(p.id)); if (st) return [`Station „${st.name}“`, 'station', ''];
    const s = S.ships.find((x) => x.crew.includes(p.id)), n = s && shipNow(s, S.ut); return s ? [`„${s.name}“, ${n.body.star ? 'unterwegs' : n.landed ? auf(n.body.id) : am(n.body.id)}`, 'rakete', ''] : ['im Einsatz', 'rakete', ''];
  }
  draw() {
    const S = this.g.S, c = this.g.hireCost(), full = S.crew.length >= 40;
    fill(this.head, h('p', `${S.crew.length} ${S.crew.length === 1 ? 'Mensch' : 'Menschen'} mit Helm, davon ${this.g.free.length} startbereit.${S.sandbox ? '' : ` Gehälter: ${fmt2(S.crew.length * gehalt(S))} Mio. € am Tag.`}`), btn(`Einstellen für ${fmtMoney(c)}`, () => { const p = this.g.hire(); if (!p) { sfx('nein'); toast('Das Budget reicht nicht.', 'warn'); return; } sfx('stempel'); toast(`${p.name} hat unterschrieben.`, 'gut', 'stift'); this.g.save(); this.draw(); this.list.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, { cls: 'haupt', ic: 'plus', once: true, off: full || S.money < c }), skillLegend());
    fill(this.list, S.crew.map((p, nr) => {
      const job = jobOf(p), [t, ic, cls] = this.place(p), need = 10 * (p.skill.flug + p.skill.forschung + p.skill.technik - 3) ** 1.4 + 12;
      return h('article.ausweis', h('header', h('span', 'Agentur für bemannte Zuversicht'), h('span', 'Nr. ' + String(nr + 1).padStart(3, '0'))), h('div.passbild', portrait(p, 104, { tired: p.at === 'erholung' })),
        h('div', h('h3', p.name), h('small', TITLE[job]), h('div.koennen', Object.entries(SKILLS).map(([k, s]) => h('div', { data: { tip: s.desc } }, h('span', s.name), h('span.punkte', { 'aria-label': `${p.skill[k]} von 5` }, Array.from({ length: 5 }, (_, i) => h('i', { class: i < p.skill[k] ? 'voll' : '' }))))))),
        h('p.lebenslauf', p.bio), h('footer', h('span.marke', { class: cls }, icon(ic, 15), t), h('small', `${p.trips} ${p.trips === 1 ? 'Reise' : 'Reisen'}`), h('div.balken', { data: { tip: `Erfahrung bis zur nächsten Stufe: ${fmt0(p.xp)} von ${fmt0(need)}` } }, h('i', { style: { width: Math.min(100, p.xp / need * 100) + '%' } }))));
    }));
  }
}
