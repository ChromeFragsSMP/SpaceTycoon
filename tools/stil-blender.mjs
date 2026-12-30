// Schreibt assets/blender/stil.json (Palette, Werkstoffklassen, Bauteilmaße) und planets.json (Startwerte, Oktaven, Farbrampen, Zonen) für die Blender-Skripte.
// Quelle bleiben js/core/tokens.js, js/data/parts.js und js/data/bodies.js. Aufruf: npm run stil
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { P, KLASSE } from '../js/core/tokens.js';
import { PARTS, CELL } from '../js/data/parts.js';
import { BAUTEN } from '../js/data/bauten.js';
import { GELAENDE } from '../js/data/gelaende.js';
import { FIGUREN } from '../js/data/figuren.js';
import { KABINE } from '../js/data/kabine.js';
import { planetenliste } from '../js/data/planeten.js';

/** Verkleidungen um Triebwerke, unter denen noch eine Stufe hängt: je Größe eine, 0,35 Zellen niedriger als das Triebwerk (siehe js/render/scene.js) */
export const huellen = () => Object.fromEntries(Object.values(PARTS).filter((d) => d.eng && !d.eng.solid).map((d) => [`huelle${d.w}x${d.h}`, { name: `Verkleidung ${d.w} × ${d.h}`, w: d.w, h: +(d.h - 0.35).toFixed(2), vorlage: 'shroud()' }]));
/** Nutzlasten nach dem Abladen. Satellit und Rover lassen dasselbe offene Gestell zurück. */
export const leere = () => ({ gestell: { name: 'Leeres Gestell', w: 4, h: 3, vorlage: 'sat und rover, leer' }, ...Object.fromEntries(['kiste', 'vorrat', 'basis', 'station'].map((id) => [id + '_leer', { name: PARTS[id].name + ', leer', w: PARTS[id].w, h: PARTS[id].h, vorlage: id + ', leer' }])) });
export const stil = () => JSON.stringify({ hinweis: 'Erzeugt aus js/core/tokens.js und js/data/parts.js mit npm run stil. Nicht von Hand ändern.', zelle: CELL, palette: P, klasse: KLASSE, masse: { ...Object.fromEntries(Object.values(PARTS).map((d) => [d.id, { name: d.name, w: d.w, h: d.h, ...(d.leg ? { bein: d.leg } : {}) }])), ...huellen(), ...leere(), ...Object.fromEntries([...Object.values(BAUTEN), ...Object.values(FIGUREN), ...Object.values(KABINE), ...Object.values(GELAENDE)].map(({ id, name, w, h, farbe, dichte, quelle, vorlage = id }) => [id, { name, w, h, ...(farbe ? { farbe } : {}), ...(dichte ? { dichte } : {}), quelle, vorlage }])) } }, null, 1) + '\n';
/** Je Welt ein Block, Listen von Zahlen in einer Zeile */
export const welten = () => `{\n "hinweis": "Erzeugt aus js/data/bodies.js, js/render/skygl.js und js/core/tokens.js mit npm run stil. Nicht von Hand ändern.",\n${Object.entries(planetenliste()).map(([id, w]) => ` "${id}": ${JSON.stringify(w)}`).join(',\n')}\n}\n`;
export const schreibe = () => { writeFileSync(new URL('../assets/blender/stil.json', import.meta.url), stil()); writeFileSync(new URL('../assets/blender/planets.json', import.meta.url), welten()); };
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) schreibe();
