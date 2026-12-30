// Menschen: im Raumanzug, in der Basis und als Porträt in der Personalakte.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { P, al } from '../core/tokens.js';
import { TAU, clamp, lerp } from '../core/util.js';
import { line, disc, rect, tint, gespiegelt, INK, CREAM, ORANGE } from './rocketart.js';
import { studio } from './material.js';
import { aktiv, dauerhaft, male } from './atelier.js';
import { KOPF, kopf, mensch } from './motive.js';

export const JOB = { flug: P.rot3, forschung: P.petrol4, technik: P.gold3 };
export const jobOf = (p) => (p ? Object.keys(JOB).reduce((a, k) => (p.skill[k] > p.skill[a] ? k : a), 'flug') : 'flug');
const blob = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };

/** Steuerdüse am Tornister */
function flamme(c, t) { for (const [w, l, q] of [[0.2, 0.75, al(P.gold3, 0.75)], [0.1, 0.5, P.gold5]]) { c.fillStyle = q; c.beginPath(); c.moveTo(-0.44 - w / 2, -0.56); c.lineTo(-0.44 + w / 2, -0.56); c.lineTo(-0.44, -0.56 + l * (0.8 + 0.3 * Math.sin(t * 50))); c.fill(); } }
/** Raumanzug, Ursprung an den Füßen, Einheit 1 m, y nach unten. */
export function drawSuit(c, { step = 0, ground = true, face = 1, act = 0, jet = 0, col = ORANGE, sit = false, t = 0, lit = studio } = {}) {
  if (aktiv()) {
    const [pose, k] = sit ? ['sitzen', 0] : !ground ? ['schweben', 0] : act > 0 ? ['greifen', act] : step ? ['gehen', step * 2.5 / TAU] : ['ruhe', t * 1.6 / TAU]; c.save(); if (face < 0) c.scale(-1, 1); if (jet > 0) flamme(c, t); const ok = male(c, mensch('anzug', pose, k, col), lit(gespiegelt(c))); c.restore(); if (ok) return;
  }
  c.save(); if (face < 0) c.scale(-1, 1);
  const sw = ground ? Math.sin(step * 2.5) : 0, idle = Math.sin(t * 1.6) * 0.012, sh = tint(CREAM, -0.2), hipY = sit ? -0.55 : -0.66;
  const leg = (k, shade) => {
    const a = sit ? 1.35 : ground ? k * sw * 0.55 : k * 0.28 + 0.2, b = sit ? 0.1 : a - (ground ? Math.max(0, -k * sw) * 0.75 : 0.65);
    const kx = Math.sin(a) * 0.32, ky = hipY + Math.cos(a) * 0.32, fx = kx + Math.sin(b) * 0.3, fy = ky + Math.cos(b) * 0.3;
    line(c, [[0, hipY], [kx, ky], [fx, fy]], 0.23, shade ? sh : CREAM); line(c, [[lerp(kx, fx, 0.45), lerp(ky, fy, 0.45)], [lerp(kx, fx, 0.62), lerp(ky, fy, 0.62)]], 0.24, col); line(c, [[fx - 0.02, fy + 0.02], [fx + 0.11, fy + 0.02]], 0.17, P.stahl2);
  };
  const arm = (k, shade) => {
    let a = ground ? -k * sw * 0.6 : -0.9 + k * 0.5, b = a + 0.45;
    if (act > 0 && !shade) { const q = Math.sin(clamp(act, 0, 1) * Math.PI); a = lerp(a, 1.05, q); b = lerp(b, 0.75, q); }
    if (sit) { a = 1; b = 1.5; }
    const y0 = -1.14 + idle, ex = Math.sin(a) * 0.27, ey = y0 + Math.cos(a) * 0.27, hx = ex + Math.sin(b) * 0.25, hy = ey + Math.cos(b) * 0.25;
    line(c, [[0.02, y0], [ex, ey], [hx, hy]], 0.18, shade ? sh : CREAM); line(c, [[lerp(0.02, ex, 0.55), lerp(y0, ey, 0.55)], [lerp(0.02, ex, 0.75), lerp(y0, ey, 0.75)]], 0.19, col); disc(c, hx, hy, 0.1, P.stahl2);
  };
  if (act > 0 && !sit) c.translate(0, 0.18 * Math.sin(clamp(act, 0, 1) * Math.PI));
  arm(-1, true); leg(-1, true);
  if (jet > 0) flamme(c, t);
  blob(c, -0.56, -1.42 + idle, 0.36, 0.86, 0.08, P.fels4); blob(c, -0.56, -1.42 + idle, 0.13, 0.86, 0.06, P.stahl4); rect(c, -0.52, -0.92, 0.28, 0.07, col);
  leg(1); blob(c, -0.28, -1.26 + idle, 0.56, 0.72, 0.17, CREAM); c.save(); c.beginPath(); c.roundRect(-0.28, -1.26 + idle, 0.56, 0.72, 0.17); c.clip(); rect(c, -0.28, -1.26, 0.13, 0.8, sh); c.restore();
  blob(c, 0.03, -1.06 + idle, 0.22, 0.2, 0.03, P.stahl2); rect(c, 0.07, -1.02 + idle, 0.06, 0.05, P.moos4); rect(c, 0.16, -1.02 + idle, 0.05, 0.05, ORANGE); rect(c, -0.27, -0.68, 0.54, 0.07, col);
  arm(1);
  disc(c, 0.02, -1.56 + idle, 0.345, tint(CREAM, -0.16)); disc(c, 0.04, -1.57 + idle, 0.32, CREAM); blob(c, -0.03, -1.77 + idle, 0.38, 0.38, 0.17, P.stahl1); blob(c, 0.0, -1.745 + idle, 0.33, 0.32, 0.14, P.gold3);
  c.fillStyle = al(P.creme, 0.75); c.beginPath(); c.ellipse(0.1, -1.65 + idle, 0.045, 0.085, 0.5, 0, TAU); c.fill(); line(c, [[-0.2, -1.8 + idle], [-0.26, -1.98 + idle]], 0.035, INK); disc(c, -0.26, -1.98 + idle, 0.035, ORANGE);
  c.restore();
}

function hair(c, f, top) {
  c.fillStyle = f.hair; const cut = f.cut;
  if (!top) { // was hinter dem Kopf liegt
    if (cut === 1) { c.beginPath(); c.roundRect(25, 26, 50, 48, 20); c.fill(); }
    if (cut === 3) { c.beginPath(); c.ellipse(50, 38, 33, 28, 0, 0, TAU); c.fill(); }
    if (cut === 5) { c.beginPath(); c.arc(50, 13, 10, 0, TAU); c.fill(); }
    return;
  }
  c.beginPath();
  if (cut === 0) { c.moveTo(28, 42); c.quadraticCurveTo(26, 17, 52, 17); c.quadraticCurveTo(76, 18, 73, 43); c.quadraticCurveTo(66, 29, 46, 31); c.quadraticCurveTo(33, 32, 28, 42); }
  else if (cut === 1) { c.moveTo(27, 48); c.quadraticCurveTo(24, 17, 50, 17); c.quadraticCurveTo(77, 17, 74, 48); c.quadraticCurveTo(66, 30, 36, 33); c.quadraticCurveTo(30, 36, 27, 48); }
  else if (cut === 2) { c.moveTo(29, 34); c.quadraticCurveTo(32, 19, 50, 19); c.quadraticCurveTo(69, 19, 72, 34); c.quadraticCurveTo(60, 27, 50, 27); c.quadraticCurveTo(38, 27, 29, 34); }
  else if (cut === 3) { c.moveTo(27, 42); for (let i = 0; i <= 6; i++) { const a = Math.PI + i * Math.PI / 6; c.arc(50 + 22 * Math.cos(a), 34 + 14 * Math.sin(a), 9, a - 1.4, a + 1.4); } c.quadraticCurveTo(60, 32, 50, 32); c.quadraticCurveTo(36, 32, 27, 42); }
  else if (cut === 4) { c.moveTo(28, 40); c.quadraticCurveTo(30, 12, 62, 15); c.quadraticCurveTo(80, 19, 73, 42); c.quadraticCurveTo(70, 30, 58, 28); c.quadraticCurveTo(48, 38, 28, 40); }
  else { c.moveTo(28, 42); c.quadraticCurveTo(27, 18, 50, 18); c.quadraticCurveTo(74, 18, 72, 42); c.quadraticCurveTo(66, 28, 50, 28); c.quadraticCurveTo(34, 28, 28, 42); }
  c.fill();
}

/** Porträt in einem Quadrat der Kantenlänge s. */
export function drawPortrait(c, p, s, { bg = true, tired = false } = {}) {
  const f = p.face, job = JOB[jobOf(p)]; c.save(); c.scale(s / 100, s / 100); c.beginPath(); c.rect(0, 0, 100, 100); c.clip();
  if (bg) { rect(c, 0, 0, 100, 100, P.petrol1); c.fillStyle = P.petrol3; c.beginPath(); c.arc(50, 58, 44, 0, TAU); c.fill(); }
  if (aktiv()) { c.save(); const b = 100 / (KOPF[2] - KOPF[0]); c.translate(50, KOPF[3] * b); c.scale(b, b); const ok = male(c, kopf(job, f, tired)); c.restore(); if (ok) { c.restore(); return; } }
  hair(c, f, false);
  c.fillStyle = CREAM; c.beginPath(); c.moveTo(8, 104); c.quadraticCurveTo(10, 78, 34, 74); c.lineTo(66, 74); c.quadraticCurveTo(90, 78, 92, 104); c.fill(); c.fillStyle = tint(CREAM, -0.16); c.beginPath(); c.moveTo(68, 74); c.quadraticCurveTo(90, 78, 92, 104); c.lineTo(74, 104); c.fill();
  rect(c, 12, 92, 18, 5, job); rect(c, 72, 92, 18, 5, job); c.fillStyle = P.fels4; c.beginPath(); c.ellipse(50, 77, 23, 8, 0, 0, TAU); c.fill(); c.fillStyle = P.stahl2; c.beginPath(); c.ellipse(50, 75.5, 18, 5.6, 0, 0, TAU); c.fill();
  const dk = tint(f.skin, -0.18); blob(c, 42, 58, 16, 18, 6, dk); disc(c, 27.5, 48, 5, dk); disc(c, 72.5, 48, 5, f.skin);
  blob(c, 28, 24, 44, 44, 20, f.skin); c.save(); c.beginPath(); c.roundRect(28, 24, 44, 44, 20); c.clip(); c.fillStyle = al(P.rost1, 0.1); c.fillRect(60, 20, 14, 52); c.restore();
  if (f.beard) { c.fillStyle = f.hair; c.beginPath(); if (f.beard === 1) { c.moveTo(29, 50); c.quadraticCurveTo(30, 71, 50, 71); c.quadraticCurveTo(70, 71, 71, 50); c.quadraticCurveTo(64, 57, 50, 57); c.quadraticCurveTo(36, 57, 29, 50); c.fill(); } else { c.ellipse(50, 57, 9, 3, 0, 0, TAU); c.fill(); } }
  c.fillStyle = P.stahl1; for (const x of [40, 60]) { if (tired) rect(c, x - 3.5, 47, 7, 1.8, P.stahl1); else { c.beginPath(); c.ellipse(x, 47.5, 2.6, 3.3, 0, 0, TAU); c.fill(); } }
  const bw = f.brow; for (const k of [-1, 1]) line(c, [[50 + k * 14.5, 41 - (bw === 2 ? 1.5 : 0)], [50 + k * 6.5, 40.5 - (bw === 1 ? 2 : 0)]], 2.1, tint(f.hair, -0.2));
  line(c, [[50, 49], [51.8, 54], [49, 54.6]], 1.5, dk);
  c.strokeStyle = f.beard === 1 ? P.papier : tint(f.skin, -0.5); c.lineWidth = 1.9; c.beginPath(); if (tired) { c.moveTo(45, 61); c.lineTo(55, 61); } else c.arc(50, 57.5, 5, 0.35, Math.PI - 0.35); c.stroke();
  hair(c, f, true);
  if (f.glasses) { c.strokeStyle = P.stahl1; c.lineWidth = 1.9; for (const x of [40, 60]) { c.beginPath(); c.arc(x, 47.5, 6.6, 0, TAU); c.stroke(); } line(c, [[46.6, 47], [53.4, 47]], 1.9, P.stahl1); }
  c.restore();
}
const faces = new Map();
export function portrait(p, s = 96, opt) {
  if (aktiv()) { const b = document.createElement('canvas'); b.width = b.height = s; return dauerhaft(b, (x) => drawPortrait(x, p, s, opt)); }
  const k = p.id + JSON.stringify(p.face) + s + (opt?.tired ? 't' : ''); let v = faces.get(k);
  if (!v) { v = document.createElement('canvas'); v.width = v.height = s; drawPortrait(v.getContext('2d'), p, s, opt); faces.set(k, v); }
  const c = document.createElement('canvas'); c.width = c.height = s; c.getContext('2d').drawImage(v, 0, 0); return c;
}

/** Bewohner in Arbeitskleidung, Ursprung an den Füßen, Einheit 1 m. pose: 'geht','steht','sitzt','liegt','hand' */
export function drawIndoor(c, p, { pose = 'steht', t = 0, face = 1, lit = studio } = {}) {
  const f = p?.face ?? { hair: P.sand1, skin: P.rost5, cut: 0 }, col = JOB[jobOf(p)], pant = P.petrol2; c.save(); if (face < 0) c.scale(-1, 1);
  if (aktiv() && p?.face) { const [was, k] = { geht: ['gehen', t * 7 / TAU], sitzt: ['sitzen', 0], liegt: ['liegen', 0], hand: ['winken', t * 6 / TAU] }[pose] ?? ['ruhe', t * 2 / TAU]; if (male(c, mensch('bewohner', was, k, col, f), lit(gespiegelt(c)))) { c.restore(); return; } }
  if (pose === 'liegt') { c.translate(-0.8, -0.14); c.rotate(Math.PI / 2); c.translate(0, 0); }
  const sw = pose === 'geht' ? Math.sin(t * 7) : 0, sit = pose === 'sitzt', b = pose === 'liegt' ? 0 : Math.sin(t * 2) * 0.01, hy = sit ? -0.5 : -0.8;
  if (sit) { line(c, [[0, hy], [0.36, hy], [0.36, -0.06]], 0.19, pant); } else for (const k of [-1, 1]) line(c, [[0, hy], [k * sw * 0.28, -0.06]], 0.18, pant);
  const top = hy - 0.58 + b; blob(c, -0.19, top, 0.38, 0.62, 0.12, col);
  const a = pose === 'hand' ? 1.3 + Math.sin(t * 6) * 0.25 : sit ? 1.1 : -sw * 0.6; line(c, [[0, top + 0.14], [Math.sin(a) * 0.42, top + 0.14 + Math.cos(a) * 0.42]], 0.13, tint(col, -0.2)); disc(c, Math.sin(a) * 0.45, top + 0.14 + Math.cos(a) * 0.45, 0.07, f.skin);
  disc(c, 0.02, top - 0.2, 0.2, f.skin); c.fillStyle = f.hair; c.beginPath(); c.arc(0, top - 0.24, 0.21, Math.PI * 0.95, TAU * 0.99); c.quadraticCurveTo(0.05, top - 0.3, -0.12, top - 0.2); c.fill(); if (f.cut === 1 || f.cut === 5) blob(c, -0.22, top - 0.28, 0.14, 0.32, 0.06, f.hair);
  disc(c, 0.1, top - 0.19, 0.022, INK); c.restore();
}
