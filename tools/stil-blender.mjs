// Schreibt assets/blender/stil.json: Palette, Werkstoffklassen und Bauteilmaße für die Blender-Skripte.
// Quelle bleiben js/core/tokens.js und js/data/parts.js. Aufruf: npm run stil
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { P, KLASSE } from '../js/core/tokens.js';
import { PARTS, CELL } from '../js/data/parts.js';

export const stil = () => JSON.stringify({ hinweis: 'Erzeugt aus js/core/tokens.js und js/data/parts.js mit npm run stil. Nicht von Hand ändern.', zelle: CELL, palette: P, klasse: KLASSE, masse: Object.fromEntries(Object.values(PARTS).map((d) => [d.id, { name: d.name, w: d.w, h: d.h, ...(d.leg ? { bein: d.leg } : {}) }])) }, null, 1) + '\n';
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) writeFileSync(new URL('../assets/blender/stil.json', import.meta.url), stil());
