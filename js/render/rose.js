// Lageinstrument: Nase, Flugrichtung und Manöver im Verhältnis zum Boden. Oben im Instrument ist immer oben.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { P, al, mix, FORM } from '../core/tokens.js';
import { TAU } from '../core/util.js';

const { sin, cos } = Math;
const GREEN = P.moos4, BLUE = P.petrol5, NOSE = P.gold3, CREAM = P.creme;

export class Rose {
  constructor(cv) { this.cv = cv; this.c = cv.getContext('2d'); this.w = 0; this.frisch = true; this.alt = new Array(6).fill(NaN); this.wache = new ResizeObserver(() => { this.frisch = true; }); this.wache.observe(cv); }
  /** Die Breite wird nur nach einer Größenänderung gelesen. In jedem Bild danach zu fragen hieße, in jedem Bild die Seite neu umbrechen zu lassen. */
  size() { const d = Math.min(devicePixelRatio || 1, 2); if (!this.frisch && d === this.d) return; this.frisch = false; const w = this.cv.clientWidth || 130; if (w !== this.w || d !== this.d) { this.alt[0] = NaN; this.w = w; this.d = d; this.cv.width = this.cv.height = Math.round(w * d); } }
  /** Richtung unter dem Zeiger, gemessen ab oben im Uhrzeigersinn; null in der Mitte */
  angleAt(ev) { const r = this.cv.getBoundingClientRect(), x = ev.clientX - r.left - r.width / 2, y = ev.clientY - r.top - r.height / 2; return Math.hypot(x, y) < 10 ? null : Math.atan2(x, -y); }

  /** Alle Winkel relativ zur Senkrechten: nose, vel (oder null), node, want */
  draw({ nose, vel = null, node = null, want = null, air = 0, ground = P.fels3 }) {
    this.size(); const o = this.alt; if (o[0] === nose && o[1] === vel && o[2] === node && o[3] === want && o[4] === air && o[5] === ground) return; // steht alles still, steht auch das Instrument
    o[0] = nose; o[1] = vel; o[2] = node; o[3] = want; o[4] = air; o[5] = ground; const c = this.c, S = this.w, R = S / 2; c.setTransform(this.d, 0, 0, this.d, R * this.d, R * this.d); c.clearRect(-R, -R, S, S);
    // Gehäuse
    let g = c.createLinearGradient(0, -R, 0, R); g.addColorStop(0, P.creme); g.addColorStop(1, P.fels4); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R - 0.5, 0, TAU); c.fill();
    c.fillStyle = P.kohle; c.beginPath(); c.arc(0, 0, R - 5, 0, TAU); c.fill();
    const r = R - 8; c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
    g = c.createLinearGradient(0, -r, 0, 0); g.addColorStop(0, mix(P.see1, P.see3, air)); g.addColorStop(1, mix(P.see2, P.see5, air)); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, r + 1);
    c.fillStyle = ground; c.fillRect(-r, 0, 2 * r, r); g = c.createLinearGradient(0, 0, 0, r); g.addColorStop(0, al(P.see1, 0.12)); g.addColorStop(1, al(P.see1, 0.72)); c.fillStyle = g; c.fillRect(-r, 0, 2 * r, r);
    c.fillStyle = CREAM; c.fillRect(-r, -0.8, 2 * r, 1.6); c.restore();
    // Teilstriche alle 10 Grad
    for (let i = 0; i < 36; i++) { const a = i * TAU / 36, m = i % 3 === 0, r1 = r - (i % 9 === 0 ? 9 : m ? 7 : 4); c.strokeStyle = m ? CREAM : al(P.creme, 0.55); c.lineWidth = m ? FORM.strich : FORM.haar; c.beginPath(); c.moveTo(sin(a) * (r - 1), -cos(a) * (r - 1)); c.lineTo(sin(a) * r1, -cos(a) * r1); c.stroke(); }
    const q = r * 0.74, at = (a) => [sin(a) * q, -cos(a) * q];
    if (want !== null) { const [x, y] = [sin(want) * (r - 12), -cos(want) * (r - 12)]; c.save(); c.translate(x, y); c.rotate(want); c.fillStyle = CREAM; c.beginPath(); c.moveTo(0, -6); c.lineTo(5, 4); c.lineTo(-5, 4); c.fill(); c.restore(); }
    if (vel !== null) { this.mark(...at(vel), GREEN, false); this.mark(...at(vel + Math.PI), GREEN, true); }
    if (node !== null) { const [x, y] = at(node); c.strokeStyle = P.kohle; c.lineWidth = FORM.strich * 2.5; this.star(x, y); c.strokeStyle = BLUE; c.lineWidth = FORM.strich; this.star(x, y); }
    // Nase
    c.save(); c.rotate(nose); c.strokeStyle = NOSE; c.lineWidth = FORM.strich; c.beginPath(); c.moveTo(0, -r * 0.42); c.lineTo(0, -r + 3); c.stroke(); c.fillStyle = NOSE; c.beginPath(); c.moveTo(0, -r + 1); c.lineTo(5.5, -r + 12); c.lineTo(-5.5, -r + 12); c.fill();
    const k = r / 58; c.scale(k, k); c.strokeStyle = P.kohle; c.lineWidth = FORM.strich; c.lineJoin = 'round'; c.fillStyle = NOSE; c.beginPath(); c.moveTo(-7, 8); c.lineTo(-14, 20); c.lineTo(-14, 26); c.lineTo(-6, 21); c.moveTo(7, 8); c.lineTo(14, 20); c.lineTo(14, 26); c.lineTo(6, 21); c.stroke(); c.fill();
    c.fillStyle = CREAM; c.beginPath(); c.moveTo(0, -27); c.bezierCurveTo(9, -18, 9, 6, 7, 21); c.lineTo(-7, 21); c.bezierCurveTo(-9, 6, -9, -18, 0, -27); c.stroke(); c.fill(); c.fillStyle = P.petrol3; c.beginPath(); c.arc(0, -7, 3.4, 0, TAU); c.fill(); c.restore();
    // Glanz auf dem Glas
    c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip(); c.fillStyle = al(P.creme, 0.07); c.beginPath(); c.ellipse(-r * 0.25, -r * 0.62, r * 0.8, r * 0.42, -0.35, 0, TAU); c.fill(); c.restore();
  }
  mark(x, y, col, back) {
    const c = this.c; for (const [w, s] of [[FORM.strich * 2.5, P.kohle], [FORM.strich, col]]) { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.arc(x, y, 6, 0, TAU); if (back) { c.moveTo(x - 4, y - 4); c.lineTo(x + 4, y + 4); c.moveTo(x + 4, y - 4); c.lineTo(x - 4, y + 4); } else { c.moveTo(x, y - 6); c.lineTo(x, y - 11); c.moveTo(x - 6, y); c.lineTo(x - 11, y); c.moveTo(x + 6, y); c.lineTo(x + 11, y); } c.stroke(); }
    if (!back) { c.fillStyle = col; c.beginPath(); c.arc(x, y, 1.8, 0, TAU); c.fill(); }
  }
  star(x, y) { const c = this.c; c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + TAU / 8; c.moveTo(x + cos(a) * 3, y + sin(a) * 3); c.lineTo(x + cos(a) * 9, y + sin(a) * 9); } c.stroke(); }
}
