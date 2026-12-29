// Oberflächen des Cockpits, komplett auf Leinwänden gemalt: lackierte Tafeln, gebürstetes Metall, Bodenplatten, Stoff.
// Je Werkstoff entstehen drei Bilder: Farbe, Werkstoffwerte (Grün = Rauheit, Blau = Metall) und Höhe für das Relief.
import { CanvasTexture, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from './vendor/three.js';
import { rng } from '../core/util.js';

const N = 512;
/** Fertige Leinwände bleiben im Arbeitsspeicher, damit der nächste Einstieg schneller geht. Texturen auf der Grafikkarte werden dagegen freigegeben. */
const drawn = new Map();
const sheet = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c.getContext('2d'); };
const orm = (rough, metal) => `rgb(0,${Math.round(rough * 255)},${Math.round(metal * 255)})`;
const grey = (v, a = 1) => `rgba(${v},${v},${v},${a})`;

/** Feines Korn, damit keine Fläche ganz glatt ist */
function grain(x, r, amount, n = 5200) { for (let i = 0; i < n; i++) { x.fillStyle = grey(r() < 0.5 ? 0 : 255, amount * r()); x.fillRect(r() * N, r() * N, 1 + r() * 2, 1 + r() * 2); } }
function blotches(x, r, col, n, size, a) { for (let i = 0; i < n; i++) { const X = r() * N, Y = r() * N, R = size * (0.4 + r()), g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, col.replace('A', String(a * r()))); g.addColorStop(1, col.replace('A', '0')); x.fillStyle = g; x.fillRect(X - R, Y - R, R * 2, R * 2); } }
/** Dieselben Kratzer auf Farbe, Werkstoff und Höhe: blankes Metall unter dem Lack */
function scratches(sheets, r, n, bright = 0.3) { for (let i = 0; i < n; i++) { const X = r() * N, Y = r() * N, a = r() * 6.3, l = 8 + r() * 60, w = 0.5 + r() * 0.9; [`rgba(225,230,230,${bright * r()})`, `rgba(0,90,200,${0.5 * r()})`, 'rgba(0,0,0,.5)'].forEach((s, k) => { const c = sheets[k]; c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); c.stroke(); }); } }

const PAINT = {
  /** Lackierte Tafeln mit Fugen, Nieten und abgegriffenen Kanten */
  panel(c, m, z, r) {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, N, N); m.fillStyle = orm(0.52, 0.05); m.fillRect(0, 0, N, N); z.fillStyle = grey(150); z.fillRect(0, 0, N, N); blotches(c, r, 'rgba(70,60,45,A)', 34, 70, 0.16); blotches(m, r, 'rgba(0,230,0,A)', 26, 60, 0.35); grain(c, r, 0.05); grain(z, r, 0.05);
    const cells = [[0, 0, 256, 192], [256, 0, 256, 128], [256, 128, 256, 192], [0, 192, 256, 320], [256, 320, 256, 192]]; for (const [x, y, w, h] of cells) {
      c.fillStyle = grey(r() < 0.5 ? 0 : 255, 0.05 * r()); c.fillRect(x, y, w, h); for (const [s, col, lw] of [[c, 'rgba(18,24,26,.75)', 2.4], [m, orm(0.85, 0), 3], [z, grey(40), 3.4]]) { s.strokeStyle = col; s.lineWidth = lw; s.strokeRect(x + 1, y + 1, w - 2, h - 2); } c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 1; c.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);
      for (let i = 0; i < 14; i++) { const e = Math.floor(r() * 4), t = r(), X = e < 2 ? x + t * w : x + (e === 2 ? 3 : w - 3), Y = e < 2 ? y + (e ? h - 3 : 3) : y + t * h, R = 2 + r() * 4; c.fillStyle = 'rgba(150,156,156,.75)'; m.fillStyle = orm(0.35, 0.9); for (const s of [c, m]) { s.beginPath(); s.ellipse(X, Y, R * (e < 2 ? 2 : 0.6), R * (e < 2 ? 0.6 : 2), 0, 0, 7); s.fill(); } }
      for (const [X, Y] of [[x + 13, y + 13], [x + w - 13, y + 13], [x + 13, y + h - 13], [x + w - 13, y + h - 13], [x + w / 2, y + 13], [x + w / 2, y + h - 13]]) { c.fillStyle = 'rgba(30,38,40,.6)'; c.beginPath(); c.arc(X, Y, 5.4, 0, 7); c.fill(); c.fillStyle = '#aeb6b6'; m.fillStyle = orm(0.34, 0.9); z.fillStyle = grey(235); for (const s of [c, m, z]) { s.beginPath(); s.arc(X, Y, 4, 0, 7); s.fill(); } c.strokeStyle = 'rgba(20,26,28,.7)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(X - 2.6, Y - 1.4); c.lineTo(X + 2.6, Y + 1.4); c.stroke(); }
    } scratches([c, m, z], r, 44);
  },
  /** Gebürstetes Metall: tausend feine Riefen in einer Richtung */
  brushed(c, m, z, r) {
    c.fillStyle = '#d4d8d8'; c.fillRect(0, 0, N, N); m.fillStyle = orm(0.36, 0.95); m.fillRect(0, 0, N, N); z.fillStyle = grey(128); z.fillRect(0, 0, N, N);
    for (let i = 0; i < 1900; i++) { const y = r() * N, x = r() * N, w = 60 + r() * 380, a = r(), v = r() < 0.5 ? 0 : 255; c.fillStyle = grey(v, 0.09 * a); m.fillStyle = `rgba(0,${v},240,${0.16 * a})`; z.fillStyle = grey(v, 0.13 * a); for (const s of [c, m, z]) { s.fillRect(x, y, w, 1); s.fillRect(x - N, y, w, 1); } } blotches(c, r, 'rgba(60,46,30,A)', 14, 60, 0.22); blotches(m, r, 'rgba(0,200,200,A)', 14, 50, 0.4); scratches([c, m, z], r, 22, 0.5);
  },
  /** Trittblech mit Rautenmuster, in den Laufwegen blank gescheuert */
  deck(c, m, z, r) {
    c.fillStyle = '#7d868a'; c.fillRect(0, 0, N, N); m.fillStyle = orm(0.6, 0.75); m.fillRect(0, 0, N, N); z.fillStyle = grey(90); z.fillRect(0, 0, N, N); grain(c, r, 0.12); blotches(c, r, 'rgba(24,22,18,A)', 40, 60, 0.45); blotches(m, r, 'rgba(0,240,60,A)', 24, 50, 0.4);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const X = x * 32 + 16, Y = y * 32 + 16, a = (x + y) % 2 ? 0.785 : -0.785; for (const [s, f] of [[c, '#a9b1b3'], [m, orm(0.34, 0.95)], [z, grey(235)]]) { s.save(); s.translate(X, Y); s.rotate(a); s.fillStyle = f; s.beginPath(); s.ellipse(0, 0, 12, 3.4, 0, 0, 7); s.fill(); s.restore(); } }
    for (const [s, f] of [[c, 'rgba(12,16,18,.85)'], [z, grey(10)]]) { s.fillStyle = f; s.fillRect(0, 0, N, 3); s.fillRect(0, 0, 3, N); } scratches([c, m, z], r, 60, 0.35);
  },
  /** Anzugstoff: Leinenbindung mit Abnähern */
  cloth(c, m, z, r) {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, N, N); m.fillStyle = orm(0.86, 0); m.fillRect(0, 0, N, N); z.fillStyle = grey(128); z.fillRect(0, 0, N, N); for (let y = 0; y < N; y += 4) for (let x = 0; x < N; x += 4) { z.fillStyle = grey((x + y) % 8 ? 100 : 165); z.fillRect(x, y, 3, 3); } blotches(c, r, 'rgba(110,96,70,A)', 26, 80, 0.14); grain(c, r, 0.05);
    for (const y of [128, 384]) { c.fillStyle = 'rgba(60,60,56,.35)'; c.fillRect(0, y, N, 2); z.fillStyle = grey(40); z.fillRect(0, y - 1, N, 5); for (let x = 0; x < N; x += 9) { c.fillStyle = 'rgba(40,40,40,.4)'; c.fillRect(x, y - 5, 5, 1.5); } }
  },
};
function sheets(kind) { let s = drawn.get(kind); if (!s) { const a = [sheet(), sheet(), sheet()]; PAINT[kind](...a, rng(77 + kind.length * 13)); drawn.set(kind, s = a.map((x) => x.canvas)); } return s; }

/** Legt die Texturen und Werkstoffe an. `bin` sammelt alles ein, was später freigegeben werden muss. */
export function makeMaterials(bin, anisotropy = 4) {
  const maps = new Map(), tex = (kind) => {
    if (maps.has(kind)) return maps.get(kind); const l = sheets(kind).map((c, i) => { const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = anisotropy; if (!i) t.colorSpace = SRGBColorSpace; bin.add(t); return t; }); maps.set(kind, l); return l;
  };
  const make = (kind, color, o = {}) => { const [map, mr, bump] = kind ? tex(kind) : []; return bin.add(new MeshStandardMaterial({ color, roughness: 1, metalness: 1, ...(kind ? { map, roughnessMap: mr, metalnessMap: mr, bumpMap: bump, bumpScale: 1.4 } : {}), envMapIntensity: 0.55, ...o })); };
  return {
    hull: make('panel', '#c9c6ba'), teal: make('panel', '#2f7d76'), dark: make('panel', '#2a3638'), frame: make('panel', '#4a585b'), metal: make('brushed', '#b9bfc0'), brass: make('brushed', '#c99b52'), deck: make('deck', '#8b9496'),
    suit: make('cloth', '#e9e5d8'), orange: make('cloth', '#e2532d'), seat: make('cloth', '#3c4a4d'), rubber: make(null, '#1c2224', { roughness: 0.7, metalness: 0.05 }), shell: make(null, '#e9e6da', { roughness: 0.42, metalness: 0.02 }),
    glass: bin.add(new MeshStandardMaterial({ color: '#9fc6d0', roughness: 0.06, metalness: 0, transparent: true, opacity: 0.05, depthWrite: false, envMapIntensity: 0.5 })),
    visor: bin.add(new MeshStandardMaterial({ color: '#d9a441', roughness: 0.08, metalness: 0.9, transparent: true, opacity: 0.6, envMapIntensity: 1.4 })),
  };
}
