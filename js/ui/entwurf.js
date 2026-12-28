// KONRAD baut mit: Ziel und Auftrag nennen, er stellt eine erprobte Rakete auf den Tisch.
import { h, icon, fill, dialog } from './dom.js';
import { face } from './konrad.js';
import { globe } from './endings.js';
import { thumb } from '../render/rocketart.js';
import { PARTS } from '../data/parts.js';
import { BODIES, BODY_LIST } from '../data/bodies.js';
import { hasPart } from '../data/techs.js';
import { needs } from '../game/reach.js';
import { design } from '../game/planer.js';
import { zum } from '../data/sprache.js';
import { crunch, fmt0, fmtMoney } from '../core/util.js';
import { sfx } from '../core/audio.js';

const FREIGHT = [['sat', 'Satellit'], ['station', 'Station'], ['basis', 'Basis'], ['kiste', 'Material'], ['vorrat', 'Vorräte'], ['rover', 'Rover']], ORBITAL = ['sat', 'station'];
const PLACES = [['raum', 'Weltraum'], ['erde', 'Erdumlaufbahn'], ...BODY_LIST.filter((b) => !b.star && b.id !== 'erde').sort((a, b) => needs(a.id).orbit - needs(b.id).orbit).map((b) => [b.id, b.name])];
export const goalName = (to) => (to === 'raum' ? 'in den Weltraum' : to === 'erde' ? 'in die Umlaufbahn' : zum(to));
const NAMES = { raum: 'Luftikus', erde: 'Kreisläufer' };

/** fn({ rows, name, job }) legt den Entwurf auf den Tisch. wish: Vorauswahl. */
export function konradBuilds(S, wish, fn) {
  const job = { to: 'mond', kind: 'land', seats: 1, load: 'sat', ...wish }, body = h('div.auftragsblatt'), has = (id) => hasPart(S, PARTS[id]);
  const chips = (label, list, cur, pick) => h('fieldset.wahl', h('legend', label), h('div', list.map(([id, t, off]) => h('button.chip', { type: 'button', class: id === cur ? 'an' : '', 'aria-pressed': String(id === cur), disabled: !!off, onclick: () => { sfx('tipp'); pick(id); draw(); } }, t, off ? icon('schloss', 13) : null))));
  const draw = () => {
    const near = job.to === 'raum' || job.to === 'erde', b = near ? null : BODIES[job.to], freight = FREIGHT.map(([id, t]) => [id, t, !has(id) || !has('fink')]).filter(([id]) => near ? ORBITAL.includes(id) : b.landable || ORBITAL.includes(id));
    if (job.to === 'raum' && job.kind === 'fracht') job.kind = 'land'; if (job.kind === 'land' && b && !b.landable) job.kind = 'orbit'; if (!freight.some(([id, , off]) => id === job.load && !off)) job.load = freight.find((x) => !x[2])?.[0] ?? null; if (job.kind === 'fracht' && !job.load) job.kind = b && !b.landable ? 'orbit' : 'land';
    if (job.seats === 3 && !has('adler') || job.seats === 0 && !has('fink')) job.seats = 1;
    const kinds = near ? [['land', job.to === 'raum' ? 'Hinauf und zurück' : 'Umkreisen und zurück']] : [...(b.landable ? [['land', 'Landen und zurück']] : []), ['orbit', 'Umkreisen und zurück']]; if (job.to !== 'raum') kinds.push(['fracht', 'Fracht hinbringen', !freight.some((x) => !x[2])]);
    fill(body, h('div.sprech', face(58, 'normal', true), h('p', 'Nennen Sie mir Ziel und Auftrag. Ich entwerfe eine Rakete, fliege sie zur Probe und stelle sie auf den Tisch. Ändern dürfen Sie danach alles.')),
      h('fieldset.wahl', h('legend', 'Ziel'), h('div.zielwahl', PLACES.map(([id, t]) => h('button.chip.zielchip', { type: 'button', class: id === job.to ? 'an' : '', 'aria-pressed': String(id === job.to), onclick: () => { sfx('tipp'); job.to = id; draw(); } }, id === 'raum' ? icon('hoehe', 22) : globe(id, 24), t)))),
      chips('Auftrag', kinds, near && job.kind === 'orbit' ? 'land' : job.kind, (k) => { job.kind = k; }),
      job.kind === 'fracht' ? chips('Fracht', freight, job.load, (k) => { job.load = k; }) : chips('Besatzung', [[1, 'Eine Person'], [3, 'Drei Personen', !has('adler')], [0, 'Unbemannt', !has('fink')]], job.seats, (k) => { job.seats = k; }));
  };
  draw(); const d = dialog({ title: 'KONRAD baut', ic: 'hammer', cls: 'breit', body, actions: [{ t: 'Rakete entwerfen', ic: 'hammer', cls: 'haupt', fn: () => setTimeout(() => work(S, { ...job }, fn), 0) }, { t: 'Abbrechen', cls: 'hell' }] }); return d;
}

const picture = (rows) => thumb(rows, 110, 230, 2);
function work(S, job, fn) {
  const cargo = job.kind === 'fracht', order = { to: job.to, land: cargo ? !ORBITAL.includes(job.load) : job.kind === 'land', seats: cargo ? 0 : job.seats, load: cargo ? job.load : null }, pic = h('div.modell'), text = h('p', 'Ich rechne die Stufen durch.'); let stop = null, n = -1;
  const again = { t: 'Andere Vorgabe', ic: 'zurueck', cls: 'hell', fn: () => setTimeout(() => konradBuilds(S, job, fn), 0) };
  const d = dialog({ title: `Reise ${goalName(job.to)}`.replace('Reise in', 'Flug in'), ic: 'hammer', body: h('div.entwurfsblatt', pic, h('div', h('div.sprech', face(58, 'normal', true), text))), actions: [{ t: 'Abbrechen', cls: 'hell' }], onClose: () => stop?.() });
  stop = crunch(design(S, order), (s) => { if (s.step !== 'probe' || s.n === n) return; n = s.n; fill(pic, picture(s.rows)); text.textContent = n === 1 ? 'Der erste Entwurf steht. Ich fliege ihn zur Probe, auf dem Papier.' : `Entwurf ${n} ist auf Probeflug. Die vorigen waren zu knapp.`; }, (r) => {
    stop = null; d.close(); setTimeout(() => {
      if (!r?.rows) { const e = r?.why && !/ging nicht/.test(r.why) ? ` Zuletzt scheiterte es so: ${r.why}.` : ''; dialog({ title: 'Dafür reicht es nicht', ic: 'warn', body: h('div.sprech', face(64, 'sorge', true), h('p', `Mit den ${S.sandbox ? 'vorhandenen' : 'erforschten'} Teilen finde ich keine Rakete, die das schafft.${e} ${S.sandbox ? 'Umkreisen statt landen wäre eine Möglichkeit.' : 'Ein leichterer Auftrag oder neue Technik aus dem Labor würde helfen.'}`)), actions: [{ ...again, cls: 'haupt' }, { t: 'Schließen', cls: 'hell' }] }); return; }
      const short = r.cost > S.money, name = r.preset ?? NAMES[job.to] ?? `${BODIES[job.to].name}${cargo ? '-Frachter' : 'fahrer'}`, spare = !cargo && job.to !== 'raum' ? ` Am Ende bleiben ${fmt0(r.spare)} m/s Reserve.` : '';
      dialog({ title: `„${name}“`, ic: 'haken', body: h('div.entwurfsblatt', h('div.modell', picture(r.rows)), h('div', h('div.sprech', face(58, 'froh', true), h('p', `${cargo ? 'Bringt die Fracht heil ans Ziel.' : 'Der Probeflug ist bestanden, hin und zurück.'}${spare}`)), h('dl.abrechnung', h('dt', 'Preis'), h('dd', fmtMoney(r.cost)), h('dt', 'Teile'), h('dd', String(r.rows.length)), h('dt', 'Probeflüge'), h('dd', String(r.tried))), short ? h('p.knapp', `Im Budget fehlen dafür noch ${fmtMoney(r.cost - S.money)}.`) : null)), actions: [{ t: 'Auf den Tisch', ic: 'rakete', cls: 'haupt', fn: () => fn({ rows: r.rows.map((x) => [...x]), name, job: order }) }, again] });
    }, 0);
  });
}
