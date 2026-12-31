// Bahnkarte: Himmelskörper, Schiffe, Bahnvorhersage und Manöverknoten. Rechnet in Metern, zeichnet in CSS-Pixeln.
//
// Drei Zoomstufen: 1 Übersicht (Sonne, Planeten, Route), 2 System (ein Planet mit seinen Monden), 3 Planet (Bahnen, Stationen, Basen).
// Vier Ebenen auf eigenen Leinwänden: Raster, Objekte, Route, Schilder. Neu gezeichnet wird bei einer Eingabe sofort, sonst zehnmal je Sekunde,
// und auch dann nur, was sich geändert hat. Zeichen und Schilder kommen aus zeichen.js.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { P as FARBE, ROLLE, KARTE, SCHRIFT, GRAD, al, schrift, FORM } from '../core/tokens.js';
import { TAU, clamp, wrapPi, mod, fmtDist, fmtDur, hash2 } from '../core/util.js';
import { BODIES, BODY_LIST, bodyRel, bodyAbs } from '../data/bodies.js';
import { predict, fallTime, Orbit } from '../sim/orbit.js';
import { drawPlanet } from './skygl.js';
import { placeLabels, zeichen } from './zeichen.js';

const { cos, sin, hypot, atan2, abs, min, max, sqrt, tan, PI } = Math;
/** Teilstrecken wechseln zwischen Bernstein und Hellpetrol, damit man sieht, wo der Bezugskörper wechselt */
const STRECKE = ['accent', 'secondary'], EBENEN = ['raster', 'objekte', 'route', 'schilder'];

/** Zeitpunkt, zu dem die Bahn die wahre Anomalie nu nach tMin durchläuft. */
export function timeAt(o, nu, tMin) {
  if (o.a > 0) { const E = 2 * atan2(sqrt(1 - o.e) * sin(nu / 2), sqrt(1 + o.e) * cos(nu / 2)), t = o.tp + (E - o.e * sin(E)) / o.n; return t + Math.ceil((tMin - t) / o.T) * o.T; }
  const H = 2 * Math.atanh(clamp(sqrt((o.e - 1) / (o.e + 1)) * tan(nu / 2), -0.999999, 0.999999)); return o.tp + (o.e * Math.sinh(H) - H) / o.n;
}
const nuOf = (o, t) => { const p = o.at(t); return o.dir * wrapPi(atan2(p.y, p.x) - o.w); };

export class MapView {
  constructor(root, game, mission = null, { onPick = () => {}, onNode = () => {} } = {}) {
    this.g = game; this.m = mission; this.onPick = onPick; this.onNode = onNode; this.root = root;
    this.cv = root.appendChild(document.createElement('canvas')); this.cv.className = 'karte'; this.out = this.cv.getContext('2d'); this.ebene = Object.fromEntries(EBENEN.map((k) => { const cv = document.createElement('canvas'); return [k, { cv, c: cv.getContext('2d'), key: null }]; })); this.level = 0; this.wait = 9; this.slots = new Map(); this.placed = []; this.always = false; this.panels = []; this.masks = []; this.measured = -1;
    this.focus = mission ? 'schiff' : 'sonne'; this.ox = 0; this.oy = 0; this.z = 1e-6; this.zt = 1e-6; this.t = 0; this.hits = []; this.sel = null; this.path = []; this.edit = true; this.pad = { l: 0, r: 0, t: 0, b: 0 };
    this.pt = new Map(); this.bind(); this.resize(); this.frameAll();
  }
  destroy() { this.cv.remove(); for (const k of EBENEN) this.ebene[k].cv.width = 0; }
  resize() { this.w = this.root.clientWidth || 1; this.h = this.root.clientHeight || 1; this.scaleTo(min(window.devicePixelRatio || 1, 2)); }
  /** Bildpunkte je CSS-Pixel festlegen. Alle Ebenen bekommen dieselbe Größe. */
  scaleTo(d) { this.d = d; for (const cv of [this.cv, ...EBENEN.map((k) => this.ebene[k].cv)]) { cv.width = Math.round(this.w * d); cv.height = Math.round(this.h * d); } for (const k of EBENEN) this.ebene[k].key = null; this.view = null; }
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
    this.t += dt; this.wait += dt; const lz = Math.log(this.zt / this.z); this.z = abs(lz) < 1e-3 ? this.zt : this.z * Math.exp(lz * (1 - Math.exp(-dt * 9)));
    const n = this.m?.f.node, view = [this.z, this.ox * this.z, this.oy * this.z, this.pad.l, this.pad.r, this.pad.t, this.pad.b, this.focus, this.sel?.x, this.sel?.body?.id, n?.t, n?.pro, n?.rad, this.craft?.body.id].join(); if (!this.always && view === this.view && this.wait < KARTE.takt) return; this.view = view; this.wait = 0;
    const f = this.center(); this.fx = f.x + this.ox; this.fy = f.y + this.oy; this.cx = this.cx0(); this.cy = this.cy0(); this.hits = []; this.labels = []; this.handles = []; this.blocks = []; if (this.m) this.refresh(); this.level = this.zoomLevel();
    this.raster();
    this.open('objekte'); for (const b of BODY_LIST) if (b.par) this.orbitOf(b); this.others(); for (const b of BODY_LIST) this.bodyOf(b); this.surfaceMarks();
    this.open('route'); if (this.craft && !this.craft.landed) { this.distance(); this.paths(); this.ghosts(); } if (this.craft) this.marks();
    this.drawLabels(); this.c = this.out; this.out.setTransform(1, 0, 0, 1, 0, 0); for (const k of EBENEN) this.out.drawImage(this.ebene[k].cv, 0, 0);
  }
  /** Eine Ebene leeren und zum Zeichnen öffnen */
  open(name) { const c = this.c = this.ebene[name].c; c.setTransform(this.d, 0, 0, this.d, 0, 0); c.clearRect(0, 0, this.w, this.h); return c; }
  /** Welche Stufe gilt? Mit Spielraum, damit an der Grenze nichts flackert. */
  zoomLevel() {
    let R = 0, S = 0; for (const b of BODY_LIST) { if (b.star || !b.par.star && !(b.R * this.z > KARTE.ebenen.planet[0])) continue; const s = b.children.length ? max(...b.children.map((k) => k.a)) * this.z : 0, p = this.pos(b), m = max(b.R * this.z, min(s, this.w)), x = this.sx(p.x), y = this.sy(p.y); if (x < -m || y < -m || x > this.w + m || y > this.h + m) continue; R = max(R, b.R * this.z); S = max(S, s); }
    const k = KARTE.ebenen, now = this.level; return R > k.planet[now === 3 ? 0 : 1] ? 3 : S > k.system[now > 1 ? 0 : 1] ? 2 : 1;
  }
  /** Reiseziel der laufenden Mission */
  get goal() { const t = this.m?.meta.trip; return t ? BODIES[t.to] : null; }
  /** Was gewählt, angesteuert oder auf der Route ist, bleibt auf jeder Stufe sichtbar. */
  pinned(b) { return this.sel?.body === b || this.goal === b || (this.plan ?? this.path).some((p) => p.body === b); }
  /** Bedienflächen über der Karte: Unter ihnen bekommt nichts ein Schild. Höchstens zweimal je Sekunde vermessen. */
  covers() {
    if (this.t - this.measured < 0.5 && this.measured >= 0) return this.masks; this.measured = this.t; if (!this.panels.length) return this.masks; const o = this.cv.getBoundingClientRect();
    return this.masks = this.panels.map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height).map((r) => ({ id: null, x0: r.left - o.left, y0: r.top - o.top, x1: r.right - o.left, y1: r.bottom - o.top }));
  }
  block(id, x, y, r) { this.blocks.push({ id, x0: x - r, y0: y - r, x1: x + r, y1: y + r }); }
  sign(id, x, y, r, s, pri, { rolle = 'text', system = false, up = false } = {}) { this.labels.push({ id, x, y, r, s: system ? s.toUpperCase() : s, pri, col: ROLLE[rolle], system, up }); }

  /** Grund mit Sternen und Polarnetz. Bleibt liegen, solange sich der Ausschnitt nicht ändert. */
  raster() {
    const fb = this.focus === 'schiff' ? this.craft?.body ?? BODIES.erde : BODIES[this.focus], p = this.pos(fb), X = this.sx(p.x), Y = this.sy(p.y), key = [this.z, X.toFixed(1), Y.toFixed(1)].join(); if (this.ebene.raster.key === key) return; this.ebene.raster.key = key; const c = this.open('raster'); c.fillStyle = ROLLE.well; c.fillRect(0, 0, this.w, this.h);
    for (let i = 0; i < 150; i++) { const r = hash2(i, 3); c.fillStyle = al(FARBE.see6, 0.08 + r * 0.2); c.fillRect(mod(hash2(i, 1) * 2600, this.w), hash2(i, 2) * this.h, r > 0.9 ? 2 : 1, r > 0.9 ? 2 : 1); }
    // Abstandskreise wie auf Radarpapier, dazu alle 30 Grad ein Strahl
    const step = 10 ** Math.floor(Math.log10(this.h * 0.7 / this.z)), n = this.h * 0.7 / this.z / step, far = this.w + this.h; c.strokeStyle = al(FARBE.petrol4, 0.1); c.lineWidth = FORM.haar; for (let i = 1; i <= 9; i++) if (n < 4 || i % 2 === 0) { this.circle(X, Y, i * step * this.z); c.stroke(); }
    c.strokeStyle = al(FARBE.petrol4, 0.06); c.beginPath(); for (let i = 0; i < 12; i++) { const a = i * PI / 6, r = step * this.z * (n < 4 ? 1 : 2); c.moveTo(X + cos(a) * r, Y + sin(a) * r); c.lineTo(X + cos(a) * (r + far), Y + sin(a) * (r + far)); } c.stroke();
  }
  /** Kreis, bei riesigen Radien nur der sichtbare Bogen. */
  circle(x, y, r) {
    const c = this.c; c.beginPath(); if (r < 5000) { c.arc(x, y, r, 0, TAU); return; }
    const a = atan2(this.h / 2 - y, this.w / 2 - x), h = min(PI, (this.w + this.h) / r); for (let i = 0; i <= 80; i++) { const q = a - h + 2 * h * i / 80, X = x + r * cos(q), Y = y + r * sin(q); if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }
  }
  shown(b) { return !b.par || (b.par.star ? b.a * this.z > 9 : this.level > 1 ? b.a * this.z > 16 : b.a * this.z > 10 && this.pinned(b)); }
  orbitOf(b) {
    if (!this.shown(b)) return; const c = this.c, p = this.pos(b.par), r = b.a * this.z, sicht = clamp(r / 60, 0.2, 1) * (r > 40000 ? 0.4 : 1) * (this.level > 1 && b.par.star ? 0.6 : 1), sel = this.sel?.body === b; this.circle(this.sx(p.x), this.sy(p.y), r); c.strokeStyle = sel ? ROLLE.accent : b.dot; c.globalAlpha = (sel ? 0.95 : 0.42) * sicht; c.lineWidth = sel ? FORM.strich : FORM.haar; c.stroke(); c.globalAlpha = 1;
    if (b.soi * this.z > 22 && (this.level > 1 || sel)) { const q = this.pos(b); this.circle(this.sx(q.x), this.sy(q.y), b.soi * this.z); c.strokeStyle = b.dot; c.globalAlpha = 0.28; c.setLineDash([3, 6]); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
  }
  bodyOf(b, t, ghost) {
    if (!this.shown(b)) return; const c = this.c, p = this.pos(b, t), x = this.sx(p.x), y = this.sy(p.y), planet = b.par?.star, r = max(b.R * this.z, b.star ? KARTE.stern : planet ? KARTE.planet : KARTE.mond); if (x < -r - 40 || y < -r - 40 || x > this.w + r + 40 || y > this.h + r + 40) return;
    c.globalAlpha = ghost ? 0.4 : 1; if (b.atmo && b.atmo.h * this.z > 1.5) { this.circle(x, y, (b.R + b.atmo.h) * this.z); c.fillStyle = b.atmo.sky[0]; c.globalAlpha = 0.16; c.fill(); c.globalAlpha = ghost ? 0.4 : 1; }
    if (r > 6 || b.star) drawPlanet(c, b.id, x, y, r); else { c.fillStyle = al(ROLLE.well, 0.85); c.beginPath(); c.arc(x, y, r + FORM.strich, 0, TAU); c.fill(); c.fillStyle = b.dot; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    // In der Übersicht trägt einen Ring, wer Monde hat: Dahinter steckt ein ganzes System
    let R = r; if (this.level < 2 && planet && b.children.length) { R += 4; c.strokeStyle = al(ROLLE.secondary, 0.55); c.lineWidth = FORM.haar; c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke(); } c.globalAlpha = 1; if (ghost) return;
    this.hits.push({ x, y, r, body: b, pri: planet || b.star ? 0 : 3 }); const sel = this.sel?.body === b, id = 'b' + b.id; if (r < 60) this.block(id, x, y, R + 1);
    if (sel) { c.strokeStyle = ROLLE.accent; c.lineWidth = FORM.strich; const q = R + 7 + sin(this.t * 4) * 1.5; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x, y, q, i * PI / 2 + 0.35, (i + 1) * PI / 2 - 0.35); c.stroke(); } }
    if (r < 340) this.sign(id, x, y, sel ? R + 9 : R, b.name, sel ? 10 : this.goal === b ? 8.5 : b.star ? 5.5 : planet ? 6 : 5, { system: planet || !!b.star, rolle: planet || b.star ? 'text' : 'label' });
  }
  /** Stützpunkte einer Teilbahn in Flugrichtung */
  track(p, at) {
    const o = p.orb, X = this.sx(at.x), Y = this.sy(at.y); let n0 = nuOf(o, p.t0), n1; const end = p.t1 < Infinity && !(o.a > 0 && p.t1 - p.t0 >= o.T * 0.999) && (p.end !== 'nix' || o.a < 0);
    if (end) { n1 = nuOf(o, p.t1); if (n1 < n0) n1 += TAU; } else n1 = n0 + TAU; if (o.a < 0) { const lim = Math.acos(-1 / o.e) * 0.9995; n0 = clamp(n0, -lim, lim); if (!end) n1 = lim; }
    const N = 260, pts = []; for (let i = 0; i <= N; i++) { let u = i / N; u = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u); const nu = n0 + (n1 - n0) * u, q = o.point(nu); if (q.r > 0) pts.push({ x: X + q.x * this.z, y: Y + q.y * this.z, nu: wrapPi(nu), orb: o }); } return pts;
  }
  /** Linie mit dunklem Saum. dash lässt die Striche in Flugrichtung wandern, arrows setzt Richtungspfeile. */
  strang(pts, rolle, { dash = [], width = FORM.strich, alpha = 1, arrows = false } = {}) {
    const c = this.c; c.beginPath(); let on = false; for (const q of pts) { if (abs(q.x) > 3e6 || abs(q.y) > 3e6) { on = false; continue; } if (on) c.lineTo(q.x, q.y); else { c.moveTo(q.x, q.y); on = true; } }
    c.lineCap = 'butt'; c.lineJoin = 'round'; c.strokeStyle = al(ROLLE.well, 0.6 * alpha); c.lineWidth = width + FORM.saum; c.setLineDash([]); c.stroke(); c.strokeStyle = al(ROLLE[rolle], alpha); c.lineWidth = width; c.setLineDash(dash); c.lineDashOffset = -this.t * KARTE.lauf; c.stroke(); c.setLineDash([]); if (!arrows) return;
    let run = KARTE.pfeile / 2; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = hypot(b.x - a.x, b.y - a.y); if (!(l < 4000)) continue; while (run < l) { const x = a.x + (b.x - a.x) * run / l, y = a.y + (b.y - a.y) * run / l; if (x > 0 && y > 0 && x < this.w && y < this.h) zeichen(c, 'pfeil', x, y, { rolle, size: KARTE.klein, turn: atan2(b.y - a.y, b.x - a.x) }); run += KARTE.pfeile; } run -= l; }
  }
  /** Verlauf der eigenen Bahn und des geplanten Manövers. */
  paths() {
    this.line = []; const f = this.m.f, all = [[this.path, false], [this.plan ?? [], true]];
    for (const [list, plan] of all) list.forEach((p, i) => {
      if (!plan && this.plan && i > 0) return; const at = this.pos(p.body, i || plan ? p.t0 : this.ut), own = !plan && !i, rolle = own ? 'text' : STRECKE[(plan ? i : i - 1) % 2], pts = this.track(p, at); this.strang(pts, rolle, { dash: own ? [] : KARTE.route, arrows: true, alpha: own && this.plan ? 0.7 : 1 }); if (own) this.line = pts; this.apsides(p, at, !own, rolle, `${plan ? 'p' : 'b'}${i}`);
      if (p.end === 'boden') { const q = p.orb.at(p.t1), x = this.sx(at.x + q.x), y = this.sy(at.y + q.y); if (hypot(q.x, q.y) * this.z > 12) { zeichen(this.c, 'gefahr', x, y, { rolle: 'danger' }); this.block('g' + i, x, y, 10); const t = own && f.phys ? fallTime(this.craft) : p.t1 - f.ut; if (t >= 0) this.sign('g' + i, x, y, 11, `Aufschlag in ${fmtDur(t)}`, 9, { rolle: 'dangerText' }); } }
      if (p.end === 'ein' || p.end === 'aus') { const q = p.orb.at(p.t1), x = this.sx(at.x + q.x), y = this.sy(at.y + q.y), next = STRECKE[(plan ? i + 1 : i) % 2]; zeichen(this.c, 'wegpunkt', x, y, { rolle: next, size: KARTE.klein }); this.block('w' + i, x, y, 8); this.sign('w' + i, x, y, 8, `${p.end === 'ein' ? 'Ankunft ' + p.next.name : 'Verlässt ' + p.body.name} in ${fmtDur(p.t1 - f.ut)}`, 9, { rolle: next, up: true }); }
    });
  }
  apsides(p, at, later, rolle, id) {
    const o = p.orb, b = p.body, t = p.t0, put = (nu, s, sym) => { const when = timeAt(o, nu, t), q = o.point(nu); if (!(when >= t - 1 && when <= p.t1 + 1) || q.r < b.R * 0.98 || q.r > (b.soi ?? 1e15) || !Number.isFinite(q.r) || this.z * q.r < 24) return; const x = this.sx(at.x + q.x), y = this.sy(at.y + q.y), k = later ? rolle : 'secondary', own = b === this.craft.body; zeichen(this.c, sym, x, y, { rolle: k, size: KARTE.klein }); this.block(id + sym, x, y, 7); this.sign(id + sym, x, y, 7, `${own ? '' : b.name + ', '}${s} ${fmtDist(q.r - b.R)}`, own ? (later ? 3.5 : 4) : 7, { rolle: k, up: true }); };
    if (o.e > 0.0015) { put(0, 'Tiefpunkt', 'tiefpunkt'); if (o.a > 0) put(PI, 'Scheitel', 'scheitel'); }
  }
  /** Luftlinie zum Reiseziel, ganz zurückhaltend, mit Entfernung und Ankunft */
  distance() {
    const g = this.goal, k = this.craft; if (!g || g === k.body) return; const a = this.pos(k.body), b = this.pos(g), dx = b.x - a.x - k.x, dy = b.y - a.y - k.y, x = this.sx(a.x + k.x), y = this.sy(a.y + k.y), X = this.sx(b.x), Y = this.sy(b.y), l = hypot(X - x, Y - y); if (l < 90) return; const c = this.c, t = (this.plan ?? this.path).find((p) => p.end === 'ein' && p.next === g)?.t1;
    c.strokeStyle = al(ROLLE.secondary, 0.4); c.lineWidth = FORM.haar; c.setLineDash(KARTE.fern); c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); c.setLineDash([]); this.sign('ziel', (x + X) / 2, (y + Y) / 2, 1, `${fmtDist(max(0, hypot(dx, dy) - g.R))}${t ? `, ${fmtDur(t - this.ut)}` : ''}`, 2.5, { rolle: 'label' });
  }
  /** Zielkörper am künftigen Begegnungsort. */
  ghosts() {
    const list = this.plan ?? this.path; list.forEach((p, i) => { if ((i || this.plan) && p.body !== this.craft.body && p.body.par && !this.anc(p.body)) this.bodyOf(p.body, p.t0, true); });
    const n = this.near, c = this.c; if (!n || n.body.a * this.z < 16) return; const at = this.pos(n.p.body, n.p.t0), s = n.p.orb.at(n.t), q = this.pos(n.body, n.t), x = this.sx(at.x + s.x), y = this.sy(at.y + s.y), X = this.sx(q.x), Y = this.sy(q.y);
    this.bodyOf(n.body, n.t, true); c.strokeStyle = al(ROLLE.secondary, 0.75); c.lineWidth = FORM.haar; c.setLineDash(KARTE.fern); c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); c.setLineDash([]); zeichen(c, 'wegpunkt', x, y, { size: KARTE.klein }); this.block('nah', x, y, 8); this.sign('nah', x, y, 8, `${n.body.name}, Abstand ${fmtDist(max(0, n.d - n.body.R))}`, 8, { rolle: 'label', up: true });
  }
  anc(b) { for (let k = this.craft?.body; k; k = k.par) if (k === b) return true; return false; }
  dot(x, y, r, col) { const c = this.c; c.fillStyle = ROLLE.well; c.beginPath(); c.arc(x, y, r + 1.6, 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  /** Andere Schiffe, Stationen und Satelliten. */
  others() {
    const S = this.g.S, c = this.c, t = this.ut, fine = this.level > 2, picked = (o) => this.sel?.station === o || this.sel?.ship === o || this.sel?.sat === o; if (this.level > 1) {
      for (const s of S.stations) { const b = BODIES[s.body], mine = this.m?.meta.trip?.station === s.id; if (!this.shown(b) || s.a * this.z < 20) continue; const p = this.pos(b), th = s.ph + t * sqrt(b.mu / s.a ** 3), x = this.sx(p.x + s.a * cos(th)), y = this.sy(p.y + s.a * sin(th)); this.circle(this.sx(p.x), this.sy(p.y), s.a * this.z); c.strokeStyle = al(ROLLE.secondary, 0.25); c.lineWidth = FORM.haar; c.stroke(); zeichen(c, 'station', x, y, { rolle: picked(s) || mine ? 'accent' : 'secondary' }); this.block(s.id, x, y, 10); this.hits.push({ x, y, r: 8, station: s, pri: -2 }); if (fine || picked(s) || mine) this.sign(s.id, x, y, 10, s.name, picked(s) ? 10 : mine ? 8 : 3, { rolle: picked(s) || mine ? 'accent' : 'label', up: true }); }
      S.sats.forEach((s, i) => { const b = BODIES[s.body], a = b.R + b.lowOrbit * (1 + 0.12 * (i % 5)) + 9e3 * (i % 7); if (!this.shown(b) || a * this.z < 24) return; const p = this.pos(b), th = i * 2.4 + t * sqrt(b.mu / a ** 3), x = this.sx(p.x + a * cos(th)), y = this.sy(p.y + a * sin(th)); zeichen(c, 'satellit', x, y, { size: KARTE.klein, rolle: picked(s) ? 'accent' : 'secondary' }); this.block('s' + i, x, y, 6); this.hits.push({ x, y, r: 5, sat: s, pri: 4 }); if (picked(s)) this.sign('s' + i, x, y, 7, s.name, 10, { rolle: 'accent', up: true }); });
    }
    for (const s of S.ships) { const b = BODIES[s.body]; if (!this.shown(b) || this.level < 2 && !b.star && !picked(s)) continue; const p = this.pos(b); let x = s.s[0], y = s.s[1], a; if (s.landed) { a = atan2(y, x); } else { const o = this.shipOrbit(s, b), q = o.at(t); x = q.x; y = q.y; a = atan2(q.vy, q.vx); if (hypot(x, y) * this.z > 10) this.strang(this.track({ orb: o, t0: t, t1: Infinity, end: 'nix' }, p), 'secondary', { width: FORM.haar, alpha: 0.5 }); } if (hypot(x, y) * this.z < 12) continue; const X = this.sx(p.x + x), Y = this.sy(p.y + y), rolle = picked(s) ? 'accent' : 'secondary'; zeichen(c, 'schiff', X, Y, { size: KARTE.klein, turn: a, rolle }); this.block('v' + s.id, X, Y, 8); this.hits.push({ x: X, y: Y, r: 7, ship: s, pri: -3 }); this.sign('v' + s.id, X, Y, 9, s.name, picked(s) ? 10 : 3.2, { rolle: picked(s) ? 'accent' : 'label', up: true }); }
  }
  shipOrbit(s, b) { this.so ??= new WeakMap(); let e = this.so.get(s); if (!e || e.k !== s.ut) { e = { k: s.ut, o: new Orbit(b.mu, s.s[0], s.s[1], s.s[2], s.s[3], s.ut) }; this.so.set(s, e); } return e.o; }
  surfaceMarks() {
    const S = this.g.S, c = this.c, up = 4; for (const b of S.bases) { const k = BODIES[b.body], mine = this.m?.meta.trip?.base === b.id, sel = this.sel?.base === b; if (!this.shown(k) || k.R * this.z < 12) continue; const p = this.pos(k), R = k.R * this.z + up, x = this.sx(p.x) + R * cos(b.th), y = this.sy(p.y) + R * sin(b.th), rolle = sel || mine ? 'accent' : 'success'; zeichen(c, 'basis', x, y, { rolle, turn: b.th + PI / 2 }); this.block('h' + b.id, x, y, 9); this.hits.push({ x, y, r: 8, base: b, pri: -3 }); if (this.level > 2 || sel || mine) this.sign('h' + b.id, x, y, 10, b.name, sel ? 10 : mine ? 8 : 3.4, { rolle, up: sin(b.th) < 0 }); }
    const k = BODIES.erde; if (this.level > 2 && k.R * this.z > 30) { const p = this.pos(k), x = this.sx(p.x), y = this.sy(p.y - k.R); zeichen(c, 'startplatz', x, y, { size: KARTE.klein }); this.block('start', x, y, 6); this.sign('start', x, y, 7, 'Startplatz', 3.3, { rolle: 'label', up: true }); }
  }
  marks() {
    const c = this.craft, f = this.m.f, p = this.pos(c.body), x = this.sx(p.x + c.x), y = this.sy(p.y + c.y), n = f.node; const own = () => { zeichen(this.c, 'schiff', x, y, { rolle: 'accent', turn: c.dir }); this.block('ich', x, y, 10); this.hits.push({ x, y, r: 8, self: true, pri: -4 }); };
    if (!n || c.landed || n.t < f.ut) { own(); return; } const s = c.orbit(f.ut).at(n.t), X = this.sx(p.x + s.x), Y = this.sy(p.y + s.y), v = hypot(s.vx, s.vy), ux = s.vx / v, uy = s.vy / v; let rx = -uy, ry = ux; if (rx * s.x + ry * s.y < 0) { rx = -rx; ry = -ry; }
    const g = this.c, L = 44, arm = (dx, dy, col, k, sg) => { const ex = X + dx * L, ey = Y + dy * L; g.strokeStyle = al(ROLLE.well, 0.85); g.lineWidth = FORM.strich + FORM.saum; g.beginPath(); g.moveTo(X + dx * 12, Y + dy * 12); g.lineTo(ex, ey); g.stroke(); g.strokeStyle = col; g.lineWidth = FORM.strich; g.stroke(); this.dot(ex, ey, 6.5, col); g.strokeStyle = ROLLE.well; g.beginPath(); g.moveTo(ex - 3, ey); g.lineTo(ex + 3, ey); if (sg > 0) { g.moveTo(ex, ey - 3); g.lineTo(ex, ey + 3); } g.stroke(); this.block('griff' + k + sg, ex, ey, 9); this.handles.push({ x: ex, y: ey, k, ux: dx, uy: dy, s: sg }); };
    if (!f.auto) { arm(ux, uy, ROLLE.success, 'pro', 1); arm(-ux, -uy, ROLLE.success, 'pro', -1); arm(rx, ry, ROLLE.secondary, 'rad', 1); arm(-rx, -ry, ROLLE.secondary, 'rad', -1); }
    own(); zeichen(g, 'wegpunkt', X, Y, { rolle: 'accent' }); g.fillStyle = ROLLE.text; g.beginPath(); g.arc(X, Y, 2.2, 0, TAU); g.fill(); this.block('knoten', X, Y, 11); this.handles.push({ x: X, y: Y, k: 't' }); this.hits.push({ x: X, y: Y, r: 8, node: true, pri: -6 });
  }
  /** Beschriftungen nach Wichtigkeit, ohne Überlappung. Systeme in gesperrten Versalien, Einzelheiten in normaler Schrift. */
  drawLabels() {
    const e = this.ebene.schilder, m = e.c, style = (c, l) => { c.font = schrift(GRAD.klein, { fett: l.system }); if ('letterSpacing' in c) c.letterSpacing = l.system ? `${GRAD.klein * SCHRIFT.sperrung}px` : '0px'; };
    this.widths ??= new Map(); const list = this.labels.filter((l) => l.x > -80 && l.y > -40 && l.x < this.w + 80 && l.y < this.h + 40); for (const l of list) { const k = l.s + (l.system ? '#' : ''); let w = this.widths.get(k); if (w === undefined) { style(m, l); w = Math.ceil(m.measureText(l.s).width) + 6; if (document.fonts?.check(m.font) !== false) { if (this.widths.size > 400) this.widths.clear(); this.widths.set(k, w); } } l.w = w; }
    this.placed = placeLabels(list, [...this.blocks, ...this.covers()], this.w, this.h, this.slots); const key = this.placed.map((q) => `${q.label.s}${q.label.col}${q.x.toFixed(1)},${q.y.toFixed(1)}`).join('|'); if (key === e.key) return; e.key = key; const c = this.open('schilder'); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const { label: l, x, y } of this.placed) { style(c, l); c.lineWidth = FORM.saum; c.strokeStyle = al(ROLLE.well, 0.85); c.strokeText(l.s, x, y); c.fillStyle = l.col; c.fillText(l.s, x, y); }
  }
}
