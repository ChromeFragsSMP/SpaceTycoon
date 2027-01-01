// Gibt lange Rechnungen an einen eigenen Strang ab. Ohne Worker, etwa in einem alten Browser, rechnet der Hauptstrang wie früher in Häppchen.
import { crunch } from '../core/util.js';
import { ARBEIT } from './rechenwerk.js';

let strang = null, geht = typeof Worker !== 'undefined';
/** art: siehe ARBEIT. step bekommt Zwischenstände, done das Ergebnis oder null, wenn die Rechnung scheitert. Liefert eine Funktion zum Abbrechen. */
export function rechne(art, angaben, step, done) {
  const selbst = () => crunch(ARBEIT[art](...angaben), step, done); if (!geht) return selbst();
  let w = strang, halt = null, aus = false; strang = null; // vergeben, bis das Ergebnis da ist
  const weiter = () => { w?.terminate(); w = null; if (!aus) halt = selbst(); };
  try {
    w ??= new Worker(new URL('./rechenwerk.js', import.meta.url), { type: 'module' });
    w.onmessage = ({ data: d }) => { if (aus) return; if (d.fehler) { console.error(d.fehler); aus = true; w.terminate(); done(null); } else if (d.fertig) { aus = true; if (strang) w.terminate(); else strang = w; done(d.wert); } else step(d.wert); };
    w.onerror = (e) => { e.preventDefault?.(); geht = false; weiter(); }; // Der Strang kam gar nicht erst in Gang
    w.postMessage({ art, angaben });
  } catch { geht = false; weiter(); }
  return () => { if (aus) return; aus = true; halt?.(); w?.terminate(); w = null; };
}
