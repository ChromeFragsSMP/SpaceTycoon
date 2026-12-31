// Fotografiert Modelle aus Blender für die Seitenansicht: gerade von vorn, ohne Fluchtpunkt, in drei Durchgängen für Farbe, Normalen mit Verdeckung
// und Werkstoff. material.js beleuchtet diese Karten danach mit der Sonne des Spiels. Danach darf das Modell wieder gehen, die Karten genügen.
// Diese Datei zieht Three.js nach, darum holt atelier.js sie erst, wenn wirklich ein Modell gebraucht wird.
// Art Rules (style-guide.md): Farben und Werkstoffklassen stecken im Modell und stammen aus tokens.js. Leuchten darf nur, was eingeschaltet ist.
import { Box3, NoToneMapping, OrthographicCamera, Scene, WebGLRenderer } from '../ego/vendor/three.js';
import { Modelle, SPIEL } from './modelle.js';

/** So viele Modelle bleiben höchstens gleichzeitig auf der Grafikkarte. Bewegtes wird öfter gebraucht und hält sich dadurch von selbst. */
const PLATZ = 7, RAND = 0.12;
const KARTE = `vec3 aus;float ao=1.;
#ifdef USE_AOMAP
ao=texture2D(aoMap,vAoMapUv).r;
#endif
if(uGang==1)aus=sRGBTransferOETF(vec4(diffuseColor.rgb,1.)).rgb;else if(uGang==2)aus=vec3(normal.xy*.5+.5,ao);else aus=vec3(metalnessFactor,roughnessFactor,uGlut);
gl_FragColor=vec4(aus,diffuseColor.a);`;

export class Fotograf {
  constructor(kante = 0) {
    const cv = this.cv = document.createElement('canvas'); cv.width = cv.height = 512; const R = this.R = new WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); R.toneMapping = NoToneMapping; this.kaputt = false; cv.addEventListener('webglcontextlost', () => { this.kaputt = true; this.M.verloren(); for (const e of this.objekte.values()) for (const q of e.eigene.values()) q.dispose(); }); cv.addEventListener('webglcontextrestored', () => { this.kaputt = false; }); // Three.js bittet selbst um Rückgabe und lädt danach alles neu hoch
    this.M = new Modelle(Math.min(8, R.capabilities.getMaxAnisotropy()), SPIEL, kante); this.szene = new Scene(); this.cam = new OrthographicCamera(-1, 1, 1, -1, 0.1, 200); this.cam.position.z = 100; this.gang = { value: 1 }; this.objekte = new Map(); this.zuletzt = new Map(); this.uhr = 0;
  }
  hat(m) { return this.objekte.has(m.obj); }
  /** Nur schon einmal anfordern, damit mehrere Dateien zugleich laden */
  vorab(m) { if (!this.hat(m)) this.M.lade(m.ids).catch(() => {}); }
  async baue(m) {
    this.merke(m); if (this.hat(m)) return; await this.M.verzeichnis(); for (const id of m.ids) if (!this.M.liste[id]) throw new Error('Kein Modell: ' + id);
    const o = await m.baue(this.M), eigene = new Map(); o.traverse((n) => { if (n.isMesh) n.material = this.stoff(n.material, eigene); }); o.updateMatrixWorld(true);
    let r = m.rahmen; if (!r) { const b = new Box3(); o.traverseVisible((n) => { if (n.isMesh) b.expandByObject(n); }); if (b.isEmpty()) throw new Error('nichts zu sehen in ' + m.key); r = [b.min.x - RAND, b.min.y - RAND, b.max.x + RAND, b.max.y + RAND]; } this.objekte.set(m.obj, { o, r, ids: m.ids, eigene }); await this.raeume(m);
  }
  merke(m) { this.uhr++; for (const id of m.ids) this.zuletzt.set(id, this.uhr); }
  /** Das am längsten ungenutzte Modell geht zuerst */
  async raeume(m) {
    while (this.zuletzt.size > PLATZ) { let alt = null; for (const [id, t] of this.zuletzt) if (!m.ids.includes(id) && (!alt || t < alt[1])) alt = [id, t]; if (!alt) return; this.zuletzt.delete(alt[0]); for (const [k, e] of this.objekte) if (e.ids.includes(alt[0])) { for (const q of e.eigene.values()) q.dispose(); this.objekte.delete(k); } await this.M.vergiss(alt[0]); }
  }
  /** Derselbe Werkstoff, gibt aber statt eines beleuchteten Bildes seine Karten aus */
  stoff(m, eigene) {
    let q = eigene.get(m.uuid); if (q) return q; const glut = { value: m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > 0.1 ? 1 : 0 }; q = m.clone(); q.emissive.setScalar(0); q.emissiveMap = null; if (q.transparent) q.opacity *= 0.45; // Glas legt sich hier ohne Fluchtpunkt doppelt übereinander
    q.customProgramCacheKey = () => 'karten';
    q.onBeforeCompile = (s) => { s.uniforms.uGang = this.gang; s.uniforms.uGlut = glut; s.fragmentShader = 'uniform int uGang;uniform float uGlut;\n' + s.fragmentShader.replace('#include <opaque_fragment>', KARTE).replace('#include <tonemapping_fragment>', '').replace('#include <colorspace_fragment>', ''); }; eigene.set(m.uuid, q); return q;
  }
  rahmen(m) { return this.objekte.get(m.obj).r; }
  /** Drei Karten als Leinwände, w x h Bildpunkte ab der linken oberen Ecke des Rahmens, q Bildpunkte je Meter */
  karten(m, w, h, q) {
    if (this.kaputt) throw new Error('Grafikkontext verloren'); this.merke(m); const { o, r } = this.objekte.get(m.obj), { R, cam, cv } = this; if (cv.width < w || cv.height < h) R.setSize(Math.max(cv.width, w), Math.max(cv.height, h), false);
    this.szene.add(o); m.stelle?.(o); cam.left = r[0]; cam.right = r[0] + w / q; cam.top = r[3]; cam.bottom = r[3] - h / q; cam.updateProjectionMatrix(); R.setViewport(0, 0, w, h); R.setScissor(0, 0, w, h); R.setScissorTest(true); const aus = [];
    for (const g of [1, 2, 3]) { this.gang.value = g; R.setClearColor(g === 2 ? 0x8080ff : 0x008c00, g === 1 ? 0 : 1); R.render(this.szene, cam); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h); aus.push(c); }
    this.szene.remove(o); return aus;
  }
  dispose() { this.M.dispose(); this.objekte.clear(); this.R.dispose(); if (!this.kaputt) this.R.forceContextLoss(); }
}
