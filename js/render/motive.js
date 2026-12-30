// Motive für atelier.js: Welches Modell steht in welcher Haltung vor dem Fotografen? Einheit 1 m, y nach oben, Ursprung wie im Modell.
// obj benennt den aufgebauten Gegenstand, key zusätzlich seine Haltung. Gleiche Anfragen bekommen dasselbe Motiv.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { P } from '../core/tokens.js';
import { CELL, PARTS } from '../data/parts.js';
import { TAU, clamp } from '../core/util.js';

const da = new Map();
const motiv = (key, neu) => { let m = da.get(key); if (!m) { if (da.size > 4000) da.clear(); da.set(key, m = { key, ...neu() }); m.obj ??= key; } return m; };
const drehe = (o, y) => { o.rotation.y = y; return o; };

/** Bauteil einer Rakete. Gespiegelte Seitenteile werden umgedreht statt gespiegelt, damit Schrift lesbar bleibt. */
export const teil = (id, flip = false) => motiv(id + (flip ? '<' : ''), () => ({ ids: [id], baue: async (M) => { await M.lade([id]); return drehe(await M.teil(id), flip ? Math.PI : 0); } }));
const BEIN = 28;
/** Landebein, k = 0 eingeklappt bis 1 ausgefahren, Ursprung an der Wand auf Höhe der Unterkante */
export function bein(id, k) { const n = Math.round(clamp(k, 0, 1) * BEIN), { ext, out } = PARTS[id].leg, h = PARTS[id].h; return motiv(id + '@' + n, () => ({ obj: id, ids: [id], rahmen: [-0.3, -(ext + 0.6) * CELL, (out + 1.4) * CELL, h * CELL + 0.2], baue: async (M) => { await M.lade([id]); return M.teil(id); }, stelle: (o) => o.userData.stelle(n / BEIN) })); }
/** Rover ohne sein Gestell, Ursprung auf Höhe der Achsen, in Fahrt also doppelt so groß wie in der Nutzlast */
export const rover = () => motiv('rover!', () => ({ ids: ['rover'], baue: async (M) => { await M.lade(['rover']); const o = await M.teil('rover'); o.getObjectByName('rover_gestell').visible = false; o.scale.setScalar(1 / 0.72); o.position.y = -0.87 / 0.72 * CELL; return o; } }));

/** Knoten eines Modells ein- und ausblenden. Ein einzeln gezeigter Knoten wandert mit seinem Drehpunkt in den Ursprung. */
const zeige = (o, id, nur, ohne) => { if (nur || ohne) for (const n of o.getObjectByName(id).children) { const k = n.name.replace(id + '_', ''); if (nur ? k !== nur : ohne?.includes(k)) n.visible = false; else if (nur) n.position.set(0, 0, 0); } return o; };
/** Gebäude. an: Licht. nur: ein beweglicher Knoten allein, ohne: Knoten, die gesondert gezeichnet werden. fort: Rover unterwegs. lichter: welche Fenster des Hotels brennen. fels: Farbe des Gesteins. dreh: Grundhaltung eines einzelnen Knotens, gegen den Uhrzeigersinn */
export function bau(id, { an = true, nur, ohne, fort = false, lichter, fels, dreh = 0 } = {}) {
  const key = `${id}|${an ? 1 : 0}|${nur ?? ''}|${ohne ? '-' + ohne.join() : ''}|${fort ? 1 : 0}|${lichter ?? ''}|${fels ?? ''}${dreh ? '|' + dreh : ''}`; return motiv(key, () => ({ ids: id === 'garage' ? [id, 'rover'] : [id], baue: async (M) => {
    const o = zeige(await M.gebaeude(id, 0, 0, an, fort), id, nur, ohne); if (lichter !== undefined) for (const i of [0, 1, 2]) if (!(lichter >> i & 1)) M.schalte(o.getObjectByName(`${id}_licht${i + 1}`), false);
    if (dreh) o.getObjectByName(`${id}_${nur}`).rotation.z = dreh;
    if (fels) { const n = o.getObjectByName(id + '_fels'); n.traverse((q) => { if (q.isMesh) { q.material = q.material.clone(); const c = q.material.color, alt = c.clone(); c.set(fels); alt.set(P.fels2); c.setRGB(c.r / alt.r, c.g / alt.g, c.b / alt.b); } }); } return o;
  } }));
}
/** Stück der Orbitalstation oder Verbindungsgang, ab: nach unten geklappt */
export const stueck = (id, ab = false, an = true) => motiv(`${id}!${ab ? 1 : 0}${an ? 1 : 0}`, () => ({ ids: [id], baue: async (M) => { await M.lade([id]); return M.schalte(await M.stelle(id, 0, 0, ab), an); } }));

const RUNDE = 48;
/** Zentrifuge am Astronautenquartier, von der Seite gesehen, a: Winkel um die Hochachse */
export function zentrifuge(a) { const n = (Math.round(a / TAU * RUNDE) % RUNDE + RUNDE) % RUNDE, id = 'astronautenquartier'; return motiv('zentrifuge@' + n, () => ({ obj: 'zentrifuge', ids: [id], rahmen: [-8.2, -1.6, 8.2, 1.6], baue: async (M) => zeige(await M.gebaeude(id, 0, 0), id, 'zentrifuge'), stelle: (o) => { o.getObjectByName(id + '_zentrifuge').rotation.y = n / RUNDE * TAU; } })); }
/** Probe in ihren zwei Farben, Halbmesser 1. n: Nummer der Drehung, damit gleiche Formen verschieden aussehen */
export const probe = (form, c1, c2, n = 0) => motiv(`probe|${form}|${c1}|${c2}|${n}`, () => ({ ids: ['probe_' + form], baue: (M) => M.probe(form, c1, c2, n * 1.3) }));
/** Fundstück, Halbmesser 1 */
export const fund = (form) => motiv('fund|' + form, () => ({ ids: ['fund_' + form], baue: async (M) => { const id = 'fund_' + form; await M.lade([id]); return M.teil(id); } }));

/** Bilder je Durchgang einer Bewegung */
const TAKTE = { gehen: 20, greifen: 14, ruhe: 6, schweben: 1, sitzen: 1, liegen: 1, winken: 12 };
const bild = (pose, k) => { const n = TAKTE[pose]; return pose === 'greifen' ? Math.round(clamp(k, 0, 1) * n) : ((Math.floor(k * n) % n) + n) % n; };
/** Mensch von der Seite, Blick nach rechts, Füße im Ursprung */
export function mensch(id, pose, k, farbe, face) {
  const n = bild(pose, k), wer = `${id}|${farbe}|${face ? [face.hair, face.skin, face.cut, face.brow, +!!face.glasses, face.beard].join() : ''}|${pose === 'liegen' ? 'l' : ''}`, liegt = pose === 'liegen';
  return motiv(`${wer}|${pose}${n}`, () => ({ obj: wer, ids: [id], rahmen: liegt ? [-1.2, -0.15, 1.2, 0.6] : [-0.85, -0.35, 0.95, 2.35], baue: async (M) => { const { Group } = await import('../ego/vendor/three.js'), g = new Group(), f = await M.figur(id, { farbe, ...(face ? { face } : {}) }); g.add(f); g.userData.f = f; return drehe(g, liegt ? -Math.PI / 2 : Math.PI / 2); }, stelle: (o) => o.userData.f.userData.stelle(pose, n / TAKTE[pose]) }));
}
/** Brustbild für die Personalakte, Rahmen 0,86 m um den Kopf */
export const kopf = (farbe, face, muede) => { const wer = `kopf|${farbe}|${[face.hair, face.skin, face.cut, face.brow, +!!face.glasses, face.beard].join()}`; return motiv(wer + (muede ? 'm' : ''), () => ({ obj: wer, ids: ['bewohner'], rahmen: KOPF, baue: (M) => M.figur('bewohner', { farbe, face }), stelle: (o) => { o.userData.stelle('ruhe', 0); o.userData.knochen.augen.scale.y = muede ? 0.35 : 1; } })); };
export const KOPF = [-0.43, 1.17, 0.43, 2.03];
