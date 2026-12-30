// Fertige Modelle aus Blender: laden, zu Rakete, Basis oder Orbitalstation zusammensetzen, wieder freigeben. Gebaut in assets/blender, Verzeichnis in build/models/models.json.
// Art Rules (style-guide.md): Farben, Werkstoffklassen und Maße stecken bereits im Modell und stammen aus tokens.js. Hier wird nichts umgefärbt.
// Leuchten darf nur, was eingeschaltet ist: Knoten auf _licht tragen alles, was dann strahlt. Ausgeschaltet werden sie dunkel.
import { AnimationMixer, DRACOLoader, GLTFLoader, Group } from '../ego/vendor/three.js';
import { CELL, PARTS } from '../data/parts.js';
import { BAUTEN, bauId } from '../data/bauten.js';

const ORT = new URL('../../build/models/', import.meta.url), DRACO = new URL('../ego/vendor/draco/', import.meta.url).href;

/** Modell einer abgeladenen Nutzlast. Satellit und Rover lassen dasselbe offene Gestell zurück. */
export const leer = (id) => (id === 'sat' || id === 'rover' ? 'gestell' : id + '_leer');
/** Kenndaten zu einem Modell: Gebäude, Bauteil, leere Nutzlast oder Verkleidung um ein Triebwerk (0,35 Zellen niedriger als dieses, wie in scene.js) */
export function bauteil(id) {
  if (PARTS[id]) return PARTS[id]; if (BAUTEN[id]) return { ...BAUTEN[id], bau: true }; const m = /^huelle(\d+)x(\d+)$/.exec(id); if (m) return { id, w: +m[1], h: m[2] - 0.35, huelle: true };
  const d = PARTS[id === 'gestell' ? 'sat' : id.replace(/_leer$/, '')]; return d && { ...d, leer: true };
}
/** Triebwerke, unter denen noch etwas hängt, bekommen eine Verkleidung: Bauzeilen dafür */
export const verkleidungen = (rows) => rows.filter(([id, x, y]) => { const d = bauteil(id); return d.eng && !d.eng.solid && !d.side && rows.some(([q, qx, qy]) => { const k = bauteil(q); return !k.side && qy + k.h === y && qx < x + d.w && qx + k.w > x; }); }).map(([id, x, y]) => [`huelle${PARTS[id].w}x${PARTS[id].h}`, x, y, false]);

/** Unterkante einer Ebene in Metern, 0 = Oberfläche. Zwischen Oberfläche und erster Sohle liegen 1,3 Zellen Erde, wie in baseart.js */
export const sohle = (y) => (y === 0 ? 0 : -(1.3 + y * 8) * CELL);
/** Aufbau der Orbitalstation wie drawStation(): Bauzeilen [Modell, Mitte x, Unterkante y, nach unten geklappt] in Metern, Achse auf 0, Andockstelle rechts bei 0 */
export function stationsplan(lvl = 1) {
  const aus = [['orbit_stutzen', -0.7, -0.65, false]], n = Math.min(Math.max(1, lvl) + 1, 5); let x = -1.4;
  for (let i = 0; i < n; i++) { const d = BAUTEN['orbit' + (i + 1)], w = d.w * CELL; if (i % 2 === 0) for (const ab of [false, true]) aus.push(['orbit_fluegel', x - w / 2 - 0.2, 0, ab]); aus.push([d.id, x - w / 2, -d.h * CELL / 2, false]); x -= w; if (i < n - 1) { aus.push(['orbit_gang', x - 0.25, -0.6, false]); x -= 0.5; } } aus.push(['orbit_licht', x - 0.15, -0.18, false]); return aus;
}
/** Aufbau einer Basis aus ihrem Raster wie drawBase(): Bauzeilen [Modell, Mitte x, Unterkante y] in Metern, dazu das Modul */
export function basisplan(raster) {
  const aus = []; for (const [k, m] of Object.entries(raster)) {
    const [x, y] = k.split(',').map(Number), X = x * 10 * CELL, Y = sohle(y); aus.push([bauId(m.m, y), X, Y, m]); if (m.t > 0) aus.push(['geruest', X, Y, m]);
    if (raster[`${x + 1},${y}`]) aus.push(y === 0 ? ['gang', X + 5 * CELL, 0.25 * CELL] : ['gang_unten', X + 5 * CELL, Y + 0.7 * CELL]); if (raster[`${x},${y + 1}`]) aus.push(y === 0 ? ['schacht', X, -1.8 * CELL] : ['schacht_unten', X, Y - 0.5 * CELL]);
  } return aus;
}

export class Modelle {
  constructor(aniso = 8) { this.aniso = aniso; this.draco = new DRACOLoader().setDecoderPath(DRACO); this.loader = new GLTFLoader().setDRACOLoader(this.draco); this.da = new Map(); this.liste = null; this.licht = new Map(); }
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
  async stelle(id, x, y, ab = false) { const o = await this.teil(id); o.position.set(x, y, 0); if (ab) o.rotation.z = Math.PI; return o; }
  /** Gebäude in Ruhe. Zur Garage gehört der Rover aus der Nutzlast in voller Größe, solange er nicht unterwegs ist */
  async gebaeude(id, x = 0, y = 0, an = true, fort = false) {
    await this.lade(id === 'garage' ? [id, 'rover'] : [id]); const o = await this.stelle(id, x, y);
    if (id === 'garage') { o.getObjectByName('garage_kiste').visible = fort; if (!fort) { const r = await this.teil('rover'); r.getObjectByName('rover_gestell').visible = false; r.scale.setScalar(1 / 0.72); r.position.set(-0.6 * CELL, (0.85 - 0.87 / 0.72) * CELL, 0); o.add(r); } }
    return this.schalte(o, an);
  }
  async basis(raster, an = true) { const plan = basisplan(raster), g = new Group(); await this.lade(plan.map((r) => r[0])); for (const [id, x, y, m] of plan) g.add(await this.gebaeude(id, x, y, an && !m?.off && !m?.kaputt && !(m?.t > 0))); return g; }
  async station(lvl) { const plan = stationsplan(lvl), g = new Group(); await this.lade(plan.map((r) => r[0])); for (const r of plan) g.add(await this.stelle(...r)); return this.schalte(g, true); }
  /** Licht an oder aus: gleiche Karten, einmal selbst leuchtend, einmal abgedunkelt */
  schalte(o, an) {
    o.traverse((n) => { if (!/_licht\d*$/.test(n.name)) return; n.traverse((k) => { if (!k.isMesh) return; const m = k.userData.stoff ??= k.material, name = m.uuid + an; let q = this.licht.get(name); if (!q) { q = m.clone(); if (an) { q.emissive.setScalar(0.85); q.emissiveMap = q.map; } else q.color.setScalar(0.12); this.licht.set(name, q); } k.material = q; }); }); return o;
  }
  /** Beim Szenenwechsel: alles freigeben */
  async dispose() { for (const m of this.licht.values()) m.dispose(); this.licht.clear(); for (const p of this.da.values()) { const g = await p; for (const t of karten(g.scene)) t.dispose(); g.scene.traverse((o) => { o.geometry?.dispose(); if (o.isMesh) for (const m of [o.material].flat()) m.dispose(); }); } this.da.clear(); this.draco.dispose(); }
}
export function karten(o) { const s = new Set(); o.traverse((n) => { if (n.isMesh) for (const m of [n.material].flat()) for (const k of ['map', 'normalMap', 'aoMap']) if (m[k]) s.add(m[k]); }); return s; }
export const dreiecke = (o) => { let n = 0; o.traverse((q) => { if (q.isMesh) n += (q.geometry.index?.count ?? q.geometry.attributes.position.count) / 3; }); return n; };
