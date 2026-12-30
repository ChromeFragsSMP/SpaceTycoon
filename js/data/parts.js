// Alle Bauteile. Maße in Rasterzellen zu je einem halben Meter, Massen in kg, Kosten in Mio. €.
// att: An welchen Seiten sich etwas befestigen lässt (T oben, B unten, L links, R rechts).
// Seitenteile (side) hängen mit ihrer linken Kante an der Rakete; links der Rakete werden sie gespiegelt.
export const CELL = 0.5;

export const CATS = [
  { id: 'kapsel', name: 'Steuerung' },
  { id: 'tank', name: 'Tanks' },
  { id: 'antrieb', name: 'Antrieb' },
  { id: 'struktur', name: 'Struktur' },
  { id: 'landung', name: 'Landung' },
  { id: 'forschung', name: 'Messgeräte' },
  { id: 'nutzlast', name: 'Nutzlast' },
];

const eng = (fv, fs, iv, is, gim, fx = 'kerosin') => ({ fv: fv * 1e3, fs: fs * 1e3, iv, is, gim, fx });

const LIST = [
  // ---------- Steuerung ----------
  { id: 'spatz', name: 'Kapsel „Spatz“', cat: 'kapsel', w: 4, h: 3, m: 1250, cost: 1.4, crew: 1, wheel: 26e3, slots: 6, maxT: 2050, tol: 10, att: 'TB', cdT: 0.4, cdB: 1.1,
    poly: [[0, 0], [4, 0], [3, 3], [1, 3]], desc: 'Ein Sitz, ein Fenster, eine Thermoskanne. Mehr braucht es nicht.' },
  { id: 'biene', name: 'Landekabine „Biene“', cat: 'kapsel', w: 4, h: 3, m: 850, cost: 2.2, crew: 2, wheel: 24e3, slots: 10, maxT: 950, tol: 11, att: 'TB', cdT: 0.7, cdB: 1, tech: 'landetechnik',
    poly: [[0, 0], [4, 0], [3.4, 3], [0.6, 3]], desc: 'Zwei Plätze, papierdünne Wände. Für Orte ohne Luft gedacht, und nur dafür.' },
  { id: 'adler', name: 'Kapsel „Adler“', cat: 'kapsel', w: 6, h: 5, m: 3300, cost: 4.6, crew: 3, wheel: 70e3, slots: 16, maxT: 2150, tol: 10, att: 'TB', cdT: 0.4, cdB: 1.1, tech: 'mehrsitzer',
    poly: [[0, 0], [6, 0], [4, 5], [2, 5]], desc: 'Drei Sitze. Wer in der Mitte sitzt, muss für alle anderen aufstehen.' },
  { id: 'fink', name: 'Steuerring „Fink“', cat: 'kapsel', w: 4, h: 1, m: 160, cost: 0.9, crew: 0, probe: true, wheel: 16e3, slots: 3, maxT: 1500, tol: 9, att: 'TB', cdT: 0.9, cdB: 1, tech: 'sonden',
    desc: 'Fliegt ohne Besatzung. Beschwert sich nie, bekommt aber auch keine Parade.' },

  // ---------- Tanks ----------
  { id: 'ts2', name: 'Tank S-2', cat: 'tank', w: 2, h: 2, m: 90, fuel: 700, cost: 0.12, maxT: 1450, tol: 7, att: 'TBLR', desc: '700 kg Treibstoff in handlicher Größe.' },
  { id: 'ts4', name: 'Tank S-4', cat: 'tank', w: 2, h: 4, m: 170, fuel: 1400, cost: 0.2, maxT: 1450, tol: 7, att: 'TBLR', desc: '1,4 t Treibstoff, schlank verpackt.' },
  { id: 'tm2', name: 'Tank M-2', cat: 'tank', w: 4, h: 2, m: 310, fuel: 2500, cost: 0.3, maxT: 1450, tol: 7, att: 'TBLR', desc: '2,5 t Treibstoff. Die Hausmacher-Portion.' },
  { id: 'tm4', name: 'Tank M-4', cat: 'tank', w: 4, h: 4, m: 600, fuel: 5000, cost: 0.5, maxT: 1450, tol: 7, att: 'TBLR', desc: '5 t Treibstoff. Das Arbeitstier.' },
  { id: 'tm8', name: 'Tank M-8', cat: 'tank', w: 4, h: 8, m: 1150, fuel: 10000, cost: 0.95, maxT: 1450, tol: 7, att: 'TBLR', tech: 'stufen', desc: '10 t Treibstoff am Stück.' },
  { id: 'tl4', name: 'Tank L-4', cat: 'tank', w: 6, h: 4, m: 1400, fuel: 12000, cost: 1.2, maxT: 1450, tol: 7, att: 'TBLR', tech: 'schwerlast', desc: '12 t. Hier passt ein Kleinwagen quer hinein, warum auch immer.' },
  { id: 'tl8', name: 'Tank L-8', cat: 'tank', w: 6, h: 8, m: 2700, fuel: 24000, cost: 2.2, maxT: 1450, tol: 7, att: 'TBLR', tech: 'schwerlast', desc: '24 t Treibstoff. Rauchen in der Montagehalle ist ab sofort untersagt.' },
  { id: 'ams', name: 'Übergang M auf S', cat: 'tank', w: 4, h: 2, m: 190, fuel: 1300, cost: 0.2, maxT: 1900, tol: 7, att: 'TB', poly: [[0, 0], [4, 0], [3, 2], [1, 2]], topW: 2, cdT: 0.4, desc: 'Verjüngt von 2 m auf 1 m Durchmesser. Mit Treibstoff, weil sonst schade.' },
  { id: 'alm', name: 'Übergang L auf M', cat: 'tank', w: 6, h: 2, m: 520, fuel: 4300, cost: 0.5, maxT: 1900, tol: 7, att: 'TB', poly: [[0, 0], [6, 0], [5, 2], [1, 2]], topW: 4, cdT: 0.4, tech: 'schwerlast', desc: 'Verjüngt von 3 m auf 2 m Durchmesser.' },

  // ---------- Antrieb ----------
  { id: 'foehn', name: 'Triebwerk „Föhn“', cat: 'antrieb', w: 4, h: 3, m: 850, cost: 0.9, maxT: 1900, tol: 9, att: 'TBLR', cdB: 0.9, eng: eng(225, 200, 188, 166, 0.09), desc: 'Das erste eigene Triebwerk. Laut, durstig, zuverlässig.' },
  { id: 'zephir', name: 'Triebwerk „Zephir“', cat: 'antrieb', w: 2, h: 2, m: 130, cost: 0.6, maxT: 1900, tol: 9, att: 'TB', cdB: 0.9, eng: eng(34, 11, 246, 80, 0.07, 'blau'), tech: 'vakuum', desc: 'Klein und sparsam. Blüht erst im Vakuum auf, wie manche Kollegen.' },
  { id: 'mistral', name: 'Triebwerk „Mistral“', cat: 'antrieb', w: 4, h: 3, m: 380, cost: 1.3, maxT: 1900, tol: 9, att: 'TBLR', cdB: 0.9, eng: eng(100, 34, 254, 86, 0.07, 'blau'), tech: 'vakuum', desc: 'Oberstufentriebwerk für den Weg zum Mond und die Bremsung davor.' },
  { id: 'bora', name: 'Triebwerk „Bora“', cat: 'antrieb', w: 4, h: 4, m: 1250, cost: 2.1, maxT: 1950, tol: 9, att: 'TBLR', cdB: 0.9, eng: eng(400, 365, 214, 194, 0.09), tech: 'schwerlast', desc: 'Doppelt so stark wie der Föhn, dabei höflicher im Verbrauch.' },
  { id: 'orkan', name: 'Triebwerk „Orkan“', cat: 'antrieb', w: 6, h: 5, m: 3300, cost: 5, maxT: 1950, tol: 9, att: 'TBLR', cdB: 0.9, eng: eng(1180, 1070, 216, 196, 0.08), tech: 'schwerlast', desc: 'Hebt sechzig Tonnen. Die Nachbargemeinde hat bereits geschrieben.' },
  { id: 'passat', name: 'Triebwerk „Passat“', cat: 'antrieb', w: 6, h: 4, m: 1150, cost: 3.4, maxT: 1950, tol: 9, att: 'TBLR', cdB: 0.9, eng: eng(300, 110, 262, 96, 0.07, 'blau'), tech: 'tiefraum', desc: 'Große Oberstufe mit sehr großer Glocke. Bitte nicht anschlagen.' },
  { id: 'polarlicht', name: 'Atomtriebwerk „Polarlicht“', cat: 'antrieb', w: 4, h: 6, m: 1700, cost: 9, maxT: 2100, tol: 9, att: 'TBLR', cdB: 0.9, eng: eng(92, 12, 560, 75, 0.05, 'gruen'), tech: 'nuklear', desc: 'Doppelter Wirkungsgrad. Das Leuchten ist normal, sagt die Herstellerin.' },
  { id: 'irrlicht', name: 'Ionentriebwerk „Irrlicht“', cat: 'antrieb', w: 4, h: 2, m: 450, cost: 14, maxT: 1700, tol: 8, att: 'TB', cdB: 0.9, eng: eng(14, 0.5, 2100, 80, 0.04, 'ion'), tech: 'ionen', desc: 'Schiebt so sanft wie ein Blatt Papier, aber es hört nie auf.' },
  { id: 'boeller', name: 'Booster „Böller“', cat: 'antrieb', w: 2, h: 8, m: 480, fuel: 2900, cost: 0.4, maxT: 1700, tol: 8, att: 'TBLR', cdT: 0.8, eng: { ...eng(118, 108, 172, 157, 0), solid: true, fx: 'fest' }, desc: 'Feststoff. Einmal gezündet, gibt es kein Zurück und keinen Drosselhebel.' },
  { id: 'kanone', name: 'Booster „Kanonenschlag“', cat: 'antrieb', w: 4, h: 14, m: 2300, fuel: 17000, cost: 1.9, maxT: 1700, tol: 8, att: 'TBLR', cdT: 0.8, eng: { ...eng(520, 480, 180, 166, 0), solid: true, fx: 'fest' }, tech: 'booster', desc: 'Siebzehn Tonnen Feststoff. Der Name ist wörtlich zu nehmen.' },

  // ---------- Struktur ----------
  { id: 'dm', name: 'Trennring M', cat: 'struktur', w: 4, h: 1, m: 110, cost: 0.1, maxT: 1700, tol: 9, att: 'TB', dec: 'stack', desc: 'Trennt die Stufe darunter ab. Bitte erst nach Brennschluss.' },
  { id: 'ds', name: 'Trennring S', cat: 'struktur', w: 2, h: 1, m: 45, cost: 0.06, maxT: 1700, tol: 9, att: 'TB', dec: 'stack', desc: 'Wie der große, nur kleiner.' },
  { id: 'dl', name: 'Trennring L', cat: 'struktur', w: 6, h: 1, m: 240, cost: 0.2, maxT: 1700, tol: 9, att: 'TB', dec: 'stack', tech: 'schwerlast', desc: 'Trennt auch die ganz großen Dinge des Lebens.' },
  { id: 'dr', name: 'Seitentrenner', cat: 'struktur', w: 1, h: 2, m: 50, cost: 0.08, maxT: 1700, tol: 9, att: 'LR', dec: 'radial', side: true, desc: 'Hält Booster an der Seite und wirft sie ab, wenn sie leer sind.' },
  { id: 'nasem', name: 'Spitze M', cat: 'struktur', w: 4, h: 3, m: 90, cost: 0.08, maxT: 1900, tol: 9, att: 'B', cdT: 0.12, poly: [[0, 0], [4, 0], [2.4, 3], [1.6, 3]], desc: 'Macht aus einem Zylinder eine Rakete.' },
  { id: 'nases', name: 'Spitze S', cat: 'struktur', w: 2, h: 2, m: 35, cost: 0.04, maxT: 1900, tol: 9, att: 'B', cdT: 0.12, poly: [[0, 0], [2, 0], [1.2, 2], [0.8, 2]], desc: 'Für Booster mit Sinn für Aerodynamik.' },
  { id: 'nasel', name: 'Spitze L', cat: 'struktur', w: 6, h: 4, m: 210, cost: 0.16, maxT: 1900, tol: 9, att: 'B', cdT: 0.12, poly: [[0, 0], [6, 0], [3.4, 4], [2.6, 4]], tech: 'schwerlast', desc: 'Drei Meter Durchmesser, null Kanten.' },
  { id: 'flosse', name: 'Leitflosse', cat: 'struktur', w: 2, h: 3, m: 60, cost: 0.05, maxT: 1700, tol: 10, att: 'L', side: true, fin: 2.2, poly: [[0, 0], [2, -0.4], [2, 1], [0, 3]], desc: 'Hält die Spitze vorn. Klingt banal, ist es nicht.' },
  { id: 'leitwerk', name: 'Steuerflosse', cat: 'struktur', w: 3, h: 4, m: 130, cost: 0.2, maxT: 1800, tol: 10, att: 'L', side: true, fin: 4.5, steer: true, poly: [[0, 0], [3, -0.4], [3, 1.2], [0, 4]], tech: 'stufen', desc: 'Bewegliches Ruder für schwere Raketen.' },
  { id: 'gitter', name: 'Gitterträger', cat: 'struktur', w: 4, h: 2, m: 110, cost: 0.06, maxT: 1600, tol: 10, att: 'TBLR', desc: 'Schafft Abstand, wo Abstand nötig ist.' },

  // ---------- Landung ----------
  { id: 'schirm', name: 'Fallschirm', cat: 'landung', w: 2, h: 1, m: 90, cost: 0.15, maxT: 2100, tol: 10, att: 'B', cdT: 0.35, chute: 1000, poly: [[0, 0], [2, 0], [1.5, 1], [0.5, 1]], desc: 'Öffnet sich von selbst, sobald es sicher ist. Der Schirm hat Nerven, Sie auch?' },
  { id: 'schirmg', name: 'Großfallschirm', cat: 'landung', w: 2, h: 2, m: 230, cost: 0.4, maxT: 2150, tol: 10, att: 'B', cdT: 0.3, chute: 2900, poly: [[0, 0], [2, 0], [1.4, 2], [0.6, 2]], tech: 'mehrsitzer', desc: 'Drei Schirme in einer Dose, für die schwere Kapsel.' },
  { id: 'schirmr', name: 'Seitenfallschirm', cat: 'landung', w: 1, h: 2, m: 110, cost: 0.2, maxT: 1700, tol: 9, att: 'L', side: true, chute: 1000, tech: 'landetechnik', desc: 'Für alles, was oben keinen Platz mehr hat.' },
  { id: 'schildm', name: 'Hitzeschild M', cat: 'landung', w: 4, h: 1, m: 260, cost: 0.35, maxT: 3500, tol: 11, att: 'TB', cdB: 1.25, shield: true, poly: [[0.4, 0], [3.6, 0], [4, 1], [0, 1]], tech: 'hitzeschutz', desc: 'Topflappen für 2.500 Grad. Gehört ganz nach unten an die Kapsel.' },
  { id: 'schildl', name: 'Hitzeschild L', cat: 'landung', w: 6, h: 1, m: 600, cost: 0.8, maxT: 3500, tol: 11, att: 'TB', cdB: 1.25, shield: true, poly: [[0.5, 0], [5.5, 0], [6, 1], [0, 1]], tech: 'mehrsitzer', desc: 'Der große Topflappen.' },
  { id: 'beins', name: 'Landebein', cat: 'landung', w: 1, h: 3, m: 85, cost: 0.12, maxT: 1700, tol: 13, att: 'L', side: true, leg: { ext: 3.4, out: 2.6 }, tech: 'landetechnik', desc: 'Federt bis 13 m/s. Darunter bitte genug Platz fürs Triebwerk lassen.' },
  { id: 'beinl', name: 'Schweres Landebein', cat: 'landung', w: 1, h: 5, m: 230, cost: 0.35, maxT: 1700, tol: 14, att: 'L', side: true, leg: { ext: 5.4, out: 4 }, tech: 'basisbau', desc: 'Für Lasten, die man nicht fallen lassen möchte.' },

  // ---------- Messgeräte ----------
  { id: 'thermo', name: 'Thermometer', cat: 'forschung', w: 1, h: 1, m: 15, cost: 0.08, maxT: 1700, tol: 9, att: 'L', side: true, sci: 'thermo', desc: 'Misst, wie unangenehm es draußen ist.' },
  { id: 'kamera', name: 'Kamera', cat: 'forschung', w: 1, h: 1, m: 30, cost: 0.3, maxT: 1700, tol: 9, att: 'L', side: true, sci: 'kamera', tech: 'messtechnik', desc: 'Ohne Bilder glaubt einem ja keiner etwas.' },
  { id: 'spektro', name: 'Spektrometer', cat: 'forschung', w: 1, h: 2, m: 65, cost: 0.8, maxT: 1700, tol: 9, att: 'L', side: true, sci: 'spektro', tech: 'messtechnik', desc: 'Riecht aus hundert Kilometern Höhe, woraus der Boden besteht.' },
  { id: 'bohrer', name: 'Kernbohrer', cat: 'forschung', w: 1, h: 3, m: 120, cost: 0.9, maxT: 1700, tol: 9, att: 'L', side: true, drill: true, tech: 'geologie', desc: 'Holt nach der Landung einen Bohrkern aus der Tiefe, auch ohne Besatzung.' },
  { id: 'box', name: 'Probentresor', cat: 'forschung', w: 4, h: 1, m: 120, cost: 0.4, maxT: 1700, tol: 10, att: 'TB', slots: 20, tech: 'geologie', desc: 'Platz für 20 weitere Proben, luftdicht und einbruchsicher.' },

  // ---------- Nutzlast ----------
  { id: 'sat', name: 'Satellit', cat: 'nutzlast', w: 4, h: 3, m: 220, load: 'satellit', lm: 380, cost: 1.6, maxT: 1700, tol: 8, att: 'TBLR', tech: 'sonden', desc: 'Im Orbit aussetzen. Verdient Geld, kartiert Himmelskörper und redet nicht viel.' },
  { id: 'kiste', name: 'Frachtmodul Baumaterial', cat: 'nutzlast', w: 4, h: 4, m: 300, load: 'material', lm: 3000, amount: 3, cost: 1.4, maxT: 1500, tol: 9, att: 'TBLR', tech: 'basisbau', desc: '3 t Baumaterial für eine Basis. Inbusschlüssel liegt bei.' },
  { id: 'vorrat', name: 'Frachtmodul Vorräte', cat: 'nutzlast', w: 4, h: 3, m: 250, load: 'vorrat', lm: 2000, amount: 2, cost: 0.8, maxT: 1500, tol: 9, att: 'TBLR', tech: 'basisbau', desc: '2 t Wasser, Sauerstoff und Eintopf in Tuben.' },
  { id: 'rover', name: 'Rover „Käfer“', cat: 'nutzlast', w: 4, h: 3, m: 250, load: 'rover', lm: 620, cost: 2.4, maxT: 1500, tol: 9, att: 'TBLR', tech: 'rover', desc: 'Vier Räder, kein Dach, TÜV bis auf Weiteres.' },
  { id: 'basis', name: 'Basis-Bausatz', cat: 'nutzlast', w: 4, h: 5, m: 450, load: 'basis', lm: 4000, cost: 8, maxT: 1500, tol: 9, att: 'TBLR', tech: 'basisbau', desc: 'Kommandozentrale zum Ausklappen samt 6 t Baumaterial, gut gestaucht. Nach der Landung aufstellen.' },
  { id: 'station', name: 'Stationskern „Nest“', cat: 'nutzlast', w: 4, h: 6, m: 500, load: 'station', lm: 4300, cost: 11, maxT: 1500, tol: 8, att: 'TBLR', tech: 'station', desc: 'Der Keim einer Orbitalstation. In stabiler Umlaufbahn aussetzen.' },
];

export const PARTS = {};
for (const p of LIST) {
  p.cdT ??= p.cat === 'tank' || p.cat === 'nutzlast' ? 0.85 : 0.8;
  p.cdB ??= 1;
  p.slots ??= 0;
  PARTS[p.id] = p;
}
export const PART_LIST = LIST;

/** Gesamtmasse eines vollen Teils. */
export const wetMass = (d) => d.m + (d.fuel ?? 0) + (d.lm ?? 0);
/** Modell einer abgeladenen Nutzlast. Satellit und Rover lassen dasselbe offene Gestell zurück. */
export const leer = (id) => (id === 'sat' || id === 'rover' ? 'gestell' : id + '_leer');
