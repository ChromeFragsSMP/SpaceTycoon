// Oberflächen des Cockpits, komplett auf Leinwänden gemalt: lackierte Tafeln, gebürstetes Metall, Bodenplatten, Stoff.
// Rauheit und Metallanteil kommen je Klasse aus tokens.js. Je Werkstoff entstehen zwei Bilder: Farbe
// und gebündelte Werte (Rot = Höhe für das Relief, Grün = Rauheit, Blau = Metall). Vertiefungen sind in der Farbe schon abgedunkelt. Alle Werkstoffe des Cockpits stehen in dieser einen Bibliothek.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { P, al, kanal, schrift, KLASSE, LICHT3D, FORM } from '../core/tokens.js';
import { CanvasTexture, Color, DoubleSide, MeshBasicMaterial, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from './vendor/three.js';
import { rng } from '../core/util.js';

/** Gemalt wird in 512 Einheiten, gespeichert in doppelter Auflösung */
const N = 512, FEIN = 2;
/** Fertige Leinwände bleiben im Arbeitsspeicher, damit der nächste Einstieg schneller geht. Texturen auf der Grafikkarte werden dagegen freigegeben. */
const drawn = new Map();
const sheet = () => { const c = document.createElement('canvas'); c.width = c.height = N * FEIN; const x = c.getContext('2d', { willReadFrequently: true }); x.scale(FEIN, FEIN); return x; };
/** Werkstoffwerte einer Klasse, wahlweise um d rauer */
const orm = ([rough, metal], d = 0) => kanal(0, (rough + d) * 255, metal * 255);
const grey = (v, a = 1) => kanal(v, v, v, a);
const { lack, metall, stoff } = KLASSE;

/** Feines Korn, damit keine Fläche ganz glatt ist */
function grain(x, r, amount, n = 5200) { for (let i = 0; i < n; i++) { x.fillStyle = grey(r() < 0.5 ? 0 : 255, amount * r()); x.fillRect(r() * N, r() * N, 1 + r() * 2, 1 + r() * 2); } }
function blotches(x, r, col, n, size, a) { for (let i = 0; i < n; i++) { const X = r() * N, Y = r() * N, R = size * (0.4 + r()), g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, col(a * r())); g.addColorStop(1, col(0)); x.fillStyle = g; x.fillRect(X - R, Y - R, R * 2, R * 2); } }
/** Dieselben Kratzer auf Farbe, Werkstoff und Höhe: blankes Metall unter dem Lack */
function scratches(sheets, r, n, bright = 0.3) { for (let i = 0; i < n; i++) { const X = r() * N, Y = r() * N, a = r() * 6.3, l = 8 + r() * 60, w = 0.5 + r() * 0.9; [al(P.stahl5, bright * r()), al(P.see3, 0.5 * r()), al(P.see1, 0.5)].forEach((s, k) => { const c = sheets[k]; c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); c.stroke(); }); } }

const SCHMUTZ = (a) => al(P.sand1, a), STUMPF = (a) => kanal(0, 235, 0, a);

const PAINT = {
  /** Lackierte Tafeln mit Fugen, Nieten und abgegriffenen Kanten */
  panel(c, m, z, r) {
    c.fillStyle = P.creme; c.fillRect(0, 0, N, N); m.fillStyle = orm(lack); m.fillRect(0, 0, N, N); z.fillStyle = grey(150); z.fillRect(0, 0, N, N); blotches(c, r, SCHMUTZ, 20, 80, 0.1); blotches(m, r, STUMPF, 20, 60, 0.22); grain(c, r, 0.03); grain(z, r, 0.05);
    const cells = [[0, 0, 256, 192], [256, 0, 256, 128], [256, 128, 256, 192], [0, 192, 256, 320], [256, 320, 256, 192]]; for (const [x, y, w, h] of cells) {
      c.fillStyle = grey(r() < 0.5 ? 0 : 255, 0.05 * r()); c.fillRect(x, y, w, h); for (const [s, col, lw] of [[c, al(P.kohle, 0.75), 2.4], [m, orm(lack, 0.2), 3], [z, grey(40), 3.4]]) { s.strokeStyle = col; s.lineWidth = lw; s.strokeRect(x + 1, y + 1, w - 2, h - 2); } c.strokeStyle = al(P.creme, 0.2); c.lineWidth = 1; c.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);
      for (let i = 0; i < 4; i++) { const e = Math.floor(r() * 4), t = r(), X = e < 2 ? x + t * w : x + (e === 2 ? 3 : w - 3), Y = e < 2 ? y + (e ? h - 3 : 3) : y + t * h, R = 2 + r() * 4; c.fillStyle = al(P.fels4, 0.75); m.fillStyle = orm(metall); for (const s of [c, m]) { s.beginPath(); s.ellipse(X, Y, R * (e < 2 ? 2 : 0.6), R * (e < 2 ? 0.6 : 2), 0, 0, 7); s.fill(); } }
      for (const [X, Y] of [[x + 13, y + 13], [x + w - 13, y + 13], [x + 13, y + h - 13], [x + w - 13, y + h - 13], [x + w / 2, y + 13], [x + w / 2, y + h - 13]]) { c.fillStyle = al(P.fels1, 0.6); c.beginPath(); c.arc(X, Y, 5.4, 0, 7); c.fill(); c.fillStyle = P.stahl4; m.fillStyle = orm(metall); z.fillStyle = grey(235); for (const s of [c, m, z]) { s.beginPath(); s.arc(X, Y, 4, 0, 7); s.fill(); } c.strokeStyle = al(P.kohle, 0.7); c.lineWidth = FORM.haar; c.beginPath(); c.moveTo(X - 2.6, Y - 1.4); c.lineTo(X + 2.6, Y + 1.4); c.stroke(); }
    } scratches([c, m, z], r, 12, 0.2);
  },
  /** Gebürstetes Metall: tausend feine Riefen in einer Richtung */
  brushed(c, m, z, r) {
    c.fillStyle = P.stahl5; c.fillRect(0, 0, N, N); m.fillStyle = orm(metall); m.fillRect(0, 0, N, N); z.fillStyle = grey(128); z.fillRect(0, 0, N, N);
    for (let i = 0; i < 1900; i++) { const y = r() * N, x = r() * N, w = 60 + r() * 380, a = r(), v = r() < 0.5 ? 0 : 255; c.fillStyle = grey(v, 0.09 * a); m.fillStyle = kanal(0, v, metall[1] * 255, 0.16 * a); z.fillStyle = grey(v, 0.13 * a); for (const s of [c, m, z]) { s.fillRect(x, y, w, 1); s.fillRect(x - N, y, w, 1); } } blotches(c, r, SCHMUTZ, 10, 60, 0.12); scratches([c, m, z], r, 10, 0.3);
  },
  /** Trittblech mit Rautenmuster, in den Laufwegen blank gescheuert */
  deck(c, m, z, r) {
    c.fillStyle = P.stahl3; c.fillRect(0, 0, N, N); m.fillStyle = orm(metall, 0.2); m.fillRect(0, 0, N, N); z.fillStyle = grey(90); z.fillRect(0, 0, N, N); grain(c, r, 0.06); blotches(c, r, SCHMUTZ, 24, 70, 0.3); blotches(m, r, STUMPF, 24, 50, 0.3);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const X = x * 32 + 16, Y = y * 32 + 16, a = (x + y) % 2 ? 0.785 : -0.785; for (const [s, f] of [[c, P.stahl4], [m, orm(metall)], [z, grey(235)]]) { s.save(); s.translate(X, Y); s.rotate(a); s.fillStyle = f; s.beginPath(); s.ellipse(0, 0, 12, 3.4, 0, 0, 7); s.fill(); s.restore(); } }
    for (const [s, f] of [[c, al(P.see1, 0.85)], [z, grey(10)]]) { s.fillStyle = f; s.fillRect(0, 0, N, 3); s.fillRect(0, 0, 3, N); } scratches([c, m, z], r, 24, 0.3);
  },
  /** Anzugstoff: Leinenbindung mit Abnähern */
  cloth(c, m, z, r) {
    c.fillStyle = P.creme; c.fillRect(0, 0, N, N); m.fillStyle = orm(stoff); m.fillRect(0, 0, N, N); z.fillStyle = grey(128); z.fillRect(0, 0, N, N); for (let y = 0; y < N; y += 4) for (let x = 0; x < N; x += 4) { z.fillStyle = grey((x + y) % 8 ? 100 : 165); z.fillRect(x, y, 3, 3); } blotches(c, r, SCHMUTZ, 14, 90, 0.08); grain(c, r, 0.03);
    for (const y of [128, 384]) { c.fillStyle = al(P.fels2, 0.35); c.fillRect(0, y, N, 2); z.fillStyle = grey(40); z.fillRect(0, y - 1, N, 5); for (let x = 0; x < N; x += 9) { c.fillStyle = al(P.fels1, 0.4); c.fillRect(x, y - 5, 5, 1.5); } }
  },
};
/** Höhe in den roten Kanal der Werte legen und Vertiefungen in der Farbe abdunkeln: Verdeckung = weichgezeichnete Höhe minus Höhe */
function pack(c, m, z) {
  const W = N * FEIN, soft = document.createElement('canvas'); soft.width = soft.height = W / 16; const x = soft.getContext('2d', { willReadFrequently: true }); x.drawImage(z.canvas, 0, 0, W / 16, W / 16); const lo = x.getImageData(0, 0, W / 16, W / 16).data, H = z.getImageData(0, 0, W, W).data, A = c.getImageData(0, 0, W, W), V = m.getImageData(0, 0, W, W), a = A.data, v = V.data;
  for (let y = 0, i = 0; y < W; y++) for (let q = 0; q < W; q++, i += 4) { const h = H[i], k = Math.min(1, Math.max(0.55, 1 - Math.max(0, lo[((y >> 4) * (W >> 4) + (q >> 4)) * 4] - h) / 255 * 0.9)); a[i] *= k; a[i + 1] *= k; a[i + 2] *= k; v[i] = h; } c.putImageData(A, 0, 0); m.putImageData(V, 0, 0); return [c.canvas, m.canvas];
}
function sheets(kind) { let s = drawn.get(kind); if (!s) { const a = [sheet(), sheet(), sheet()]; PAINT[kind](...a, rng(77 + kind.length * 13)); drawn.set(kind, s = pack(...a)); } return s; }

/** Alle Beschriftungen an Bord auf einem Bogen: Namensschilder der Besatzung und Gravuren am Pult. Ein Werkstoff, eine Textur. */
const CELLS = { cols: 4, rows: 32, w: 512, h: 64 };
export class Signs {
  constructor(bin, anisotropy) { const c = document.createElement('canvas'); c.width = CELLS.cols * CELLS.w; c.height = CELLS.rows * CELLS.h; this.x = c.getContext('2d'); this.x.fillStyle = P.stahl1; this.x.fillRect(0, 0, c.width, c.height); this.next = 0; this.tex = bin.add(new CanvasTexture(c)); this.tex.colorSpace = SRGBColorSpace; this.tex.anisotropy = anisotropy; this.free = []; }
  /** Beschriftet eine Zelle und gibt ihre Nummer zurück. frame: Bernsteinrahmen für Namensschilder. */
  write(text, frame = false) {
    const i = this.free.pop() ?? this.next++, { cols, w, h } = CELLS, X = i % cols * w, Y = Math.floor(i / cols) * h, x = this.x; x.fillStyle = P.stahl1; x.fillRect(X, Y, w, h); x.font = schrift(frame ? 34 : 44); x.textBaseline = 'middle'; x.fillStyle = P.creme; if (frame) { x.strokeStyle = P.gold3; x.lineWidth = FORM.saum; x.strokeRect(X + 5, Y + 5, w - 10, h - 10); x.textAlign = 'center'; x.fillText(text, X + w / 2, Y + h / 2 + 2, w - 40); } else { x.textAlign = 'left'; x.fillText(text, X + 6, Y + h / 2 + 2, w - 12); } this.tex.needsUpdate = true; return i;
  }
  release(i) { this.free.push(i); }
  /** Texturkoordinaten einer Fläche von 0 bis 1 auf eine Zelle umlegen */
  map(g, i) { const uv = g.attributes.uv, { cols, rows } = CELLS, X = i % cols, Y = Math.floor(i / cols); for (let k = 0; k < uv.count; k++) uv.setXY(k, (X + uv.getX(k)) / cols, 1 - (Y + 1 - uv.getY(k)) / rows); return g; }
}

/** Legt die Texturen und Werkstoffe an. `bin` sammelt alles ein, was später freigegeben werden muss. */
export function makeMaterials(bin, anisotropy = 4) {
  const maps = new Map(), tex = (kind) => {
    if (maps.has(kind)) return maps.get(kind); const l = sheets(kind).map((c, i) => { const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = anisotropy; t.generateMipmaps = true; if (!i) t.colorSpace = SRGBColorSpace; bin.add(t); return t; }); maps.set(kind, l); return l;
  };
  const make = (kind, color, o = {}) => { const [map, mr] = kind ? tex(kind) : []; return bin.add(new MeshStandardMaterial({ color, roughness: 1, metalness: 1, ...(kind ? { map, roughnessMap: mr, metalnessMap: mr, bumpMap: mr, bumpScale: 1.4 } : {}), envMapIntensity: LICHT3D.reflexion, ...o })); };
  const von = ([roughness, metalness]) => ({ roughness, metalness }), signs = new Signs(bin, anisotropy), paints = new Map(), ao = { vertexColors: true };
  const glas = von(KLASSE.glas), lib = {
    hull: make('panel', P.fels5, ao), teal: make('panel', P.petrol3, ao), dark: make('panel', P.stahl1, ao), frame: make('panel', P.stahl2, ao), metal: make('brushed', P.stahl4, ao), brass: make('brushed', P.sand3, ao), deck: make('deck', P.stahl3, ao),
    suit: make('cloth', P.papier, ao), orange: make('cloth', P.rot3, ao), seat: make('cloth', P.fels2, ao), rubber: make(null, P.fels1, { ...von(KLASSE.gummi), ...ao }), shell: make(null, P.papier, { ...von(KLASSE.kunststoff), ...ao }), helm: make(null, P.papier, { ...von(KLASSE.kunststoff), ...ao, side: DoubleSide }), black: make(null, P.stahl1, { ...von(KLASSE.kunststoff), ...ao }),
    knopf: make(null, P.rot3, { ...von(KLASSE.kunststoff), emissive: new Color(P.rot3), emissiveIntensity: 0.25 }), lampe: bin.add(new MeshBasicMaterial({ color: P.creme })),
    schild: make(null, P.creme, { ...von(KLASSE.kunststoff), map: signs.tex, emissive: new Color(P.creme), emissiveMap: signs.tex, emissiveIntensity: 0.12 }),
    glass: make(null, P.see5, { ...glas, transparent: true, opacity: 0.05, depthWrite: false, side: DoubleSide }), visor: make(null, P.gold3, { ...glas, metalness: KLASSE.metall[1], transparent: true, opacity: 0.6, envMapIntensity: LICHT3D.reflexion * 2 }),
  };
  for (const k of ['hull', 'teal', 'dark', 'deck']) lib[k].side = DoubleSide;
  /** Einfarbiger Werkstoff je Farbe und Klasse, etwa für Haut und Haare. Gleiche Anfragen teilen sich einen. */
  lib.paint = (color, klasse = 'kunststoff') => { const k = color + klasse; if (!paints.has(k)) paints.set(k, make(null, color, von(KLASSE[klasse]))); return paints.get(k); };
  /** Bildschirm mit eigener Textur */
  lib.screen = (tex) => make(null, P.see1, { ...von(KLASSE.kunststoff), emissive: new Color(P.creme), emissiveMap: tex, emissiveIntensity: 0.82, envMapIntensity: 0.2 });
  lib.signs = signs; return lib;
}
