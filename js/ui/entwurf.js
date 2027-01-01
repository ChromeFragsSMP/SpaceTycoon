// KONRAD baut mit: Ziel und Auftrag nennen, er stellt eine erprobte Rakete auf den Tisch.
import { h, icon, fill, dialog } from './dom.js';
import { face } from './konrad.js';
import { globe } from './endings.js';
import { thumb } from '../render/rocketart.js';
import { PARTS } from '../data/parts.js';
import { BODIES, BODY_LIST } from '../data/bodies.js';
import { hasPart } from '../data/techs.js';
import { needs } from '../game/reach.js';
import { roundTrip } from '../game/planer.js';
import { rechne } from '../game/rechner.js';
import { zum } from '../data/sprache.js';
import { fmt0, fmtMoney } from '../core/util.js';
import { sfx } from '../core/audio.js';

const FREIGHT = [['sat', 'Satellit'], ['station', 'Station'], ['basis', 'Basis'], ['kiste', 'Material'], ['vorrat', 'Vorräte'], ['rover', 'Rover']], ORBITAL = ['sat', 'station'];
const NAMED = { sat: 'Der Satellit', station: 'Die Station', basis: 'Die Basis', kiste: 'Das Material', vorrat: 'Der Vorrat', rover: 'Der Rover' }, named = (id) => NAMED[id];
const PLACES = [['raum', 'Weltraum'], ['erde', 'Erdumlaufbahn'], ...BODY_LIST.filter((b) => !b.star && b.id !== 'erde').sort((a, b) => needs(a.id).orbit - needs(b.id).orbit).map((b) => [b.id, b.name])];
export const goalName = (to) => (to === 'raum' ? 'in den Weltraum' : to === 'erde' ? 'in die Umlaufbahn' : zum(to));
const NAMES = { raum: 'Luftikus', erde: 'Kreisläufer' }, LADUNG = { sat: 'Satellitenträger', station: 'Stationsträger' };
/** Name für KONRADs Entwurf. Trägt schon eine andere Rakete im Regal denselben, bekommt er eine Nummer. */
export function taufe(S, job, rows) {
  const land = BODIES[job.to]?.name, name = job.to === 'erde' && LADUNG[job.load] || NAMES[job.to] || (job.load && !job.seats ? `${land}-Frachter` : job.kind === 'orbit' ? `${land}-Umrunder` : `${land}fahrer`), k = (l) => l.map((r) => r.join()).sort().join('|'), eigen = k(rows), da = [...(S.designs ?? []), ...(S.recent ?? [])];
  for (let i = 1; ; i++) { const n = i === 1 ? name : `${name} ${['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][i - 2] ?? i}`; if (!da.some((p) => p.name === n && k(p.rows) !== eigen)) return n; }
}

/** fn({ rows, name, job }) legt den Entwurf auf den Tisch. wish: Vorauswahl. */
export function konradBuilds(S, wish, fn) {
  const job = { to: 'mond', kind: 'land', seats: 1, load: null, ...wish }, body = h('div.auftragsblatt'); let note = null; const has = (id) => hasPart(S, PARTS[id]);
  const chips = (label, list, cur, pick, hint) => h('fieldset.wahl', h('legend', label), h('div', list.map(([id, t, off]) => h('button.chip', { type: 'button', class: id === cur ? 'an' : '', 'aria-pressed': String(id === cur), disabled: !!off, onclick: () => { sfx('tipp'); note = null; pick(id); draw(); } }, t, off ? icon('schloss', 13) : null))), hint ? h('p.wahlhinweis', hint) : null);
  const draw = () => {
    const near = job.to === 'raum' || job.to === 'erde', b = near ? null : BODIES[job.to], orbital = ORBITAL.includes(job.load);
    const freight = FREIGHT.map(([id, t]) => [id, t, !has(id) || !has('fink') && !has('spatz')]).filter(([id]) => job.to !== 'raum' && (ORBITAL.includes(id) || b?.landable));
    if (job.load && !freight.some(([id, , off]) => id === job.load && !off)) { note = `${named(job.load)} kann ich dorthin nicht mitnehmen, die Fracht steht wieder auf „Keine“.`; job.load = null; }
    if (near) job.kind = 'land'; else if (!b.landable || orbital && job.load) job.kind = 'orbit'; else if (job.load) job.kind = 'land';
    if (job.seats === 3 && !has('adler') || job.seats === 0 && !has('fink')) job.seats = 1;
    const away = job.load && !job.seats, tail = away ? ' und dort bleiben' : ' und zurück', kinds = near ? [['land', (job.to === 'raum' ? 'Hinauf' : 'Umkreisen') + tail]] : [...(b.landable ? [['land', 'Landen' + tail]] : []), ['orbit', 'Umkreisen' + tail]];
    fill(body, h('div.sprech', face(58, 'normal', true), h('p', 'Nennen Sie mir Ziel, Besatzung und Fracht. Ich entwerfe eine Rakete, fliege sie zur Probe und stelle sie auf den Tisch. Ändern dürfen Sie danach alles.')),
      h('fieldset.wahl', h('legend', 'Ziel'), h('div.zielwahl', PLACES.map(([id, t]) => h('button.chip.zielchip', { type: 'button', class: id === job.to ? 'an' : '', 'aria-pressed': String(id === job.to), onclick: () => { sfx('tipp'); note = null; job.to = id; draw(); } }, id === 'raum' ? icon('hoehe', 22) : globe(id, 24), t)))),
      chips('Besatzung', [[1, 'Eine Person'], [3, 'Drei Personen', !has('adler')], [0, 'Unbemannt', !has('fink')]], job.seats, (k) => { job.seats = k; }),
      job.to === 'raum' ? null : chips('Fracht', [[null, 'Keine'], ...freight], job.load, (k) => { const was = job.kind; job.load = k; if (k && b?.landable) job.kind = ORBITAL.includes(k) ? 'orbit' : 'land'; if (!near && was !== job.kind) note = job.kind === 'orbit' ? `${named(k)} gehört in die Umlaufbahn, gelandet wird bei dieser Reise nicht.` : `${named(k)} gehört auf den Boden, also wird gelandet.`; }, !job.load ? null : job.seats ? `${orbital ? 'Wird in der Umlaufbahn ausgesetzt' : 'Wird nach der Landung ausgeladen'}, danach geht es ohne Fracht heim.` : 'Ohne Besatzung bleibt der Frachter am Ziel.'),
      chips('Auftrag', kinds, job.kind, (k) => { job.kind = k; if (job.load && ORBITAL.includes(job.load) !== (k === 'orbit') && !near) { note = `${named(job.load)} fliegt nun nicht mit: ${k === 'orbit' ? 'Ausgeladen wird nur nach einer Landung.' : 'Ausgesetzt wird nur in der Umlaufbahn, ohne Landung.'}`; job.load = null; } }, note));
  };
  draw(); const d = dialog({ title: 'KONRAD baut', ic: 'hammer', cls: 'breit', body, actions: [{ t: 'Rakete entwerfen', ic: 'hammer', cls: 'haupt', fn: () => setTimeout(() => work(S, { ...job }, fn), 0) }, { t: 'Abbrechen', cls: 'hell' }] }); return d;
}

const picture = (rows) => thumb(rows, 110, 230, 2);
function work(S, job, fn) {
  const order = { to: job.to, land: job.kind === 'land' && !ORBITAL.includes(job.load), seats: job.seats, load: job.load }, cargo = !roundTrip(order), pic = h('div.modell'), text = h('p', 'Ich rechne die Stufen durch.'); let stop = null, n = -1;
  const again = { t: 'Andere Vorgabe', ic: 'zurueck', cls: 'hell', fn: () => setTimeout(() => konradBuilds(S, job, fn), 0) };
  const d = dialog({ title: `Reise ${goalName(job.to)}`.replace('Reise in', 'Flug in'), ic: 'hammer', body: h('div.entwurfsblatt', pic, h('div', h('div.sprech', face(58, 'normal', true), text))), actions: [{ t: 'Abbrechen', cls: 'hell' }], onClose: () => stop?.() });
  stop = rechne('entwurf', [S, order], (s) => { if (s.step !== 'probe' || s.n === n) return; n = s.n; fill(pic, picture(s.rows)); text.textContent = n === 1 ? 'Der erste Entwurf steht. Ich fliege ihn zur Probe, auf dem Papier.' : `Entwurf ${n} ist auf Probeflug. Die vorigen waren zu knapp.`; }, (r) => {
    stop = null; d.close(); setTimeout(() => {
      if (!r?.rows) { const e = r?.why && !/ging nicht/.test(r.why) ? ` Zuletzt scheiterte es so: ${r.why}.` : ''; dialog({ title: 'Dafür reicht es nicht', ic: 'warn', body: h('div.sprech', face(64, 'sorge', true), h('p', `Mit den ${S.sandbox ? 'vorhandenen' : 'erforschten'} Teilen finde ich keine Rakete, die das schafft.${e} ${job.seats && job.load ? 'Getrennt gelingt es eher: die Fracht unbemannt voraus, die Leute mit der zweiten Rakete hinterher.' : S.sandbox ? 'Umkreisen statt landen wäre eine Möglichkeit.' : 'Ein leichterer Auftrag oder neue Technik aus dem Labor würde helfen.'}`)), actions: [{ ...again, cls: 'haupt' }, { t: 'Schließen', cls: 'hell' }] }); return; }
      const short = r.cost > S.money, name = r.preset ?? taufe(S, job, r.rows), spare = !cargo && job.to !== 'raum' ? ` Am Ende bleiben ${fmt0(r.spare)} m/s Reserve.` : '';
      dialog({ title: `„${name}“`, ic: 'haken', body: h('div.entwurfsblatt', h('div.modell', picture(r.rows)), h('div', h('div.sprech', face(58, 'froh', true), h('p', `${cargo ? 'Bringt die Fracht heil ans Ziel.' : `Der Probeflug ist bestanden, hin und zurück${job.load ? ', die Fracht bleibt am Ziel' : ''}.`}${spare}`)), h('dl.abrechnung', h('dt', 'An Bord'), h('dd', [job.seats === 3 ? 'Drei Personen' : job.seats ? 'Eine Person' : 'Niemand', job.load && FREIGHT.find((x) => x[0] === job.load)[1], !job.load && job.to !== 'raum' && 'keine Fracht'].filter(Boolean).join(', ')), h('dt', 'Preis'), h('dd', fmtMoney(r.cost)), h('dt', 'Teile'), h('dd', String(r.rows.length)), h('dt', 'Probeflüge'), h('dd', String(r.tried))), short ? h('p.knapp', `Im Budget fehlen dafür noch ${fmtMoney(r.cost - S.money)}.`) : null)), actions: [{ t: 'Auf den Tisch', ic: 'rakete', cls: 'haupt', fn: () => fn({ rows: r.rows.map((x) => [...x]), name, job }) }, again] });
    }, 0);
  });
}
