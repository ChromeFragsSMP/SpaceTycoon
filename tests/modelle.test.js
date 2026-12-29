// Netze, Planetenstufen und Kartenzeichen: was sich ohne Grafikkarte prüfen lässt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KARTE, KLASSE, PLANET } from '../js/core/tokens.js';
import { icosphere, octaves } from '../js/ego/planet.js';
import { bakeAO, box, lathe, panel, slots, weld } from '../js/ego/kit.js';
import { MASS, glide } from '../js/ego/crew.js';
import { ZEICHEN, cross, placeLabels } from '../js/render/zeichen.js';
import { BODIES } from '../js/data/bodies.js';

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), tris = (g) => g.index.count / 3;

test('Planetennetz: jede Richtung kommt genau einmal vor und liegt auf der Kugel', () => {
  const g = icosphere(9), p = g.attributes.position, seen = new Set(); for (let i = 0; i < p.count; i++) { assert.ok(Math.abs(Math.hypot(p.getX(i), p.getY(i), p.getZ(i)) - 1) < 1e-6); seen.add([p.getX(i), p.getY(i), p.getZ(i)].map((x) => (x + 0).toFixed(4).replace('-0.0000', '0.0000')).join()); }
  assert.equal(seen.size, p.count); assert.equal(p.count, 10 * 10 ** 2 + 2); assert.equal(tris(g), 20 * 10 ** 2); // Euler: V = F / 2 + 2, also keine offene Kante
});
test('Planetenstufen: Held zwischen 30.000 und 60.000 Dreiecken, jede weitere höchstens ein Viertel', () => {
  const n = PLANET.stufen.map((d) => tris(icosphere(d))); assert.ok(n[0] >= 3e4 && n[0] <= 6e4, n.join()); assert.ok(n[1] <= n[0] / 4 && n[2] <= n[1] / 4, n.join()); assert.ok(PLANET.ab[0] > PLANET.ab[1]); assert.ok(PLANET.relief <= 0.02 && PLANET.saum <= 1.06);
});
test('Raue Welten tragen mehr Oktaven als glatte', () => { assert.ok(octaves(BODIES.mond) > octaves(BODIES.jupiter)); });
test('Bauteile: verschweißt, mit Fase, Verdeckung nur dunkler als Weiß', () => {
  const g = weld([box(0.2, 0.2, 0.2).toNonIndexed()], [[-1, -0.3, -1, 1, -0.11, 1]]), n = g.attributes.position.count, c = g.attributes.color; assert.ok(g.index && n < g.index.count / 3); let lo = 1, hi = 0; for (let i = 0; i < n; i++) { lo = Math.min(lo, c.getX(i)); hi = Math.max(hi, c.getX(i)); } assert.ok(lo < 0.75 && hi > 0.97, `${lo} ${hi}`);
  assert.ok(bakeAO(lathe([[0, 0], [1, 0], [1, 1], [0, 1]], 12)).attributes.color.getX(0) === 1); const p = panel(0.4, 0.2, 0.01, { holes: slots(0, 0, 0.2, 0.1, 3) }); p.computeBoundingBox(); assert.ok(Math.abs(p.boundingBox.max.x - 0.2) < 1e-6 && Math.abs(p.boundingBox.max.z - 0.01) < 1e-6 && p.boundingBox.min.z > -1e-6);
});
test('Keine harten Quader, feste Werkstoffklassen, ein Maßsatz für alle', () => {
  for (const f of ['autopilot', 'cockpit-scene', 'crew', 'kit', 'hud-display']) assert.doesNotMatch(read(`js/ego/${f}.js`), /\bnew BoxGeometry/, f); for (const f of ['cockpit-scene', 'crew', 'hud-display']) assert.doesNotMatch(read(`js/ego/${f}.js`), /new MeshStandardMaterial/, f + ': Werkstoffe gehören in textures.js'); assert.ok(Object.isFrozen(MASS)); assert.equal(Object.keys(KLASSE).length, 6);
});
test('Bewegungen laufen an und aus, ohne über das Ziel zu schießen', () => {
  const m = { p: [0], v: [0] }, s = [0]; for (let i = 0; i < 90; i++) s.push(glide(m, 0, 1, 0.5, 1 / 60)); const step = s.slice(1).map((x, i) => x - s[i]); assert.ok(step[0] < step[6]); assert.ok(step.at(-1) < step[10] / 5); assert.ok(Math.max(...s) <= 1.001 && s.at(-1) > 0.98);
});
test('Kartenzeichen liegen im 24er-Raster und nehmen Farben nur aus Rollen', () => {
  for (const [k, z] of Object.entries(ZEICHEN)) for (const d of [z.form, z.fein]) if (d) { let x = 0, y = 0; for (const [, c, a] of d.matchAll(/([MLHVAZ])([^MLHVAZ]*)/g)) { const n = a.trim().split(/[ ,]+/).filter(Boolean).map(Number); if (c === 'H') x = n[0]; else if (c === 'V') y = n[0]; else if (c !== 'Z') [x, y] = n.slice(-2); assert.ok(x >= 2 && x <= 22 && y >= 2 && y <= 22, `${k}: ${c}${a}`); } }
  const s = read('js/render/zeichen.js'); assert.match(s, /import \{ ROLLE, FORM, KARTE, al \}/); assert.doesNotMatch(s, /\bP\./); assert.equal(KARTE.raster, 24);
});
test('Schilder überlappen nie, das Wichtigste gewinnt, gemerkte Plätze bleiben', () => {
  let a = 7; const r = () => (a = (a * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 60; k++) {
    const labels = Array.from({ length: 40 }, (_, i) => ({ id: 'l' + i, x: r() * 500, y: r() * 300, r: 4 + r() * 8, w: 30 + r() * 120, pri: Math.floor(r() * 10), up: r() < 0.5 })), blocks = labels.map((l) => ({ id: l.id, x0: l.x - l.r, y0: l.y - l.r, x1: l.x + l.r, y1: l.y + l.r })), last = new Map(), out = placeLabels(labels, blocks, 500, 300, last);
    assert.ok(out.length > 5); out.forEach((p, i) => { for (let j = 0; j < i; j++) assert.ok(!cross(p, out[j])); for (const b of blocks) assert.ok(b.id === p.label.id || !cross(p, b)); assert.ok(p.x0 >= 2 && p.y0 >= 2 && p.x1 <= 498 && p.y1 <= 298); });
    const again = placeLabels(labels, blocks, 500, 300, last); assert.deepEqual(again.map((p) => p.label.id + p.slot), out.map((p) => p.label.id + p.slot));
  }
});
