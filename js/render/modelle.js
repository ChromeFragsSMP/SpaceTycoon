// Fertige Modelle aus Blender: laden, zu Rakete, Basis oder Orbitalstation zusammensetzen, Besatzung einkleiden und bewegen, Welten mit drei Entfernungsstufen aufstellen, das Cockpit einrichten, wieder freigeben. Gebaut in assets/blender, Verzeichnis in build/models/models.json.
// Art Rules (style-guide.md): Farben, Werkstoffklassen und Maße stecken bereits im Modell und stammen aus tokens.js. Umgefärbt wird nur, was hell gebacken ist: Haut, Haare und Berufsfarbe.
// Leuchten darf nur, was eingeschaltet ist: Knoten auf _licht tragen alles, was dann strahlt. Ausgeschaltet werden sie dunkel.
import { AddEquation, AnimationMixer, BackSide, Color, CustomBlending, DRACOLoader, GLTFLoader, Group, InstancedMesh, LOD, Mesh, MeshBasicMaterial, OneFactor, ShaderMaterial, Vector3, ZeroFactor } from '../ego/vendor/three.js';
import { CELL, PARTS } from '../data/parts.js';
import { BAUTEN, bauId } from '../data/bauten.js';
import { FIGUREN } from '../data/figuren.js';
import { PLANETEN } from '../data/planeten.js';
import { KABINE, lampen, schalter } from '../data/kabine.js';
import { BODIES } from '../data/bodies.js';
import { AIR, LUFT, LUFT_KOPF, SHELL_VS, hex, seedOf } from '../ego/planet.js';
import { P, PLANET } from '../core/tokens.js';
import { hash2 } from '../core/util.js';

const ORT = new URL('../../build/models/', import.meta.url), DRACO = new URL('../ego/vendor/draco/', import.meta.url).href;

/** Der Luftsaum gibt Licht dazu und deckt nichts ab, auch nicht in einem Bild mit durchsichtigem Grund */
export const NUR_LICHT = { blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor };
/** Modell einer abgeladenen Nutzlast. Satellit und Rover lassen dasselbe offene Gestell zurück. */
export const leer = (id) => (id === 'sat' || id === 'rover' ? 'gestell' : id + '_leer');
/** Kenndaten zu einem Modell: Welt, Figur, Teil des Cockpits, Gebäude, Bauteil, leere Nutzlast oder Verkleidung um ein Triebwerk (0,35 Zellen niedriger als dieses, wie in scene.js) */
export function bauteil(id) {
  if (PARTS[id]) return PARTS[id]; if (BAUTEN[id]) return { ...BAUTEN[id], bau: true }; if (FIGUREN[id]) return FIGUREN[id]; if (PLANETEN[id]) return PLANETEN[id]; if (KABINE[id]) return KABINE[id]; const m = /^huelle(\d+)x(\d+)$/.exec(id); if (m) return { id, w: +m[1], h: m[2] - 0.35, huelle: true };
  const d = PARTS[id === 'gestell' ? 'sat' : id.replace(/_leer$/, '')]; return d && { ...d, leer: true };
}
/** Triebwerke, unter denen noch etwas hängt, bekommen eine Verkleidung: Bauzeilen dafür */
export const verkleidungen = (rows) => rows.filter(([id, x, y]) => { const d = bauteil(id); return d.eng && !d.eng.solid && !d.side && rows.some(([q, qx, qy]) => { const k = bauteil(q); return !k.side && qy + k.h === y && qx < x + d.w && qx + k.w > x; }); }).map(([id, x, y]) => [`huelle${PARTS[id].w}x${PARTS[id].h}`, x, y, false]);

/** Unterkante einer Ebene in Metern, 0 = Oberfläche. Zwischen Oberfläche und erster Sohle liegen 1,3 Zellen Erde, wie in baseart.js */
export const sohle = (y) => (y === 0 ? 0 : -(1.3 + y * 8) * CELL);
/** Aufbau der Orbitalstation wie drawStation(): Bauzeilen [Modell, Mitte x, Unterkante y, nach unten geklappt] in Metern, Achse auf 0, Andockstelle rechts bei 0 */
export function stationsplan(lvl = 1) {
  const aus = [['orbit_stutzen', -0.7, -0.65, false]], n = Math.min(Math.max(1, lvl) + 1, 5); let x = -1.4;
  for (let i = 0; i < n; i++) { const d = BAUTEN['orbit' + (i + 1)], w = d.w * CELL; if (i % 2 === 0) for (const ab of [false, true]) aus.push(['orbit_fluegel', x - w / 2 - 0.2, 0, ab]); aus.push([d.id, x - w / 2, -d.h * CELL / 2, false]); x -= w; if (i < n - 1) { aus.push(['orbit_gang', x - 0.25, -0.6, false]); x -= 0.5; } } aus.push(['orbit_licht', x - 0.15, -0.18, false]); return aus;
}
/** Aufbau einer Basis aus ihrem Raster wie drawBase(): Bauzeilen [Modell, Mitte x, Unterkante y] in Metern, dazu das Modul */
export function basisplan(raster) {
  const aus = []; for (const [k, m] of Object.entries(raster)) {
    const [x, y] = k.split(',').map(Number), X = x * 10 * CELL, Y = sohle(y); aus.push([bauId(m.m, y), X, Y, m]); if (m.t > 0) aus.push(['geruest', X, Y, m]);
    if (raster[`${x + 1},${y}`]) aus.push(y === 0 ? ['gang', X + 5 * CELL, 0.25 * CELL] : ['gang_unten', X + 5 * CELL, Y + 0.7 * CELL]); if (raster[`${x},${y + 1}`]) aus.push(y === 0 ? ['schacht', X, -1.8 * CELL] : ['schacht_unten', X, Y - 0.5 * CELL]);
  } return aus;
}

/** Name eines Netzes ohne Modellkennung. Hat ein Knoten mehrere Werkstoffe, hängen seine Netze darunter. */
const kurz = (id, n) => (n.name.startsWith(id + '_') ? n.name : n.parent?.name ?? '').slice(id.length + 1).replace(/_\d+$/, '');
/** Welche Knoten einer Figur zu einem Gesicht aus makePerson() gehören. Unter dem Helm gibt es nur eine Frisur und einen Bart. */
export const sichtbar = (teil, face, helm) => { const m = /^(haar|braue|bart)(\d)$/.exec(teil); if (teil === 'bartmund') return helm ? !!face.beard : face.beard === 1; if (teil === 'brille') return !!face.glasses; if (!m) return true; return m[1] === 'haar' ? +m[2] === face.cut : m[1] === 'braue' ? +m[2] === face.brow : helm ? !!face.beard : +m[2] === face.beard; };
/** Farbe eines hell gebackenen Knotens, sonst null */
export const farbeVon = (teil, face, farbe) => (/^farbe/.test(teil) ? farbe : teil === 'haut' ? face.skin : /^(haar|braue\d|bart\d)/.test(teil) ? face.hair : null);

export class Modelle {
  constructor(aniso = 8) { this.aniso = aniso; this.draco = new DRACOLoader().setDecoderPath(DRACO); this.loader = new GLTFLoader().setDRACOLoader(this.draco); this.da = new Map(); this.liste = null; this.licht = new Map(); this.skelette = new Set(); this.viele = new Set(); }
  async verzeichnis() { if (!this.liste) { const r = await fetch(new URL('models.json', ORT)); if (!r.ok) throw new Error('models.json fehlt'); this.liste = await r.json(); } return this.liste; }
  /** Lädt Bauteile, jedes nur einmal. Farbräume setzt der Loader selbst: Farbe sRGB, Normalen und Verdeckung linear. */
  async lade(ids) {
    const l = await this.verzeichnis();
    await Promise.all([...new Set(ids)].map((id) => { if (!l[id]) return null; let p = this.da.get(id); if (!p) this.da.set(id, p = this.loader.loadAsync(new URL(l[id].datei, ORT).href).then((g) => { for (const t of karten(g.scene)) t.anisotropy = this.aniso; return g; })); return p; }));
    return this;
  }
  /** Eigene Instanz eines geladenen Bauteils, Netze und Karten werden geteilt */
  async teil(id) { const g = await this.da.get(id), o = g.scene.clone(); if (g.animations.length) { const m = new AnimationMixer(o); m.clipAction(g.animations[0]).play(); const dauer = g.animations[0].duration; o.userData.stelle = (k) => m.setTime(Math.min(0.9999, Math.max(0, k)) * dauer); o.userData.stelle(0); } return o; }
  /** Rakete aus Bauzeilen [id, x, y, gespiegelt], Ursprung unten in der Mitte, 1 Einheit = 1 m */
  async rakete(rows) {
    const alle = [...rows, ...verkleidungen(rows)]; await this.lade(alle.map((r) => r[0])); const g = new Group();
    for (const [id, x, y, flip] of alle) if (this.da.has(id)) { const o = await this.teil(id), d = bauteil(id); o.position.set((d.side ? (flip ? x + d.w : x) : x + d.w / 2) * CELL, y * CELL, 0); if (flip) o.rotation.y = Math.PI; g.add(o); }
    g.userData.beine = (k) => { for (const o of g.children) o.userData.stelle?.(k); }; return g;
  }
  async stelle(id, x, y, ab = false) { const o = await this.teil(id); o.position.set(x, y, 0); if (ab) o.rotation.z = Math.PI; return o; }
  /** Gebäude in Ruhe. Zur Garage gehört der Rover aus der Nutzlast in voller Größe, solange er nicht unterwegs ist */
  async gebaeude(id, x = 0, y = 0, an = true, fort = false) {
    await this.lade(id === 'garage' ? [id, 'rover'] : [id]); const o = await this.stelle(id, x, y);
    if (id === 'garage') { o.getObjectByName('garage_kiste').visible = fort; if (!fort) { const r = await this.teil('rover'); r.getObjectByName('rover_gestell').visible = false; r.scale.setScalar(1 / 0.72); r.position.set(-0.6 * CELL, (0.85 - 0.87 / 0.72) * CELL, 0); o.add(r); } }
    return this.schalte(o, an);
  }
  async basis(raster, an = true) { const plan = basisplan(raster), g = new Group(); await this.lade(plan.map((r) => r[0])); for (const [id, x, y, m] of plan) g.add(await this.gebaeude(id, x, y, an && !m?.off && !m?.kaputt && !(m?.t > 0))); return g; }
  async station(lvl) { const plan = stationsplan(lvl), g = new Group(); await this.lade(plan.map((r) => r[0])); for (const r of plan) g.add(await this.stelle(...r)); return this.schalte(g, true); }
  /** Ein Modell des Cockpits oder ohne Kennung alle zusammen. Gemeinsamer Ursprung ist das Auge des Piloten, darum wird nichts verschoben.
   *  Lampen und Schalter gibt es je einmal als Modell, hier stehen sie als Instanzen an allen Plätzen: userData.lampen.setColorAt() färbt sie. */
  async kabine(id) {
    const g = new Group(), ids = id ? [id] : Object.keys(KABINE).filter((i) => !KABINE[i].einzeln); await this.lade(id ? ids : [...ids, 'meldelampe', 'kippschalter']); for (const i of ids) g.add(await this.teil(i)); if (id) return g;
    g.traverse((o) => { if (o.isMesh && o.material.name === 'glas') { o.material = this.scheibe ??= Object.assign(o.material.clone(), { opacity: 0.05, depthWrite: false }); o.renderOrder = 12; } });
    const vieles = async (n, plaetze, stoff, lege) => { let q; (await this.teil(n)).traverse((o) => { if (o.isMesh) q = o; }); const m = new InstancedMesh(q.geometry, stoff(q.material), plaetze.length), o = new Group(); this.viele.add(m); plaetze.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); lege(o.rotation, p, i); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); g.add(m); return m; };
    g.userData.lampen = await vieles('meldelampe', lampen(), (m) => (this.linse ??= new MeshBasicMaterial({ map: m.map })), (w, p) => w.set(p[3], p[4], 0, 'YXZ')); g.userData.schalter = await vieles('kippschalter', schalter(), (m) => m, (w, p, i) => w.set(p[3] + (hash2(i, 5) > 0.5 ? 0.45 : -0.45) + Math.PI / 2, 0, 0)); return g;
  }
  /**
   * Mensch mit eigenem Skelett. farbe: Berufsfarbe, face: Gesicht aus makePerson().
   * userData: knochen (nach Namen), spiele(pose, sek) blendet über, takt(dt) bewegt weiter, stelle(pose, k) friert bei Anteil k ein, frei() gibt das Skelett zurück.
   */
  async figur(id, { farbe = P.rot3, face = { hair: P.sand1, skin: P.rost5, cut: 0, brow: 0, glasses: false, beard: 0 } } = {}) {
    await this.lade([id]); const g = await this.da.get(id), o = g.scene.clone(), knochen = {}, netze = [], eigene = []; o.traverse((n) => { if (n.isBone) knochen[n.name] = n; if (n.isMesh) netze.push(n); });
    for (const n of netze) {
      const teil = kurz(id, n), f = farbeVon(teil, face, farbe); n.visible = sichtbar(teil, face, id === 'bordanzug'); if (f) n.material = this.faerbe(n.material, f); if (!n.isSkinnedMesh) continue;
      const s = n.skeleton.clone(); s.bones = s.bones.map((b) => knochen[b.name]); n.bind(s, n.bindMatrix); n.frustumCulled = false; eigene.push(s); this.skelette.add(s); // clone() allein ließe alle Figuren am selben Skelett hängen
    }
    const m = new AnimationMixer(o), taten = Object.fromEntries(g.animations.map((a) => [a.name, m.clipAction(a)])); let jetzt = null;
    const spiele = (pose, sek = 0.25) => { const n = taten[pose]; if (!n || n === jetzt) return; n.reset().play(); if (jetzt && sek > 0) n.crossFadeFrom(jetzt, sek, false); else jetzt?.stop(); jetzt = n; };
    Object.assign(o.userData, { knochen, spiele, takt: (dt) => m.update(dt), stelle: (pose, k) => { spiele(pose, 0); if (jetzt) { jetzt.time = Math.min(0.9999, Math.max(0, k)) * jetzt.getClip().duration; m.update(0); } }, frei: () => { m.stopAllAction(); for (const s of eigene) { s.dispose(); this.skelette.delete(s); } } });
    if (g.animations.length) spiele(g.animations[0].name, 0); return this.schalte(o, true);
  }
  /**
   * Himmelskörper in den Achsen des Spiels (Pol = Z), Radius PLANET.radius. THREE.LOD wählt die Stufe nach der Entfernung, die Grenzen stehen in PLANET.ab.
   * Luftsaum, Dunst am Rand und Stadtlichter sind nicht gebacken, sie bleiben Shader aus planet.js. Das Auge steht im Ursprung.
   * userData: stelle(sonne, drehung) richtet Licht und Wolken aus, stufe(k) hält eine Stufe fest, null gibt sie wieder frei.
   */
  async planet(id) {
    await this.lade([id]); const e = this.liste[id], b = BODIES[id], R = PLANET.radius, g = (await this.da.get(id)).scene.clone(), o = new Group(), lod = new LOD(), v = (h) => ({ value: h ? hex(h, new Vector3()) : new Vector3() }), teil = (n) => { const q = g.getObjectByName(n); q.removeFromParent(); q.rotation.x = Math.PI / 2; return q; }; // glTF: oben ist Y
    o.scale.setScalar(R); o.add(lod); e.lod.forEach(([n], k) => lod.addLevel(teil(n), k ? R / Math.sin(PLANET.ab[k - 1]) : 0, 0.06));
    const u = { uPos: v(), uSun: v(), uSize: { value: R }, uVeil: { value: 1 }, uAtm: { value: b.atmo ? b.atmo.h / b.R : 0 }, uSeed: { value: seedOf(b) }, uRim: v(b.atmo?.haze ?? b.col[0]), uSky: v(b.atmo?.sky[0] ?? P.see1) }, wolken = e.zusatz.includes(id + '_wolken') && new Group(), ring = e.zusatz.includes(id + '_ring') && teil(id + '_ring');
    const boden = this.luftig(lod.levels[0].object.material, u, id === 'erde'); for (const l of lod.levels) l.object.material = boden;
    if (wolken) { wolken.add(teil(id + '_wolken')); wolken.children[0].renderOrder = 1; o.add(wolken); } if (ring) { ring.material = this.ringstoff(ring.material, u); ring.renderOrder = 3; o.add(ring); }
    let saum = null; if (b.atmo) { const m = new ShaderMaterial({ vertexShader: SHELL_VS, fragmentShader: AIR, uniforms: u, side: BackSide, ...NUR_LICHT, transparent: true, depthWrite: false }); saum = new Mesh(lod.levels[1].object.geometry, m); this.licht.set('saum' + o.uuid, m); saum.scale.setScalar(PLANET.saum); saum.renderOrder = 2; o.add(saum); }
    Object.assign(o.userData, { lod, wolken, ring, saum, stelle: (sonne, drehung = 0) => { o.updateWorldMatrix(true, false); u.uPos.value.setFromMatrixPosition(o.matrixWorld); u.uSun.value.copy(sonne); if (wolken) wolken.rotation.z = drehung; }, stufe: (k) => { lod.autoUpdate = k === null; if (k !== null) lod.levels.forEach((l, i) => { l.object.visible = i === k; }); } }); return o;
  }
  /** Boden mit Dunst zum Rand und Schein der Nachtseite, beides hängt vom Blick ab */
  luftig(alt, u, nacht) {
    const m = alt.clone(); this.licht.set('luft' + m.uuid, m); m.customProgramCacheKey = () => 'welt' + nacht;
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uPos: u.uPos, uSun: u.uSun, uRim: u.uRim, uSky: u.uSky, uAtm: u.uAtm, uSeed: u.uSeed }); s.vertexShader = 'varying vec3 vOrt;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vOrt=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = LUFT_KOPF + '\n' + s.fragmentShader.replace('#include <opaque_fragment>', LUFT(nacht) + '#include <opaque_fragment>'); }; return m;
  }
  /** Ringe tragen den Schatten ihres Planeten. Weltachsen und Spielachsen sind hier dieselben. */
  ringstoff(alt, u) {
    const m = alt.clone(); m.depthWrite = false; m.customProgramCacheKey = () => 'ring'; this.licht.set('ring' + m.uuid, m);
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uPos: u.uPos, uSun: u.uSun, uSize: u.uSize }); s.vertexShader = 'varying vec3 vOrt;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vOrt=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = 'uniform vec3 uPos,uSun;uniform float uSize;varying vec3 vOrt;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'vec3 zuR=(vOrt-uPos)/uSize;float laengs=dot(zuR,uSun),quer=length(zuR-uSun*laengs);outgoingLight=diffuseColor.rgb*(.06+.94*(laengs<0.?smoothstep(.97,1.03,quer):1.))*(.55+.45*smoothstep(0.,.5,abs(dot(normalize(vNormal),(viewMatrix*vec4(uSun,0.)).xyz))));\n#include <opaque_fragment>'); }; return m;
  }
  /** Heller Werkstoff in einer anderen Farbe der Palette. Gebacken ist er in Papierweiß, das wird herausgerechnet. */
  faerbe(m, farbe) { const name = m.uuid + farbe; let q = this.licht.get(name); if (!q) { const c = new Color(farbe), w = new Color(P.papier); q = m.clone(); q.color.setRGB(c.r / w.r, c.g / w.g, c.b / w.b); this.licht.set(name, q); } return q; }
  /** Licht an oder aus: gleiche Karten, einmal selbst leuchtend, einmal abgedunkelt */
  schalte(o, an) {
    o.traverse((n) => { if (!/_licht\d*$/.test(n.name)) return; n.traverse((k) => { if (!k.isMesh) return; const m = k.userData.stoff ??= k.material, name = m.uuid + an; let q = this.licht.get(name); if (!q) { q = m.clone(); if (an) { q.emissive.setScalar(0.85); q.emissiveMap = q.map; } else q.color.setScalar(0.12); this.licht.set(name, q); } k.material = q; }); }); return o;
  }
  /** Beim Szenenwechsel: alles freigeben */
  async dispose() { for (const s of this.skelette) s.dispose(); this.skelette.clear(); for (const m of [...this.viele, this.scheibe, this.linse]) m?.dispose(); this.viele.clear(); this.scheibe = this.linse = null; for (const m of this.licht.values()) m.dispose(); this.licht.clear(); for (const p of this.da.values()) { const g = await p; for (const t of karten(g.scene)) t.dispose(); g.scene.traverse((o) => { o.geometry?.dispose(); if (o.isMesh) for (const m of [o.material].flat()) m.dispose(); }); } this.da.clear(); this.draco.dispose(); }
}
export function karten(o) { const s = new Set(); o.traverse((n) => { if (n.isMesh) for (const m of [n.material].flat()) for (const k of ['map', 'normalMap', 'aoMap', 'roughnessMap', 'metalnessMap']) if (m[k]) s.add(m[k]); }); return s; }
/** Gezeichnete Dreiecke, Ausgeblendetes zählt nicht */
export const dreiecke = (o) => { let n = 0; o.traverseVisible((q) => { if (q.isMesh) n += (q.geometry.index?.count ?? q.geometry.attributes.position.count) / 3 * (q.isInstancedMesh ? q.count : 1); }); return n; };
