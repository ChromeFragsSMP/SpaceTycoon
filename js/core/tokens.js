// Gestaltungskonstanten. Einzige Quelle für Farben, Formen, Schrift, Abstände, Zeiten und Licht, siehe style-guide.md.
// css/tokens.css entsteht hieraus: npm run tokens. tests/stil.test.js prüft, dass niemand daran vorbei gestaltet.

/** Palette. Reihen laufen von dunkel (1) nach hell (5). Oberfläche nutzt nur die ersten vier Blöcke, Welt und Werkstoffe alle. */
export const P = Object.freeze({
  // Neutral
  kohle: '#0e1a19', schiefer: '#4d5f5d', stein: '#b5b19f', papier: '#ece7d8', creme: '#f8f5ea',
  // Petrol: Grund, Fläche, erhabene Fläche, Kante, Anzeigenschrift
  petrol1: '#0f3432', petrol2: '#17504c', petrol3: '#1e6a64', petrol4: '#3f9a91', petrol5: '#7cc7be',
  // Bernstein: der eine Akzent (gold3) mit Schatten und Licht
  gold1: '#6b4412', gold2: '#b27a1f', gold3: '#f3b73b', gold4: '#ffdc8e', gold5: '#fff1cc',
  // Rot: Gefahr in der Oberfläche, Lack an Fahrzeugen
  rot1: '#4f170d', rot2: '#8f2612', rot3: '#c5381d', rot4: '#ef8362', rot5: '#f8c4ae',
  // Moos: Erfolg in der Oberfläche, Bewuchs in der Welt
  moos1: '#1b2d1a', moos2: '#365c22', moos3: '#5f8a37', moos4: '#93c85a', moos5: '#cde2a4',
  // Werkstoffe und Welt
  stahl1: '#232c30', stahl2: '#465359', stahl3: '#748389', stahl4: '#a9b6ba', stahl5: '#d9e0e0',
  fels1: '#242322', fels2: '#4a4744', fels3: '#7a7570', fels4: '#a8a29a', fels5: '#d6d1c6',
  sand1: '#4a3a24', sand2: '#7f6540', sand3: '#b39360', sand4: '#d9bf8c', sand5: '#f0dfb8',
  rost1: '#3a1a12', rost2: '#6f3120', rost3: '#a5502f', rost4: '#cf8054', rost5: '#ecb48c',
  see1: '#060b14', see2: '#10233a', see3: '#1f4a70', see4: '#4a8cb8', see5: '#8fc4df', see6: '#d2e8ee',
  haut1: '#4a2c1c', haut2: '#7d4c30', haut3: '#b57a52', haut4: '#dba57c', haut5: '#f3cfb0',
  beere2: '#83586a', beere3: '#c4a0ab',
});

/** Rollen der Oberfläche. Wer etwas gestaltet, greift zur Rolle, nicht zum Farbton. */
export const ROLLE = Object.freeze({
  background: P.petrol1, surface: P.petrol2, raised: P.petrol3, well: P.kohle, sheet: P.papier,
  primary: P.petrol3, secondary: P.petrol5, accent: P.gold3, danger: P.rot3, success: P.moos4,
  text: P.creme, label: P.petrol5, line: P.stein, ink: P.kohle, inkSoft: P.schiefer, dangerInk: P.rot2, successInk: P.moos2, dangerText: P.rot4,
});

/** Form: ein Eckenradius, zwei Strichstärken, dazu der dunkle Saum hinter Schrift und Zeichen auf der Karte. Maße in CSS-Pixeln. */
export const FORM = Object.freeze({ radius: 4, haar: 1, strich: 2, saum: 3 });
/** Bahnkarte. Zeichen in zwei Größen aus einem 24er-Raster. ebenen: ab wann [zurück, vor] Planeten und Systeme groß genug sind, in Pixeln. takt: Sekunden zwischen zwei
    Neuzeichnungen ohne Eingabe. route, fern: Strichmuster der Flugbahn und der Entfernungslinie. pfeile: Abstand der Richtungspfeile. lauf: Pixel je Sekunde, mit denen die Striche wandern. */
export const KARTE = Object.freeze({ raster: 24, zeichen: 20, klein: 14, ebenen: { planet: [20, 26], system: [50, 60] }, takt: 0.1, route: [8, 6], fern: [2, 6], pfeile: 130, lauf: 14, stern: 7, planet: 5, mond: 3.5 });
/** Kanten im Cockpit in Metern: Fase für Bauteile, feine Fase für Bedienelemente */
export const FASE = Object.freeze({ bauteil: 0.008, fein: 0.004, segmente: 2 });

export const SCHRIFT = Object.freeze({ titel: 'Michroma, B612, "Arial Black", sans-serif', text: 'B612, "Segoe UI", sans-serif', sperrung: 0.06 });
export const GRAD = Object.freeze({ klein: 12, text: 14, gross: 16, titel: 20, kopf: 28, plakat: 72 });
export const ABSTAND = Object.freeze([4, 8, 12, 16, 24]);
/** Millisekunden: Rückmeldung, Übergang, Taktschlag für Anzeigen */
export const ZEIT = Object.freeze({ schnell: 120, normal: 240, langsam: 1200, lesen: 4500 });

/** Licht kommt überall von oben links. Schatten fallen nach rechts unten: h ist die Höhe über dem Grund. */
export const LICHT2D = Object.freeze({ x: -0.55, y: -0.83 });
export const SCHATTEN = Object.freeze({ dx: 0.5, dy: 0.75, weich: 2, alpha: 0.35 });

/** Cockpit: ein Schlüssellicht (Sonne), dezente Aufhellung vom Planeten, warmer Schein der Instrumente */
export const LICHT3D = Object.freeze({ sonne: 3.2, fuellung: 0.18, planet: 0.6, instrumente: 1, umgebung: 0.55, reflexion: 0.55, belichtung: 1.05 });
/** Planeten vor dem Fenster. stufen: Unterteilung des Ikosaeders (46.080, 8.000 und 1.280 Dreiecke), ab: halber Sehwinkel in Bogenmaß, unter dem die nächste Stufe gilt.
    relief, wolken, saum: Höhe der Berge, der Wolken und des Luftsaums als Anteil am Radius. schraeg: wie stark das Relief die Beleuchtung kippt. drehung: Wolken je Sekunde in Bogenmaß. naehe: zwischen diesen Höhen, in Radien, übernimmt das Netz von der Himmelskuppel. */
export const PLANET = Object.freeze({ stufen: [47, 19, 7], ab: [0.16, 0.05], radius: 20, relief: 0.012, wolken: 0.018, saum: 1.05, schraeg: 0.24, drehung: 0.0012, naehe: [1.2, 1.5] });
/** Werkstoffklassen im Cockpit: [Rauheit, Metall]. Jede Oberfläche gehört zu genau einer. */
export const KLASSE = Object.freeze({ lack: [0.62, 0.15], metall: [0.38, 0.85], kunststoff: [0.55, 0], stoff: [0.92, 0], gummi: [0.85, 0], glas: [0.07, 0] });
/** Gemeinsame Farbgebung für 2D (js/render/film.js) und 3D (js/ego/cockpit-scene.js) */
export const FILM = Object.freeze({ bloom: 0.6, bloomRadius: 0.5, bloomSchwelle: 0.9, saettigung: 0.94, kontrast: 1.05, waerme: 0.018, vignette: 0.12 });

const cache = new Map();
/** Palettenfarbe mit Deckkraft. Ergebnisse werden gemerkt, darum darf das in jedem Bild gerufen werden. */
export function al(hex, a) {
  let row = cache.get(hex); if (!row) cache.set(hex, row = []); const i = a <= 0 ? 0 : a >= 1 ? 100 : Math.round(a * 100);
  return row[i] ??= `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${i / 100})`;
}
/** Mischt zwei Palettenfarben, k = 0 ist a, k = 1 ist b */
export const mix = (a, b, k = 0.5) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
/** Kanäle 0 bis 1 */
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
/** Farbe als vec3 für Shader. k skaliert, linear rechnet aus sRGB heraus. */
export const glsl = (hex, k = 1, linear = false) => `vec3(${rgb(hex).map((c) => ((linear ? (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) : c) * k).toFixed(4)).join(',')})`;
/** Messwerte in einer Textur (Wölbung, Metall, Rauheit). Das sind Zahlen, keine Farben. */
export const kanal = (r, g, b, a = 1) => `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${a})`;
/** Schrift für Canvas */
export const schrift = (px, { fett = true, titel = false } = {}) => `${fett && !titel ? 700 : 400} ${px}px ${titel ? SCHRIFT.titel : SCHRIFT.text}`;
/** Der gemeinsame letzte Schritt der Farbgebung als GLSL: Sättigung, Kontrast, warme Lichter bei kühlen Schatten, Randabdunklung. c ist die Farbe in sRGB, uv läuft von 0 bis 1. */
export const grading = `vec3 grading(vec3 c,vec2 uv){float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,${FILM.saettigung.toFixed(3)});c=(c-.5)*${FILM.kontrast.toFixed(3)}+.5;c+=vec3(1.,.25,-1.)*(l*2.-1.)*${FILM.waerme.toFixed(3)};vec2 q=(uv-.5)*vec2(1.,.86);return c*(1.-smoothstep(.12,.62,dot(q,q)*1.35)*${FILM.vignette.toFixed(3)});}`;
/** Kontrast zweier Farben nach WCAG 2 */
export const kontrast = (a, b) => { const l = (h) => rgb(h).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0), [x, y] = [l(a), l(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

/** Deckkraftstufen, die im CSS als --name-NN bereitstehen */
export const SCHLEIER = Object.freeze({ kohle: [20, 40, 80], creme: [10, 20, 40], petrol5: [40], gold3: [40], rot3: [80] });
