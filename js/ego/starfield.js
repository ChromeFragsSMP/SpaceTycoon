// Alles vor dem Fenster: Sterne in drei Tiefen, Nebel und Milchstraße, Sonne mit Lichthof,
// der Himmelskörper, bei dem man ist, und ferne Planeten.
//
// Die Gruppe `space` steht in den Achsen des Spiels: x und y sind die Bahnebene, z ragt heraus. Gedreht wird nur diese
// Gruppe, das Cockpit bleibt stehen. Der nahe Himmelskörper wird je Bildpunkt berechnet (Strahl gegen Kugel), darum stimmt
// der Horizont vom Boden bis in den fernen Weltraum ohne Kanten.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { P, PLANET, al, glsl } from '../core/tokens.js';
import {
  AddEquation, AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CanvasTexture, ClampToEdgeWrapping, Color, CustomBlending, DstAlphaFactor, Group, LinearFilter, Mesh,
  OrthographicCamera, PlaneGeometry, Points, PointsMaterial, RepeatWrapping, Scene, ShaderMaterial, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector2, Vector3, Vector4, WebGLRenderTarget, OneFactor, ZeroFactor,
} from './vendor/three.js';
import { NOISE, Planet, PlanetParts, Weltmodelle, Worlds, hex } from './planet.js';
import { FEAT } from '../render/skygl.js';
import { BODIES, BODY_LIST, bodyAbs, biomeAt, isWater } from '../data/bodies.js';
import { clamp, lerp, smooth, rng, hash2 } from '../core/util.js';

const FAR_PLANETS = 2, R_DOME = 1500;
/** Sonne und Planeten liegen ein wenig neben der Bahnebene, sonst reihte sich alles auf einer Linie auf. */
const SUN_TILT = 0.42;
/** Ferne Körper werden vergrößert gezeigt, wie durch ein Teleobjektiv. Im Maßstab wären es Punkte. */
export const apparent = (R, dist) => { const a = Math.asin(clamp(R / Math.max(dist, R * 1.0001), 0, 0.99999)); return a < 0.0004 ? 0 : clamp(a * 7, 0.022, Math.max(0.1, a)); };

const FULL = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const DIR = `vec3 dirOf(vec2 uv){float l=(uv.x-.5)*6.2831853,b=(uv.y-.5)*3.14159265;return vec3(cos(l)*cos(b),sin(l)*cos(b),sin(b));}`;

/** Nebel und Milchstraße als FBM-Rauschen, einmal in eine Rundumtextur gerechnet */
const NEBULA = `varying vec2 vUv;uniform float uSeed;
#define OCT 7
${NOISE}${DIR}
void main(){vec3 d=dirOf(vUv);
 vec3 w=vec3(fbm(d*1.7+3.),fbm(d*1.7+11.),fbm(d*1.7+23.))-.5;vec3 q=d+w*.9;
 vec3 pole=normalize(vec3(.46,-.38,.80));float g=dot(d,pole)+(fbm(d*2.2+40.)-.5)*.20;
 float band=exp(-g*g*13.),core=exp(-g*g*70.);
 float dust=smoothstep(.44,.66,fbm(q*3.1+vec3(7.)))*exp(-g*g*42.);
 float stars=fbm(d*7.+w*1.4);float bulge=pow(max(dot(d,normalize(vec3(-.42,.62,.53))),0.),9.);
 vec3 c=${glsl(P.see1, 1, true)}+${glsl(P.see2, 0.9, true)}*fbm(d*1.3);
 c+=band*(${glsl(P.see5, 0.099, true)}*(.3+1.1*stars)+${glsl(P.haut5, 0.066, true)}*core*stars);
 c+=bulge*band*${glsl(P.rost5, 0.3, true)}*(.4+stars);
 c*=1.25;float n1=pow(smoothstep(.46,.86,fbm(q*2.1+vec3(1.,9.,4.))),1.5);float f1=pow(1.-abs(fbm(q*4.6+2.)*2.-1.),4.);
 float n2=pow(smoothstep(.48,.88,fbm(q*1.8+vec3(19.,3.,8.))),1.6);float n3=pow(smoothstep(.52,.86,fbm(q*2.7+vec3(5.,29.,13.))),1.8);
 c+=n1*(.30+1.5*f1)*${glsl(P.petrol4, 0.42, true)};c+=n2*(.25+.7*f1)*${glsl(P.rost3, 0.5, true)};c+=n3*(.4+f1)*${glsl(P.gold2, 0.52, true)};
 c+=pow(max(dot(d,normalize(vec3(.72,.35,-.28))),0.),42.)*(.25+f1*1.8)*${glsl(P.see4, 0.45, true)};
 c*=1.-dust*.88;gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),1.);}`;

const DOME_VS = 'varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const DOME = `varying vec3 vDir;uniform vec3 uO,uSun,uSkyA,uSkyB,uHaze,uLand;uniform float uC,uEye,uAtm,uDens,uTime,uSeed,uNight,uCloudy,uHills,uHillR,uPlasma,uSpace,uDetail,uWet,uCrat,uDry,uBump,uFull;uniform vec2 uSpin;uniform sampler2D uNeb;uniform samplerCube uSurf,uForm;
#define OCT 4
${NOISE}
vec2 uvOf(vec3 n){return vec2(atan(n.y,n.x)/6.2831853+.5,asin(clamp(n.z,-1.,1.))/3.14159265+.5);}
vec3 spun(vec3 n){return vec3(n.x*uSpin.x+n.y*uSpin.y,n.y*uSpin.x-n.x*uSpin.y,n.z);} // Wolken ziehen über den Boden
// Kraterfeld als Höhe: je Zelle einer, Mulde mit Wall. Acht Nachbarzellen genügen, weil keiner über seine Zelle hinausragt.
float pits(vec3 p){vec3 i=floor(p-.5);float s=0.;for(int x=0;x<2;x++)for(int y=0;y<2;y++)for(int z=0;z<2;z++){vec3 g=i+vec3(float(x),float(y),float(z));float k=h3(g);if(k>.7)continue;vec3 o=fract(k*vec3(173.3,311.7,471.1));float r=.13+.24*o.x*o.y+.06*o.z,d=length(p-g-.5-(o-.5)*.36)/r;if(d<1.7)s+=r*(min(d*d-1.,0.)+.5*exp(-(d-1.05)*(d-1.05)*16.));}return s;}
/** Wie viel heller ein Hang durch seine Neigung zur Sonne wird */
float slope(vec3 n,vec3 st,float f,float a){return (pits(n*f)-pits(n*f+st*.09))*a*uCrat;}
void main(){vec3 D=normalize(vDir),up=normalize(uO);float b=dot(uO,D),disc=b*b-uC,sunUp=dot(up,uSun),day=smoothstep(-.18,.22,sunUp),sinE=dot(D,up),pix=length(fwidth(D))*.7+1e-6;
 // Anteil des Bodens an diesem Bildpunkt: am Rand ein weicher Übergang statt Treppenstufen
 float ang=b<0.?-disc/((sqrt(max(uC+1.-b*b,0.))+1.)*max(-b,1e-5)):9.,gnd=clamp(.5-ang/pix,0.,1.),cover=0.;vec3 col=vec3(0.),ground=vec3(0.);
 if(gnd>0.&&(uFull<1.||gnd<1.)){ // steht das Netz schon ganz davor, genügt der Rand
  float t=-b-sqrt(max(disc,0.));vec3 n=normalize(uO+D*t);vec4 s=textureCube(uSurf,n);float dry=uDry*(1.-smoothstep(.003,.018,t));vec3 al=mix(s.rgb*s.rgb,uLand*uLand,dry);float cl=uCloudy>0.?1.-textureCube(uSurf,spun(n)).a:0.;
  // Nahaufnahme: zusätzliche Oktaven, die mit der Entfernung verschwinden
  float d1=1.-smoothstep(.02,.35,t),d2=(1.-smoothstep(.0006,.012,t))*uDetail;if(d1>0.)al*=1.+(fbm(n*180.)-.5)*1.1*d1;
  float nd=dot(n,uSun),rel=0.;vec3 st=uSun-n*nd;if(uBump>0.)rel-=dot(textureCube(uForm,n).rgb-.5,st)*2.*uBump/max(nd,.2)*smoothstep(.004,.06,t)*(1.-dry);
  if(d2>0.){float a0=fbm(n*5200.),a1=fbm(n*5200.+st*.45);al*=1.+(a0-.5)*.6*d2;rel+=(a0-a1)*2.2*d2;}
  float d3=(1.-smoothstep(.0002,.003,t))*uDetail;if(d3>0.){float a0=fbm(n*41000.),a1=fbm(n*41000.+st*.45);al*=1.+(a0-.5)*.5*d3;rel+=(a0-a1)*1.8*d3;}
  if(uCrat>0.){float k=(1.-smoothstep(.08,.6,t))*uDetail;if(k>0.)rel+=slope(n,st,230.,9.*k);k=(1.-smoothstep(.02,.12,t))*uDetail;if(k>0.)rel+=slope(n,st,1100.,10.*k);k=(1.-smoothstep(.002,.022,t))*uDetail;if(k>0.)rel+=slope(n,st,4300.,10.*k);}
  float lit=smoothstep(-.10,.06,nd)*max(nd*.92+.08,0.);vec3 warm=mix(${glsl(P.rost4, 1.64, true)},${glsl(P.creme, 1.07, true)},smoothstep(-.02,.32,nd));if(uAtm<=0.){lit=max(nd,0.);warm=${glsl(P.creme, 1.08, true)};}lit*=clamp(1.+rel,.12,2.2);
  float sea=uWet*step(s.r*1.25,s.b)*(1.-dry),wet=sea*(1.-cl);vec3 base=al*mix(1.,.42,sea);col=base*(lit*warm*1.5+(uAtm>0.?${glsl(P.stahl2, 0.106, true)}:${glsl(P.see6, 0.13, true)}*(1.+rel*.5))*(1.-smoothstep(-.05,.15,nd)));
  if(wet>0.){vec3 hv=normalize(uSun-D);float sp=pow(max(dot(n,hv),0.),220.)*1.6+pow(max(dot(n,hv),0.),26.)*.16;col+=warm*sp*wet*smoothstep(-.02,.1,nd);}
  if(uCloudy>0.){vec4 sh=textureCube(uSurf,spun(normalize(n+uSun*.006)));col*=1.-(1.-sh.a)*.45*uCloudy*smoothstep(0.,.3,nd);float c2=smoothstep(.12,.86,cl+(fbm(n*62.)-.5)*.75*step(.02,cl)+(fbm(n*340.)-.5)*.35*step(.02,cl)*d1);col=mix(col,${glsl(P.stahl5, 1.03, true)}*lit*warm*1.15,clamp(c2,0.,1.)*mix(1.,.0,uDens*smoothstep(.0,.6,uDens)));}
  if(uNight>0.&&nd<.1&&uWet*step(s.r*1.25,s.b)<.5){float w=smoothstep(.52,.70,fbm(n*17.))*smoothstep(.62,.80,vn(n*230.));w+=smoothstep(.60,.78,fbm(n*17.))*.10;col+=${glsl(P.gold3, 1.1, true)}*w*1.2*(1.-smoothstep(-.10,.06,nd))*(1.-cl);}
  if(uAtm>0.){float mu=max(0.,-dot(n,D)),rim=pow(1.-mu,6.),lum=smoothstep(-.22,.25,nd);float f=1.-exp(-t*uDens*7.);vec3 hz=mix(uHaze*uHaze,uSkyA*uSkyA*1.4,.45)*mix(${glsl(P.rost4, 1.64, true)},vec3(1.),smoothstep(-.12,.22,nd));col=mix(col,hz*mix(.015,1.,lum),clamp(max(f,rim*.72),0.,1.));}
  ground=col;col=vec3(0.);
 }
 if(gnd<1.){
  vec3 nb=texture2D(uNeb,uvOf(D)).rgb;nb*=nb;col+=nb*(.35+nb*1.1)*uSpace;
  if(uAtm>0.){
   float el=max(sqrt(max(0.,uC+1.-b*b))-1.,0.);if(b>0.)el=uEye-1.;vec3 tp=normalize(uO+D*max(0.,-b));float nd=dot(tp,uSun),dl=smoothstep(-.24,.22,nd);
   // Leuchtender Saum: unten weißlich, darüber blau, am Rand der Nacht rot. Nachts bleibt ein grüner Hauch.
   float g=exp(-el/(uAtm*.075)),g2=exp(-el/(uAtm*.24));vec3 gc=mix(uSkyA*uSkyA*1.7,uHaze*uHaze*1.5,g)*mix(${glsl(P.rost4, 2.2, true)},vec3(1.),smoothstep(-.10,.20,nd));col+=gc*(g*.62+g2*.5)*dl*(b<0.?1.:.0)*(1.-uDens);
   float ag=exp(-(el-uAtm*.55)*(el-uAtm*.55)/(uAtm*uAtm*.01));col+=${glsl(P.petrol5, 0.32, true)}*ag*.16*(1.-dl)*(b<0.?1.:0.);
   // In der Lufthülle: Himmel mit Dämmerung und Wolken
   if(uDens>.002){float h=clamp(sinE,0.,1.);vec3 sk=mix(uSkyB*uSkyB,uSkyA*uSkyA,pow(h,.5));float toSun=max(0.,dot(normalize(D-up*sinE+1e-4),normalize(uSun-up*sunUp+1e-4)));
    float dk=exp(-abs(sunUp)*6.)*(1.-h*.7)*(.35+.65*toSun);vec3 dusk=mix(${glsl(P.rost4, 1.7, true)},${glsl(P.see4, 0.9, true)},smoothstep(.05,.6,h));sk=mix(sk,dusk,clamp(dk,0.,1.)*.9);sk=mix(vec3(dot(sk,vec3(.3,.59,.11))),sk,1.35)*mix(.006,.62,day);sk+=${glsl(P.sand5, 1.03, true)}*pow(max(dot(D,uSun),0.),24.)*.35*day;
    if(uCloudy>0.&&sinE>.015){vec2 p=(D-up*sinE).xy/(sinE+.1);float z=(D-up*sinE).z/(sinE+.1);vec3 cq=vec3(p*1.5+uTime*.004,z*1.5);float k=smoothstep(.50,.72,fbm(cq+3.)*.72+.28*fbm(cq*3.7));sk=mix(sk,mix(${glsl(P.see5, 0.034, true)},mix(${glsl(P.stahl5, 0.87, true)},dusk,clamp(dk,0.,1.)*.6),day),k*.85*smoothstep(.015,.16,sinE)*smoothstep(.35,.95,uDens));}
    col=mix(col,sk,clamp(uDens*1.05,0.,1.)*mix(.55,1.,day));}
  }
 }
 // Hügelketten stehen hinter dem Horizont, nie davor. Von vorn nach hinten, bis der Bildpunkt gedeckt ist.
 if(uHills>0.&&gnd<1.&&sinE<.24){vec3 f=normalize(D-up*sinE),tg=cross(up,f);float az=atan(f.z,dot(f,normalize(cross(up,vec3(0.,0.,1.))))),e=max(asin(clamp(sinE,-1.,1.))+atan(sqrt(uC)),0.);vec2 r=vec2(cos(az),sin(az));vec3 sum=vec3(0.);
  vec4 s=textureLod(uSurf,normalize(up+f*.03),2.);vec3 land=uWet*step(s.r*1.25,s.b)>.5?uLand*uLand:s.rgb*s.rgb;
  for(int i=0;i<3;i++){float fi=float(i),am=uHills*(.50+.42*fi);vec2 q=r*(3.2+fi*2.6);float top=am*(fbm(vec3(q,fi*7.+uHillR))*1.75-.42+(fbm(vec3(q*7.,fi*5.+uHillR))-.5)*.34);
   float a=clamp((top-e)/pix+.5,0.,1.)*(1.-cover);if(a<=0.)continue;
   // Hangneigung aus Rauschen in Bogenmaß: waagerecht und senkrecht gleich fein, darum keine Schlieren
   float F=46.-9.*fi;vec3 c=vec3(r*F,e*F*1.5+fi*9.+uHillR);float h0=fbm(c),hx=fbm(c+vec3(-r.y,r.x,0.)*.35),hy=fbm(c+vec3(0.,0.,.35));vec3 N=normalize(up*.62-f*.72+tg*(h0-hx)*2.8+up*(h0-hy)*2.2);float nl=max(dot(N,uSun),0.)*smoothstep(-.06,.05,sunUp);
   vec3 hc=land*(.82+.36*h0)*(nl*mix(${glsl(P.rost5, 1.15, true)},${glsl(P.creme, 1.07, true)},uAtm>0.?smoothstep(0.,.32,sunUp):1.)*1.5+(uAtm>0.?${glsl(P.see6, 0.61, true)}*mix(.012,1.,day):${glsl(P.see6, 0.13, true)}));
   vec3 fog=mix(uHaze*uHaze,uSkyB*uSkyB,.6)*mix(.008,.55,day);if(uAtm>0.)hc=mix(hc,fog,clamp(.12+.20*fi,0.,.85)*uDens);sum+=hc*a;cover+=a;if(cover>.99)break;}
  col=col*(1.-cover)+sum;}
 col=mix(col,ground,gnd);
 if(uPlasma>0.){float k=fbm(vec3(D.xy*5.,D.z*5.-uTime*3.));col+=${glsl(P.rost4, 3.0, true)}*uPlasma*(.25+k*k*1.8);}
 gl_FragColor=vec4(col,(1.-gnd)*(1.-cover));}`; // Alpha ist die Himmelsmaske: Sterne und Sonne leuchten nur, wo sie 1 ist

const STAR_COLORS = [[P.see5, 0.16], [P.see6, 0.24], [P.creme, 0.26], [P.creme, 0.16], [P.haut5, 0.12], [P.rost5, 0.06]];
/** Additiv, aber nur auf freiem Himmel: Die Kuppel legt im Alpha ab, wo Boden und Berge sind. */
const SKY_ONLY = { transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: DstAlphaFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor };
/** Ändert eine Zeile in einem Shader von Three.js. Fehlt sie nach einem Versionswechsel, soll das auffallen statt still zu verpuffen. */
export const patch = (code, from, to) => { if (!code.includes(from)) throw new Error('Shaderzeile fehlt: ' + from); return code.replace(from, to); };
const skyOnly = (s) => { s.fragmentShader = patch(s.fragmentShader, '#include <fog_fragment>', '#include <fog_fragment>\n gl_FragColor.rgb *= gl_FragColor.a;'); };
const dot = (size, stops) => { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); for (const [p, a] of stops) g.addColorStop(p, a); x.fillStyle = g; x.fillRect(0, 0, size, size); return c; };

export class Starfield {
  constructor(renderer, bin, { rich = true, anisotropy = 4, models = null } = {}) {
    this.models = models;
    this.renderer = renderer; this.anisotropy = anisotropy; this.bin = bin; this.rich = rich; this.space = new Group(); this.time = { value: 0 }; this.layers = []; this.color = new Color(); this.v = new Vector3(); this.w = new Vector3(); this.q = { x: 0, y: 0 }; this.sun = new Vector3(0, 0, 1); this.mainId = null; this.slots = []; this.drift = new Vector3(); this.plasma = 0;
    this.block = { value: new Vector4(0, -1, 0, 2) }; // Richtung zum nahen Körper und Kosinus seines Sehwinkels: Dahinter leuchtet kein Stern
  }
  tex(canvas) { const t = this.bin.add(new CanvasTexture(canvas)); t.colorSpace = SRGBColorSpace; t.anisotropy = this.anisotropy; return t; }

  build() { this.buildStars(); this.buildBaker(); this.worlds = this.bin.add(new Worlds(this.renderer, this.bin, this.anisotropy)); this.worlds.keep = (id) => id === this.mainId || this.slots.some((s) => s.id === id); this.nebula = this.bake(NEBULA, { uSeed: { value: 4 } }, this.rich ? 2048 : 1024); this.buildDome(); this.buildSun(); this.buildPlanets(); return this.space; }

  // ---------- Sterne ----------
  buildStars() {
    const soft = this.tex(dot(64, [[0, al(P.creme, 1)], [0.16, al(P.creme, 0.85)], [0.4, al(P.creme, 0.22)], [1, al(P.creme, 0)]])), k = this.rich ? 1 : 0.55, pole = new Vector3(0.46, -0.38, 0.8).normalize(), d = new Vector3(), col = new Color(), r = rng(2024);
    // Je weiter vorn eine Schicht liegt, desto weniger, größer und beweglicher sind ihre Sterne
    for (const [n, radius, size, bright, move] of [[11000, 1300, 4.2, 1.2, 0.02], [3000, 1050, 5.4, 2.2, 0.05], [460, 860, 8.6, 5, 0.11]]) {
      const count = Math.round(n * k), pos = new Float32Array(count * 3), rgb = new Float32Array(count * 3), fx = new Float32Array(count * 2);
      for (let i = 0; i < count; i++) {
        do { d.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); } while (d.lengthSq() > 1 || d.lengthSq() < 0.01); d.normalize(); if (r() < 0.5) d.addScaledVector(pole, -d.dot(pole) * (0.72 + 0.28 * r())).normalize(); // die Hälfte drängt sich ins Band der Milchstraße
        d.toArray(pos, i * 3); for (let j = 0; j < 3; j++) pos[i * 3 + j] *= radius; let p = r(), c = STAR_COLORS[0][0]; for (const [h, w] of STAR_COLORS) { c = h; if ((p -= w) < 0) break; } const m = bright * (0.25 + 1.5 * r() ** 5 + 0.35 * r()); col.set(c).multiplyScalar(m).toArray(rgb, i * 3); fx[i * 2] = 0.55 + 0.9 * r() ** 3; fx[i * 2 + 1] = 0.6 + r() * 3.4;
      }
      const g = this.bin.add(new BufferGeometry()); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('color', new BufferAttribute(rgb, 3)); g.setAttribute('aFx', new BufferAttribute(fx, 2));
      const m = this.bin.add(new PointsMaterial({ size, map: soft, vertexColors: true, sizeAttenuation: true, ...SKY_ONLY }));
      m.onBeforeCompile = (s) => {
        skyOnly(s);
        s.uniforms.uTime = this.time; s.uniforms.uBlock = this.block; s.vertexShader = 'attribute vec2 aFx;uniform float uTime;uniform vec4 uBlock;\n' + patch(patch(s.vertexShader, 'gl_PointSize = size;', 'gl_PointSize = size * aFx.x * (1. + .30 * sin(uTime * aFx.y + aFx.y * 97.));'), '#include <fog_vertex>', '#include <fog_vertex>\n if (dot(normalize(position), uBlock.xyz) > uBlock.w) gl_Position = vec4(2., 2., 2., 1.);');
      };
      const p = new Points(g, m); p.frustumCulled = false; p.renderOrder = 6; this.space.add(p); this.layers.push({ p, m, move });
    }
  }

  // ---------- Texturen rechnen ----------
  buildBaker() { this.bakeScene = new Scene(); this.bakeCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new Mesh(this.bin.add(new PlaneGeometry(2, 2)), null); this.quad.frustumCulled = false; this.bakeScene.add(this.quad); }
  bake(fragmentShader, uniforms, w) {
    const rt = this.bin.add(new WebGLRenderTarget(w, w / 2, { depthBuffer: false, generateMipmaps: false, minFilter: LinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: ClampToEdgeWrapping, anisotropy: this.anisotropy }));
    const m = new ShaderMaterial({ vertexShader: FULL, fragmentShader, uniforms, depthTest: false, depthWrite: false }), old = this.renderer.getRenderTarget(); this.quad.material = m; this.renderer.setRenderTarget(rt); this.renderer.render(this.bakeScene, this.bakeCam); this.renderer.setRenderTarget(old); m.dispose(); return rt;
  }

  // ---------- Himmelskuppel mit nahem Himmelskörper ----------
  buildDome() {
    const v = () => ({ value: new Vector3() }), f = (x = 0) => ({ value: x }); this.u = { uO: v(), uSun: { value: this.sun }, uSkyA: v(), uSkyB: v(), uHaze: v(), uLand: v(), uC: f(), uEye: f(1), uAtm: f(), uDens: f(), uTime: this.time, uSeed: f(3), uNight: f(), uCloudy: f(), uHills: f(), uHillR: f(), uPlasma: f(), uSpace: f(1), uDetail: f(), uWet: f(), uCrat: f(), uDry: f(), uBump: f(), uFull: f(), uSpin: { value: new Vector2(1, 0) }, uNeb: { value: this.nebula.texture }, uSurf: { value: null }, uForm: { value: null } };
    const m = this.bin.add(new ShaderMaterial({ vertexShader: DOME_VS, fragmentShader: DOME, uniforms: this.u, side: BackSide, depthWrite: false })), dome = new Mesh(this.bin.add(new SphereGeometry(R_DOME, 24, 16)), m); dome.frustumCulled = false; dome.renderOrder = 5; this.space.add(dome); // nach dem Cockpit, damit verdeckte Bildpunkte nichts kosten
  }
  setMain(b) {
    this.mainId = b.id; const u = this.u, a = b.atmo; this.mapSize = this.rich ? 1024 : 512; this.near.set(b, this.mapSize, false); u.uBump.value = b.terr ? PLANET.schraeg : 0; hex(a ? a.sky[0] : P.see1, u.uSkyA.value); hex(a ? a.sky[1] : P.see1, u.uSkyB.value); hex(a ? a.haze : P.see1, u.uHaze.value); u.uAtm.value = a ? a.h / b.R : 0; u.uCloudy.value = FEAT[b.id][0][3] ? 1 : 0; u.uNight.value = b.id === 'erde' ? 1 : 0; u.uWet.value = b.liquid ? 1 : 0; u.uDetail.value = b.terr ? 1 : 0; u.uCrat.value = FEAT[b.id][0][0];
  }

  // ---------- Sonne ----------
  buildSun() {
    const spr = (canvas, size, color, o = {}) => { const s = new Sprite(this.bin.add(new SpriteMaterial({ map: this.tex(canvas), color, transparent: true, depthWrite: false, blending: AdditiveBlending, ...o }))); s.scale.setScalar(size); s.renderOrder = 7; return s; };
    const disc = dot(128, [[0, P.creme], [0.42, P.creme], [0.5, al(P.gold5, 0.55)], [0.75, al(P.gold4, 0.12)], [1, al(P.gold3, 0)]]), halo = dot(256, [[0, al(P.gold5, 0.75)], [0.08, al(P.gold4, 0.34)], [0.3, al(P.gold3, 0.1)], [1, al(P.rot4, 0)]]);
    this.sunSprites = [spr(disc, 62, new Color(P.gold5).multiplyScalar(7)), spr(halo, 620, new Color(P.gold4).multiplyScalar(0.75))]; for (const s of this.sunSprites) { Object.assign(s.material, SKY_ONLY); s.material.onBeforeCompile = skyOnly; this.space.add(s); }
  }

  // ---------- Ferne Planeten ----------
  buildPlanets() {
    const parts = new PlanetParts(this.bin, this.anisotropy), source = this.models ? new Weltmodelle(this.models) : null, planet = (order) => { const p = new Planet(parts, this.worlds, order, source); this.space.add(p.root); return p; }; this.near = planet(8); this.near.lod.name = 'nah'; for (let i = 0; i < FAR_PLANETS; i++) this.slots.push(planet(8));
  }
  /** Die zwei auffälligsten Nachbarn: das Reiseziel zuerst, dann was am größten erscheint */
  chooseFar(s) {
    let a = null, b = null, A = -1, B = -1; for (const k of BODY_LIST) { if (k === s.body || k.star) continue; bodyAbs(k, s.ut, this.q); const d = Math.hypot(this.q.x - s.abs.x, this.q.y - s.abs.y), w = k === s.target.body ? 9 : (k.R / d) * (k.par === s.body || k === s.body.par || k.par === s.body.par && !k.par.star ? 4 : 1); if (k !== s.target.body && !apparent(k.R, d) && !s.body.star && k.par?.star) continue; if (w > A) { b = a; B = A; a = k; A = w; } else if (w > B) { b = k; B = w; } }
    for (let i = 0; i < FAR_PLANETS; i++) { const k = i ? b : a, e = this.slots[i]; if (!k) { e.root.visible = false; e.id = null; continue; } if (e.id !== k.id) e.set(k, 512, true); }
  }

  /**
   * Je Bild. `pos` ist der Ort des Schiffs über dem nahen Körper als geglättete Richtung und Höhe, `drift` die Kamerabewegung.
   */
  update(dt, s, view, cam) {
    this.time.value += dt; this.turn = (this.turn ?? 0) + dt * PLANET.drehung; this.worlds.update(); const u = this.u, b = s.body; if (this.mainId !== b.id) this.setMain(b); if ((this.farT = (this.farT ?? 1) + dt) > 1.5) { this.farT = 0; this.chooseFar(s); }
    const h = Math.max(view.height, 9) / b.R, eye = 1 + h; u.uO.value.set(view.up.x * eye, view.up.y * eye, 0); u.uEye.value = eye; u.uC.value = h * (2 + h); u.uDens.value = s.air;
    const l = Math.hypot(s.abs.x, s.abs.y) || 1; this.sun.set(-s.abs.x / l, -s.abs.y / l, SUN_TILT).normalize(); const sunUp = this.sun.x * view.up.x + this.sun.y * view.up.y, day = smooth(-0.18, 0.22, sunUp);
    u.uHills.value = b.terr ? lerp(0.075, 0, smooth(150, 5200, view.height)) : 0; if (u.uHills.value) { const c = biomeAt(b, Math.atan2(view.up.y, view.up.x))?.col[1] ?? b.col[1]; hex(c, u.uLand.value); const dry = b.liquid && !isWater(b, Math.atan2(view.up.y, view.up.x)) ? smooth(0, 0.03, u.uHills.value) : 0; u.uDry.value += (dry - u.uDry.value) * (s.landed ? 1 : Math.min(1, dt * 1.5)); // die Weltkarte ist gröber als die Küste, ein Startplatz an Land soll nicht im Wasser stehen
      u.uHillR.value = Math.round(Math.atan2(view.up.y, view.up.x) * 60); }
    this.plasma += (smooth(0.35, 0.95, s.hot) - this.plasma) * Math.min(1, dt * 3); u.uPlasma.value = this.plasma * 0.8; const veil = s.air * lerp(0.35, 1, day); u.uSpace.value = 1 - veil; const seen = Math.asin(clamp(1 / eye, 0, 1)); this.block.value.set(-view.up.x, -view.up.y, 0, Math.cos(seen));
    for (const y of this.layers) { y.m.opacity = clamp(1 - veil * 1.15, 0, 1); y.p.visible = y.m.opacity > 0.01; y.p.position.copy(view.drift).multiplyScalar(-y.move * 60); }
    // Sonne: verschwindet hinter dem Horizont, wird in der Luft rötlich
    const dip = Math.acos(clamp(1 / eye, 0, 1)), alt = Math.asin(clamp(sunUp, -1, 1)) + dip, open = smooth(-0.02, 0.025, alt) * (b.id === 'venus' || b.id === 'titan' ? 1 - s.air * 0.96 : 1), size = clamp((7.48e9 / l) ** 0.6, 0.3, 1.7); this.sunOpen = open; this.sunWarm = s.air * smooth(0.5, 0, Math.max(0, sunUp)); for (let i = 0; i < 2; i++) { const q = this.sunSprites[i]; q.position.copy(this.sun).multiplyScalar(1000); q.visible = open > 0.01; q.material.opacity = open; q.scale.setScalar([62, 620][i] * (i ? 0.6 + 0.4 * size : size)); }
    // Der nahe Körper: am Boden rechnet ihn die Kuppel je Bildpunkt, aus der Ferne steht er als Netz mit Relief davor
    const w = this.worlds.get(b, this.mapSize); u.uSurf.value = w.color.texture; u.uForm.value = w.relief.texture; u.uSpin.value.set(Math.cos(this.turn), Math.sin(this.turn)); const mesh = b.star || seen < 0.002 ? 0 : smooth(...PLANET.naehe, h); u.uFull.value = mesh; if (mesh) this.near.place(this.v.copy(view.up).negate(), seen, this.sun, mesh, this.turn, cam); else this.near.root.visible = false;
    for (const e of this.slots) {
      if (!e.id) continue; const k = BODIES[e.id]; bodyAbs(k, s.ut, this.q); const dx = this.q.x - s.abs.x, dy = this.q.y - s.abs.y, d = Math.hypot(dx, dy), a = apparent(k.R, d); if (!a) { e.root.visible = false; continue; } const z = (hash2(k.a % 1e5, 3) - 0.5) * 0.34 * Math.min(1, d / (k.R * 12)); this.v.set(dx / d, dy / d, z).normalize(); const low = this.v.x * -view.up.x + this.v.y * -view.up.y > Math.cos(seen);
      const free = u.uHills.value / 0.075, rise = Math.asin(clamp(this.v.x * view.up.x + this.v.y * view.up.y, -1, 1)) + dip - a, m = Math.hypot(this.q.x, this.q.y) || 1; this.w.set(-this.q.x / m, -this.q.y / m, SUN_TILT).normalize(); e.place(this.v, a, this.w, low ? 0 : (1 - veil * 0.72) * lerp(1, smooth(0.05, 0.15, rise), free), this.turn, cam); // hinter Bergen verschwinden sie
    }
  }
}
