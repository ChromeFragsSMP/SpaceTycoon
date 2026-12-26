// Lageinstrument: Nase, Flugrichtung und Manöver im Verhältnis zum Boden. Oben im Instrument ist immer oben.
import { lerp, TAU } from '../core/util.js';

const { sin, cos } = Math;
const GREEN = '#8bd450', BLUE = '#7fd0d8', RED = '#f0472b', CREAM = '#f4f1e6';

export class Rose {
  constructor(cv) { this.cv = cv; this.c = cv.getContext('2d'); this.w = 0; }
  size() { const d = Math.min(devicePixelRatio || 1, 2), w = this.cv.clientWidth || 130; if (w !== this.w || d !== this.d) { this.w = w; this.d = d; this.cv.width = this.cv.height = Math.round(w * d); } }
  /** Richtung unter dem Zeiger, gemessen ab oben im Uhrzeigersinn; null in der Mitte */
  angleAt(ev) { const r = this.cv.getBoundingClientRect(), x = ev.clientX - r.left - r.width / 2, y = ev.clientY - r.top - r.height / 2; return Math.hypot(x, y) < 10 ? null : Math.atan2(x, -y); }

  /** Alle Winkel relativ zur Senkrechten: nose, vel (oder null), node, want */
  draw({ nose, vel = null, node = null, want = null, air = 0, ground = '#8a7a5c' }) {
    this.size(); const c = this.c, S = this.w, R = S / 2; c.setTransform(this.d, 0, 0, this.d, R * this.d, R * this.d); c.clearRect(-R, -R, S, S);
    // Gehäuse
    let g = c.createLinearGradient(0, -R, 0, R); g.addColorStop(0, '#fbf8ee'); g.addColorStop(1, '#a49d88'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R - 0.5, 0, TAU); c.fill();
    c.fillStyle = '#0c1514'; c.beginPath(); c.arc(0, 0, R - 5, 0, TAU); c.fill();
    const r = R - 8; c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
    g = c.createLinearGradient(0, -r, 0, 0); const mix = (a, b, k) => `rgb(${a.map((x, i) => Math.round(lerp(x, b[i], k))).join(',')})`; g.addColorStop(0, mix([14, 26, 36], [40, 104, 158], air)); g.addColorStop(1, mix([24, 48, 58], [150, 205, 228], air)); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, r + 1);
    c.fillStyle = ground; c.fillRect(-r, 0, 2 * r, r); g = c.createLinearGradient(0, 0, 0, r); g.addColorStop(0, 'rgba(0,0,0,.12)'); g.addColorStop(1, 'rgba(0,0,0,.72)'); c.fillStyle = g; c.fillRect(-r, 0, 2 * r, r);
    c.fillStyle = CREAM; c.fillRect(-r, -0.8, 2 * r, 1.6); c.restore();
    // Teilstriche alle 10 Grad
    for (let i = 0; i < 36; i++) { const a = i * TAU / 36, m = i % 3 === 0, r1 = r - (i % 9 === 0 ? 9 : m ? 7 : 4); c.strokeStyle = m ? CREAM : 'rgba(244,241,230,.55)'; c.lineWidth = m ? 1.8 : 1; c.beginPath(); c.moveTo(sin(a) * (r - 1), -cos(a) * (r - 1)); c.lineTo(sin(a) * r1, -cos(a) * r1); c.stroke(); }
    const q = r * 0.74, at = (a) => [sin(a) * q, -cos(a) * q];
    if (want !== null) { const [x, y] = [sin(want) * (r - 12), -cos(want) * (r - 12)]; c.save(); c.translate(x, y); c.rotate(want); c.fillStyle = 'rgba(246,196,69,.95)'; c.beginPath(); c.moveTo(0, -6); c.lineTo(5, 4); c.lineTo(-5, 4); c.fill(); c.restore(); }
    if (vel !== null) { this.mark(...at(vel), GREEN, false); this.mark(...at(vel + Math.PI), GREEN, true); }
    if (node !== null) { const [x, y] = at(node); c.strokeStyle = '#0c1514'; c.lineWidth = 5; this.star(x, y); c.strokeStyle = BLUE; c.lineWidth = 2.4; this.star(x, y); }
    // Nase
    c.save(); c.rotate(nose); c.strokeStyle = RED; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -r * 0.42); c.lineTo(0, -r + 3); c.stroke(); c.fillStyle = RED; c.beginPath(); c.moveTo(0, -r + 1); c.lineTo(5.5, -r + 12); c.lineTo(-5.5, -r + 12); c.fill();
    const k = r / 58; c.scale(k, k); c.strokeStyle = '#0c1514'; c.lineWidth = 2; c.lineJoin = 'round'; c.fillStyle = RED; c.beginPath(); c.moveTo(-7, 8); c.lineTo(-14, 20); c.lineTo(-14, 26); c.lineTo(-6, 21); c.moveTo(7, 8); c.lineTo(14, 20); c.lineTo(14, 26); c.lineTo(6, 21); c.stroke(); c.fill();
    c.fillStyle = CREAM; c.beginPath(); c.moveTo(0, -27); c.bezierCurveTo(9, -18, 9, 6, 7, 21); c.lineTo(-7, 21); c.bezierCurveTo(-9, 6, -9, -18, 0, -27); c.stroke(); c.fill(); c.fillStyle = '#1d6f69'; c.beginPath(); c.arc(0, -7, 3.4, 0, TAU); c.fill(); c.restore();
    // Glanz auf dem Glas
    c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip(); c.fillStyle = 'rgba(255,255,255,.07)'; c.beginPath(); c.ellipse(-r * 0.25, -r * 0.62, r * 0.8, r * 0.42, -0.35, 0, TAU); c.fill(); c.restore();
  }
  mark(x, y, col, back) {
    const c = this.c; for (const [w, s] of [[5, '#0c1514'], [2.2, col]]) { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.arc(x, y, 6, 0, TAU); if (back) { c.moveTo(x - 4, y - 4); c.lineTo(x + 4, y + 4); c.moveTo(x + 4, y - 4); c.lineTo(x - 4, y + 4); } else { c.moveTo(x, y - 6); c.lineTo(x, y - 11); c.moveTo(x - 6, y); c.lineTo(x - 11, y); c.moveTo(x + 6, y); c.lineTo(x + 11, y); } c.stroke(); }
    if (!back) { c.fillStyle = col; c.beginPath(); c.arc(x, y, 1.8, 0, TAU); c.fill(); }
  }
  star(x, y) { const c = this.c; c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + TAU / 8; c.moveTo(x + cos(a) * 3, y + sin(a) * 3); c.lineTo(x + cos(a) * 9, y + sin(a) * 9); } c.stroke(); }
}
