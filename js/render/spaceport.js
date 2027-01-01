// Das Raumfahrtzentrum: Gebäude, Startrampe und Pflanzen. Einheit 1 m, Ursprung am Boden, y nach unten.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { P, al } from '../core/tokens.js';
import { TAU, clamp, lerp, hash2 } from '../core/util.js';
import { poly, disc, rect, line, tint, cyl, round, text, emblem, INK, CREAM, ORANGE, TEAL, STEEL, DARK, GOLD } from './rocketart.js';
import { aktiv, bild, masstab } from './atelier.js';
import { bau, probe, zentrifuge } from './motive.js';
import { light } from './material.js';

const rr = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const glass = P.see5, glassD = P.see4, lit = P.gold4;
/** Merkt sich eine leuchtende Fläche, damit glimmen() sie nach dem Nachtschleier noch einmal hell zeichnen kann. */
const shine = (c, o, x, y, w, h, ball = false) => { if (o.lamps && o.night > 0.3) o.lamps.push({ m: c.getTransform(), x, y, w, h, ball }); };
/** Fenster und Lampen leuchten durch die Nacht. dy: Versatz der Folie in Bildpunkten, hidden(x, y): steht etwas davor? */
export function glimmen(c, lamps, night, dy = 0, hidden = null) {
  c.save(); c.globalAlpha = Math.min(1, night * 1.1); for (const l of lamps) { const { a, b, c: q, d, e, f } = l.m, X = a * (l.x + l.w / 2) + q * (l.y + l.h / 2) + e, Y = b * (l.x + l.w / 2) + d * (l.y + l.h / 2) + f + dy; if (hidden?.(X, Y)) continue; c.setTransform(a, b, q, d, e, f + dy); if (l.ball) disc(c, l.x + l.w / 2, l.y + l.h / 2, l.w / 2, P.creme); else rect(c, l.x, l.y, l.w, l.h, P.gold4); }
  c.restore();
}
// ---------- Modelle aus Blender ----------
const DRAUSSEN = light(2.3, 0, 1), zuletzt = new Map();
/** Zeichnet mehrere Stücke eines Modells übereinander, aber erst, wenn alle da sind. Stück: [Motiv, x, y, Drehung, Breite, Höhe] oder eine Funktion,
 *  die dazwischen zeichnet. merke: Fehlt bei Bewegtem gerade ein Bild, steht so lange das vorige. */
function satz(c, o, stuecke, merke) {
  if (!aktiv()) return false; const t = c.getTransform(), s = Math.max(Math.hypot(t.a, t.b), Math.hypot(t.c, t.d)), L = o?.lit?.() ?? DRAUSSEN; let da = true;
  const l = stuecke.map((q) => { if (typeof q === 'function') return q; let e = bild(q[0], s * Math.max(1, q[5] ?? 1), L); if (merke && q[0].obj === 'zentrifuge') { if (e) zuletzt.set(merke, e); else e = zuletzt.get(merke); } if (!e) da = false; return [e, ...q.slice(1)]; }); if (!da) return false;
  for (const q of l) { if (typeof q === 'function') { q(); continue; } const [e, x = 0, y = 0, a = 0, w = 1, h = 1] = q; c.save(); c.translate(x, y); if (a) c.rotate(a); if (w !== 1 || h !== 1) c.scale(w, h); c.drawImage(e.last, e.x, -e.y, e.b, e.t); c.restore(); } return true;
}
/** Warnlicht mit Halbmesser r, blinkt wie lamp() */
const warnung = (c, o, x, y, r, p = 0) => { const an = lamp(o.t, p) === P.rot3; if (!satz(c, o, [[bau('warnlicht', { an }), x, y, 0, r * 2, r * 2]])) disc(c, x, y, r, lamp(o.t, p)); };
/** Pflanze oder Fahrzeug im Maßstab k, gespiegelt mit richtigem Licht */
function eins(c, o, id, k = 1, flip = false, wind = 0) { if (!aktiv()) return false; c.save(); if (wind) c.transform(1, 0, wind, 1, 0, 0); c.scale(flip ? -k : k, k); const ok = satz(c, { lit: () => o?.lit?.(flip) }, [[bau(id)]]); c.restore(); return ok; }

/** Wo sich an einem Haus von allein etwas regt: Rechteck [links, oben, rechts, unten] in Metern, großzügig genug für Zeichnung und Modell. Alles außerhalb steht still,
 *  solange sich Licht und Blick nicht ändern. Wer oben etwas bewegt, muss es hier eintragen; tests/browser/leistung.spec.js vergleicht beides Punkt für Punkt.
 *  takt: Bild ändert sich nur mit diesem Wert. */
export const REGT = {
  halle: { kasten: () => [0.9, -54.2, 3.1, -52], takt: (t) => blinkt(t) },
  flug: { kasten: ({ h, l, r }, k) => { const x = -l - 6, H = h + 7; return [Math.min(x, 0) * k, (-H - 7.2) * k, Math.max(x + 3.2, r + 8.2) * k, Math.max(2.6 - H * 0.25, 1.2 - h * 0.35) * k]; } },
  kontrolle: { kasten: () => [-4.8, -37.6, 32.8, -7.7] }, labor: { kasten: () => [-16, -24.8, 13.5, -9.4] },
  crew: { kasten: () => [7, -6.8, 24, -3.2] }, auftraege: { kasten: () => [15.1, -6.9, 17, 0.6] },
};
/** Baukörper nach der gemeinsamen Formel: Front, lichtferne Seite, Lichtkante links, Schatten unter dem Dach, Sockel. */
function block(c, x, y, w, h, col, side = 0, foot = 1) {
  rect(c, x, y, w, h, col); if (side) rect(c, x + w - side, y, side, h, tint(col, -0.17)); rect(c, x, y, 0.5, h, tint(col, 0.4)); rect(c, x, y, w, 0.8, al(P.kohle, 0.16)); rect(c, x, y + h - foot, w, foot, P.stahl3); rect(c, x, y + h - foot, w - side, 0.22, P.stahl4);
}
/** Lüftungsgitter */
function vent(c, x, y, w = 2, h = 1.6) { rect(c, x, y, w, h, P.stahl2); for (let i = 0; i < 4; i++) rect(c, x + 0.15, y + 0.16 + i * h / 4, w - 0.3, h / 9, P.stahl4); }
/** Fallrohr */
const pipe = (c, x, y, h) => { rect(c, x, y, 0.34, h, P.stahl3); rect(c, x, y, 0.12, h, P.stahl5); };
/** Fensterreihe; bei Nacht leuchten die meisten. o.modell: Die Fenster selbst stehen schon im Modell, es fehlt nur ihr Licht. */
function windows(c, x, y, n, w, h, gap, o, seed = 0) { for (let i = 0; i < n; i++) { const on = o.night > 0.45 && hash2(i, seed + 3) < 0.72; if (on) shine(c, o, x + i * (w + gap), y, w, h); if (o.modell) { if (on) rect(c, x + i * (w + gap), y, w, h, lit); continue; } rect(c, x + i * (w + gap) - 0.18, y - 0.18, w + 0.36, h + 0.36, P.stahl2); rect(c, x + i * (w + gap) - 0.3, y + h + 0.1, w + 0.6, 0.3, P.stahl5); rect(c, x + i * (w + gap), y, w, h, on ? lit : i % 3 === 1 ? tint(glass, -0.12) : glass); if (!on) poly(c, [[x + i * (w + gap), y + h], [x + i * (w + gap), y + h * 0.4], [x + i * (w + gap) + w * 0.6, y], [x + i * (w + gap) + w, y], [x + i * (w + gap) + w * 0.25, y + h]], al(P.creme, 0.28)); } }
const sign = (c, x, y, w, h, s, size, bg = INK, fg = CREAM) => { rr(c, x - w / 2, y, w, h, 0.3, bg); text(c, s, x, y + h * 0.54, size, fg); };
const blinkt = (t, p = 0) => Math.sin(t * 2.6 + p) > 0.2, lamp = (t, p = 0) => (blinkt(t, p) ? P.rot3 : P.rost2);

/** Montagehalle, 46 m breit. open: Tor 0..1 */
export function hall(c, o) {
  const k = clamp(o.open ?? 0.35, 0, 1), fenster = (q) => { windows(c, 12.6, -36, 3, 2, 2.6, 0.9, q, 4); windows(c, 12.6, -30, 3, 2, 2.6, 0.9, q, 5); windows(c, 12.6, -12, 3, 2, 2.6, 0.9, q, 6); }, drin = () => { if (!o.inside) return; c.save(); c.beginPath(); c.rect(-10, -38, 18, 38); c.clip(); o.inside(c); c.restore(); }, hoehe = 38 * (1 - k) / 9;
  if (satz(c, o, [[bau('montagehalle', { nur: 'innen' })], () => { if (o.night > 0.4) rect(c, -10, -38, 18, 38, al(P.gold4, 0.2)); drin(); }, ...Array.from({ length: 9 }, (_, i) => [bau('montagehalle', { nur: 'tor' + (i % 2 ? 2 : 1) }), 0, -38 + (i + 1) * hoehe, 0, 1, hoehe / 4.222]), [bau('montagehalle', { ohne: ['innen', 'tor1', 'tor2'] })]])) { fenster({ ...o, modell: true }); warnung(c, o, 2, -53.2, 0.5); return; }
  block(c, -23, -44, 46, 44, CREAM, 12); rect(c, -24, -46, 48, 2.4, P.schiefer); rect(c, 11, -46, 13, 2.4, DARK);
  for (let i = 1; i < 8; i++) rect(c, -23, -44 + i * 5.5, 46, 0.18, al(P.kohle, 0.14));
  rect(c, -23, -30, 9, 26, ORANGE); emblem(c, -18.5, -36.5, 3.4); for (let i = 0; i < 5; i++) rect(c, -21.6, -28 + i * 5, 6.2, 0.7, CREAM);
  rect(c, -11, -39, 20, 39, P.fels2); rect(c, -10, -38, 18, 38, P.stahl1);
  if (o.inside) { rect(c, -10, -38, 18, 38, o.night > 0.4 ? P.sand1 : P.petrol2); for (let i = 0; i < 6; i++) rect(c, -10, -6 - i * 6, 18, 0.3, al(P.gold5, 0.25)); drin(); }
  for (let i = 0; i < 9; i++) { const h = hoehe; rect(c, -10, -38 + i * h, 18, h - 0.2, i % 2 ? P.fels4 : P.stahl3); }
  text(c, 'MONTAGE', 16.5, -40.6, 1.55, INK); fenster(o); rect(c, 15.6, -4.2, 3, 4.2, P.petrol3); rect(c, 15.2, -4.7, 3.8, 0.5, P.stahl2); vent(c, 13, -20, 4, 3); pipe(c, 22, -43.6, 42.6);
  line(c, [[2, -46], [2, -51]], 0.7, STEEL); line(c, [[-8, -51], [14, -51]], 0.8, ORANGE); line(c, [[2, -53], [-8, -51]], 0.2, INK); line(c, [[2, -53], [14, -51]], 0.2, INK); line(c, [[11, -51], [11, -48.6]], 0.16, INK); disc(c, 2, -53.2, 0.5, lamp(o.t));
}
/** Startturm neben einer Rakete der Höhe h. arm: 1 = angelegt, 0 = weggeklappt. */
export function tower(c, h, gap, arm, o) {
  const H = h + 7, x = -gap - 6, n = Math.ceil(H / 3.2), T = (nur) => bau('startturm', { nur }), auf = -H * (0.25 + 0.5 * (0.5 + 0.5 * Math.sin(o.t * 0.15))), lang = (gap + 1.6) * lerp(0.15, 1, arm), w = -(1 - arm) * 0.9;
  if (satz(c, o, [[T('aufzug'), x + 1.2, auf + 2.2], ...Array.from({ length: n }, (_, i) => [T('feld'), x, -i * H / n, 0, 1, H / n / 3.2]), [T('kopf'), x, -H], ...[0.34, 0.62, 0.88].flatMap((q) => { const y = -h * q, a = [T('arm'), x + 3.7, y, w, lang / 4]; return q > 0.8 ? [a, [T('raum'), x + 3.7 + lang * Math.cos(w) + 0.32 * Math.sin(w), y + lang * Math.sin(w) - 0.32 * Math.cos(w), w]] : [a]; })])) { warnung(c, o, x + 1.9, -H - 6, 0.42, 1); return; }
  for (const k of [0, 3.4]) rect(c, x + k, -H, 0.42, H, P.rot3);
  for (let i = 0; i < n; i++) { const y = -i * H / n, y1 = -(i + 1) * H / n; rect(c, x, y1, 3.8, 0.3, P.rot3); line(c, [[x + 0.2, y], [x + 3.6, y1]], 0.2, P.rost3); line(c, [[x + 3.6, y], [x + 0.2, y1]], 0.2, P.rost3); }
  rect(c, x - 0.6, -H - 0.5, 5, 0.6, INK); line(c, [[x + 1.9, -H - 0.5], [x + 1.9, -H - 6]], 0.22, STEEL); disc(c, x + 1.9, -H - 6, 0.42, lamp(o.t, 1)); line(c, [[x + 1.9, -H - 3], [x + 7, -H - 2.2]], 0.24, STEEL);
  rect(c, x + 1.2, auf, 1.5, 2.2, P.gold3);
  for (const q of [0.34, 0.62, 0.88]) { const y = -h * q, l = lang; c.save(); c.translate(x + 3.7, y); c.rotate(w); rect(c, 0, -0.32, l, 0.64, P.rot3); rect(c, 0, -0.32, l, 0.16, P.rot4); if (q > 0.8) rect(c, l - 1.3, -1.7, 1.3, 1.7, CREAM); else line(c, [[l * 0.4, 0.3], [l * 0.75, 1.2], [l, 0.2]], 0.16, INK); c.restore(); }
}
/** Betonplatte der Startrampe samt Flammengraben und Versorgung. */
export function pad(c, o) {
  if (satz(c, o, [[bau('startplatte')]])) { o?.wear?.(c, -36, 0, 72, 1.7, 0.25); return; }
  rect(c, -36, 0, 72, 1.7, P.stahl4); rect(c, -36, 0, 72, 0.32, P.stahl5); for (let i = -5; i <= 5; i++) rect(c, i * 6.6, 0.32, 0.12, 1.4, al(P.kohle, 0.22));
  o?.wear?.(c, -36, 0, 72, 1.7, 0.4);
  poly(c, [[-4.6, 0], [4.6, 0], [7.8, 5], [-7.8, 5]], P.fels2); poly(c, [[-3.8, 0], [3.8, 0], [6, 5], [-6, 5]], P.stahl1); for (let i = 0; i < 6; i++) { poly(c, [[-9 + i * 0.72, 0.32], [-8.64 + i * 0.72, 0.32], [-8.9 + i * 0.72, 0.9], [-9.26 + i * 0.72, 0.9]], INK); poly(c, [[5 + i * 0.72, 0.32], [5.36 + i * 0.72, 0.32], [5.1 + i * 0.72, 0.9], [4.74 + i * 0.72, 0.9]], INK); }
  rect(c, -4.6, -0.14, 1.3, 0.5, STEEL); rect(c, 3.3, -0.14, 1.3, 0.5, STEEL);
}
export function floodlight(c, o, dir = 1) { const da = satz(c, o, [[bau('flutlicht', { an: o.night > 0.3 })]]); if (!da) { line(c, [[0, 0], [0, -13]], 0.34, P.schiefer); rr(c, -1.3, -14.4, 2.6, 1.8, 0.3, P.stahl2); } for (const x of [-0.65, 0.65]) shine(c, o, x - 0.5, -14, 1, 1, true); if (!da) for (const x of [-0.65, 0.65]) disc(c, x, -13.5, 0.44, o.night > 0.3 ? P.gold5 : P.fels5); if (o.night > 0.3 && !o.film) { const g = c.createLinearGradient(0, -13, dir * 26, 0); g.addColorStop(0, al(P.gold5, 0.3 * o.night)); g.addColorStop(1, al(P.gold5, 0)); poly(c, [[0, -13.8], [dir * 32, -9], [dir * 24, 0.4], [dir * 5, 0.4]], g); } }
export function waterTower(c, o) { if (satz(c, o, [[bau('wasserturm')]])) return; for (const x of [-3.4, 0, 3.4]) line(c, [[x, 0], [x * 0.7, -15]], 0.42, STEEL); line(c, [[-3, -5], [3, -5]], 0.25, STEEL); line(c, [[-2.8, -10], [2.8, -10]], 0.25, STEEL); disc(c, 0, -18.5, 5.2, CREAM); c.save(); c.beginPath(); c.arc(0, -18.5, 5.2, 0, TAU); c.clip(); disc(c, 2.6, -16.6, 5.4, al(P.kohle, 0.13)); rect(c, -6, -17.6, 12, 1.6, ORANGE); c.restore(); emblem(c, -0.6, -20.3, 1.6); }
export function sphereTank(c, col = TEAL, s = 'O2', o) { if (satz(c, o, [[bau(s === 'O2' ? 'kugeltank_o2' : 'kugeltank_rp1')]])) return; for (const x of [-2.6, 2.6]) line(c, [[x, 0], [x * 0.8, -4]], 0.4, STEEL); disc(c, 0, -5.4, 4, P.papier); c.save(); c.beginPath(); c.arc(0, -5.4, 4, 0, TAU); c.clip(); disc(c, 2, -3.8, 4.1, al(P.kohle, 0.14)); rect(c, -5, -5.9, 10, 1, col); c.restore(); text(c, s, -0.3, -3.6, 1.2, INK); }

function dish(c, x, y, r, a) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = P.stahl5; c.beginPath(); c.arc(0, 0, r, 0, Math.PI); c.fill(); c.fillStyle = P.stahl4; c.beginPath(); c.ellipse(0, 0, r, r * 0.24, 0, 0, TAU); c.fill(); line(c, [[-r * 0.6, 0], [0, -r * 0.85], [r * 0.6, 0]], r * 0.06, P.schiefer); disc(c, 0, -r * 0.85, r * 0.1, ORANGE); c.restore(); }
/** Kontrollzentrum, 44 m breit */
export function control(c, o) {
  const schwenk = Math.sin(o.t * 0.09) * 0.25, fenster = (q) => { windows(c, -18.8, -12.6, 10, 2.6, 2.9, 0.5, q, 11); windows(c, -20, -6.6, 5, 2.6, 2.8, 0.8, q, 12); windows(c, 6.4, -6.6, 4, 2.6, 2.8, 0.8, q, 13); };
  if (satz(c, o, [[bau('kontrollzentrum', { ohne: ['schuessel'] })], [bau('kontrollzentrum', { nur: 'schuessel', dreh: 0.55 }), 13, -26.5, schwenk]])) { fenster({ ...o, modell: true }); for (const x of [-1.6, 1]) { shine(c, o, x, -5, 2.2, 3.8); if (o.night > 0.4) rect(c, x, -5, 2.2, 3.8, lit); } warnung(c, o, -4, -24.2, 0.48, 2); return; }
  line(c, [[13, -13], [13, -26]], 0.9, STEEL); dish(c, 13, -26.5, 6.4, -0.55 + schwenk); line(c, [[-15, -13], [-15, -19]], 0.6, STEEL); dish(c, -15, -19.4, 3.6, 0.45);
  block(c, -22, -9, 44, 9, CREAM, 10); vent(c, 18.4, -3.2); pipe(c, 13, -9, 8); rect(c, -20, -13.4, 34, 4.6, TEAL); rect(c, 8, -13.4, 6, 4.6, tint(TEAL, -0.2)); rect(c, -21, -14.4, 36, 1.2, INK); fenster(o);
  rr(c, -2.2, -5.6, 6, 5.6, 0.3, P.stahl1); shine(c, o, -1.6, -5, 2.2, 5); rect(c, -1.6, -5, 2.2, 5, o.night > 0.4 ? lit : glassD); shine(c, o, 1, -5, 2.2, 5); rect(c, 1, -5, 2.2, 5, o.night > 0.4 ? lit : glassD); rect(c, -3.2, -6.4, 8, 0.9, ORANGE); rect(c, -2.2, -1.2, 6, 1.2, P.stahl1);
  line(c, [[-4, -14.4], [-4, -24]], 0.34, STEEL); for (let i = 0; i < 3; i++) line(c, [[-5.8 + i * 0.5, -17 - i * 2.4], [-2.2 - i * 0.5, -17 - i * 2.4]], 0.22, STEEL); disc(c, -4, -24.2, 0.48, lamp(o.t, 2));
}
/** Forschungslabor mit Kuppel, 40 m breit */
export function lab(c, o) {
  const schwenk = Math.sin(o.t * 0.05) * 0.3, fenster = (q) => { windows(c, -18.2, -9.4, 7, 3, 3, 0.8, q, 21); windows(c, -18.2, -4.8, 4, 3, 3, 0.8, q, 22); }, blase = (i) => { const x = -16.5 + i * 3.6, h = 5 - i, q = (o.t * 0.4 + i * 0.3) % 1; c.globalAlpha = 1 - q; disc(c, x + 1.2, -13 - h * 0.6 - q * 3, 0.36, P.creme); c.globalAlpha = 1; };
  if (satz(c, o, [[bau('forschungslabor', { ohne: ['fernrohr', 'glas'] })], [bau('forschungslabor', { nur: 'fernrohr', dreh: 0.55 }), 9, -12, schwenk], () => { for (let i = 0; i < 3; i++) blase(i); }, [bau('forschungslabor', { nur: 'glas' })]])) { fenster({ ...o, modell: true }); return; }
  block(c, -20, -11, 40, 11, CREAM, 10); vent(c, 14, -7, 3, 2.4); pipe(c, 10.8, -10.8, 9.8); rect(c, -20, -12, 40, 1.2, TEAL); fenster(o); rect(c, -1.4, -4.8, 4, 4.8, P.petrol3);
  c.save(); c.translate(9, -12); c.fillStyle = CREAM; c.beginPath(); c.arc(0, 0, 8.4, Math.PI, 0); c.fill(); c.save(); c.beginPath(); c.arc(0, 0, 8.4, Math.PI, 0); c.clip(); disc(c, 5, 2, 8.8, al(P.kohle, 0.14)); c.restore(); c.save(); c.rotate(-0.55 + schwenk); rect(c, -1.5, -8.8, 3, 8.8, P.stahl1); rect(c, -0.9, -11, 1.8, 6, STEEL); rect(c, -1.2, -11.4, 2.4, 0.9, ORANGE); c.restore(); rect(c, -9, -0.8, 18, 1.2, ORANGE); c.restore();
  for (let i = 0; i < 3; i++) { const x = -16.5 + i * 3.6; rr(c, x, -20 + i * 1.6, 2.5, 8.6 - i * 1.6, 1.2, al(P.see6, 0.72)); const h = 5 - i; rr(c, x + 0.3, -12.2 - h, 1.9, h, 0.7, [ORANGE, P.moos4, P.petrol5][i]); blase(i); }
}
/** Auftragsbüro, 26 m breit, mit Rohrpost */
export function office(c, o) {
  const q = (o.t * 0.35) % 1.6, fenster = (a) => { windows(c, -11, -7.6, 2, 3.4, 3.4, 1, a, 31); windows(c, 4, -7.6, 2, 3.4, 3.4, 1, a, 32); };
  if (satz(c, o, [[bau('auftragsbuero', { ohne: ['kapsel', 'glas', o?.sandbox ? 'auftraege' : 'erfolge'] })], ...(q < 1 ? [[bau('auftragsbuero', { nur: 'kapsel' }), 16, -q * 5]] : []), [bau('auftragsbuero', { nur: 'glas' })]])) { fenster({ ...o, modell: true }); return; }
  block(c, -13, -10, 26, 10, P.sand5, 6); poly(c, [[-14.4, -10], [14.4, -10], [11, -14], [-11, -14]], P.rost3); poly(c, [[7, -10], [14.4, -10], [11, -14], [7, -14]], P.rot2); fenster(o); rr(c, -1.9, -6, 3.8, 6, 0.3, P.petrol3); disc(c, 1.2, -3, 0.24, GOLD); poly(c, [[-3, -6.6], [3, -6.6], [3.8, -5.2], [-3.8, -5.2]], ORANGE);
  sign(c, 0, -18.2, 15, 3.4, o?.sandbox ? 'ERFOLGE' : 'AUFTRÄGE', 1.35, INK, P.gold4); line(c, [[-6, -14.6], [-6, -14]], 0.4, INK); line(c, [[6, -14.6], [6, -14]], 0.4, INK);
  c.strokeStyle = al(P.see6, 0.85); c.lineWidth = 1.2; c.beginPath(); c.moveTo(16, 0); c.lineTo(16, -6); c.quadraticCurveTo(16, -9, 13, -9); c.stroke(); if (q < 1) rr(c, 15.5, -0.8 - q * 5, 1, 1.5, 0.4, ORANGE); rect(c, -17, -2.6, 2.2, 1.9, P.gold3); rect(c, -16.2, -0.8, 0.5, 0.8, INK); rect(c, -16.6, -2.1, 1.4, 0.3, INK);
}
/** Museum mit Säulen, 36 m breit */
export function museum(c, o) {
  if (satz(c, o, [[bau('raumfahrtmuseum')]])) { shine(c, o, -1.6, -9.4, 3.4, 7); if (o.night > 0.4) rect(c, -1.6, -9.4, 3.4, 7, lit); return; }
  rect(c, -18, -1.6, 36, 1.6, P.stahl4); rect(c, -17, -2.4, 34, 1, P.fels5); rect(c, -15, -13, 30, 10.6, P.fels5); for (let i = 0; i < 6; i++) { const x = -14 + i * 5.2; cyl(c, x, -13, 2, 10.6, CREAM); rect(c, x - 0.3, -13.2, 2.6, 0.8, CREAM); rect(c, x - 0.3, -3, 2.6, 0.7, CREAM); } shine(c, o, -1.6, -9.4, 3.4, 7); rect(c, -1.6, -9.4, 3.4, 7, o.night > 0.4 ? lit : P.petrol3); rect(c, -17, -15.6, 34, 2.6, CREAM); rect(c, -17, -13.4, 34, 0.5, tint(CREAM, -0.25)); poly(c, [[-18, -15.6], [18, -15.6], [0, -22.5]], tint(CREAM, 0.12)); poly(c, [[-13.4, -16.4], [13.4, -16.4], [0, -21.4]], TEAL); emblem(c, 0, -18.3, 1.7); text(c, 'MUSEUM', 0, -14.25, 1.5, INK);
  c.save(); c.translate(23.5, 0); rect(c, -2, -1, 4, 1, P.fels4); round(c, -1.1, 1.1, -9, -1.1, 1.1, -1.6, CREAM); round(c, -0.15, 0.15, -12.5, -1.1, 1.1, -9, ORANGE); rect(c, -1.1, -6, 2.2, 0.9, ORANGE); poly(c, [[-1.1, -3.6], [-2.4, -1], [-1.1, -1.6]], ORANGE); poly(c, [[1.1, -3.6], [2.4, -1], [1.1, -1.6]], tint(ORANGE, -0.2)); c.restore();
}
/** Astronautenquartier mit Zentrifuge, 34 m breit */
export function quarters(c, o) {
  if (satz(c, o, [[bau('astronautenquartier', { ohne: ['zentrifuge'] })], [zentrifuge(o.t * 1.6), 15.5, -5]], 'zentrifuge')) { windows(c, -15.4, -7, 5, 2.8, 3, 1, { ...o, modell: true }, 41); return; }
  block(c, -17, -9, 26, 9, P.rost5, 6); vent(c, 0, -3.4); rect(c, -18, -10.2, 28, 1.4, CREAM); windows(c, -15.4, -7, 5, 2.8, 3, 1, o, 41); rr(c, 4.4, -5.6, 3.2, 5.6, 0.2, INK); text(c, 'QUARTIER', -4, -11.4, 1.35, INK); rect(c, -12.4, -12.6, 0.3, 2.4, INK); line(c, [[-15, -10.2], [-15, -13.4]], 0.24, STEEL); 
  const a = o.t * 1.6; c.save(); c.translate(15.5, -5); rect(c, -0.6, 0, 1.2, 5, DARK); const k = Math.cos(a); line(c, [[-6.4 * k, 0], [6.4 * k, 0]], 0.7, STEEL); rr(c, 6.4 * k - 1.3, -1.1, 2.6, 2.2, 0.8, k > 0 ? CREAM : tint(CREAM, -0.2)); disc(c, 6.4 * k + 0.2, 0, 0.55, glassD); rect(c, -6.4 * k - 0.9, -0.8, 1.8, 1.6, INK); disc(c, 0, 0, 1, ORANGE); c.restore();
}

/** Tieflader mit Tank, fährt nach rechts */
export function tieflader(c, o) { if (eins(c, o, 'tieflader')) return; rr(c, -9, -3.1, 11.5, 2, 0.4, CREAM); rect(c, -9, -2.6, 11.5, 0.5, ORANGE); rr(c, 3, -3, 3.6, 2.4, 0.6, ORANGE); rect(c, 4.6, -2.6, 1.6, 1, P.see5); rect(c, -9, -1.1, 15.6, 0.5, INK); for (const q of [-7.4, -5, 1, 5]) { disc(c, q, -0.55, 0.65, INK); disc(c, q, -0.55, 0.25, P.stahl4); } }
/** Bus, Bug rechts. flip: Der Aufrufer spiegelt ihn, das Licht kommt dann von der anderen Seite */
export function dienstbus(c, o, flip = false) { if (eins(c, { lit: () => o?.lit?.(flip) }, 'dienstbus')) return; rr(c, -4, -2.6, 8.4, 2.1, 0.6, P.gold3); rect(c, -3, -2.3, 5.6, 0.8, P.see5); rect(c, 3, -2.3, 1.1, 0.9, P.see5); for (const q of [-2.4, 2.6]) { disc(c, q, -0.55, 0.62, INK); disc(c, q, -0.55, 0.24, P.stahl4); } }

// ---------- Pflanzen, Steine, Kleinkram ----------
export function tree(c, h, seed = 0, t = 0, o) { const s = Math.sin(t * 0.8 + seed) * 0.015 * h; if (eins(c, o, 'laubbaum', h / 10, seed % 2 === 1, -s / h * 1.4)) return; rect(c, -h * 0.035, -h * 0.45, h * 0.07, h * 0.45, P.gold1); for (const [x, y, r, k] of [[-0.17, 0.55, 0.23, -0.12], [0.18, 0.56, 0.22, -0.2], [0.02, 0.76, 0.26, 0], [-0.08, 0.84, 0.15, 0.16]]) disc(c, x * h + s, -y * h, r * h, tint(P.moos3, k)); }
export function fir(c, h, seed = 0, o) { if (eins(c, o, 'tanne', h / 10, seed % 2 === 1)) return; const col = seed % 2 ? P.petrol2 : P.petrol3; rect(c, -h * 0.03, -h * 0.14, h * 0.06, h * 0.14, P.sand1); for (let i = 0; i < 4; i++) { const y = -h * (0.1 + i * 0.2), w = h * (0.25 - i * 0.048); poly(c, [[-w, y], [w, y], [0, y - h * 0.36]], tint(col, i * 0.07)); poly(c, [[w * 0.12, y], [w, y], [0, y - h * 0.36]], tint(col, -0.18 + i * 0.05)); } }
export function cactus(c, h, o) { if (eins(c, o, 'kaktus', h / 4, h % 0.2 > 0.1)) return; line(c, [[0, 0], [0, -h]], h * 0.17, P.moos3); line(c, [[0, -h * 0.4], [h * 0.25, -h * 0.4], [h * 0.25, -h * 0.68]], h * 0.11, P.moos3); line(c, [[0, -h * 0.54], [-h * 0.24, -h * 0.54], [-h * 0.24, -h * 0.84]], h * 0.11, P.moos3); line(c, [[h * 0.04, -h * 0.04], [h * 0.04, -h]], h * 0.03, P.moos2); }
export function grass(c, h, seed = 0, col = P.moos3, t = 0) { const w = Math.sin(t * 1.5 + seed) * 0.06; for (const a of [-0.45, -0.12, 0.2, 0.5]) { c.fillStyle = tint(col, a > 0 ? -0.14 : 0.08); c.beginPath(); c.moveTo(-h * 0.1, 0.05); c.quadraticCurveTo(h * (a * 0.4 + w), -h * 0.6, h * (a + w * 2), -h * (1 - Math.abs(a) * 0.5)); c.quadraticCurveTo(h * (a * 0.7), -h * 0.4, h * 0.1, 0.05); c.fill(); } }
/** Halb eingegrabener Brocken. Kleine Steine bleiben gezeichnet, an ihnen wäre nichts zu sehen. */
export function boulder(c, r, seed, hi, mid, lo, o) {
  if (o && aktiv() && r * masstab(c) > 5) { c.save(); c.beginPath(); c.rect(-r * 1.6, -r * 1.6, r * 3.2, r * 1.72); c.clip(); c.scale(r * 1.28, r * 1.05); const ok = satz(c, o, [[probe('brocken', mid, lo, Math.floor(hash2(seed, 21) * 5)), 0, -0.05]]); c.restore(); if (ok) return; }
  const n = 7, p = []; for (let i = 0; i <= n; i++) { const a = Math.PI + i / n * Math.PI, q = r * (0.72 + 0.42 * hash2(seed, i)); p.push([q * Math.cos(a) * 1.15, Math.min(0.05, q * Math.sin(a) * 0.86)]); } poly(c, [...p, [r * 0.7, r * 0.16], [-r * 0.7, r * 0.16]], mid); const m = [r * 0.12, -r * 0.42]; for (let i = 0; i < n; i++) { const a = Math.PI + (i + 0.5) / n * Math.PI; poly(c, [m, p[i], p[i + 1]], Math.cos(a) < -0.35 ? hi : Math.cos(a) > 0.3 ? lo : mid); } }
/** Fahne am Mast. client: Werbeflagge statt Wappen. */
export function flag(c, h, t, wind, client) { rect(c, -0.045, -h, 0.09, h, P.fels5); disc(c, 0, -h, 0.09, GOLD); const w = 1.35, k = 0.86, n = 8, col = client ? [P.see4, P.beere2, P.moos3, P.gold2][client.length % 4] : ORANGE; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, f = (q) => Math.sin(q * 6 - t * 5) * 0.09 * q * wind; poly(c, [[a * w, -h + 0.05 + f(a)], [b * w + 0.02, -h + 0.05 + f(b)], [b * w + 0.02, -h + 0.05 + k + f(b)], [a * w, -h + 0.05 + k + f(a)]], tint(col, Math.sin(a * 6 - t * 5) * 0.12 * wind)); } if (client) { rect(c, 0.25, -h + 0.3, 0.8, 0.13, CREAM); rect(c, 0.25, -h + 0.52, 0.55, 0.13, CREAM); } else emblem(c, 0.62, -h + 0.5, 0.3, ORANGE, CREAM); }
export { rr };
