// Die Besatzung: Astronauten aus einfachen Körpern, je Person aus dem Spielstand. Der eigene Platz ist der des ersten
// Besatzungsmitglieds, die übrigen sitzen ringsum. Ein kleiner Zustandsautomat lässt sie arbeiten, schauen und sich umdrehen.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { FASE, P } from '../core/tokens.js';
import { Group, Mesh, PlaneGeometry, SphereGeometry, Vector3 } from './vendor/three.js';
import { clamp } from '../core/util.js';
import { einNetz, zweiSeiten } from './einnetz.js';
import { ball, box, capsule, cylinder, hose, lathe, panel, put, ring, slots, weld } from './kit.js';

/** Plätze in Metern vom eigenen Auge aus. Vorn rechts, vorn links, dann dahinter. */
/** Wer sitzt, bleibt samt ausgestreckter Arme in dieser Kugel um den Bauch. Liegt sie außerhalb des Blickfelds, wird die Figur nicht gezeichnet. */
const PLATZ = [new Vector3(0, 0.65, 0.05), 1.3];
export const SEATS = [{ x: 1.0, z: -1.12, yaw: 0.16 }, { x: -1.0, z: -1.12, yaw: -0.16 }, { x: 0.86, z: 0.62, yaw: 0.1 }, { x: -0.86, z: 0.62, yaw: -0.1 }];

// ---------- Zustände ----------
/** Körperhaltung je Zustand: Kopf (Drehung, Nicken), rechter und linker Arm (Schulter vor, Schulter seitlich, Ellbogen, Unterarm nach innen). */
const RUHE = [0.62, 0.08, 1.05, 0];
const POSE = {
  ruhe: { yaw: 0, nod: 0.1, r: RUHE, l: RUHE },
  tippen: { yaw: 0.06, nod: 0.3, r: [1.18, 0.02, 0.52, 0], l: [0.7, 0.08, 0.98, 0] },
  schalter: { yaw: -0.16, nod: 0.18, r: [0.66, 0.08, 1.02, 0], l: [1.24, -0.02, 0.42, 0] },
  fenster: { yaw: 0.72, nod: -0.12, r: RUHE, l: RUHE },
  spieler: { yaw: 1.7, nod: 0.02, r: RUHE, l: RUHE },
  halten: { yaw: 0, nod: -0.05, r: [0.9, 0.16, 0.75, 0], l: [0.9, 0.16, 0.75, 0] },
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
/** Ein Satz Maße für alle, in Metern. Ursprung ist die Kopfmitte, -z ist vorn. Unterschiede gibt es nur bei Gesicht, Haar und Farbstreifen. */
export const MASS = Object.freeze({
  scale: 0.88, kopf: -0.02, helm: 0.16, hals: -0.17, schulter: [0.235, -0.27], oberarm: 0.28, unterarm: 0.225, hand: -0.275,
  rumpf: { r: 0.185, l: 0.24, y: -0.42 }, schenkel: { x: 0.11, y: -0.72, z: -0.22, r: 0.1, l: 0.3, rx: 1.45 }, knie: [0.115, -0.768, -0.4, 0.103], wade: { x: 0.12, y: -0.95, z: -0.44, r: 0.085, l: 0.3, rx: 0.15 }, fuss: [0.12, -1.16, -0.52],
});
/** Womit sich der Körper selbst und der Sitz ihn verschattet: Quader für die gebackene Verdeckung */
const SHADE = [[-0.19, -0.7, -0.13, 0.19, -0.13, 0.16], [-0.17, -0.61, 0.16, 0.17, -0.15, 0.28], [-0.21, -0.82, -0.42, 0.21, -0.63, -0.02], [-0.25, -0.895, -0.29, 0.25, -0.805, 0.17], [-0.24, -0.82, 0.3, 0.24, -0.08, 0.38], [-0.15, -1.19, -0.15, 0.15, -0.89, 0.15]];
/** Weiche Bewegung mit Anlauf und Auslauf (kritisch gedämpfte Feder). p: Lage, v: Tempo, i: Freiheitsgrad, time: ungefähre Dauer in Sekunden */
export function glide(m, i, goal, time, dt) { const w = 2 / time, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), c = m.p[i] - goal, t = (m.v[i] + w * c) * dt; m.v[i] = (m.v[i] - w * t) * e; m.p[i] = goal + (c + t) * e; return m.p[i]; }
const wave = (x) => 0.5 - 0.5 * Math.cos(x), HEAD_TIME = 0.6, ARM_TIME = 0.45;

export class Crew {
  /** models: Lader mit den Modellen aus Blender oder null, dann entstehen alle aus den Körpern hier */
  constructor(bin, mats, models = null) { this.models = models; this.bin = bin; this.mats = mats; this.group = new Group(); this.members = []; this.key = null; this.own = null; }

  mesh(parent, geos, mat, shade) { const m = new Mesh(this.own.add(weld(geos, shade)), mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }

  /** Nach dem Spielstand besetzen. Baut nur um, wenn sich die Mannschaft geändert hat. */
  sync(s) {
    if (s.crewKey === this.key) { const a = this.arrived; this.arrived = false; return !!a; } this.key = s.crewKey; this.clear(); this.own = this.bin.child(); s.crew.slice(1, 1 + SEATS.length).forEach((p, i) => this.members.push(this[this.models ? 'figure' : 'person'](p, SEATS[i], i))); return true;
  }
  clear() { for (const m of this.members) { this.group.remove(m.root); m.gone = true; m.figure?.userData.frei(); this.mats.signs.release(m.sign); } this.members.length = 0; if (this.own) { this.bin.free(this.own); this.own = null; } }

  /** Dieselbe Person als Modell. Gelenke und Maße sind gleich, darum bewegt update() die Knochen wie sonst die eigenen Körper. */
  figure(p, seat, i) {
    const T = this.mats, root = new Group(), still = () => ({ rotation: { set() {} } }), sign = T.signs.write(p.name.split(' ').at(-1).toUpperCase(), true); root.position.set(seat.x, -0.06, seat.z); root.scale.setScalar(MASS.scale); root.rotation.y = seat.yaw; this.group.add(root);
    const arm = (s) => ({ a: still(), e: still(), s, p: [...RUHE], v: [0, 0, 0, 0] }), m = { root, head: still(), eyes: { scale: {} }, sign, r: arm(1), l: arm(-1), mind: new Mind(), p: [0, 0.1, 0, 0], v: [0, 0, 0, 0], blink: 2 + i, side: Math.sign(seat.x), back: seat.z > 0, phase: i * 2.1, name: p.name, turned: -1 };
    const body = new Group(); body.rotation.y = Math.PI; body.position.y = -1.19; body.scale.setScalar(1 / MASS.scale); root.add(body); const shown = (o) => { o.traverse((q) => { if (!q.isMesh) return; const see = q.material.transparent; q.castShadow = !see; q.receiveShadow = !see; }); body.add(o); };
    Promise.all([this.models.figur('bordanzug', { farbe: i % 2 ? P.petrol3 : P.rot3, face: p.face }), this.models.lade(['pilotensitz']).then((M) => M.teil('pilotensitz'))]).then(([f, chair]) => {
      if (m.gone) { f.userData.frei(); return; } const b = f.userData.knochen; m.figure = f; m.head = b.kopf; m.eyes = b.augen; m.r.a = b.oberarm_r; m.r.e = b.unterarm_r; m.l.a = b.oberarm_l; m.l.e = b.unterarm_l; shown(f); shown(chair); einNetz(body, this.own); zweiSeiten(body, this.own); body.traverse((q) => { if (q.isSkinnedMesh) { q.frustumCulled = true; q.geometry.computeBoundingSphere(); q.boundingSphere = q.geometry.boundingSphere.clone().set(...PLATZ); } });
      this.mesh(root, [[0.26, 0, -0.27, 0.394, -0.1, 0], [0.15, 0, -0.31, -0.18, -0.12, Math.PI]].map(([w, X, Y, Z, rx, ry]) => put(T.signs.map(new PlaneGeometry(w, w / 8), sign), X, Y, Z, rx, ry)), T.schild).castShadow = false; this.arrived = true;
    }).catch((e) => { if (m.gone) return; console.warn('Besatzung ohne Modell: ' + e.message); this.group.remove(root); const old = this.person(p, seat, i); this.members[this.members.indexOf(m)] = old; });
    return m;
  }

  /** Vorn sitzt man im Blickfeld, dort ist die Teilung fein. Hinten genügt die halbe. */
  person(p, seat, i) {
    const T = this.mats, M = MASS, root = new Group(), trim = i % 2 ? T.teal : T.orange, F = seat.z < 0 ? 1 : 0, n = F ? 28 : 18, both = (fn) => [1, -1].flatMap(fn), cap = (r, l, ...a) => put(capsule(r, l, F), ...a), orb = (r, ...a) => put(ball(r, F), ...a), band = (r, t, ...a) => put(ring(r, t, Math.PI * 2, n), ...a), part = (w, h, d, ...a) => put(box(w, h, d), ...a), fine = (w, h, d, ...a) => put(box(w, h, d, FASE.fein, 1), ...a), wide = new Vector3(1.12, 1, 0.82);
    root.position.set(seat.x, -0.06, seat.z); root.scale.setScalar(M.scale); root.rotation.y = seat.yaw; this.group.add(root); const { rumpf: R, schenkel: O, wade: U } = M;
    // Anzug: Rumpf, Schultern, Beine mit runden Knien
    this.mesh(root, [cap(R.r, R.l, 0, R.y, 0.02, 0, 0, 0, wide), ...both((s) => [cap(O.r, O.l, s * O.x, O.y, O.z, O.rx), cap(U.r, U.l, s * U.x, U.y, U.z, U.rx), orb(M.knie[3], s * M.knie[0], M.knie[1], M.knie[2]), orb(0.1, s * 0.225, -0.27, 0.01)])], T.suit, SHADE);
    // Farbstreifen: Gürtel, Schultergurte, Ringe an den Schenkeln
    this.mesh(root, [put(lathe([[0.17, -0.025], [0.2, -0.025], [0.192, 0.025], [0.17, 0.025]], n), 0, -0.62, 0.02, 0, 0, 0, new Vector3(1.05, 1, 0.8)), ...both((s) => [fine(0.05, 0.28, 0.012, s * 0.12, -0.4, -0.142, -0.1), band(0.108, 0.013, s * 0.12, -0.72, -0.3, -0.12)])], trim, SHADE);
    // Rückentornister, Brustgerät, Knieschützer
    this.mesh(root, [part(0.34, 0.46, 0.12, 0, -0.38, 0.22), part(0.2, 0.13, 0.05, 0, -0.42, -0.165), ...both((s) => [put(box(0.1, 0.1, 0.03, 0.013), s * M.knie[0], -0.765, -0.496, 0.12)])], T.shell, SHADE);
    // Metall: Halsring mit Verschluss, Flaschen, Drehknöpfe, Schnallen, Knöchelringe, Griffstange der Lehne
    this.mesh(root, [band(0.135, 0.026, 0, M.hals, 0, Math.PI / 2), fine(0.05, 0.03, 0.02, 0, M.hals, -0.158), ...both((s) => [put(capsule(0.018, 0.31, 0), s * 0.07, -0.3, 0.29), put(lathe([[0, -0.007], [0.016, -0.007], [0.013, 0.009], [0, 0.009]], 18, 0.002), s * 0.05, -0.4, -0.194, -Math.PI / 2), fine(0.06, 0.022, 0.01, s * 0.12, -0.33, -0.152, -0.1), band(0.079, 0.007, s * U.x, -1.075, -0.459, Math.PI / 2 + U.rx), put(capsule(0.011, 0.03, 0), s * 0.2, -0.172, 0.392, Math.PI / 2)]), put(capsule(0.02, 0.5, 0), 0, -0.18, 0.41, 0, 0, Math.PI / 2), fine(0.07, 0.034, 0.012, 0, -0.62, -0.143)], T.metal, SHADE);
    // Gummi: Stiefel mit Sohle, Schläuche vom Brustgerät zum Tornister, Anzeigefeld am Brustgerät
    this.mesh(root, [...both((s) => [part(0.13, 0.05, 0.28, s * M.fuss[0], M.fuss[1], M.fuss[2]), orb(0.062, s * M.fuss[0], -1.135, -0.555, 0, 0, 0, new Vector3(1, 0.72, 1.5)), put(cylinder(0.078, 0.066, 0.07, n), s * M.fuss[0], -1.112, -0.468, U.rx), put(hose([[s * 0.085, -0.465, -0.17], [s * 0.15, -0.5, -0.15], [s * 0.205, -0.49, -0.04], [s * 0.2, -0.44, 0.1], [s * 0.15, -0.41, 0.18]], 0.012, F ? 18 : 10, F ? 8 : 6))]), fine(0.12, 0.03, 0.006, 0, -0.452, -0.19)], T.rubber, SHADE);
    // Sitz: abgesteppte Polster zwischen festen Wangen, Kopfstütze, Gestell mit Verkleidung und Schlitzen
    const back = (w, h, d, x, y, z, k) => put(box(w, h, d, k), x, -0.45 + y * 0.995 + z * 0.0998, 0.34 - y * 0.0998 + z * 0.995, -0.1); this.mesh(root, [...both((s) => [put(box(0.07, 0.09, 0.46, 0.02), s * 0.215, -0.85, -0.06), back(0.06, 0.74, 0.08, s * 0.21, 0, 0, 0.02), put(box(0.05, 0.2, 0.08, 0.018), s * 0.125, 0.04, 0.32, -0.1)]), ...[0, 1, 2].map((k) => put(box(0.365, 0.082, 0.152, 0.018), 0, -0.85, -0.212 + k * 0.152)), ...[0, 1, 2, 3].map((k) => back(0.365, 0.184, 0.072, 0, -0.277 + k * 0.1845, -0.002, 0.018)), put(box(0.21, 0.19, 0.074, 0.018), 0, 0.04, 0.32, -0.1)], T.seat, SHADE);
    const lid = panel(0.4, 0.66, 0.01, { r: 0.03, holes: slots(0, -0.2, 0.24, 0.12, 4) }); this.mesh(root, [put(lid, 0, -0.446, 0.378, -0.1), ...both((s) => [put(panel(0.22, 0.2, 0.008, { holes: slots(0, 0, 0.14, 0.1, 3) }), s * 0.146, -1.04, 0, 0, s * Math.PI / 2)]), part(0.3, 0.3, 0.3, 0, -1.04, 0), put(panel(0.22, 0.2, 0.008, { holes: slots(0, 0, 0.14, 0.1, 3) }), 0, -1.04, 0.146)], T.frame, SHADE);
    const sign = T.signs.write(p.name.split(' ').at(-1).toUpperCase(), true); this.mesh(root, [[0.26, 0, -0.27, 0.392, -0.1, 0], [0.15, 0, -0.31, -0.176, -0.12, Math.PI]].map(([w, X, Y, Z, rx, ry]) => put(T.signs.map(new PlaneGeometry(w, w / 8), sign), X, Y, Z, rx, ry)), T.schild).castShadow = false;
    // Kopf mit offenem Helm
    const head = new Group(), f = p.face; root.add(head); head.position.y = M.kopf; this.mesh(head, [orb(0.098, 0, 0.005, -0.012, 0, 0, 0, new Vector3(0.9, 1.12, 0.96)), orb(0.017, 0, -0.012, -0.108), ...both((s) => [orb(0.019, s * 0.087, -0.002, -0.002, 0, 0, 0, new Vector3(0.5, 1.1, 0.8))]), put(cylinder(0.05, 0.055, 0.09, n), 0, -0.12, 0.01)], T.paint(f.skin));
    const hairs = [orb(0.103, 0, 0.032, 0.014, 0, 0, 0, new Vector3(0.94, 1.02, 0.98)), ...both((s) => [put(capsule(0.0045, 0.026, 0), s * 0.034, 0.041, -0.0995, 0, s * 0.25, Math.PI / 2 - s * 0.08)])]; if (f.beard) hairs.push(orb(0.062, 0, -0.07, -0.05, 0, 0, 0, new Vector3(1.05, 0.72, 0.9))); this.mesh(head, hairs, T.paint(f.hair, 'stoff'));
    const eyes = new Group(); eyes.position.set(0, 0.016, -0.1); head.add(eyes); this.mesh(eyes, both((s) => [orb(0.0105, s * 0.034)]), T.rubber); this.mesh(head, [put(capsule(0.003, 0.03, 0), 0, -0.05, -0.1, 0, 0, Math.PI / 2)], T.rubber); if (f.glasses) this.mesh(head, [...both((s) => [band(0.022, 0.003, s * 0.034, 0.016, -0.112), put(capsule(0.002, 0.07, 0), s * 0.066, 0.02, -0.08, Math.PI / 2, 0, s * 0.45)]), fine(0.02, 0.004, 0.004, 0, 0.018, -0.114)], T.metal);
    // Helmschale mit Randwulst, Kamm, Kopfhörer, Naht und Visier
    const r = M.helm, H = 0.012; this.mesh(head, [put(new SphereGeometry(r, F ? 44 : 28, F ? 28 : 18, Math.PI * 1.5 + 0.98, Math.PI * 2 - 1.96), 0, H, H), ...both((s) => [put(ring(r, 0.0045, Math.PI, n), 0, H, H, 0, Math.PI / 2 - s * 0.98, -Math.PI / 2), put(lathe([[0, -0.006], [0.036, -0.006], [0.03, 0.006], [0, 0.006]], n, 0.002), s * 0.157, 0, 0.02, 0, 0, -s * Math.PI / 2)])], T.helm);
    this.mesh(head, [put(ring(0.161, 0.014, 1.9, F ? 80 : 48), 0, H, H, 0, Math.PI / 2, 1.05, new Vector3(1, 1, 2.2)), ...both((s) => [band(0.045, 0.012, s * 0.158, 0, 0.02, 0, Math.PI / 2)])], trim); this.mesh(head, [put(ring(0.152, 0.005, Math.PI * 2 - 2.2, F ? 64 : 36), 0, -0.04, 0.012, Math.PI / 2, 0, Math.PI * 1.5 + 1.1), ...both((s) => [fine(0.05, 0.02, 0.012, s * 0.06, -0.075, 0.145)])], T.metal); this.mesh(head, [put(new SphereGeometry(0.168, F ? 32 : 20, F ? 10 : 6, Math.PI * 1.5 - 1.05, 2.1, 0.32, 0.62), 0, H, H)], T.visor).castShadow = false;
    const arm = (s) => {
      const a = new Group(), e = new Group(), folds = (R0, ys) => ys.map((y) => band(R0, 0.0065, 0, y, 0, Math.PI / 2)); a.position.set(M.schulter[0] * s, M.schulter[1], 0); root.add(a); this.mesh(a, [cap(0.064, 0.2, 0, -0.14, 0)], T.suit); this.mesh(a, [band(0.067, 0.012, 0, -0.17, 0, Math.PI / 2)], trim); this.mesh(a, folds(0.0625, [-0.23]), T.rubber); e.position.y = -M.oberarm; a.add(e);
      this.mesh(e, [orb(0.066), cap(0.054, 0.18, 0, -0.12, 0)], T.suit); this.mesh(e, [put(lathe([[0.04, -0.017], [0.058, -0.017], [0.058, -0.004], [0.055, 0], [0.058, 0.004], [0.058, 0.017], [0.04, 0.017]], n, 0.002), 0, -M.unterarm, 0)], T.metal);
      const joint = (r0, l, ...at) => put(capsule(r0, l, 0), ...at), finger = (x, y, l) => [joint(0.0135, l * 0.5, x, y, -0.002, -0.05), joint(0.0125, l * 0.5, x, y - l * 0.78, 0.003, -0.24)]; this.mesh(e, [...folds(0.0555, [-0.054]), orb(0.052, 0, M.hand, 0, 0, 0, 0, new Vector3(0.9, 1.1, 0.6)), ...finger(0.03, -0.32, 0.034), ...finger(0.01, -0.326, 0.038), ...finger(-0.01, -0.325, 0.037), ...finger(-0.03, -0.317, 0.03), joint(0.014, 0.035, -0.045 * s, -0.285, -0.02, 0, 0, 0.6 * s)], T.rubber); return { a, e, s, p: [...RUHE], v: [0, 0, 0, 0] };
    };
    return { root, head, eyes, sign, r: arm(1), l: arm(-1), mind: new Mind(), p: [0, 0.1, 0, 0], v: [0, 0, 0, 0], blink: 2 + i, side: Math.sign(seat.x), back: seat.z > 0, phase: i * 2.1, name: p.name };
  }

  update(dt, s, shake) {
    const strain = Math.max(shake, s.gee > 3 ? 1 : 0);
    for (const m of this.members) {
      const state = m.mind.update(dt, strain), q = POSE[state]; m.phase += dt; const t = m.phase, tap = glide(m, 2, state === 'tippen' ? 1 : 0, ARM_TIME, dt) * wave(t * 9) * 0.07, flip = glide(m, 3, state === 'schalter' ? 1 : 0, ARM_TIME, dt) * wave(t * 3.4) ** 2 * 0.1;
      // Zum Spieler schaut, wer vorn sitzt, nach innen und hinten. Wer hinten sitzt, nach vorn.
      const goal = state === 'spieler' ? (m.back ? m.side * 0.5 : m.side * 1.5) : state === 'fenster' ? -m.side * q.yaw : q.yaw, yaw = glide(m, 0, goal + Math.sin(t * 0.5) * 0.05, HEAD_TIME, dt), nod = glide(m, 1, q.nod + Math.sin(t * 0.83) * 0.02, HEAD_TIME, dt); const w0 = m.turned ?? 1; m.head.rotation.set(-nod * w0, clamp(yaw, -1.5, 1.5), 0); // das Modell schaut nach +z, dort drehen x und z andersherum
      m.root.rotation.y = m.side * 0.16 + yaw * (m.back ? 0.06 : 0.36); m.root.position.y = -0.06 + Math.sin(t * 1.5) * 0.0025 + shake * Math.sin(t * 33) * 0.0025;
      if ((m.blink -= dt) < 0) m.blink = 2.4 + (t * 7.3) % 3; m.eyes.scale.y = m.blink < 0.16 ? 1 - 0.9 * wave(m.blink / 0.16 * Math.PI * 2) : 1;
      for (const a of [m.r, m.l]) { const w = a.s > 0 ? q.r : q.l; for (let i = 0; i < 4; i++) glide(a, i, w[i], ARM_TIME, dt); const v = a.p; a.a.rotation.set((v[0] + (a.s > 0 ? tap * 0.5 : flip)) * w0, 0, v[1] * a.s * w0); a.e.rotation.set((v[2] + (a.s > 0 ? tap : 0)) * w0, 0, -v[3] * a.s * w0); }
    }
  }
}
