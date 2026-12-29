// Bahnkarte: Himmelskörper, Schiffe, Bahnvorhersage und Manöverknoten. Rechnet in Metern, zeichnet in CSS-Pixeln.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { P as FARBE, al, schrift, FORM } from '../core/tokens.js';
import { TAU, clamp, wrapPi, mod, fmtDist, fmtDur, hash2 } from '../core/util.js';
import { BODIES, BODY_LIST, bodyRel, bodyAbs } from '../data/bodies.js';
import { predict, Orbit } from '../sim/orbit.js';
import { drawPlanet } from './skygl.js';

const { cos, sin, hypot, atan2, abs, min, max, sqrt, tan, PI } = Math;
const COL = { bahn: FARBE.creme, plan: FARBE.rot4, p: [FARBE.creme, FARBE.gold3, FARBE.moos4, FARBE.petrol5, FARBE.beere3], ap: FARBE.petrol5, pe: FARBE.gold3 };
const FONT = (n, b) => schrift(n, { fett: !!b });

/** Zeitpunkt, zu dem die Bahn die wahre Anomalie nu nach tMin durchläuft. */
export function timeAt(o, nu, tMin) {
  if (o.a > 0) { const E = 2 * atan2(sqrt(1 - o.e) * sin(nu / 2), sqrt(1 + o.e) * cos(nu / 2)), t = o.tp + (E - o.e * sin(E)) / o.n; return t + Math.ceil((tMin - t) / o.T) * o.T; }
  const H = 2 * Math.atanh(clamp(sqrt((o.e - 1) / (o.e + 1)) * tan(nu / 2), -0.999999, 0.999999)); return o.tp + (o.e * Math.sinh(H) - H) / o.n;
}
const nuOf = (o, t) => { const p = o.at(t); return o.dir * wrapPi(atan2(p.y, p.x) - o.w); };

export class MapView {
  constructor(root, game, mission = null, { onPick = () => {}, onNode = () => {} } = {}) {
    this.g = game; this.m = mission; this.onPick = onPick; this.onNode = onNode; this.root = root;
    this.cv = root.appendChild(document.createElement('canvas')); this.cv.className = 'karte'; this.c = this.cv.getContext('2d');
    this.focus = mission ? 'schiff' : 'sonne'; this.ox = 0; this.oy = 0; this.z = 1e-6; this.zt = 1e-6; this.t = 0; this.hits = []; this.sel = null; this.path = []; this.edit = true; this.pad = { l: 0, r: 0, t: 0, b: 0 };
    this.pt = new Map(); this.bind(); this.resize(); this.frameAll();
  }
  destroy() { this.cv.remove(); }
  resize() { const d = min(window.devicePixelRatio || 1, 2); this.w = this.root.clientWidth || 1; this.h = this.root.clientHeight || 1; this.d = d; this.cv.width = Math.round(this.w * d); this.cv.height = Math.round(this.h * d); }
  get ut() { return this.m ? this.m.f.ut : this.g.S.ut; }
  get craft() { return this.m && !this.m.f.over ? this.m.f.craft : null; }

  // ---------- Orte ----------
  /** Ort eines Himmelskörpers. Künftige Begegnungen werden relativ zum heutigen Ort des Bezugskörpers gezeigt. */
  pos(b, t = this.ut) {
    if (t === this.ut || !this.craft) return bodyAbs(b, this.ut); const keep = new Set(); for (let k = this.craft.body; k; k = k.par) keep.add(k);
    let x = 0, y = 0; for (let k = b; k; k = k.par) { if (keep.has(k)) { const p = bodyAbs(k, this.ut); return { x: x + p.x, y: y + p.y }; } const r = bodyRel(k, t); x += r.x; y += r.y; } return { x, y };
  }
  center() { const f = this.focus; if (f === 'schiff') { const c = this.craft; if (c) { const p = bodyAbs(c.body, this.ut); return { x: p.x + c.x, y: p.y + c.y }; } return bodyAbs(BODIES.erde, this.ut); } return bodyAbs(BODIES[f], this.ut); }
  /** Weltort → Bildschirm, y nach oben wie bei Landkarten üblich gespiegelt nicht nötig: gleiche Drehrichtung wie im Flug. */
  sx(x) { return this.cx + (x - this.fx) * this.z; }
  sy(y) { return this.cy + (y - this.fy) * this.z; }

  /** Ausschnitt so wählen, dass die aktuelle Bahn gut passt. */
  frameAll(body) {
    const c = this.craft; let R; this.ox = this.oy = 0; const s = min(this.w - this.pad.l - this.pad.r, this.h - this.pad.t - this.pad.b) * 0.42;
    if (body) { this.focus = body.id; R = body.star ? BODIES.mars.a * 1.15 : body.children.length ? max(...body.children.map((k) => k.a)) * 1.12 : body.R * 3.4; if (!body.star && body.children.some((k) => k.a > body.R * 80)) R = min(R, body.R * 90); }
    else if (c) { this.focus = c.body.id; const o = c.landed ? null : (this.plan?.[0]?.body === c.body ? this.plan[0].orb : c.orbit(this.ut)); R = max(c.body.R * 1.7, o ? (o.a > 0 ? min(o.ra, c.body.soi || 1e15) : max(o.rp * 3, c.r * 1.3)) * 1.12 : 0); if (c.body.star) R = max(o?.ra < 1e14 ? o.ra : c.r, BODIES.mars.a) * 1.1; }
    else R = BODIES.mars.a * 1.2;
    this.zt = clamp(s / R, 1e-10, 0.02); if (!this.ready) { this.z = this.zt; this.ready = true; }
  }
  setFocus(id) { this.focus = id; this.ox = this.oy = 0; if (id !== 'schiff') this.frameAll(BODIES[id]); }

  // ---------- Bedienung ----------
  bind() {
    const e = this.cv, P = (ev) => { const r = e.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; };
    e.addEventListener('wheel', (ev) => { ev.preventDefault(); this.zoomAt(P(ev), Math.exp(-ev.deltaY * (ev.ctrlKey ? 0.01 : 0.0016))); }, { passive: false });
    e.addEventListener('pointerdown', (ev) => { try { e.setPointerCapture(ev.pointerId); } catch { /* synthetische Ereignisse */ } const p = P(ev); this.pt.set(ev.pointerId, p); this.moved = 0; this.grab = this.pt.size === 1 ? this.handleAt(p) : null; });
    e.addEventListener('pointermove', (ev) => {
      const p = P(ev), q = this.pt.get(ev.pointerId); this.mouse = p; if (!q) { e.style.cursor = this.handleAt(p) || this.hitAt(p) || this.orbitAt(p) ? 'pointer' : 'grab'; return; }
      const dx = p.x - q.x, dy = p.y - q.y; this.moved += abs(dx) + abs(dy);
      if (this.pt.size === 2) { const o = [...this.pt.entries()].find(([k]) => k !== ev.pointerId)[1], a = hypot(q.x - o.x, q.y - o.y), b = hypot(p.x - o.x, p.y - o.y); this.zoomAt({ x: (p.x + o.x) / 2, y: (p.y + o.y) / 2 }, b / max(a, 10), true); this.ox -= dx / 2 / this.z; this.oy -= dy / 2 / this.z; }
      else if (this.grab) this.dragHandle(this.grab, dx, dy, p); else if (this.moved > 5) { this.ox -= dx / this.z; this.oy -= dy / this.z; e.style.cursor = 'grabbing'; }
      this.pt.set(ev.pointerId, p);
    });
    const up = (ev) => { const p = P(ev), had = this.pt.delete(ev.pointerId); if (had && this.moved < 7 && !this.pt.size && ev.type === 'pointerup') this.tap(p); this.grab = null; };
    e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up);
    e.addEventListener('dblclick', (ev) => { const h = this.hitAt(P(ev)); if (h?.body) this.setFocus(h.body.id); });
  }
  zoomAt(p, k, now) { const z1 = clamp(this.zt * k, 1e-10, 0.02), r = 1 / this.zt - 1 / z1, X = p.x - this.cx0(), Y = p.y - this.cy0(); this.ox += X * r; this.oy += Y * r; this.zt = z1; if (now) this.z = z1; }
  cx0() { return (this.w + this.pad.l - this.pad.r) / 2; }
  cy0() { return (this.h + this.pad.t - this.pad.b) / 2; }
  hitAt(p) { let b = null; for (const h of this.hits) { const d = hypot(h.x - p.x, h.y - p.y) - h.r; if (d < 14 && (!b || d + (h.pri ?? 0) < b.d)) b = { ...h, d: d + (h.pri ?? 0) }; } return b; }
  /** Nächster Punkt auf der eigenen Bahn. */
  orbitAt(p) { if (!this.edit || !this.craft || this.craft.landed) return null; let b = null; for (const s of this.line ?? []) { const d = hypot(s.x - p.x, s.y - p.y); if (d < 15 && (!b || d < b.d)) b = { ...s, d }; } return b; }
  tap(p) {
    const h = this.hitAt(p); if (h && !h.node) { this.sel = h; this.onPick(h); return; }
    const o = this.orbitAt(p); if (o && !this.m.f.auto) { const t = timeAt(o.orb, o.nu, this.ut + 20); if (!(t > this.ut)) return; if (this.m.f.node) this.m.f.node.t = t; else this.m.f.node = { t, pro: 0, rad: 0 }; this.onNode(); return; }
    this.sel = null; this.onPick(null);
  }
  handleAt(p) { for (const h of this.handles ?? []) if (hypot(h.x - p.x, h.y - p.y) < 15) return h; return null; }
  dragHandle(h, dx, dy, p) {
    const n = this.m.f.node; if (!n || this.m.f.auto) return;
    if (h.k === 't') { const o = this.orbitAt(p); if (o) { const t = timeAt(o.orb, o.nu, this.ut + 5); if (t > this.ut) n.t = t; } }
    else { const d = (dx * h.ux + dy * h.uy) * h.s, v = d * max(0.6, (abs(n.pro) + abs(n.rad)) * 0.01); n[h.k] = Math.round((n[h.k] + v) * 10) / 10; }
    this.onNode();
  }

  // ---------- Vorhersage ----------
  refresh() {
    const f = this.m.f, c = this.craft; if (!c || c.landed) { this.path = []; this.plan = null; return; }
    const n = f.node, key = [c.rail ? c.rail.tp + ':' + c.rail.a : 'p' + (this.tick >> 3), c.body.id, n?.t, n?.pro, n?.rad, this.sel?.body?.id].join('|'); this.tick = (this.tick ?? 0) + 1; if (key === this.key) return; this.key = key;
    this.path = predict(c.body, c, f.ut, { patches: 4 }); this.plan = null;
    if (n && n.t > f.ut) { const v = f.nodeVec(n); if (abs(n.pro) + abs(n.rad) > 0.01) this.plan = predict(c.body, c, f.ut, { patches: 5, node: { t: n.t, dvx: v.x, dvy: v.y } }).slice(1); }
    this.near = this.approach(this.plan ?? this.path);
  }
  /** Engste Annäherung an einen Mond oder Planeten, den die Bahn verfehlt. Damit lässt sich von Hand zielen. */
  approach(list) {
    const p = list.at(-1); if (!p || p.end === 'ein' || p.end === 'aus' || this.m.f.phys) return null; const o = p.orb, span = min(p.t1, p.t0 + (o.a > 0 ? o.T : 4e8)) - p.t0; let best = null; if (!(span > 0) || !Number.isFinite(span)) return null;
    for (const b of BODY_LIST) {
      if (b.par !== p.body || this.anc(b) || list.some((x) => x.body === b) || b.a < o.rp * 0.6 || (o.a > 0 && b.a > o.ra * 1.6)) continue; const gap = (t) => { const s = o.at(t), q = bodyRel(b, t); return hypot(s.x - q.x, s.y - q.y); }, n = 160, h = span / n; let t = p.t0, d = Infinity;
      for (let i = 0; i <= n; i++) { const g = gap(p.t0 + i * h); if (g < d) { d = g; t = p.t0 + i * h; } }
      let lo = max(p.t0, t - h), hi = min(p.t0 + span, t + h); for (let i = 0; i < 28; i++) { const u = lo + (hi - lo) * 0.382, v = lo + (hi - lo) * 0.618; if (gap(u) < gap(v)) hi = v; else lo = u; }
      t = (lo + hi) / 2; d = gap(t); const mine = this.sel?.body === b; if (mine || (d < b.a * 0.8 && !best?.mine && (!best || d / b.soi < best.d / best.body.soi))) best = { body: b, t, d, p, mine };
    }
    return best;
  }

  // ---------- Zeichnen ----------
  frame(dt) {
    this.t += dt; const c = this.c, k = 1 - Math.exp(-dt * 9), lz = Math.log(this.zt / this.z); this.z = abs(lz) < 1e-3 ? this.zt : this.z * Math.exp(lz * k);
    const f = this.center(); this.fx = f.x + this.ox; this.fy = f.y + this.oy; this.cx = this.cx0(); this.cy = this.cy0(); this.hits = []; this.labels = []; this.handles = [];
    c.setTransform(this.d, 0, 0, this.d, 0, 0); c.fillStyle = FARBE.kohle; c.fillRect(0, 0, this.w, this.h); this.backdrop(c);
    if (this.m) this.refresh();
    for (const b of BODY_LIST) if (b.par) this.orbitOf(b);
    this.others(); if (this.craft && !this.craft.landed) this.paths();
    for (const b of BODY_LIST) this.bodyOf(b);
    this.surfaceMarks(); this.ghosts(); if (this.craft) this.marks(); this.drawLabels();
  }
  backdrop(c) {
    for (let i = 0; i < 150; i++) { const x = mod(hash2(i, 1) * 2600 - this.fx * this.z * 0.0, this.w), y = hash2(i, 2) * this.h, r = hash2(i, 3); c.fillStyle = al(FARBE.see6, 0.12 + r * 0.3); c.fillRect(x, y, r > 0.9 ? 2 : 1, r > 0.9 ? 2 : 1); }
    // Abstandskreise wie auf Radarpapier
    const fb = this.focus === 'schiff' ? this.craft?.body ?? BODIES.erde : BODIES[this.focus], p = this.pos(fb), step = 10 ** Math.floor(Math.log10(this.h * 0.7 / this.z)), n = this.h * 0.7 / this.z / step; c.strokeStyle = al(FARBE.petrol4, 0.1); c.lineWidth = FORM.haar;
    for (let i = 1; i <= 9; i++) if (n < 4 || i % 2 === 0) { this.circle(this.sx(p.x), this.sy(p.y), i * step * this.z); c.stroke(); }
  }
  /** Kreis, bei riesigen Radien nur der sichtbare Bogen. */
  circle(x, y, r) {
    const c = this.c; c.beginPath(); if (r < 5000) { c.arc(x, y, r, 0, TAU); return; }
    const a = atan2(this.h / 2 - y, this.w / 2 - x), h = min(PI, (this.w + this.h) / r); for (let i = 0; i <= 80; i++) { const q = a - h + 2 * h * i / 80, X = x + r * cos(q), Y = y + r * sin(q); if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }
  }
  shown(b) { return !b.par || b.a * this.z > (b.par.star ? 9 : 16); }
  orbitOf(b) {
    if (!this.shown(b)) return; const c = this.c, p = this.pos(b.par), r = b.a * this.z, sicht = clamp(r / 60, 0.2, 1) * (r > 40000 ? 0.4 : 1), sel = this.sel?.body === b; this.circle(this.sx(p.x), this.sy(p.y), r); c.strokeStyle = sel ? FARBE.creme : b.dot; c.globalAlpha = (sel ? 0.95 : 0.42) * sicht; c.lineWidth = sel ? FORM.strich : FORM.haar; c.stroke(); c.globalAlpha = 1;
    if (b.soi * this.z > 22) { const q = this.pos(b); this.circle(this.sx(q.x), this.sy(q.y), b.soi * this.z); c.strokeStyle = b.dot; c.globalAlpha = 0.28; c.setLineDash([3, 6]); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
  }
  bodyOf(b, t, ghost) {
    if (!this.shown(b)) return; const c = this.c, p = this.pos(b, t), x = this.sx(p.x), y = this.sy(p.y), r = max(b.R * this.z, b.star ? 7 : b.par?.star ? 4 : 2.8); if (x < -r - 40 || y < -r - 40 || x > this.w + r + 40 || y > this.h + r + 40) return;
    c.globalAlpha = ghost ? 0.4 : 1; if (b.atmo && b.atmo.h * this.z > 1.5) { this.circle(x, y, (b.R + b.atmo.h) * this.z); c.fillStyle = b.atmo.sky[0]; c.globalAlpha = 0.16; c.fill(); c.globalAlpha = ghost ? 0.4 : 1; }
    if (r > 6 || b.star) drawPlanet(c, b.id, x, y, r, r > 150 ? 640 : r > 60 ? 320 : 128); else { c.fillStyle = b.dot; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    c.globalAlpha = 1; if (ghost) return; this.hits.push({ x, y, r, body: b, pri: b.par?.star || b.star ? 0 : 3 });
    if (this.sel?.body === b) { c.strokeStyle = FARBE.creme; c.lineWidth = FORM.strich; const q = r + 7 + sin(this.t * 4) * 1.5; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x, y, q, i * PI / 2 + 0.35, (i + 1) * PI / 2 - 0.35); c.stroke(); } }
    if (r < 340) this.labels.push({ x: x, y: y + r + 13, s: b.name, col: FARBE.see6, size: b.star || b.par.star ? 12 : 11, w: b.par?.star || b.star ? 3 : 1 });
  }
  /** Linie einer Teilbahn. Merkt sich Stützpunkte zum Anklicken. */
  conic(p, at, col, dash, width, keep) {
    const o = p.orb, c = this.c, X = this.sx(at.x), Y = this.sy(at.y); let n0 = nuOf(o, p.t0), n1; const end = p.t1 < Infinity && !(o.a > 0 && p.t1 - p.t0 >= o.T * 0.999) && (p.end !== 'nix' || o.a < 0);
    if (end) { n1 = nuOf(o, p.t1); if (n1 < n0) n1 += TAU; } else n1 = n0 + TAU; if (o.a < 0) { const lim = Math.acos(-1 / o.e) * 0.9995; n0 = clamp(n0, -lim, lim); if (!end) n1 = lim; }
    const N = 260, pts = []; for (let i = 0; i <= N; i++) { let u = i / N; u = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u); const nu = n0 + (n1 - n0) * u, q = o.point(nu); if (!(q.r > 0)) continue; pts.push({ x: X + q.x * this.z, y: Y + q.y * this.z, nu: wrapPi(nu), orb: o }); }
    c.beginPath(); let on = false; for (const q of pts) { if (abs(q.x) > 3e6 || abs(q.y) > 3e6) { on = false; continue; } if (on) c.lineTo(q.x, q.y); else { c.moveTo(q.x, q.y); on = true; } }
    c.strokeStyle = al(FARBE.see1, 0.55); c.lineWidth = width + 2.5; c.setLineDash([]); c.stroke(); c.strokeStyle = col; c.lineWidth = width; c.setLineDash(dash); c.lineDashOffset = -this.t * 14; c.stroke(); c.setLineDash([]); if (keep) this.line = pts; return pts;
  }
  /** Verlauf der eigenen Bahn und des geplanten Manövers. */
  paths() {
    this.line = []; const f = this.m.f, all = [[this.path, false], [this.plan ?? [], true]];
    for (const [list, plan] of all) list.forEach((p, i) => {
      if (!plan && this.plan && i > 0) return; const at = this.pos(p.body, i || plan ? p.t0 : this.ut); this.conic(p, at, plan ? (i ? COL.p[(i + 1) % 5] : COL.plan) : COL.p[i % 5], plan || i ? [8, 6] : [], plan ? 2.2 : i ? 1.8 : 2.2, !plan && !i); this.apsides(p, at, plan || i > 0, plan ? COL.plan : COL.p[i % 5]);
      if (p.end === 'boden') { const q = p.orb.at(p.t1); this.cross(this.sx(at.x + q.x), this.sy(at.y + q.y), FARBE.rot4); }
      if (p.end === 'ein' || p.end === 'aus') { const q = p.orb.at(p.t1), x = this.sx(at.x + q.x), y = this.sy(at.y + q.y); this.dot(x, y, 3.5, COL.p[(i + 1) % 5]); this.labels.push({ x, y: y - 9, s: `${p.end === 'ein' ? 'Ankunft ' + p.next.name : 'Verlässt ' + p.body.name} in ${fmtDur(p.t1 - f.ut)}`, col: COL.p[(i + 1) % 5], size: 11, w: 5 }); }
    });
  }
  apsides(p, at, later, col) {
    const o = p.orb, b = p.body, t = p.t0, put = (nu, s, c) => { const when = timeAt(o, nu, t), q = o.point(nu); if (!(when >= t - 1 && when <= p.t1 + 1) || q.r < b.R * 0.98 || q.r > (b.soi ?? 1e15) || !Number.isFinite(q.r)) return; const x = this.sx(at.x + q.x), y = this.sy(at.y + q.y); if (this.z * q.r < 24) return; this.dot(x, y, 3.2, c); this.labels.push({ x, y: y - 9, s: `${b === this.craft.body ? '' : b.name + ', '}${s} ${fmtDist(q.r - b.R)}`, col: c, size: 11, w: b === this.craft.body ? (later ? 3.5 : 4) : 5.5 }); };
    if (o.e > 0.0015) { put(0, 'Tiefpunkt', later ? col : COL.pe); if (o.a > 0) put(PI, 'Scheitel', later ? col : COL.ap); }
  }
  /** Zielkörper am künftigen Begegnungsort. */
  ghosts() { const list = [...(this.plan ?? this.path)]; list.forEach((p, i) => { if ((i || this.plan) && p.body !== this.craft.body && p.body.par && !this.anc(p.body)) this.bodyOf(p.body, p.t0, true); });
    const n = this.near, c = this.c; if (!n || n.body.a * this.z < 16) return; const at = this.pos(n.p.body, n.p.t0), s = n.p.orb.at(n.t), q = this.pos(n.body, n.t), x = this.sx(at.x + s.x), y = this.sy(at.y + s.y), X = this.sx(q.x), Y = this.sy(q.y);
    this.bodyOf(n.body, n.t, true); c.strokeStyle = al(FARBE.beere3, 0.75); c.lineWidth = FORM.haar; c.setLineDash([2, 4]); c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); c.setLineDash([]); this.dot(x, y, 3, FARBE.beere3); this.labels.push({ x: X, y: Y - 14, s: `${n.body.name}, Abstand ${fmtDist(max(0, n.d - n.body.R))}`, col: FARBE.beere3, size: 11, w: 6 });
  }
  anc(b) { for (let k = this.craft?.body; k; k = k.par) if (k === b) return true; return false; }
  dot(x, y, r, col) { const c = this.c; c.fillStyle = FARBE.kohle; c.beginPath(); c.arc(x, y, r + 1.6, 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  cross(x, y, col) { const c = this.c; c.strokeStyle = col; c.lineWidth = FORM.strich; c.beginPath(); c.moveTo(x - 5, y - 5); c.lineTo(x + 5, y + 5); c.moveTo(x + 5, y - 5); c.lineTo(x - 5, y + 5); c.stroke(); }
  ship(x, y, a, col, r = 7) { const c = this.c; c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(r * 1.3, 0); c.lineTo(-r * 0.8, r * 0.75); c.lineTo(-r * 0.4, 0); c.lineTo(-r * 0.8, -r * 0.75); c.closePath(); c.strokeStyle = FARBE.kohle; c.lineWidth = FORM.saum; c.stroke(); c.fillStyle = col; c.fill(); c.restore(); }
  /** Andere Schiffe, Stationen und Satelliten. */
  others() {
    const S = this.g.S, c = this.c, t = this.ut, ring = (b, r, a) => { const p = this.pos(b); if (r * this.z < 7) return; this.circle(this.sx(p.x), this.sy(p.y), r * this.z); c.strokeStyle = al(FARBE.petrol5, a); c.lineWidth = FORM.haar; c.stroke(); };
    for (const s of S.stations) { const b = BODIES[s.body]; if (!this.shown(b) || s.a * this.z < 9) continue; ring(b, s.a, 0.25); const p = this.pos(b), th = s.ph + t * sqrt(b.mu / s.a ** 3), x = this.sx(p.x + s.a * cos(th)), y = this.sy(p.y + s.a * sin(th)); c.fillStyle = FARBE.petrol5; c.fillRect(x - 5, y - 1.4, 10, 2.8); c.fillRect(x - 1.4, y - 5, 2.8, 10); this.hits.push({ x, y, r: 6, station: s, pri: -2 }); this.labels.push({ x, y: y - 9, s: s.name, col: FARBE.petrol5, size: 10.5, w: 2 }); }
    S.sats.forEach((s, i) => { const b = BODIES[s.body], a = b.R + b.lowOrbit * (1 + 0.12 * (i % 5)) + 9e3 * (i % 7); if (!this.shown(b) || a * this.z < 12) return; const p = this.pos(b), th = i * 2.4 + t * sqrt(b.mu / a ** 3), x = this.sx(p.x + a * cos(th)), y = this.sy(p.y + a * sin(th)); c.fillStyle = FARBE.petrol4; c.fillRect(x - 1.8, y - 1.8, 3.6, 3.6); this.hits.push({ x, y, r: 3, sat: s, pri: 4 }); });
    for (const s of S.ships) { const b = BODIES[s.body]; if (!this.shown(b)) continue; const p = this.pos(b); let x = s.s[0], y = s.s[1], a; if (s.landed) { a = atan2(y, x); } else { const o = this.shipOrbit(s, b), q = o.at(t); x = q.x; y = q.y; a = atan2(q.vy, q.vx); if (hypot(x, y) * this.z > 10) this.conic({ orb: o, t0: t, t1: Infinity, end: 'nix' }, p, al(FARBE.petrol5, 0.5), [], 1.2); } const X = this.sx(p.x + x), Y = this.sy(p.y + y); if (hypot(x, y) * this.z < 7) continue; this.ship(X, Y, a, FARBE.petrol5, 6); this.hits.push({ x: X, y: Y, r: 7, ship: s, pri: -3 }); this.labels.push({ x: X, y: Y - 11, s: s.name, col: FARBE.petrol5, size: 10.5, w: 2.5 }); }
  }
  shipOrbit(s, b) { this.so ??= new WeakMap(); let e = this.so.get(s); if (!e || e.k !== s.ut) { e = { k: s.ut, o: new Orbit(b.mu, s.s[0], s.s[1], s.s[2], s.s[3], s.ut) }; this.so.set(s, e); } return e.o; }
  surfaceMarks() {
    const S = this.g.S, c = this.c; for (const b of S.bases) { const k = BODIES[b.body]; if (!this.shown(k) || k.R * this.z < 7) continue; const p = this.pos(k), x = this.sx(p.x + k.R * cos(b.th)), y = this.sy(p.y + k.R * sin(b.th)); c.save(); c.translate(x, y); c.rotate(b.th + PI / 2); c.fillStyle = FARBE.kohle; c.beginPath(); c.arc(0, -1, 8, PI, 0); c.lineTo(8, 1.5); c.lineTo(-8, 1.5); c.fill(); c.fillStyle = FARBE.moos4; c.beginPath(); c.arc(0, -1, 6, PI, 0); c.fill(); c.restore(); this.hits.push({ x, y, r: 7, base: b, pri: -3 }); this.labels.push({ x, y: y - 11, s: b.name, col: FARBE.moos4, size: 10.5, w: 2.5 }); }
    if (BODIES.erde.R * this.z > 30) { const k = BODIES.erde, p = this.pos(k), x = this.sx(p.x), y = this.sy(p.y - k.R); this.dot(x, y, 3, FARBE.rot3); this.labels.push({ x, y: y - 8, s: 'Startplatz', col: FARBE.rot4, size: 10.5, w: 1 }); }
  }
  marks() {
    const c = this.craft, f = this.m.f, p = this.pos(c.body), x = this.sx(p.x + c.x), y = this.sy(p.y + c.y); this.ship(x, y, c.dir, FARBE.rot3, 8.5); c.landed ? null : 0; this.hits.push({ x, y, r: 8, self: true, pri: -4 });
    const n = f.node; if (!n || c.landed || n.t < f.ut) return; const s = c.orbit(f.ut).at(n.t), X = this.sx(p.x + s.x), Y = this.sy(p.y + s.y), v = hypot(s.vx, s.vy), ux = s.vx / v, uy = s.vy / v; let rx = -uy, ry = ux; if (rx * s.x + ry * s.y < 0) { rx = -rx; ry = -ry; }
    const g = this.c, L = 44, arm = (dx, dy, col, k, sg) => { const ex = X + dx * L, ey = Y + dy * L; g.strokeStyle = col; g.lineWidth = FORM.strich; g.beginPath(); g.moveTo(X + dx * 11, Y + dy * 11); g.lineTo(ex, ey); g.stroke(); this.dot(ex, ey, 6.5, col); g.strokeStyle = FARBE.kohle; g.lineWidth = FORM.strich; g.beginPath(); g.moveTo(ex - 3, ey); g.lineTo(ex + 3, ey); if (sg > 0) { g.moveTo(ex, ey - 3); g.lineTo(ex, ey + 3); } g.stroke(); this.handles.push({ x: ex, y: ey, k, ux: dx, uy: dy, s: sg }); };
    if (!f.auto) { arm(ux, uy, FARBE.moos4, 'pro', 1); arm(-ux, -uy, FARBE.moos4, 'pro', -1); arm(rx, ry, FARBE.petrol5, 'rad', 1); arm(-rx, -ry, FARBE.petrol5, 'rad', -1); }
    this.dot(X, Y, 7.5, COL.plan); this.dot(X, Y, 2.2, FARBE.creme); this.handles.push({ x: X, y: Y, k: 't' }); this.hits.push({ x: X, y: Y, r: 8, node: true, pri: -6 });
  }
  /** Beschriftungen nach Wichtigkeit, ohne Überlappung. */
  drawLabels() {
    const c = this.c, used = []; c.textAlign = 'center'; c.textBaseline = 'middle'; this.labels.sort((a, b) => b.w - a.w);
    for (const l of this.labels) { c.font = FONT(l.size); const w = c.measureText(l.s).width / 2 + 4; let y = l.y, ok = false; if (l.x < -w || l.x > this.w + w || y < -10 || y > this.h + 10) continue; for (const dy of [0, -13, 13, 26]) { y = l.y + dy; if (!used.some((u) => abs(u.x - l.x) < u.w + w && abs(u.y - y) < 13)) { ok = true; break; } } if (!ok) continue; used.push({ x: l.x, y, w }); c.lineWidth = FORM.saum; c.strokeStyle = al(FARBE.kohle, 0.85); c.lineJoin = 'round'; c.strokeText(l.s, l.x, y); c.fillStyle = l.col; c.fillText(l.s, l.x, y); }
  }
}
