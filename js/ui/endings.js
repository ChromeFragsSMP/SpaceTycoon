// Fenster rund um den Flug: Abrechnung nach der Heimkehr, Verlustmeldung, Reiseziele, Besatzungswechsel.
import { h, icon, fill, dialog, askText } from './dom.js';
import { face } from './konrad.js';
import { portrait } from '../render/people.js';
import { itemCanvas } from '../render/itemart.js';
import { drawPlanet } from '../render/skygl.js';
import { BODY_LIST } from '../data/bodies.js';
import { RARITY } from '../data/samples.js';
import { SKILLS } from '../data/people.js';
import { TECH } from '../data/techs.js';
import { needs, TO_ORBIT } from '../game/reach.js';
import { beds } from '../game/base.js';
import { routeHop } from '../sim/autopilot.js';
import { analyze } from '../sim/vessel.js';
import { fmt0, fmtMoney, fmtDist, fmtDur, fmtSpeed, DAY } from '../core/util.js';
import { sfx } from '../core/audio.js';

export const askName = (title, value, fn) => askText(title, 'Name', value, 'Einweihen', fn);
/** Kleine Planetenkugel als Bild */
export function globe(id, size) { const c = document.createElement('canvas'); c.width = c.height = size * 2; c.style.width = c.style.height = size + 'px'; drawPlanet(c.getContext('2d'), id, size, size, size * (id === 'saturn' ? 0.42 : 0.9)); return c; }

const CHEER = ['Die Besatzung ist wohlauf und bittet um etwas Warmes zu trinken.', 'Alles, was hinaufging, ist wieder unten. Das ist in dieser Branche nicht selbstverständlich.', 'Die Bergungsmannschaft war pünktlich, das Fahrzeug auch.'];
/** Abrechnung nach der Bergung */
export function recovered(app, r, m) {
  const g = app.g, fp = r.samples.reduce((s, x) => s + x.fp, 0), eur = r.samples.reduce((s, x) => s + (x.eur ?? 0), 0), groups = new Map();
  for (const x of r.samples) { const k = x.find ? x.find.id : x.s.id, e = groups.get(k); if (e) { e.n++; e.fp += x.fp; e.eur += x.eur ?? 0; } else groups.set(k, { ...x, n: 1 }); }
  const go = (name, arg) => () => app.go(name, arg), can = Object.values(TECH).some((t) => !g.S.tech.includes(t.id) && t.req.every((q) => g.S.tech.includes(q)) && t.cost <= g.S.fp);
  dialog({
    title: 'Willkommen zurück', ic: 'bergen', cls: r.samples.length > 2 ? 'breit' : '', closable: false, body: [
      h('div.sprech', face(64, 'froh', true), h('p', r.crew.length || r.guests.length ? CHEER[Math.floor(Math.random() * CHEER.length)] : 'Die Sonde ist heil zurück. Sie hat nicht viel erzählt.')),
      h('dl.abrechnung', h('dt', `Fahrzeug, ${fmtDist(r.km * 1000)} vom Startplatz`), h('dd', '+' + fmtMoney(r.value)), h('dt', `Flugdauer ${fmtDur(r.flight)}`), h('dd', m.meta.maxAlt < 9e5 ? `${fmtDist(m.meta.maxAlt)} hoch` : ''), r.samples.length ? [h('dt', `${r.samples.length} ${r.samples.length === 1 ? 'Probe' : 'Proben'} für das Museum`), h('dd', (eur >= 0.05 ? `+${fmtMoney(eur)}, ` : '') + `+${fmt0(fp)} FP`)] : null),
      groups.size ? h('div.fundreihe', [...groups.values()].map((x) => h('div', { class: x.first || x.find ? 'neu' : '' }, itemCanvas(x.find ?? x.s, 58, 2), h('span', h('b', (x.n > 1 ? x.n + '× ' : '') + (x.find ?? x.s).name), h('small', { class: x.find ? 'r3' : 'r' + x.s.rar }, x.find ? 'Fundstück' : RARITY[x.s.rar].name), h('small', `+${fmt0(x.fp)} FP`)), x.first || x.find ? h('i', 'neu') : null))) : null,
      r.crew.length ? h('div.rueckkehr', r.crew.map(({ p, up }) => h('div', portrait(p, 52), h('span', h('b', p.name), h('small', up ? `${SKILLS[up].name} jetzt ${p.skill[up]}` : `${p.trips}. Reise`)), up ? icon('hoch', 18) : null))) : null,
      r.guests.length ? h('p', 'Die Gäste wurden mit einem Fotoalbum verabschiedet.') : null,
    ],
    actions: [{ t: 'Zum Raumfahrtzentrum', ic: 'haus', cls: 'haupt', fn: go('zentrum') }, can ? { t: 'Ins Labor', ic: 'fp', fn: go('labor') } : { t: 'Nächste Rakete', ic: 'rakete', fn: go('halle') }],
  });
}

const ADVICE = [[/hitzung/, 'Ein Hitzeschild ganz unten an der Kapsel hätte geholfen, ebenso ein flacherer Anflug.'], [/Aufprall/, (b) => (b?.atmo?.rho0 > 0.6 ? 'Ein Fallschirm bremst zuverlässiger als der Boden.' : 'Hier hilft kein Fallschirm. Ich empfehle Landebeine, einen Rest Treibstoff und das Programm „Landen“.')], [/Druck/, 'Gasplaneten haben keinen Boden. Das wissen wir nun aus erster Hand.'], [/Sonne/, 'Die Sonne ist kein Ausflugsziel. Ich hatte es in den Unterlagen vermerkt.'], [/Aufgegeben/, 'Manchmal ist Loslassen die eleganteste Lösung.']];
export function lostShip(app, r, m) {
  const g = app.g, hint = ADVICE.find(([re]) => re.test(r.why))?.[1] ?? 'Ich habe den Hergang notiert. Beim nächsten Mal wissen wir mehr.', tip = typeof hint === 'function' ? hint(r.body) : hint, back = r.crew.length ? Math.max(...r.crew.map((id) => ((g.person(id)?.back ?? g.S.ut) - g.S.ut) / DAY)) : 0;
  dialog({
    title: `„${m.f.craft.name}“ ist verloren`, ic: 'warn', closable: false, body: [
      h('div.sprech', face(64, 'sorge', true), h('p', `${r.why}${r.v > 3 && !/m\/s/.test(r.why) ? ` bei ${fmtSpeed(r.v)}` : ''}. ${tip}`)),
      r.crew.length ? h('p', `Schleudersitz und Rettungskapsel haben funktioniert. ${r.crew.length === 1 ? 'Die Person' : 'Die Besatzung'} erholt sich ${fmt0(Math.max(1, back))} Tage lang${r.fee > 0.05 ? `, der Rettungsdienst berechnet ${fmtMoney(r.fee)}` : ''}.`) : h('p', 'Es war niemand an Bord.'),
      r.crew.length ? h('div.rueckkehr', r.crew.map((id) => g.person(id)).filter(Boolean).map((p) => h('div', portrait(p, 52, { tired: true }), h('span', h('b', p.name), h('small', 'braucht Ruhe'))))) : null, r.samples ? h('p', `${r.samples} ${r.samples === 1 ? 'Probe ging' : 'Proben gingen'} mit verloren.`) : null,
    ],
    actions: [{ t: 'Zurück in die Montagehalle', ic: 'rakete', cls: 'haupt', fn: () => app.go('halle') }, { t: 'Zum Raumfahrtzentrum', ic: 'haus', fn: () => app.go('zentrum') }],
  });
}

/** Reiseziel wählen. fn erhält den Himmelskörper. */
export function travelPick(app, m, fn) {
  const c = m.f.craft, here = c.body, S = app.g.S, dv = analyze(c).dv, fromEarth = here.id === 'erde';
  const list = BODY_LIST.filter((b) => !b.star && b !== here && b.id !== 'erde' && (routeHop(here, b) || here.par?.par && !here.par.gas)).map((b) => { const n = needs(b.id); return { b, n, hin: n.orbit - TO_ORBIT, lander: n.land === null ? null : n.land - TO_ORBIT, back: n.back === null ? null : n.back - TO_ORBIT }; }).sort((a, b) => (b.b.par === here) - (a.b.par === here) || a.hin - b.hin);
  const d = dialog({
    title: 'Wohin soll es gehen?', ic: 'karte', cls: 'breit', body: [
      h('p', fromEarth ? `In den Tanks stecken noch ${fmt0(dv)} m/s. Grün reicht für Landung und Rückflug, Gelb nur für den Hinweg.` : `In den Tanks stecken noch ${fmt0(dv)} m/s. Von hier aus kann ich den Bedarf nicht vorab beziffern.`),
      list.length ? h('div.ziele', list.map(({ b, hin, lander, back }) => { const k = !fromEarth ? '' : dv >= (back ?? hin) * 1.02 ? 'gruen' : dv >= hin * 1.03 ? 'gelb' : 'rot'; return h('button.ziel', { type: 'button', class: k, onclick: () => { d.close(); sfx('klick'); fn(b); } }, globe(b.id, 54), h('span', h('b', b.name), h('small', b.par.star ? 'umkreist die Sonne' : `Mond ${b.par.id === 'erde' ? 'der Erde' : 'von ' + b.par.name}`), fromEarth ? h('small', lander ? `hin ${fmt0(hin)}, mit Landung ${fmt0(lander)} m/s` : `hin ${fmt0(hin)} m/s, kein Boden`) : null), h('span.marken', S.visited[b.id] ? icon('flagge', 16) : null, S.bases.some((x) => x.body === b.id) ? icon('basis', 16) : null, S.stations.some((x) => x.body === b.id) ? icon('station', 16) : null)); })) : h('p', 'Von hier aus führt kein direkter Weg weiter. Die Heimreise beherrsche ich aber.'),
    ],
  });
}

/** Leute zwischen Schiff und Basis oder Station verschieben */
export function crewSwap(app, m, b, done) {
  const g = app.g, station = b.lvl !== undefined, max = station ? 3 * b.lvl : beds(b), body = h('div.tausch');
  const col = (title, ids, cap, fn, full) => h('section', h('h3', title, h('span.marke', `${ids.length} von ${cap}`)), h('div.leute.hell', ids.length ? ids.map((id) => { const p = g.person(id); return p ? h('button.mensch', { type: 'button', onclick: () => { if (full()) { sfx('nein'); return; } fn(id); sfx('tipp'); draw(); } }, portrait(p, 44), h('span', h('b', p.name), h('small', `Flug ${p.skill.flug}, Forschung ${p.skill.forschung}, Technik ${p.skill.technik}`)), icon('tauschen', 18)) : h('div.mensch', h('span.gastbild', icon('koffer', 22)), h('span', h('b', 'Zahlender Gast'), h('small', 'bleibt im Schiff'))); }) : h('p.matt', 'Niemand.')));
  const draw = () => { const c = m.f.craft; fill(body, col('An Bord', c.crew, c.crewMax, (id) => m.moveIn(b, id), () => b.crew.length >= max), col(b.name, b.crew, max, (id) => m.moveOut(b, id), () => c.crew.length >= c.crewMax)); };
  draw(); dialog({ title: 'Besatzung wechseln', ic: 'leute', cls: 'breit', body: [body, h('p.matt', station ? 'Wer auf der Station wohnt, forscht dort und kostet nichts.' : 'Bewohner halten die Basis am Laufen. Sie brauchen Betten und Vorräte.')], actions: [{ t: 'Fertig', cls: 'haupt' }], onClose: done });
}
