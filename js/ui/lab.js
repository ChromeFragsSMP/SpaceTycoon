// Labor: der Technikbaum. Forschungspunkte werden zu Bauteilen und Basismodulen.
import { h, btn, icon, fill, dialog } from './dom.js';
import { TECHS, TECH, canResearch, wayTo } from '../data/techs.js';
import { PARTS } from '../data/parts.js';
import { MODULE_LIST } from '../data/modules.js';
import { thumb } from '../render/rocketart.js';
import { moduleThumb } from '../render/baseart.js';
import { iceOf } from '../game/base.js';
import { fmt0 } from '../core/util.js';
import { sfx } from '../core/audio.js';

const ERAS = ['Grundlagen', 'Aufbruch', 'Ausbau', 'Siedlung', 'Fernziele'], NS = 'http://www.w3.org/2000/svg';

export class Lab {
  constructor(app, arg = {}) {
    this.app = app; this.g = app.g; this.nodes = new Map(); this.svg = document.createElementNS(NS, 'svg'); this.svg.setAttribute('viewBox', '0 0 500 600'); this.svg.setAttribute('preserveAspectRatio', 'none'); this.svg.setAttribute('aria-hidden', 'true');
    this.tree = h('div.baum', this.svg, ERAS.map((e, i) => [h('h2.epoche', { style: { '--x': i } }, e), TECHS.filter((t) => t.x === i + 1).map((t) => { const b = h('button.technik', { type: 'button', style: { '--x': t.x - 1, '--y': t.y }, onclick: () => { sfx('tipp'); this.select(t.id, true); } }, h('span.bild', icon(t.icon, 26)), h('span', h('b', t.name.replace(/(?<=[a-zäöüß]{4})(?=triebwerk|technik|werk$)/, '\u00ad')), h('small', ''))); this.nodes.set(t.id, b); return b; })]));
    this.side = h('aside.tafel.akte'); this.el = h('main.raum.labor', app.bar('Labor', { ic: 'fp' }), h('div.laborraum', h('div.baumfeld', this.tree), this.side));
    const S = this.g.S, open = TECHS.filter((t) => canResearch(S, t)); this.way = arg.way ?? [this.g.goal?.tech]; this.cur = arg.show ?? wayTo(S, this.way)[0]?.id ?? (open.find((t) => t.cost <= S.fp) ?? open[0] ?? TECHS[0]).id; this.draw(); this.select(this.cur, false);
  }
  shown() {
    if (this.arrived) return; this.arrived = true; this.nodes.get(this.cur)?.scrollIntoView({ block: 'center', inline: 'center' });
    const k = this.app.konrad; k.place = 'laborecke'; const goal = this.g.goal; if (!this.g.S.tech.length) k.say(`Jede Technik bringt neue Bauteile oder Module für Basen. Mein Vorschlag ist gelb umrandet: „${TECH[this.cur].name}“${goal?.tech ? `, der Weg zur nächsten Etappe „${goal.name}“` : ''}.`, { key: 'labor-1' });
  }
  state(t) { const S = this.g.S; return S.tech.includes(t.id) ? 'da' : !canResearch(S, t) ? 'zu' : t.cost <= S.fp ? 'bereit' : 'offen'; }
  draw() {
    const S = this.g.S, P = (t) => [(t.x - 1) * 100 + 50, t.y * 100 + 50]; this.svg.replaceChildren();
    for (const pass of [0, 1]) for (const t of TECHS) for (const r of t.req) { const on = S.tech.includes(r); if (on !== !!pass) continue; const [x0, y0] = P(TECH[r]), [x1, y1] = P(t), p = document.createElementNS(NS, 'path'), m = Math.min(48, (x1 - x0) / 2); p.setAttribute('d', `M${x0} ${y0} C${x0 + m} ${y0} ${x1 - m} ${y1} ${x1} ${y1}`); p.setAttribute('class', S.tech.includes(t.id) ? 'da' : on ? 'frei' : ''); this.svg.append(p); }
    for (const t of TECHS) { const b = this.nodes.get(t.id), s = this.state(t); b.className = `technik ${s}${t.id === this.cur ? ' gewaehlt' : ''}`; b.querySelector('small').textContent = s === 'da' ? 'erforscht' : `${fmt0(t.cost)} FP`; b.setAttribute('aria-label', `${t.name}, ${s === 'da' ? 'erforscht' : fmt0(t.cost) + ' Forschungspunkte'}`); }
  }
  get small() { return matchMedia('(max-width: 860px)').matches; }
  select(id, open) {
    this.cur = id; this.draw(); const t = TECH[id]; if (this.small) { if (open) { this.sheet?.close(); this.sheet = dialog({ title: t.name, ic: t.icon, body: h('div.akte.blatt', this.content(t)), actions: this.actions(t) }); } return; }
    fill(this.side, h('header', icon(t.icon, 22), h('h2', t.name)), h('div.inhalt', this.content(t)), h('footer.aktenfuss', this.actions(t).map((a) => btn(a.t, a.fn, { ic: a.ic, cls: (a.cls ?? '') + ' gross', off: a.off }))));
  }
  content(t) {
    const S = this.g.S, mods = MODULE_LIST.filter((m) => m.tech === t.id), have = S.tech.includes(t.id);
    return [h('p', t.desc), t.parts.length ? [h('h3', t.parts.length === 1 ? 'Neues Bauteil' : 'Neue Bauteile'), h('div.neuteile', t.parts.map((id) => { const d = PARTS[id]; return h('div', thumb([[id, 0, 0, 0]], 54, 54, 2), h('span', h('b', d.name), h('small', d.desc))); }))] : null,
      mods.length ? [h('h3', mods.length === 1 ? 'Neues Modul für Basen' : 'Neue Module für Basen'), h('div.neuteile', mods.map((m) => h('div', moduleThumb(m.id, 54, 44, 2), h('span', h('b', m.name), h('small', m.desc)))))] : null,
      mods.some((m) => m.ice) ? this.eis() : null,
      have || !t.req.length ? null : [h('h3', 'Voraussetzung'), h('div.zeile.bedarf', t.req.map((r) => h('button.marke', { type: 'button', class: S.tech.includes(r) ? 'gut' : 'schlecht', onclick: () => { sfx('tipp'); this.select(r, true); } }, icon(S.tech.includes(r) ? 'haken' : 'schloss', 15), TECH[r].name)))]];
  }
  /** Lohnt sich ein Eisbohrer? Das gehört vor den Kauf, nicht danach. */
  eis() {
    const S = this.g.S, l = S.bases.map((b) => [b.name, iceOf(b) > 0]), gut = l.filter((x) => x[1]).map((x) => `„${x[0]}“`), arm = l.filter((x) => !x[1]).map((x) => `„${x[0]}“`);
    return h('p.hinweis', `Gebohrt wird nur, wo Eis im Boden liegt, auf dem Mond etwa am Südpol.${gut.length ? ` Eis gibt es bei ${gut.join(', ')}.` : ''}${arm.length ? ` Kein Eis gibt es bei ${arm.join(', ')}.` : ''}`);
  }
  actions(t) {
    const S = this.g.S, s = this.state(t); if (s === 'da') return [{ t: MODULE_LIST.some((m) => m.tech === t.id) && !t.parts.length ? 'Zum Raumfahrtzentrum' : 'In die Montagehalle', ic: 'rakete', cls: 'hell', fn: () => this.app.go(MODULE_LIST.some((m) => m.tech === t.id) && !t.parts.length ? 'zentrum' : 'halle') }];
    return [{ t: s === 'zu' ? 'Voraussetzung fehlt' : s === 'offen' ? `Es fehlen ${fmt0(t.cost - S.fp)} FP` : `Erforschen für ${fmt0(t.cost)} FP`, ic: s === 'bereit' ? 'fp' : 'schloss', cls: 'haupt', off: s !== 'bereit', fn: () => this.research(t) }];
  }
  research(t) {
    if (!this.g.research(t.id)) { sfx('nein'); return; } sfx('forschung'); this.g.save(); this.draw(); const b = this.nodes.get(t.id); b.classList.add('frisch'); setTimeout(() => b.classList.remove('frisch'), 900); this.select(t.id, false);
    const next = wayTo(this.g.S, this.way)[0], actions = next ? [{ t: 'Ansehen', ic: 'fp', fn: () => { this.select(next.id, true); this.nodes.get(next.id).scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); } }] : []; // Die Auswahl wechselt nur auf Wunsch: Unter der Maus würde aus dem Knopf sonst ein Kaufknopf
    const p = this.g.goal, k = this.app.konrad; k.place = 'laborecke'; if (p?.tech === t.id) k.say(`Damit ist der Weg frei für „${p.name}“.`, { mood: 'froh', ms: 6000, now: true }); else k.say(`„${t.name}“ ist verstanden. ${next ? `Als Nächstes empfehle ich „${next.name}“.` : t.parts.length ? 'Die Bauteile liegen in der Montagehalle.' : 'Die Pläne liegen in jeder Basis bereit.'}`, { mood: 'froh', ms: next ? 9000 : 5000, now: true, actions });
  }
  resize() { this.select(this.cur, false); }
}
