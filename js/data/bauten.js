// Modelle für Basen und Orbitalstation: Kennung, Maße in Rasterzellen zu 0,5 m, Vorlage in js/render/baseart.js. Aus dieser Liste lesen Blender-Skripte und Lader.
import { MODULES } from './modules.js';

/** Vier Module sehen oben und unter Tage verschieden aus */
export const ZWEIERLEI = ['lager', 'labor', 'gewaechs', 'raffinerie'];
/** Kennung des Modells zu einem Modul auf Ebene y */
export const bauId = (modul, y) => (y > 0 && ZWEIERLEI.includes(modul) ? modul + '_unten' : modul);
export const BAUTEN = {};
const neu = (id, name, w, h, mehr = {}) => { BAUTEN[id] = { id, name, w, h, quelle: 'baseart.js', ...mehr }; };
for (const m of Object.values(MODULES)) {
  neu(m.id, m.name, 10, 8, { modul: m.id, ebene: m.ort === 'unten' ? 1 : 0 });
  if (ZWEIERLEI.includes(m.id)) neu(m.id + '_unten', m.name + ' unter Tage', 10, 8, { modul: m.id, ebene: 1, vorlage: m.id + ', unter Tage' });
}
neu('gang', 'Verbindungsrohr', 2.4, 1.5, { vorlage: 'drawBase(), Gang oben' });
neu('gang_unten', 'Durchgang unter Tage', 1, 2.9, { vorlage: 'drawBase(), Gang unten' });
neu('schacht', 'Einstiegsschacht', 1.8, 2.4, { vorlage: 'drawBase(), Schacht oben' });
neu('schacht_unten', 'Schacht mit Leiter', 1.8, 1.5, { vorlage: 'drawBase(), Schacht und Leiter' });
neu('geruest', 'Baugerüst', 10, 8, { vorlage: 'drawModule(), Baustelle' });
// Orbitalstation: fünf Tonnen vom Stutzen aus, abwechselnd schmal und breit
[[3.4, 1.35, 'petrol3'], [4.6, 1.75, 'rot3'], [3.4, 1.35, 'gold3'], [4.6, 1.75, 'petrol3'], [3.4, 1.35, 'rot3']].forEach(([l, r, farbe], i) => neu('orbit' + (i + 1), `Stationsmodul ${i + 1}`, l * 2, r * 4, { farbe, orbit: true, vorlage: 'drawStation(), Modul ' + (i + 1) }));
neu('orbit_stutzen', 'Andockstutzen', 2.8, 2.6, { orbit: true, vorlage: 'drawStation(), Stutzen' });
neu('orbit_gang', 'Stationsgang', 1.2, 2.4, { orbit: true, vorlage: 'drawStation(), Gang' });
neu('orbit_licht', 'Positionslicht', 0.72, 0.72, { orbit: true, vorlage: 'drawStation(), Blinklicht' });
neu('orbit_fluegel', 'Stationsflügel', 8.4, 22, { orbit: true, vorlage: 'drawStation(), Solarflügel' });
neu('kleinsat', 'Kleinsatellit', 15.6, 5.84, { frei: true, vorlage: 'drawSat()' });
