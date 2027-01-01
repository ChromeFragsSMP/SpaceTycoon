// Fenster rund um den Flug: Abrechnung nach der Heimkehr, Verlustmeldung, Reiseziele, Besatzungswechsel.
import { h, icon, fill, dialog, askText, toast } from './dom.js';
import { face } from './konrad.js';
import { portrait } from '../render/people.js';
import { itemCanvas } from '../render/itemart.js';
import { drawPlanet } from '../render/skygl.js';
import { BODIES, BODY_LIST, biomeId, thOf } from '../data/bodies.js';
import { FINDS, RARITY, SAMPLES_OF } from '../data/samples.js';
import { SKILLS } from '../data/people.js';
import { TECH } from '../data/techs.js';
import { needs, TO_ORBIT } from '../game/reach.js';
import { returns } from '../game/reise.js';
import { rechne } from '../game/rechner.js';
import { packCraft } from '../game/state.js';
import { auf, um, vom, zum } from '../data/sprache.js';
import { away, beds, landingSpot, room } from '../game/base.js';
import { gebiete, landestelle } from '../game/gebiete.js';
import { routeHop } from '../sim/autopilot.js';
import { analyze } from '../sim/vessel.js';
import { menge, fmt0, fmtMoney, fmtDist, fmtDur, fmtDate, fmtSpeed, DAY } from '../core/util.js';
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
      h('dl.abrechnung', h('dt', `Fahrzeug, ${fmtDist(r.km * 1000)} vom Startplatz, ${fmt0(r.share * 100)} % des Materialwerts`), h('dd', '+' + fmtMoney(r.value)), h('dt', `Flugdauer ${fmtDur(r.flight)}`), h('dd', m.meta.maxAlt < 9e5 ? `${fmtDist(m.meta.maxAlt)} hoch` : ''), r.samples.length ? [h('dt', `${r.samples.length} ${r.samples.length === 1 ? 'Probe' : 'Proben'} für das Museum`), h('dd', (eur >= 0.05 ? `+${fmtMoney(eur)}, ` : '') + `+${fmt0(fp)} FP`)] : null),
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
      r.crew.length ? h('p', `Schleudersitz und Rettungskapsel haben funktioniert. ${r.crew.length === 1 ? 'Die Person' : 'Die Besatzung'} erholt sich ${menge(Math.max(1, Math.round(back)), 'Tag', 'Tage')} lang${r.fee > 0.05 ? `, der Rettungsdienst berechnet ${fmtMoney(r.fee)}` : ''}.`) : h('p', 'Es war niemand an Bord.'),
      r.crew.length ? h('div.rueckkehr', r.crew.map((id) => g.person(id)).filter(Boolean).map((p) => h('div', portrait(p, 52, { tired: true }), h('span', h('b', p.name), h('small', 'braucht Ruhe'))))) : null, r.samples ? h('p', `${r.samples} ${r.samples === 1 ? 'Probe ging' : 'Proben gingen'} mit verloren.`) : null,
    ],
    actions: [{ t: 'Zurück in die Montagehalle', ic: 'rakete', cls: 'haupt', fn: () => app.go('halle') }, { t: 'Zum Raumfahrtzentrum', ic: 'haus', fn: () => app.go('zentrum') }],
  });
}

/** Name eines Ziels: Himmelskörper, eigene Basis oder Station. Ziel: { b: Körper, base?, station? } */
export const placeName = (z) => (z.base ? `zur Basis „${z.base.name}“` : z.station ? `zur Station „${z.station.name}“` : z.gebiet ? `ins Gebiet „${z.gebiet.name}“ ${auf(z.b.id)}` : zum(z.b.id));
/** Welche eigenen Orte kann dieses Schiff ansteuern? */
export function ownPlaces(app, m) {
  const c = m.f.craft, here = c.body, S = app.g.S, ok = (b) => b === here || b.id === 'erde' || routeHop(here, b) || here.par?.par && !here.par.gas;
  return [...S.bases.filter((x) => !(c.landed && x.body === here.id)).map((x) => ({ b: BODIES[x.body], base: x })), ...S.stations.filter((x) => m.docked !== x).map((x) => ({ b: BODIES[x.body], station: x }))].filter((z) => ok(z.b));
}

/** Geschätzter Bedarf von hier aus, in m/s: bis in die Umlaufbahn des Ziels, für die Landung, für den Rückweg */
function hopCost(c, b) { const off = c.landed ? 0 : TO_ORBIT; if (b.id === 'erde') return { hin: c.landed ? TO_ORBIT + 60 : 60, lander: null, back: c.landed ? TO_ORBIT + 200 : 200 }; const n = needs(b.id); return { hin: n.orbit - off, lander: n.land === null ? null : n.land - n.orbit, back: n.back === null ? null : n.back - off }; }

/** Reiseziel wählen. fn(Ziel, { down, guard, at }) startet die Reise, nachdem KONRAD sie durchgerechnet hat. */
export function travelPick(app, m, fn, { orbit = null } = {}) {
  const c = m.f.craft, here = c.body, S = app.g.S, dv = analyze(c).dv, fromEarth = here.id === 'erde', own = ownPlaces(app, m), bleibt = !returns(c), light = !!(m.hasLoad('satellit') || m.hasLoad('station')); // solche Fracht bleibt oben, gelandet wird dann nicht
  const cost = (b) => hopCost(c, b);
  const list = BODY_LIST.filter((b) => !b.star && b !== here && b.id !== 'erde' && (routeHop(here, b) || here.par?.par && !here.par.gas)).map((b) => ({ b, ...cost(b) })).sort((a, b) => (b.b.par === here) - (a.b.par === here) || a.hin - b.hin);
  const pick = (z) => () => { d.close(); sfx('klick'); tripCheck(app, m, z, fn); }, tone = ({ hin, lander, back }, orbit) => (!fromEarth ? '' : (bleibt || back !== null) && dv >= (bleibt ? hin + (orbit || light ? 0 : lander ?? 0) : orbit || light ? hin : back) * 1.03 ? 'gruen' : dv >= hin * 1.03 ? 'gelb' : 'rot');
  const d = dialog({
    title: 'KONRAD, fliegen Sie …', ic: 'karte', cls: 'breit', body: [
      h('p', fromEarth ? `In den Tanks stecken noch ${fmt0(dv)} m/s. ${bleibt ? 'Dieses Schiff bleibt am Ziel, Grün meint also nur den Hinweg. Gelb reicht bis in die Umlaufbahn, Rot nicht einmal dafür.' : 'Grün reicht wohl für Hin- und Rückweg, Gelb nur für den Hinweg, Rot nicht einmal dafür.'} Genau rechne ich es nach der Auswahl aus, samt passendem Starttag.` : `In den Tanks stecken noch ${fmt0(dv)} m/s. Ob es reicht, rechne ich nach der Auswahl aus.`),
      orbit ? h('div.ziele', h('button.ziel', { type: 'button', class: dv >= TO_ORBIT * 0.95 ? 'gruen' : 'rot', onclick: () => { d.close(); sfx('klick'); orbit(); } }, globe('erde', 54), h('span', h('b', 'Erdumlaufbahn'), h('small', light ? 'Hier wird die Fracht ausgesetzt' : 'Oben kreisen, dann in Ruhe weitersehen'), h('small', `hin ${fmt0(TO_ORBIT)} m/s`)), h('span.marken', icon('umlauf', 18)))) : null,
      own.length ? h('h3.zieltitel', 'Zu unseren Basen und Stationen') : null,
      own.length ? h('div.ziele', own.map((z) => { const x = z.base ?? z.station, n = x.crew.length; return h('button.ziel', { type: 'button', class: tone(cost(z.b), !!z.station), onclick: pick(z) }, globe(z.b.id, 54), h('span', h('b', x.name), h('small', z.base ? `Basis ${auf(z.b.id)}` : `Station ${um(z.b.id)}`), h('small', n ? `${n} Bewohner` : 'unbewohnt')), h('span.marken', icon(z.base ? 'basis' : 'station', 18))); })) : null,
      (own.length || orbit) && list.length ? h('h3.zieltitel', 'Zu Planeten und Monden') : null,
      list.length ? h('div.ziele', list.map((x) => { const { b, hin, lander } = x; return h('button.ziel', { type: 'button', class: tone(x, !lander), onclick: pick({ b }) }, globe(b.id, 54), h('span', h('b', b.name), h('small', b.par.star ? 'umkreist die Sonne' : `Mond ${b.par.id === 'erde' ? 'der Erde' : 'von ' + b.par.name}`), fromEarth ? h('small', lander ? `hin ${fmt0(hin)}, Landung ${fmt0(lander)} m/s` : `hin ${fmt0(hin)} m/s, kein Boden`) : null), h('span.marken', S.visited[b.id] ? icon('flagge', 16) : null, S.bases.some((q) => q.body === b.id) ? icon('basis', 16) : null, S.stations.some((q) => q.body === b.id) ? icon('station', 16) : null)); })) : own.length ? null : h('p', 'Von hier aus führt kein direkter Weg weiter. Die Heimreise beherrsche ich aber.'),
    ], actions: [{ t: m.onPad ? 'Ich fliege selbst' : 'Schließen', cls: 'hell' }],
  });
}

/** Dauer in Worten, auf ganze Tage gerundet, unter zwei Tagen in Stunden */
export const ungefaehr = (s) => (s < 3600 ? 'keine Stunde' : s < 2 * DAY ? `rund ${menge(Math.round(s / 3600), 'Stunde', 'Stunden')}` : `rund ${menge(Math.round(s / DAY), 'Tag', 'Tage')}`);
/** „Wo soll ich landen?“ fn(null): KONRAD sucht selbst aus, fn({ id, name, th }): in diesem Gebiet. */
export function gebietWahl(app, b, fn, zurueck = null) {
  const S = app.g.S, fund = (S.scan[b.id] ?? 0) >= 1 && !S.finds[b.id] && FINDS[b.id] ? biomeId(b, thOf(FINDS[b.id].deg)) : null, los = (g) => () => { d.close(); sfx('klick'); fn(g); };
  const info = ({ id, z }) => { const l = SAMPLES_OF[b.id].filter((s) => !s.bio || s.bio.includes(id)), n = l.filter((s) => S.coll[s.id]).length, da = S.bases.find((x) => x.body === b.id && biomeId(b, x.th) === id); return [z.ice > 0 ? 'Eis im Boden' : null, da ? `hier steht „${da.name}“` : null, id === fund ? 'Auffälligkeit gemeldet' : null, `${n} von ${l.length} Proben im Museum`].filter(Boolean).join(', '); };
  const d = dialog({ title: `Wo ${auf(b.id)}?`, ic: 'ziel', cls: 'breit', body: [h('p', 'Nennen Sie mir ein Gebiet, dann suche ich dort eine ebene Stelle. Ohne Wunsch lande ich, wo es am besten passt.'),
    h('div.ziele.gebiete', gebiete(b).map((g) => h('button.ziel', { type: 'button', onclick: () => { const th = landestelle(S, b, g.id); los({ id: g.id, name: g.name, th })(); } }, h('i.fleck', { style: { background: g.z.col[0] } }), h('span', h('b', g.name), h('small', info(g))))))], actions: [{ t: 'KONRAD sucht aus', ic: 'landen', cls: 'haupt', fn: los(null) }, { t: zurueck ? 'Anderes Ziel' : 'Abbrechen', cls: 'hell', fn: zurueck }] });
}

/** Probeflug im Hintergrund, danach die Entscheidung. Bei einem Himmelskörper mit mehreren Gebieten fragt KONRAD zuerst, wo er landen soll. z: { b, base?, station?, gebiet? } */
export function tripCheck(app, m, z, fn) {
  const f = m.f, c = f.craft, b = z.b, S = app.g.S, cargo = m.hasLoad('satellit') || m.hasLoad('station'), freight = m.loads().length > 0, down = b.landable && !cargo && !z.station, STEPS = [['hin', 'Starttag und Hinflug'], ...(down ? [['landung', 'Landung']] : []), ...(returns(c) ? [['zurueck', 'Rückflug']] : [])];
  if (down && !z.base && z.gebiet === undefined && b !== c.body && gebiete(b).length && !(c.body.id === 'erde' && analyze(c).dv < hopCost(c, b).hin * 0.9)) { // kommt das Schiff ohnehin nicht hin, erübrigt sich die Frage
    gebietWahl(app, b, (gebiet) => tripCheck(app, m, { ...z, gebiet }, fn), () => travelPick(app, m, fn)); return; }
  const thick = b.atmo?.rho0 > 0.6, th = z.base ? landingSpot(S, z.base) : z.gebiet?.th ?? null, name = placeName(z), Name = name[0].toUpperCase() + name.slice(1); let at = null;
  let stop = null, mk = ''; const rows = Object.fromEntries(STEPS.map(([k, t]) => [k, h('li', t)])), again = () => travelPick(app, m, fn), start = (o) => () => { sfx('klick'); fn(o.down ? z : { ...z, gebiet: null }, { ...o, at }); };
  const d = dialog({ title: `Reise ${name}`, ic: 'karte', body: [h('div.sprech', face(64, 'normal', true), h('p', 'Einen Moment bitte. Ich suche den besten Starttag und fliege die Strecke einmal zur Probe, auf dem Papier.')), h('ol.probe', Object.values(rows))], actions: [{ t: 'Abbrechen', cls: 'hell' }], onClose: () => stop?.() });
  const mark = (k) => { if (k === mk) return; const l = STEPS.map((x) => x[0]), n = l.indexOf(k === 'umkreist' ? 'zurueck' : k); mk = k; l.forEach((x, i) => { rows[x].className = i < n ? 'fertig' : i === n ? 'jetzt' : ''; }); };
  const verdict = (r) => {
    at = r.at ?? null; const wait = c.landed && r.at ? r.at - f.ut : 0, late = S.contracts.filter((k) => k.due > f.ut && k.due < f.ut + wait);
    const day = !r.there || !c.landed || b === c.body ? '' : wait > 3600 ? ` Günstig ist der Start in ${fmtDur(wait)}. So lange warten wir am Boden, dann geht es ohne Umwege los.${late.length ? ` Achtung, bis dahin verfällt der Auftrag „${late[0].title}“.` : ''}` : ' Das Startfenster ist gerade offen.';
    const heim = r.back ? r.heim : r.orbitBack ? r.orbitHeim : 0, dauer = !r.there ? '' : ` Der Flug dauert ${ungefaehr(r.hin)}, Ankunft an ${fmtDate((r.at ?? f.ut) + r.hin)}${heim ? `; der Rückweg später noch einmal ${ungefaehr(heim)}` : ''}.`;
    const why = r.why ? ` ${r.why}.` : '', orbit = { t: 'Nur umkreisen', ic: 'umlauf', fn: start({ down: false }) }, other = { t: 'Anderes Ziel', ic: 'karte', cls: 'hell', fn: again }, home = returns(c), press = `Für den Heimweg drücken Sie dann „${b.id === 'erde' ? 'Zur Erde zurück' : 'Zurückfliegen'}“.`, left = freight && home ? ' Dabei gehe ich davon aus, dass die Fracht vorher ausgeladen wird.' : '', drift = z.base && thick ? ' Punktgenau geht es dort nicht: In der dichten Luft treibt uns der Schirm ab.' : z.gebiet ? ` Gelandet wird im Gebiet „${z.gebiet.name}“.` : '';
    let mood = 'froh', title = 'Der Treibstoff reicht', text, actions;
    if (!r.there) { mood = 'sorge'; title = 'Der Treibstoff reicht nicht'; if (r.why && !/reibstoff/.test(r.why)) title = 'So kommen wir nicht hin'; const have = analyze(c).dv, need = c.body.id === 'erde' ? hopCost(c, b).hin : 0, dry = /^Treibstoff alle/.test(r.why ?? ''); // der Fehlbetrag eines einzelnen Manövers klänge nach „fast geschafft“
      text = `${Name} kommen wir mit diesem Schiff nicht.${!dry ? why : need > have ? ` Nötig sind rund ${fmt0(need)} m/s, in den Tanks stecken ${fmt0(have)}. Wir blieben unterwegs liegen.` : ' Der Treibstoff ginge unterwegs aus, und wir blieben liegen.'}`; actions = [{ ...other, cls: 'haupt' }, { t: 'Trotzdem versuchen', ic: 'warn', cls: 'hell', fn: start({ down }) }]; }
    else if (!down) { const ok = !home || r.orbitBack; if (!ok) { mood = 'sorge'; title = 'Nur der Hinweg reicht'; } text = `${z.station ? `Ich lege an „${z.station.name}“ an, dann können Leute und Treibstoff hin und her.` : b.landable ? 'Unsere Fracht gehört in die Umlaufbahn, dort halte ich an.' : `Zum Landen fehlt ${vom(b.id)} leider der Boden, ich halte in der Umlaufbahn an.`} ${!home ? 'Ein Rückflug ist für dieses Schiff nicht vorgesehen.' : ok ? `Für den Rückflug bleiben am Ende ${fmt0(r.orbitSpare)} m/s Reserve. ${press}${left}` : `Zurück kämen wir nicht mehr.${why}`}`; const go = { ...orbit, fn: start({ down: false }) }; actions = ok ? [{ ...go, t: 'Losfliegen', ic: 'rakete', cls: 'haupt' }, other] : [{ ...other, cls: 'haupt' }, { ...go, t: 'Trotzdem fliegen', ic: 'warn', cls: 'hell' }]; }
    else if (r.down && (r.back || !home)) { text = (home ? `Hinflug, Landung und Rückflug sind gedeckt, am Ende bleiben ${fmt0(r.spare)} m/s Reserve. Nach der Landung schalte ich mich ab. ${press}${left}` : 'Hinflug und Landung sind gedeckt. Ein Rückflug ist für dieses Schiff nicht vorgesehen, es hat weder Besatzung noch Fallschirm.') + drift; actions = [{ t: 'Losfliegen', ic: 'rakete', cls: 'haupt', fn: start({ down: true, guard: home }) }, { ...orbit, cls: 'hell' }, other]; }
    else { mood = 'sorge'; if (z.gebiet) Object.assign(other, { t: 'Anderes Gebiet', ic: 'ziel', fn: () => tripCheck(app, m, { ...z, gebiet: undefined }, fn) }); const safe = !home || r.orbitBack; title = r.down ? 'Nur der Hinweg reicht' : 'Landen geht nicht'; text = `${r.down ? `Landen könnten wir, aber ${vom(b.id)} nicht wieder zurück.` : 'Bis in die Umlaufbahn kommen wir, eine Landung überstünde das Schiff nicht.'}${why} ${!home ? '' : safe ? `Ohne Landung reicht es auch für den Heimweg, mit ${fmt0(r.orbitSpare)} m/s Reserve.` : 'Selbst ohne Landung kämen wir nicht mehr nach Hause.'}`; actions = [...(safe ? [{ ...orbit, cls: 'haupt', fn: start({ down: false, trap: home }) }, other] : [{ ...other, cls: 'haupt' }]), { t: r.down ? 'Trotzdem landen' : 'Trotzdem fliegen', ic: 'warn', cls: 'hell', fn: start({ down: r.down }) }]; }
    dialog({ title, ic: mood === 'froh' ? 'haken' : 'warn', body: h('div.sprech', face(64, mood, true), h('div', h('p', text), day || dauer ? h('p', (day + dauer).trim()) : null)), actions });
  };
  mark('hin'); stop = rechne('reise', [packCraft(f.craft, f.ut), b.id, { down, th, base: !!z.base, station: z.station?.a ?? null }], mark, (r) => { d.close(); setTimeout(() => verdict(r ?? { there: false, why: 'Die Rechnung ging nicht auf' }), 0); });
}

/** Leute zwischen Schiff und Basis oder Station verschieben */
export function crewSwap(app, m, b, done) {
  const g = app.g, station = b.lvl !== undefined, max = station ? 3 * b.lvl : beds(b), body = h('div.tausch');
  const col = (title, ids, cap, fn, full, gone = () => false) => h('section', h('h3', title, h('span.marke', `${ids.length} von ${cap}`)), h('div.leute.hell', ids.length ? ids.map((id) => { const p = g.person(id); return p ? h('button.mensch', { type: 'button', onclick: () => { if (gone(id)) { sfx('nein'); toast(`${p.name} ist gerade mit dem Rover unterwegs.`, 'info', 'rover'); return; } if (full()) { sfx('nein'); return; } fn(id); sfx('tipp'); draw(); } }, portrait(p, 44), h('span', h('b', p.name), h('small', `Flug ${p.skill.flug}, Forschung ${p.skill.forschung}, Technik ${p.skill.technik}`)), icon('tauschen', 18)) : h('div.mensch', h('span.gastbild', icon('koffer', 22)), h('span', h('b', 'Zahlender Gast'), h('small', 'bleibt im Schiff'))); }) : h('p.matt', 'Niemand.')));
  const draw = () => { const c = m.f.craft; fill(body, col('An Bord', c.crew, c.crewMax, (id) => m.moveIn(b, id), () => room(b) < 1), col(b.name, b.crew, max, (id) => m.moveOut(b, id), () => c.crew.length >= c.crewMax, (id) => away(b, id))); };
  draw(); dialog({ title: 'Besatzung wechseln', ic: 'leute', cls: 'breit', body: [body, h('p.matt', station ? 'Wer auf der Station wohnt, forscht dort und kostet nichts.' : 'Bewohner halten die Basis am Laufen. Sie brauchen Betten und Vorräte.')], actions: [{ t: 'Fertig', cls: 'haupt' }], onClose: done });
}
