// Fertige Modelle aus Blender: laden, zur Rakete zusammensetzen, wieder freigeben. Gebaut in assets/blender, Verzeichnis in build/models/models.json.
// Art Rules (style-guide.md): Farben, Werkstoffklassen und Maße stecken bereits im Modell und stammen aus tokens.js. Hier wird nichts umgefärbt.
import { AnimationMixer, DRACOLoader, GLTFLoader, Group } from '../ego/vendor/three.js';
import { CELL, PARTS } from '../data/parts.js';

const ORT = new URL('../../build/models/', import.meta.url), DRACO = new URL('../ego/vendor/draco/', import.meta.url).href;

/** Modell einer abgeladenen Nutzlast. Satellit und Rover lassen dasselbe offene Gestell zurück. */
export const leer = (id) => (id === 'sat' || id === 'rover' ? 'gestell' : id + '_leer');
/** Kenndaten zu einem Modell: Bauteil, leere Nutzlast oder Verkleidung um ein Triebwerk (0,35 Zellen niedriger als dieses, wie in scene.js) */
export function bauteil(id) {
  if (PARTS[id]) return PARTS[id]; const m = /^huelle(\d+)x(\d+)$/.exec(id); if (m) return { id, w: +m[1], h: m[2] - 0.35, huelle: true };
  const d = PARTS[id === 'gestell' ? 'sat' : id.replace(/_leer$/, '')]; return d && { ...d, leer: true };
}
/** Triebwerke, unter denen noch etwas hängt, bekommen eine Verkleidung: Bauzeilen dafür */
export const verkleidungen = (rows) => rows.filter(([id, x, y]) => { const d = bauteil(id); return d.eng && !d.eng.solid && !d.side && rows.some(([q, qx, qy]) => { const k = bauteil(q); return !k.side && qy + k.h === y && qx < x + d.w && qx + k.w > x; }); }).map(([id, x, y]) => [`huelle${PARTS[id].w}x${PARTS[id].h}`, x, y, false]);

export class Modelle {
  constructor(aniso = 8) { this.aniso = aniso; this.draco = new DRACOLoader().setDecoderPath(DRACO); this.loader = new GLTFLoader().setDRACOLoader(this.draco); this.da = new Map(); this.liste = null; }
  async verzeichnis() { if (!this.liste) { const r = await fetch(new URL('models.json', ORT)); if (!r.ok) throw new Error('models.json fehlt'); this.liste = await r.json(); } return this.liste; }
  /** Lädt Bauteile, jedes nur einmal. Farbräume setzt der Loader selbst: Farbe sRGB, Normalen und Verdeckung linear. */
  async lade(ids) {
    const l = await this.verzeichnis();
    await Promise.all([...new Set(ids)].map((id) => { if (!l[id]) return null; let p = this.da.get(id); if (!p) this.da.set(id, p = this.loader.loadAsync(new URL(l[id].datei, ORT).href).then((g) => { for (const t of karten(g.scene)) t.anisotropy = this.aniso; return g; })); return p; }));
    return this;
  }
  /** Eigene Instanz eines geladenen Bauteils, Netze und Karten werden geteilt */
  async teil(id) { const g = await this.da.get(id), o = g.scene.clone(); if (g.animations.length) { const m = new AnimationMixer(o); m.clipAction(g.animations[0]).play(); const dauer = g.animations[0].duration; o.userData.stelle = (k) => m.setTime(Math.min(0.9999, Math.max(0, k)) * dauer); o.userData.stelle(0); } return o; }
  /** Rakete aus Bauzeilen [id, x, y, gespiegelt], Ursprung unten in der Mitte, 1 Einheit = 1 m */
  async rakete(rows) {
    const alle = [...rows, ...verkleidungen(rows)]; await this.lade(alle.map((r) => r[0])); const g = new Group();
    for (const [id, x, y, flip] of alle) if (this.da.has(id)) { const o = await this.teil(id), d = bauteil(id); o.position.set((d.side ? (flip ? x + d.w : x) : x + d.w / 2) * CELL, y * CELL, 0); if (flip) o.rotation.y = Math.PI; g.add(o); }
    g.userData.beine = (k) => { for (const o of g.children) o.userData.stelle?.(k); }; return g;
  }
  /** Beim Szenenwechsel: alles freigeben */
  async dispose() { for (const p of this.da.values()) { const g = await p; for (const t of karten(g.scene)) t.dispose(); g.scene.traverse((o) => { o.geometry?.dispose(); if (o.isMesh) for (const m of [o.material].flat()) m.dispose(); }); } this.da.clear(); this.draco.dispose(); }
}
export function karten(o) { const s = new Set(); o.traverse((n) => { if (n.isMesh) for (const m of [n.material].flat()) for (const k of ['map', 'normalMap', 'aoMap']) if (m[k]) s.add(m[k]); }); return s; }
export const dreiecke = (o) => { let n = 0; o.traverse((q) => { if (q.isMesh) n += (q.geometry.index?.count ?? q.geometry.attributes.position.count) / 3; }); return n; };
