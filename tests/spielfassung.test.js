// Prüft die leichte Fassung, die das Spiel lädt, gegen die Vorlagen in build/models: vollständig, gleich gebaut, kleine Karten.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { PARTS } from '../js/data/parts.js';
import { MODULES } from '../js/data/modules.js';
import { BODY_LIST } from '../js/data/bodies.js';
import { GELAENDE } from '../js/data/gelaende.js';
import { SAMPLES } from '../js/data/samples.js';
import { bau, bein, fund, mensch, probe, rover, stueck, teil, zentrifuge } from '../js/render/motive.js';
import { leer } from '../js/render/modelle.js';

const root = new URL('../build/', import.meta.url), ALT = new URL('models/', root), NEU = new URL('spiel/', root), lies = (u) => JSON.parse(readFileSync(new URL('models.json', u), 'utf8')), alt = lies(ALT), neu = lies(NEU), ids = Object.keys(alt);
const glb = (u, id) => { const d = readFileSync(new URL(id + '.glb', u)), n = d.readUInt32LE(12); assert.equal(d.toString('latin1', 0, 4), 'glTF', id); return { j: JSON.parse(d.toString('utf8', 20, 20 + n)), bin: d.subarray(28 + n) }; };
const paare = ids.map((id) => [id, glb(ALT, id), glb(NEU, id)]);

test('Leichte Fassung: jedes Modell ist da, sonst nichts', () => {
  assert.deepEqual(Object.keys(neu).sort(), [...ids].sort()); assert.deepEqual(readdirSync(NEU).filter((f) => f.endsWith('.glb')).sort(), ids.map((i) => i + '.glb').sort());
});
test('Leichte Fassung: Netze, Knoten und Bewegungen stimmen mit der Vorlage überein', () => {
  for (const [id, a, b] of paare) { const form = ({ j }) => [j.nodes, j.scenes, j.meshes, j.skins, (j.animations ?? []).map((x) => [x.name, x.channels]), j.materials.map((m) => m.name)]; assert.deepEqual(form(b), form(a), id); }
});
test('Leichte Fassung: alle Karten sind WebP mit passender Erweiterung, zusammen unter 70 MB', () => {
  let summe = 0; for (const [id, , { j, bin }] of paare) {
    summe += statSync(new URL(id + '.glb', NEU)).size; if (!j.images?.length) continue; assert.ok(j.extensionsRequired.includes('EXT_texture_webp'), id);
    for (const i of j.images) { assert.equal(i.mimeType, 'image/webp', id); const v = j.bufferViews[i.bufferView], o = v.byteOffset ?? 0; assert.equal(bin.toString('latin1', o, o + 4) + bin.toString('latin1', o + 8, o + 12), 'RIFFWEBP', id); }
  } assert.ok(summe < 70e6, `${summe}`);
});
test('Motive der Seitenansicht greifen nur auf vorhandene Modelle zu', () => {
  const da = (m, wer) => { assert.ok(m?.obj, wer); const id = m.obj.split(/[|!]/)[0]; assert.ok(neu[id], `${wer}: ${id}`); return id; };
  for (const p of Object.values(PARTS)) if (!leer(p)) da(teil(p.id), p.id);
  for (const p of Object.values(PARTS)) if (p.leg) da(bein(p.id, 1), p.id);
  da(rover(), 'Rover'); da(mensch('anzug', null, 0, null, null), 'Anzug'); da(stueck('gang', 0, 1), 'Gang');
  for (const s of Object.values(SAMPLES)) { const m = probe(s.form, s.c1, s.c2); assert.ok(neu[m.ids[0]], s.id); assert.equal(probe(s.form, s.c1, s.c2), m); } for (const d of Object.values(GELAENDE)) if (d.gruppe === 'funde') assert.ok(neu[fund(d.id.slice(5)).ids[0]], d.id); else if (d.gruppe === 'zentrum') da(bau(d.id), d.id);
  assert.equal(zentrifuge(0), zentrifuge(Math.PI * 2)); assert.equal(zentrifuge(0).obj, zentrifuge(1).obj); assert.ok(bau('kontrollzentrum', { nur: 'schuessel', dreh: 0.5 }) !== bau('kontrollzentrum', { nur: 'schuessel' }));
  for (const m of Object.values(MODULES)) if (neu[m.id]) da(bau(m.id, {}), m.id);
});
test('Für jede Welt gibt es ein Modell mit drei Stufen', () => { for (const b of BODY_LIST) if (b.id !== 'sonne') { assert.ok(neu[b.id], b.id); assert.equal(neu[b.id].lod.length, 3, b.id); } });
