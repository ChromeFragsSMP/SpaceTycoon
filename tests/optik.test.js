// Der Filmlook ist Zugabe: Ohne Grafikkarte muss alles so laufen wie zuvor.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Film, LEVEL, tuning, veil } from '../js/render/film.js';
import { light, lampAngle, studio } from '../js/render/material.js';

test('Ohne WebGL bleibt der Filmdurchgang aus und die Zeichnung sichtbar', () => {
  const scene = { style: { opacity: '' }, width: 10, height: 10 }, f = new Film(null, {}, scene, LEVEL.hoch); assert.equal(f.on, false); assert.equal(f.lower(), false); f.draw(0.016, {}); assert.equal(scene.style.opacity, '');
});
test('Zähe Bilder schalten Stufe um Stufe ab, flüssige nicht', () => {
  const scene = { style: {} }, f = new Film(null, {}, scene, 3); f.gl = { bindFramebuffer() {} }; f.set(3); for (let i = 0; i < 400; i++) f.watch(1 / 60); assert.equal(f.level, 3); for (let i = 0; i < 400; i++) f.watch(1 / 30); assert.equal(f.level, 3, '30 Bilder je Sekunde sind erlaubt');
  let n = 0; while (f.on && n++ < 200) f.watch(0.08); assert.equal(f.level, 0); assert.ok(n < 60, 'braucht ' + n); assert.equal(scene.style.opacity, ''); assert.equal(tuning.cap, 0, 'gilt auch für den nächsten Raum'); tuning.cap = 3;
});
test('Licht folgt Sonne und Neigung und wird je Stufe nur einmal angelegt', () => {
  const l = light(Math.PI / 2, 0, 1); assert.ok(l.l[1] > 0.8 && Math.abs(l.l[0]) < 0.05 && l.up[1] > 0.99); assert.equal(light(Math.PI / 2 + 0.01, 0, 1), l);
  const kipp = light(Math.PI / 2, Math.PI / 2, 1); assert.ok(kipp.l[0] < -0.8, 'nach rechts gekippt trifft das Licht von oben die linke Seite'); assert.ok(light(0, 0, 1).l[0] > 0 && light(0, 0, 1, true).l[0] < 0, 'gespiegelte Teile bekommen gespiegeltes Licht'); assert.notEqual(studio(true), studio(false));
  for (let a = 0; a < 6.3; a += 0.1) assert.ok(Math.sin(lampAngle(a, true)) > 0.2, 'am Boden scheint nichts von unten');
});
test('Belagsfarbe unter dem Nachtschleier', () => { assert.deepEqual(veil('#ff0000').map(Math.round), [1, 0, 0]); assert.ok(veil('#ffffff', ['#000000', 0.5]).every((x) => Math.abs(x - 0.5) < 1e-9)); });
