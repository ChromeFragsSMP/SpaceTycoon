// Das Cockpit: Raum, Licht, Kamera, Nachbearbeitung. Baut alles auf, zeichnet auf Zuruf ein Bild und räumt restlos ab.
// Einen eigenen Takt gibt es nicht: frame() wird vom gemeinsamen Takt des Spiels gerufen (main.js → FlightRoom → EgoMode).
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { P, FILM, LICHT3D, grading } from '../core/tokens.js';
import {
  ACESFilmicToneMapping, BackSide, BufferAttribute, BufferGeometry, Color, DirectionalLight, DoubleSide, EffectComposer, FrontSide, Group, HalfFloatType, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, OutputPass,
  PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, PointLight, Quaternion, Raycaster, RenderPass, Scene, SMAAPass, SphereGeometry, SRGBColorSpace, UnrealBloomPass, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget,
} from './vendor/three.js';
import { clamp, hash2, lerp, smooth } from '../core/util.js';
import { jetzt } from '../core/takt.js';
import { Bin, Kit, ball, bezel, box, capsule, cylinder, lathe, put, ring, slots, weld } from './kit.js';
import { makeMaterials } from './textures.js';
import { Pace, lens } from './pace.js';
import { Starfield, patch } from './starfield.js';
import { Motion } from './autopilot.js';
import { Crew } from './crew.js';
import { Screens, Hud } from './hud-display.js';
import { einNetz, zweiSeiten } from './einnetz.js';
import { Modelle, SPIEL } from '../render/modelle.js';
import { aktiv } from '../render/atelier.js';

/** Tastpunkte einer Fingerkuppe in Bildpunkten */
const TIP = [[0, 0], [0, 18], [0, -18], [18, 0], [-18, 0]];
const RAD = Math.PI / 180, FOV = 70, LOOK = { yaw: 150 * RAD, up: 62 * RAD, down: 58 * RAD };
/** Ruheblick etwas nach unten, damit das Armaturenbrett ganz im Bild liegt */
const REST = -7.5 * RAD;
const tint = (hex, k) => new Color(hex).multiplyScalar(k), SPACE = new Color(P.see6), DUSK = new Color(P.rost4), PLASMA = new Color(P.rost4), SKYLIGHT = new Color(P.see5);
const wait = () => new Promise((r) => setTimeout(r, 0));
/** So lange darf das Laden der Modelle dauern, danach entsteht der Raum aus den eingebauten Netzen */
const GEDULD = 20000;

/** Eckpunkte der Kanzel, rechte Seite. Links entsteht durch Spiegeln. */
const A = [0.62, -0.34, -1.8], B = [0.56, 0.62, -1.62], C = [1.3, -0.3, -1.15], D = [1.12, 0.72, -0.95], E = [0.46, 1.02, -0.7], F = [1, 0.98, -0.35], G = [1.4, -0.25, 0.15], H = [1.16, 0.8, 0.15];
const mir = (p) => [-p[0], p[1], p[2]], TILT = Math.atan2(0.23, 0.44);
/** Für die gebackene Verdeckung: die Hülle (vorn offen, dort sind Scheiben) und die großen Einbauten als Quader */
const HULL = [-1.45, -1.21, -9, 1.45, 1.06, 1.47], BLOCKS = [[-0.66, -1.2, -1.72, 0.66, -0.36, -1.0], [-1.38, -1.17, -0.4, -1.16, -0.67, 1.4], [1.16, -1.17, -0.4, 1.38, -0.67, 1.4], [-1.28, -1.2, -1.66, -0.78, -0.55, -1.3], [0.78, -1.2, -1.66, 1.28, -0.55, -1.3], [-0.37, 0.94, -0.59, 0.37, 1.0, 0.03], [-0.44, -0.56, 1.36, 0.44, 0.32, 1.45], [-0.26, -0.91, -0.2, 0.26, -0.81, 0.3], [-0.25, -0.84, 0.32, 0.25, 0, 0.42], [-0.43, -0.72, -0.67, -0.29, -0.65, -0.17], [0.29, -0.72, -0.67, 0.43, -0.65, -0.17]];

export class Cockpit {
  constructor(layer, bridge, { quality = 'hoch', calm = false, touch = false, onLost, leave }) {
    this.layer = layer; this.bridge = bridge; this.bin = new Bin(); this.calm = calm; this.dead = false; this.tier = { hoch: 0, mittel: 1, niedrig: 2 }[quality] ?? 0; if (touch) this.tier = Math.max(1, this.tier); this.touch = touch; this.rich = this.tier < 2; this.leave = leave; this.onLost = onLost; this.pace = new Pace(this.tier); this.age = 0; this.shadowT = 0; this.rayT = 0; this.lamps = 0;
    this.look = { yaw: 0, pitch: 0, wantYaw: 0, wantPitch: 0, fov: FOV, wantFov: FOV, idle: 9 }; this.sunView = new Vector3(0, 0, 1); this.lastSun = new Vector3(); this.mouse = new Vector2(9, 9); this.spot = new Vector2(); this.offs = [];
  }

  /** Aufbau in Etappen. Zwischen den Etappen läuft die 2D-Ansicht weiter, darum gibt es keinen langen Stillstand. */
  async build() {
    const canvas = this.canvas = document.createElement('canvas'); canvas.className = 'egobild'; canvas.setAttribute('aria-label', 'Blick aus dem Cockpit'); this.layer.append(canvas);
    const R = this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false }); R.outputColorSpace = SRGBColorSpace; R.toneMapping = ACESFilmicToneMapping; R.toneMappingExposure = LICHT3D.belichtung; R.shadowMap.enabled = this.tier === 0; R.shadowMap.type = PCFShadowMap; R.shadowMap.autoUpdate = false; R.info.autoReset = false; this.listen(canvas, 'webglcontextlost', (e) => { e.preventDefault(); if (!this.dead) this.onLost(); });
    this.scene = new Scene(); this.camera = new PerspectiveCamera(FOV, 1.6, 0.03, 3000); this.camera.rotation.order = 'YXZ'; this.scene.add(this.camera); const fine = R.capabilities.getMaxAnisotropy(), models = this.fetchModels(Math.min(8, fine)), steps = [() => { this.mats = makeMaterials(this.bin, fine); }, async () => { this.cabin = await models; }, () => { this.sky = new Starfield(R, this.bin, { rich: this.rich, anisotropy: fine, models: this.cabin && this.models }); this.scene.add(this.sky.build()); }, () => { this.motion = new Motion(this.bin, this.calm); if (this.cabin) this.motion.outside.add(this.cabin.getObjectByName('gondeln')); else this.motion.podMeshes(this.mats); this.scene.add(this.motion.outside); this.buildRoom(); }, () => { this.screens = new Screens(this.bin, this.bridge, fine, this.mats); this.buildDash(); }, () => { this.crew = new Crew(this.bin, this.mats, this.cabin && this.models); this.scene.add(this.crew.group); this.crew.sync(this.bridge.state); }, () => this.buildLight(), () => this.buildComposer()];
    for (const s of steps) { await s(); await wait(); if (this.dead) return; }
    this.hud = new Hud(this.layer, this.bridge, this.leave, /[?&]debug\b/.test(location.search)); if (this.touch) this.hud.finger(); this.bindInput(); const s = this.bridge.read(); this.motion.update(0.016, s); this.sky.update(0.016, s, this.motion.view, this.camera); this.sky.worlds.update(true); if (this.renderer.extensions.has('KHR_parallel_shader_compile')) await this.renderer.compileAsync(this.scene, this.camera); else this.renderer.compile(this.scene, this.camera); // ohne die Erweiterung wartete compileAsync blind und warnte in der Konsole
    if (!this.dead) this.resize();
  }

  // ---------- Modelle aus Blender ----------
  /** Lädt Raum und, falls jemand mitfliegt, die Mannschaft. Klappt das nicht, liefert es null und der Raum entsteht wie früher aus eigenen Netzen. */
  async fetchModels(anisotropy) {
    if (!aktiv()) return null; const M = this.models = new Modelle(anisotropy, SPIEL, this.tier ? 1024 : 0); let late; const timeout = new Promise((_, no) => { late = setTimeout(() => no(new Error('Zeit abgelaufen')), GEDULD); });
    try { const [g] = await Promise.race([Promise.all([M.kabine(), this.bridge.read().crew.length > 1 ? M.lade(['bordanzug', 'pilotensitz']) : null]), timeout]); return g; } catch (e) { if (!this.dead) console.warn('Cockpit ohne Modelle: ' + e.message); this.models = null; M.dispose(); return null; } finally { clearTimeout(late); }
  }
  /** Stellt den fertigen Raum auf. Alle Teile haben das Auge des Piloten als Ursprung. */
  furnish() {
    const g = this.room = this.cabin, seen = new Set(); this.scene.add(g); g.traverse((o) => { if (!o.isMesh) return; const m = o.material, glass = m.name === 'glas'; if (glass) { o.material = this.mats.glass; return; } if (o === g.userData.lampen) return; o.castShadow = o.receiveShadow = true; if (!seen.has(m)) { seen.add(m); m.envMapIntensity = LICHT3D.reflexion; } });
    this.gespart = einNetz(g, this.bin); zweiSeiten(g, this.bin);
  }
  /** Knopf und Hebel des Modells übernehmen die Aufgaben der eingebauten */
  takeControls() {
    const g = this.cabin, knob = this.knob = g.getObjectByName('pult_knopf'), pivot = (n) => ({ p: g.getObjectByName(n + '_hebel') }); this.lever = pivot('schubhebel'); this.stick = pivot('steuerknueppel'); this.targets = [this.display];
    knob.traverse((o) => { if (!o.isMesh) return; this.stageMat = o.material = this.bin.add(o.material.clone()); this.stageMat.emissive.copy(this.mats.knopf.emissive); o.userData.act = 'stage'; this.targets.push(o); });
  }

  // ---------- Raum ----------
  buildRoom() {
    if (this.cabin) { this.furnish(); return; }
    const k = new Kit(), g = this.room = new Group(); this.scene.add(g);
    // Beide Seiten in einem Zug. Beim Spiegeln tauschen die Ecken, damit jede Fläche nach innen zeigt.
    const both = (fn) => { for (const s of [1, -1]) { const m = s > 0 ? (p) => p : mir, c = (a, b, d, e) => (s > 0 ? [a, b, d, e] : [b, a, e, d]).map(m); fn(m, s, (mat, ...p) => k.quad(mat, ...c(...p)), (mat, o, ...p) => k.cover(mat, c(...p), o)); } };
    // Fensterrahmen: außen kräftige Holme, vorn das schlanke Fensterkreuz
    k.bar('frame', mir(A), A, 0.075, 0.06).bar('frame', mir(B), B, 0.07, 0.06).bar('frame', mir(E), E, 0.08, 0.07); k.bar('frame', [0, A[1], A[2]], [0, B[1], B[2]], 0.02, 0.045, false).bar('frame', [-0.58, 0.28, -1.685], [0.58, 0.28, -1.685], 0.02, 0.045, false);
    both((m) => { for (const [a, b, w] of [[A, B, 0.07], [A, C, 0.075], [B, D, 0.07], [C, D, 0.075], [B, E, 0.065], [D, F, 0.07], [C, G, 0.075], [D, H, 0.07], [G, H, 0.085], [E, F, 0.07]]) k.bar('frame', m(a), m(b), w, 0.06); k.quad('glass', m(A), m(C), m(D), m(B)).quad('glass', m(C), m(G), m(H), m(D)); });
    k.quad('glass', mir(A), A, B, mir(B)).quad('glass', mir(B), B, E, mir(E));
    // Hülle: Brüstung, Wände, Decke, Boden, Schott
    const z = 1.45, y = -1.2; k.quad('dark', [-0.62, y, -1.72], [0.62, y, -1.72], A, mir(A)).quad('hull', [-0.46, 1.02, -0.7], [0.46, 1.02, -0.7], [0.46, 1.02, z], [-0.46, 1.02, z]).quad('deck', [-1.42, y, z], [1.42, y, z], [1.42, y, -1.75], [-1.42, y, -1.75], 1.1).quad('hull', [1.42, y, z], [-1.42, y, z], [-1.42, 1.02, z], [1.42, 1.02, z]);
    both((m, s, wall, cover) => {
      wall('hull', [0.62, y, -1.72], [1.3, y, -1.1], C, A); wall('hull', [1.3, y, -1.1], [1.4, y, 0.15], G, C); wall('hull', [1.4, y, 0.15], [1.4, y, z], [1.4, -0.25, z], G); wall('teal', G, [1.4, -0.25, z], [1.16, 0.8, z], H); wall('hull', H, [1.16, 0.8, z], [1, 0.98, z], F); wall('hull', D, H, F, F); wall('hull', F, [1, 0.98, z], [0.46, 1.02, z], E); wall('hull', B, D, F, E);
      // Aufgesetzte Tafeln mit Lüftungsschlitzen, verschraubt
      cover('hull', { gap: 0.09, holes: slots(s * 0.2, 0.16, 0.42, 0.16, 5) }, [1.3, y, -1.1], [1.4, y, 0.15], G, C); cover('teal', { gap: 0.11, holes: slots(s * 0.36, -0.28, 0.3, 0.14, 4) }, G, [1.4, -0.25, z], [1.16, 0.8, z], H); cover('hull', { gap: 0.07, depth: 0.01 }, F, [1, 0.98, z], [0.46, 1.02, z], E);
    });
    for (const s of [-1, 1]) k.cover('hull', [[s * 0.98 + 0.4, -0.62, z], [s * 0.98 - 0.4, -0.62, z], [s * 0.98 - 0.4, 0.9, z], [s * 0.98 + 0.4, 0.9, z]], { gap: 0.06, holes: slots(0, 0.42, 0.4, 0.2, 5) });
    // Einbauten: Rohre, Griffe, Luke, Deckenpult, Staufächer
    both((m, s) => {
      k.tube('brass', 0.013, [m([1.34, -0.42, 1.4]), m([1.34, -0.42, 0.2]), m([1.24, -0.42, -1.0])]).tube('metal', 0.018, [m([1.33, -0.52, 1.4]), m([1.33, -0.52, 0.2]), m([1.22, -0.52, -1.0])], 'frame').tube('orange', 0.012, [m([1.24, 0.2, 0.3]), m([1.19, 0.24, 0.36]), m([1.19, 0.24, 0.62]), m([1.24, 0.2, 0.68])], 'orange'); k.box('orange', 0.16, 0.26, 0.2, s * 1.24, 0.12, 1.0).box('hull', 0.14, 0.2, 0.16, s * 1.25, 0.1, 1.24).box('metal', 0.012, 0.03, 0.09, s * 1.157, 0.16, 1.0); k.box('dark', 0.22, 0.5, 1.3, s * 1.27, -0.92, 0.75).box('metal', 0.03, 0.03, 1.2, s * 1.15, -0.72, 0.75);
      // Klappen der Staufächer, je mit Griffmulde
      for (const c of [0, 1, 2]) { const x = s * 1.16, Z = 0.33 + c * 0.42, q = [[x, -1.15, Z + s * 0.2], [x, -1.15, Z - s * 0.2], [x, -0.75, Z - s * 0.2], [x, -0.75, Z + s * 0.2]]; k.cover('dark', q, { gap: 0.012, depth: 0.01, holes: [[0, 0.1, 0.12, 0.028]] }); }
    });
    const M = (n) => (g0) => k.put(n, g0.rotateX(-Math.PI / 2).translate(0, -0.12, z - 0.03)); k.add('metal', ring(0.46, 0.045, Math.PI * 2, 56), 0, -0.12, z - 0.03); M('teal')(lathe([[0, -0.025], [0.44, -0.025], [0.44, 0.025], [0.34, 0.025], [0.325, 0.014], [0.2, 0.014], [0.185, 0.03], [0, 0.03]], 56)); M('brass')(lathe([[0, 0.02], [0.036, 0.02], [0.036, 0.075], [0.026, 0.092], [0, 0.092]], 28)); for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * Math.PI * 2; M('metal')(put(lathe([[0, 0.02], [0.014, 0.02], [0.014, 0.034], [0, 0.034]], 6, 0.002), Math.cos(a) * 0.392, 0, Math.sin(a) * 0.392)); }
    k.add('brass', ring(0.13, 0.014, Math.PI * 2, 40), 0, -0.12, z - 0.11).add('brass', capsule(0.01, 0.22), 0, -0.12, z - 0.11).add('brass', capsule(0.01, 0.22), 0, -0.12, z - 0.11, 0, 0, Math.PI / 2);
    k.box('dark', 0.74, 0.06, 0.62, 0, 0.97, -0.28, 0.1).box('metal', 0.78, 0.02, 0.03, 0, 0.955, 0.04);
    k.finish(this.bin, this.mats, g, BLOCKS, HULL); this.rivets(k.rivets, g);
  }
  /** Halbrunde Nietköpfe, nach der Fläche ausgerichtet. Die verdeckte Hälfte gibt es nicht. */
  rivets(list, g) { const m = this.bin.add(new InstancedMesh(this.bin.add(weld([put(new SphereGeometry(0.0062, 10, 3, 0, Math.PI * 2, 0, Math.PI / 2))])), this.mats.metal, list.length)), x = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0), one = new Vector3(1, 1, 1); list.forEach(([p, n], i) => m.setMatrixAt(i, x.compose(p, q.setFromUnitVectors(up, n), one))); g.add(m); }

  // ---------- Armaturen ----------
  buildDash() {
    const g = new Group(); this.scene.add(g); const face = (x, v, lift = 0) => [x, -0.3 - v * Math.cos(TILT) + lift * Math.sin(TILT), -1.15 + v * Math.sin(TILT) + lift * Math.cos(TILT)]; if (!this.cabin) this.dashBody(g, face);
    const place = (m, x, v) => { m.position.set(...face(x, v, 0.012)); m.rotation.x = -TILT; g.add(m); return m; }; this.display = place(this.screens.mesh('chart', 0.7, 0.4375), 0, 0.24); this.display.userData.act = 'autopilot'; place(this.screens.mesh('left', 0.244, 0.183), -0.515, 0.13); place(this.screens.mesh('right', 0.244, 0.183), 0.515, 0.13); for (const s of [-1, 1]) { const m = this.screens.mesh('wing', 0.22, 0.15); m.position.set(s * 1.024, -0.425, -1.56); m.rotation.set(-0.3, -s * 0.5, 0, 'YXZ'); g.add(m); }
    this.buildLamps(g, face); if (this.cabin) { this.takeControls(); return; }
    // Großer roter Knopf: nächster Schritt der Rakete
    this.stageMat = this.mats.knopf; const knob = this.knob = new Mesh(this.bin.add(lathe([[0, -0.013], [0.038, -0.013], [0.035, 0.009], [0.03, 0.013], [0.022, 0.011], [0, 0.0105]], 40, 0.0025)), this.mats.knopf), kp = face(0.515, 0.33, 0.014); knob.position.set(...kp); knob.rotation.x = Math.PI / 2 - TILT; knob.userData.act = 'stage'; const seat = new Mesh(this.bin.add(weld([put(ring(0.046, 0.008, Math.PI * 2, 44))])), this.mats.brass); seat.position.copy(knob.position); seat.rotation.x = -TILT; g.add(knob, seat);
    // Schubhebel und Knüppel mit den eigenen Handschuhen
    const group = (parent, parts) => { for (const [n, l] of Object.entries(parts)) { const m = new Mesh(this.bin.add(weld(l)), this.mats[n]); m.castShadow = m.receiveShadow = true; parent.add(m); } };
    const hand = (s) => ({ rubber: [put(ball(0.046), 0, 0, 0, 0, 0, 0, new Vector3(1, 0.72, 1.2)), ...[0, 1, 2, 3].flatMap((i) => [put(capsule(0.0125, 0.026), (i - 1.5) * 0.023, 0.003, -0.05, 1.25), put(capsule(0.0118, 0.022), (i - 1.5) * 0.023, -0.018, -0.068, 0.35)]), put(capsule(0.0125, 0.03), -s * 0.046, -0.012, -0.018, 1.0, 0, -s * 0.35)], suit: [put(cylinder(0.046, 0.062, 0.34, 28), s * 0.02, -0.022, 0.2, 1.42, 0, -s * 0.12)], orange: [put(ring(0.05, 0.01), 0, -0.008, 0.05)] });
    const pivot = (x, s) => { const p = new Group(), grip = new Group(), a = new Group(); p.position.set(x, -0.645, -0.6); grip.position.y = 0.135; a.position.y = 0.024; group(p, { metal: [put(lathe([[0, -0.004], [0.022, -0.004], [0.022, 0.004], [0.012, 0.012], [0.009, 0.12], [0, 0.12]], 24))] }); group(grip, { orange: [box(0.075, 0.034, 0.034, 0.012)].map((q) => put(q)) }); group(a, hand(s)); grip.add(a); p.add(grip); g.add(p); return { p, grip }; }; this.lever = pivot(-0.36, -1); this.stick = pivot(0.36, 1);
    this.targets = [this.display, knob]; this.buildSwitches(g, face); this.buildSigns(g, face);
  }
  /** Pult, Seitenpulte und eigener Sitz aus eingebauten Netzen */
  dashBody(g, face) {
    const k = new Kit();
    // Pultkörper: Blendschutz oben, schräge Front, Sockel
    k.quad('dark', [-0.66, -0.285, -1.13], [0.66, -0.285, -1.13], [0.62, -0.35, -1.74], [-0.62, -0.35, -1.74]).box('rubber', 1.36, 0.03, 0.05, 0, -0.288, -1.12, 0, 0, 0, 0.014).quad('teal', [-0.66, -0.74, -0.92], [0.66, -0.74, -0.92], [0.66, -0.3, -1.15], [-0.66, -0.3, -1.15]).quad('dark', [-0.66, -1.2, -1.0], [0.66, -1.2, -1.0], [0.66, -0.74, -0.92], [-0.66, -0.74, -0.92]);
    for (const s of [-1, 1]) { const q = [[s * 0.66, -1.2, -1.0], [s * 0.66, -0.74, -0.92], [s * 0.66, -0.3, -1.15], [s * 0.62, -0.35, -1.74]]; k.quad('teal', ...(s < 0 ? q : [q[1], q[0], q[3], q[2]])); }
    k.cover('dark', [[-0.66, -0.285, -1.13], [0.66, -0.285, -1.13], [0.62, -0.35, -1.74], [-0.62, -0.35, -1.74]], { gap: 0.05, depth: 0.008, holes: [-0.4, 0, 0.4].flatMap((x) => slots(x, 0.16, 0.3, 0.09, 3)) }).cover('dark', [[-0.66, -1.2, -1.0], [0.66, -1.2, -1.0], [0.66, -0.74, -0.92], [-0.66, -0.74, -0.92]], { gap: 0.05, depth: 0.01, holes: slots(0, 0.04, 0.5, 0.2, 5) });
    // Kantenschutz, wo zwei Flächen des Pults aufeinandertreffen
    for (const s of [-1, 1]) k.bar('frame', [s * 0.66, -0.74, -0.92], [s * 0.66, -0.3, -1.15], 0.022, 0.022, false).bar('frame', [s * 0.66, -1.2, -1.0], [s * 0.66, -0.74, -0.92], 0.022, 0.022, false); k.bar('frame', [-0.66, -0.74, -0.92], [0.66, -0.74, -0.92], 0.022, 0.022, false);
    const frame = (x, v, w, h) => k.add('frame', bezel(w, h, 0.024, 0.022), ...face(x, v, -0.003), -TILT); frame(0, 0.24, 0.7, 0.4375); frame(-0.515, 0.13, 0.244, 0.183); frame(0.515, 0.13, 0.244, 0.183);
    // Plätze der Besatzung vorn: Seitenpulte mit eigenem Bildschirm
    for (const s of [-1, 1]) k.box('teal', 0.52, 0.08, 0.36, s * 1.02, -0.58, -1.5, 0.35, -s * 0.5).box('dark', 0.46, 0.6, 0.24, s * 1.02, -0.9, -1.5, 0, -s * 0.5).box('frame', 0.25, 0.18, 0.03, s * 1.03, -0.43, -1.58, -0.3, -s * 0.5);
    // Eigene Armlehnen mit Schubhebel und Steuerknüppel
    for (const s of [-1, 1]) k.box('dark', 0.13, 0.07, 0.5, s * 0.36, -0.68, -0.42).box('seat', 0.115, 0.03, 0.3, s * 0.36, -0.632, -0.3, 0, 0, 0, 0.013).box('frame', 0.05, 0.5, 0.06, s * 0.36, -0.95, -0.35); for (const s of [-1, 1]) k.box('seat', 0.08, 0.1, 0.5, s * 0.22, -0.86, 0.05, 0, 0, 0, 0.022).box('seat', 0.07, 0.85, 0.1, s * 0.215, -0.42, 0.36, -0.1, 0, 0, 0.022); for (const c of [0, 1, 2]) k.box('seat', 0.36, 0.09, 0.164, 0, -0.86, -0.115 + c * 0.165, 0, 0, 0, 0.018); for (const c of [0, 1, 2, 3]) { const y = -0.318 + c * 0.212; k.box('seat', 0.36, 0.211, 0.088, 0, -0.42 + y * 0.995, 0.36 - y * 0.0998, -0.1, 0, 0, 0.018); } k.box('metal', 0.09, 0.012, 0.16, -0.36, -0.64, -0.6);
    k.finish(this.bin, this.mats, g, BLOCKS); this.rivets(k.rivets, g);
  }
  /** Gravuren am Pult: Was eine Lampe meldet, steht daneben. Alle Schilder liegen auf dem gemeinsamen Bogen. */
  buildSigns(g, face) {
    const S = this.mats.signs, l = [], at = (text, x, v, w) => l.push(put(S.map(new PlaneGeometry(w, w / 8), S.write(text)), ...face(x, v, 0.004), -TILT)); ['TREIBSTOFF', 'SCHUB', 'HITZE', 'LUFT'].forEach((t, i) => at(t, -0.569, 0.254 + i * 0.032, 0.09)); ['KONRAD', 'GELANDET', 'TRIEBWERK', 'LAST'].forEach((t, i) => at(t, 0.43, 0.254 + i * 0.032, 0.066)); ['ROUTE', 'LUFT', 'HITZE', 'TANK LEER'].forEach((t, i) => at(t, 0.6, 0.254 + i * 0.032, 0.066)); at('STUFE', 0.53, 0.393, 0.066);
    const m = new Mesh(this.bin.add(weld(l)), this.mats.schild); m.receiveShadow = true; g.add(m);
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
    if (this.cabin) { this.leds = this.cabin.userData.lampen; this.light(this.bridge.state); return; }
    const m = this.leds = this.bin.add(new InstancedMesh(this.bin.add(box(0.02, 0.013, 0.008, 0.003, 1)), this.mats.lampe, spots.length)), o = new Group(); spots.forEach(([x, y, z, rx, ry], i) => { o.position.set(x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); this.light(this.bridge.state); g.add(m);
  }
  /** Schaltet nur Lampen um, deren Zustand sich geändert hat */
  light(s) { let n = 0; for (let i = 0; i < this.rules.length; i++) { const k = this.rules[i](s); if (k !== this.ledKind[i]) { this.ledKind[i] = k; this.leds.setColorAt(i, this.ledPalette[k]); n++; } } if (n) this.leds.instanceColor.needsUpdate = true; }
  buildSwitches(g, face) { const l = []; for (let c = 0; c < 12; c++) l.push([...face((c < 6 ? -0.64 : 0.4) + (c % 6) * 0.046, 0.44, 0.012), -TILT]); for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) l.push([(c - 3.5) * 0.072, 0.93 - (r - 1.5) * 0.009, -0.28 + (r - 1.5) * 0.09, 1.67]); const m = this.bin.add(new InstancedMesh(this.bin.add(weld([put(lathe([[0, -0.015], [0.005, -0.015], [0.0036, 0.006], [0.0046, 0.011], [0.0036, 0.015], [0, 0.015]], 10, 0.001))])), this.mats.shell, l.length)), o = new Group(); l.forEach(([x, y, z, rx], i) => { o.position.set(x, y, z); o.rotation.set(rx + (hash2(i, 5) > 0.5 ? 0.45 : -0.45) + Math.PI / 2, 0, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); g.add(m); }

  // ---------- Licht ----------
  buildLight() {
    // Umgebungslicht aus einer kleinen Kulisse: dunkler Raum, blasser Schein vom Fenster, warme Armaturen
    const env = new Scene(), pm = new PMREMGenerator(this.renderer), bin = new Bin(), wall = (c, w, h, x, y, z) => { const m = new Mesh(bin.add(new PlaneGeometry(w, h)), bin.add(new MeshBasicMaterial({ color: c, side: DoubleSide }))); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); }; const back = new Mesh(bin.add(new SphereGeometry(20, 16, 12)), bin.add(new MeshBasicMaterial({ color: tint(P.see2, 0.8), side: BackSide }))); env.add(back); wall(tint(P.see6, 2), 9, 5, 0, 3, -11); wall(tint(P.see5, 1.2), 4, 6, 11, 1, -4); wall(tint(P.see5, 1.2), 4, 6, -11, 1, -4); wall(tint(P.gold3, 1), 6, 1, 0, -6, -5); wall(tint(P.stahl4, 0.8), 5, 5, 0, 10, 4);
    this.envRT = this.bin.add(pm.fromScene(env, 0.03)); this.scene.environment = this.envRT.texture; this.scene.environmentIntensity = LICHT3D.umgebung; pm.dispose(); bin.dispose();
    const sun = this.sun = new DirectionalLight(P.creme, LICHT3D.sonne); sun.castShadow = this.tier === 0; const c = sun.shadow.camera; c.left = c.bottom = -2.4; c.right = c.top = 2.4; c.near = 1; c.far = 11; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.012; sun.shadow.radius = 2.5; sun.target.position.set(0, -0.2, -0.5); this.scene.add(sun, sun.target); this.bin.add(sun);
    this.shine = new HemisphereLight(P.see5, P.schiefer, 0.3); this.dashLight = new PointLight(P.gold4, LICHT3D.instrumente, 3.6, 2); this.dashLight.position.set(0, -0.12, -0.62); this.scene.add(this.shine, this.dashLight); if (sun.castShadow) this.castOnce();
  }
  /** Was in der Kabine feststeht, wirft seinen Schatten als ein einziges Netz: ein Zeichenaufruf statt dreißig. Das Netz liegt auf Ebene 1, die nur die Schattenkamera sieht.
   *  Zusammengefasst wird nur, was ohne eigene Drehung und Verschiebung im Raum steht. So bleiben alle Ecken dieselben Zahlen und jeder Schatten Punkt für Punkt gleich. */
  castOnce() {
    const beweglich = new Set([this.lever.p, this.stick.p, this.knob]), l = [], eins = new Matrix4(), suche = (o) => { if (beweglich.has(o) || !o.visible) return; const m = o.material, p = o.geometry?.attributes.position; if (o.isMesh && !o.isInstancedMesh && o.castShadow && m.side === FrontSide && m.shadowSide === null && !m.alphaMap && !(m.alphaTest > 0) && p.array instanceof Float32Array && !p.isInterleavedBufferAttribute && o.matrixWorld.equals(eins)) l.push(o); for (const q of o.children) suche(q); };
    this.scene.updateMatrixWorld(true); suche(this.room); if (l.length < 2) return; let n = 0, k = 0; for (const { geometry: g } of l) { n += g.attributes.position.count; k += g.index ? g.index.count : g.attributes.position.count; }
    const ort = new Float32Array(n * 3), ecke = new Uint32Array(k); n = k = 0; for (const o of l) { const p = o.geometry.attributes.position, x = o.geometry.index; ort.set(p.array.subarray(0, p.count * 3), n * 3); for (let i = 0, e = x ? x.count : p.count; i < e; i++) ecke[k++] = n + (x ? x.getX(i) : i); n += p.count; o.castShadow = false; }
    const g = this.bin.add(new BufferGeometry()); g.setAttribute('position', new BufferAttribute(ort, 3)); g.setIndex(new BufferAttribute(ecke, 1)); const m = this.umriss = new Mesh(g, l[0].material); m.castShadow = true; m.layers.set(1); this.sun.shadow.camera.layers.enable(1); this.scene.add(m);
  }
  buildComposer() { const rt = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: this.tier === 0 ? 4 : this.tier === 1 ? 2 : 0 }), c = this.composer = this.bin.add(new EffectComposer(this.renderer, rt)); this.pass = new RenderPass(this.scene, this.camera); this.bloom = this.bin.add(new UnrealBloomPass(new Vector2(4, 4), FILM.bloom, FILM.bloomRadius, FILM.bloomSchwelle)); const hp = this.bloom.materialHighPassFilter; hp.fragmentShader = patch(hp.fragmentShader, '65504.0', '2.2'); // Sonnenglanz auf Metall ist hundertmal heller als alles andere und überstrahlte sonst das halbe Fenster
    this.output = this.bin.add(new OutputPass()); this.output.material.fragmentShader = patch(this.output.material.fragmentShader, 'gl_FragColor = texture2D( tDiffuse, vUv );', 'gl_FragColor = vec4( texture2D( tDiffuse, vUv ).rgb, 1. );'); // im Alpha steht die Himmelsmaske, sie darf nicht auf die Seite durchscheinen
    this.output.material.fragmentShader = patch(patch(this.output.material.fragmentShader, 'void main() {', `${grading}\nvoid main() {`), 'gl_FragColor = sRGBTransferOETF( gl_FragColor );', 'gl_FragColor = sRGBTransferOETF( gl_FragColor ); gl_FragColor.rgb = grading( gl_FragColor.rgb, vUv );'); // dieselbe Farbgebung wie in der 2D-Ansicht
    this.smaa = this.bin.add(new SMAAPass()); this.smaa.enabled = this.bloom.enabled = this.tier < 2; c.addPass(this.pass); c.addPass(this.bloom); c.addPass(this.smaa); c.addPass(this.output); this.watch = new ResizeObserver(() => this.resize()); this.watch.observe(this.layer); }
  /** Stufen: 0 alles, 1 ohne Schatten, 2 ohne Bloom und SMAA, mit weniger Bildpunkten, 3 halbe Auflösung */
  get ratio() { return Math.min(devicePixelRatio || 1, [2, 1.5, 1, 0.6][this.tier]); }
  resize() { if (this.dead || !this.composer) return; const w = this.layer.clientWidth, h = this.layer.clientHeight; if (!w || !h) return; this.w = w; this.h = h; this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false); this.composer.setPixelRatio(this.ratio); this.composer.setSize(w, h); this.camera.aspect = w / h; this.camera.fov = lens(this.look.fov, w / h); this.camera.updateProjectionMatrix(); }
  /** Wird das Bild zäh, fällt eine Stufe weg. Gemessen wird echte Zeit, denn dt ist im Spiel nach oben begrenzt. */
  ease(now = jetzt()) {
    const step = this.pace.step((now - (this.prev ?? now)) / 1000, this.tier); this.prev = now; if (step === this.tier) return;
    this.tier = step; this.sun.castShadow = this.renderer.shadowMap.enabled && step === 0; this.bloom.enabled = this.smaa.enabled = step < 2; this.shadowT = 9; this.resize();
  }

  // ---------- Maus ----------
  listen(el, type, fn, o) { el.addEventListener(type, fn, o); this.offs.push(() => el.removeEventListener(type, fn, o)); }
  bindInput() {
    const c = this.canvas, L = this.look, ray = this.ray = new Raycaster(); ray.far = 4; this.hits = []; let down = null, moved = 0; const slack = (e) => (e.pointerType === 'touch' ? 12 : 5); const locked = () => document.pointerLockElement === c, at = (e) => { if (locked()) this.mouse.set(0, 0); else { const r = c.getBoundingClientRect(); this.px = e.clientX - r.left; this.py = e.clientY - r.top; this.mouse.set(this.px / r.width * 2 - 1, 1 - this.py / r.height * 2); } }, turn = (dx, dy) => { const k = 0.0032 * L.fov / FOV; L.wantYaw = clamp(L.wantYaw + dx * k, -LOOK.yaw, LOOK.yaw); L.wantPitch = clamp(L.wantPitch + dy * k, -LOOK.down, LOOK.up); L.idle = 0; };
    // Finger: einer dreht den Blick, zwei holen heran, Doppeltipp schaut wieder nach vorn
    const fingers = new Map(), gap = () => { const [a, b] = fingers.values(); return Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)); }; let pinch = null, tap = -999;
    this.listen(c, 'pointerdown', (e) => { if (e.pointerType !== 'touch') return; this.hud.finger(); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2) pinch = { gap: gap(), fov: L.wantFov }; });
    this.listen(c, 'pointermove', (e) => { const p = fingers.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY; if (pinch && fingers.size === 2) { L.wantFov = clamp(pinch.fov * pinch.gap / gap(), 26, FOV); L.idle = 0; } });
    this.listen(c, 'pointerdown', (e) => { at(e); if (pinch) { down = null; return; } down = { x: e.clientX, y: e.clientY }; moved = 0; if (!locked()) try { c.setPointerCapture(e.pointerId); } catch { /* egal */ } }); this.listen(c, 'pointermove', (e) => { at(e); if (locked()) turn(-e.movementX, -e.movementY); else if (down) { const dx = e.clientX - down.x, dy = e.clientY - down.y; moved += Math.abs(dx) + Math.abs(dy); down.x = e.clientX; down.y = e.clientY; if (moved > slack(e)) turn(dx, dy); } this.near = e.pointerType !== 'touch'; });
    this.listen(c, 'pointerup', (e) => { at(e); const finger = fingers.delete(e.pointerId); if (!fingers.size) pinch = null; if (down && moved <= slack(e) && !e.button) { const a = this.aim(finger); if (!a && finger) { const now = e.timeStamp; if (now - tap < 340) { L.wantYaw = L.wantPitch = 0; L.wantFov = FOV; tap = -999; } else tap = now; } if (a === 'autopilot') this.bridge.toggleAutopilot(); else if (a === 'stage') { this.press = 1; this.bridge.stage(); } } down = null; }); this.listen(c, 'pointercancel', (e) => { fingers.delete(e.pointerId); if (!fingers.size) pinch = null; down = null; }); this.listen(c, 'pointerleave', () => { this.near = false; this.mouse.set(9, 9); this.hud.hint(null); }); this.listen(c, 'dblclick', () => { if (this.bridge.touch || this.aim()) return; if (locked()) document.exitPointerLock(); else c.requestPointerLock?.()?.catch?.(() => {}); }); this.listen(document, 'pointerlockchange', () => { this.hud.cross.hidden = !locked(); }); this.listen(c, 'wheel', (e) => { e.preventDefault(); L.wantFov = clamp(L.wantFov * Math.exp(e.deltaY * 0.0011), 26, FOV); }, { passive: false });
  }
  /** Was liegt unter dem Zeiger? Eine Fingerkuppe deckt mehr ab als ein Mauszeiger, darum tastet sie auch die Umgebung ab. */
  aim(finger = false) {
    if (Math.abs(this.mouse.x) > 1 || Math.abs(this.mouse.y) > 1) return null;
    for (const [x, y] of finger ? TIP : TIP.slice(0, 1)) { this.spot.set(this.mouse.x + x * 2 / this.w, this.mouse.y + y * 2 / this.h); this.ray.setFromCamera(this.spot, this.camera); this.hits.length = 0; this.ray.intersectObjects(this.targets, false, this.hits); const a = this.hits[0]?.object.userData.act; if (a) return a; } return null;
  }
  /** Blick: Ziehen dreht den Kopf, die Mausposition lehnt ihn leicht mit. Fliegt KONRAD, kehrt der Blick nach einer Weile zur Route zurück. */
  steer(dt, s) {
    const L = this.look, k = 1 - Math.exp(-dt * 7); L.idle += dt; if (s.auto.on && L.idle > 6 && document.pointerLockElement !== this.canvas) { const b = Math.exp(-dt * 0.9); L.wantYaw *= b; L.wantPitch *= b; } const lean = this.near && document.pointerLockElement !== this.canvas ? 1 : 0, mx = lean ? this.mouse.x : 0, my = lean ? this.mouse.y : 0; L.yaw += (L.wantYaw - mx * 7 * RAD - L.yaw) * k; L.pitch += (L.wantPitch + my * 5 * RAD - L.pitch) * k; L.fov += (L.wantFov - L.fov) * k; const w = this.motion.sway, c = this.camera; c.position.set(w.x, w.y, 0); c.rotation.set(L.pitch + REST + w.pitch, L.yaw + w.yaw, w.roll); const fov = lens(L.fov, c.aspect); if (Math.abs(c.fov - fov) > 0.01) { c.fov = fov; c.updateProjectionMatrix(); }
  }

  // ---------- Bild ----------
  frame(dt) {
    if (this.dead || !this.hud) return; this.age += dt; const s = this.bridge.state, M = this.motion; this.ease(); M.update(dt, s); this.sky.space.quaternion.copy(M.space); this.sky.space.updateMatrixWorld(); this.sky.update(dt, s, M.view, this.camera); if (this.crew.sync(s)) this.shadowT = 9; this.crew.update(dt, s, this.calm ? 0 : M.shake); this.screens.update(dt); this.steer(dt, s); this.lightUp(dt, s); this.controls(dt, s);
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
    this.bin.dispose(); this.models?.dispose(); if (R) { R.renderLists?.dispose(); Cockpit.leftover = { ...R.info.memory }; const lost = R.getContext().isContextLost(); R.dispose(); if (!lost) R.forceContextLoss(); } this.canvas?.remove(); this.composer = this.renderer = this.scene = null;
  }
}
