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
import { trial, returns } from '../game/reise.js';
import { vom, zum } from '../data/sprache.js';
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
/** Reiseziel wählen. fn(Körper, { down, guard }) startet die Reise, nachdem KONRAD sie durchgerechnet hat. */
export function travelPick(app, m, fn) {
  const c = m.f.craft, here = c.body, S = app.g.S, dv = analyze(c).dv, fromEarth = here.id === 'erde', off = c.landed ? 0 : TO_ORBIT;
  const list = BODY_LIST.filter((b) => !b.star && b !== here && b.id !== 'erde' && (routeHop(here, b) || here.par?.par && !here.par.gas)).map((b) => { const n = needs(b.id); return { b, n, hin: n.orbit - off, lander: n.land === null ? null : n.land - n.orbit, back: n.back === null ? null : n.back - off }; }).sort((a, b) => (b.b.par === here) - (a.b.par === here) || a.hin - b.hin);
  const d = dialog({
    title: 'Wohin soll es gehen?', ic: 'karte', cls: 'breit', body: [
      h('p', fromEarth ? `In den Tanks stecken noch ${fmt0(dv)} m/s. Grün reicht wohl für Landung und Rückflug, Gelb nur für den Hinweg. Genau rechne ich es nach der Auswahl aus.` : `In den Tanks stecken noch ${fmt0(dv)} m/s. Ob es reicht, rechne ich nach der Auswahl aus.`),
      list.length ? h('div.ziele', list.map(({ b, hin, lander, back }) => { const k = !fromEarth ? '' : back !== null && dv >= back * 1.02 ? 'gruen' : dv >= hin * 1.03 ? 'gelb' : 'rot'; return h('button.ziel', { type: 'button', class: k, onclick: () => { d.close(); sfx('klick'); tripCheck(app, m, b, fn); } }, globe(b.id, 54), h('span', h('b', b.name), h('small', b.par.star ? 'umkreist die Sonne' : `Mond ${b.par.id === 'erde' ? 'der Erde' : 'von ' + b.par.name}`), fromEarth ? h('small', lander ? `hin ${fmt0(hin)}, Landung ${fmt0(lander)} m/s` : `hin ${fmt0(hin)} m/s, kein Boden`) : null), h('span.marken', S.visited[b.id] ? icon('flagge', 16) : null, S.bases.some((x) => x.body === b.id) ? icon('basis', 16) : null, S.stations.some((x) => x.body === b.id) ? icon('station', 16) : null)); })) : h('p', 'Von hier aus führt kein direkter Weg weiter. Die Heimreise beherrsche ich aber.'),
    ],
  });
}

/** Probeflug im Hintergrund, danach die Entscheidung */
export function tripCheck(app, m, b, fn) {
  const f = m.f, c = f.craft, cargo = m.hasLoad('satellit') || m.hasLoad('station'), down = b.landable && !cargo, STEPS = [['hin', 'Hinflug'], ...(down ? [['landung', 'Landung']] : []), ...(returns(c) ? [['zurueck', 'Rückflug']] : [])];
  let stop = false, at = ''; const rows = Object.fromEntries(STEPS.map(([k, t]) => [k, h('li', t)])), again = () => travelPick(app, m, fn), start = (o) => () => { sfx('klick'); fn(b, o); };
  const d = dialog({ title: `Reise ${zum(b.id)}`, ic: 'karte', body: [h('div.sprech', face(64, 'normal', true), h('p', 'Einen Moment bitte. Ich fliege die Strecke einmal zur Probe, auf dem Papier.')), h('ol.probe', Object.values(rows))], actions: [{ t: 'Abbrechen', cls: 'hell' }], onClose: () => { stop = true; } });
  const mark = (k) => { if (k === at) return; const l = STEPS.map((x) => x[0]), n = l.indexOf(k === 'umkreist' ? 'zurueck' : k); at = k; l.forEach((x, i) => { rows[x].className = i < n ? 'fertig' : i === n ? 'jetzt' : ''; }); };
  const it = trial(f, b, { down }), work = () => {
    if (stop) return; const t = performance.now(); let s; try { do s = it.next(); while (!s.done && performance.now() - t < 40); } catch (e) { console.error(e); s = { done: true, value: { there: false, why: 'Die Rechnung ging nicht auf' } }; }
    if (!s.done) { mark(s.value); setTimeout(work, 0); return; } d.close(); setTimeout(() => verdict(s.value), 0);
  };
  const verdict = (r) => {
    const why = r.why ? ` ${r.why}.` : '', orbit = { t: 'Nur umkreisen', ic: 'umlauf', fn: start({ down: false }) }, other = { t: 'Anderes Ziel', ic: 'karte', cls: 'hell', fn: again }, home = returns(c), press = 'Für den Heimweg drücken Sie dann „Zurückfliegen“.';
    let mood = 'froh', title = 'Der Treibstoff reicht', text, actions;
    if (!r.there) { mood = 'sorge'; title = 'Der Treibstoff reicht nicht'; if (r.why && !/reibstoff/.test(r.why)) title = 'So kommen wir nicht hin'; text = `${zum(b.id)[0].toUpperCase() + zum(b.id).slice(1)} kommen wir mit diesem Schiff nicht.${why}`; actions = [{ ...other, cls: 'haupt' }, { t: 'Trotzdem versuchen', ic: 'warn', cls: 'hell', fn: start({ down }) }]; }
    else if (!down) { const ok = !home || r.orbitBack; if (!ok) { mood = 'sorge'; title = 'Nur der Hinweg reicht'; } text = `${b.landable ? 'Unsere Fracht gehört in die Umlaufbahn, dort halte ich an.' : `Zum Landen fehlt ${vom(b.id)} leider der Boden, ich halte in der Umlaufbahn an.`} ${!home ? 'Ein Rückflug ist für dieses Schiff nicht vorgesehen.' : ok ? `Für den Rückflug bleiben am Ende ${fmt0(r.orbitSpare)} m/s Reserve. ${press}` : `Zurück kämen wir nicht mehr.${why}`}`; actions = ok ? [{ ...orbit, t: 'Losfliegen', ic: 'rakete', cls: 'haupt' }, other] : [{ ...other, cls: 'haupt' }, { ...orbit, t: 'Trotzdem fliegen', ic: 'warn', cls: 'hell' }]; }
    else if (r.down && (r.back || !home)) { text = home ? `Hinflug, Landung und Rückflug sind gedeckt, am Ende bleiben ${fmt0(r.spare)} m/s Reserve. Nach der Landung schalte ich mich ab. ${press}` : 'Hinflug und Landung sind gedeckt. Ein Rückflug ist für dieses Schiff nicht vorgesehen, es hat weder Besatzung noch Fallschirm.'; actions = [{ t: 'Losfliegen', ic: 'rakete', cls: 'haupt', fn: start({ down: true, guard: home }) }, { ...orbit, cls: 'hell' }, other]; }
    else { mood = 'sorge'; const safe = !home || r.orbitBack; title = r.down ? 'Nur der Hinweg reicht' : 'Landen geht nicht'; text = `${r.down ? `Landen könnten wir, aber ${vom(b.id)} nicht wieder zurück.` : 'Bis in die Umlaufbahn kommen wir, eine Landung überstünde das Schiff nicht.'}${why} ${!home ? '' : safe ? `Ohne Landung reicht es auch für den Heimweg, mit ${fmt0(r.orbitSpare)} m/s Reserve.` : 'Selbst ohne Landung kämen wir nicht mehr nach Hause.'}`; actions = [...(safe ? [{ ...orbit, cls: 'haupt', fn: start({ down: false, trap: home }) }, other] : [{ ...other, cls: 'haupt' }]), { t: r.down ? 'Trotzdem landen' : 'Trotzdem fliegen', ic: 'warn', cls: 'hell', fn: start({ down: r.down }) }]; }
    dialog({ title, ic: mood === 'froh' ? 'haken' : 'warn', body: h('div.sprech', face(64, mood, true), h('p', text)), actions });
  };
  mark('hin'); setTimeout(work, 60);
}

/** Leute zwischen Schiff und Basis oder Station verschieben */
export function crewSwap(app, m, b, done) {
  const g = app.g, station = b.lvl !== undefined, max = station ? 3 * b.lvl : beds(b), body = h('div.tausch');
  const col = (title, ids, cap, fn, full) => h('section', h('h3', title, h('span.marke', `${ids.length} von ${cap}`)), h('div.leute.hell', ids.length ? ids.map((id) => { const p = g.person(id); return p ? h('button.mensch', { type: 'button', onclick: () => { if (full()) { sfx('nein'); return; } fn(id); sfx('tipp'); draw(); } }, portrait(p, 44), h('span', h('b', p.name), h('small', `Flug ${p.skill.flug}, Forschung ${p.skill.forschung}, Technik ${p.skill.technik}`)), icon('tauschen', 18)) : h('div.mensch', h('span.gastbild', icon('koffer', 22)), h('span', h('b', 'Zahlender Gast'), h('small', 'bleibt im Schiff'))); }) : h('p.matt', 'Niemand.')));
  const draw = () => { const c = m.f.craft; fill(body, col('An Bord', c.crew, c.crewMax, (id) => m.moveIn(b, id), () => b.crew.length >= max), col(b.name, b.crew, max, (id) => m.moveOut(b, id), () => c.crew.length >= c.crewMax)); };
  draw(); dialog({ title: 'Besatzung wechseln', ic: 'leute', cls: 'breit', body: [body, h('p.matt', station ? 'Wer auf der Station wohnt, forscht dort und kostet nichts.' : 'Bewohner halten die Basis am Laufen. Sie brauchen Betten und Vorräte.')], actions: [{ t: 'Fertig', cls: 'haupt' }], onClose: done });
}
