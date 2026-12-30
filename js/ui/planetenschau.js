// Welten auf der Vergleichsseite: links das Netz, das js/ego/planet.js zur Laufzeit rechnet, rechts das Modell aus Blender. Gleiches Auge, gleiche Sonne, gleiche Tonwerte.
import { PLANET } from '../core/tokens.js';
import { BODIES } from '../data/bodies.js';
import { DirectionalLight, Group, HalfFloatType, Matrix4, Mesh, NoToneMapping, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Quaternion, Scene, ShaderMaterial, Vector3, WebGLRenderTarget } from '../ego/vendor/three.js';
import { Bin } from '../ego/kit.js';
import { Planet, PlanetParts, Worlds } from '../ego/planet.js';
import { NUR_LICHT } from '../render/modelle.js';

/** Halber Sehwinkel des Planeten, nah genug für die feinste Stufe. Sonne von links oben vorn, aus Sicht des Auges */
const WINKEL = 0.22, SONNE = new Vector3(-0.62, 0.38, 0.69).normalize();
/** Beschienene Fläche im Weltall wie in planet.js: 1,12 mal 1,5, dazu Pi, weil Three.js durch Pi teilt */
const HELL = 1.12 * 1.5 * Math.PI;

export class Welten {
  constructor(renderer, modelle, karte = 1024) {
    this.r = renderer; this.modelle = modelle; this.karte = karte; this.luft = true; this.bin = new Bin(); const aniso = renderer.capabilities.getMaxAnisotropy();
    this.rechner = new Worlds(renderer, this.bin, aniso); this.alt = new Planet(new PlanetParts(this.bin, aniso), this.rechner, 0); Object.assign(this.alt.air.material, NUR_LICHT); this.links = new Scene(); this.links.add(this.alt.root);
    this.rechts = new Scene(); this.sonne = new DirectionalLight(0xffffff, HELL); this.rechts.add(this.sonne, this.sonne.target); this.halter = new Group(); this.rechts.add(this.halter);
    this.cam = new PerspectiveCamera(30, 1, 1, 400); this.ziel = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 }); this.flach = new OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sonnenort = new Vector3(); this.zu = new Vector3(); this.dreh = new Quaternion(); this.basis = new Matrix4();
    // Erst linear rechnen, dann Tonwerte: so addiert sich der Luftsaum wie im Spiel
    this.quad = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, premultipliedAlpha: true, uniforms: { uBild: { value: this.ziel.texture } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D uBild;varying vec2 vUv;void main(){gl_FragColor=texture2D(uBild,vUv);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); this.quad.frustumCulled = false; this.schluss = new Scene(); this.schluss.add(this.quad);
  }
  async baue(id) { const g = await this.modelle.planet(id); g.userData.welt = id; return g; }
  /** Rechnet das alte Netz noch? Dann lohnt ein weiteres Bild. */
  offen() { return this.rechner.jobs.length > 0; }
  /** q: Bildpunkte je Zelle, der Planet hat vier. a, e: Blick um den Pol und in der Höhe. Die Sonne wandert mit dem Auge. */
  bild(g, alt, w, h, q, a, e, stufe = 0) {
    const { r, cam } = this, id = g.userData.welt, c = Math.cos(e), vor = this.zu.set(Math.sin(a) * c, -Math.cos(a) * c, Math.sin(e)).negate(), d = PLANET.radius / Math.sin(WINKEL), pr = r.getPixelRatio();
    this.basis.lookAt(new Vector3(), vor, new Vector3(0, 0, 1)); cam.quaternion.setFromRotationMatrix(this.basis); cam.fov = 2 * Math.atan(h / 2 / (2 * q / Math.tan(WINKEL))) * 180 / Math.PI; cam.aspect = w / h; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const sonne = this.sonnenort.copy(SONNE).applyQuaternion(cam.quaternion);
    if (alt) { if (this.alt.id !== id) this.alt.set(BODIES[id], this.karte, true); this.rechner.update(); this.alt.place(vor, WINKEL, sonne, 1, 0, { matrixWorld: cam.matrixWorld, fov: 70 }); this.alt.air.visible = this.luft && !!BODIES[id].atmo; }
    else { this.halter.clear(); this.halter.add(g); g.position.copy(vor).multiplyScalar(d); g.userData.stelle(sonne); g.userData.stufe(stufe); if (g.userData.saum) g.userData.saum.visible = this.luft; this.sonne.position.copy(g.position).addScaledVector(sonne, 50); this.sonne.target.position.copy(g.position); }
    r.setSize(w, h, false); this.ziel.setSize(Math.round(w * pr), Math.round(h * pr)); const ton = r.toneMapping; r.toneMapping = NoToneMapping; r.setRenderTarget(this.ziel); r.render(alt ? this.links : this.rechts, cam); r.setRenderTarget(null); r.toneMapping = ton; r.render(this.schluss, this.flach);
  }
}
