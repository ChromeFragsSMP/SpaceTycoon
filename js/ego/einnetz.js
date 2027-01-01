// Ein Netz statt vieler: Geschwister, die dieselben Texturen tragen, werden zusammen mit einem einzigen Aufruf gezeichnet.
// Farbe, Rauheit und Metallanteil hängen dann an den Ecken, unverändert und ohne Übergang (flat). So bekommt jeder Bildpunkt dieselben Zahlen wie vorher.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { BackSide, BufferAttribute, BufferGeometry, DoubleSide, FrontSide, Mesh } from './vendor/three.js';

/** Worin sich zwei Werkstoffe nicht unterscheiden dürfen */
const GLEICH = ['type', 'map', 'normalMap', 'normalMapType', 'aoMap', 'aoMapIntensity', 'emissiveMap', 'emissiveIntensity', 'bumpMap', 'bumpScale', 'lightMap', 'envMap', 'envMapIntensity', 'side', 'shadowSide', 'opacity', 'alphaTest', 'alphaHash', 'blending', 'depthTest', 'depthWrite', 'colorWrite', 'vertexColors', 'flatShading', 'wireframe', 'toneMapped', 'fog', 'dithering', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits'];
const KOPF = 'flat varying vec3 vFarbe;flat varying vec2 vStoff;\n';
const ersetze = (code, l) => l.reduce((t, [a, b]) => { if (!t.includes(a)) throw new Error('Shaderzeile fehlt: ' + a); return t.replace(a, b); }, code);
/** Eine Funktion für alle, damit three.js daraus ein einziges Programm macht */
const ecken = (s) => {
  s.vertexShader = `attribute vec3 farbe;attribute vec2 stoff;${KOPF}` + ersetze(s.vertexShader, [['#include <begin_vertex>', '#include <begin_vertex>\n vFarbe=farbe;vStoff=stoff;']]);
  s.fragmentShader = KOPF + ersetze(s.fragmentShader, [['vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( vFarbe, opacity );'], ['#include <roughnessmap_fragment>', 'float roughnessFactor = vStoff.x;'], ['#include <metalnessmap_fragment>', 'float metalnessFactor = vStoff.y;']]);
};
const art = (a) => `${a.array.constructor.name}${a.itemSize}${a.normalized ? 'n' : ''}`;
/** Gleicher Schlüssel: darf zusammen. null: bleibt allein. */
function schluessel(o) {
  const m = o.material, g = o.geometry; if (!o.isMesh || o.isInstancedMesh || !o.visible || o.children.length || Array.isArray(m) || !m.isMeshStandardMaterial || m.transparent || m.alphaMap || m.roughnessMap || m.metalnessMap || m.displacementMap || !g.index || g.morphAttributes.position || Object.hasOwn(m, 'onBeforeCompile')) return null;
  const a = Object.keys(g.attributes).sort(); if (!a.includes('position') || a.some((k) => g.attributes[k].isInterleavedBufferAttribute)) return null; o.updateMatrix();
  return [o.isSkinnedMesh ? 'haut' + o.bindMode + o.bindMatrix.elements : 'starr', o.matrix.elements, +o.castShadow, +o.receiveShadow, +o.frustumCulled, o.renderOrder, o.layers.mask, m.normalScale.x, m.normalScale.y, m.emissive.getHex(), ...GLEICH.map((k) => m[k]?.uuid ?? m[k]), ...a.map((k) => k + art(g.attributes[k]))].join('|');
}
const gerippe = (p, q) => p.bones.length === q.bones.length && p.bones.every((b, i) => b === q.bones[i] && p.boneInverses[i].equals(q.boneInverses[i]));

function verschmelze(l, bin) {
  const g = bin.add(new BufferGeometry()), a = l[0].geometry.attributes, n = l.reduce((s, o) => s + o.geometry.attributes.position.count, 0), farbe = new Float32Array(n * 3), stoff = new Float32Array(n * 2), ecke = new Uint32Array(l.reduce((s, o) => s + o.geometry.index.count, 0));
  for (const k of Object.keys(a)) { const w = a[k].itemSize, r = new a[k].array.constructor(n * w); let at = 0; for (const o of l) { const q = o.geometry.attributes[k]; r.set(q.array.subarray(0, q.count * w), at); at += q.count * w; } g.setAttribute(k, new BufferAttribute(r, w, a[k].normalized)); }
  let at = 0, e = 0; for (const o of l) { const m = o.material, x = o.geometry.index, c = o.geometry.attributes.position.count; for (let i = at; i < at + c; i++) { farbe[i * 3] = m.color.r; farbe[i * 3 + 1] = m.color.g; farbe[i * 3 + 2] = m.color.b; stoff[i * 2] = m.roughness; stoff[i * 2 + 1] = m.metalness; } for (let i = 0; i < x.count; i++) ecke[e++] = at + x.getX(i); at += c; }
  g.setAttribute('farbe', new BufferAttribute(farbe, 3)); g.setAttribute('stoff', new BufferAttribute(stoff, 2)); g.setIndex(new BufferAttribute(ecke, 1));
  const [v] = l, m = bin.add(v.material.clone()), z = new (v.isSkinnedMesh ? v.constructor : Mesh)(g, m); m.onBeforeCompile = ecken; m.name = 'einnetz'; if (v.isSkinnedMesh) z.bind(v.skeleton, v.bindMatrix);
  z.name = v.name.replace(/_\d+$/, '') + '_netz'; z.position.copy(v.position); z.quaternion.copy(v.quaternion); z.scale.copy(v.scale); z.castShadow = v.castShadow; z.receiveShadow = v.receiveShadow; z.frustumCulled = v.frustumCulled; z.renderOrder = v.renderOrder; z.layers.mask = v.layers.mask; return z;
}

/** Legt unter wurzel alle passenden Geschwister zusammen, Teile am selben Skelett auch über Gruppen hinweg. bin räumt Netz und Werkstoff später auf. Liefert, wie viele Aufrufe es spart. */
export function einNetz(wurzel, bin) {
  let gespart = 0; wurzel.updateWorldMatrix(true, true); const familien = [[]]; wurzel.traverseVisible((o) => { if (o.isSkinnedMesh) familien[0].push(o); else if (o.children.length > 1) familien.push(o.children.filter((q) => !q.isSkinnedMesh)); });
  for (const f of familien) {
    const nach = new Map(); for (const o of f) { let k = schluessel(o); if (k === null) continue; if (o.isSkinnedMesh) k += o.matrixWorld.elements; const l = nach.get(k); if (l && (!o.isSkinnedMesh || gerippe(l[0].skeleton, o.skeleton))) l.push(o); else if (!l) nach.set(k, [o]); }
    for (const l of nach.values()) if (l.length > 1) { l[0].parent.add(verschmelze(l, bin)); for (const o of l) o.removeFromParent(); gespart += l.length - 1; }
  } return gespart;
}

/** Durchsichtiges mit zwei Seiten malt three.js in zwei Zügen, erst innen, dann außen, und stellt dafür in jedem Bild zweimal den Werkstoff um.
 *  Zwei feste Netze malen dieselben zwei Züge ohne Umstellen. Das innere trägt die kleinere Nummer und kommt darum bei gleichem Abstand zuerst. */
export function zweiSeiten(wurzel, bin) {
  const paare = new Map(), l = []; wurzel.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && o.material.transparent && o.material.side === DoubleSide && !o.material.forceSinglePass && !o.castShadow) l.push(o); });
  for (const o of l) {
    const m = o.material; if (!paare.has(m)) paare.set(m, [BackSide, FrontSide].map((side) => { const q = bin.add(m.clone()); q.side = side; return q; })); const [innen, aussen] = paare.get(m), z = new o.constructor(o.geometry, aussen); o.material = innen; if (o.isSkinnedMesh) z.bind(o.skeleton, o.bindMatrix);
    z.name = o.name; z.position.copy(o.position); z.quaternion.copy(o.quaternion); z.scale.copy(o.scale); z.visible = o.visible; z.receiveShadow = o.receiveShadow; z.frustumCulled = o.frustumCulled; z.renderOrder = o.renderOrder; z.layers.mask = o.layers.mask; o.parent.add(z);
  } return l.length;
}
