// Baukasten für alles Gebaute im Cockpit: gefaste Körper, eingelassene Tafeln mit Schlitzen, gedrehte Teile, Rohre.
// Vor dem Zusammenlegen werden doppelte Ecken entfernt, danach wird die Umgebungsverdeckung in die Eckfarben gebacken.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { FASE } from '../core/tokens.js';
import { BufferAttribute, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, CylinderGeometry, Euler, ExtrudeGeometry, LatheGeometry, Matrix4, Mesh, Path, PlaneGeometry, Quaternion, RoundedBoxGeometry, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, mergeGeometries, mergeVertices } from './vendor/three.js';

/** Sammelt alles, was dispose() braucht. child() legt eine Untergruppe an, free() gibt Einzelnes vorzeitig frei. */
export class Bin {
  constructor() { this.items = new Set(); }
  add(x) { this.items.add(x); return x; }
  child() { return this.add(new Bin()); }
  free(x) { if (this.items.delete(x)) x.dispose(); }
  dispose() { for (const x of this.items) x.dispose(); this.items.clear(); }
}

const M4 = new Matrix4(), Q = new Quaternion(), E = new Euler(), S1 = new Vector3(1, 1, 1), at = new Vector3();
/** Geometrie strecken, drehen, verschieben und für das Zusammenlegen vereinheitlichen */
export const put = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = null) => { const n = g.index ? g.toNonIndexed() : g; if (n !== g) g.dispose(); return n.applyMatrix4(M4.compose(at.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), s ?? S1)); };
/** Gefaster Quader. Die Fase wird nie größer als das Teil selbst. */
export const box = (w, h, d, r = FASE.bauteil, n = FASE.segmente) => new RoundedBoxGeometry(w, h, d, n, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
export const capsule = (r, l, fein = 1) => new CapsuleGeometry(r, l, 3 + fein * 3, 10 + fein * 10);
export const ball = (r, fein = 1) => new SphereGeometry(r, 14 + fein * 10, 9 + fein * 6);
export const cylinder = (a, b, h, n = 24) => new CylinderGeometry(a, b, h, n);
export const ring = (r, t, arc = Math.PI * 2, n = 32) => new TorusGeometry(r, t, 8, Math.max(8, Math.round(n * arc / (Math.PI * 2))), arc);
/** Gedrehtes Teil aus einem Profil [Radius, Höhe] mit gebrochenen Kanten: Jede Ecke des Profils bekommt eine Fase. */
export function lathe(profile, n = 28, r = FASE.fein) {
  const p = []; profile.forEach(([x, y], i) => { const a = profile[i - 1], b = profile[i + 1]; if (!a || !b) { p.push(new Vector2(x, y)); return; } for (const q of [a, b]) { const l = Math.hypot(q[0] - x, q[1] - y), k = Math.min(r, l / 2.2) / l; p.push(new Vector2(x + (q[0] - x) * k, y + (q[1] - y) * k)); } }); return new LatheGeometry(p, n);
}
/** Rohr oder Schlauch durch die Punkte, mit rundem Bogen statt Knick */
export const hose = (points, r, n = 24, sides = 10) => new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, 'centripetal'), n, r, sides, false);

const corner = (P, pts, r) => { const n = pts.length; pts.forEach(([x, y], i) => { const [ax, ay] = pts[(i + n - 1) % n], [bx, by] = pts[(i + 1) % n], la = Math.hypot(ax - x, ay - y), lb = Math.hypot(bx - x, by - y), q = Math.min(r, la / 2.2, lb / 2.2), sx = x + (ax - x) / la * q, sy = y + (ay - y) / la * q; if (i) P.lineTo(sx, sy); else P.moveTo(sx, sy); P.quadraticCurveTo(x, y, x + (bx - x) / lb * q, y + (by - y) / lb * q); }); P.closePath(); return P; };
const rect = (x, y, w, h) => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];
/** Tafel mit Fase aus einem Umriss in der Ebene, dazu Durchbrüche [x, y, Breite, Höhe, Eckenradius]. Ohne Radius enden sie halbrund. Liegt bei z = 0 auf und ragt um depth heraus. */
export function plate(outline, depth, { holes = [], r = 0.02, fase = FASE.fein } = {}) {
  const f = Math.min(fase, depth / 2.1), s = corner(new Shape(), outline, r); for (const [x, y, w, h, q] of holes) s.holes.push(corner(new Path(), rect(x, y, w, h).reverse(), q ?? Math.min(w, h) / 2.2));
  return new ExtrudeGeometry(s, { depth: depth - 2 * f, bevelEnabled: true, bevelThickness: f, bevelSize: f, bevelOffset: -f, bevelSegments: FASE.segmente, curveSegments: 3 }).translate(0, 0, f);
}
export const panel = (w, h, depth, o) => plate(rect(0, 0, w, h), depth, o);
/** Umlaufender Rahmen mit einem Fenster in der Mitte */
export const bezel = (w, h, rim, depth) => plate(rect(0, 0, w + rim * 2, h + rim * 2), depth, { holes: [[0, 0, w, h, FASE.fein]], r: rim / 2 });
/** n Lüftungsschlitze untereinander, für plate({ holes }) */
export const slots = (x, y, w, h, n) => Array.from({ length: n }, (_, i) => [x, y + (i - (n - 1) / 2) * (h / n), w, h / n * 0.45]);

/** Texturkoordinaten in Metern, damit Tafeln und Riefen überall gleich groß sind */
function metric(g, scale) { const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i)); if (x > y && x > z) uv.setXY(i, p.getZ(i) * scale, p.getY(i) * scale); else if (y > z) uv.setXY(i, p.getX(i) * scale, p.getZ(i) * scale); else uv.setXY(i, p.getX(i) * scale, p.getY(i) * scale); } return g; }

// ---------- Umgebungsverdeckung ----------
const RAYS = []; for (let i = 0; i < 14; i++) { const z = (i + 0.5) / 14, r = Math.sqrt(1 - z * z), a = i * 2.39996; RAYS.push([Math.cos(a) * r, Math.sin(a) * r, z]); }
/**
 * Verdeckung je Ecke als Eckfarbe: Strahlen in den Halbraum über der Fläche gegen einfache Quader. Kostet nur beim Aufbau, nie im Bild.
 * boxes: [x0, y0, z0, x1, y1, z1]. hull: derselbe Aufbau, aber von innen gesehen (Raumhülle).
 */
export function bakeAO(g, boxes = [], hull = null, reach = 0.42, strength = 0.62) {
  const p = g.attributes.position, n = g.attributes.normal, col = new Uint8Array(p.count * 3); for (let i = 0; i < p.count; i++) {
    const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i), ox = p.getX(i) + nx * 0.012, oy = p.getY(i) + ny * 0.012, oz = p.getZ(i) + nz * 0.012, s = nz >= 0 ? 1 : -1, a = -1 / (s + nz), b = nx * ny * a, tx = 1 + s * nx * nx * a, ty = s * b, tz = -s * nx, bx = b, by = s + ny * ny * a, bz = -ny; let sum = 0;
    if (boxes.length || hull) for (const [u, v, w] of RAYS) {
      const dx = tx * u + bx * v + nx * w, dy = ty * u + by * v + ny * w, dz = tz * u + bz * v + nz * w; let t = reach;
      for (const q of boxes) { const ax = (q[0] - ox) / dx, cx = (q[3] - ox) / dx, ay = (q[1] - oy) / dy, cy = (q[4] - oy) / dy, az = (q[2] - oz) / dz, cz = (q[5] - oz) / dz, near = Math.max(Math.min(ax, cx), Math.min(ay, cy), Math.min(az, cz)), far = Math.min(Math.max(ax, cx), Math.max(ay, cy), Math.max(az, cz)); if (near > 0 && near < far && near < t) t = near; }
      if (hull) t = Math.min(t, Math.max(((dx > 0 ? hull[3] : hull[0]) - ox) / dx, 0), Math.max(((dy > 0 ? hull[4] : hull[1]) - oy) / dy, 0), Math.max(((dz > 0 ? hull[5] : hull[2]) - oz) / dz, 0)); sum += (1 - t / reach) ** 1.5;
    }
    col.fill(Math.round(255 * (1 - strength * sum / RAYS.length)), i * 3, i * 3 + 3);
  }
  g.setAttribute('color', new BufferAttribute(col, 3, true)); return g;
}
/** Eine Liste von Teilen zu einem Netz: zusammenlegen, doppelte Ecken entfernen, Verdeckung backen */
export function weld(list, boxes, hull) { const a = list.length > 1 ? mergeGeometries(list) : list[0], g = mergeVertices(a, 1e-5); for (const x of list) if (x !== g) x.dispose(); if (a !== g) a.dispose(); return bakeAO(g, boxes, hull); }

/** Sammelt Teile je Werkstoff und legt sie zu je einem Netz zusammen */
export class Kit {
  constructor() { this.parts = new Map(); this.m = new Matrix4(); this.q = new Quaternion(); this.a = new Vector3(); this.b = new Vector3(); this.x = new Vector3(); this.y = new Vector3(); this.z = new Vector3(); this.rivets = []; }
  put(mat, g, scale = 1.6) { const n = g.index ? g.toNonIndexed() : g; if (n !== g) g.dispose(); if (!n.attributes.uv) n.setAttribute('uv', new BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2)); metric(n, scale); if (!this.parts.has(mat)) this.parts.set(mat, []); this.parts.get(mat).push(n); return this; }
  add(mat, g, x, y, z, rx = 0, ry = 0, rz = 0, scale) { return this.put(mat, put(g, x, y, z, rx, ry, rz), scale); }
  box(mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, r = FASE.bauteil) { const g = box(w, h, d, r); if (rz) g.rotateZ(rz); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); return this.put(mat, g.translate(x, y, z)); }
  /** Strebe von a nach b, mit Nieten auf der Innenseite */
  bar(mat, a, b, w, d, rivets = true) {
    this.a.set(...a); this.b.set(...b); const l = this.z.subVectors(this.b, this.a).length(); this.z.divideScalar(l); this.y.addVectors(this.a, this.b).multiplyScalar(-0.5); this.y.addScaledVector(this.z, -this.y.dot(this.z)).normalize(); this.x.crossVectors(this.y, this.z); this.m.makeBasis(this.x, this.y, this.z).setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); this.put(mat, box(w, d, l + w * 0.7).applyMatrix4(this.m), 2.2);
    if (rivets) for (let s = 0.07; s < l - 0.04; s += 0.23) for (const e of w > 0.05 ? [-1, 1] : [0]) this.rivets.push([new Vector3(...a).addScaledVector(this.z, s).addScaledVector(this.x, e * w * 0.3).addScaledVector(this.y, d / 2), this.y.clone()]);
    return this;
  }
  /** Wandfläche aus vier Ecken gegen den Uhrzeigersinn, gesehen vom Innenraum. Unterteilt, damit die gebackene Verdeckung Stützpunkte hat. */
  quad(mat, a, b, c, d, scale = 1, cell = 0.17) {
    const [A, B, C, D] = [a, b, c, d].map((p) => new Vector3(...p)), nx = Math.max(1, Math.ceil(Math.max(A.distanceTo(B), D.distanceTo(C)) / cell)), ny = Math.max(1, Math.ceil(Math.max(A.distanceTo(D), B.distanceTo(C)) / cell)), pos = [], P = (i, j) => { const l = this.a.lerpVectors(A, D, j / ny), r = this.b.lerpVectors(B, C, j / ny); return l.lerp(r, i / nx).toArray(); };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const [p, q, r, s] = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; pos.push(...p, ...q, ...r, ...p, ...r, ...s); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); const n = this.x.subVectors(B, A).cross(this.y.subVectors(D, A)); if (n.lengthSq() < 1e-9) n.subVectors(C, B).cross(this.y.subVectors(A, B)); n.normalize(); const nor = new Float32Array(pos.length); for (let i = 0; i < nor.length; i += 3) n.toArray(nor, i); g.setAttribute('normal', new BufferAttribute(nor, 3)); return this.put(mat, g, scale);
  }
  /** Rahmen einer Wandfläche: x entlang der Unterkante, z in den Raum. Liefert Maße und eine Matrix zum Aufsetzen. */
  face(a, b, c, d) { const A = new Vector3(...a), B = new Vector3(...b), x = B.clone().sub(A).normalize(), z = x.clone().cross(new Vector3(...d).sub(A)).normalize(), y = z.clone().cross(x), o = [a, b, c, d].reduce((s, p) => s.add(this.a.set(...p)), new Vector3()).multiplyScalar(0.25); const m = new Matrix4().makeBasis(x, y, z).setPosition(o), inv = m.clone().invert(); return { m, pts: [a, b, c, d].map((p) => { const q = new Vector3(...p).applyMatrix4(inv); return [q.x, q.y, q.z]; }) }; }
  /** Aufgesetzte Tafel auf einer Wandfläche, ringsum um gap eingerückt, mit Durchbrüchen vor dunklem Grund und Schrauben in den Ecken */
  cover(mat, corners, { gap = 0.055, depth = 0.014, holes = [], screws = true, scale = 1 } = {}) {
    const f = this.face(...corners), lift = Math.max(0, ...f.pts.map((p) => p[2])), n = f.pts.length, in2 = f.pts.map(([x, y], i) => { const [ax, ay] = f.pts[(i + n - 1) % n], [bx, by] = f.pts[(i + 1) % n], la = Math.hypot(ax - x, ay - y) || 1, lb = Math.hypot(bx - x, by - y) || 1, ux = (ax - x) / la, uy = (ay - y) / la, vx = (bx - x) / lb, vy = (by - y) / lb, s = Math.abs(ux * vy - uy * vx) || 1; return [x + (ux + vx) * gap / s, y + (uy + vy) * gap / s]; });
    this.put(mat, plate(in2, depth, { holes }).translate(0, 0, lift - 0.002).applyMatrix4(f.m), scale); for (const [x, y, w, h] of holes) this.put('black', new PlaneGeometry(w * 1.02, h * 1.1).translate(x, y, lift + 0.0015).applyMatrix4(f.m)); const c = in2.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]), N = new Vector3().setFromMatrixColumn(f.m, 2);
    if (screws) for (const [x, y] of in2) { const l = Math.hypot(c[0] - x, c[1] - y), k = 0.034 / l; this.rivets.push([new Vector3(x + (c[0] - x) * k, y + (c[1] - y) * k, lift + depth - 0.002).applyMatrix4(f.m), N]); } return this;
  }
  tube(mat, r, points, joints = 'metal') { const l = points.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1], p[2] - points[i - 1][2]) : 0), 0); this.put(mat, hose(points, r, Math.min(48, Math.max(8, Math.round(l / 0.07))), 14)); this.x.set(0, 1, 0); for (let i = 0; i < points.length; i++) { const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)]; this.q.setFromUnitVectors(this.x, this.z.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()); this.put(joints, lathe([[r * 0.98, -r * 0.8], [r * 1.4, -r * 0.8], [r * 1.4, r * 0.8], [r * 0.98, r * 0.8]], 14, 0.002).applyQuaternion(this.q).translate(...points[i])); } return this; }
  /** Je Werkstoff ein einziges Netz, das hält die Zahl der Zeichenaufrufe klein */
  finish(bin, mats, group, boxes, hull) { for (const [k, l] of this.parts) { const g = bin.add(weld(l, k === 'glass' ? [] : boxes, k === 'glass' ? null : hull)), m = new Mesh(g, mats[k]); m.castShadow = k !== 'glass'; m.receiveShadow = true; if (k === 'glass') m.renderOrder = 12; group.add(m); } }
}
