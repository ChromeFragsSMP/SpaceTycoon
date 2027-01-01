// Planeten als Netze: unterteilte Ikosaeder in drei Stufen, verformt durch Rauschen aus der Raumrichtung jeder Ecke.
//
// Farbe und Relief eines Himmelskörpers liegen in zwei Würfeltexturen, abgefragt wird mit der Richtung vom Mittelpunkt. Texturkoordinaten
// gibt es nicht, darum auch keine Naht und keine gestauchten Pole. Gerechnet wird Seite für Seite, höchstens eine je Bild.
// Die Farben sind die Rampen aus js/data/bodies.js, die Unterschiede entstehen aus Startwert, Oktavenzahl und Rampe.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { P, PLANET, al, glsl } from '../core/tokens.js';
import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CanvasTexture, DataTexture, DoubleSide, Group, IcosahedronGeometry, LOD, LinearFilter, LinearMipmapLinearFilter, Mesh, OrthographicCamera, PlaneGeometry, RepeatWrapping, RingGeometry, Scene, ShaderMaterial, SRGBColorSpace, Vector2, Vector3, Vector4, WebGLCubeRenderTarget } from './vendor/three.js';
import { FEAT } from '../render/skygl.js';
import { zoneMix } from '../data/bodies.js';
import { TAU, hash2, smooth } from '../core/util.js';

export const NOISE = `
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973)+uSeed*.013);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float s=0.,a=.5,n=0.;for(int i=0;i<OCT;i++){s+=a*vn(p);n+=a;p=p*2.03+17.1;a*=.55;}return s/n;}`;
export const hex = (h, out) => out.set(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);

/** Wolkendichte an einer Richtung. Dieselbe Formel rechnet die Schale im Bild und die Weltkarte beim Backen. */
const CLOUD = `float cloudAt(vec3 q,float much){vec3 s=q+.24*(vec3(fbm(q*2.3+71.),fbm(q*2.3+83.),fbm(q*2.3+97.))-.5);float a=fbm(s*vec3(3.4,3.4,6.)+61.),b=fbm(s*13.+31.);return smoothstep(.47,.70,a*.72+b*.28+(much-.5)*.22)*(.55+.45*smoothstep(.3,.7,b));}`;
const CUBE_VS = 'varying vec2 vUv;void main(){vUv=uv*2.-1.;gl_Position=vec4(position.xy,0.,1.);}';
/** Richtung eines Bildpunkts auf Würfelseite uFace, in der Ordnung von OpenGL */
const FACE = `varying vec2 vUv;uniform int uFace;uniform float uSeed;uniform vec4 uFeat,uFeat2;uniform vec3 uC0,uC1,uC2;uniform sampler2D uZone;
${NOISE}
vec3 faceDir(){float s=vUv.x,t=vUv.y;return normalize(uFace==0?vec3(1.,-t,-s):uFace==1?vec3(-1.,-t,s):uFace==2?vec3(s,1.,t):uFace==3?vec3(s,-1.,-t):uFace==4?vec3(s,-t,1.):vec3(-s,-t,-1.));}
vec4 zoneAt(vec3 q){float big=fbm(q*2.6+3.),w=(big-.5)*uFeat2.z*smoothstep(0.,.22,abs(q.z));return texture2D(uZone,vec2(fract((atan(q.y,q.x)+w)/6.2831853+.5),.5));}
vec2 crater(vec3 p){vec3 i=floor(p),f=fract(p);float d=9.,r=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(float(x),float(y),float(z)),q=i+g;vec3 o=vec3(h3(q),h3(q+7.7),h3(q+15.1));float rr=.16+.34*h3(q+31.)*h3(q+3.);float e=length(g+.2+.6*o-f)/rr;if(e<d){d=e;r=h3(q+51.);}}return vec2(d,r);}
/** Höhe von 0 bis 1. Wasser ist flach, Gasriesen haben keinen Boden. */
float bowl(vec3 p){float d=crater(p).x;return exp(-(d-.88)*(d-.88)*26.)*.42-(1.-smoothstep(.2,.86,d));}
float form(vec3 q){if(uFeat.z>0.)return 0.;float dry=smoothstep(.6,.95,zoneAt(q).a);if(dry<=0.)return 0.;
 float h=.46+(fbm(q*2.6+3.)-.5)*.7+(fbm(q*9.+11.)-.5)*.75+(fbm(q*20.+31.)-.5)*.4+(fbm(q*46.+5.)-.5)*.26;
 if(uFeat.x>0.)h+=(bowl(q*5.)*.26+bowl(q*17.+9.)*.13)*uFeat.x;if(uFeat.y>0.)h-=.16*uFeat.y*(1.-smoothstep(.012,.06,abs(fbm(q*4.+21.)-.5)*2.));return clamp(h,.04,1.)*dry;}`;
/** Farbe in RGB, in A der freie Himmel (1 minus Wolkendichte). Dieselben Zonen und Merkmale wie in der 2D-Ansicht. */
const COLOR = `${FACE}${CLOUD}
vec3 dent(vec3 c,vec3 p,float a){vec2 k=crater(p);c=mix(c,c*(.6+.25*k.y),(1.-smoothstep(.55,.85,k.x))*a);return mix(c,mix(c,vec3(1.),.36),smoothstep(.7,.84,k.x)*(1.-smoothstep(.92,1.2,k.x))*a);}
void main(){vec3 q=faceDir();float lat=q.z;vec4 z=zoneAt(q);vec3 col=z.rgb;bool wet=z.a<.75;float t=fbm(q*9.+11.),fine=fbm(q*46.+5.),mid=fbm(q*20.+31.);float tone=(t-.5)*1.5+(mid-.5)*.8+(fine-.5)*.7;
 if(uFeat.z>0.){float w=fbm(vec3(q.xy*2.2,lat*7.))-.5;w+=(fbm(vec3(q.xy*7.,lat*26.)+w*3.)-.5)*.35;float y=lat*uFeat.z+w*uFeat2.w;float k=clamp(.5+.3*sin(y*6.28)+.2*sin(y*15.1+1.3)+(t-.5)*.35,0.,1.);
  col=k<.5?mix(uC2*1.1,uC1,k*2.):mix(uC1,uC0,k*2.-1.);if(uFeat2.y>1.5){vec3 s=q-normalize(vec3(.75,.55,-.36));s.z*=2.1;float e=length(s);col=mix(col,${glsl(P.rost3, 1.21)},1.-smoothstep(.13,.21,e));col=mix(col,${glsl(P.rost4, 1.2)},(1.-smoothstep(.04,.11,e))*.7);}
 }else if(wet){col=z.rgb*(.72+.4*fbm(q*5.));}
 else{col*=1.+tone*.75;col=mix(col,mix(col,vec3(1.),.25),clamp(tone,0.,1.));if(uFeat.x>0.){col=dent(col,q*5.,uFeat.x);col=dent(col,q*17.+9.,uFeat.x*.8);col=dent(col,q*44.+4.,uFeat.x*.55);}
  col*=mix(.82,1.04,smoothstep(.12,.55,form(q)));} // Verdeckung: Senken liegen im Schatten ihrer Ränder
 if(uFeat.y>0.){float r=abs(fbm(q*4.+21.)-.5)*2.,r2=abs(fbm(q*9.+41.)-.5)*2.;col=mix(col,uC2,clamp((1.-smoothstep(.012,.05,r))+.7*(1.-smoothstep(.01,.06,r2)),0.,1.)*uFeat.y);}
 if(uFeat2.y<1.5){float e=abs(lat)+(t-.5)*.16;col=mix(col,${glsl(P.stahl5, 1.11)},smoothstep(uFeat2.y-.02,uFeat2.y+.02,e));}
 if(uFeat2.x>0.){float w=fbm(vec3(q.xy*1.7,lat*4.2));float k=clamp(.5+(w-.5)*1.7+.18*sin(lat*11.+w*6.),0.,1.);vec3 h=k<.5?mix(uC1*.8,uC1,k*2.):mix(uC1,uC0,k*2.-1.);col=mix(col,h,uFeat2.x);}
 gl_FragColor=vec4(clamp(col,0.,1.),1.-(uFeat.w>0.?cloudAt(q,uFeat.w):0.));}`;
/** Relief: in RGB das Gefälle in Raumachsen (0,5 ist eben), in A die Höhe */
const RELIEF = `${FACE}
void main(){vec3 q=faceDir(),a=normalize(cross(q,abs(q.z)<.9?vec3(0.,0.,1.):vec3(1.,0.,0.))),b=cross(q,a);float h=form(q),e=.0045;vec3 g=(a*(form(normalize(q+a*e))-h)+b*(form(normalize(q+b*e))-h))/e;gl_FragColor=vec4(clamp(g*.045+.5,0.,1.),h);}`;

/**
 * Rechnet die Würfeltexturen. Bis zu vier Körper bleiben auf der Grafikkarte. get() liefert sofort etwas Brauchbares:
 * was da ist, sonst eine kleine Fassung. Die große entsteht danach Seite für Seite, damit kein Bild stockt.
 */
export class Worlds {
  constructor(renderer, bin, anisotropy) { this.renderer = renderer; this.bin = bin; this.anisotropy = anisotropy; this.maps = new Map(); this.jobs = []; this.keep = () => false; this.scene = new Scene(); this.cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new Mesh(bin.add(new PlaneGeometry(2, 2)), null); this.quad.frustumCulled = false; this.scene.add(this.quad); }
  target(w) { return this.bin.add(new WebGLCubeRenderTarget(w, { depthBuffer: false, generateMipmaps: false, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: this.anisotropy })); }
  zone(b) {
    const N = 1024, d = new Uint8Array(N * 4), a = new Vector3(), c = new Vector3(), l = new Vector3(); for (let i = 0; i < N; i++) {
      let wet = false; if (b.zones) { const [z1, z2, k] = zoneMix(b, (i + 0.5) / N * TAU - Math.PI), h0 = z1.h0 * k + z2.h0 * (1 - k); wet = !!b.liquid && h0 < -150; if (wet) hex(b.liquid.col[h0 < -600 ? 1 : 0], c); else { hex(z1.col[1], a); hex(z2.col[1], c).lerp(a, k); hex(z1.col[0], l); c.multiplyScalar(0.7).addScaledVector(l, 0.3); } } else hex(b.col[1], c);
      d[i * 4] = c.x * 255; d[i * 4 + 1] = c.y * 255; d[i * 4 + 2] = c.z * 255; d[i * 4 + 3] = wet ? 128 : 255;
    }
    const t = new DataTexture(d, N, 1); t.minFilter = t.magFilter = LinearFilter; t.wrapS = RepeatWrapping; t.needsUpdate = true; return t;
  }
  start(b, w) {
    const zone = this.zone(b), [f1, f2] = FEAT[b.id], u = { uFace: { value: 0 }, uSeed: { value: seedOf(b) }, uFeat: { value: new Vector4(...f1) }, uFeat2: { value: new Vector4(...f2) }, uC0: { value: hex(b.col[0], new Vector3()) }, uC1: { value: hex(b.col[1], new Vector3()) }, uC2: { value: hex(b.col[2], new Vector3()) }, uZone: { value: zone } }, oct = octaves(b), mat = (fragmentShader) => new ShaderMaterial({ defines: { OCT: oct }, vertexShader: CUBE_VS, fragmentShader, uniforms: u, depthTest: false, depthWrite: false });
    const color = this.target(w), relief = this.target(w / 2), job = { id: b.id, w, u, zone, step: 0, color, relief, parts: [[color, mat(COLOR)], [relief, mat(RELIEF)]] }; this.jobs.push(job); return job;
  }
  /** Eine Würfelseite rechnen. Mipmaps entstehen erst mit der letzten. */
  step(job) {
    const [rt, m] = job.parts[Math.floor(job.step / 6)], face = job.step % 6, R = this.renderer, old = R.getRenderTarget(); job.u.uFace.value = face; this.quad.material = m; rt.texture.generateMipmaps = face === 5; R.setRenderTarget(rt, face); R.render(this.scene, this.cam); R.setRenderTarget(old); if (++job.step < 12) return;
    this.jobs.splice(this.jobs.indexOf(job), 1); this.drop(job.id); this.maps.set(job.id, { w: job.w, color: job.color, relief: job.relief }); this.scrap(job);
    for (const k of this.maps.keys()) { if (this.maps.size <= 4) break; if (k !== job.id && !this.keep(k)) this.drop(k); }
  }
  scrap(job) { job.zone.dispose(); for (const p of job.parts) p[1].dispose(); }
  drop(id) { const e = this.maps.get(id); if (e) { this.bin.free(e.color); this.bin.free(e.relief); this.maps.delete(id); } }
  get(b, w) {
    const e = this.maps.get(b.id); if (e) { this.maps.delete(b.id); this.maps.set(b.id, e); if (e.w < w && !this.jobs.some((j) => j.id === b.id && j.w >= w)) this.start(b, w); return e; }
    let job = this.jobs.find((j) => j.id === b.id && j.w <= 512); job ??= this.start(b, Math.min(w, 512)); while (job.step < 12) this.step(job); return this.get(b, w);
  }
  /** Je Bild höchstens eine Seite. all: Rückstand sofort abarbeiten, etwa beim Aufbau. */
  update(all) { do { if (this.jobs[0]) this.step(this.jobs[0]); } while (all && this.jobs.length); }
  dispose() { for (const j of this.jobs) this.scrap(j); this.jobs.length = 0; }
}
export const seedOf = (b) => { let s = 0; for (const k of b.id) s = (s * 31 + k.charCodeAt(0)) % 997; return s; };
/** Raue, verkraterte Welten tragen mehr Oktaven als glatte und dunstige */
export const octaves = (b) => (!b.terr ? 6 : FEAT[b.id][0][0] > 0.3 ? 7 : 6);

/** Kugel aus einem unterteilten Ikosaeder. Jede Richtung kommt genau einmal vor, Nachbarflächen teilen sich die Ecke. */
export function icosphere(detail) {
  const g = new IcosahedronGeometry(1, 0), p = g.attributes.position, n = detail + 1, pos = [], index = [], seen = new Map(), v = new Vector3(), A = new Vector3(), B = new Vector3(), C = new Vector3(), key = (x) => Math.round((x + 1) * 5e4);
  const at = (i, j) => { v.copy(A).multiplyScalar(n - i - j).addScaledVector(B, i).addScaledVector(C, j).normalize(); const k = (key(v.x) * 1e5 + key(v.y)) * 1e5 + key(v.z); let q = seen.get(k); if (q === undefined) { q = pos.length / 3; pos.push(v.x, v.y, v.z); seen.set(k, q); } return q; };
  for (let f = 0; f < 20; f++) { A.fromBufferAttribute(p, f * 3); B.fromBufferAttribute(p, f * 3 + 1); C.fromBufferAttribute(p, f * 3 + 2); for (let j = 0; j < n; j++) for (let i = 0; i < n - j; i++) { index.push(at(i, j), at(i + 1, j), at(i, j + 1)); if (i + j < n - 1) index.push(at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); } }
  g.dispose(); const o = new BufferGeometry(); o.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); o.setIndex(index); return o;
}

/** Gerechnet wird in den Achsen des Spiels, das Auge steht im Ursprung. uPos: Mittelpunkt, uSize: Radius. */
const HEAD = 'uniform vec3 uPos,uSun,uRim,uSky;uniform vec2 uSpin;uniform float uSize,uCloudy,uVeil,uAtm,uAmp,uWet,uNight,uShell,uWarm;';
const GROUND_VS = `${HEAD}uniform samplerCube uForm;varying vec3 vQ,vP;void main(){vQ=position;vec3 p=position*(1.+uAmp*textureLod(uForm,position,0.).a);vP=uPos+uSize*p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const GROUND = `${HEAD}uniform float uSeed;uniform samplerCube uSurf,uForm;varying vec3 vQ,vP;
#define OCT 4
${NOISE}
vec3 spun(vec3 n){return vec3(n.x*uSpin.x+n.y*uSpin.y,n.y*uSpin.x-n.x*uSpin.y,n.z);}
void main(){vec3 n=normalize(vQ),D=normalize(vP);vec4 s=textureCube(uSurf,n);vec3 al=s.rgb*s.rgb,g=(textureCube(uForm,n).rgb-.5)*2.;float nd=dot(n,uSun),sea=uWet*step(s.r*1.25,s.b),nr=dot(normalize(n-g*${PLANET.schraeg.toFixed(2)}),uSun);
 float lit=smoothstep(-.10,.06,nd)*max(nr*.92+.08,0.);vec3 warm=mix(${glsl(P.rost4, 1.64, true)},${glsl(P.creme, 1.07, true)},smoothstep(-.02,.32,nd));if(uAtm<=0.){lit=max(nr,0.)*smoothstep(-.04,.04,nd);warm=${glsl(P.creme, 1.08, true)};}warm=mix(vec3(1.12),warm,uWarm);
 vec3 col=al*mix(1.,.42,sea)*(lit*warm*1.5+(uAtm>0.?${glsl(P.stahl2, 0.106, true)}:${glsl(P.see6, 0.13, true)})*(1.-smoothstep(-.05,.15,nd)));float cl=uCloudy>0.?1.-textureCube(uSurf,spun(n)).a:0.;
 if(sea>0.){float h=max(dot(n,normalize(uSun-D)),0.);col+=warm*(pow(h,220.)*1.6+pow(h,26.)*.16)*(1.-cl)*smoothstep(-.02,.1,nd);}
 if(uCloudy>0.){col*=1.-(1.-textureCube(uSurf,spun(normalize(n+uSun*.006))).a)*.45*smoothstep(0.,.3,nd);if(uShell<.5)col=mix(col,${glsl(P.stahl5, 1.03, true)}*lit*warm*1.15,smoothstep(.12,.86,cl));}
 if(uNight>0.&&nd<.1&&sea<.5){float w=smoothstep(.52,.70,fbm(n*17.))*smoothstep(.62,.80,vn(n*230.))+smoothstep(.60,.78,fbm(n*17.))*.10;col+=${glsl(P.gold3, 1.1, true)}*w*1.2*(1.-smoothstep(-.10,.06,nd))*(1.-cl);}
 float mu=max(0.,-dot(n,D));if(uAtm>0.){vec3 hz=mix(uRim*uRim,uSky*uSky*1.4,.45)*mix(vec3(1.),mix(${glsl(P.rost4, 1.64, true)},vec3(1.),smoothstep(-.12,.22,nd)),uWarm);col=mix(col,hz*mix(.015,1.,smoothstep(-.22,.25,nd)),clamp(pow(1.-mu,6.)*.72,0.,1.));}
 // Aus der Ferne bleibt die Nachtseite als Scheibe erkennbar
 float far=1.-uWarm;col+=far*(.012+uRim*uRim*pow(1.-mu,3.2)*(uAtm>0.?.14+.5*smoothstep(-.25,.5,nd):.03+.2*smoothstep(-.25,.5,nd)));
 gl_FragColor=vec4(col,uVeil);}`;
/** centroid: Am Rand der Schale würden die Werte sonst über das Dreieck hinaus geschätzt, das gab einzelne helle Punkte */
export const SHELL_VS = `${HEAD}centroid varying vec3 vQ,vP;void main(){vQ=position;vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
/** Wolken als eigene Schale: Rauschen aus der Richtung im Objekt, sie dreht sich langsam über dem Boden */
const CLOUDS = `${HEAD}uniform float uSeed,uMuch;centroid varying vec3 vQ;
#define OCT 6
${NOISE}${CLOUD}
void main(){vec3 q=normalize(vQ),n=vec3(q.x*uSpin.x-q.y*uSpin.y,q.y*uSpin.x+q.x*uSpin.y,q.z);float c=cloudAt(q,uMuch);if(c<.02)discard;float nd=dot(n,uSun),c1=cloudAt(normalize(q+vec3(uSun.x*uSpin.x+uSun.y*uSpin.y,uSun.y*uSpin.x-uSun.x*uSpin.y,uSun.z)*.02),uMuch);
 float lit=smoothstep(-.10,.06,nd)*max(nd*.92+.08,0.);vec3 warm=mix(${glsl(P.rost4, 1.64, true)},${glsl(P.creme, 1.07, true)},smoothstep(-.02,.32,nd));warm=mix(vec3(1.12),warm,uWarm);gl_FragColor=vec4(${glsl(P.stahl5, 1.03, true)}*lit*warm*1.15*clamp(1.+(c-c1)*.9,.55,1.25),smoothstep(.12,.86,c)*uVeil);}`;
/** Luftsaum nach Fresnel: nur ein schmaler Streifen über dem Rand, auf der Tagseite */
export const AIR = `${HEAD}centroid varying vec3 vQ,vP;void main(){vec3 n=normalize(vQ),D=normalize(uPos+uSize*${PLANET.saum}*n);float mu=max(dot(n,D),0.),k=clamp(mu/${Math.sqrt(1 - PLANET.saum ** -2).toFixed(4)},0.,1.),nd=dot(normalize(n-D*mu),uSun);
 gl_FragColor=vec4(mix(uSky*uSky*1.7,uRim*uRim*1.5,k)*k*k*k*.62*smoothstep(-.24,.22,nd)*uVeil,1.);}`;
/**
 * Luft und Nacht für fertige Modelle aus Blender, eingesetzt vor #include <opaque_fragment>: Dunst zum Rand hin, schwacher Schein der Nachtseite,
 * auf der Erde Stadtlichter. Dieselben Zeilen wie in GROUND, weil beides vom Blick und vom Sonnenstand abhängt und sich nicht backen lässt.
 */
export const LUFT_KOPF = `uniform vec3 uPos,uSun,uRim,uSky;uniform float uAtm,uSeed;varying vec3 vOrt;
#define OCT 4
${NOISE}`;
export const LUFT = (nacht) => `{vec3 n=normalize(vOrt-uPos),D=normalize(vOrt);float nd=dot(n,uSun),mu=max(0.,-dot(n,D));
 ${nacht ? `if(nd<.1&&roughnessFactor>.6){float w=smoothstep(.52,.70,fbm(n*17.))*smoothstep(.62,.80,vn(n*230.))+smoothstep(.60,.78,fbm(n*17.))*.10;outgoingLight+=${glsl(P.gold3, 1.1, true)}*w*1.2*(1.-smoothstep(-.10,.06,nd));}` : ''}
 outgoingLight+=diffuseColor.rgb*(uAtm>0.?${glsl(P.stahl2, 0.106, true)}:${glsl(P.see6, 0.13, true)})*(1.-smoothstep(-.05,.15,nd));
 if(uAtm>0.){vec3 hz=mix(uRim*uRim,uSky*uSky*1.4,.45);outgoingLight=mix(outgoingLight,hz*mix(.015,1.,smoothstep(-.22,.25,nd)),clamp(pow(1.-mu,6.)*.72,0.,1.));}
 outgoingLight+=.012+uRim*uRim*pow(1.-mu,3.2)*(uAtm>0.?.14+.5*smoothstep(-.25,.5,nd):.03+.2*smoothstep(-.25,.5,nd));}
`;
/** Ring: beschienen je nach Sonnenstand, mit dem Schatten des Planeten */
const RING_VS = 'varying vec3 vR;varying float vK;uniform mat3 uTurn;void main(){vR=uTurn*position;vK=length(position.xy);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const RING = `varying vec3 vR;varying float vK;uniform sampler2D uMap;uniform vec3 uSun,uTint;uniform mat3 uTurn;uniform float uVeil;
void main(){vec4 t=texture2D(uMap,vec2(vK-1.25,.5));float b=dot(vR,uSun),d=length(vR-uSun*b),sh=b<0.?smoothstep(.97,1.03,d):1.;gl_FragColor=vec4(t.rgb*uTint*(.06+.94*sh)*(.55+.45*smoothstep(0.,.5,abs(dot(uTurn[2],uSun)))),t.a*uVeil);}`;

// ---------- Fertige Welten aus Blender ----------
const UV_VS = `${HEAD}varying vec3 vQ,vP;varying vec2 vU;void main(){vU=uv;vQ=position;vP=uPos+uSize*position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
/** Normale aus der Normalkarte. Die Achsen der Karte ergeben sich aus den Ableitungen, wie in Three.js. */
const NORMAL = `uniform sampler2D uMap,uNorm,uRau;uniform float uTief;varying vec2 vU;
vec3 relief(vec3 n){if(uTief<.5)return n;vec3 t=texture2D(uNorm,vU).xyz*2.-1.,a=dFdx(vQ),b=dFdy(vQ);vec2 s=dFdx(vU),q=dFdy(vU);vec3 b1=cross(b,n),a1=cross(n,a),T=b1*s.x+a1*q.x,B=b1*s.y+a1*q.y;float d=max(dot(T,T),dot(B,B)),k=d==0.?0.:inversesqrt(d);return normalize(T*k*t.x-B*k*t.y+n*t.z);}`;
/** Derselbe Boden wie GROUND, nur kommen Farbe, Relief und Wasser aus den gebackenen Karten. Die Wolken liegen als Schale darüber. */
const GROUND_M = GROUND.replace('void main(){', `${NORMAL}\nvoid main(){`).replace('vec4 s=textureCube(uSurf,n);vec3 al=s.rgb*s.rgb,g=(textureCube(uForm,n).rgb-.5)*2.;', 'vec3 al=texture2D(uMap,vU).rgb;').replace('mix(1.,.42,sea)', '1.').replace('sea=uWet*step(s.r*1.25,s.b),nr=dot(normalize(n-g*' + PLANET.schraeg.toFixed(2) + '),uSun)', 'sea=uWet*step(texture2D(uRau,vU).g,.6),nr=dot(relief(n),uSun)').replace('float cl=uCloudy>0.?1.-textureCube(uSurf,spun(n)).a:0.;', 'float cl=0.;').replace(/ if\(uCloudy>0\.\)\{col\*=[^\n]*\n/, '');
const CLOUDS_M = `${HEAD}varying vec3 vQ,vP;${NORMAL}
void main(){vec4 t=texture2D(uMap,vU);if(t.a<.01)discard;vec3 q=normalize(vQ),r=relief(q),n=vec3(q.x*uSpin.x-q.y*uSpin.y,q.y*uSpin.x+q.x*uSpin.y,q.z),m=vec3(r.x*uSpin.x-r.y*uSpin.y,r.y*uSpin.x+r.x*uSpin.y,r.z);float nd=dot(n,uSun);
 float lit=smoothstep(-.10,.06,nd)*max(dot(m,uSun)*.92+.08,0.);vec3 warm=mix(${glsl(P.rost4, 1.64, true)},${glsl(P.creme, 1.07, true)},smoothstep(-.02,.32,nd));warm=mix(vec3(1.12),warm,uWarm);gl_FragColor=vec4(t.rgb*lit*warm*1.15,t.a*uVeil);}`;
const RING_M = `${HEAD}uniform sampler2D uMap;uniform vec3 uAchse;varying vec3 vQ,vP;varying vec2 vU;
void main(){vec4 t=texture2D(uMap,vU);float b=dot(vQ,uSun),d=length(vQ-uSun*b),sh=b<0.?smoothstep(.97,1.03,d):1.;gl_FragColor=vec4(t.rgb*(.06+.94*sh)*(.55+.45*smoothstep(0.,.5,abs(dot(uAchse,uSun)))),t.a*uVeil);}`;
/** Ab diesem halben Sehwinkel lohnt das Modell. Darunter ist ein Planet nur ein paar Bildpunkte groß. */
const LOHNT = 0.02, WELTEN = 3;
/** Holt Modelle für die Planeten vor dem Fenster und behält höchstens drei */
export class Weltmodelle {
  constructor(models) { this.models = models; this.da = new Map(); this.fort = new Set(); this.planets = []; }
  bitte(p) {
    const id = p.id, w = this.da.get(id); if (w) { this.da.delete(id); this.da.set(id, w); p.modellieren(w); return; } if (this.fort.has(id)) return; this.fort.add(id);
    this.models.welt(id).then((q) => { this.fort.delete(id); this.da.set(id, q); for (const [k, e] of this.da) { if (this.da.size <= WELTEN) break; if (this.planets.some((o) => o.id === k)) continue; this.da.delete(k); e.frei(); } }).catch(() => { /* bleibt gesperrt, die gerechnete Welt genügt */ });
  }
}

/** Gemeinsame Netze für alle Planeten: drei Stufen und der Ring */
export class PlanetParts {
  constructor(bin, anisotropy) {
    this.bin = bin; this.levels = PLANET.stufen.map((d) => bin.add(icosphere(d))); this.ring = bin.add(new RingGeometry(1.25, 2.25, 144, 1)); const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1024; c.height = 4;
    for (let i = 0; i < 1024; i++) { const k = i / 1024, a = k > 0.55 && k < 0.61 ? 0.04 : (0.35 + 0.6 * hash2(i >> 4, 3)) * (0.86 + 0.14 * hash2(i, 5)) * smooth(0, 0.08, k) * smooth(1, 0.94, k); x.fillStyle = al(P.sand5, a); x.fillRect(i, 0, 1, 4); } this.bands = bin.add(new CanvasTexture(c)); this.bands.colorSpace = SRGBColorSpace; this.bands.anisotropy = anisotropy;
  }
}
/**
 * Ein Planet vor dem Fenster. Er hat stets denselben Radius PLANET.radius und steht so weit weg, wie sein Sehwinkel es verlangt.
 * Darum wählt THREE.LOD die Stufe nach der Entfernung, wie in jeder anderen Szene.
 */
export class Planet {
  constructor(parts, worlds, order, source = null) {
    const { bin } = parts, v = () => ({ value: new Vector3() }), f = (x = 0) => ({ value: x }), R = PLANET.radius; this.worlds = worlds; this.id = null; this.root = new Group(); this.root.visible = false; this.root.scale.setScalar(R);
    this.u = { uPos: v(), uSun: v(), uRim: v(), uSky: v(), uSpin: { value: new Vector2(1, 0) }, uSize: f(R), uCloudy: f(), uVeil: f(1), uAtm: f(), uAmp: f(), uWet: f(), uNight: f(), uWarm: f(), uSeed: f(), uMuch: f(), uSurf: { value: null }, uForm: { value: null } };
    const mat = (vertexShader, fragmentShader, o, extra) => bin.add(new ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...this.u, ...extra }, transparent: true, ...o })), add = (g, m, o, parent) => { const q = new Mesh(g, m); q.renderOrder = o; if (!g.boundingSphere) { g.computeBoundingSphere(); g.boundingSphere.radius *= 1.05; } /* Berge ragen über die Kugel hinaus */ parent.add(q); return q; }, lod = this.lod = new LOD(); lod.autoUpdate = false; this.root.add(lod);
    const plain = mat(GROUND_VS, GROUND, {}, { uShell: f(0) }), hero = new Group(), G = parts.levels; this.hero = add(G[0], mat(GROUND_VS, GROUND, {}, { uShell: f(1) }), order, hero); this.clouds = add(G[1], mat(SHELL_VS, CLOUDS, { depthWrite: false }), order + 0.2, hero); this.clouds.scale.setScalar(1 + PLANET.wolken);
    lod.addLevel(hero, 0, 0.06); PLANET.ab.forEach((a, i) => { const l = new Group(); add(G[i + 1], plain, order, l); lod.addLevel(l, R / Math.sin(a), 0.06); });
    this.air = add(G[1], mat(SHELL_VS, AIR, { side: BackSide, blending: AdditiveBlending, depthWrite: false }, { uShell: f(0) }), order + 0.3, this.root); this.air.scale.setScalar(PLANET.saum);
    this.ring = add(parts.ring, mat(RING_VS, RING, { side: DoubleSide, depthWrite: false }, { uMap: { value: parts.bands }, uTint: { value: hex(P.sand4, new Vector3()) }, uTurn: { value: null } }), order + 0.4, this.root); this.ring.rotation.set(1.15, 0.35, 0); this.ring.updateMatrix(); const e = this.ring.matrix.elements, turn = this.ring.material.uniforms.uTurn; turn.value = [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10]]; const t = this.ring.material.uniforms.uTint.value; t.multiply(t);
    this.parts = parts; this.source = source; source?.planets.push(this); this.modell = null; this.boden = [this.hero, ...lod.levels.slice(1).map((l) => l.object.children[0])]; this.wie = [...this.boden, this.clouds, this.ring].map((m) => [m, m.geometry, m.material, m.parent]);
    if (source) { const tex = () => ({ uMap: { value: null }, uNorm: { value: null }, uRau: { value: null }, uTief: { value: 0 } }); // Gasriesen haben keine Normalkarte, uTief schaltet das Relief ab
      this.neu = { boden: mat(UV_VS, GROUND_M, {}, { uShell: f(1), ...tex() }), wolken: mat(UV_VS, CLOUDS_M, { depthWrite: false }, tex()), ring: mat(UV_VS, RING_M, { side: DoubleSide, depthWrite: false }, { ...tex(), uAchse: { value: new Vector3(e[8], e[9], e[10]) } }) }; }
  }
  /** Fertige Welt einsetzen oder mit null zurück zu den gerechneten Netzen */
  modellieren(w) {
    this.modell = w; if (!w) { for (const [m, g, s, p] of this.wie) { m.geometry = g; m.material = s; p.add(m); } this.clouds.scale.setScalar(1 + PLANET.wolken); this.ring.rotation.set(1.15, 0.35, 0); return; }
    const setze = (m, q, s) => { m.geometry = q.geo; m.material = s; const u = s.uniforms; u.uMap.value = q.map; u.uNorm.value = q.normal; u.uTief.value = q.normal ? 1 : 0; u.uRau.value = q.rau; }; this.boden.forEach((m, i) => setze(m, w.stufen[i], this.neu.boden));
    if (w.wolken) { setze(this.clouds, w.wolken, this.neu.wolken); this.clouds.scale.setScalar(1); this.root.add(this.clouds); } if (w.ring) { setze(this.ring, w.ring, this.neu.ring); this.ring.rotation.set(0, 0, 0); }
  }
  /** Körper wechseln. w: Kantenlänge der Weltkarte. halo: eigener Luftsaum, beim nahen Körper zeichnet ihn die Himmelskuppel. */
  set(b, w, halo) {
    const u = this.u, [f] = FEAT[b.id]; if (this.modell) this.modellieren(null); this.b = b; this.w = w; this.id = b.id; hex(b.atmo ? b.atmo.haze : b.col[0], u.uRim.value); hex(b.atmo ? b.atmo.sky[0] : P.see1, u.uSky.value); u.uAtm.value = b.atmo ? b.atmo.h / b.R : 0; u.uCloudy.value = f[3] ? 1 : 0; u.uMuch.value = f[3]; u.uAmp.value = b.terr ? PLANET.relief : 0; u.uWet.value = b.liquid ? 1 : 0; u.uNight.value = b.id === 'erde' ? 1 : 0; u.uSeed.value = seedOf(b); this.clouds.visible = !!f[3]; this.hero.material.uniforms.uShell.value = f[3] ? 1 : 0; this.air.visible = halo && !!b.atmo; u.uWarm.value = halo ? 0 : 1; // aus der Ferne steht das Sonnenlicht ungefärbt
    this.ring.visible = !!b.rings;
  }
  /** dir: Richtung in Spielachsen, a: halber Sehwinkel, sun: Richtung zur Sonne, cam: Kamera für die Wahl der Stufe */
  place(dir, a, sun, veil, turn, cam) {
    const u = this.u, d = PLANET.radius / Math.sin(a); if (this.source && !this.modell && veil > 0.004 && a > LOHNT) this.source.bitte(this); if (!this.modell) { const e = this.worlds.get(this.b, this.w); u.uSurf.value = e.color.texture; u.uForm.value = e.relief.texture; } this.root.visible = veil > 0.004; this.root.position.copy(dir).multiplyScalar(d); u.uPos.value.copy(this.root.position); u.uSun.value.copy(sun); u.uVeil.value = veil; u.uSpin.value.set(Math.cos(turn), Math.sin(turn)); this.clouds.rotation.z = turn;
    // Beim Heranzoomen zählt, wie groß der Planet im Bild steht
    if (this.root.visible) { this.root.updateWorldMatrix(true, false); this.lod.updateWorldMatrix(false, false); this.lod.update({ matrixWorld: cam.matrixWorld, zoom: Math.tan(35 * Math.PI / 180) / Math.tan(cam.fov * Math.PI / 360) }); }
  }
}
