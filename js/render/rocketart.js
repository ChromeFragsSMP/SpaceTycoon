// Alle Bauteile als Zeichnungen, keine Bilddateien. Aus derselben Zeichnung entstehen auch die Materialkarten für material.js.
// Gezeichnet wird in Rasterzellen, Ursprung oben links am Bauteil, y nach unten.
import { PARTS, CELL } from '../data/parts.js';
import { TAU, clamp, lerp } from '../core/util.js';
import { materials, relight, studio } from './material.js';

export const INK = '#16292b', CREAM = '#f1ecdd', ORANGE = '#f0472b', TEAL = '#1f7a73', STEEL = '#8d979c', DARK = '#3b454a', GOLD = '#e2a93a', COPPER = '#c07a4a';

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Hellt auf (k > 0) oder dunkelt ab (k < 0). */
export function tint(h, k) {
  const t = k > 0 ? [255, 250, 238] : [16, 26, 38], a = Math.abs(k);
  return '#' + rgb(h).map((v, i) => Math.round(lerp(v, t[i], a)).toString(16).padStart(2, '0')).join('');
}
// Rundung: Licht von links, Schatten rechts, ganz außen ein Streif vom Himmel
const CURVE = [[0, -0.3], [0.07, -0.04], [0.19, 0.24], [0.3, 0.12], [0.5, -0.02], [0.72, -0.2], [0.93, -0.44], [1, -0.32]], ramps = new Map();
const ramp = (col) => { let r = ramps.get(col); if (!r) { if (ramps.size > 400) ramps.clear(); ramps.set(col, r = CURVE.map(([a, k]) => [a, tint(col, k)])); } return r; };
// Was gerade gezeichnet wird: 0 fertiges Bild, 1 Farbe ohne Licht, 2 Wölbung, 3 Werkstoff (rot Metall, grün Rauheit, blau Leuchten)
let MODE = 0;
const STUFF = { [STEEL]: [1, 0.36], [DARK]: [0.55, 0.52], [GOLD]: [1, 0.27], [COPPER]: [1, 0.34], [CREAM]: [0, 0.4], [ORANGE]: [0, 0.38], [TEAL]: [0, 0.38], '#7fd0d8': [0, 0.09], '#22406b': [0.2, 0.16], '#7fe6f2': [0, 0.3, 1], '#8bd450': [0, 0.3, 0.8], '#59493c': [0, 0.85], '#6b5340': [0, 0.9], '#16292b': [0, 0.45], [tint(COPPER, -0.22)]: [1, 0.36] }, stuff = new Map();
/** Werkstoff zu einer Farbe: bekannte aus der Tabelle, sonst sind mittelhelle Grautöne Metall und alles übrige Lack. */
function mat(col) {
  let v = stuff.get(col); if (v) return v; let m = STUFF[col];
  if (!m) { const [r, g, b] = rgb(col), hi = Math.max(r, g, b), lo = Math.min(r, g, b), grey = (hi - lo) / (hi || 1) < 0.24; m = grey && hi < 205 ? (hi < 75 ? [0.4, 0.55] : [0.95, 0.4]) : grey ? [0.12, 0.42] : [0, 0.42]; }
  stuff.set(col, v = `rgb(${Math.round(m[0] * 255)},${Math.round(m[1] * 255)},${Math.round((m[2] ?? 0) * 255)})`); return v;
}
/** Farbe für den laufenden Durchgang oder null, wenn dieses Element darin nichts zu suchen hat */
const ink = (col) => (MODE < 2 ? col : MODE === 2 || !col.startsWith('#') ? null : mat(col));

function poly(c, pts, fill) { if (fill && !(fill = ink(fill))) return; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } }
/** Runder Körper zwischen zwei waagerechten Kanten. */
function round(c, xl0, xr0, y0, xl1, xr1, y1, col) {
  const shape = (a, b, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(lerp(xl0, xl1, a), lerp(y0, y1, a)); c.lineTo(lerp(xr0, xr1, a), lerp(y0, y1, a)); c.lineTo(lerp(xr0, xr1, b), lerp(y0, y1, b)); c.lineTo(lerp(xl0, xl1, b), lerp(y0, y1, b)); c.fill(); };
  if (MODE === 1 || MODE === 3) { shape(0, 1, ink(col)); return; }
  if (MODE === 2) { const n = Math.max(1, Math.ceil(Math.abs(xl1 - xl0) * 7)); for (let i = 0; i < n; i++) { const m = (i + 0.5) / n, g = c.createLinearGradient(lerp(xl0, xl1, m), 0, lerp(xr0, xr1, m), 0); g.addColorStop(0, 'rgb(0,0,255)'); g.addColorStop(1, 'rgb(255,0,255)'); shape(i / n, (i + 1) / n + 0.01, g); } return; }
  const g = c.createLinearGradient(Math.min(xl0, xl1), 0, Math.max(xr0, xr1), 0); for (const [a, k] of ramp(col)) g.addColorStop(a, k); shape(0, 1, g);
}
const cyl = (c, x, y, w, h, col) => round(c, x, x + w, y, x, x + w, y + h, col);
const rect = (c, x, y, w, h, col) => { if (!(col = ink(col))) return; c.fillStyle = col; c.fillRect(x, y, w, h); };
const disc = (c, x, y, r, col) => { if (!(col = ink(col))) return; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
function line(c, pts, w, col) { if (!(col = ink(col))) return; c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }
function text(c, s, x, y, size, col, rot = 0) { if (!(col = ink(col))) return; c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col; c.font = `700 ${size}px "Michroma", "B612", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, 0); c.restore(); }
function seam(c, x, y, w, k = 0.07) { rect(c, x, y, w, k, 'rgba(16,30,34,.45)'); }
function rivets(c, x, y, w, n) { for (let i = 0; i < n; i++) disc(c, x + w * (i + 0.5) / n, y, 0.045, 'rgba(16,30,34,.4)'); }
function hazard(c, x, y, w, h) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); rect(c, x, y, w, h, '#f2c23e'); if (ink('#23302f')) for (let i = (c.fillStyle = ink('#23302f'), -h); i < w + h; i += 0.62) { c.beginPath(); c.moveTo(x + i, y + h); c.lineTo(x + i + 0.31, y + h); c.lineTo(x + i + 0.31 + h, y); c.lineTo(x + i + h, y); c.fill(); } c.restore(); if (MODE) return; const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, 'rgba(16,26,38,.25)'); g.addColorStop(0.2, 'rgba(16,26,38,0)'); g.addColorStop(0.5, 'rgba(16,26,38,.05)'); g.addColorStop(1, 'rgba(16,26,38,.42)'); c.fillStyle = g; c.fillRect(x, y, w, h); }
function window1(c, x, y, r, face = true) {
  disc(c, x, y, r * 1.34, '#5b666b'); disc(c, x, y, r * 1.12, '#2b3539'); disc(c, x, y, r, '#7fd0d8');
  if (face) { c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); disc(c, x + r * 0.1, y + r * 0.62, r * 0.66, '#f4f1e6'); disc(c, x + r * 0.1, y + r * 0.6, r * 0.47, '#28444a'); c.restore(); }
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); poly(c, [[x - r, y + r * 0.2], [x - r * 0.1, y - r], [x + r * 0.35, y - r], [x - r, y + r * 0.75]], 'rgba(255,255,255,.45)'); c.restore();
}
/** Triebwerksglocke: oben Halsbreite a, unten Mundbreite b. */
function bell(c, x, y, a, b, h, col, ribs = 4) {
  const n = 7, at = (t) => lerp(a, b, Math.pow(t, 0.62)) / 2;
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; round(c, x - at(t0), x + at(t0), y + h * t0, x - at(t1), x + at(t1), y + h * t1 + 0.01, col); }
  for (let i = 1; i <= ribs; i++) { const t = i / (ribs + 0.6), w = at(t); rect(c, x - w, y + h * t, w * 2, 0.06, 'rgba(16,26,30,.35)'); }
  rect(c, x - at(1), y + h - 0.1, at(1) * 2, 0.1, tint(col, -0.45));
}
/** Funke: Zeichen der Feststoffbooster. */
const spark = (c, x, y, r, col) => { for (let i = 0; i < 12; i++) { const a = i * TAU / 12, q = i % 2 ? r * 0.62 : r; line(c, [[x + r * 0.26 * Math.cos(a), y + r * 0.26 * Math.sin(a)], [x + q * Math.cos(a), y + q * Math.sin(a)]], r * 0.13, i % 2 ? '#f2a93a' : col); } disc(c, x, y, r * 0.16, col); };
/** Wappen der Agentur: Rakete über einem Halbkreis. */
export function emblem(c, x, y, r, col = CREAM, bg = ORANGE) {
  if (!ink(col)) return; disc(c, x, y, r, bg); c.save(); c.beginPath(); c.arc(x, y, r * 0.86, 0, TAU); c.clip(); c.fillStyle = ink(col); c.beginPath(); c.arc(x, y + r * 1.15, r * 0.95, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(x, y - r * 0.78); c.quadraticCurveTo(x + r * 0.32, y - r * 0.3, x + r * 0.18, y + r * 0.1); c.lineTo(x - r * 0.18, y + r * 0.1); c.quadraticCurveTo(x - r * 0.32, y - r * 0.3, x, y - r * 0.78); c.fill(); c.restore();
}

function tank(c, w, h, name, stripe) {
  cyl(c, 0, 0, w, h, CREAM);
  const k = Math.min(0.34, h * 0.12); cyl(c, 0, 0, w, k, STEEL); cyl(c, 0, h - k, w, k, STEEL);
  if (h >= 3) { cyl(c, 0, h * 0.5 - 0.42, w, 0.84, stripe); if (h >= 6) { cyl(c, 0, h * 0.5 + 0.62, w, 0.2, stripe); cyl(c, 0, h * 0.5 - 0.82, w, 0.2, stripe); } } else cyl(c, 0, h - k - 0.42, w, 0.3, stripe);
  for (let y = 2; y < h - 0.6; y += 2) if (Math.abs(y - h / 2) > 0.8) seam(c, 0, y, w, 0.05);
  rivets(c, 0, k + 0.16, w, w * 3); rivets(c, 0, h - k - 0.16, w, w * 3);
  if (w > 2) { rect(c, w * 0.76, k + 0.2, 0.16, h - 2 * k - 0.4, 'rgba(60,75,80,.55)'); for (let y = 1; y < h - 1; y += 1.4) rect(c, w * 0.76 - 0.06, y, 0.28, 0.14, 'rgba(60,75,80,.7)'); }
  if (h >= 3) text(c, name, w * 0.42, h * 0.5 + 0.03, w > 2 ? 0.52 : 0.36, CREAM);
  if (h >= 8 && w > 2) emblem(c, w * 0.42, h * 0.22, w * 0.14);
}
function mount(c, w, h) { cyl(c, 0, 0, w, h, DARK); rivets(c, 0, h * 0.5, w, w * 2); }

const ART = {
  spatz(c, w, h) {
    round(c, 1, 3, 0, 0.12, 3.88, h - 0.34, '#cfd5d2'); round(c, 0.12, 3.88, h - 0.34, 0, 4, h, '#59493c');
    round(c, 0.42, 3.58, 2.02, 0.28, 3.72, 2.4, ORANGE); seam(c, 0.9, 0.34, 2.2, 0.05);
    window1(c, 2, 1.28, 0.5); rect(c, 0.95, 1.5, 0.3, 0.16, INK); rect(c, 2.86, 1.5, 0.3, 0.16, INK);
  },
  biene(c, w, h) {
    round(c, 0.6, 3.4, 0, 0, 4, h, '#d9dcd6'); c.save(); poly(c, [[0.6, 0], [3.4, 0], [4, 3], [0, 3]]); c.clip(); rect(c, 0, 1.95, 4, 1.05, GOLD); foil(c, 0, 1.95, 4, 1.05); c.restore();
    for (const s of [-1, 1]) { poly(c, [[2 + s * 0.25, 0.5], [2 + s * 1.15, 0.7], [2 + s * 0.3, 1.55]], '#22343a'); poly(c, [[2 + s * 0.35, 0.62], [2 + s * 0.98, 0.76], [2 + s * 0.38, 1.35]], '#7fd0d8'); }
    seam(c, 0.2, 1.9, 3.6, 0.08); rect(c, 1.5, 2.15, 1, 0.85, '#5b666b'); rect(c, 1.62, 2.27, 0.76, 0.73, '#2f3a3e');
  },
  adler(c, w, h) {
    round(c, 2, 4, 0, 0.16, 5.84, h - 0.42, '#d8dcd6'); round(c, 0.16, 5.84, h - 0.42, 0, 6, h, '#59493c');
    round(c, 0.92, 5.08, 2.72, 0.7, 5.3, 3.24, ORANGE); text(c, 'ADLER', 3, 3, 0.4, CREAM); window1(c, 2.1, 1.75, 0.46); window1(c, 3.7, 1.75, 0.46);
    seam(c, 1.75, 0.6, 2.5, 0.06); rect(c, 1.15, 3.7, 0.4, 0.2, INK); rect(c, 4.4, 3.7, 0.4, 0.2, INK); for (let i = 0; i < 3; i++) seam(c, 0.7 - i * 0.12, 3.9 + i * 0.22, 4.6 + i * 0.24, 0.03);
  },
  fink(c, w, h) { cyl(c, 0, 0, w, h, '#46545a'); cyl(c, 0, 0, w, 0.16, STEEL); cyl(c, 0, h - 0.16, w, 0.16, STEEL); for (let i = 0; i < 5; i++) disc(c, 0.6 + i * 0.36, 0.5, 0.1, ['#8bd450', '#f6c445', '#8bd450', '#7fd0d8', '#f0472b'][i]); rect(c, 2.5, 0.28, 1, 0.44, '#0c1514'); rect(c, 2.6, 0.4, 0.5, 0.06, '#8bd450'); rect(c, 2.6, 0.54, 0.7, 0.06, '#8bd450'); },
  ams(c) { round(c, 1, 3, 0, 0, 4, 2, CREAM); round(c, 0.1, 3.9, 1.8, 0, 4, 2, STEEL); round(c, 1, 3, 0, 0.88, 3.12, 0.24, STEEL); round(c, 0.5, 3.5, 1, 0.3, 3.7, 1.4, TEAL); },
  alm(c) { round(c, 1, 5, 0, 0, 6, 2, CREAM); round(c, 0.12, 5.88, 1.76, 0, 6, 2, STEEL); round(c, 1, 5, 0, 0.88, 5.12, 0.24, STEEL); round(c, 0.56, 5.44, 0.88, 0.34, 5.66, 1.32, ORANGE); },
  foehn(c) { mount(c, 4, 0.5); rect(c, 1.1, 0.5, 1.8, 0.66, '#59656a'); cyl(c, 0.62, 0.55, 0.5, 0.75, '#7d878b'); cyl(c, 2.88, 0.55, 0.5, 0.75, '#7d878b'); bell(c, 2, 0.95, 1.1, 3.3, 2.05, COPPER, 5); line(c, [[0.86, 1.2], [0.86, 1.5], [1.3, 1.6]], 0.12, '#59656a'); },
  zephir(c) { mount(c, 2, 0.32); rect(c, 0.6, 0.32, 0.8, 0.35, '#59656a'); bell(c, 1, 0.55, 0.5, 1.8, 1.45, '#76838f', 4); },
  mistral(c) { mount(c, 4, 0.36); rect(c, 1.2, 0.36, 1.6, 0.4, '#59656a'); disc(c, 0.95, 0.72, 0.3, GOLD); disc(c, 3.05, 0.72, 0.3, GOLD); bell(c, 2, 0.6, 0.8, 3.7, 2.4, '#6d7c8b', 6); },
  bora(c) { mount(c, 4, 0.7); emblem(c, 2, 0.35, 0.24); rect(c, 0.5, 0.7, 3, 0.8, '#59656a'); cyl(c, 1.72, 0.7, 0.56, 1.2, '#7d878b'); bell(c, 1.05, 1.3, 0.8, 1.9, 2.7, COPPER, 6); bell(c, 2.95, 1.3, 0.8, 1.9, 2.7, COPPER, 6); },
  orkan(c) { mount(c, 6, 0.9); text(c, 'ORKAN', 3, 0.47, 0.42, CREAM); cyl(c, 0.3, 0.9, 5.4, 0.8, '#59656a'); bell(c, 3, 1.5, 0.8, 1.9, 3.2, tint(COPPER, -0.22), 7); bell(c, 1.05, 1.5, 0.9, 2, 3.5, COPPER, 7); bell(c, 4.95, 1.5, 0.9, 2, 3.5, COPPER, 7); },
  passat(c) { mount(c, 6, 0.42); rect(c, 1.7, 0.42, 2.6, 0.5, '#59656a'); disc(c, 1.25, 0.85, 0.42, GOLD); disc(c, 4.75, 0.85, 0.42, GOLD); bell(c, 3, 0.75, 1, 5.7, 3.25, '#6d7c8b', 8); },
  polarlicht(c) { mount(c, 4, 0.4); cyl(c, 0.55, 0.4, 2.9, 2.3, '#c9cfca'); cyl(c, 0.55, 1.2, 2.9, 0.5, '#7bbf4a'); text(c, 'ATOM', 2, 1.46, 0.34, INK); for (const x of [0, 3.45]) { rect(c, x, 0.6, 0.55, 2.4, '#2f3a3e'); for (let i = 0; i < 6; i++) rect(c, x, 0.72 + i * 0.38, 0.55, 0.1, '#e0583a'); } round(c, 0.55, 3.45, 2.7, 1.3, 2.7, 3.2, DARK); bell(c, 2, 3.1, 1, 3.5, 2.9, '#5f6d74', 7); },
  irrlicht(c) { mount(c, 4, 0.36); cyl(c, 0.3, 0.36, 3.4, 0.9, '#dcdfd8'); rect(c, 0.6, 0.58, 1.1, 0.4, '#0c1514'); rect(c, 0.7, 0.72, 0.6, 0.08, '#7fe6f2'); cyl(c, 0.12, 1.24, 3.76, 0.5, '#4c5a63'); for (let i = 0; i < 9; i++) rect(c, 0.34 + i * 0.39, 1.72, 0.2, 0.28, '#7fe6f2'); },
  boeller(c, w, h) { cyl(c, 0.04, 0, 1.92, h - 0.8, '#d8402a'); cyl(c, 0.04, 0.5, 1.92, 0.42, '#f2c23e'); cyl(c, 0.04, h - 1.9, 1.92, 0.42, '#f2c23e'); cyl(c, 0.04, 2.7, 1.92, 1.5, CREAM); spark(c, 1, 3.44, 0.56, '#d8402a'); seam(c, 0.04, 2.1, 1.92); seam(c, 0.04, 5, 1.92); round(c, 0.3, 1.7, h - 0.8, 0.12, 1.88, h, DARK); },
  kanone(c, w, h) { cyl(c, 0.06, 0, 3.88, h - 1.3, '#d8402a'); cyl(c, 0.06, 0.8, 3.88, 0.6, '#f2c23e'); cyl(c, 0.06, h - 3, 3.88, 0.6, '#f2c23e'); cyl(c, 0.06, 4.2, 3.88, 3.4, CREAM); spark(c, 2, 5.5, 1.1, '#d8402a'); text(c, 'KANONENSCHLAG', 1.9, 7.18, 0.24, INK); for (const y of [3, 8.6, 10]) seam(c, 0.06, y, 3.88, 0.09); round(c, 0.7, 3.3, h - 1.3, 0.3, 3.7, h, DARK); },
  dm(c, w, h) { cyl(c, 0, 0, w, h, '#5b666b'); hazard(c, 0, 0.26, w, 0.48); },
  ds(c, w, h) { cyl(c, 0, 0, w, h, '#5b666b'); hazard(c, 0, 0.26, w, 0.48); },
  dl(c, w, h) { cyl(c, 0, 0, w, h, '#5b666b'); hazard(c, 0, 0.26, w, 0.48); },
  dr(c) { rect(c, 0, 0.3, 1, 1.4, '#5b666b'); hazard(c, 0.2, 0.42, 0.6, 1.16); rect(c, 0, 0.1, 0.24, 1.8, DARK); rect(c, 0.76, 0.1, 0.24, 1.8, DARK); },
  nasem(c) { cone(c, 4, 3, 0.4); },
  nases(c) { cone(c, 2, 2, 0.2); },
  nasel(c) { cone(c, 6, 4, 0.4); },
  flosse(c) { poly(c, [[0, 0], [2, 2], [2, 3.4], [0, 3]], ORANGE); poly(c, [[0, 0], [2, 2], [2, 2.36], [0, 0.5]], tint(ORANGE, 0.25)); poly(c, [[0, 2.5], [2, 2.98], [2, 3.4], [0, 3]], CREAM); line(c, [[0.1, 1.5], [1.9, 2.7]], 0.05, 'rgba(16,30,34,.35)'); },
  leitwerk(c) { poly(c, [[0, 0], [3, 2.8], [3, 4.4], [0, 4]], ORANGE); poly(c, [[0, 0], [3, 2.8], [3, 3.2], [0, 0.55]], tint(ORANGE, 0.25)); poly(c, [[0, 3.1], [3, 3.6], [3, 4.4], [0, 4]], CREAM); line(c, [[0, 3.1], [3, 3.6]], 0.09, INK); disc(c, 0.4, 3.2, 0.16, DARK); },
  gitter(c, w, h) { rect(c, 0, 0, w, 0.24, STEEL); rect(c, 0, h - 0.24, w, 0.24, STEEL); for (const x of [0.12, 2, 3.88]) line(c, [[x, 0.2], [x, h - 0.2]], 0.16, '#7d878b'); line(c, [[0.12, 0.2], [2, h - 0.2], [3.88, 0.2]], 0.13, '#a9b2b5'); line(c, [[0.12, h - 0.2], [2, 0.2], [3.88, h - 0.2]], 0.13, '#5b666b'); },
  schirm(c) { round(c, 0.5, 1.5, 0, 0, 2, 0.82, CREAM); for (let i = 0; i < 3; i++) poly(c, [[0.66 + i * 0.28, 0], [0.8 + i * 0.28, 0], [0.62 + i * 0.52, 0.82], [0.34 + i * 0.52, 0.82]], ORANGE); cyl(c, 0, 0.8, 2, 0.2, DARK); },
  schirmg(c) { round(c, 0.6, 1.4, 0, 0, 2, 1.7, CREAM); for (let i = 0; i < 3; i++) poly(c, [[0.72 + i * 0.22, 0], [0.84 + i * 0.22, 0], [0.62 + i * 0.52, 1.7], [0.34 + i * 0.52, 1.7]], ORANGE); cyl(c, 0, 1.68, 2, 0.32, DARK); },
  schirmr(c) { cyl(c, 0.12, 0.35, 0.8, 1.4, CREAM); round(c, 0.3, 0.7, 0, 0.12, 0.92, 0.38, ORANGE); cyl(c, 0.12, 0.95, 0.8, 0.26, ORANGE); rect(c, 0, 0.6, 0.16, 0.9, DARK); },
  schildm(c) { shield(c, 4, 0.4); },
  schildl(c) { shield(c, 6, 0.5); },
  thermo(c) { rect(c, 0, 0.2, 0.2, 0.6, DARK); rect(c, 0.2, 0.1, 0.6, 0.8, CREAM); rect(c, 0.44, 0.2, 0.12, 0.44, '#c9cfca'); rect(c, 0.44, 0.36, 0.12, 0.3, ORANGE); disc(c, 0.5, 0.7, 0.13, ORANGE); },
  kamera(c) { rect(c, 0, 0.3, 0.2, 0.4, DARK); rect(c, 0.16, 0.14, 0.6, 0.72, '#46545a'); disc(c, 0.76, 0.5, 0.24, INK); disc(c, 0.8, 0.5, 0.15, '#7fd0d8'); rect(c, 0.26, 0.04, 0.24, 0.14, ORANGE); },
  spektro(c) { rect(c, 0, 0.6, 0.2, 0.8, DARK); rect(c, 0.16, 0.3, 0.54, 1.5, GOLD); foil(c, 0.16, 0.3, 0.54, 1.5); poly(c, [[0.7, 0.75], [1, 0.45], [1, 1.45], [0.7, 1.15]], CREAM); rect(c, 0.24, 1.4, 0.36, 0.26, '#7fd0d8'); },
  bohrer(c) { rect(c, 0, 0.2, 0.18, 2.4, DARK); rect(c, 0.18, 0.1, 0.62, 1.1, ORANGE); rect(c, 0.3, 0.26, 0.38, 0.22, CREAM); rect(c, 0.4, 1.2, 0.2, 1.3, STEEL); for (let i = 0; i < 6; i++) line(c, [[0.32, 1.35 + i * 0.2], [0.68, 1.24 + i * 0.2]], 0.07, '#59656a'); poly(c, [[0.34, 2.5], [0.66, 2.5], [0.5, 2.95]], INK); },
  box(c, w, h) { cyl(c, 0, 0, w, h, '#6f7c80'); seam(c, 0, 0.12, w); seam(c, 0, 0.82, w); disc(c, 1.2, 0.5, 0.32, '#d9dcd6'); disc(c, 1.2, 0.5, 0.2, '#59656a'); for (let i = 0; i < 3; i++) { const a = i * TAU / 3; line(c, [[1.2, 0.5], [1.2 + 0.3 * Math.cos(a), 0.5 + 0.3 * Math.sin(a)]], 0.07, INK); } rect(c, 1.8, 0.3, 1.4, 0.4, CREAM); text(c, 'PROBEN', 2.5, 0.52, 0.22, INK); },
  sat(c, w, h, empty) {
    cradle(c, w, h); if (empty) return;
    rect(c, 0.9, 0.5, 2.2, 2, GOLD); foil(c, 0.9, 0.5, 2.2, 2); for (const x of [0.24, 3.12]) { rect(c, x, 0.42, 0.64, 2.2, '#22406b'); for (let i = 1; i < 6; i++) rect(c, x, 0.42 + i * 0.37, 0.64, 0.04, '#7fa8d8'); rect(c, x + 0.3, 0.42, 0.04, 2.2, '#7fa8d8'); }
    poly(c, [[1.35, 0.5], [2.65, 0.5], [2.35, 0.12], [1.65, 0.12]], CREAM); rect(c, 1.96, 0, 0.08, 0.2, INK); disc(c, 2, 1.5, 0.4, '#2f3a3e'); disc(c, 2, 1.5, 0.24, '#7fd0d8');
  },
  kiste(c, w, h, empty) { if (empty) return hold(c, w, h, 'MATERIAL'); cyl(c, 0, 0, w, h, '#c58b4e'); for (const y of [0, h - 0.3]) cyl(c, 0, y, w, 0.3, STEEL); for (let i = 1; i < 4; i++) seam(c, 0, i, w); rect(c, 0.7, 1.05, 2.3, 1.8, CREAM); hammer(c, 1.85, 1.75, 0.55); text(c, '3 T', 1.85, 2.58, 0.34, INK); },
  vorrat(c, w, h, empty) { if (empty) return hold(c, w, h, 'VORRAT'); cyl(c, 0, 0, w, h, '#7fae55'); for (const y of [0, h - 0.3]) cyl(c, 0, y, w, 0.3, STEEL); seam(c, 0, 1.5, w); rect(c, 0.7, 0.62, 2.3, 1.76, CREAM); cyl(c, 1.4, 1, 0.9, 0.8, STEEL); text(c, '2 T', 1.85, 2.08, 0.34, INK); },
  rover(c, w, h, empty) { cradle(c, w, h); if (empty) return; c.save(); c.translate(2, 2.35); c.scale(0.72, 0.72); roverArt(c, 0); c.restore(); },
  basis(c, w, h, empty) { if (empty) return hold(c, w, h, 'BASIS'); cyl(c, 0, 0, w, h, '#d9dcd6'); for (const y of [0, h - 0.3]) cyl(c, 0, y, w, 0.3, STEEL); cyl(c, 0, 3.2, w, 0.7, ORANGE); text(c, 'BASIS', 1.9, 3.57, 0.5, CREAM); round(c, 1.15, 2.6, 1.1, 0.8, 2.95, 2.6, '#c9cfca'); rect(c, 1.6, 1.8, 0.56, 0.8, INK); rect(c, 0.8, 2.6, 2.2, 0.12, INK); for (let i = 0; i < 4; i++) rect(c, 0.2, 0.6 + i * 0.6, 0.26, 0.3, '#5b666b'); },
  station(c, w, h, empty) { if (empty) return hold(c, w, h, 'NEST'); cyl(c, 0, 0, w, h, '#d9dcd6'); for (const y of [0, h - 0.3]) cyl(c, 0, y, w, 0.3, STEEL); cyl(c, 0, 4.1, w, 0.7, TEAL); text(c, 'NEST', 1.9, 4.47, 0.5, CREAM); for (const y of [1.1, 2.6]) for (const x of [1.1, 2.5]) window1(c, x, y, 0.36, false); seam(c, 0, 3.6, w); },
};
function cone(c, w, h, t) {
  const n = 8, half = (k) => lerp(t, w / 2, Math.pow(k, 0.66));
  for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; round(c, w / 2 - half(a), w / 2 + half(a), h * a, w / 2 - half(b), w / 2 + half(b), h * b + 0.01, a > 0.62 ? CREAM : ORANGE); }
  rect(c, w / 2 - half(0.62), h * 0.62, half(0.62) * 2, 0.06, 'rgba(16,30,34,.35)'); cyl(c, 0, h - 0.18, w, 0.18, STEEL);
}
function shield(c, w, t) { for (let i = 0; i < 6; i++) { const a = i / 6, b = (i + 1) / 6, e = (k) => t * k ** 2.2 * 1.6; round(c, e(a), w - e(a), a, e(b), w - e(b), b + 0.01, i ? '#6b5340' : '#59656a'); } for (let i = 1; i < w * 2; i++) rect(c, i * 0.5, 0.2, 0.04, 0.62, 'rgba(30,18,10,.35)'); }
function foil(c, x, y, w, h) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); for (let i = 0; i < w * h * 9; i++) { const a = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, b = Math.abs(Math.sin(i * 78.233) * 12543.123) % 1, s = 0.12 + 0.25 * ((i * 7) % 5) / 5; poly(c, [[x + a * w, y + b * h], [x + a * w + s, y + b * h + s * 0.5], [x + a * w + s * 0.2, y + b * h + s]], i % 2 ? 'rgba(255,236,170,.5)' : 'rgba(120,70,10,.28)'); } c.restore(); }
function cradle(c, w, h) { rect(c, 0, 0, w, 0.24, STEEL); rect(c, 0, h - 0.28, w, 0.28, STEEL); for (const x of [0, w - 0.18]) rect(c, x, 0.2, 0.18, h - 0.4, '#7d878b'); }
function hold(c, w, h, name) { cradle(c, w, h); rect(c, 0.18, 0.24, w - 0.36, h - 0.52, 'rgba(28,40,44,.72)'); text(c, name + ' LEER', w / 2, h / 2, 0.28, 'rgba(241,236,221,.6)'); }
function hammer(c, x, y, s) { c.save(); c.translate(x, y); c.rotate(-0.7); rect(c, -s * 0.1, -s * 0.5, s * 0.2, s * 1.4, INK); rect(c, -s * 0.5, -s * 0.72, s, s * 0.42, INK); c.restore(); }
for (const [id, col] of [['ts2', TEAL], ['ts4', TEAL], ['tm2', ORANGE], ['tm4', ORANGE], ['tm8', ORANGE], ['tl4', TEAL], ['tl8', TEAL]]) { const d = PARTS[id]; ART[id] = (c) => tank(c, d.w, d.h, d.name.replace('Tank ', ''), col); }

/** Rover, Ursprung in der Mitte auf Höhe der Radachsen, Einheit = halber Meter. */
export function roverArt(c, spin = 0, driver = null, squash = 0) {
  c.save(); c.translate(0, squash);
  line(c, [[-1.9, -0.55], [1.9, -0.55]], 0.26, '#5b666b'); poly(c, [[-2.1, -0.7], [-1.9, -1.35], [0.9, -1.35], [2.2, -0.8], [2.2, -0.5], [-2.1, -0.5]], ORANGE); poly(c, [[-2.1, -0.7], [-1.9, -1.35], [0.9, -1.35], [1.3, -1.18], [-1.95, -1.18]], tint(ORANGE, 0.3));
  rect(c, -2.3, -2, 0.9, 0.7, CREAM); rect(c, -2.3, -1.78, 0.9, 0.12, TEAL); line(c, [[-0.5, -1.35], [-0.62, -2.1]], 0.16, INK); line(c, [[1.2, -1.2], [0.75, -1.9]], 0.1, INK); disc(c, 2.12, -0.86, 0.16, '#fff3b8'); line(c, [[-1.9, -2], [-1.9, -3.2]], 0.06, INK); disc(c, -1.9, -3.2, 0.12, ORANGE);
  if (driver) driver(c); c.restore();
  for (const x of [-1.45, 1.45]) { disc(c, x, 0, 0.84, '#2b3539'); disc(c, x, 0, 0.62, '#7d878b'); disc(c, x, 0, 0.5, '#4c5a63'); c.save(); c.translate(x, 0); c.rotate(spin); for (let i = 0; i < 6; i++) { c.rotate(TAU / 6); rect(c, 0.1, -0.05, 0.46, 0.1, '#c9cfca'); rect(c, 0.72, -0.1, 0.14, 0.2, '#16292b'); } c.restore(); disc(c, x, 0, 0.14, ORANGE); }
}

/** Landebein mit Ausfahrgrad k und Einfederung comp (m). Ursprung oben links am Bauteil. */
export function legArt(c, d, k, comp = 0) {
  const { ext, out } = d.leg, h = d.h, e = clamp(k, 0, 1), q = 1 - (1 - e) ** 2, y1 = lerp(h * 0.96, h + ext - comp / CELL, q), x1 = lerp(0.55, out, q), s = h > 4 ? 1.35 : 1;
  rect(c, 0, h * 0.1, 0.3, h * 0.72, DARK);
  line(c, [[0.25, h * 0.72], [lerp(0.5, out * 0.62, q), lerp(h * 0.75, h + ext * 0.5 - comp / CELL * 0.6, q)]], 0.17 * s, '#7d878b');
  line(c, [[0.3, h * 0.18], [x1, y1]], 0.36 * s, '#4c5a63'); line(c, [[0.3, h * 0.18], [lerp(0.3, x1, 0.55), lerp(h * 0.18, y1, 0.55)]], 0.5 * s, ORANGE); if (!MODE) { line(c, [[0.22, h * 0.2], [lerp(0.22, x1 - 0.08, 0.54), lerp(h * 0.2, y1, 0.54)]], 0.11 * s, 'rgba(255,236,214,.5)'); line(c, [[0.42, h * 0.2], [lerp(0.42, x1 + 0.1, 0.54), lerp(h * 0.2, y1, 0.54)]], 0.13 * s, 'rgba(40,10,8,.35)'); line(c, [[lerp(0.24, x1, 0.6), lerp(h * 0.18, y1, 0.6)], [x1 - 0.08, y1 - 0.1]], 0.08 * s, 'rgba(210,224,230,.45)'); }
  const pw = lerp(0.35, 0.8, q) * s; if (!ink('#2f3a3e')) return; c.fillStyle = ink('#2f3a3e'); c.beginPath(); c.ellipse(x1, y1 - 0.06, pw, 0.17 * s, 0, 0, TAU); c.fill();
}

// ---------- Bilderspeicher ----------
const cache = new Map(), PAD = 1; // Rand in Zellen
const STEPS = [5, 10, 20, 40, 80];
const seedOf = (id) => { let s = 7; for (const k of id) s = (s * 31 + k.charCodeAt(0)) % 211; return s; };
let left = Infinity, stored = 0;
/** Wie viele Bauteile dürfen in diesem Bild neu beleuchtet werden? Der Rest zeigt so lange die vorige Beleuchtung. */
export const budget = (n) => { left = n; };
/** Dieselbe Zeichnung in einem der vier Durchgänge */
function plate(d, q, variant, mode) {
  const c = document.createElement('canvas'); c.width = Math.ceil((d.w + PAD * 2) * q); c.height = Math.ceil((d.h + PAD * 2) * q); const x = c.getContext('2d'); if (mode > 1) { x.fillStyle = mode === 2 ? 'rgb(128,0,0)' : 'rgb(0,115,0)'; x.fillRect(0, 0, c.width, c.height); }
  x.scale(q, q); x.translate(PAD, PAD); MODE = mode; try { if (d.leg) legArt(x, d, 0); else if (d.hull) hull(x, 0, 0, d.w, d.h); else ART[d.id]?.(x, d.w, d.h, variant === 'leer'); } finally { MODE = 0; } return c;
}
function plain(d, q, variant) { // ohne WebGL: fertige Zeichnung mit feiner dunkler Kante
  const c = plate(d, q, variant, 0); if (q < 10) return c;
  const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const y = o.getContext('2d'), w = Math.max(1, q * 0.045); for (const [dx, dy] of [[w, 0], [-w, 0], [0, w], [0, -w]]) y.drawImage(c, dx, dy);
  y.globalCompositeOperation = 'source-in'; y.fillStyle = 'rgba(18,34,38,.62)'; y.fillRect(0, 0, o.width, o.height); y.globalCompositeOperation = 'source-over'; y.drawImage(c, 0, 0); return o;
}
/** Vorgezeichnetes und beleuchtetes Bauteil. s = Bildpunkte je Zelle, wird auf eine Stufe gerundet. L: Licht aus material.js */
export function sprite(id, s, variant = '', L = studio(false)) {
  let q = STEPS[STEPS.length - 1]; for (const k of STEPS) if (k >= s * 0.95) { q = k; break; }
  const d = PARTS[id] ?? HULLS.get(id), key = `${id}|${q}|${variant}`; let e = cache.get(key), img = e?.m.get(L.key); if (img) { e.last = img; return img; }
  if (left <= 0) { if (e?.last) return e.last; for (const k of STEPS) { const o = cache.get(`${id}|${k}|${variant}`); if (o?.last) return o.last; } }
  if (!e) { cache.set(key, e = { m: new Map(), last: null, n: Math.ceil((d.w + 2) * q) * Math.ceil((d.h + 2) * q) }); stored += e.n; }
  if (!materials()) { if (!e.last) e.last = plain(d, q, variant); return e.last; }
  left--; let old = null; if (e.m.size >= 4) { const k = e.m.keys().next().value; old = e.m.get(k); e.m.delete(k); } else stored += e.n;
  const w = Math.ceil((d.w + PAD * 2) * q), h = Math.ceil((d.h + PAD * 2) * q); img = relight(key, () => [1, 2, 3].map((k) => plate(d, q, variant, k)), { w, h, q, seed: seedOf(id) }, L, old) ?? plain(d, q, variant); e.m.set(L.key, img); e.last = img;
  if (stored > 26e6) { stored = 0; for (const [k, o] of cache) if (k !== key) cache.delete(k); else stored += o.n * (o.m.size + 1); } return img;
}

/** Zeichnet ein Bauteil an Zellkoordinaten (y nach oben), ctx ist auf Zellen skaliert, Ursprung an x0/y0 der Rakete. lit(flip) liefert das Licht. */
export function drawPart(c, d, x, y, flip, s, variant = '', lit = studio) {
  const v = sprite(d.id, s, variant, lit(!!flip)), w = d.w + 2 * PAD, h = d.h + 2 * PAD;
  if (flip) { c.save(); c.translate(x + d.w, -(y + d.h)); c.scale(-1, 1); c.drawImage(v, -PAD, -PAD, w, h); c.restore(); } else c.drawImage(v, x - PAD, -(y + d.h) - PAD, w, h);
}

/** Verkleidung um ein Triebwerk, unter dem noch etwas hängt. Je Größe ein eigenes, ebenso beleuchtetes Teil. */
const HULLS = new Map();
function hull(c, x, y, w, h) { cyl(c, x, y, w, h, '#dcd8ca'); for (let i = 0; i < 3; i++) seam(c, x, y + h * (i + 0.5) / 3, w, 0.05); for (let i = 0; i < w; i++) rect(c, x + i + 0.42, y + 0.14, 0.16, 0.3, 'rgba(16,30,34,.45)'); }
export function shroud(c, x, y, w, h, s = 40, lit = studio) { const id = `huelle${w}x${h.toFixed(2)}`; let d = HULLS.get(id); if (!d) HULLS.set(id, d = { id, w, h, hull: true }); drawPart(c, d, x, y, false, s, '', lit); }

/** Ganzes Fahrzeug aus Entwurfszeilen oder Bauteil-Instanzen, auf Zellen skaliert, ohne Flammen. */
export function drawRows(c, rows, s, lit = studio) {
  const list = rows.map((r) => (Array.isArray(r) ? { d: PARTS[r[0]], x: r[1], y: r[2], flip: r[3] } : r)).filter((p) => p.d);
  for (const side of [true, false]) for (const p of list) if (!!p.d.side === side) {
    drawPart(c, p.d, p.x, p.y, p.flip, s, p.d.load && p.load === null ? 'leer' : '', lit);
    if (p.d.eng && !p.d.side && list.some((q) => q.y + q.d.h === p.y && q.x < p.x + p.d.w && q.x + q.d.w > p.x && !q.d.side)) shroud(c, p.x, p.y, p.d.w, p.d.h - 0.4, s, lit);
  }
}
/** Kleines Vorschaubild einer Rakete, passend in w x h. */
export function thumb(rows, w, h, dpr = 1) {
  const cv = document.createElement('canvas'); cv.width = w * dpr; cv.height = h * dpr; const c = cv.getContext('2d');
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const r of rows) { const d = PARTS[r[0]]; if (!d) continue; x0 = Math.min(x0, r[1]); x1 = Math.max(x1, r[1] + d.w); y0 = Math.min(y0, r[2] - (d.fin ? 0.4 : 0)); y1 = Math.max(y1, r[2] + d.h); }
  if (x1 < x0) return cv; const s = Math.min(w * dpr / (x1 - x0 + 0.6), h * dpr / (y1 - y0 + 0.6), 40 * dpr);
  c.translate(w * dpr / 2 - (x0 + x1) / 2 * s, h * dpr / 2 + (y0 + y1) / 2 * s); c.scale(s, s); drawRows(c, rows, s); return cv;
}
export { cyl, round, rect, disc, line, poly, text, window1, foil, spark };
