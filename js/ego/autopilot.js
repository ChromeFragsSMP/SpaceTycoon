// Bewegung: Wie liegt das Schiff im Raum, wohin blickt die Kanzel, wie stark wackelt und glüht es?
//
// Geflogen wird ausschließlich in der Simulation des Spiels, von Hand oder durch KONRAD. Dieses Modul übersetzt Ort und
// Nase des Schiffs in eine weiche Kamerafahrt (Slerp mit begrenzter Drehrate) entlang der Route. So bleibt die Ansicht auch
// im Zeitraffer ruhig, während Karte und Anzeigen stets den echten Stand zeigen.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { P, al } from '../core/tokens.js';
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, DynamicDrawUsage, Group, Matrix4, Mesh, Points, PointsMaterial, Quaternion, Sprite, SpriteMaterial, SRGBColorSpace, Vector3 } from './vendor/three.js';
import { clamp, lerp, smooth, wrapPi } from '../core/util.js';
import { STATUS } from './bridge.js';
import { lathe, panel, put, ring, slots, weld } from './kit.js';

const GLOW = new Color(P.see5).multiplyScalar(1.4);

const { cos, sin, abs, min, max, exp, PI } = Math, RAD = PI / 180;
/** Grenzen gegen Reisekrankheit: höchstens 1 Grad Neigung, höchstens 2 cm Versatz */
export const SWAY = { angle: 0.9 * RAD, move: 0.018 };
/** Neigung der Kanzel gegen die Nase: am Boden schaut man zum Horizont, in der Umlaufbahn auf den Rand des Planeten. */
export function canopyTilt(height, safeAlt) { return lerp(85, 29, smooth(250, max(4000, safeAlt * 0.75), height)) * RAD; }
/** Bauch oder Rücken zum Planeten? Mit Spielraum, damit die Kanzel nicht hin und her kippt. */
export function rollGoal(dir, th, now) { const s = sin(dir - th); return s > 0.3 ? 0 : s < -0.3 ? PI : now; }

/** Lage der Kanzel in den Achsen des Spiels. Kamera: -Z voraus, +Y oben. */
const F = new Vector3(), U = new Vector3(), R = new Vector3(), V = new Vector3(), W = new Vector3(), M = new Matrix4();
export function attitude(dir, roll, tilt, out) {
  F.set(cos(dir), sin(dir), 0); U.set(sin(dir), -cos(dir), 0).multiplyScalar(cos(roll)); U.z -= sin(roll); R.crossVectors(F, U).normalize(); // Nase, Rücken, rechts
  V.copy(F).multiplyScalar(cos(tilt)).addScaledVector(U, -sin(tilt)); W.copy(U).multiplyScalar(cos(tilt)).addScaledVector(F, sin(tilt)); M.makeBasis(R, W, V.negate()); return out.setFromRotationMatrix(M);
}

const POOL = 260;
export class Motion {
  constructor(bin, calm) {
    this.bin = bin; this.calm = calm; this.want = new Quaternion(); this.ship = new Quaternion(); this.space = new Quaternion(); this.roll = 0; this.rollTo = 0; this.first = true; this.t = 0; this.shake = 0; this.jolt = 0; this.lastStatus = STATUS.frei; this.lastDir = 0; this.glow = 0;
    this.view = { up: new Vector3(0, 1, 0), height: 0, drift: new Vector3() }; this.th = 0; this.sway = { x: 0, y: 0, pitch: 0, roll: 0, yaw: 0 }; this.outside = new Group(); this.build();
  }

  // ---------- Leitwerk, Düsenschein, Staub ----------
  build() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, al(P.creme, 1)); g.addColorStop(0.25, al(P.creme, 0.55)); g.addColorStop(1, al(P.creme, 0)); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const soft = this.bin.add(new CanvasTexture(c)); soft.colorSpace = SRGBColorSpace; this.soft = soft;
    // Düsenschein mit glockenförmigem Verlauf, der am Rand wirklich bei null ankommt
    const e = document.createElement('canvas'); e.width = e.height = 128; const y = e.getContext('2d'), w = y.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 24; i++) { const p = i / 24; w.addColorStop(p, al(P.creme, max(0, 0.62 * exp(-p * p * 26) + 0.38 * exp(-p * p * 5) * (1 - p) ** 2).toFixed(4))); } y.fillStyle = w; y.fillRect(0, 0, 128, 128); const halo = this.bin.add(new CanvasTexture(e)); halo.colorSpace = SRGBColorSpace;
    this.pods = [-1, 1].map((s) => { const glow = new Sprite(this.bin.add(new SpriteMaterial({ map: halo, color: new Color(), transparent: true, depthWrite: false, blending: AdditiveBlending }))); glow.position.set(s * 1.55, -0.44, -3.32); glow.renderOrder = 9; this.outside.add(glow); return { s, glow }; });
    // Staubteilchen aus einem festen Vorrat. Sie ziehen vorbei und machen Fahrt sichtbar.
    this.pos = new Float32Array(POOL * 3); this.rgb = new Float32Array(POOL * 3); for (let i = 0; i < POOL; i++) this.seed(i, true); const geo = this.bin.add(new BufferGeometry()); this.aPos = new BufferAttribute(this.pos, 3).setUsage(DynamicDrawUsage); this.aRgb = new BufferAttribute(this.rgb, 3).setUsage(DynamicDrawUsage); geo.setAttribute('position', this.aPos); geo.setAttribute('color', this.aRgb);
    this.dust = new Points(geo, this.bin.add(new PointsMaterial({ map: soft, size: 0.05, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending }))); this.dust.frustumCulled = false; this.dust.renderOrder = 8; this.outside.add(this.dust);
  }
  /** Die beiden Leitwerksdüsen: gedrehte Glocke mit Hals und Spannring, dazu die gefaste Flosse mit Ruderspalt und Kühlschlitzen */
  podMeshes(mats) {
    for (const { s } of this.pods) {
      const x = s * 1.55, fin = panel(0.8, 0.42, 0.022, { r: 0.012, holes: [[0, -0.13, 0.68, 0.01], ...slots(s * 0.12, 0.07, 0.2, 0.09, 3)] }).translate(0, 0, -0.011).rotateX(-PI / 2), parts = { hull: [put(lathe([[0, 0.17], [0.06, 0.17], [0.12, -0.17], [0.106, -0.17], [0.05, 0.05], [0, 0.05]], 40, 0.004), x, -0.44, -3.1, PI / 2), put(fin, s * 1.22, -0.52, -2.95, 0, s * 0.3, s * 0.16)], frame: [put(panel(0.72, 0.36, 0.006, { r: 0.01 }).translate(0, 0, -0.003).rotateX(-PI / 2), s * 1.22, -0.52, -2.95, 0, s * 0.3, s * 0.16)], metal: [put(ring(0.0785, 0.004), x, -0.44, -3.04), put(ring(0.112, 0.006), x, -0.44, -3.25)] };
      for (const [k, l] of Object.entries(parts)) this.outside.add(new Mesh(this.bin.add(weld(l, [[x - 0.11, -0.55, -3.27, x + 0.11, -0.33, -2.93]])), mats[k]));
    }
  }
  seed(i, spread) { const a = Math.random() * 6.283, r = 2.6 + Math.random() * 11; this.pos[i * 3] = cos(a) * r; this.pos[i * 3 + 1] = sin(a) * r; this.pos[i * 3 + 2] = spread ? 4 - Math.random() * 44 : -40 - Math.random() * 6; }

  /** Kräftiger Ruck, etwa bei Stufentrennung */
  kick(a) { this.jolt = max(this.jolt, a); }

  update(dt, s) {
    this.t += dt; const t = this.t, b = s.body, th = Math.atan2(s.pos.y, s.pos.x), k = this.first ? 1 : 1 - exp(-dt * 5);
    // Ort über dem Planeten: Richtung mit höchstens 50 Grad je Sekunde nachführen
    this.th = this.first ? th : wrapPi(this.th + clamp(wrapPi(th - this.th), -50 * RAD * dt, 50 * RAD * dt)); const v = this.view; v.up.set(cos(this.th), sin(this.th), 0); const height = lerp(s.agl + 9, max(s.alt, 9), smooth(3000, 12000, s.alt)); v.height = this.first ? height : height + (v.height - height) * (1 - k);
    // Lage: Rolle, Kanzelneigung und Nase zu einer Drehung verbinden, dann weich dorthin
    this.rollTo = s.landed ? this.rollTo : rollGoal(s.dir, th, this.rollTo); this.roll = this.first ? this.rollTo : this.roll + clamp(this.rollTo - this.roll, -0.8 * dt, 0.8 * dt); attitude(s.dir, this.roll, canopyTilt(v.height, b.safeAlt), this.want);
    if (this.first) this.ship.copy(this.want); else { const a = this.ship.angleTo(this.want); if (a > 1e-5) this.ship.slerp(this.want, min(1 - exp(-dt * 6), 60 * RAD * dt / a)); } this.space.copy(this.ship).invert(); this.first = false;
    // Erschütterung: Schub, Luft, Hitze, Kurswechsel, alles in engen Grenzen
    const turn = abs(wrapPi(s.dir - this.lastDir)) / max(dt, 1e-3); this.lastDir = s.dir; if (s.auto.status !== this.lastStatus) { this.jolt = max(this.jolt, 0.35); this.lastStatus = s.auto.status; } this.jolt = max(0, this.jolt - dt * 0.9);
    const rough = s.landed ? s.thrust * 0.5 : s.thrust * (0.22 + 0.55 * s.air) + smooth(0.4, 1, s.hot) * 0.5 + (s.auto.on ? min(turn, 0.6) * 0.45 : 0) + this.jolt; this.shake += (min(rough, 1) - this.shake) * min(1, dt * 6); const j = this.calm ? 0 : this.shake, w = this.sway;
    // Ruhiges Atmen der Kamera plus Zittern. Summe der Anteile bleibt unter SWAY.
    w.x = SWAY.move * (0.22 * sin(t * 0.53) + 0.3 * j * sin(t * 31.7) * sin(t * 7.1)); w.y = SWAY.move * (0.34 * sin(t * 0.81 + 1) + 0.6 * j * sin(t * 37.1 + 2) * sin(t * 5.3)); w.pitch = SWAY.angle * (0.2 * sin(t * 0.61) + 0.4 * j * sin(t * 29.3) * sin(t * 6.7)); w.roll = SWAY.angle * (0.22 * sin(t * 0.37 + 2) + 0.25 * j * sin(t * 23.9)); w.yaw = SWAY.angle * (0.2 * sin(t * 0.43 + 4) - clamp(s.turn, -1, 1) * 0.25 * (this.calm ? 0 : 1)); v.drift.set(sin(t * 0.07) + w.x * 8, cos(t * 0.053) * 0.7 + w.y * 8, sin(t * 0.041) * 0.5);
    // Leitwerk glüht mit dem Autopiloten und beim Steuern auf
    const want = (s.auto.on ? 0.55 : 0.12) + s.thrust * 0.55 + min(turn * 1.2, 0.6); this.glow += (want - this.glow) * min(1, dt * 3.5); for (const p of this.pods) { const side = s.turn * p.s > 0 ? 0.5 : 0, q = (this.glow + side) * (0.92 + 0.08 * sin(t * 43 + p.s)); p.glow.material.color.copy(GLOW).multiplyScalar(q); p.glow.scale.setScalar(0.34 + 0.4 * min(q, 1.5)); }
    this.moveDust(dt, s);
  }
  moveDust(dt, s) {
    const v = s.landed ? 0 : 0.6 + min(16, s.speed / 260) + s.thrust * 6, show = s.landed ? 0 : 0.03 * smooth(300, 3000, s.agl) + 0.10 * s.thrust * smooth(300, 3000, s.agl) + 0.12 * s.air; // dicht über luftlosem Boden sähe Staub aus wie Sterne vor den Bergen
    this.dust.visible = show > 0.01; if (!this.dust.visible) return; const p = this.pos, c = this.rgb;
    for (let i = 0, k = 0; i < POOL; i++, k += 3) { p[k + 2] += v * dt; if (p[k + 2] > 4) this.seed(i, false); const a = show * smooth(-44, -26, p[k + 2]) * smooth(3, -3, p[k + 2]); c[k] = a * 0.8; c[k + 1] = a * 0.92; c[k + 2] = a; } this.aPos.needsUpdate = this.aRgb.needsUpdate = true;
  }
}
