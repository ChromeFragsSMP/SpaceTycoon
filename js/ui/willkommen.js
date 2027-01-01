// „Willkommen zurück“: was die Agentur in der Zwischenzeit verdient hat.
import { h, dialog } from './dom.js';
import { face } from './konrad.js';
import { ABWESEND } from '../data/anreize.js';
import { fmtMoney, menge } from '../core/util.js';
import { sfx } from '../core/audio.js';

/** Dauer in Worten: 12 Minuten, 3 Stunden 20 Minuten, 2 Tage 4 Stunden */
export function dauer(s) { const m = Math.floor(s / 60), t = Math.floor(m / 1440), st = Math.floor(m / 60) % 24, r = m % 60, M = menge(r, 'Minute', 'Minuten'), H = menge(st, 'Stunde', 'Stunden'); return t ? menge(t, 'Tag', 'Tage') + (st ? ' ' + H : '') : st ? H + (r ? ' ' + M : '') : M; }
export const betrag = (x) => (x >= 0.1 ? fmtMoney(x) : `${Math.max(1, Math.round(x * 1000)).toLocaleString('de-DE')} Tsd. €`);

export function willkommen({ weg, zeit, eur }) {
  sfx('geld');
  return dialog({ title: 'Willkommen zurück', ic: 'geld', body: [h('div.sprech', face(64, 'froh', true), h('div', h('p', `Sie waren ${dauer(weg)} außer Haus. Satelliten, Stationen und Basen haben derweil weitergearbeitet, nach Abzug der Gehälter bleiben:`), h('p.ertrag', '+' + betrag(eur)),
    h('p.matt', zeit < weg ? `Angerechnet werden höchstens ${ABWESEND.hoechstens / 3600} Stunden. Der Kalender stand still, verpasst haben Sie nichts.` : 'Der Kalender stand still, verpasst haben Sie nichts.')))], actions: [{ t: 'Danke, KONRAD', cls: 'haupt' }] });
}
