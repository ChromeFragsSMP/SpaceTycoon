// Modelle der Himmelskörper: Startwert, Oktaven, Farbrampe und Merkmale. Daraus entsteht assets/blender/planets.json für die Blender-Skripte.
// Farben und Zonen stehen in bodies.js, die Merkmale in skygl.js. Hier wird nichts neu erfunden, nur zusammengetragen.
import { BODY_LIST, blendWidth } from './bodies.js';
import { hash2, smooth } from '../core/util.js';
import { P, PLANET } from '../core/tokens.js';
import { FEAT } from '../render/skygl.js';
import { octaves, seedOf } from '../ego/planet.js';

/** Alle Welten außer der Sonne. Die ist Licht und hat keine Oberfläche. w, h: Durchmesser mit Luftsaum oder Ringen in Zellen, der Planet selbst misst 4 (Radius 1). */
export const PLANETEN = Object.fromEntries(BODY_LIST.filter((b) => !b.star).map((b) => [b.id, { id: b.id, name: b.name, planet: true, w: b.rings ? 9 : 4.2, h: b.rings ? 9 : 4.2, gas: !!b.gas, wolken: FEAT[b.id][0][3] > 0, ringe: !!b.rings, quelle: 'ego/planet.js', vorlage: `Planet, ${b.id}` }]));

const zonen = (b) => b.zones?.map(([bis, art], i, alle) => { const z = b.biomes[art]; return { bis, art, hell: z.col[0], mittel: z.col[1], hoehe: z.h0, uebergang: +blendWidth(b, i, (i + 1) % alle.length).toFixed(4) }; }) ?? null;
/** Durchlässigkeit der Ringe von innen nach außen, 1024 Schritte wie in planet.js, mit Lücke */
const ringe = () => Array.from({ length: 1024 }, (_, i) => { const k = i / 1024; return Math.round(255 * (k > 0.55 && k < 0.61 ? 0.04 : (0.35 + 0.6 * hash2(i >> 4, 3)) * (0.86 + 0.14 * hash2(i, 5)) * smooth(0, 0.08, k) * smooth(1, 0.94, k))); });

export const planetenliste = () => Object.fromEntries(BODY_LIST.filter((b) => !b.star).map((b) => {
  const [[krater, risse, baender, wolken], [dunst, eis, verzerrung, wirbel]] = FEAT[b.id];
  return [b.id, { name: b.name, seed: seedOf(b), oktaven: octaves(b), rampe: b.col, relief: b.terr ? PLANET.relief : 0, neigung: PLANET.schraeg, merkmale: { krater, risse, baender, wolken, dunst, eiskappe: eis < 1.5 ? eis : null, fleck: eis > 1.5, verzerrung, wirbel }, wasser: b.liquid ? b.liquid.col.slice(0, 2) : null, zonen: zonen(b), ...(b.rings ? { ringe: { innen: 1.25, aussen: 2.25, farbe: P.sand5, dichte: ringe() } } : {}), quelle: PLANETEN[b.id].quelle, vorlage: PLANETEN[b.id].vorlage }];
}));
