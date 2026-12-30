// Cockpit auf der Vergleichsseite: baut den heutigen Raum mit js/ego/cockpit-scene.js selbst und zerlegt ihn in dieselben Teile, die es als Modelle gibt.
import { P } from '../core/tokens.js';
import { BufferGeometry, DoubleSide, FrontSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Matrix4, PlaneGeometry, Vector3 } from '../ego/vendor/three.js';
import { Bin } from '../ego/kit.js';
import { makeMaterials } from '../ego/textures.js';
import { Cockpit } from '../ego/cockpit-scene.js';
import { Motion } from '../ego/autopilot.js';

/** Eckpunkte der Kanzel wie in cockpit-scene.js, rechte Seite */
const A = [0.62, -0.34, -1.8], B = [0.56, 0.62, -1.62], C = [1.3, -0.3, -1.15], D = [1.12, 0.72, -0.95], E = [0.46, 1.02, -0.7], F = [1, 0.98, -0.35], G = [1.4, -0.25, 0.15], H = [1.16, 0.8, 0.15], y = -1.2, z = 1.45, links = ([a, b, c]) => [-a, b, c];
const HOLME = [[A, B], [A, C], [B, D], [C, D], [B, E], [D, F], [C, G], [D, H], [G, H], [E, F], [links(A), A], [links(B), B], [links(E), E], [[0, A[1], A[2]], [0, B[1], B[2]]], [[-0.58, 0.28, -1.685], [0.58, 0.28, -1.685]]];
const WAENDE = [[[0.62, y, -1.72], [1.3, y, -1.1], C, A], [[1.3, y, -1.1], [1.4, y, 0.15], G, C], [[1.4, y, 0.15], [1.4, y, z], [1.4, -0.25, z], G], [G, [1.4, -0.25, z], [1.16, 0.8, z], H], [H, [1.16, 0.8, z], [1, 0.98, z], F], [D, H, F]], BRUESTUNG = [[-0.62, y, -1.72], [0.62, y, -1.72], A, links(A)];
const DACH = [[[-0.46, 1.02, -0.7], [0.46, 1.02, -0.7], [0.46, 1.02, z], [-0.46, 1.02, z]], [F, [1, 0.98, z], [0.46, 1.02, z], E], [B, D, F, E]];
const v = (p) => new Vector3(...p), ax = new Vector3(), nn = new Vector3(), pp = new Vector3();
/** Abstand zu einer Strecke, für die Holme. Die linke Seite wird gespiegelt mitgeprüft. */
const strecke = (p, [a, b]) => { ax.subVectors(v(b), v(a)); const t = Math.min(1.06, Math.max(-0.06, pp.copy(p).sub(v(a)).dot(ax) / ax.lengthSq())); return pp.copy(p).sub(v(a)).addScaledVector(ax, -t).length(); };
/** Liegt der Punkt höchstens tief vor oder hinter der Fläche und innerhalb ihrer Ecken? */
function drauf(p, ecken, tief = 0.03) { const q = ecken.map(v); nn.subVectors(q[1], q[0]).cross(ax.subVectors(q.at(-1), q[0])).normalize(); if (Math.abs(pp.copy(p).sub(q[0]).dot(nn)) > tief) return false; const n = nn.clone(); return q.every((a, i) => { const b = q[(i + 1) % q.length]; return ax.subVectors(b, a).cross(pp.copy(p).sub(a)).dot(n) > -0.004 * b.distanceTo(a); }); }
const beide = (p, fn) => fn(p) || fn(new Vector3(-p.x, p.y, p.z)), auf = (l, tief) => (p) => beide(p, (q) => l.some((e) => drauf(q, e, tief)));
/** Je Modell: Herkunft und Werkstoff im heutigen Netz, dazu die Stelle im Raum */
const WAS = {
  kanzel: ['raum', ['frame', 'niete'], (p) => beide(p, (q) => HOLME.some((h) => strecke(q, h) < 0.075)) && !(p.y < -0.4 && Math.abs(p.x) > 1.18)], scheiben: ['raum', ['glass'], () => true],
  bordwand: ['raum', ['hull', 'teal', 'dark', 'black', 'niete'], (p) => p.z < 1.42 && (drauf(p, BRUESTUNG) || auf(WAENDE)(p))], decke: ['raum', ['hull', 'niete'], auf(DACH)], boden: ['raum', ['deck'], () => true],
  schott: ['raum', ['hull', 'black', 'niete'], (p) => p.z > 1.42], luke: ['raum', ['teal', 'metal', 'brass'], (p) => Math.hypot(p.x, p.y + 0.12) < 0.52 && p.z > 1.29], staufaecher: ['raum', ['dark', 'black', 'metal', 'niete'], (p) => Math.abs(p.x) > 1.13 && p.y < -0.66 && p.z > 0.08],
  leitungen: ['raum', ['brass', 'metal', 'frame', 'orange'], (p) => Math.abs(p.x) > 1.17 && ((p.y > -0.56 && p.y < -0.39 && p.z > -1.06 && !beide(p, (q) => strecke(q, [C, G]) < 0.075)) || (p.y > 0.17 && p.y < 0.27 && p.z < 0.71 && p.z > 0.27))],
  notkasten: ['raum', ['orange', 'hull', 'metal'], (p) => Math.abs(p.x) > 1.14 && Math.abs(p.x) < 1.33 && p.y > -0.02 && p.y < 0.26 && p.z > 0.88 && p.z < 1.33], deckenpult: ['raum', ['dark', 'metal'], (p) => Math.abs(p.x) < 0.4 && p.y > 0.9 && p.z < 0.08],
  pult: ['pult', ['dark', 'rubber', 'teal', 'black', 'frame', 'niete', 'brass', 'knopf'], (p) => Math.abs(p.x) < 0.7 && p.z < -0.88], pultschilder: ['pult', ['schild'], () => true], seitenpulte: ['pult', ['teal', 'dark', 'frame'], (p) => Math.abs(p.x) > 0.7],
  kommandantensitz: ['pult', ['dark', 'seat', 'frame'], (p) => p.z > -0.8 && Math.abs(p.x) < 0.5], schubhebel: ['pult', ['metal', 'orange', 'suit', 'rubber'], (p) => p.x < 0 && p.z > -0.8], steuerknueppel: ['pult', ['metal', 'orange', 'suit', 'rubber'], (p) => p.x > 0 && p.z > -0.8],
  gondeln: ['aussen', ['huelle', 'frame', 'metal'], () => true],
};
/** Zustand des Schiffs für die Meldelampen im Vergleich */
const FLUG = { fuel: 0.76, throttle: 0.4, hot: 0.1, air: 0, auto: { on: true }, landed: false, thrust: 1, gee: 1, route: { count: 1 } };

export class Kabine {
  constructor() {
    const bin = this.bin = new Bin(), mats = this.mats = makeMaterials(bin, 4), c = this.c = Object.create(Cockpit.prototype), dunkel = bin.add(new MeshStandardMaterial({ color: P.see1, roughness: 0.55 })); for (const k of ['hull', 'teal', 'dark', 'deck']) mats[k].side = FrontSide; mats.huelle = bin.add(Object.assign(mats.hull.clone(), { side: DoubleSide })); // Wände gibt es im Modell nur von innen, die Gondeln rundum
    Object.assign(c, { bin, mats, scene: new Group(), bridge: { state: FLUG }, screens: { mesh: (_, w, h) => new Mesh(bin.add(new PlaneGeometry(w, h)), dunkel) } }); c.buildRoom(); const raum = [...c.scene.children]; c.buildDash(); const aussen = new Group(); Motion.prototype.podMeshes.call({ pods: [{ s: -1 }, { s: 1 }], outside: aussen, bin }, { ...mats, hull: mats.huelle }); this.raum = c.scene; this.aussen = aussen;
    const name = new Map(Object.entries(mats).map(([k, m]) => [m, k])), l = this.netze = []; for (const [wurzel, von] of [...raum.map((o) => [o, 'raum']), ...c.scene.children.filter((o) => !raum.includes(o)).map((o) => [o, 'pult']), [aussen, 'aussen']]) { wurzel.updateMatrixWorld(true); wurzel.traverse((o) => { if (o.isMesh) l.push({ o, von, stoff: o === c.leds ? 'lampe' : o.isInstancedMesh ? (o.material === mats.metal ? 'niete' : 'schalter') : name.get(o.material) ?? 'schirm' }); }); }
  }
  /** Lampen des neuen Cockpits leuchten wie die des alten */
  faerbe(m) { for (let i = 0; i < m.count; i++) m.setColorAt(i, this.c.ledPalette[this.c.ledKind[i]]); m.instanceColor.needsUpdate = true; }
  /** Das heutige Gegenstück zu einem Modell */
  alt(id) {
    const g = new Group(); if (id === 'kabine') { g.add(this.raum, this.aussen); return g; }
    if (id === 'meldelampe' || id === 'kippschalter') { const { o } = this.netze.find((n) => n.stoff === (id === 'meldelampe' ? 'lampe' : 'schalter')); g.add(new Mesh(o.geometry, id === 'meldelampe' ? this.bin.add(new MeshBasicMaterial({ color: P.creme })) : o.material)); return g; }
    if (id === 'scheiben') this.glas ??= this.bin.add(Object.assign(this.mats.glass.clone(), { opacity: 0.3 })); // fast unsichtbares Glas lässt sich schlecht vergleichen
    const [von, stoffe, wo] = WAS[id], p = new Vector3(), m = new Matrix4(); for (const n of this.netze) {
      if (n.von !== von || !stoffe.includes(n.stoff)) continue; const { o } = n, G = o.geometry; if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); if (wo(p.setFromMatrixPosition(m))) { const q = new Mesh(G, o.material); q.applyMatrix4(m); g.add(q); } } continue; }
      const pos = G.attributes.position, ix = G.index?.array, zahl = ix ? ix.length : pos.count, aus = []; for (let i = 0; i < zahl; i += 3) { const e = [0, 1, 2].map((k) => (ix ? ix[i + k] : i + k)); p.set(0, 0, 0); for (const k of e) p.add(pp.fromBufferAttribute(pos, k)); p.divideScalar(3).applyMatrix4(o.matrixWorld); if (wo(p.clone())) aus.push(...e); }
      if (!aus.length) continue; const teil = this.bin.add(new BufferGeometry()); for (const [k, a] of Object.entries(G.attributes)) teil.setAttribute(k, a); teil.setIndex(aus); const q = new Mesh(teil, n.stoff === 'glass' ? this.glas : o.material); q.applyMatrix4(o.matrixWorld); g.add(q);
    } return g;
  }
}
