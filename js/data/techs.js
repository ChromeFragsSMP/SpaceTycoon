// Forschung. Kosten in Forschungspunkten (FP). x/y ist der Platz im Technikbaum.
import { PART_LIST } from './parts.js';

export const TECHS = [
  { id: 'stufen', name: 'Tankbau', cost: 6, x: 1, y: 1, req: [], icon: 'stufen', desc: 'Zehn Tonnen Treibstoff am Stück und Flossen, die tatsächlich lenken. Jeder weite Weg beginnt hier.' },
  { id: 'messtechnik', name: 'Messtechnik', cost: 8, x: 1, y: 3, req: [], icon: 'kamera', desc: 'Kamera und Spektrometer. Jede Messung an einem neuen Ort bringt Forschungspunkte.' },
  { id: 'sonden', name: 'Unbemannter Flug', cost: 12, x: 1, y: 5, req: [], icon: 'satellit', desc: 'Steuerring und Satelliten. Niemand muss mit, niemand beschwert sich.' },

  { id: 'vakuum', name: 'Vakuumtriebwerke', cost: 12, x: 2, y: 0, req: ['stufen'], icon: 'triebwerk', desc: 'Große Glocken für Orte ohne Luft. Am Boden taugen sie nichts.' },
  { id: 'schwerlast', name: 'Schwerlast', cost: 20, x: 2, y: 1, req: ['stufen'], icon: 'tank', desc: 'Drei Meter Durchmesser. Wer mehr mitnehmen möchte als sich selbst, fängt hier an.' },
  { id: 'landetechnik', name: 'Landetechnik', cost: 12, x: 2, y: 2, req: ['stufen'], icon: 'bein', desc: 'Landebeine und eine Kabine für Orte ohne Wetter.' },
  { id: 'hitzeschutz', name: 'Hitzeschutz', cost: 8, x: 2, y: 3, req: ['messtechnik'], icon: 'flamme', desc: 'Wer vom Mond kommt, ist schnell. Schnell heißt heiß.' },
  { id: 'geologie', name: 'Geologie', cost: 22, x: 2, y: 4, req: ['messtechnik'], icon: 'stein', desc: 'Kernbohrer und Probentresor. Steine werden mehr wert.' },
  { id: 'booster', name: 'Großbooster', cost: 16, x: 2, y: 5, req: ['sonden'], icon: 'booster', desc: 'Siebzehn Tonnen Feststoff je Seite. Bitte Abstand halten.' },

  { id: 'tiefraum', name: 'Tiefraumflug', cost: 60, x: 3, y: 0, req: ['vakuum', 'schwerlast'], icon: 'komet', desc: 'Große Oberstufe für die Reise zu den äußeren Planeten.' },
  { id: 'mehrsitzer', name: 'Mehrsitzer', cost: 34, x: 3, y: 1, req: ['schwerlast', 'hitzeschutz'], icon: 'crew', desc: 'Platz für drei, samt großem Schirm und Topflappen.' },
  { id: 'basisbau', name: 'Basisbau', cost: 36, x: 3, y: 2, req: ['landetechnik', 'schwerlast'], icon: 'basis', desc: 'Bausatz, Fracht und schwere Beine. Der erste Wohnsitz ohne Postanschrift.' },
  { id: 'rover', name: 'Rover', cost: 28, x: 3, y: 3, req: ['landetechnik', 'geologie'], icon: 'rover', desc: 'Vier Räder für unterwegs, dazu die Garage für Expeditionen.' },
  { id: 'eisabbau', name: 'Eisabbau', cost: 30, x: 3, y: 4, req: ['geologie'], icon: 'tropfen', desc: 'Eisbohrer für Basen. Wasser ist der Anfang von allem.' },
  { id: 'station', name: 'Orbitalstation', cost: 50, x: 3, y: 5, req: ['sonden', 'booster'], icon: 'station', desc: 'Ein Nest in der Umlaufbahn: Tankstelle, Labor und Aussicht.' },

  { id: 'nuklear', name: 'Atomantrieb', cost: 140, x: 4, y: 0, req: ['tiefraum'], icon: 'atom', desc: 'Doppelter Wirkungsgrad. Damit rückt Jupiter in Reichweite.' },
  { id: 'kernkraft', name: 'Kernkraft', cost: 80, x: 4, y: 1, req: ['tiefraum', 'basisbau'], icon: 'reaktor', desc: 'Strom für Basen, auch dort, wo die Sonne nur ein Stern ist.' },
  { id: 'metallurgie', name: 'Metallurgie', cost: 40, x: 4, y: 2, req: ['basisbau'], icon: 'hammer', desc: 'Erzmine und Schmelze. Baumaterial muss nicht mehr eingeflogen werden.' },
  { id: 'hydroponik', name: 'Hydroponik', cost: 28, x: 4, y: 3, req: ['basisbau', 'eisabbau'], icon: 'blatt', desc: 'Gewächshäuser. Der erste Salat kostet umgerechnet neun Millionen.' },
  { id: 'treibstoff', name: 'Treibstoffwerk', cost: 50, x: 4, y: 4, req: ['eisabbau', 'basisbau'], icon: 'zapfsaeule', desc: 'Raffinerie und Startrampe: volltanken, wo vorher nur Staub war.' },

  { id: 'ionen', name: 'Ionenantrieb', cost: 220, x: 5, y: 0, req: ['nuklear'], icon: 'ion', desc: 'Winziger Schub, riesige Reichweite. Für Menschen mit Geduld.' },
  { id: 'helium', name: 'Helium-3', cost: 90, x: 5, y: 1, req: ['metallurgie', 'kernkraft'], icon: 'gas', desc: 'Der Mondstaub steckt voller Fusionsbrennstoff. Die Kundschaft zahlt gut.' },
  { id: 'tourismus', name: 'Tourismus', cost: 60, x: 5, y: 3, req: ['hydroponik'], icon: 'koffer', desc: 'Hotel und Biergarten. Die Aussicht ist unbezahlbar, der Rest nicht.' },
];

export const TECH = Object.fromEntries(TECHS.map((t) => [t.id, t]));
for (const t of TECHS) t.parts = PART_LIST.filter((p) => p.tech === t.id).map((p) => p.id);

/** Alles, was bis zu diesen Techniken noch zu erforschen ist, Voraussetzungen zuerst */
export function wayTo(S, ids) { const out = []; const go = (id) => { if (!id || S.tech.includes(id) || out.includes(TECH[id])) return; TECH[id].req.forEach(go); out.push(TECH[id]); }; ids.forEach(go); return out; }
export const canResearch = (S, t) => !S.tech.includes(t.id) && t.req.every((r) => S.tech.includes(r));
export const hasPart = (S, d) => !d.tech || S.tech.includes(d.tech) || !!S.sandbox;
/** Fehlende Techniken für einen Entwurf. */
export function missingTech(S, rows, PARTS) {
  const m = new Set();
  for (const r of rows) { const d = PARTS[r[0]]; if (d && !hasPart(S, d)) m.add(d.tech); }
  return [...m];
}
