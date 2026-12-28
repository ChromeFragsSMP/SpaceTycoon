// Zusammenbau in der Montagehalle: Reihenfolge egal, keine Lücken, nichts Loses.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../js/game/assembly.js';
import { PARTS, PART_LIST } from '../js/data/parts.js';
import { PRESETS } from '../js/data/presets.js';
import { rng } from '../js/core/util.js';
import { preset } from './hilfe.js';

const row = (id) => [id, -PARTS[id].w / 2, 0, false];
const tap = (rows, id) => (rows.length ? A.insertNear(rows, [row(id)], A.bestJoint(rows, id).k) : [row(id)]);
const order = (rows) => A.column(rows).map((i) => rows[i][0]).join(' ');
const sound = (rows, note) => {
  assert.ok(!rows.length || A.isWhole(rows), 'lose Teile: ' + note);
  rows.forEach((a, i) => rows.forEach((b, j) => { if (j > i) assert.ok(!A.hits(a, b), `${a} steckt in ${b}: ${note}`); }));
};

test('Gleich, in welcher Reihenfolge man antippt: Das Triebwerk sitzt unten, die Kapsel oben', () => {
  const perm = (l) => (l.length < 2 ? [l] : l.flatMap((x, i) => perm([...l.slice(0, i), ...l.slice(i + 1)]).map((p) => [x, ...p])));
  for (const p of perm(['foehn', 'tm4', 'spatz', 'schirm'])) assert.equal(order(p.reduce(tap, [])), 'foehn tm4 spatz schirm', p.join());
});

test('Zwei Stufen, von unten wie von oben gebaut', () => {
  const want = 'foehn tm4 dm foehn tm2 spatz schirm';
  assert.equal(order(['foehn', 'tm4', 'dm', 'foehn', 'tm2', 'spatz', 'schirm'].reduce(tap, [])), want);
  assert.equal(order(['spatz', 'schirm', 'tm2', 'foehn', 'dm', 'tm4', 'foehn'].reduce(tap, [])), want);
});

test('Herausnehmen schließt die Lücke, Einsetzen stellt die Rakete wieder her', () => {
  for (const p of PRESETS) for (const i of A.column(p.rows)) {
    const k = A.column(p.rows).indexOf(i), { group, rest, lost } = A.take(p.rows, i); sound(A.removePart(p.rows, i), `${p.name} ohne ${p.rows[i][0]}`);
    const back = !lost && A.insert(rest, group, k); if (back) { sound(back, p.name); assert.equal(order(back), order(p.rows)); }
  }
});

test('Ersetzen behält Seitenteile an der neuen Wand', () => {
  const r = preset('huepfer').rows, out = A.replacePart(r, r.findIndex((q) => q[0] === 'foehn'), 'orkan');
  sound(out, 'Orkan'); assert.equal(order(out), 'orkan tm4 spatz schirm'); assert.equal(out.filter((q) => q[0] === 'flosse').length, 2);
});

test('Lose Teile lassen sich zusammenschieben', () => {
  const r = preset('kiebitz').rows.filter((q) => q[0] !== 'tm4').map((q) => (q[0] === 'schirm' ? [q[0], q[1], q[2] + 6, q[3]] : q));
  assert.ok(!A.isWhole(r)); sound(A.tidy(r), 'aufgeräumt');
});

test('Zufälliges Bauen hinterlässt nie Loses oder Verkeiltes', () => {
  const R = rng(5), stackable = PART_LIST.filter((d) => !d.side).map((d) => d.id);
  for (let n = 0; n < 60; n++) {
    let rows = [...PRESETS[Math.floor(R() * PRESETS.length)].rows];
    for (let s = 0; s < 14; s++) {
      const col = A.column(rows), id = stackable[Math.floor(R() * stackable.length)], i = col[Math.floor(R() * col.length)], what = R();
      const out = !col.length ? [row(id)] : what < 0.45 ? tap(rows, id) : what < 0.75 ? A.removePart(rows, i) : A.replacePart(rows, i, id);
      if (out) { sound(out, `Runde ${n}, Schritt ${s}`); rows = out; }
    }
  }
});

test('Die Werksentwürfe sind frei von Überschneidungen und lassen sich alle erweitern', () => {
  for (const p of PRESETS) { sound(p.rows, p.name); const n = A.column(p.rows).filter((_, k) => A.insert(p.rows, [row('tm2')], k)).length; assert.ok(n >= 2, `${p.name}: nur ${n} freie Fugen`); }
});
