// Stellschrauben der Wirtschaft, alle Beträge in Mio. €. Hier drehen, wer das Spiel strenger oder großzügiger haben möchte.
import { DAY } from '../core/util.js';
import { ANSEHEN } from './anreize.js';

/** Schwierigkeit. nah: Prämien rund um die Erde, fern: ab „Kurs Mond“ und für Aufträge jenseits der Erde, sat: Tageseinnahme der Satelliten,
 *  lohn: Gehälter, start: Geld am ersten Tag. „Leicht“ sind die Zahlen, mit denen das Spiel bis dahin lief: Ältere Spielstände behalten sie. Forschungspunkte bleiben überall gleich. */
export const GRADE = {
  leicht: { name: 'Leicht', text: 'Volle Prämien. Geld ist bald keine Sorge mehr.', nah: 1, fern: 1, sat: 1, lohn: 1, start: 26 },
  mittel: { name: 'Mittel', text: 'Ab dem Mond nur 60 Prozent der Prämien. Fehlstarts tun weh.', nah: 1, fern: 0.6, sat: 1, lohn: 1, start: 26 },
  schwer: { name: 'Schwer', text: 'Ab dem Mond nur 45 Prozent, rund um die Erde 80. Weniger Startgeld, doppelte Gehälter, Satelliten bringen die Hälfte.', nah: 0.8, fern: 0.45, sat: 0.5, lohn: 2, start: 20 },
};
export const grad = (S) => GRADE[S.grad] ?? GRADE.leicht;
const rund = (x) => Math.round(x * 10) / 10, NAH = new Set(['alt1', 'space', 'orbit', 'sat']);
/** Faktor auf alle Einnahmen durch das Ansehen früherer Gründungen. Ohne Neugründung genau 1. */
export const schub = (S) => 1 + ANSEHEN.je * (S.neu?.punkte ?? 0);
/** Prämie einer Etappe */
export const praemie = (S, m) => rund(m.eur * schub(S) * grad(S)[NAH.has(m.id) ? 'nah' : 'fern']);
/** Belohnung eines Auftrags. Lieferungen bleiben unberührt: Sie decken schon bei „Leicht“ kaum die Rakete. */
export const auftragsfaktor = (S, c) => schub(S) * (c.kind === 'fracht' ? 1 : grad(S)[(c.body ?? 'erde') === 'erde' ? 'nah' : 'fern']);
/** Schwierigkeit wechseln. Offene Angebote werden umgerechnet, angenommene Aufträge behalten den vereinbarten Preis, die Kasse bleibt, wie sie ist. */
export function setzeGrad(S, id) { if (!GRADE[id] || S.grad === id) return; const alt = S.offers.map((c) => auftragsfaktor(S, c)); S.grad = id; S.offers.forEach((c, i) => { c.eur = rund(c.eur * auftragsfaktor(S, c) / alt[i]); }); }

/** Gehalt je Person und Tag, auch auf Reisen. Von KASSE_FREI abwärts wird es gestundet: Am Gehalt geht keine Agentur zugrunde. */
export const GEHALT = 0.01, KASSE_FREI = 6;
/** Anteil der Belohnung, den die Kundschaft verlangt, wenn man einen Auftrag zurückgibt oder verfallen lässt */
export const RUECKGABE = 0.1;
/** Tageseinnahme eines Satelliten: Anfangs doppelt so viel wie sein Grundwert, mit den Jahren weniger. */
export const satPay = (S, s, ut) => schub(S) * grad(S).sat * 2 * s.rate * Math.exp(-(ut - s.ut) / DAY / 420);
/** Weltraumtourismus: Tageseinnahme einer bewohnten Station */
export const stationPay = (S, st) => (S.tech.includes('tourismus') && st.crew.length ? 0.05 * st.lvl * schub(S) : 0);
export const giveBackFee = (c) => Math.max(0.1, Math.round(c.eur * RUECKGABE * 10) / 10);
export const gehalt = (S) => GEHALT * grad(S).lohn;
/** Gehälter für d Tage, soweit das Geld über der Freigrenze reicht */
export const wages = (S, d) => (S.sandbox ? 0 : Math.max(0, Math.min(S.crew.length * gehalt(S) * d, S.money - KASSE_FREI)));
