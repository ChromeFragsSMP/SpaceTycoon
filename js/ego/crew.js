// Die Besatzung: Astronauten aus einfachen Körpern, je Person aus dem Spielstand. Der eigene Platz ist der des ersten
// Besatzungsmitglieds, die übrigen sitzen ringsum. Ein kleiner Zustandsautomat lässt sie arbeiten, schauen und sich umdrehen.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { P, FASE, KLASSE, LICHT3D, FORM, schrift } from '../core/tokens.js';
import { RoundedBoxGeometry, CanvasTexture, CapsuleGeometry, Color, CylinderGeometry, Euler, Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector3, mergeGeometries } from './vendor/three.js';
import { clamp } from '../core/util.js';

/** Plätze in Metern vom eigenen Auge aus. Vorn rechts, vorn links, dann dahinter. */
export const SEATS = [{ x: 1.0, z: -1.12, yaw: 0.16 }, { x: -1.0, z: -1.12, yaw: -0.16 }, { x: 0.86, z: 0.62, yaw: 0.1 }, { x: -0.86, z: 0.62, yaw: -0.1 }];

// ---------- Zustände ----------
/** Körperhaltung je Zustand: Kopf (Drehung, Nicken), rechter und linker Arm (Schulter vor, Schulter seitlich, Ellbogen) */
const POSE = {
  ruhe: { yaw: 0, nod: 0.1, r: [0.62, 0.08, 1.05], l: [0.62, 0.08, 1.05] },
  tippen: { yaw: 0.06, nod: 0.3, r: [1.18, 0.02, 0.52], l: [0.7, 0.08, 0.98] },
  schalter: { yaw: -0.16, nod: 0.18, r: [0.66, 0.08, 1.02], l: [1.24, -0.02, 0.42] },
  fenster: { yaw: 0.72, nod: -0.12, r: [0.62, 0.08, 1.05], l: [0.62, 0.08, 1.05] },
  spieler: { yaw: 1.7, nod: 0.02, r: [0.62, 0.1, 1.05], l: [0.62, 0.1, 1.05] },
  halten: { yaw: 0, nod: -0.05, r: [0.9, 0.16, 0.75], l: [0.9, 0.16, 0.75] },
};
/** Wohin es von welchem Zustand weitergeht, mit Gewicht und Dauer in Sekunden */
export const NEXT = {
  ruhe: { stay: [2, 5], to: [['tippen', 4], ['schalter', 2], ['fenster', 2.4], ['spieler', 1.4]] },
  tippen: { stay: [3, 7], to: [['ruhe', 3], ['schalter', 1.5], ['spieler', 0.8]] },
  schalter: { stay: [1.6, 3.4], to: [['ruhe', 3], ['tippen', 2]] },
  fenster: { stay: [2.5, 6], to: [['ruhe', 3], ['spieler', 1]] },
  spieler: { stay: [1.4, 2.8], to: [['ruhe', 3], ['tippen', 2]] },
  halten: { stay: [0.8, 1.6], to: [['ruhe', 1]] },
};
export class Mind {
  constructor(random = Math.random) { this.random = random; this.state = 'ruhe'; this.left = 1 + random() * 3; }
  go(state) { this.state = state; const [a, b] = NEXT[state].stay; this.left = a + (b - a) * this.random(); }
  /** strain: Schub, Rütteln oder Hitze. Dann hält man sich fest. */
  update(dt, strain) {
    if (strain > 0.55) { if (this.state !== 'halten') this.go('halten'); this.left = Math.max(this.left, 0.5); } if ((this.left -= dt) > 0) return this.state;
    const l = NEXT[this.state].to; let sum = 0; for (const x of l) sum += x[1]; let k = this.random() * sum; for (const x of l) if ((k -= x[1]) <= 0) { this.go(x[0]); return this.state; } this.go('ruhe'); return this.state;
  }
}

// ---------- Körper ----------
const M4 = new Matrix4(), Q = new Quaternion(), E = new Euler(), S1 = new Vector3(1, 1, 1);
/** Geometrie verschieben, drehen, strecken und für das Zusammenlegen vereinheitlichen */
const put = (g, x, y, z, rx = 0, ry = 0, rz = 0, s = null) => { const n = g.index ? g.toNonIndexed() : g; if (n !== g) g.dispose(); return n.applyMatrix4(M4.compose(new Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), s ?? S1)); };
const cap = (r, l, ...at) => put(new CapsuleGeometry(r, l, 4, 12), ...at), cyl = (a, b, h, ...at) => put(new CylinderGeometry(a, b, h, 16), ...at), ball = (r, ...at) => put(new SphereGeometry(r, 18, 12), ...at), box = (w, h, d, ...at) => put(new RoundedBoxGeometry(w, h, d, FASE.segmente, Math.min(FASE.bauteil * 2, w / 2.1, h / 2.1, d / 2.1)), ...at), ring = (r, t, ...at) => put(new TorusGeometry(r, t, 8, 22), ...at);

export class Crew {
  constructor(bin, mats, anisotropy) { this.anisotropy = anisotropy; this.bin = bin; this.mats = mats; this.group = new Group(); this.members = []; this.key = null; this.geo = null; this.own = null; }

  mesh(parent, geos, mat) { const m = new Mesh(this.own.add(geos.length > 1 ? mergeGeometries(geos) : geos[0]), mat); for (const g of geos) if (g !== m.geometry) g.dispose(); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
  paint(color, o = {}) { return this.own.add(new MeshStandardMaterial({ color, roughness: KLASSE.kunststoff[0], metalness: 0, envMapIntensity: LICHT3D.reflexion, ...o })); }

  /** Nach dem Spielstand besetzen. Baut nur um, wenn sich die Mannschaft geändert hat. */
  sync(s) {
    if (s.crewKey === this.key) return false; this.key = s.crewKey; this.clear(); this.own = this.bin.child(); s.crew.slice(1, 1 + SEATS.length).forEach((p, i) => this.members.push(this.person(p, SEATS[i], i))); return true;
  }
  clear() { for (const m of this.members) this.group.remove(m.root); this.members.length = 0; if (this.own) { this.bin.free(this.own); this.own = null; } }

  person(p, seat, i) {
    const T = this.mats, root = new Group(), trim = i % 2 ? T.teal : T.orange; root.position.set(seat.x, -0.06, seat.z); root.scale.setScalar(0.88); root.rotation.y = seat.yaw; this.group.add(root);
    // Rumpf, Beine, Rückentornister. Ursprung ist die Kopfmitte.
    this.mesh(root, [cap(0.185, 0.24, 0, -0.42, 0.02, 0, 0, 0, new Vector3(1.12, 1, 0.82)), cap(0.1, 0.3, 0.11, -0.72, -0.22, 1.45), cap(0.1, 0.3, -0.11, -0.72, -0.22, 1.45), cap(0.085, 0.3, 0.12, -0.95, -0.44, 0.15), cap(0.085, 0.3, -0.12, -0.95, -0.44, 0.15), ball(0.1, 0.225, -0.27, 0.01), ball(0.1, -0.225, -0.27, 0.01)], T.suit);
    this.mesh(root, [cyl(0.19, 0.2, 0.05, 0, -0.62, 0.02, 0, 0, 0, new Vector3(1.05, 1, 0.8)), box(0.05, 0.28, 0.012, 0.12, -0.4, -0.142, -0.1), box(0.05, 0.28, 0.012, -0.12, -0.4, -0.142, -0.1), ring(0.108, 0.013, 0.12, -0.72, -0.3, -0.12), ring(0.108, 0.013, -0.12, -0.72, -0.3, -0.12)], trim);
    this.mesh(root, [box(0.34, 0.46, 0.12, 0, -0.38, 0.22), box(0.2, 0.13, 0.05, 0, -0.42, -0.165)], T.shell); this.mesh(root, [ring(0.135, 0.026, 0, -0.17, 0, 1.57), cyl(0.018, 0.018, 0.34, 0.07, -0.3, 0.29), cyl(0.018, 0.018, 0.34, -0.07, -0.3, 0.29), ball(0.016, 0.05, -0.4, -0.192), ball(0.016, -0.05, -0.4, -0.192)], T.metal); this.mesh(root, [box(0.13, 0.05, 0.28, 0.12, -1.16, -0.52), box(0.13, 0.05, 0.28, -0.12, -1.16, -0.52)], T.rubber);
    this.mesh(root, [box(0.5, 0.09, 0.46, 0, -0.85, -0.06), box(0.48, 0.74, 0.08, 0, -0.45, 0.34, -0.1), box(0.3, 0.2, 0.08, 0, 0.04, 0.32, -0.1)], T.seat); this.mesh(root, [box(0.3, 0.3, 0.3, 0, -1.04, 0), box(0.54, 0.05, 0.03, 0, -0.18, 0.4, -0.1)], T.frame);
    this.badge(root, p.name);
    // Kopf mit offenem Helm
    const head = new Group(); root.add(head); head.position.y = -0.02; const f = p.face, skin = this.paint(f.skin), hair = this.paint(f.hair, { roughness: KLASSE.stoff[0] }), dark = T.rubber; this.mesh(head, [ball(0.098, 0, 0.005, -0.012, 0, 0, 0, new Vector3(0.9, 1.12, 0.96)), ball(0.017, 0, -0.012, -0.108), cyl(0.05, 0.055, 0.09, 0, -0.12, 0.01)], skin);
    const hairs = [ball(0.103, 0, 0.032, 0.014, 0, 0, 0, new Vector3(0.94, 1.02, 0.98)), box(0.034, 0.008, 0.012, 0.034, 0.041, -0.098), box(0.034, 0.008, 0.012, -0.034, 0.041, -0.098)]; if (f.beard) hairs.push(ball(0.062, 0, -0.07, -0.05, 0, 0, 0, new Vector3(1.05, 0.72, 0.9))); this.mesh(head, hairs, hair);
    this.mesh(head, [ball(0.0105, 0.034, 0.016, -0.1), ball(0.0105, -0.034, 0.016, -0.1), box(0.036, 0.006, 0.008, 0, -0.05, -0.1)], dark); if (f.glasses) this.mesh(head, [ring(0.022, 0.003, 0.034, 0.016, -0.112), ring(0.022, 0.003, -0.034, 0.016, -0.112), box(0.02, 0.004, 0.004, 0, 0.018, -0.114)], T.metal);
    const shell = put(new SphereGeometry(0.16, 28, 18, Math.PI * 1.5 + 0.98, Math.PI * 2 - 1.96), 0, 0.012, 0.012); this.mesh(head, [shell], this.own.add(Object.assign(T.shell.clone(), { side: 2 }))); this.mesh(head, [put(new TorusGeometry(0.161, 0.014, 8, 30, 1.9), 0, 0.012, 0.012, 0, Math.PI / 2, 1.05, new Vector3(1, 1, 2.2)), ring(0.045, 0.012, 0.158, 0.0, 0.02, 0, 1.57), ring(0.045, 0.012, -0.158, 0.0, 0.02, 0, 1.57)], trim); this.mesh(head, [put(new TorusGeometry(0.152, 0.005, 8, 40, Math.PI * 2 - 2.2), 0, -0.04, 0.012, Math.PI / 2, 0, Math.PI * 1.5 + 1.1), box(0.05, 0.02, 0.012, 0.06, -0.075, 0.145), box(0.05, 0.02, 0.012, -0.06, -0.075, 0.145)], T.metal); this.mesh(head, [put(new SphereGeometry(0.168, 20, 6, Math.PI * 1.5 - 1.05, 2.1, 0.32, 0.62), 0, 0.012, 0.012)], T.visor).castShadow = false;
    const arm = (s) => { const a = new Group(), e = new Group(); a.position.set(0.235 * s, -0.27, 0); root.add(a); this.mesh(a, [cap(0.064, 0.2, 0, -0.14, 0)], T.suit); this.mesh(a, [ring(0.067, 0.012, 0, -0.17, 0, 1.57)], trim); e.position.y = -0.28; a.add(e); this.mesh(e, [cap(0.054, 0.18, 0, -0.12, 0)], T.suit); this.mesh(e, [cyl(0.056, 0.056, 0.03, 0, -0.225, 0)], T.metal); this.mesh(e, [ball(0.052, 0, -0.275, 0, 0, 0, 0, new Vector3(0.9, 1.1, 0.6)), cap(0.013, 0.05, 0.026, -0.335, -0.004), cap(0.013, 0.055, 0, -0.34, -0.004), cap(0.013, 0.045, -0.026, -0.333, -0.004), cap(0.014, 0.035, -0.045 * s, -0.285, -0.02, 0, 0, 0.6 * s)], T.rubber); return { a, e, s, v: [0.62, 0.08, 1.05] }; };
    return { root, head, r: arm(1), l: arm(-1), mind: new Mind(), yaw: 0, nod: 0.1, side: Math.sign(seat.x), back: seat.z > 0, phase: i * 2.1, name: p.name };
  }
  /** Namensschild auf der Rückenlehne und der Brust */
  badge(root, name) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const x = c.getContext('2d'); x.scale(4, 4); x.fillStyle = P.stahl1; x.fillRect(0, 0, 256, 48); x.strokeStyle = P.gold3; x.lineWidth = FORM.strich; x.strokeRect(3, 3, 250, 42); x.fillStyle = P.creme; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = schrift(24); const s = name.split(' ').at(-1).toUpperCase(); x.fillText(s, 128, 25, 232);
    const t = this.own.add(new CanvasTexture(c)); t.colorSpace = SRGBColorSpace; t.anisotropy = this.anisotropy; const m = this.own.add(new MeshStandardMaterial({ map: t, roughness: KLASSE.kunststoff[0], emissive: new Color(P.creme), emissiveMap: t, emissiveIntensity: 0.12 })); for (const [w, X, Y, Z, rx, ry] of [[0.26, 0, -0.27, 0.392, 0.1, 0], [0.15, 0, -0.31, -0.176, -0.12, Math.PI]]) { const g = this.own.add(new RoundedBoxGeometry(w, w * 0.19, 0.004, 1, 0.0018)), q = new Mesh(g, m); q.position.set(X, Y, Z); q.rotation.set(rx, ry, 0); root.add(q); }
  }

  update(dt, s, shake) {
    const strain = Math.max(shake, s.gee > 3 ? 1 : 0), k = 1 - Math.exp(-dt * 5.5), slow = 1 - Math.exp(-dt * 3.6);
    for (const m of this.members) {
      const state = m.mind.update(dt, strain), p = POSE[state]; m.phase += dt; const t = m.phase, tap = state === 'tippen' ? Math.max(0, Math.sin(t * 9)) * 0.07 : 0, flip = state === 'schalter' ? Math.max(0, Math.sin(t * 3.4)) * 0.1 : 0;
      // Zum Spieler schaut, wer vorn sitzt, nach innen und hinten. Wer hinten sitzt, nach vorn.
      const yaw = state === 'spieler' ? (m.back ? m.side * 0.5 : m.side * 1.5) : state === 'fenster' ? -m.side * p.yaw : p.yaw; m.yaw += (yaw + Math.sin(t * 0.5) * 0.05 - m.yaw) * slow; m.nod += (p.nod + Math.sin(t * 0.83) * 0.02 - m.nod) * k; m.head.rotation.set(-m.nod, clamp(m.yaw, -1.5, 1.5), 0); m.root.rotation.y = m.side * 0.16 + m.yaw * (m.back ? 0.06 : 0.36); m.root.position.y = -0.06 + Math.sin(t * 1.5) * 0.0025 + shake * Math.sin(t * 33) * 0.0025;
      for (const a of [m.r, m.l]) { const q = a.s > 0 ? p.r : p.l, v = a.v; for (let i = 0; i < 3; i++) v[i] += (q[i] - v[i]) * k; a.a.rotation.set(v[0] + (a.s > 0 ? tap * 0.5 : flip), 0, v[1] * a.s); a.e.rotation.set(v[2] + (a.s > 0 ? tap : 0), 0, 0); }
    }
  }
}
