// Das Cockpit: Raum, Licht, Kamera, Nachbearbeitung. Baut alles auf, zeichnet auf Zuruf ein Bild und räumt restlos ab.
// Einen eigenen Takt gibt es nicht: frame() wird vom gemeinsamen Takt des Spiels gerufen (main.js → FlightRoom → EgoMode).
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { P, FASE, FILM, LICHT3D, grading } from '../core/tokens.js';
import {
  ACESFilmicToneMapping, BackSide, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, EffectComposer, Group, HalfFloatType, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, OutputPass,
  PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, PointLight, Quaternion, Raycaster, RenderPass, RoundedBoxGeometry, Scene, SMAAPass, SphereGeometry, SRGBColorSpace, TorusGeometry, UnrealBloomPass, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget, mergeGeometries,
} from './vendor/three.js';
import { clamp, hash2, lerp, smooth } from '../core/util.js';
import { makeMaterials } from './textures.js';
import { Pace } from './pace.js';
import { Starfield, patch } from './starfield.js';
import { Motion } from './autopilot.js';
import { Crew } from './crew.js';
import { Screens, Hud } from './hud-display.js';

const RAD = Math.PI / 180, FOV = 70, LOOK = { yaw: 150 * RAD, up: 62 * RAD, down: 58 * RAD };
/** Ruheblick etwas nach unten, damit das Armaturenbrett ganz im Bild liegt */
const REST = -7.5 * RAD;
const tint = (hex, k) => new Color(hex).multiplyScalar(k), SPACE = new Color(P.see6), DUSK = new Color(P.rost4), PLASMA = new Color(P.rost4), SKYLIGHT = new Color(P.see5);
const wait = () => new Promise((r) => setTimeout(r, 0));

/** Sammelt alles, was dispose() braucht. child() legt eine Untergruppe an, free() gibt Einzelnes vorzeitig frei. */
export class Bin {
  constructor() { this.items = new Set(); }
  add(x) { this.items.add(x); return x; }
  child() { return this.add(new Bin()); }
  free(x) { if (this.items.delete(x)) x.dispose(); }
  dispose() { for (const x of this.items) x.dispose(); this.items.clear(); }
}

// ---------- Baukasten ----------
/** Texturkoordinaten in Metern, damit Tafeln und Riefen überall gleich groß sind */
function metric(g, scale) { const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i)); if (x > y && x > z) uv.setXY(i, p.getZ(i) * scale, p.getY(i) * scale); else if (y > z) uv.setXY(i, p.getX(i) * scale, p.getZ(i) * scale); else uv.setXY(i, p.getX(i) * scale, p.getY(i) * scale); } return g; }
class Kit {
  constructor() { this.parts = new Map(); this.m = new Matrix4(); this.q = new Quaternion(); this.a = new Vector3(); this.b = new Vector3(); this.x = new Vector3(); this.y = new Vector3(); this.z = new Vector3(); this.rivets = []; }
  put(mat, g, scale = 1.6) { const n = g.index ? g.toNonIndexed() : g; if (n !== g) g.dispose(); metric(n, scale); if (!this.parts.has(mat)) this.parts.set(mat, []); this.parts.get(mat).push(n); return this; }
  box(mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, r = FASE.bauteil) { const g = new RoundedBoxGeometry(w, h, d, FASE.segmente, Math.min(r, w / 2.1, h / 2.1, d / 2.1)); if (rz) g.rotateZ(rz); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); return this.put(mat, g.translate(x, y, z)); }
  /** Strebe von a nach b, mit Nieten auf der Innenseite */
  bar(mat, a, b, w, d, rivets = true) {
    this.a.set(...a); this.b.set(...b); const l = this.z.subVectors(this.b, this.a).length(); this.z.divideScalar(l); this.y.addVectors(this.a, this.b).multiplyScalar(-0.5); this.y.addScaledVector(this.z, -this.y.dot(this.z)).normalize(); this.x.crossVectors(this.y, this.z); this.m.makeBasis(this.x, this.y, this.z).setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); this.put(mat, new RoundedBoxGeometry(w, d, l + w * 0.7, FASE.segmente, FASE.bauteil).applyMatrix4(this.m), 2.2);
    if (rivets) for (let s = 0.07; s < l - 0.04; s += 0.23) for (const e of w > 0.05 ? [-1, 1] : [0]) this.rivets.push(new Vector3(...a).addScaledVector(this.z, s).addScaledVector(this.x, e * w * 0.3).addScaledVector(this.y, d / 2));
    return this;
  }
  /** Tafel aus vier Ecken gegen den Uhrzeigersinn, gesehen vom Innenraum */
  quad(mat, a, b, c, d, scale = 1) { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([...a, ...b, ...c, ...a, ...c, ...d]), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(12), 2)); g.computeVertexNormals(); return this.put(mat, g, scale); }
  tube(mat, r, points) { for (let i = 1; i < points.length; i++) { this.a.set(...points[i - 1]); this.b.set(...points[i]); const l = this.z.subVectors(this.b, this.a).length(); this.q.setFromUnitVectors(this.y.set(0, 1, 0), this.z.divideScalar(l)); this.put(mat, new CylinderGeometry(r, r, l, 14).applyQuaternion(this.q).translate((points[i][0] + points[i - 1][0]) / 2, (points[i][1] + points[i - 1][1]) / 2, (points[i][2] + points[i - 1][2]) / 2)); this.put(mat, new SphereGeometry(r * 1.35, 14, 10).translate(...points[i])); } return this; }
  /** Je Werkstoff ein einziges Netz, das hält die Zahl der Zeichenaufrufe klein */
  finish(bin, mats, group) { for (const [k, l] of this.parts) { const g = bin.add(mergeGeometries(l)); for (const x of l) x.dispose(); const m = new Mesh(g, mats[k]); m.castShadow = k !== 'glass'; m.receiveShadow = true; if (k === 'glass') m.renderOrder = 12; group.add(m); } }
}
/** Eckpunkte der Kanzel, rechte Seite. Links entsteht durch Spiegeln. */
const A = [0.62, -0.34, -1.8], B = [0.56, 0.62, -1.62], C = [1.3, -0.3, -1.15], D = [1.12, 0.72, -0.95], E = [0.46, 1.02, -0.7], F = [1, 0.98, -0.35], G = [1.4, -0.25, 0.15], H = [1.16, 0.8, 0.15];
const mir = (p) => [-p[0], p[1], p[2]], TILT = Math.atan2(0.23, 0.44);

export class Cockpit {
  constructor(layer, bridge, { quality = 'hoch', calm = false, onLost, leave }) {
    this.layer = layer; this.bridge = bridge; this.bin = new Bin(); this.calm = calm; this.dead = false; this.tier = { hoch: 0, mittel: 1, niedrig: 2 }[quality] ?? 0; this.rich = this.tier < 2; this.leave = leave; this.onLost = onLost; this.pace = new Pace(this.tier); this.age = 0; this.shadowT = 0; this.rayT = 0; this.lamps = 0;
    this.look = { yaw: 0, pitch: 0, wantYaw: 0, wantPitch: 0, fov: FOV, wantFov: FOV, idle: 9 }; this.sunView = new Vector3(0, 0, 1); this.lastSun = new Vector3(); this.mouse = new Vector2(9, 9); this.offs = [];
  }

  /** Aufbau in Etappen. Zwischen den Etappen läuft die 2D-Ansicht weiter, darum gibt es keinen langen Stillstand. */
  async build() {
    const canvas = this.canvas = document.createElement('canvas'); canvas.className = 'egobild'; canvas.setAttribute('aria-label', 'Blick aus dem Cockpit'); this.layer.append(canvas);
    const R = this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false }); R.outputColorSpace = SRGBColorSpace; R.toneMapping = ACESFilmicToneMapping; R.toneMappingExposure = LICHT3D.belichtung; R.shadowMap.enabled = this.tier === 0; R.shadowMap.type = PCFShadowMap; R.shadowMap.autoUpdate = false; R.info.autoReset = false; this.listen(canvas, 'webglcontextlost', (e) => { e.preventDefault(); if (!this.dead) this.onLost(); });
    this.scene = new Scene(); this.camera = new PerspectiveCamera(FOV, 1.6, 0.03, 3000); this.camera.rotation.order = 'YXZ'; this.scene.add(this.camera); const fine = R.capabilities.getMaxAnisotropy(), steps = [() => { this.mats = makeMaterials(this.bin, fine); }, () => { this.sky = new Starfield(R, this.bin, { rich: this.rich, anisotropy: fine }); this.scene.add(this.sky.build()); }, () => { this.motion = new Motion(this.bin, this.calm); this.motion.podMeshes(this.mats.hull); this.scene.add(this.motion.outside); this.buildRoom(); }, () => { this.screens = new Screens(this.bin, this.bridge, fine); this.buildDash(); }, () => { this.crew = new Crew(this.bin, this.mats, fine); this.scene.add(this.crew.group); this.crew.sync(this.bridge.state); }, () => this.buildLight(), () => this.buildComposer()];
    for (const s of steps) { s(); await wait(); if (this.dead) return; }
    this.hud = new Hud(this.layer, this.bridge, this.leave, /[?&]debug\b/.test(location.search)); this.bindInput(); const s = this.bridge.read(); this.motion.update(0.016, s); this.sky.update(0.016, s, this.motion.view); await this.renderer.compileAsync(this.scene, this.camera); if (!this.dead) this.resize();
  }

  // ---------- Raum ----------
  buildRoom() {
    const k = new Kit(), g = this.room = new Group(); this.scene.add(g); const both = (fn) => { fn((p) => p, 1); fn(mir, -1); };
    // Fensterrahmen: außen kräftige Holme, vorn das schlanke Fensterkreuz
    k.bar('frame', mir(A), A, 0.075, 0.06).bar('frame', mir(B), B, 0.07, 0.06).bar('frame', mir(E), E, 0.08, 0.07); k.bar('frame', [0, A[1], A[2]], [0, B[1], B[2]], 0.02, 0.045, false).bar('frame', [-0.58, 0.28, -1.685], [0.58, 0.28, -1.685], 0.02, 0.045, false);
    both((m) => { for (const [a, b, w] of [[A, B, 0.07], [A, C, 0.075], [B, D, 0.07], [C, D, 0.075], [B, E, 0.065], [D, F, 0.07], [C, G, 0.075], [D, H, 0.07], [G, H, 0.085], [E, F, 0.07]]) k.bar('frame', m(a), m(b), w, 0.06); k.quad('glass', m(A), m(C), m(D), m(B)).quad('glass', m(C), m(G), m(H), m(D)); });
    k.quad('glass', mir(A), A, B, mir(B)).quad('glass', mir(B), B, E, mir(E));
    // Hülle: Brüstung, Wände, Decke, Boden, Schott
    const z = 1.45, y = -1.2; k.quad('dark', [-0.62, y, -1.72], [0.62, y, -1.72], A, mir(A)).quad('hull', [-0.46, 1.02, -0.7], [0.46, 1.02, -0.7], [0.46, 1.02, z], [-0.46, 1.02, z]).quad('deck', [-1.42, y, z], [1.42, y, z], [1.42, y, -1.75], [-1.42, y, -1.75], 1.1).quad('hull', [1.42, y, z], [-1.42, y, z], [-1.42, 1.02, z], [1.42, 1.02, z]);
    both((m) => { k.quad('hull', m([0.62, y, -1.72]), m([1.3, y, -1.1]), m(C), m(A)).quad('hull', m([1.3, y, -1.1]), m([1.4, y, 0.15]), m(G), m(C)).quad('hull', m([1.4, y, 0.15]), m([1.4, y, z]), m([1.4, -0.25, z]), m(G)).quad('teal', m(G), m([1.4, -0.25, z]), m([1.16, 0.8, z]), m(H)).quad('hull', m(H), m([1.16, 0.8, z]), m([1, 0.98, z]), m(F)).quad('hull', m(D), m(H), m(F), m(F)).quad('hull', m(F), m([1, 0.98, z]), m([0.46, 1.02, z]), m(E)).quad('hull', m(B), m(D), m(F), m(E)); });
    // Einbauten: Rohre, Griffe, Luke, Deckenpult, Staufächer
    both((m, s) => { k.tube('brass', 0.013, [m([1.34, -0.42, 1.4]), m([1.34, -0.42, 0.2]), m([1.24, -0.42, -1.0])]).tube('metal', 0.018, [m([1.33, -0.52, 1.4]), m([1.33, -0.52, 0.2]), m([1.22, -0.52, -1.0])]).tube('orange', 0.012, [m([1.24, 0.2, 0.3]), m([1.19, 0.24, 0.36]), m([1.19, 0.24, 0.62]), m([1.24, 0.2, 0.68])]); k.box('orange', 0.16, 0.26, 0.2, s * 1.24, 0.12, 1.0).box('hull', 0.14, 0.2, 0.16, s * 1.25, 0.1, 1.24); k.box('dark', 0.22, 0.5, 1.3, s * 1.27, -0.92, 0.75).box('metal', 0.03, 0.03, 1.2, s * 1.15, -0.72, 0.75); });
    k.put('metal', new TorusGeometry(0.46, 0.045, 10, 36).translate(0, -0.12, z - 0.03)).put('teal', new CylinderGeometry(0.44, 0.44, 0.05, 32).rotateX(Math.PI / 2).translate(0, -0.12, z - 0.03)).put('brass', new TorusGeometry(0.13, 0.014, 8, 24).translate(0, -0.12, z - 0.11)).box('brass', 0.24, 0.02, 0.02, 0, -0.12, z - 0.11).box('brass', 0.02, 0.24, 0.02, 0, -0.12, z - 0.11);
    k.box('dark', 0.74, 0.06, 0.62, 0, 0.97, -0.28, 0.1).box('metal', 0.78, 0.02, 0.03, 0, 0.955, 0.04);
    k.finish(this.bin, this.mats, g); this.mats.glass.side = DoubleSide; for (const n of ['hull', 'teal', 'dark', 'deck']) this.mats[n].side = DoubleSide; this.rivets(k.rivets, g);
  }
  rivets(list, g) { const m = this.bin.add(new InstancedMesh(this.bin.add(new SphereGeometry(0.0062, 10, 6)), this.mats.metal, list.length)), x = new Matrix4(); list.forEach((p, i) => m.setMatrixAt(i, x.makeTranslation(p.x, p.y, p.z))); g.add(m); }

  // ---------- Armaturen ----------
  buildDash() {
    const k = new Kit(), g = new Group(); this.scene.add(g); const face = (x, v, lift = 0) => [x, -0.3 - v * Math.cos(TILT) + lift * Math.sin(TILT), -1.15 + v * Math.sin(TILT) + lift * Math.cos(TILT)];
    // Pultkörper: Blendschutz oben, schräge Front, Sockel
    k.quad('dark', [-0.66, -0.285, -1.13], [0.66, -0.285, -1.13], [0.62, -0.35, -1.74], [-0.62, -0.35, -1.74]).box('rubber', 1.36, 0.03, 0.05, 0, -0.288, -1.12, 0, 0, 0, 0.014).quad('teal', [-0.66, -0.74, -0.92], [0.66, -0.74, -0.92], [0.66, -0.3, -1.15], [-0.66, -0.3, -1.15]).quad('dark', [-0.66, -1.2, -1.0], [0.66, -1.2, -1.0], [0.66, -0.74, -0.92], [-0.66, -0.74, -0.92]);
    for (const s of [-1, 1]) { const q = [[s * 0.66, -1.2, -1.0], [s * 0.66, -0.74, -0.92], [s * 0.66, -0.3, -1.15], [s * 0.62, -0.35, -1.74]]; k.quad('teal', q[0], q[1], q[2], q[3]); }
    // Kantenschutz, wo zwei Flächen des Pults aufeinandertreffen
    for (const s of [-1, 1]) k.bar('frame', [s * 0.66, -0.74, -0.92], [s * 0.66, -0.3, -1.15], 0.022, 0.022, false).bar('frame', [s * 0.66, -1.2, -1.0], [s * 0.66, -0.74, -0.92], 0.022, 0.022, false); k.bar('frame', [-0.66, -0.74, -0.92], [0.66, -0.74, -0.92], 0.022, 0.022, false);
    const frame = (x, v, w, h) => { for (const [dx, dv, a, b] of [[0, -h / 2 - 0.012, w + 0.05, 0.024], [0, h / 2 + 0.012, w + 0.05, 0.024], [-w / 2 - 0.012, 0, 0.024, h], [w / 2 + 0.012, 0, 0.024, h]]) { const p = face(x + dx, v + dv, 0.008); k.box('frame', a, b, 0.022, ...p, -TILT, 0, 0, FASE.fein); } }; frame(0, 0.24, 0.7, 0.4375); frame(-0.515, 0.13, 0.244, 0.183); frame(0.515, 0.13, 0.244, 0.183);
    // Plätze der Besatzung vorn: Seitenpulte mit eigenem Bildschirm
    for (const s of [-1, 1]) k.box('teal', 0.52, 0.08, 0.36, s * 1.02, -0.58, -1.5, 0.35, -s * 0.5).box('dark', 0.46, 0.6, 0.24, s * 1.02, -0.9, -1.5, 0, -s * 0.5).box('frame', 0.25, 0.18, 0.03, s * 1.03, -0.43, -1.58, -0.3, -s * 0.5);
    // Eigene Armlehnen mit Schubhebel und Steuerknüppel
    for (const s of [-1, 1]) k.box('dark', 0.13, 0.07, 0.5, s * 0.36, -0.68, -0.42).box('seat', 0.115, 0.03, 0.3, s * 0.36, -0.632, -0.3).box('frame', 0.05, 0.5, 0.06, s * 0.36, -0.95, -0.35); k.box('seat', 0.52, 0.1, 0.5, 0, -0.86, 0.05).box('seat', 0.5, 0.85, 0.1, 0, -0.42, 0.36, -0.1).box('metal', 0.09, 0.012, 0.16, -0.36, -0.64, -0.6);
    k.finish(this.bin, this.mats, g);
    const place = (m, x, v) => { m.position.set(...face(x, v, 0.012)); m.rotation.x = -TILT; g.add(m); return m; }; this.display = place(this.screens.mesh('chart', 0.7, 0.4375), 0, 0.24); this.display.userData.act = 'autopilot'; place(this.screens.mesh('left', 0.244, 0.183), -0.515, 0.13); place(this.screens.mesh('right', 0.244, 0.183), 0.515, 0.13); for (const s of [-1, 1]) { const m = this.screens.mesh('wing', 0.22, 0.15); m.position.set(s * 1.024, -0.425, -1.56); m.rotation.set(-0.3, -s * 0.5, 0, 'YXZ'); g.add(m); }
    // Großer roter Knopf: nächster Schritt der Rakete
    const red = this.stageMat = this.bin.add(this.mats.shell.clone()); red.color.set(P.rot3); red.emissive.set(P.rot3); red.emissiveIntensity = 0.25; const knob = this.knob = new Mesh(this.bin.add(new CylinderGeometry(0.034, 0.038, 0.026, 24)), red), kp = face(0.515, 0.33, 0.014); knob.position.set(...kp); knob.rotation.x = Math.PI / 2 - TILT; knob.userData.act = 'stage'; const seat = new Mesh(this.bin.add(new TorusGeometry(0.046, 0.008, 8, 28)), this.mats.brass); seat.position.copy(knob.position); seat.rotation.x = -TILT; g.add(knob, seat);
    // Schubhebel und Knüppel mit den eigenen Handschuhen
    const hand = (parent, s) => { const palm = new Mesh(this.bin.add(new SphereGeometry(0.046, 14, 10)), this.mats.rubber); palm.scale.set(1, 0.72, 1.2); const arm = new Mesh(this.bin.add(new CylinderGeometry(0.046, 0.062, 0.34, 14)), this.mats.suit); arm.rotation.set(1.42, 0, -s * 0.12); arm.position.set(s * 0.02, -0.022, 0.2); const cuff = new Mesh(this.bin.add(new TorusGeometry(0.05, 0.01, 8, 20)), this.mats.orange); cuff.position.set(0, -0.008, 0.05); parent.add(palm, arm, cuff); for (let i = 0; i < 4; i++) { const f = new Mesh(this.fingerGeo ??= this.bin.add(new CylinderGeometry(0.0125, 0.0115, 0.062, 8)), this.mats.rubber); f.position.set((i - 1.5) * 0.023, -0.012, -0.052); f.rotation.x = 1.0; parent.add(f); } };
    const pivot = (x) => { const p = new Group(); p.position.set(x, -0.645, -0.6); g.add(p); const rod = new Mesh(this.bin.add(new CylinderGeometry(0.009, 0.011, 0.12, 10)), this.mats.metal); rod.position.y = 0.06; const grip = new Group(); grip.position.y = 0.135; const top = new Mesh(this.bin.add(new RoundedBoxGeometry(0.075, 0.034, 0.034, 2, 0.012)), this.mats.orange); grip.add(top); p.add(rod, grip); return { p, grip }; }; this.lever = pivot(-0.36); this.stick = pivot(0.36); for (const [q, s] of [[this.lever, -1], [this.stick, 1]]) { const a = new Group(); a.position.y = 0.024; hand(a, s); q.grip.add(a); }
    this.buildLamps(g, face); this.targets = [this.display, knob]; this.buildSwitches(g, face);
  }
  /** Meldelampen als ein einziges Instanznetz. Jede hat eine Aufgabe: Balken für Treibstoff, Schub, Hitze und Luft, Merker für den Flug, dazu die Sicherungen an der Decke. */
  buildLamps(g, face) {
    const spots = [], add = (rule, x, y, z, rx, ry) => { spots.push([x, y, z, rx, ry]); this.rules.push(rule); }, bar = (value, kind, c) => (s) => (value(s) * 7 > c + 0.3 ? kind(s) : 0); this.rules = [];
    const rows = [[(s) => s.fuel, (s) => (s.fuel < 0.15 ? 4 : 2)], [(s) => s.throttle, () => 3], [(s) => s.hot, (s) => (s.hot > 0.7 ? 4 : 3)], [(s) => s.air, () => 1]]; rows.forEach(([value, kind], r) => { for (let c = 0; c < 7; c++) add(bar(value, kind, c), ...face(-0.515 + (c - 3) * 0.034, 0.27 + r * 0.032, 0.006), -TILT, 0); });
    const flags = [(s) => s.auto.on && 2, (s) => s.landed && 2, (s) => s.thrust > 0 && 3, (s) => s.gee > 3 && 4, (s) => s.route.count > 0 && 1, (s) => s.air > 0.02 && 1, (s) => s.hot > 0.25 && 3, (s) => s.fuel < 0.15 && 4]; for (let r = 0; r < 4; r++) for (const c of [0, 1, 5, 6]) { const f = flags[r + (c > 2 ? 4 : 0)]; add((s) => f(s) || 0, ...face(0.515 + (c - 3) * 0.034, 0.27 + r * 0.032, 0.006), -TILT, 0); }
    for (const s of [-1, 1]) for (let c = 0; c < 8; c++) for (let r = 0; r < 2; r++) add(r ? (q) => (q.throttle * 8 > c + 0.3 ? 3 : 0) : (q) => (q.fuel * 8 > c + 0.3 ? 2 : 0), s * (1.02 + (r - 0.5) * 0.025) + (c - 3.5) * 0.0396, -0.533 - (r - 0.5) * 0.018, -1.47 + (r - 0.5) * 0.06 + s * (c - 3.5) * 0.0216, -1.2, -s * 0.5);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) { const on = hash2(r * 9 + c, 9) < 0.6 ? 5 : 0; add(() => on, (c - 4) * 0.072, 0.934 - (r - 2) * 0.009, -0.28 + (r - 2) * 0.09, 1.67, 0); }
    // aus, Hellpetrol, Grün, Bernstein, Rot, gedämpftes Grün. Über 1 glimmt eine Lampe im Bloom.
    this.ledPalette = [tint(P.stahl2, 0.5), tint(P.petrol5, 1.2), tint(P.moos4, 1.3), tint(P.gold3, 1.7), tint(P.rot3, 2.4), tint(P.moos4, 0.5)]; this.ledKind = new Int8Array(spots.length).fill(-1);
    const m = this.leds = this.bin.add(new InstancedMesh(this.bin.add(new RoundedBoxGeometry(0.02, 0.013, 0.008, FASE.segmente, 0.003)), this.bin.add(new MeshBasicMaterial({ color: P.creme })), spots.length)), o = new Group(); spots.forEach(([x, y, z, rx, ry], i) => { o.position.set(x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); this.light(this.bridge.state); g.add(m);
  }
  /** Schaltet nur Lampen um, deren Zustand sich geändert hat */
  light(s) { let n = 0; for (let i = 0; i < this.rules.length; i++) { const k = this.rules[i](s); if (k !== this.ledKind[i]) { this.ledKind[i] = k; this.leds.setColorAt(i, this.ledPalette[k]); n++; } } if (n) this.leds.instanceColor.needsUpdate = true; }
  buildSwitches(g, face) { const l = []; for (let c = 0; c < 12; c++) l.push([...face((c < 6 ? -0.64 : 0.4) + (c % 6) * 0.046, 0.44, 0.012), -TILT]); for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) l.push([(c - 3.5) * 0.072, 0.93 - (r - 1.5) * 0.009, -0.28 + (r - 1.5) * 0.09, 1.67]); const m = this.bin.add(new InstancedMesh(this.bin.add(new CylinderGeometry(0.0035, 0.005, 0.03, 12)), this.mats.shell, l.length)), o = new Group(); l.forEach(([x, y, z, rx], i) => { o.position.set(x, y, z); o.rotation.set(rx + (hash2(i, 5) > 0.5 ? 0.45 : -0.45) + Math.PI / 2, 0, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); g.add(m); }

  // ---------- Licht ----------
  buildLight() {
    // Umgebungslicht aus einer kleinen Kulisse: dunkler Raum, blasser Schein vom Fenster, warme Armaturen
    const env = new Scene(), pm = new PMREMGenerator(this.renderer), bin = new Bin(), wall = (c, w, h, x, y, z) => { const m = new Mesh(bin.add(new PlaneGeometry(w, h)), bin.add(new MeshBasicMaterial({ color: c, side: DoubleSide }))); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); }; const back = new Mesh(bin.add(new SphereGeometry(20, 16, 12)), bin.add(new MeshBasicMaterial({ color: tint(P.see2, 0.8), side: BackSide }))); env.add(back); wall(tint(P.see6, 2), 9, 5, 0, 3, -11); wall(tint(P.see5, 1.2), 4, 6, 11, 1, -4); wall(tint(P.see5, 1.2), 4, 6, -11, 1, -4); wall(tint(P.gold3, 1), 6, 1, 0, -6, -5); wall(tint(P.stahl4, 0.8), 5, 5, 0, 10, 4);
    this.envRT = this.bin.add(pm.fromScene(env, 0.03)); this.scene.environment = this.envRT.texture; this.scene.environmentIntensity = LICHT3D.umgebung; pm.dispose(); bin.dispose();
    const sun = this.sun = new DirectionalLight(P.creme, LICHT3D.sonne); sun.castShadow = this.tier === 0; const c = sun.shadow.camera; c.left = c.bottom = -2.4; c.right = c.top = 2.4; c.near = 1; c.far = 11; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.012; sun.shadow.radius = 2.5; sun.target.position.set(0, -0.2, -0.5); this.scene.add(sun, sun.target); this.bin.add(sun);
    this.shine = new HemisphereLight(P.see5, P.schiefer, 0.3); this.dashLight = new PointLight(P.gold4, LICHT3D.instrumente, 3.6, 2); this.dashLight.position.set(0, -0.12, -0.62); this.scene.add(this.shine, this.dashLight);
  }
  buildComposer() { const rt = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: this.tier === 0 ? 4 : this.tier === 1 ? 2 : 0 }), c = this.composer = this.bin.add(new EffectComposer(this.renderer, rt)); this.pass = new RenderPass(this.scene, this.camera); this.bloom = this.bin.add(new UnrealBloomPass(new Vector2(4, 4), FILM.bloom, FILM.bloomRadius, FILM.bloomSchwelle)); const hp = this.bloom.materialHighPassFilter; hp.fragmentShader = patch(hp.fragmentShader, '65504.0', '2.2'); // Sonnenglanz auf Metall ist hundertmal heller als alles andere und überstrahlte sonst das halbe Fenster
    this.output = this.bin.add(new OutputPass()); this.output.material.fragmentShader = patch(this.output.material.fragmentShader, 'gl_FragColor = texture2D( tDiffuse, vUv );', 'gl_FragColor = vec4( texture2D( tDiffuse, vUv ).rgb, 1. );'); // im Alpha steht die Himmelsmaske, sie darf nicht auf die Seite durchscheinen
    this.output.material.fragmentShader = patch(patch(this.output.material.fragmentShader, 'void main() {', `${grading}\nvoid main() {`), 'gl_FragColor = sRGBTransferOETF( gl_FragColor );', 'gl_FragColor = sRGBTransferOETF( gl_FragColor ); gl_FragColor.rgb = grading( gl_FragColor.rgb, vUv );'); // dieselbe Farbgebung wie in der 2D-Ansicht
    this.smaa = this.bin.add(new SMAAPass()); this.smaa.enabled = this.bloom.enabled = this.tier < 2; c.addPass(this.pass); c.addPass(this.bloom); c.addPass(this.smaa); c.addPass(this.output); this.watch = new ResizeObserver(() => this.resize()); this.watch.observe(this.layer); }
  /** Stufen: 0 alles, 1 ohne Schatten, 2 ohne Bloom und SMAA, mit weniger Bildpunkten, 3 halbe Auflösung */
  get ratio() { return Math.min(devicePixelRatio || 1, [2, 1.5, 1, 0.6][this.tier]); }
  resize() { if (this.dead || !this.composer) return; const w = this.layer.clientWidth, h = this.layer.clientHeight; if (!w || !h) return; this.w = w; this.h = h; this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false); this.composer.setPixelRatio(this.ratio); this.composer.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  /** Wird das Bild zäh, fällt eine Stufe weg. Gemessen wird echte Zeit, denn dt ist im Spiel nach oben begrenzt. */
  ease(now = performance.now()) {
    const step = this.pace.step((now - (this.prev ?? now)) / 1000, this.tier); this.prev = now; if (step === this.tier) return;
    this.tier = step; this.sun.castShadow = this.renderer.shadowMap.enabled && step === 0; this.bloom.enabled = this.smaa.enabled = step < 2; this.shadowT = 9; this.resize();
  }

  // ---------- Maus ----------
  listen(el, type, fn, o) { el.addEventListener(type, fn, o); this.offs.push(() => el.removeEventListener(type, fn, o)); }
  bindInput() {
    const c = this.canvas, L = this.look, ray = this.ray = new Raycaster(); ray.far = 4; this.hits = []; let down = null, moved = 0; const locked = () => document.pointerLockElement === c, at = (e) => { if (locked()) this.mouse.set(0, 0); else { const r = c.getBoundingClientRect(); this.px = e.clientX - r.left; this.py = e.clientY - r.top; this.mouse.set(this.px / r.width * 2 - 1, 1 - this.py / r.height * 2); } }, turn = (dx, dy) => { const k = 0.0032 * L.fov / FOV; L.wantYaw = clamp(L.wantYaw + dx * k, -LOOK.yaw, LOOK.yaw); L.wantPitch = clamp(L.wantPitch + dy * k, -LOOK.down, LOOK.up); L.idle = 0; };
    this.listen(c, 'pointerdown', (e) => { at(e); down = { x: e.clientX, y: e.clientY }; moved = 0; if (!locked()) try { c.setPointerCapture(e.pointerId); } catch { /* egal */ } }); this.listen(c, 'pointermove', (e) => { at(e); if (locked()) turn(-e.movementX, -e.movementY); else if (down) { const dx = e.clientX - down.x, dy = e.clientY - down.y; moved += Math.abs(dx) + Math.abs(dy); down.x = e.clientX; down.y = e.clientY; if (moved > 5) turn(dx, dy); } this.near = true; });
    this.listen(c, 'pointerup', (e) => { at(e); if (down && moved <= 5 && !e.button) { const a = this.aim(); if (a === 'autopilot') this.bridge.toggleAutopilot(); else if (a === 'stage') { this.press = 1; this.bridge.stage(); } } down = null; }); this.listen(c, 'pointercancel', () => { down = null; }); this.listen(c, 'pointerleave', () => { this.near = false; this.mouse.set(9, 9); this.hud.hint(null); }); this.listen(c, 'dblclick', () => { if (this.aim()) return; if (locked()) document.exitPointerLock(); else c.requestPointerLock?.()?.catch?.(() => {}); }); this.listen(document, 'pointerlockchange', () => { this.hud.cross.hidden = !locked(); }); this.listen(c, 'wheel', (e) => { e.preventDefault(); L.wantFov = clamp(L.wantFov * Math.exp(e.deltaY * 0.0011), 26, FOV); }, { passive: false });
  }
  aim() { if (Math.abs(this.mouse.x) > 1 || Math.abs(this.mouse.y) > 1) return null; this.ray.setFromCamera(this.mouse, this.camera); this.hits.length = 0; this.ray.intersectObjects(this.targets, false, this.hits); return this.hits[0]?.object.userData.act ?? null; }
  /** Blick: Ziehen dreht den Kopf, die Mausposition lehnt ihn leicht mit. Fliegt KONRAD, kehrt der Blick nach einer Weile zur Route zurück. */
  steer(dt, s) {
    const L = this.look, k = 1 - Math.exp(-dt * 7); L.idle += dt; if (s.auto.on && L.idle > 6 && document.pointerLockElement !== this.canvas) { const b = Math.exp(-dt * 0.9); L.wantYaw *= b; L.wantPitch *= b; } const lean = this.near && document.pointerLockElement !== this.canvas ? 1 : 0, mx = lean ? this.mouse.x : 0, my = lean ? this.mouse.y : 0; L.yaw += (L.wantYaw - mx * 7 * RAD - L.yaw) * k; L.pitch += (L.wantPitch + my * 5 * RAD - L.pitch) * k; L.fov += (L.wantFov - L.fov) * k; const w = this.motion.sway, c = this.camera; c.position.set(w.x, w.y, 0); c.rotation.set(L.pitch + REST + w.pitch, L.yaw + w.yaw, w.roll); if (Math.abs(c.fov - L.fov) > 0.01) { c.fov = L.fov; c.updateProjectionMatrix(); }
  }

  // ---------- Bild ----------
  frame(dt) {
    if (this.dead || !this.hud) return; this.age += dt; const s = this.bridge.state, M = this.motion; this.ease(); M.update(dt, s); this.sky.space.quaternion.copy(M.space); this.sky.space.updateMatrixWorld(); this.sky.update(dt, s, M.view); if (this.crew.sync(s)) this.shadowT = 9; this.crew.update(dt, s, this.calm ? 0 : M.shake); this.screens.update(dt); this.steer(dt, s); this.lightUp(dt, s); this.controls(dt, s);
    if ((this.rayT += dt) > 0.12) { this.rayT = 0; if (this.near) { const a = this.aim(); this.canvas.style.cursor = a ? 'pointer' : 'grab'; this.hud.hint(a === 'autopilot' ? (s.auto.on ? 'Klick: selbst fliegen' : 'Klick: Autopilot einschalten') : a === 'stage' ? `Klick: ${s.next}` : null, this.px, this.py); } }
    this.camera.updateMatrixWorld(); this.renderer.info.reset(); this.composer.render(dt); const i = this.renderer.info.render; this.hud.update(dt, { calls: i.calls, tris: i.triangles, tier: this.tier + 1 });
  }
  lightUp(dt, s) {
    const S = this.sky, v = this.sunView.copy(S.sun).applyQuaternion(this.motion.space); this.sun.position.copy(v).multiplyScalar(6).add(this.sun.target.position); this.sun.intensity = LICHT3D.sonne * S.sunOpen * lerp(1, 0.62, s.air); this.sun.color.copy(SPACE).lerp(DUSK, S.sunWarm); const up = this.motion.view.up, lit = smooth(-0.1, 0.5, S.sun.x * up.x + S.sun.y * up.y), close = clamp(s.body.R / Math.max(s.r, 1), 0, 1) ** 2; this.shine.intensity = LICHT3D.fuellung + lit * close * LICHT3D.planet * (1 + s.air * 0.7); this.dashLight.intensity = LICHT3D.instrumente * (1 - lit * 0.4); if (this.sky.plasma > 0.02) { this.shine.intensity += this.sky.plasma * 1.6; this.shine.color.copy(PLASMA); } else this.shine.color.copy(SKYLIGHT);
    if (this.sun.castShadow && ((this.shadowT += dt) > 0.1)) { this.shadowT = 0; this.renderer.shadowMap.needsUpdate = true; }
  }
  controls(dt, s) {
    const k = 1 - Math.exp(-dt * 8); this.lever.p.rotation.x += (lerp(0.42, -0.5, s.throttle) - this.lever.p.rotation.x) * k; this.stick.p.rotation.z += (-clamp(s.turn, -1, 1) * 0.3 - this.stick.p.rotation.z) * k; this.press = Math.max(0, (this.press ?? 0) - dt * 4); this.knob.scale.y = 1 - this.press * 0.45; this.stageMat.emissiveIntensity = s.next === 'Fertig' ? 0.02 : 0.35 + 0.3 * Math.sin(this.age * 4);
    if ((this.lamps += dt) > 0.2) { this.lamps = 0; this.light(s); }
  }

  // ---------- Abbau ----------
  /** Gibt Geometrien, Materialien, Texturen, Renderziele und schließlich den ganzen WebGL-Kontext frei. */
  dispose() {
    if (this.dead) return; this.dead = true; for (const o of this.offs) o(); this.offs.length = 0; this.watch?.disconnect(); if (document.pointerLockElement === this.canvas) document.exitPointerLock(); this.hud?.destroy(); this.scene?.traverse((o) => { if (o.isMesh || o.isPoints || o.isSprite) { o.geometry?.dispose(); } }); if (this.scene) { this.scene.environment = null; this.scene.clear(); } const R = this.renderer; if (R && this.mats) { // Three.js legt für Standardmaterialien eine eigene Nachschlagetabelle an, die sonst liegen bliebe
      R.properties.get(this.mats.hull).uniforms?.dfgLUT?.value?.dispose(); }
    this.bin.dispose(); if (R) { R.renderLists?.dispose(); Cockpit.leftover = { ...R.info.memory }; R.dispose(); R.forceContextLoss(); } this.canvas?.remove(); this.composer = this.renderer = this.scene = null;
  }
}
