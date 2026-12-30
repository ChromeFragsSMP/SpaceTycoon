// Prüft die gebauten .glb gegen das Verzeichnis: Draco, Budgets, Karten, Werkstoffklassen, Maße.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { KLASSE, PLANET } from '../js/core/tokens.js';
import { BODY_LIST } from '../js/data/bodies.js';
import { CELL, PARTS } from '../js/data/parts.js';
import { PRESETS } from '../js/data/presets.js';
import { MODULES } from '../js/data/modules.js';
import { BAUTEN, bauId } from '../js/data/bauten.js';
import { FIGUREN } from '../js/data/figuren.js';
import { PLANETEN } from '../js/data/planeten.js';
import { GELAENDE } from '../js/data/gelaende.js';
import { FINDS, SAMPLES } from '../js/data/samples.js';
import { KABINE, SCHILDER, lampen, pultpunkt, schalter } from '../js/data/kabine.js';
import { Cockpit } from '../js/ego/cockpit-scene.js';
import { Euler, Group, Matrix4, MeshBasicMaterial, Quaternion, Vector3 } from '../js/ego/vendor/three.js';
import { makePerson } from '../js/data/people.js';
import { rng } from '../js/core/util.js';
import { basisplan, bauteil, farbeVon, leer, sichtbar, sohle, stationsplan, verkleidungen } from '../js/render/modelle.js';
import { stil, welten } from '../tools/stil-blender.mjs';

const root = new URL('../', import.meta.url), dort = new URL('build/models/', root), liste = JSON.parse(readFileSync(new URL('models.json', dort), 'utf8'));
const glb = (f) => { const d = readFileSync(new URL(f, dort)); assert.equal(d.toString('latin1', 0, 4), 'glTF', f); const n = d.readUInt32LE(12); return { j: JSON.parse(d.toString('utf8', 20, 20 + n)), bin: d.subarray(28 + n) }; };
/** Breite, Höhe und Farbart einer eingebetteten PNG */
const png = ({ j, bin }, i) => { const v = j.bufferViews[j.images[i].bufferView], b = bin.subarray(v.byteOffset ?? 0); assert.equal(b.toString('latin1', 1, 4), 'PNG'); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

test('assets/blender/stil.json und planets.json passen zum Spiel (sonst: npm run stil)', () => { for (const [f, soll] of [['stil', stil()], ['planets', welten()]]) assert.equal(readFileSync(new URL(`assets/blender/${f}.json`, root), 'utf8'), soll, f); });
test('Verzeichnis, Skripte und Dateien passen zusammen', () => {
  const skripte = ['raketen', 'bauten', 'besatzung', 'cockpit', 'planeten', 'gelaende', 'funde'].flatMap((o) => readdirSync(new URL(`assets/blender/${o}/`, root))).filter((f) => f.endsWith('.py')).map((f) => f.slice(0, -3)).sort();
  assert.deepEqual(Object.keys(liste).sort(), skripte); assert.deepEqual(readdirSync(dort).filter((f) => f.endsWith('.glb')).sort(), skripte.map((i) => i + '.glb'));
  for (const [id, e] of Object.entries(liste)) { assert.ok(bauteil(id), id); assert.ok(existsSync(new URL(e.datei, dort)), id); assert.ok(e.ersetzt, id); }
});
test('Jedes Bauteil des Spiels hat ein Modell, jede Nutzlast auch ein leeres, jedes Triebwerk eine passende Verkleidung', () => {
  for (const d of Object.values(PARTS)) { assert.ok(liste[d.id], d.id); if (d.load) assert.ok(liste[leer(d.id)], d.id + ' leer'); if (d.eng && !d.eng.solid) { const h = bauteil(`huelle${d.w}x${d.h}`); assert.ok(liste[h.id], h.id); assert.ok(Math.abs(h.h - (d.h - 0.35)) < 1e-9); } }
});
test('Jedes Basismodul hat auf jeder erlaubten Ebene ein Modell, jeder Plan nennt nur vorhandene', () => {
  for (const id of Object.keys(BAUTEN)) assert.ok(liste[id], id); for (const m of Object.values(MODULES)) for (const y of m.ort === 'oben' ? [0] : m.ort === 'unten' ? [1] : [0, 1]) assert.ok(liste[bauId(m.id, y)], m.id + y);
  const raster = { '0,0': { m: 'zentrale' }, '1,0': { m: 'labor' }, '0,1': { m: 'labor' }, '1,1': { m: 'mine', t: 3 }, '0,2': { m: 'lager' } }, plan = basisplan(raster), zahl = (id) => plan.filter((r) => r[0] === id).length;
  for (const r of plan) assert.ok(liste[r[0]], r[0]); assert.deepEqual(['labor', 'labor_unten', 'lager_unten', 'geruest', 'gang', 'gang_unten', 'schacht', 'schacht_unten'].map(zahl), [1, 1, 1, 1, 1, 1, 2, 1]); assert.equal(sohle(0), 0); assert.ok(Math.abs(sohle(1) + 4.65) < 1e-9 && Math.abs(sohle(2) - sohle(1) + 4) < 1e-9);
  for (const n of [1, 4]) { const p = stationsplan(n); for (const r of p) assert.ok(liste[r[0]], r[0]); assert.equal(p.filter((r) => /^orbit\d/.test(r[0])).length, n + 1); }
});
test('Was leuchten kann, ist ein eigener Knoten. Bewegliches hat seinen Knoten', () => {
  const k = (id) => liste[id].lod.flat().map((n) => n.slice(id.length + 1)); for (const id of ['zentrale', 'labor', 'labor_unten', 'quartier', 'lager_unten', 'gewaechs', 'gewaechs_unten', 'mine', 'schmelze', 'raffinerie', 'raffinerie_unten', 'rampe', 'reaktor', 'garage', 'biergarten', 'kleinsat']) assert.ok(k(id).includes('licht'), id);
  for (const [id, ...n] of [['zentrale', 'schuessel'], ['solar', 'tafel1', 'tafel2'], ['eis', 'bohrer'], ['mine', 'lore', 'fels'], ['schmelze', 'kopf', 'druck'], ['lager_unten', 'kisten1', 'kisten2', 'kisten3'], ['garage', 'kiste'], ['hotel', 'licht1', 'licht2', 'licht3', 'glas'], ['geruest', 'balken']]) for (const q of n) assert.ok(k(id).includes(q), `${id}: ${q}`);
});
test('Jedes Modell: Draco, keine Kamera, kein Licht, Karten höchstens 2048 px, feste Werkstoffwerte', () => {
  for (const [id, e] of Object.entries(liste)) {
    const g = glb(e.datei), { j } = g; assert.ok(j.extensionsRequired?.includes('KHR_draco_mesh_compression'), id + ': Draco'); assert.ok(!j.cameras && !j.extensions?.KHR_lights_punctual, id);
    const netze = j.nodes.filter((n) => n.mesh !== undefined).map((n) => n.name).sort(); assert.deepEqual(netze, [...e.lod.flat(), ...(e.zusatz ?? [])].sort(), id);
    let tri = 0; for (const m of j.meshes) for (const p of m.primitives) { tri += j.accessors[p.indices].count / 3; assert.ok(p.extensions.KHR_draco_mesh_compression, id); } assert.equal(tri, e.dreiecke, id);
    assert.deepEqual(j.materials.map((m) => m.name).sort(), e.klassen, id);
    for (const m of j.materials) { const [r, k] = KLASSE[m.name.split('_')[0]], q = m.pbrMetallicRoughness; assert.ok(Math.abs((q.roughnessFactor ?? 1) - r) < 1e-4 && Math.abs((q.metallicFactor ?? 1) - k) < 1e-4, `${id}: ${m.name}`); assert.ok(q.baseColorTexture && (PLANETEN[id] || (m.normalTexture && m.occlusionTexture)), `${id}: ${m.name} ohne Karten`); }
    const w = PLANETEN[id]; assert.equal(j.images.length, w ? (w.gas ? 1 : 3) + (w.wolken ? 2 : 0) + (w.ringe ? 1 : 0) : 3, id); for (let i = 0; i < j.images.length; i++) assert.ok(Math.max(...png(g, i)) <= 2048, id);
    assert.equal(e.vielecke, 0, id + ': Vielecke'); assert.equal(e.uv_doppelt, 0, id + ': UV überlappt'); const soll = w ? { 2048: 433, 1536: 325 }[e.karten.farbe[0]] : FIGUREN[id] ? { bordanzug: 560, pilotensitz: 400 }[id] ?? 460 : BAUTEN[id] ? 100 : (KABINE[id] ?? GELAENDE[id])?.dichte ?? 200; assert.ok(e.dichte >= soll * 0.8 && e.dichte <= soll, id + ': Dichte');
  }
});
test('Budgets: Mondfalke unter 50.000 Dreiecken, Anbauteile unter 10.000', () => {
  const summe = (rows) => [...rows, ...verkleidungen(rows)].reduce((n, r) => n + liste[r[0]].dreiecke, 0); assert.ok(summe(PRESETS.find((p) => p.id === 'mondfalke').rows) < 50000);
  for (const [id, e] of Object.entries(liste)) if (!PLANETEN[id]) assert.ok(e.dreiecke < (FIGUREN[id] ? 20000 : bauteil(id).cat === 'antrieb' ? 12000 : 10000), id);
});
/** Feststoffbooster sind schon in der Zeichnung schmaler als ihr Raster, in Zellen */
const RAND = { boeller: 0.08, kanone: 0.12 };
test('Maße: Jeder Rumpfkörper füllt genau seine Rasterzellen', () => {
  for (const [id, e] of Object.entries(liste)) { const d = bauteil(id); if (d.side || d.bau || d.figur || d.planet || d.kabine) continue; const [x0, , z0, x1, , z1] = e.mass, nah = (a, b) => assert.ok(Math.abs(a - b) < 0.015, `${id}: ${a} statt ${b}`); nah(x1 - x0, (d.w - (RAND[id] ?? 0)) * CELL); nah(z0, 0); nah(z1, d.h * CELL); }
});
test('Maße: Gebäude bleiben in ihrem Feld von 5 x 4 m, Verbindungen und Stationsteile passen genau', () => {
  for (const [id, d] of Object.entries(BAUTEN)) {
    const [x0, y0, z0, x1, y1, z1] = liste[id].mass, nah = (a, b) => assert.ok(Math.abs(a - b) < 0.03, `${id}: ${a} statt ${b}`); if (d.modul || id === 'geruest') { assert.ok(x0 >= -2.55 && x1 <= 2.55 && z0 >= -0.05 && z1 <= 4.35 && y0 >= -2.4 && y1 <= 2.4, id); continue; }
    nah(x1 - x0, d.w * CELL); nah(z0, 0); nah(z1, d.h * CELL);
  }
});
test('Raumfahrtzentrum, Proben und Fundstücke: alle da, in ihrem Kasten, Licht und Bewegliches als eigene Knoten', () => {
  for (const [id, d] of Object.entries(GELAENDE)) { const [x0, , z0, x1, , z1] = liste[id].mass, k = d.kasten; if (d.gruppe !== 'zentrum') { assert.ok(Math.max(...[x0, z0, x1, z1].map(Math.abs)) < 1.2 && Math.max(x1 - x0, z1 - z0) > 1.4, id); continue; } for (const [a, b] of id === 'startturm' ? [] : [[x0, k[0]], [z0, k[1]], [x1, k[2]], [z1, k[3]]]) assert.ok(Math.abs(a - b) < 0.35, `${id}: ${a} statt ${b}`); }
  for (const s of Object.values(SAMPLES)) assert.ok(liste['probe_' + s.form], s.id); for (const f of Object.values(FINDS)) assert.ok(liste['fund_' + f.form], f.id); const k = (id) => liste[id].lod.flat().map((n) => n.slice(id.length + 1));
  for (const id of Object.keys(GELAENDE)) if (id.startsWith('probe_')) for (const f of ['farbe1', 'farbe2']) assert.ok(k(id).includes(f), id);
  for (const [id, ...n] of [['montagehalle', 'innen', 'tor1', 'tor2'], ['startturm', 'feld', 'kopf', 'aufzug', 'arm', 'raum'], ['flutlicht', 'licht'], ['warnlicht', 'licht'], ['kontrollzentrum', 'schuessel'], ['forschungslabor', 'fernrohr', 'glas'], ['auftragsbuero', 'auftraege', 'erfolge', 'kapsel', 'glas'], ['astronautenquartier', 'zentrifuge']]) for (const q of n) assert.ok(k(id).includes(q), `${id}: ${q}`);
});
test('Die Landebeine bringen ihre Bewegung mit', () => { for (const f of ['beins.glb', 'beinl.glb']) { const { j } = glb(f); assert.equal(j.animations.length, 1); assert.equal(j.animations[0].name, 'ausfahren'); } });
/** Gelenke, die jede Figur haben muss */
const ARME = ['oberarm_l', 'unterarm_l', 'oberarm_r', 'unterarm_r'], BEINE = ['schenkel_l', 'wade_l', 'fuss_l', 'schenkel_r', 'wade_r', 'fuss_r'], GELENKE = { anzug: ['huefte', 'rumpf', 'kopf', ...ARME, ...BEINE], bewohner: ['huefte', 'rumpf', 'kopf', 'augen', ...ARME, ...BEINE], bordanzug: ['huefte', 'rumpf', 'kopf', 'augen', ...ARME] };
test('Besatzung: ein Skelett je Figur, alle Netze hängen daran, Bewegungen vollständig, Ruhe zuerst', () => {
  for (const [id, d] of Object.entries(FIGUREN)) {
    const { j } = glb(liste[id].datei); assert.deepEqual((j.animations ?? []).map((a) => a.name), d.posen, id); assert.deepEqual(liste[id].animationen, d.posen, id); if (!GELENKE[id]) { assert.ok(!j.skins, id); continue; }
    assert.equal(d.posen[0], 'ruhe'); assert.equal(j.skins.length, 1, id); assert.deepEqual(j.skins[0].joints.map((n) => j.nodes[n].name).sort(), [...GELENKE[id]].sort(), id);
    for (const n of j.nodes) if (n.mesh !== undefined) { assert.equal(n.skin, 0, n.name); for (const p of j.meshes[n.mesh].primitives) assert.ok('JOINTS_0' in p.attributes && 'WEIGHTS_0' in p.attributes, n.name); }
    for (const n of j.skins[0].joints) { const r = j.nodes[n].rotation ?? [0, 0, 0, 1]; assert.ok(Math.abs(Math.abs(r[3]) - 1) < 1e-4, `${id}: ${j.nodes[n].name} ist in Ruhe gedreht`); }
  }
});
test('Besatzung: Maße wie in der Zeichnung, Füße auf dem Boden', () => {
  for (const [id, d] of Object.entries(FIGUREN)) { const [x0, y0, z0, x1, y1, z1] = liste[id].mass; assert.ok(Math.abs(z0) < 0.01, id); assert.ok(z1 - z0 < d.h * CELL + 0.12 && z1 - z0 > d.h * CELL - 0.1, `${id}: Höhe ${z1}`); assert.ok(-y0 <= (d.w - d.achse) * CELL + 0.03 && y1 <= d.achse * CELL + 0.03, `${id}: Tiefe ${y0} bis ${y1}`); assert.ok(Math.abs(x0 + x1) < 0.01, id + ': Mitte'); }
});
test('Jedes Gesicht findet genau eine Frisur und eine Braue, jede Farbe kommt an', () => {
  const r = rng(5), teile = (id) => liste[id].lod.flat().map((n) => n.slice(id.length + 1));
  for (let i = 0; i < 200; i++) { const { face } = makePerson(r, i), an = teile('bewohner').filter((t) => sichtbar(t, face, false)), zahl = (q) => an.filter((t) => q.test(t)).length; assert.equal(zahl(/^haar/), 1); assert.equal(zahl(/^braue/), 1); assert.equal(zahl(/^bart\d/), face.beard ? 1 : 0); assert.equal(zahl(/^brille/), face.glasses ? 1 : 0); assert.equal(farbeVon('haut', face, 'x'), face.skin); assert.equal(farbeVon('haar' + face.cut, face, 'x'), face.hair); assert.equal(teile('bordanzug').filter((t) => sichtbar(t, face, true) && /^(haar|bart\d)/.test(t)).length, face.beard ? 2 : 1); }
  assert.equal(farbeVon('farbe', {}, 'x'), 'x'); assert.equal(farbeVon('bau', {}, 'x'), null); assert.equal(farbeVon('bartmund', {}, 'x'), null); assert.ok(teile('anzug').includes('licht') && teile('anzug').includes('farbe'));
});
test('Himmelskörper: jede Welt hat ein Modell mit drei Stufen, jede deutlich leichter als die vorige, die feinste unter 60.000 Dreiecken', () => {
  for (const b of BODY_LIST) assert.equal(!!liste[b.id], !b.star, b.id);
  for (const [id, d] of Object.entries(PLANETEN)) {
    const e = liste[id], { j } = glb(e.datei), zahl = (n) => j.meshes[j.nodes.find((k) => k.name === n).mesh].primitives.reduce((s, p) => s + j.accessors[p.indices].count / 3, 0), ecken = (n) => j.meshes[j.nodes.find((k) => k.name === n).mesh].primitives.reduce((s, p) => s + j.accessors[p.attributes.POSITION].count, 0);
    assert.deepEqual(e.lod, [0, 1, 2].map((k) => [`${id}_LOD${k}`])); assert.deepEqual(e.zusatz, [...(d.wolken ? [id + '_wolken'] : []), ...(d.ringe ? [id + '_ring'] : [])]); const t = [0, 1, 2].map((k) => zahl(`${id}_LOD${k}`)), v = [0, 1, 2].map((k) => ecken(`${id}_LOD${k}`));
    assert.deepEqual(t, e.stufen, id); assert.ok(t[0] < 60000, id); for (const k of [1, 2]) assert.ok(t[k] < t[k - 1] / 2.5 && v[k] < v[k - 1] / 2.5, `${id}: Stufe ${k}`);
    const [x0, y0, z0, x1, y1, z1] = e.mass; for (const x of [-x0, -y0, -z0, x1, y1, z1]) assert.ok(Math.abs(x - 1) <= (d.gas ? 0.001 : PLANET.relief + 0.001), `${id}: Halbmesser ${x}`); if (!d.gas) assert.ok(Math.max(-x0, -y0, -z0, x1, y1, z1) > 1.001, id + ': Relief fehlt im Netz');
    for (const n of j.nodes) assert.ok(!n.scale && !n.rotation && !n.translation, `${id}: ${n.name} ist nicht angewandt`);
  }
});
test('planets.json: Jede Welt hat ihre eigene Verbindung aus Startwert, Oktaven und Rampe', () => {
  const w = Object.entries(JSON.parse(welten())).filter(([k]) => k !== 'hinweis').map(([, e]) => e); assert.equal(new Set(w.map((e) => JSON.stringify([e.seed, e.oktaven, e.rampe]))).size, w.length);
  for (const e of w) { assert.ok(e.oktaven >= 6 && e.oktaven <= 7, e.name); assert.equal(e.rampe.length, 3); assert.ok(!e.zonen || e.zonen.at(-1).bis === 360, e.name); }
});
test('Cockpit: jedes Modell bleibt in seinem Kasten, Ursprung ist das Auge, Bewegliches hat eigene Knoten', () => {
  for (const [id, d] of Object.entries(KABINE)) {
    const m = liste[id].mass, ist = [m[0], m[2], -m[4], m[3], m[5], -m[1]]; ist.forEach((v, i) => assert.ok(i < 3 ? v >= d.kasten[i] - 0.012 && v <= d.kasten[i] + 0.06 : v <= d.kasten[i] + 0.012 && v >= d.kasten[i] - 0.06, `${id}: ${ist} statt ${d.kasten}`));
    const { j } = glb(liste[id].datei), k = Object.fromEntries(j.nodes.map((n) => [n.name, n])); assert.ok(!k[id].translation && !k[id].rotation, id);
    for (const [teil, ort] of { luke: [['luke_rad', [0, -0.12, 1.34]]], pult: [['pult_knopf', pultpunkt(0.515, 0.33, 0.014)]], schubhebel: [['schubhebel_hebel', [-0.36, -0.645, -0.6]]], steuerknueppel: [['steuerknueppel_hebel', [0.36, -0.645, -0.6]]] }[id] ?? []) ort.forEach((v, i) => assert.ok(Math.abs(k[teil].translation[i] - v) < 1e-4, `${teil}: ${k[teil].translation}`));
  }
  const { j } = glb('schubhebel.glb'), hebel = j.nodes.find((n) => n.name === 'schubhebel_hebel'); assert.deepEqual(hebel.children.map((i) => j.nodes[i].name), ['schubhebel_hand'], 'Der Handschuh hängt am Hebel'); const q = glb('pult.glb').j.nodes.find((n) => n.name === 'pult_knopf').rotation, soll = new Quaternion().setFromEuler(new Euler(Math.PI / 2 - Math.atan2(0.23, 0.44), 0, 0)); assert.ok(Math.abs(soll.dot(new Quaternion(...q))) > 0.99999, 'Druckweg des Knopfs');
});
test('Cockpit: Lampen, Schalter und Schilder stehen genau dort, wo das Spiel sie heute hinsetzt', () => {
  const stoff = new MeshBasicMaterial(), texte = [], c = Object.assign(Object.create(Cockpit.prototype), { bin: { add: (x) => x }, mats: { lampe: stoff, shell: stoff, schild: stoff, signs: { write: (t) => texte.push(t), map: (g) => g } }, bridge: { state: { fuel: 1, throttle: 0, hot: 0, air: 0, auto: {}, route: {} } } });
  const face = (x, v, lift = 0) => pultpunkt(x, v, lift), g = new Group(), m = new Matrix4(), p = new Vector3(), q = new Quaternion(), s = new Vector3(), pruefe = (netz, plaetze, folge) => { assert.equal(netz.count, plaetze.length); plaetze.forEach((l, i) => { netz.getMatrixAt(i, m); m.decompose(p, q, s); assert.ok(p.distanceTo(new Vector3(...l)) < 1e-5, `Platz ${i}`); if (folge) assert.ok(Math.abs(q.dot(new Quaternion().setFromEuler(new Euler(l[3], l[4], 0, 'YXZ')))) > 0.99999, `Lage ${i}`); }); };
  c.buildLamps(g, face); pruefe(c.leds, lampen(), true); c.buildSwitches(g, face); pruefe(g.children.at(-1), schalter()); c.buildSigns(g, face); assert.deepEqual(texte, SCHILDER.map((l) => l[0]));
});
