// Zeichen der Bahnkarte. Alle liegen auf demselben 24er-Raster wie js/ui/icons.js und werden mit gleicher Strichstärke gezeichnet, egal in welcher Größe.
//
// Formfamilien: Kreis = Himmelskörper, Raute = Station, Quadrat = Satellit, Kuppel = Basis, Sechseck = Wegpunkt oder Manöver,
// Dreieck = Gefahr, Kreuz = Startplatz, Pfeil = Schiff, Winkel = Richtung und Wendepunkte, Fadenkreuz = Ziel.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { ROLLE, FORM, KARTE, al } from '../core/tokens.js';

/** form: Umriss, dunkel hinterlegt. fein: Striche darin. voll: Umriss in der Zeichenfarbe gefüllt. */
export const ZEICHEN = {
  station: { form: 'M12 4L20 12L12 20L4 12Z', fein: 'M12 10V14M10 12H14' },
  satellit: { form: 'M7 7H17V17H7Z' },
  basis: { form: 'M4 17A8 8 0 0 1 20 17Z', fein: 'M12 13V17' },
  wegpunkt: { form: 'M12 3L20 7.5V16.5L12 21L4 16.5V7.5Z' },
  gefahr: { form: 'M12 4L21 19H3Z', fein: 'M12 10V13M12 16V16.1' },
  startplatz: { fein: 'M12 5V19M5 12H19' },
  schiff: { form: 'M21 12L5 19L8 12L5 5Z', voll: true },
  pfeil: { fein: 'M9 6L15 12L9 18' },
  scheitel: { fein: 'M6 15L12 9L18 15' },
  tiefpunkt: { fein: 'M6 9L12 15L18 9' },
  ziel: { fein: 'M12 5A7 7 0 1 1 12 19A7 7 0 1 1 12 5M12 2V7M12 17V22M2 12H7M17 12H22' },
};
const paths = new Map();
const path = (d) => { let p = paths.get(d); if (!p) paths.set(d, p = new Path2D(d)); return p; };

/** Zeichnet ein Zeichen um x/y. rolle: Name aus ROLLE. turn: Drehung in Bogenmaß. */
export function zeichen(c, name, x, y, { rolle = 'secondary', size = KARTE.zeichen, turn = 0 } = {}) {
  const z = ZEICHEN[name], k = size / KARTE.raster, m = KARTE.raster / 2, col = ROLLE[rolle]; c.save(); c.translate(x, y); if (turn) c.rotate(turn); c.scale(k, k); c.translate(-m, -m); c.lineJoin = c.lineCap = 'round'; c.setLineDash([]);
  c.strokeStyle = al(ROLLE.well, 0.85); c.lineWidth = (FORM.strich + FORM.saum) / k; for (const d of [z.form, z.fein]) if (d) c.stroke(path(d)); if (z.form) { c.fillStyle = z.voll ? col : ROLLE.well; c.fill(path(z.form)); }
  c.strokeStyle = col; c.lineWidth = FORM.strich / k; for (const d of [z.form, z.fein]) if (d) c.stroke(path(d)); c.restore();
}

/** Mögliche Plätze eines Schilds um seinen Punkt: unten, oben, rechts, links, dann die Ecken, danach dasselbe weiter außen. Mittelpunkt des Schilds. */
const slots = (l, w, h) => [3, 19, 40].flatMap((gap) => { const r = l.r + gap, X = r + w / 2, Y = r + h / 2, q = r * 0.6; return [[0, Y], [0, -Y], [X, 0], [-X, 0], [q + w / 2, -q - h / 2], [-q - w / 2, -q - h / 2], [q + w / 2, q + h / 2], [-q - w / 2, q + h / 2]]; });
const rings = (a) => [0, 8, 16].flatMap((k) => a.map((i) => i + k)), OBEN = rings([1, 0, 2, 3, 4, 5, 6, 7]), UNTEN = rings([0, 1, 2, 3, 6, 7, 4, 5]);
export const cross = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
/**
 * Schilder nach Wichtigkeit setzen. Was keinen freien Platz findet, entfällt. Nie liegen zwei übereinander, nie liegt eines auf einem fremden Zeichen.
 * labels: { id, x, y, r (Abstand), w (Breite), pri, up }. blocks: belegte Flächen { id, x0, y0, x1, y1 }. last: gemerkte Plätze, damit nichts springt.
 */
export function placeLabels(labels, blocks, W, H, last = new Map(), h = 16) {
  const out = []; for (const l of [...labels].sort((a, b) => b.pri - a.pri || (a.id < b.id ? -1 : 1))) {
    const at = slots(l, l.w, h), mine = last.get(l.id), order = l.up ? OBEN : UNTEN; let hit = null; for (const i of mine === undefined ? order : [mine, ...order]) {
      const x = l.x + at[i][0], y = l.y + at[i][1], b = { x0: x - l.w / 2, x1: x + l.w / 2, y0: y - h / 2, y1: y + h / 2 }; if (b.x0 < 2 || b.y0 < 2 || b.x1 > W - 2 || b.y1 > H - 2 || out.some((o) => cross(o, b)) || blocks.some((o) => o.id !== l.id && cross(o, b))) continue; hit = { ...b, x, y, slot: i, label: l }; break;
    }
    if (hit) { out.push(hit); last.set(l.id, hit.slot); } else last.delete(l.id);
  } return out;
}
