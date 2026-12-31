// Hauptbildschirm: das Raumfahrtzentrum mit seinen Häusern und der nächsten großen Etappe.
import { praemie } from '../data/wirtschaft.js';
import { h, btn, icon, fill, dialog } from './dom.js';
import { face } from './konrad.js';
import { HubView, HOUSES } from '../render/hubview.js';
import { TECHS, canResearch, missingTech, wayTo } from '../data/techs.js';
import { PARTS } from '../data/parts.js';
import { PRESETS } from '../data/presets.js';
import { designCost } from '../sim/vessel.js';
import { achievements } from '../data/story.js';
import { fmt0, fmtMoney, fmtDate, menge } from '../core/util.js';
import { sfx } from '../core/audio.js';

const NAMES = { halle: ['Montagehalle', 'rakete'], flug: ['Startrampe', 'hoehe'], kontrolle: ['Kontrollzentrum', 'karte'], labor: ['Labor', 'fp'], crew: ['Quartier', 'crew'], auftraege: ['Aufträge', 'post'], museum: ['Museum', 'museum'] };

export class Hub {
  constructor(app) {
    app.g.rescueBudget(30); this.app = app; this.stage = h('div.buehne'); this.signs = h('div.schilder'); this.card = h('section.zielkarte');
    this.el = h('main.raum.zentrum', app.bar('Raumfahrtzentrum', { back: false, clock: true, extra: [btn('', () => this.news(), { ic: 'post', cls: 'leise', tip: 'Nachrichten', label: 'Nachrichten', size: 22 }), btn('', () => app.settings(), { ic: 'regler', cls: 'leise', tip: 'Einstellungen', label: 'Einstellungen', size: 22 })] }), h('div.platz', this.stage, this.signs, this.card));
    this.tags = HOUSES.map((b) => { const e = h('button.schild', { type: 'button', class: b.row ? 'unten' : 'oben', onclick: () => this.enter(b.id), onpointerenter: () => { if (this.view) this.view.hover = b.id; }, onpointerleave: () => { if (this.view) this.view.hover = null; } }, icon(NAMES[b.id][1], 18), h('span', h('b', b.id === 'auftraege' && app.g.S.sandbox ? 'Erfolge' : NAMES[b.id][0]), h('small', '')), h('i.plakette', { hidden: true })); this.signs.append(e); return { b, e }; });
    this.info(); this.goalCard(); this.offs = ['orden', 'etappe', 'technik', 'angebote', 'auftrag', 'leute', 'fp'].map((k) => app.g.on(k, () => { this.info(); this.goalCard(); }));
  }
  shown() {
    this.view = new HubView(this.stage, this.app); this.resize(); const c = this.view.b; let p = null, moved = 0;
    c.addEventListener('pointerdown', (e) => { p = { x: e.clientX, t: e.timeStamp }; moved = 0; this.view.vx = 0; try { c.setPointerCapture(e.pointerId); } catch { /* egal */ } });
    c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(); if (!p) { const id = this.view.hit(e.clientX - r.left, e.clientY - r.top); this.view.hover = id; c.style.cursor = id ? 'pointer' : this.view.wide ? 'default' : 'grab'; return; } const d = e.clientX - p.x; moved += Math.abs(d); this.view.vx = d / Math.max(0.008, (e.timeStamp - p.t) / 1000); this.view.pan(d); p = { x: e.clientX, t: e.timeStamp }; });
    const up = (e) => { if (p && moved < 6 && e.type === 'pointerup') { const r = c.getBoundingClientRect(), id = this.view.hit(e.clientX - r.left, e.clientY - r.top); if (id) { sfx('klick'); this.enter(id); } } p = null; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    this.rows = this.rocket(); this.greet();
  }
  /** Was steht auf der Rampe? Der letzte Entwurf, sonst der Hüpfer. */
  rocket() { const d = this.app.g.S.draft; return d?.rows?.length ? d.rows : PRESETS[0].rows; }
  enter(id) { if (id === 'flug') this.app.go('halle', { launch: true }); else this.app.go(id); }
  key(e, down) { if (!down) return; const i = '1234567'.indexOf(e.key); if (i >= 0) this.enter(HOUSES[i].id); }
  resize() { this.view?.resize(); this.headH = this.el.querySelector('.leiste')?.offsetHeight ?? 50; }
  destroy() { this.view?.destroy(); for (const o of this.offs) o(); }
  passed() { this.dirty = true; }
  frame(dt) {
    if (this.view) { this.view.frame(dt, this.rows); const card = this.card, edge = card.offsetLeft + card.offsetWidth; for (const { b, e } of this.tags) { const p = this.view.labelPos(b), w = e.offsetWidth / 2 + 6; p.y = p.up ? Math.max(p.y, this.headH + e.offsetHeight + 10) : Math.min(p.y, this.view.h - e.offsetHeight - 5);
      if (!p.up && p.y + e.offsetHeight > card.offsetTop) { // nicht halb unter die Zielkarte rutschen
        if (this.view.tall) p.y = card.offsetTop - e.offsetHeight - 5; else if (p.x > edge - w * 0.7 && p.x < edge + w) p.x = edge + w;
      }
      e.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, ${p.up ? '-100%' : '0'})`; e.classList.toggle('fern', p.x < -w || p.x > this.view.w + w); } }
    if (this.dirty && (this.lazy = (this.lazy ?? 0) + dt) > 0.6) { this.lazy = 0; this.dirty = false; this.info(); }
  }
  info() {
    const S = this.app.g.S, can = TECHS.filter((t) => canResearch(S, t) && t.cost <= S.fp).length, away = S.ships.length, free = S.crew.filter((p) => p.at === 'erde').length, bad = S.bases.filter((b) => b.crew.length && b.res.vorrat < 0.4).length;
    const T = { halle: ['Raketen bauen'], flug: ['Rakete prüfen, starten'], kontrolle: [away + S.bases.length + S.stations.length ? [away && `${away} Schiff${away > 1 ? 'e' : ''}`, S.bases.length && `${S.bases.length} Basis${S.bases.length > 1 ? 'en' : ''}`.replace('Basisen', 'Basen'), S.stations.length && `${S.stations.length} Station${S.stations.length > 1 ? 'en' : ''}`].filter(Boolean).join(', ') : 'Karte und Flotte', bad ? '!' : 0], labor: [can ? `${can} Thema${can > 1 ? 'en' : ''} bezahlbar`.replace('Themaen', 'Themen') : `${S.tech.length} von ${TECHS.length} erforscht`, can], crew: [`${free} von ${S.crew.length} bereit`], auftraege: S.sandbox ? [`${achievements(S).done} von ${achievements(S).total} geschafft`] : [S.contracts.length ? `${S.contracts.length} angenommen` : menge(S.offers.length, 'Angebot', 'Angebote'), !S.contracts.length && S.done.alt1 ? S.offers.length : 0], museum: [Object.keys(S.coll).length + Object.keys(S.finds).length ? `${menge(Object.values(S.coll).reduce((n, c) => n + c.n, 0), 'Probe', 'Proben')}, ${menge(Object.keys(S.finds).length, 'Fundstück', 'Fundstücke')}` : 'Noch viel Platz'] };
    for (const { b, e } of this.tags) { const [t, n] = T[b.id]; e.querySelector('small').textContent = t; const p = e.querySelector('.plakette'); p.hidden = !n; p.textContent = n || ''; }
  }
  goalCard() {
    const g = this.app.g, S = g.S, m = g.goal, a = achievements(S); if (!m && S.sandbox) { fill(this.card, face(62, 'froh'), h('div', h('h3', a.done < a.total ? 'Alle Etappen geschafft' : 'Alles geschafft'), h('p', a.done < a.total ? `Es fehlen noch ${a.total - a.done} Orden.` : 'Sämtliche Erfolge sind verbucht. Das Sonnensystem kennt Ihren Namen.'), h('div.zeile', btn('Erfolge ansehen', () => this.app.go('auftraege'), { cls: 'haupt klein', ic: 'orden' })))); return; } if (!m) { fill(this.card, face(62, 'froh'), h('div', h('h3', 'Alle Etappen geschafft'), h('p', 'Das Sonnensystem kennt Ihren Namen. Es bleiben Basen, Rekorde und siebzehn Fundstücke.'))); return; }
    const pre = m.tip ? PRESETS.find((p) => p.id === m.tip) : null, way = wayTo(S, [m.tech, ...(pre ? missingTech(S, pre.rows, PARTS) : [])]), need = way.length > 0;
    fill(this.card, face(62), h('div', h('h3', m.name), h('p', m.goal), need ? h('p.hin', icon('fp', 16), h('span', `Zu erforschen: ${way.map((t) => t.name).slice(0, way.length > 4 ? 3 : 4).join(', ')}${way.length > 4 ? ` und ${way.length - 3} weitere` : ''}, zusammen ${fmt0(way.reduce((a, t) => a + t.cost, 0))} FP`)) : null, h('div.zeile', need ? btn('Ins Labor', () => this.app.go('labor', { way: way.map((t) => t.id) }), { cls: 'haupt klein', ic: 'fp' }) : [btn(pre ? `„${pre.name}“ bauen${S.sandbox ? '' : `, ${fmtMoney(designCost(pre.rows))}`}` : 'In die Montagehalle', () => this.app.go('halle', { preset: m.tip }), { cls: 'haupt klein', ic: 'rakete' }), pre && S.done.space ? btn('KONRAD baut', () => this.app.go('halle', { konrad: true }), { cls: 'klein', ic: 'hammer', tip: 'KONRAD entwirft eine eigene Rakete für dieses Vorhaben. Sie kostet meist weniger als die aus dem Regal.' }) : null], btn('Worum geht es?', () => this.brief(m), { cls: 'klein leise' }), h('span.lohn', S.sandbox ? `${a.done} von ${a.total} Erfolgen` : `${fmtMoney(praemie(S, m))}, ${fmt0(m.fp)} ${S.tech.length ? 'FP' : 'Forschungspunkte (FP)'}`))));
  }
  brief(m) { dialog({ title: m.name, ic: 'ziel', body: [h('div.sprech', face(70, 'normal', true), h('p', m.brief)), h('p', h('b', 'Aufgabe: '), m.goal), this.app.g.S.sandbox ? null : h('p', h('b', 'Prämie: '), `${fmtMoney(praemie(this.app.g.S, m))} und ${fmt0(m.fp)} Forschungspunkte`)], actions: [{ t: 'Verstanden', cls: 'haupt' }] }); }
  news() { const S = this.app.g.S; dialog({ title: 'Nachrichten', ic: 'post', cls: 'breit', body: S.news.length ? h('ul.nachrichten', S.news.map((n) => h('li', { class: n.kind }, h('time', fmtDate(n.ut)), h('span', n.text)))) : h('p', 'Noch keine Nachrichten. Die Presse wartet auf Rauch.') }); }
  greet() {
    const k = this.app.konrad, S = this.app.g.S; k.place = 'ueberkarte';
    if (S.sandbox && !S.stats.starts) { k.say(['Willkommen in der Sandbox, Direktion. Alles ist erforscht, und das Konto hat kein Ende.', 'Zu tun bleiben die Erfolge: sechzehn Etappen und neunzehn Orden. Die Liste hängt im Haus „Erfolge“, die Reihenfolge ist Ihre Sache.'], { key: 'hallo', mood: 'froh' }); return; }
    if (!S.stats.starts) { k.say(['Guten Tag, Direktion. Mein Name ist KONRAD, ich bin der Bordrechner.', 'Wir verfügen über 26 Millionen Euro, drei Menschen mit Helm und eine Montagehalle. Das ist mehr, als die Konkurrenz von sich behaupten kann.'], { key: 'hallo', mood: 'froh' }); k.say('Unser erstes Vorhaben ist bescheiden: tausend Meter hoch, danach wieder herunter. Die Rakete steht in der Montagehalle bereit.', { key: 'hallo2', actions: [{ t: 'Zur Montagehalle', ic: 'rakete', fn: () => this.app.go('halle') }] }); return; }
    const can = TECHS.filter((t) => canResearch(S, t) && t.cost <= S.fp).length;
    if (can && !S.tech.length) k.say('Die Messungen haben Forschungspunkte eingebracht. Im Labor macht man daraus bessere Raketen, vorzugsweise solche mit mehreren Stufen.', { key: 'labor', actions: [{ t: 'Ins Labor', ic: 'fp', fn: () => this.app.go('labor') }] });
    else if (S.done.alt1 && S.offers.length) k.say('Im Auftragsbüro liegt Post. Die Kundschaft zahlt für Höhe, Satelliten, Steine und gelegentlich für Unsinn.', { key: 'auftraege', actions: [{ t: 'Aufträge ansehen', ic: 'post', fn: () => this.app.go('auftraege') }] });
    else if (S.done.orbit && S.ships.length) k.say('Schiffe, die unterwegs sind, finden Sie im Kontrollzentrum. Dort lässt sich auch die Zeit vorspulen, sofern niemand auf frische Luft wartet.', { key: 'kontrolle' });
  }
}
