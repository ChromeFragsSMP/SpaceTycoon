// Museum: Vitrinen mit Proben, Fundstücke, Orden und Zahlen.
import { P } from '../core/tokens.js';
import { h, icon, fill, tabs, dialog } from './dom.js';
import { SAMPLES_OF, SAMPLES, FINDS, RARITY } from '../data/samples.js';
import { BODIES, BODY_LIST, biomeId, thOf } from '../data/bodies.js';
import { awardsFor } from '../data/story.js';
import { distOf } from '../game/contracts.js';
import { itemCanvas } from '../render/itemart.js';
import { vom, auf } from '../data/sprache.js';
import { globe } from './endings.js';
import { DAY, menge, fmt0, fmt1, fmtDate, fmtDist, fmtMoney, fmtSpeed } from '../core/util.js';
import { sfx } from '../core/audio.js';

/** Ordenwand, auch im Erfolgsbüro der Sandbox */
export function awardWall(S) { return h('div.ordenwand', awardsFor(S).map((a, i) => { const t = S.awards[a.id]; return h('div.ordenkarte', { class: t === undefined ? 'fehlt' : '' }, h('span.medaille', { style: { '--band': [P.rot3, P.petrol3, P.gold2, P.see4][i % 4] } }, icon('stern', 24)), h('b', a.name), h('small', a.text), h('small.wann', t === undefined ? 'noch offen' : fmtDate(t))); })); }

export class Museum {
  constructor(app) {
    this.app = app; const S = this.S = app.g.S, n = Object.keys(S.coll).filter((k) => SAMPLES[k]).length, f = Object.keys(S.finds).length, o = Object.keys(S.awards).length;
    this.body = h('div.rollraum'); this.el = h('main.raum.museum', app.bar('Museum', { ic: 'museum' }), tabs([['proben', 'Proben', 'stein', `${n}/${Object.keys(SAMPLES).length}`], ['funde', 'Fundstücke', 'lupe', `${f}/${Object.keys(FINDS).length}`], ['orden', 'Orden', 'orden', `${o}/${awardsFor(S).length}`], ['zahlen', 'Zahlen', 'tempo']], 'proben', (id) => this.show(id)), this.body); this.show('proben');
  }
  shown() { const k = this.app.konrad; if (!Object.keys(this.S.coll).length) k.say(Object.keys(this.S.finds).length ? 'Ein erstes Fundstück liegt bereits hinter Glas. Steine sind ebenfalls willkommen.' : 'Noch sind die Vitrinen leer. Der Eintritt ist deshalb ermäßigt.', { key: 'museum-1' }); }
  show(id) { this.body.scrollTop = 0; fill(this.body, this[id]()); }
  look(x, foot, kind, cls) { sfx('auf'); dialog({ title: x.name, ic: x.form && x.deg !== undefined ? 'lupe' : 'stein', body: h('div.betrachten', itemCanvas(x, 190, 2), h('div', h('small', { class: cls }, kind), h('p', x.text), h('p.matt', foot))) }); }
  proben() {
    const S = this.S; return h('div.vitrinen', BODY_LIST.filter((b) => SAMPLES_OF[b.id]).sort((p, q) => distOf(p.id) - distOf(q.id)).map((b) => {
      const l = SAMPLES_OF[b.id], have = l.filter((s) => S.coll[s.id]).length;
      return h('section.vitrine', { class: have ? (have === l.length ? 'komplett' : '') : 'leer' }, h('header', globe(b.id, 34), h('h2', b.name), h('span.marke', have === l.length ? 'vollständig' : `${have} von ${l.length}`)), h('div.faecher', l.map((s) => { const c = S.coll[s.id]; return c ? h('button.fach', { type: 'button', onclick: () => this.look(s, `${c.n} ${c.n === 1 ? 'Stück' : 'Stücke'}, das erste kam an ${fmtDate(c.ut)}.`, RARITY[s.rar].name, 'r' + s.rar) }, itemCanvas(s, 62, 2), h('b', s.name), c.n > 1 ? h('i', '×' + c.n) : null) : h('div.fach.fehlt', { data: { tip: `Fehlt noch: eine ${['', 'gewöhnliche', 'seltene', 'einzigartige'][s.rar]} Probe ${vom(b.id)}` } }, itemCanvas(s, 62, 2), h('b', '?')); })));
    }));
  }
  funde() {
    const S = this.S; return [h('p.erklaerung', 'Auf jedem festen Himmelskörper liegt etwas herum, das dort nicht hingehört. Ein Satellit in der Umlaufbahn kartiert das Gelände und verrät die Gegend.'), h('div.fundwand', Object.values(FINDS).map((f) => {
      const b = BODIES[f.body], got = S.finds[f.body], hint = (S.scan[f.body] ?? 0) >= 1 ? `Gesehen im Gebiet „${b.biomes[biomeId(b, thOf(f.deg))].name}“` : 'Noch nicht kartiert';
      return got !== undefined ? h('button.fach.gross', { type: 'button', onclick: () => this.look(f, `Gefunden ${auf(f.body)}, abgeliefert an ${fmtDate(got)}.`, 'Fundstück', 'r3') }, itemCanvas(f, 84, 2), h('b', f.name), h('small', b.name)) : h('div.fach.gross.fehlt', itemCanvas(f, 84, 2), h('b', b.name), h('small', hint));
    }))];
  }
  orden() { return awardWall(this.S); }
  zahlen() {
    const S = this.S, s = S.stats, L = [['Im Amt seit', menge(Math.max(1, Math.floor(S.ut / DAY) + 1), 'Tag', 'Tagen')], ['Starts', fmt0(s.starts)], ['Landungen', fmt0(s.landungen)], ['Verlorene Fahrzeuge', fmt0(s.verloren)], ['Verlorene Menschen', '0'], ['Besuchte Himmelskörper', fmt0(Object.keys(S.visited).filter((k) => k !== 'erde').length)], ['Größte Höhe über der Erde', fmtDist(s.hoch)], ['Höchstes Tempo', fmtSpeed(s.schnell)], ['Proben abgeliefert', fmt0(s.proben)], ['Forschungspunkte gesammelt', fmt0(s.fp)], ['Eingenommen', fmtMoney(s.verdient)], ['Ausgegeben', fmtMoney(s.ausgegeben)], ['Satelliten im Dienst', fmt0(S.sats.length)], ['Bewohner in Basen', fmt0(S.bases.reduce((a, b) => a + b.crew.length, 0))], ['Flaggen gehisst', fmt0(S.flags.length)], ['Kaffee je Start', `${fmt1(7.4 + (s.starts % 5) * 0.3)} Tassen`]];
    return h('div.zahlenwand', L.map(([k, v]) => h('div', h('small', k), h('b', v))));
  }
}
