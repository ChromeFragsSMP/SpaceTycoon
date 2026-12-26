// Fertigraketen. Eine Rakete ist eine Liste von Zeilen [Teil, x, y, gespiegelt], die Mittelachse liegt bei x = 0.
import { PARTS } from './parts.js';

/**
 * Baut einen Stapel von unten nach oben. Eintrag: 'id' oder ['id', [Seitenteile]].
 * Seitenteil: [id, Höhe über der Unterkante, Abstand zur Wand, nur rechts?]. Ohne das letzte Feld wird gespiegelt.
 */
export function stack(list) {
  const rows = []; let y = 0;
  for (const it of list) {
    const [id, sides = []] = Array.isArray(it) ? it : [it], p = PARTS[id];
    rows.push([id, -p.w / 2, y, false]);
    for (const [sid, dy, off = 0, one = false] of sides) {
      rows.push([sid, p.w / 2 + off, y + dy, false]);
      if (!one) rows.push([sid, -p.w / 2 - off - PARTS[sid].w, y + dy, true]);
    }
    y += p.h;
  }
  return rows;
}

const boeller = (dy) => [['dr', dy + 1], ['dr', dy + 5], ['boeller', dy, 1], ['nases', dy + 8, 1]];
const kanone = (dy) => [['dr', dy + 1], ['dr', dy + 6], ['kanone', dy - 2, 1], ['nasem', dy + 12, 1]];
const fin = [['flosse', 0]], rudder = [['leitwerk', 0]], legs = [['beins', 0]];
const lab = (dy) => ['thermo', dy, 0, true];

export const PRESETS = [
  {
    id: 'huepfer', name: 'Hüpfer', goal: 'Senkrecht hoch, am Schirm zurück', reach: 'Rand des Weltraums',
    rows: stack([['foehn', fin], ['tm4', [lab(3)]], 'spatz', 'schirm']),
  },
  {
    id: 'kiebitz', name: 'Kiebitz', goal: 'Umlaufbahn und zurück', reach: 'Erdumlaufbahn',
    rows: stack([['foehn', fin], ['tm4', boeller(0)], 'tm4', 'dm', 'foehn', ['tm2', [lab(1)]], 'dm', 'spatz', 'schirm']),
  },
  {
    id: 'postbote', name: 'Postbote', goal: 'Setzt einen Satelliten aus', reach: 'Erdumlaufbahn, ohne Besatzung',
    rows: stack([['foehn', fin], ['tm4', boeller(0)], 'tm4', 'dm', 'foehn', 'tm2', 'fink', 'sat', 'nasem']),
  },
  {
    id: 'mondfalke', name: 'Mondfalke', goal: 'Mondlandung mit Rückflug', reach: 'Mond, mit Rückflug',
    rows: stack([['orkan', rudder], 'tl8', 'alm', 'dm', 'mistral', ['tm4', legs], ['tm2', [lab(1)]], 'dm', 'schildm', 'spatz', 'schirm']),
  },
  {
    id: 'packesel', name: 'Packesel', goal: 'Bringt einen Basis-Bausatz ans Ziel', reach: 'Mond und Mars, ohne Rückflug',
    rows: stack([['orkan', rudder], 'tl8', 'tl8', 'alm', 'dm', 'mistral', ['tm8', [['beinl', 0]]], 'tm4', 'basis', 'fink', 'nasem']),
  },
  {
    id: 'marsvogel', name: 'Marsvogel', goal: 'Marslandung mit Rückflug', reach: 'Mars und Ceres, mit Rückflug',
    rows: stack([['orkan', rudder], 'tl8', 'tl8', 'alm', 'dm', 'mistral', ['tm8', legs], ['tm4', [lab(3)]], 'dm', 'schildm', 'spatz', 'schirm']),
  },
  {
    id: 'albatros', name: 'Albatros', goal: 'Atomantrieb für die ganz weite Reise', reach: 'Jupitermonde und dahinter, mit Rückflug',
    rows: stack([['orkan', rudder], ['tl8', kanone(0)], 'tl8', 'alm', 'dm', ['polarlicht', [['beinl', 1]]], 'tm8', ['tm8', [lab(7)]], 'box', 'dm', 'schildm', 'spatz', 'schirm']),
  },
];
