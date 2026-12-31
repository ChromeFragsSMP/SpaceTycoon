// Stellschrauben der Wirtschaft, alle Beträge in Mio. €. Hier drehen, wer das Spiel strenger oder großzügiger haben möchte.
import { DAY } from '../core/util.js';

/** Gehalt je Person und Tag, auch auf Reisen. Von KASSE_FREI abwärts wird es gestundet: Am Gehalt geht keine Agentur zugrunde. */
export const GEHALT = 0.01, KASSE_FREI = 6;
/** Anteil der Belohnung, den die Kundschaft verlangt, wenn man einen Auftrag zurückgibt oder verfallen lässt */
export const RUECKGABE = 0.1;
/** Tageseinnahme eines Satelliten: Anfangs doppelt so viel wie sein Grundwert, mit den Jahren weniger. */
export const satPay = (s, ut) => 2 * s.rate * Math.exp(-(ut - s.ut) / DAY / 420);
export const giveBackFee = (c) => Math.max(0.1, Math.round(c.eur * RUECKGABE * 10) / 10);
/** Gehälter für d Tage, soweit das Geld über der Freigrenze reicht */
export const wages = (S, d) => (S.sandbox ? 0 : Math.max(0, Math.min(S.crew.length * GEHALT * d, S.money - KASSE_FREI)));
