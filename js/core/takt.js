// Zufall, Uhr und Bildtakt an einer Stelle. Im Spiel stecken dahinter Math.random, performance.now und
// requestAnimationFrame. Der Prüfstand (js/debug.js) tauscht sie aus, damit ein Durchlauf mit derselben Saat
// jedes Mal denselben Verlauf nimmt. Spielregeln fragen nur hier nach, nie den Browser direkt.
const echt = { zufall: () => Math.random(), uhr: () => performance.now(), datum: () => Date.now(), bild: (fn) => requestAnimationFrame(fn) };
let q = echt;

/** Zufallszahl 0..1 für Spielregeln */
export const zufall = () => q.zufall();
/** Uhrzeit in Millisekunden, um Rechenzeit einzuteilen */
export const jetzt = () => q.uhr();
/** Datum und Uhrzeit in Millisekunden. Läuft auch weiter, wenn das Spiel geschlossen ist. */
export const datum = () => q.datum();
/** fn beim nächsten Bild aufrufen */
export const bild = (fn) => q.bild(fn);
/** Quellen austauschen. Ohne Angabe gelten wieder die des Browsers. */
export const stelle = (neu = {}) => { q = { ...echt, ...neu }; };
