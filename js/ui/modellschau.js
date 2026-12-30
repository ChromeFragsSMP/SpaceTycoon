// Vergleichsseite modelle.html: links die Zeichnung des Spiels, rechts das Modell aus Blender. Das Spiel selbst lädt diese Datei nicht.
import { P, LICHT3D } from '../core/tokens.js';
import { ACESFilmicToneMapping, Box3, Color, DirectionalLight, DoubleSide, Group, Mesh, MeshBasicMaterial, OrthographicCamera, PlaneGeometry, PMREMGenerator, Scene, Vector3, WebGLRenderer } from '../ego/vendor/three.js';
import { PARTS, CELL } from '../data/parts.js';
import { PRESETS } from '../data/presets.js';
import { drawPart, legArt } from '../render/rocketart.js';
import { Modelle, dreiecke } from '../render/modelle.js';

const $ = (s) => document.querySelector(s), RAKETE = PRESETS.find((p) => p.id === 'mondfalke').rows, zahl = (n) => Math.round(n).toLocaleString('de-DE');
/** Bauzeilen eines einzelnen Bauteils, unten links im Ursprung */
const einzeln = (id) => [[id, 0, 0, false]];
const rahmen = (rows, k) => { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const [id, x, y, f] of rows) { const d = PARTS[id], aus = d.leg ? k * d.leg.out : 0, ab = d.leg ? k * d.leg.ext : 0; x0 = Math.min(x0, x - (f ? aus : 0)); x1 = Math.max(x1, x + d.w + (f ? 0 : aus)); y0 = Math.min(y0, y - Math.max(ab, d.id === 'leitwerk' ? 0.4 : 0)); y1 = Math.max(y1, y + d.h); } return { x0, x1, y0, y1, mx: (x0 + x1) / 2, my: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 }; };
/** Die bisherige Zeichnung, q Bildpunkte je Zelle, (mx, my) in der Bildmitte */
export function zeichne(c, rows, b, q, k) {
  const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.translate(c.width / 2 - b.mx * q, c.height / 2 + b.my * q); x.scale(q, q);
  for (const [id, px, py, f] of rows) { const d = PARTS[id]; if (d.leg) { x.save(); x.translate(f ? px + d.w : px, -(py + d.h)); if (f) x.scale(-1, 1); legArt(x, d, k); x.restore(); } }
  for (const seite of [true, false]) for (const [id, px, py, f] of rows) { const d = PARTS[id]; if (!d.leg && !!d.side === seite) drawPart(x, d, px, py, f, q); }
}

export class Schau {
  constructor(leinwand) {
    const r = this.r = new WebGLRenderer({ canvas: leinwand, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.toneMapping = ACESFilmicToneMapping; r.toneMappingExposure = LICHT3D.belichtung; r.setPixelRatio(Math.min(2, devicePixelRatio));
    this.szene = new Scene(); this.szene.environment = this.studio(); this.szene.environmentIntensity = 0.62; this.sonne = new DirectionalLight(P.creme, LICHT3D.sonne * 0.62); this.sonne.position.set(-5, 4, 3.4); this.szene.add(this.sonne);
    this.cam = new OrthographicCamera(-1, 1, 1, -1, 0.1, 200); this.halter = new Group(); this.szene.add(this.halter); this.modelle = new Modelle(r.capabilities.getMaxAnisotropy()); this.a = 0; this.e = 0;
  }
  /** Umgebung für Spiegelungen: helle Decke, Fensterlicht von links, dunkler Boden */
  studio() {
    const s = new Scene(); s.background = new Color(P.schiefer); const tafel = (f, k, x, y, z, w, h) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(f).multiplyScalar(k), side: DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    tafel(P.creme, 1.6, 0, 9, 0, 16, 16); tafel(P.creme, 5, -7, 4, 5, 4, 9); tafel(P.see6, 2, 8, 1, 2, 3, 9); tafel(P.stein, 1.2, 0, 1, 10, 9, 5); tafel(P.stein, 0.8, 0, -8, 0, 16, 16);
    const p = new PMREMGenerator(this.r), t = p.fromScene(s, 0.03).texture; p.dispose(); s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); return t;
  }
  async zeige(rows) { const g = await this.modelle.rakete(rows); this.halter.clear(); this.halter.add(g); this.g = g; return g; }
  /** b: Ausschnitt in Zellen, q: Bildpunkte je Zelle */
  bild(w, h, b, q, k = 0) {
    this.r.setSize(w, h, false); this.g.userData.beine(k); const m = new Vector3(b.mx * CELL, b.my * CELL, 0), W = w / q * CELL / 2, H = h / q * CELL / 2, c = this.cam; c.left = -W; c.right = W; c.top = H; c.bottom = -H; c.updateProjectionMatrix();
    c.position.set(m.x + 50 * Math.sin(this.a) * Math.cos(this.e), m.y + 50 * Math.sin(this.e), 50 * Math.cos(this.a) * Math.cos(this.e)); c.lookAt(m); this.r.render(this.szene, c);
  }
}
/** Wie deckungsgleich sind die Umrisse? 1 = identisch. Schnittfläche geteilt durch Gesamtfläche. */
export async function umriss(s, rows, k = 0, q = 40) {
  const b = rahmen(rows, k), w = Math.ceil((b.w + 2) * q), h = Math.ceil((b.h + 2) * q), alt = Object.assign(document.createElement('canvas'), { width: w, height: h }), neu = Object.assign(document.createElement('canvas'), { width: w, height: h });
  zeichne(alt, rows, b, q, k); await s.zeige(rows); s.a = s.e = 0; const pr = s.r.getPixelRatio(); s.r.setPixelRatio(1); s.bild(w, h, b, q, k); s.r.setPixelRatio(pr); neu.getContext('2d').drawImage(s.r.domElement, 0, 0);
  const A = alt.getContext('2d').getImageData(0, 0, w, h).data, B = neu.getContext('2d').getImageData(0, 0, w, h).data; let und = 0, oder = 0; for (let i = 3; i < A.length; i += 4) { const a = A[i] > 150, n = B[i] > 150; und += a && n; oder += a || n; } return { deckung: und / oder, alt, neu };
}

export async function start() {
  const alt = $('#alt'), neu = $('#neu'), s = new Schau(neu), wahl = $('#wahl'), liste = await s.modelle.verzeichnis(); let rows = RAKETE, bein = 0, ziel = 0, zoom = 1, neuzeichnen = true;
  const setze = async (id) => { for (const k of wahl.children) k.setAttribute('aria-pressed', k.dataset.id === id); rows = id ? einzeln(id) : RAKETE; await s.zeige(rows); s.a = s.e = 0; zoom = 1; $('#text').textContent = id ? `${liste[id].name}: ${zahl(liste[id].dreiecke)} Dreiecke, Karten ${liste[id].karten.farbe.join(' × ')}, ${zahl(liste[id].kB)} kB. ${liste[id].bemerkung}` : `Mondfalke, ${RAKETE.length} Bauteile, ${zahl(dreiecke(s.g))} Dreiecke. Ziehen dreht das Modell, Mausrad oder zwei Finger vergrößern.`; $('#bein').hidden = !rows.some((r) => PARTS[r[0]].leg); neuzeichnen = true; };
  for (const id of ['', ...new Set(RAKETE.map((r) => r[0]))]) { const b = document.createElement('button'); b.textContent = id ? liste[id].name.replace(/[„“]/g, '') : 'Ganze Rakete'; b.dataset.id = id; b.onclick = () => setze(id); wahl.append(b); }
  $('#bein').onclick = () => { ziel = 1 - ziel; $('#bein').textContent = ziel ? 'Beine einfahren' : 'Beine ausfahren'; }; $('#vorn').onclick = () => { s.a = s.e = 0; zoom = 1; neuzeichnen = true; };
  const finger = new Map(); let weite = 0; const spanne = () => { const [a, b] = [...finger.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  neu.onpointerdown = (e) => { neu.setPointerCapture(e.pointerId); finger.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (finger.size === 2) weite = spanne(); };
  neu.onpointermove = (e) => { const p = finger.get(e.pointerId); if (!p) return; if (finger.size === 1) { s.a -= (e.clientX - p.x) * 0.008; s.e = Math.min(1.5, Math.max(-1.5, s.e + (e.clientY - p.y) * 0.008)); } p.x = e.clientX; p.y = e.clientY; if (finger.size === 2) { const w = spanne(); zoom = Math.min(12, Math.max(0.6, zoom * w / weite)); weite = w; } neuzeichnen = true; };
  neu.onpointerup = neu.onpointercancel = (e) => finger.delete(e.pointerId); neu.addEventListener('wheel', (e) => { e.preventDefault(); zoom = Math.min(12, Math.max(0.6, zoom * Math.exp(-e.deltaY * 0.0012))); neuzeichnen = true; }, { passive: false }); addEventListener('resize', () => { neuzeichnen = true; });
  const takt = () => { if (Math.abs(ziel - bein) > 0.001) { bein += Math.sign(ziel - bein) * Math.min(0.02, Math.abs(ziel - bein)); neuzeichnen = true; }
    if (neuzeichnen) { neuzeichnen = false; const w = neu.clientWidth, h = neu.clientHeight, d = Math.min(2, devicePixelRatio), b = rahmen(rows, rows.some((r) => PARTS[r[0]].leg) ? 1 : 0), q = Math.min(w / (b.w + 1), h / (b.h + 1)); s.bild(w, h, b, q * zoom, bein); if (alt.width !== Math.round(w * d) || alt.height !== Math.round(h * d)) { alt.width = Math.round(w * d); alt.height = Math.round(h * d); } zeichne(alt, rows, b, q * d, bein); } requestAnimationFrame(takt); };
  await setze(''); takt(); window.modellschau = { s, umriss, einzeln, RAKETE, liste, setze, Box3 }; document.body.dataset.fertig = 1;
}
