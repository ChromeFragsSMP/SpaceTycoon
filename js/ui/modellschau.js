// Vergleichsseite modelle.html: links die Zeichnung des Spiels, rechts das Modell aus Blender. Das Spiel selbst lädt diese Datei nicht.
import { P, LICHT3D } from '../core/tokens.js';
import { ACESFilmicToneMapping, Box3, Color, DirectionalLight, DoubleSide, Group, Mesh, MeshBasicMaterial, OrthographicCamera, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, Vector3, WebGLRenderer } from '../ego/vendor/three.js';
import { CATS, CELL } from '../data/parts.js';
import { PRESETS } from '../data/presets.js';
import { drawPart, legArt, shroud } from '../render/rocketart.js';
import { JOB, drawIndoor, drawPortrait, drawSuit, jobOf } from '../render/people.js';
import { FIGUREN } from '../data/figuren.js';
import { CH, drawBase, drawModule, drawSat, drawStation } from '../render/baseart.js';
import { BAUTEN } from '../data/bauten.js';
import { GELAENDE } from '../data/gelaende.js';
import { SAMPLES } from '../data/samples.js';
import * as ZENTRUM from '../render/spaceport.js';
import { drawFind, drawSample } from '../render/itemart.js';
import { PLANETEN } from '../data/planeten.js';
import { KABINE } from '../data/kabine.js';
import { Modelle, bauteil, dreiecke, stationsplan, verkleidungen } from '../render/modelle.js';
import { Welten } from './planetenschau.js';

const $ = (s) => document.querySelector(s), RAKETE = PRESETS.find((p) => p.id === 'mondfalke').rows, zahl = (n) => Math.round(n).toLocaleString('de-DE');
/** Bauzeilen eines einzelnen Bauteils, unten links im Ursprung */
const einzeln = (id) => [[id, 0, 0, false]];
/** Musterbasis und volle Orbitalstation: ganze Anlagen statt einzelner Modelle, Rahmen in Zellen */
const ANLAGEN = {
  basis: { name: 'Musterbasis', b: { grid: { '-2,0': { m: 'solar' }, '-1,0': { m: 'labor' }, '0,0': { m: 'zentrale' }, '1,0': { m: 'gewaechs' }, '2,0': { m: 'garage' }, '-1,1': { m: 'mine' }, '0,1': { m: 'quartier' }, '1,1': { m: 'schmelze' }, '0,2': { m: 'reaktor' }, '1,2': { m: 'lager' } }, res: { material: 20, vorrat: 20, erz: 10 }, crew: [] }, rahmen: { x0: -25, x1: 25, y0: -17.3, y1: 9 } },
  station: { name: 'Orbitalstation, voll ausgebaut', lvl: 4, rahmen: { x0: -46, x1: 1, y0: -22.5, y1: 22.5 } },
  kabine: { name: 'Cockpit, Blick des Piloten', auge: true, rahmen: { x0: -1.6, x1: 1.6, y0: -1, y1: 1 } },
  cockpit: { name: 'Besatzung im Cockpit, mit Sitz', figur: 'bordanzug', rahmen: { x0: -0.8, x1: 1.25, y0: 0, y1: 2.45 } },
};
/** Beispielleute: jede Frisur, jede Braue, beide Bärte und die Brille kommen vor */
const LEUTE = [['flug', P.sand1, P.haut5, 0, 0, 0, 0], ['forschung', P.fels1, P.haut3, 1, 1, 0, 0], ['technik', P.rost3, P.rost5, 2, 2, 1, 0], ['forschung', P.fels1, P.rost4, 3, 0, 1, 0], ['flug', P.sand4, P.sand5, 4, 0, 0, 2], ['technik', P.sand2, P.gold1, 5, 1, 0, 0]].map(([job, hair, skin, cut, brow, glasses, beard], i) => ({ id: 'schau' + i, name: 'Muster ' + (i + 1), skill: { flug: 1, forschung: 1, technik: 1, [job]: 3 }, face: { hair, skin, cut, brow, glasses: !!glasses, beard } }));
/** Zeichnung einer Figur, Füße im Ursprung, Einheit 1 m. t läuft in einem Durchgang der Bewegung von 0 bis 1 */
function zeichneMensch(x, id, { pose, t, person }) {
  const p = LEUTE[person], T = Math.PI * 2 * t; if (id === 'bewohner') { drawIndoor(x, p, { gehen: { pose: 'geht', t: T / 7 }, sitzen: { pose: 'sitzt', t: T }, liegen: { pose: 'liegt' }, winken: { pose: 'hand', t: T / 6 } }[pose] ?? { t: T }); return; }
  drawSuit(x, { col: JOB[jobOf(p)], ...{ gehen: { step: T / 2.5 }, greifen: { act: t }, schweben: { ground: false }, sitzen: { sit: true, t: T / 1.6 } }[pose] ?? { t: T / 1.6 } });
}
/** Zeichnungen des Raumfahrtzentrums zu den Modellen, Einheit 1 m, y nach unten. t = 0, bei Tag */
const O = { t: 0, night: 0 }, lampe = (x) => { x.fillStyle = P.rost2; x.beginPath(); x.arc(0, 0, 0.5, 0, 7); x.fill(); };
const ORTE = {
  montagehalle: (x) => ZENTRUM.hall(x, { ...O, open: 0.35 }), startplatte: (x) => ZENTRUM.pad(x, O), flutlicht: (x) => ZENTRUM.floodlight(x, O), warnlicht: lampe, wasserturm: (x) => ZENTRUM.waterTower(x), kugeltank_o2: (x) => ZENTRUM.sphereTank(x, P.petrol3, 'O2'), kugeltank_rp1: (x) => ZENTRUM.sphereTank(x, P.rot3, 'RP1'),
  kontrollzentrum: (x) => ZENTRUM.control(x, O), forschungslabor: (x) => ZENTRUM.lab(x, O), auftragsbuero: (x) => ZENTRUM.office(x, O), raumfahrtmuseum: (x) => ZENTRUM.museum(x, O), astronautenquartier: (x) => ZENTRUM.quarters(x, O), startturm: (x) => ZENTRUM.tower(x, 20, 3, 1, O), tieflader: (x) => ZENTRUM.tieflader(x), dienstbus: (x) => ZENTRUM.dienstbus(x), laubbaum: (x) => ZENTRUM.tree(x, 10), tanne: (x) => ZENTRUM.fir(x, 10, 1), kaktus: (x) => ZENTRUM.cactus(x, 4),
};
/** Eine Beispielprobe je Form */
const MUSTER = Object.fromEntries(Object.values(SAMPLES).map((s) => [s.form, s]).reverse());
const LAGE = { t: 0, y: 0, on: true, body: 'mond', seed: 1, sun: 0.6, fill: 0.75 };
/** Zeichnung eines einzelnen Bauwerks, Ursprung unten links, Einheit 1 Zelle, y nach unten */
function zeichneBau(x, d, an) {
  const kasten = (a, b, w, h, f) => { x.fillStyle = f; x.fillRect(a, b, w, h); }, ausschnitt = (w, h, ab) => { x.beginPath(); x.rect(0, -h, w, h - ab); x.clip(); }; x.save();
  if (d.gelaende) { x.scale(2, 2); x.translate(-d.kasten[0], d.kasten[1]); if (d.gruppe === 'proben') drawSample(x, MUSTER[d.id.slice(6)], 1); else if (d.gruppe === 'funde') drawFind(x, d.id.slice(5), 1); else ORTE[d.id](x); }
  else if (d.modul) { x.translate(0, -CH); drawModule(x, d.modul, { ...LAGE, y: d.ebene, on: an }); }
  else if (d.id === 'geruest') { x.translate(0, -CH); drawModule(x, '', { ...LAGE, build: 0.9999 }); }
  else if (d.id === 'gang') { kasten(0, -1.5, 2.4, 1.5, P.fels4); kasten(0, -1.3, 2.4, 1.1, P.fels5); }
  else if (d.id === 'gang_unten') { kasten(0, -2.9, 1, 2.9, P.fels4); kasten(0, -2.65, 1, 2.45, P.stahl1); }
  else if (d.id === 'schacht') { kasten(0, -2.4, 1.8, 2.4, P.fels4); kasten(0.25, -2.4, 1.3, 2.4, P.stahl1); }
  else if (d.id === 'schacht_unten') { kasten(0, -1, 1.8, 1, P.fels4); kasten(0.25, -1, 1.3, 1, P.stahl1); kasten(0.2, -1.5, 1.4, 0.24, P.stahl1); for (let y = -1.5; y < 0; y += 0.45) kasten(0.48, y, 0.84, 0.1, P.gold3); }
  else if (d.frei) { x.translate(d.w / 2, -3.8); x.scale(2, 2); drawSat(x, an ? 0.3 : 0.9); }
  else if (d.orbit) { const [, mx, y] = stationsplan(4).find((r) => r[0] === d.id && !r[3]); ausschnitt(d.w, d.h, d.id === 'orbit_fluegel' ? 3.5 : 0); x.scale(2, 2); x.translate(d.w / 4 - mx, y); drawStation(x, { lvl: 4 }, 0.3); }
  x.restore();
}
/** Kennung, wenn ein Himmelskörper gezeigt wird */
const welt = (rows) => (!rows.anlage && bauteil(rows[0][0]).planet && rows[0][0]) || null;
/** Kennung, wenn ein Teil des Cockpits oder das ganze gezeigt wird */
const kabine = (rows) => (rows.anlage ? (rows.anlage === 'kabine' ? 'kabine' : null) : bauteil(rows[0][0]).kabine ? rows[0][0] : null);
/** Bildausschnitt eines Cockpitteils aus seinem Kasten, gesehen im Winkel blick */
function kasten({ kasten: k, blick: [a, e] }) { const m = [0, 1, 2].map((i) => (k[i] + k[i + 3]) / 2), d = [0, 1, 2].map((i) => (k[i + 3] - k[i]) / 2), quer = [Math.cos(a), 0, -Math.sin(a)], hoch = [-Math.sin(e) * Math.sin(a), Math.cos(e), -Math.sin(e) * Math.cos(a)], w = (v) => 2 * v.reduce((s, x, i) => s + Math.abs(x) * d[i], 0) / CELL; return { mx: m[0] / CELL, my: m[1] / CELL, mz: m[2], w: w(quer), h: w(hoch) }; }
const figur = (rows) => (rows.anlage ? ANLAGEN[rows.anlage].figur : bauteil(rows[0][0]).figur && rows[0][0]) || null;
const rahmen = (rows, k, stand) => { if (!rows.anlage && kabine(rows)) return kasten(KABINE[rows[0][0]]); const anlage = ANLAGEN[rows.anlage]; const f = !anlage && figur(rows); if (f && stand?.pose === 'liegen') return { x0: -2, x1: 2, y0: 0, y1: 1, mx: 0, my: 0.5, w: 4, h: 1 }; if (f) { const d = FIGUREN[f]; return { x0: -d.achse, x1: d.w - d.achse, y0: 0, y1: d.h, mx: d.w / 2 - d.achse, my: d.h / 2, w: d.w, h: d.h }; } if (anlage) { const r = anlage.rahmen; return { ...r, mx: (r.x0 + r.x1) / 2, my: (r.y0 + r.y1) / 2, w: r.x1 - r.x0, h: r.y1 - r.y0 }; } let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const [id, x, y, f] of rows) { const d = bauteil(id), aus = d.leg ? k * d.leg.out : 0, ab = d.leg ? k * d.leg.ext : 0; x0 = Math.min(x0, x - (f ? aus : 0)); x1 = Math.max(x1, x + d.w + (f ? 0 : aus)); y0 = Math.min(y0, y - Math.max(ab, d.fin ? 0.4 : 0)); y1 = Math.max(y1, y + d.h + (d.modul ? 0.6 : 0)); } return { x0, x1, y0, y1, mx: (x0 + x1) / 2, my: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 }; };
/** Die bisherige Zeichnung, q Bildpunkte je Zelle, (mx, my) in der Bildmitte */
export function zeichne(c, rows, b, q, k, an = true, stand = null) {
  const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.translate(c.width / 2 - b.mx * q, c.height / 2 + b.my * q); x.scale(q, q);
  if (stand && figur(rows)) { x.save(); x.scale(2, 2); zeichneMensch(x, figur(rows), stand); x.restore(); if (figur(rows) === 'bewohner' && stand.portrait) { const s = Math.min(c.width, c.height) * 0.3; x.setTransform(1, 0, 0, 1, c.width - s * 1.08, c.clientHeight ? 34 * c.height / c.clientHeight : s * 0.08); drawPortrait(x, LEUTE[stand.person], s); } return; }
  if (rows.anlage === 'basis') { drawBase(x, ANLAGEN.basis.b, LAGE); return; } if (rows.anlage === 'station') { x.scale(2, 2); drawStation(x, ANLAGEN.station, 0.3); return; }
  if (rows.length === 1 && bauteil(rows[0][0]).bau) { zeichneBau(x, bauteil(rows[0][0]), an); return; }
  for (const [id, px, py, f] of rows) { const d = bauteil(id); if (d.leg) { x.save(); x.translate(f ? px + d.w : px, -(py + d.h)); if (f) x.scale(-1, 1); legArt(x, d, k); x.restore(); } }
  for (const seite of [true, false]) for (const [id, px, py, f] of rows) { const d = bauteil(id); if (!d.leg && !d.huelle && !!d.side === seite) drawPart(x, d, px, py, f, q, d.leer ? 'leer' : ''); }
  for (const [id, px, py] of [...rows, ...verkleidungen(rows)]) { const d = bauteil(id); if (d.huelle) shroud(x, px, py, d.w, d.h, q); }
}

export class Schau {
  constructor(leinwand) {
    const r = this.r = new WebGLRenderer({ canvas: leinwand, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.toneMapping = ACESFilmicToneMapping; r.toneMappingExposure = LICHT3D.belichtung; r.setPixelRatio(Math.min(2, devicePixelRatio));
    this.szene = new Scene(); this.szene.environment = this.studio(); this.szene.environmentIntensity = 0.62; this.sonne = new DirectionalLight(P.creme, LICHT3D.sonne * 0.62); this.sonne.position.set(-5, 4, 3.4); this.szene.add(this.sonne);
    this.innen = new DirectionalLight(P.gold5, LICHT3D.sonne * 0.3); this.innen.position.set(0.6, 1.2, 4); this.szene.add(this.innen); // ersetzt die Deckenlampen, die das Spiel beim Einbau in die Räume hängt
    this.cam = new OrthographicCamera(-1, 1, 1, -1, 0.1, 200); this.auge = new PerspectiveCamera(70, 1, 0.03, 50); this.halter = new Group(); this.szene.add(this.halter); this.modelle = new Modelle(r.capabilities.getMaxAnisotropy()); this.a = 0; this.e = 0; this.stand = { pose: 'ruhe', t: 0, person: 0, portrait: true, stufe: 0 };
  }
  /** Umgebung für Spiegelungen: helle Decke, Fensterlicht von links, dunkler Boden */
  studio() {
    const s = new Scene(); s.background = new Color(P.schiefer); const tafel = (f, k, x, y, z, w, h) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(f).multiplyScalar(k), side: DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    tafel(P.creme, 1.6, 0, 9, 0, 16, 16); tafel(P.creme, 5, -7, 4, 5, 4, 9); tafel(P.see6, 2, 8, 1, 2, 3, 9); tafel(P.stein, 1.2, 0, 1, 10, 9, 5); tafel(P.stein, 0.8, 0, -8, 0, 16, 16);
    const p = new PMREMGenerator(this.r), t = p.fromScene(s, 0.03).texture; p.dispose(); s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); return t;
  }
  /** Bauzeilen, ein einzelnes Bauwerk oder eine ganze Anlage */
  async baue(rows, an) {
    const m = this.modelle; if (kabine(rows)) { const id = kabine(rows), g = new Group(), { Kabine } = await import('./kabinenschau.js'); this.kabine ??= new Kabine(); g.add(await m.kabine(rows.anlage ? '' : id)); g.userData.alt = this.kabine.alt(id); g.userData.auge = !!rows.anlage; if (rows.anlage) this.kabine.faerbe(g.children[0].userData.lampen); else if (KABINE[id].einzeln) g.userData.nah = true; return g; } if (welt(rows)) return (this.welten ??= new Welten(this.r, m)).baue(welt(rows)); const f = figur(rows); if (f) { const p = LEUTE[this.stand.person], g = new Group(), ego = FIGUREN[f].quelle.startsWith('ego'), farbe = ego ? [P.rot3, P.petrol3][this.stand.person % 2] : JOB[jobOf(p)]; for (const id of rows.anlage ? [f, 'pilotensitz'] : [f]) g.add(await m.figur(id, { farbe, face: p.face })); g.rotation.y = Math.PI / 2; g.userData.mensch = g.children[0]; g.userData.alt = ego ? await this.altes(p, this.stand.person, rows.anlage ? '' : f) : null; return g; } if (rows.anlage === 'basis') return m.basis(ANLAGEN.basis.b.grid); if (rows.anlage === 'station') return m.station(4);
    const d = bauteil(rows[0][0]); if (!d.bau) return m.rakete(rows); const g = new Group(); g.add(d.gelaende ? await this.gelaende(d, an) : await m.gebaeude(d.id, d.w / 2 * CELL, 0, an)); return g; }
  /** Raumfahrtzentrum, Probe oder Fundstück, unten links im Ursprung wie alle Bauzeilen */
  async gelaende(d, an) {
    const m = this.modelle, s = MUSTER[d.id.slice(6)], o = d.gruppe === 'proben' ? await m.probe(s.form, s.c1, s.c2) : d.id === 'startturm' ? await m.startturm(20) : await m.gebaeude(d.id, 0, 0, an), [x, y] = d.kasten; o.position.set(-x, -y, 0); const knoten = (n) => o.getObjectByName(d.id + '_' + n);
    if (d.id === 'montagehalle') { const h = 38 * 0.65 / 9; for (let i = 0; i < 9; i++) { const q = knoten('tor' + (i % 2 ? 2 : 1)), k = q.clone(); k.position.y = 38 - (i + 1) * h; k.position.z = 6; k.scale.y = h / 4.222; o.add(k); } for (const n of ['tor1', 'tor2']) knoten(n).visible = false; }
    if (d.id === 'auftragsbuero') knoten('erfolge').visible = false; if (d.id === 'kontrollzentrum') knoten('schuessel').rotation.z = 0.55; if (d.id === 'forschungslabor') knoten('fernrohr').rotation.z = 0.55; return o;
  }
  /** Die bisherige Figur aus dem Cockpit, gebaut von js/ego/crew.js selbst. nur: ohne Sitz oder nur der Sitz */
  async altes(p, i, nur) {
    const [{ Crew }, { makeMaterials }, { Bin }] = await Promise.all([import('../ego/crew.js'), import('../ego/textures.js'), import('../ego/kit.js')]); this.bin ??= new Bin(); this.stoffe ??= makeMaterials(this.bin, 4); const c = new Crew(this.bin, this.stoffe); c.own = this.bin; const m = c.person(p, { x: 1, z: -1, yaw: 0 }, i); c.members.push(m); const { root } = m, sitz = new Set(['seat', 'frame', 'schild'].map((k) => this.stoffe[k])); if (nur) for (const q of root.children) q.visible = sitz.has(q.material) === (nur === 'pilotensitz');
    let war = null; root.userData.stelle = (pose) => { if (pose !== war) { war = pose; m.mind = { update: () => pose }; for (let j = 0; j < 80; j++) c.update(0.05, { gee: 1 }, 0); } root.position.set(0, 1.19 * root.scale.y, 0); root.rotation.y = -Math.PI / 2; }; return root;
  }
  async zeige(rows, an = true) { const n = this.n = (this.n ?? 0) + 1, g = await this.baue(rows, an); if (n !== this.n) { g.userData.mensch?.userData.frei(); return null; } this.g?.userData.mensch?.userData.frei(); this.innen.visible = !figur(rows) && !kabine(rows) && (!!rows.anlage || !!bauteil(rows[0][0]).bau); this.halter.clear(); this.halter.add(g); this.g = g; return g; }
  /** b: Ausschnitt in Zellen, q: Bildpunkte je Zelle. Liegend zeigt der Kopf wie in der Zeichnung nach rechts. */
  bild(w, h, b, q, k = 0) {
    if (this.g.userData.welt) { this.welten.bild(this.g, false, w, h, q, this.a, this.e, this.stand.stufe); return; }
    this.r.setSize(w, h, false); this.g.userData.beine?.(k); if (this.g.userData.mensch) { this.g.userData.mensch.userData.stelle(this.stand.pose, this.stand.t); this.g.rotation.y = this.stand.pose === 'liegen' ? -Math.PI / 2 : Math.PI / 2; }
    if (this.g.userData.auge) { const c = this.auge; c.fov = 2 * Math.atan(b.h * h / q / b.h / 2 * CELL * 2 * Math.tan(35 * Math.PI / 180)) * 180 / Math.PI; c.aspect = w / h; c.rotation.set(-0.131 - this.e, this.a, 0, 'YXZ'); c.updateProjectionMatrix(); this.r.render(this.szene, c); return; }
    const m = new Vector3(b.mx * CELL, b.my * CELL, b.mz ?? 0), W = w / q * CELL / 2, H = h / q * CELL / 2, c = this.cam; c.left = -W; c.right = W; c.top = H; c.bottom = -H; c.updateProjectionMatrix();
    c.position.set(m.x + 50 * Math.sin(this.a) * Math.cos(this.e), m.y + 50 * Math.sin(this.e), m.z + 50 * Math.cos(this.a) * Math.cos(this.e)); c.lookAt(m); this.r.render(this.szene, c);
  }
  /** Bisheriges Körpermodell oder bisheriger Planet im selben Licht und Winkel auf eine Leinwand */
  altbild(c, w, h, b, q) { const x = c.getContext('2d'), kopie = () => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.drawImage(this.r.domElement, 0, 0, c.width, c.height); }; if (this.g.userData.welt) { this.welten.bild(this.g, true, w, h, q, this.a, this.e); kopie(); return; } const neu = this.g, alt = neu.userData.alt; this.halter.clear(); this.halter.add(alt); this.g = alt; alt.userData.stelle?.(this.stand.pose); alt.userData.auge = neu.userData.auge; this.bild(w, h, b, q); this.g = neu; this.halter.clear(); this.halter.add(neu); kopie(); }
}
/** Blickrichtung, aus der ein Modell zuerst gezeigt wird */
const blick = (rows) => (!rows.anlage && bauteil(rows[0][0]).blick) || [0, 0];
/** Wie deckungsgleich sind die Umrisse? 1 = identisch. Schnittfläche geteilt durch Gesamtfläche. farbe: mittlerer Farbunterschied darin, 0 = identisch */
export async function umriss(s, rows, k = 0, q = 40, grenze = 150) {
  const b = rahmen(rows, k, s.stand);
  if (figur(rows)) q = Math.max(q, 100); if (kabine(rows) && !rows.anlage) q = Math.max(100, Math.min(12000, 300 / Math.max(b.w, b.h))); const luftig = kabine(rows) && !rows.anlage ? Math.max(b.w, b.h) * 0.1 : 2, w = Math.ceil((b.w + luftig) * q), h = Math.ceil((b.h + luftig) * q), leinwand = () => Object.assign(document.createElement('canvas'), { width: w, height: h }), alt = leinwand(), neu = leinwand();
  await s.zeige(rows, false); [s.a, s.e] = blick(rows); const pr = s.r.getPixelRatio(); s.r.setPixelRatio(1); if (s.g.userData.welt) s.welten.luft = false; if (s.g.userData.alt || s.g.userData.welt) { do s.altbild(alt, w, h, b, q); while (s.g.userData.welt && s.welten.offen()); grenze = 40; } else zeichne(alt, rows, b, q, k, false, { ...s.stand, portrait: false }); s.bild(w, h, b, q, k); s.r.setPixelRatio(pr); if (s.welten) s.welten.luft = true; neu.getContext('2d').drawImage(s.r.domElement, 0, 0);
  const A = alt.getContext('2d').getImageData(0, 0, w, h).data, B = neu.getContext('2d').getImageData(0, 0, w, h).data; let und = 0, oder = 0, ab = 0; for (let i = 3; i < A.length; i += 4) { const a = A[i] > grenze, n = B[i] > grenze; und += a && n; oder += a || n; if (a && n) ab += Math.abs(A[i - 1] - B[i - 1]) + Math.abs(A[i - 2] - B[i - 2]) + Math.abs(A[i - 3] - B[i - 3]); } return { deckung: und / oder, farbe: ab / und / 3 / 255, alt, neu };
}

/** Auswahl: erst ganze Raketen und Anlagen, dann alle Modelle nach Bereichen */
const gruppen = (liste) => { const ids = Object.keys(liste), bau = (f) => Object.values(BAUTEN).filter((d) => liste[d.id] && f(d)).map((d) => d.id), g = [['Raketen', PRESETS.map((p) => ['rakete:' + p.id, p.name])], ['Anlagen', Object.entries(ANLAGEN).map(([i, a]) => ['anlage:' + i, a.name])], ['Besatzung', Object.keys(FIGUREN).filter((i) => liste[i])], ['Cockpit', Object.keys(KABINE).filter((i) => liste[i])], ['Himmelskörper', Object.keys(PLANETEN).filter((i) => liste[i])], ['Basis', bau((d) => d.modul)], ['Verbindungen und Baustelle', bau((d) => !d.modul && !d.orbit && !d.frei)], ...[['Raumfahrtzentrum', 'zentrum'], ['Proben', 'proben'], ['Fundstücke', 'funde']].map(([n, k]) => [n, Object.values(GELAENDE).filter((d) => liste[d.id] && d.gruppe === k).map((d) => d.id)]), ['Orbit', bau((d) => d.orbit || d.frei)], ...CATS.map((c) => [c.name, ids.filter((i) => { const d = bauteil(i); return d.cat === c.id && !d.leer && !d.figur && !d.planet && !d.kabine && !d.gelaende; })]), ['Leere Nutzlasten und Verkleidungen', ids.filter((i) => { const d = bauteil(i); return d.leer || d.huelle; })]]; return g.map(([n, l]) => [n, l.map((i) => (Array.isArray(i) ? i : [i, liste[i].name]))]); };

const POSEN = { ruhe: 'Ruhe', gehen: 'Gehen', greifen: 'Aufheben', schweben: 'Schweben', sitzen: 'Sitzen', liegen: 'Liegen', winken: 'Greifen im Stand', tippen: 'Tippen', schalter: 'Schalter', fenster: 'Zum Fenster', spieler: 'Zum Spieler', halten: 'Festhalten' }, DAUER = { gehen: 1, greifen: 1.6, winken: 1.05, tippen: 2.1, schalter: 1.85 };
export async function start() {
  const alt = $('#alt'), neu = $('#neu'), s = new Schau(neu), wahl = $('#wahl'), liste = await s.modelle.verzeichnis(); let rows = RAKETE, bein = 0, ziel = 0, zoom = 1, neuzeichnen = true;
  const setze = async (id) => {
    wahl.value = id; const p = PRESETS.find((r) => 'rakete:' + r.id === id), a = ANLAGEN[id.split('anlage:')[1]], e = liste[id]; const neueRows = p ? p.rows : a ? Object.assign([], { anlage: id.slice(7) }) : einzeln(id); const w = figur(neueRows); if (w && !FIGUREN[w].posen.includes(s.stand.pose)) s.stand.pose = 'ruhe'; if (!await s.zeige(neueRows)) return; rows = neueRows; [s.a, s.e] = blick(rows); zoom = 1;
    document.body.classList.toggle('weltall', !!welt(rows)); $('#text').textContent = p || a ? `${(p ?? a).name}, ${p ? rows.length + ' Bauteile' : (s.g.userData.auge ? s.g.children[0] : s.g).children.length + ' Modelle'}, ${zahl(dreiecke(s.g))} Dreiecke. Ziehen dreht das Modell, Mausrad oder zwei Finger vergrößern.` : `${e.name}: ${e.stufen ? e.stufen.map(zahl).join(', ') : zahl(e.dreiecke)} Dreiecke, Karten ${e.karten.farbe.join(' × ')}, ${zahl(e.kB)} kB. ${e.bemerkung}`; $('#bein').hidden = !rows.some((r) => bauteil(r[0]).leg); const f = figur(rows), posen = f ? FIGUREN[f].posen : []; $('#person').hidden = !f || f === 'pilotensitz'; $('#pose').replaceChildren(...posen.map((n) => new Option(POSEN[n], n))); $('#pose').hidden = !posen.length && !welt(rows); if (posen.length) $('#pose').value = s.stand.pose; if (welt(rows)) { $('#pose').replaceChildren(...['Nah, feinste Stufe', 'Mittlere Stufe', 'Fern, gröbste Stufe'].map((n, i) => new Option(n, i))); $('#pose').value = s.stand.stufe; } $('#pose').ariaLabel = welt(rows) ? 'Entfernungsstufe' : 'Bewegung'; neuzeichnen = true;
  };
  for (const [n, l] of gruppen(liste)) { const g = document.createElement('optgroup'); g.label = n; for (const [id, name] of l) g.append(new Option(name, id)); wahl.append(g); }
  wahl.onchange = () => setze(wahl.value); const weiter = (k) => { const o = wahl.options; setze(o[(wahl.selectedIndex + k + o.length) % o.length].value); }; $('#vor').onclick = () => weiter(1); $('#zurueck').onclick = () => weiter(-1);
  $('#bein').onclick = () => { ziel = 1 - ziel; $('#bein').textContent = ziel ? 'Beine einfahren' : 'Beine ausfahren'; }; $('#vorn').onclick = () => { [s.a, s.e] = blick(rows); zoom = 1; neuzeichnen = true; };
  $('#person').onclick = () => { s.stand.person = (s.stand.person + 1) % LEUTE.length; setze(wahl.value); }; $('#pose').onchange = (e) => { if (welt(rows)) { s.stand.stufe = +e.target.value; neuzeichnen = true; return; } s.stand.pose = e.target.value; s.stand.t = 0; neuzeichnen = true; };
  const finger = new Map(); let weite = 0; const spanne = () => { const [a, b] = [...finger.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  neu.onpointerdown = (e) => { neu.setPointerCapture(e.pointerId); finger.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (finger.size === 2) weite = spanne(); };
  neu.onpointermove = (e) => { const p = finger.get(e.pointerId); if (!p) return; if (finger.size === 1) { s.a -= (e.clientX - p.x) * 0.008; s.e = Math.min(1.5, Math.max(-1.5, s.e + (e.clientY - p.y) * 0.008)); } p.x = e.clientX; p.y = e.clientY; if (finger.size === 2) { const w = spanne(); zoom = Math.min(12, Math.max(0.6, zoom * w / weite)); weite = w; } neuzeichnen = true; };
  neu.onpointerup = neu.onpointercancel = (e) => finger.delete(e.pointerId); neu.addEventListener('wheel', (e) => { e.preventDefault(); zoom = Math.min(12, Math.max(0.6, zoom * Math.exp(-e.deltaY * 0.0012))); neuzeichnen = true; }, { passive: false }); addEventListener('resize', () => { neuzeichnen = true; });
  let vorher = 0; const takt = (jetzt = 0) => { const dt = Math.min(0.1, (jetzt - vorher) / 1000); vorher = jetzt; if (figur(rows) && s.g.userData.mensch && FIGUREN[figur(rows)].posen.length) { s.stand.t = (s.stand.t + dt / (DAUER[s.stand.pose] ?? 4)) % 1; neuzeichnen = true; }
    if (Math.abs(ziel - bein) > 0.001) { bein += Math.sign(ziel - bein) * Math.min(0.02, Math.abs(ziel - bein)); neuzeichnen = true; }
    if (neuzeichnen) { neuzeichnen = false; const w = neu.clientWidth, h = neu.clientHeight, d = Math.min(2, devicePixelRatio); if (alt.width !== Math.round(w * d) || alt.height !== Math.round(h * d)) { alt.width = Math.round(w * d); alt.height = Math.round(h * d); } const b = rahmen(rows, rows.some((r) => bauteil(r[0]).leg) ? 1 : 0, s.stand), rand = kabine(rows) && !rows.anlage ? Math.max(b.w, b.h) * 0.15 : rows.anlage === 'kabine' ? 0 : 1, q = Math.min(w / (b.w + rand), h / (b.h + rand)), alt3d = s.g.userData.alt || s.g.userData.welt; if (alt3d) s.altbild(alt, w, h, b, q * zoom); s.bild(w, h, b, q * zoom, bein); if (!alt3d) zeichne(alt, rows, b, q * d, bein, true, s.stand); if (s.g.userData.welt && s.welten.offen()) neuzeichnen = true; } requestAnimationFrame(takt); };
  await setze('rakete:mondfalke'); takt(); window.modellschau = { s, umriss, einzeln, ANLAGEN, RAKETE, liste, setze, Box3, PRESETS, LEUTE, FIGUREN, PLANETEN, KABINE, GELAENDE }; document.body.dataset.fertig = 1;
}
