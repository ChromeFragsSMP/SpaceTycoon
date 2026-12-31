// Werkstoffe: Jedes Bauteil bekommt Karten für Farbe, Wölbung, Metall und Rauheit. Ein kleiner Shader legt Kratzer, Schmutz
// und Abplatzer darauf und beleuchtet das Ganze physikalisch (GGX). Das Ergebnis wird als Bild gemerkt, darum kostet es
// im laufenden Bild fast nichts: Neu gerechnet wird nur, wenn sich Licht oder Lage spürbar ändern.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { P, glsl } from '../core/tokens.js';
import { TAU } from '../core/util.js';

const VS = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
const NOISE = `
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.15+vn(p*8.3+1.9)*.08;}`;
const PART = `precision highp float;varying vec2 v;uniform sampler2D uA,uG,uM;uniform vec2 uCells,uPx,uUp;uniform vec3 uL;uniform float uSeed,uAir,uQ,uWear,uEcht;
${NOISE}
// Feine Kratzer: kurze Striche in zufälliger Lage, je Schicht eine Hauptrichtung
float scratch(vec2 p,float an,float f,float s){float c=cos(an),n=sin(an);vec2 q=vec2(c*p.x+n*p.y,-n*p.x+c*p.y)*vec2(f,f*.16);q.x+=sin(q.y*2.7+s)*.12;vec2 i=floor(q),g=fract(q);float r=h2(i+s);if(r<.9)return 0.;
 float w=.035+.05*h2(i+s+3.),d=abs(g.x-.25-.5*h2(i+s+9.)),aa=f/uQ;return (1.-smoothstep(w*.4,w+aa,d))*smoothstep(0.,.25,g.y)*smoothstep(1.,.6,g.y)*(.35+.65*h2(i+s+5.));}
float marks(vec2 p){return clamp(scratch(p,.35,3.1,uSeed)+scratch(p,-.9,4.3,uSeed+11.)+scratch(p,1.45,2.3,uSeed+23.)*.8,0.,1.);}
float lum(vec2 u){vec4 t=texture2D(uA,u);return dot(t.rgb,vec3(.3,.59,.11))+(1.-t.a)*.35;}
float bump(vec2 p){return fbm(p*1.3+uSeed)*.034+vn(p*11.+uSeed)*.004-marks(p)*.0045;}
vec3 sky(vec2 d,float ro){float e=dot(d,uUp),w=.06+ro*.75;vec3 hi=mix(${glsl(P.see4, 1.47, true)},${glsl(P.see6, 1.16, true)},exp(-max(e,0.)*2.6)),lo=${glsl(P.gold5, 0.2, true)};vec3 day=mix(lo,hi,smoothstep(-w,w,e));
 vec3 spc=mix(${glsl(P.see5, 0.185, true)},${glsl(P.see5, 0.032, true)},smoothstep(-w-.3,w,e));return mix(spc,day,uAir);}
void main(){
 vec4 t=texture2D(uA,v);vec2 p=v*uCells;vec2 px=uPx;
 // feine dunkle Kante hält das Bauteil vor hellem Himmel zusammen
 float o=max(max(texture2D(uA,v+vec2(px.x,0.)).a,texture2D(uA,v-vec2(px.x,0.)).a),max(texture2D(uA,v+vec2(0.,px.y)).a,texture2D(uA,v-vec2(0.,px.y)).a));
 if(max(t.a,o)<.01){gl_FragColor=vec4(0.);return;}
 vec3 al=t.a>.01?t.rgb/t.a:${glsl(P.see4, 0.22)};al=al*al;vec4 g=texture2D(uG,v),m=texture2D(uM,v);float met=m.r,ro=m.g,em=m.b;
 float nx=clamp(g.r*2.-1.,-.985,.985)*step(.5,g.b);
 // Schmutz läuft in Bahnen herunter und sammelt sich an Kanten, Lack platzt an den Rändern ab
 float ly=(p.y-1.)/max(1.,uCells.y-2.);float run=smoothstep(.5,.82,vn(vec2(p.x*5.+uSeed,p.y*.55+uSeed)))*smoothstep(.3,.75,fbm(p*vec2(1.2,.5)+uSeed+5.));
 float dirt=clamp(run*.55+smoothstep(.52,.8,fbm(p*1.1+uSeed*1.7))*.4+smoothstep(.72,1.02,1.-ly+.12*vn(p*vec2(4.,1.)))*.45,0.,1.)*uWear;
 float rim=min(p.y-1.,uCells.y-1.-p.y);float chip=(1.-smoothstep(.0,.05,rim-.42*vn(p*3.3+uSeed)*vn(p*9.+3.)))*step(.5,g.b)*(1.-met)*uWear;
 float sc=marks(p)*uWear;
 al=mix(al,al*${glsl(P.papier, 0.63, true)}+${glsl(P.sand5, 0.013, true)},dirt*.62);al=mix(al,${glsl(P.stahl5, 0.39, true)},chip*.75);met=mix(met,.85,chip*.75);
 al=mix(al,mix(al*1.5+.05,${glsl(P.stahl5, 0.6, true)},.35),sc*.5*(1.-met));ro=clamp(ro+dirt*.3+(fbm(p*4.+uSeed)-.5)*.22*(1.-uEcht)-sc*.12,.09,1.);
 // Normale aus Wölbung, Feinrelief, Nähten (aus der Farbe) und gefasten Außenkanten
 float e=.5/uQ+.012;float b0=bump(p);vec2 gr=vec2(bump(p+vec2(e,0.))-b0,bump(p+vec2(0.,e))-b0)/e;
 vec2 q1=px*1.2;vec2 sm=vec2(lum(v+vec2(q1.x,0.))-lum(v-vec2(q1.x,0.)),lum(v+vec2(0.,q1.y))-lum(v-vec2(0.,q1.y)));
 vec2 q2=.075/uCells;vec2 ed=vec2(texture2D(uA,v+vec2(q2.x,0.)).a-texture2D(uA,v-vec2(q2.x,0.)).a,texture2D(uA,v+vec2(0.,q2.y)).a-texture2D(uA,v-vec2(0.,q2.y)).a);
 float hand=1.-uEcht,flat_=1.-step(.5,g.b);vec2 nm=clamp(g.xy*2.-1.,-1.,1.);vec3 n=mix(vec3(nx,0.,sqrt(1.-nx*nx)),vec3(nm,sqrt(max(0.,1.-dot(nm,nm)))),uEcht);n.xy-=gr*vec2(1.,1.)*1.1*uWear;n.xy-=sm*.62*hand;
 // Weite Stufe fürs gleiche Relief: gibt Klappen und Fugen aus der Ferne eine Fase
 vec2 q3=.035/uCells;n.xy-=vec2(lum(v+vec2(q3.x,0.))-lum(v-vec2(q3.x,0.)),lum(v+vec2(0.,q3.y))-lum(v-vec2(0.,q3.y)))*.22*step(1.6,.035*uQ)*hand;n.xy-=ed*(.35+.45*flat_)*hand;n=normalize(vec3(n.xy,max(n.z,.12)));
 vec3 V=vec3(0.,0.,1.),H=normalize(uL+V);float nl=max(dot(n,uL),0.),nv=max(n.z,.08),nh=max(dot(n,H),0.),vh=max(H.z,0.);
 float a=ro*ro,a2=a*a,dd=nh*nh*(a2-1.)+1.,D=min(a2/(3.1416*dd*dd),14.),k=(ro+1.)*(ro+1.)/8.,G=nl/(nl*(1.-k)+k)*nv/(nv*(1.-k)+k);
 vec3 F0=mix(vec3(.045),al,met),F=F0+(1.-F0)*pow(1.-vh,5.),spec=D*G*F/(4.*nv*max(nl,.02));
 vec3 sun=mix(${glsl(P.creme, 4.46, true)},${glsl(P.papier, 4.73, true)},uAir);vec3 col=((1.-F)*(1.-met)*al/3.1416+spec)*sun*nl;
 vec3 amb=sky(n.xy,1.),R=2.*n.z*n-V;vec3 Fe=F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-nv,5.);float ao=1.-.35*smoothstep(.06,.0,rim)*step(.5,g.b);{vec2 q4=.09/uCells;float c0=lum(v),ring=(lum(v+vec2(q4.x,0.))+lum(v-vec2(q4.x,0.))+lum(v+vec2(0.,q4.y))+lum(v-vec2(0.,q4.y)))*.25;ao*=1.-clamp((ring-c0)*.8,0.,.3)*step(.5,t.a);} // Fugen liegen tiefer und bekommen weniger Himmel
 if(uEcht>.5)ao=g.b; // im Modell ist die Verdeckung gebacken

 col+=(al*(1.-met)*amb*.34+sky(R.xy*(.55+.45*length(R.xy)),ro)*Fe*(1.-ro*.45)*.8)*ao;col+=al*.018;col=mix(col,al*1.6,em);
 col=col*(1.+col*.18)/(1.+col*.33);col=sqrt(clamp(col,0.,1.));
 vec4 ink=vec4(.06,.1,.12,1.)*.5*o;gl_FragColor=vec4(clamp(col,0.,1.)*t.a,t.a)+ink*(1.-t.a);
}`;
// Kachelbare Oberfläche als halbdurchsichtige Auflage: Licht und Schatten des Reliefs samt Flecken
const TILE = `precision highp float;varying vec2 v;uniform vec3 uL;uniform float uKind;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p,vec2 n){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 j=mod(i+1.,n);i=mod(i,n);return mix(mix(h2(i),h2(vec2(j.x,i.y)),f.x),mix(h2(vec2(i.x,j.y)),h2(j),f.x),f.y);}
float fb(vec2 p,vec2 n){return vn(p*n,n)*.5+vn(p*n*2.,n*2.)*.27+vn(p*n*4.,n*4.)*.15+vn(p*n*8.,n*8.)*.08;}
float peb(vec2 p,float n){vec2 q=p*n,i=floor(q),f=fract(q);float r=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){vec2 g=vec2(float(x),float(y)),c=mod(i+g,n);vec2 o=.2+.6*vec2(h2(c),h2(c+17.));float s=.12+.34*h2(c+5.)*h2(c+9.);float d=length(g+o-f)/s;r=max(r,sqrt(max(0.,1.-d*d))*s);}return r;}
float H(vec2 p){if(uKind<.5)return fb(p,vec2(9.))*.1+fb(p,vec2(40.))*.025-smoothstep(.035,.0,abs(fb(p+.3,vec2(5.))-.5))*.012;return fb(p,vec2(6.))*.16+peb(p,18.)*.1+peb(p+.37,46.)*.035+fb(p,vec2(48.))*.03;}
void main(){float e=1./512.;vec2 p=vec2(v.x,1.-v.y);float h=H(p);vec2 g=vec2(H(p+vec2(e,0.))-h,H(p+vec2(0.,e))-h)/e;vec3 n=normalize(vec3(-g.x,g.y,1.6));float s=dot(n,uL)-uL.z;
 float o;if(uKind<.5){float run=smoothstep(.5,.85,vn(vec2(p.x*46.,p.y*3.),vec2(46.,3.)))*smoothstep(.35,.7,fb(p,vec2(4.)));float st=smoothstep(.5,.78,fb(p+.6,vec2(3.)));o=s*.75-run*.2-st*.13;}else o=s*1.05-smoothstep(.5,.8,fb(p+.2,vec2(3.)))*.12+smoothstep(.55,.8,fb(p+.7,vec2(4.)))*.07;
 float a=clamp(abs(o),0.,.6);gl_FragColor=vec4((o>0.?${glsl(P.papier, 1.07)}:${glsl(P.rot5, 0.072)})*a,a);}`;

/** Gebrauchsspuren 0 bis 1: genug, damit Lack nach Lack aussieht, zu wenig für Schrott */
const WEAR = 0.32;
let gl, cv = null, prog = null, dead = false, lost = false; // dead: dieser Browser kann es nicht, lost: die Grafikkarte ist nur gerade weg
const compile = (fs) => {
  const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('Werkstoff: ' + gl.getShaderInfoLog(o)); return o; }, p = gl.createProgram();
  gl.attachShader(p, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Werkstoff: ' + gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u };
};
/** Werkbank anwerfen. Liefert false, wenn der Browser kein WebGL hergibt, dann bleibt es bei der einfachen Zeichnung. */
function ready() {
  if (prog) return true; if (dead || lost) return false;
  try {
    if (!cv) {
      cv = document.createElement('canvas'); cv.width = cv.height = 512; gl = cv.getContext('webgl', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true }); if (!gl) throw new Error('kein WebGL');
      cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; prog = null; sets.clear(); }); cv.addEventListener('webglcontextrestored', () => { lost = false; }); // der nächste Aufruf richtet alles neu ein
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    prog = { part: compile(PART), tile: compile(TILE) }; return true;
  } catch (e) { console.warn(e.message); dead = true; prog = null; return false; }
}
export const materials = () => ready();
/** Hat die Grafikkarte die Werkbank gerade hergegeben? Dann lohnt es sich zu warten. */
export const vergriffen = () => lost;
const sets = new Map(); // Karten auf der Grafikkarte
function texture(c, pre) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); return t;
}
const room = (w, h) => { if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); } gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); };
const take = (out, w, h) => { if (out.width !== w || out.height !== h) { out.width = w; out.height = h; } const x = out.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h); return out; };

/** Liegen die Karten eines Teils schon auf der Grafikkarte? */
export const mapped = (key) => sets.has(key);
/** Beleuchtet ein Bauteil. maps() liefert bei Bedarf [Farbe, Wölbung, Werkstoff] als Bilder. L: siehe light(). real: Karten aus einem Modell, dann stehen in der zweiten die Normalen (rot, grün) und die Verdeckung (blau). */
export function relight(key, maps, { w, h, q, seed = 0, real = false }, L, out) {
  if (!ready()) return null; let s = sets.get(key);
  if (!s) { const m = maps(); s = m.map((c, i) => texture(c, !i)); if (sets.size > 160) { const [k, o] = sets.entries().next().value; o.forEach((t) => gl.deleteTexture(t)); sets.delete(k); } } else sets.delete(key); sets.set(key, s);
  room(w, h); const { p, u } = prog.part; gl.useProgram(p); s.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.uniform1i(u.uA, 0); gl.uniform1i(u.uG, 1); gl.uniform1i(u.uM, 2); gl.activeTexture(gl.TEXTURE0);
  gl.uniform2f(u.uCells, w / q, h / q); gl.uniform2f(u.uPx, 1 / w, 1 / h); gl.uniform1f(u.uQ, q); gl.uniform1f(u.uSeed, seed); gl.uniform1f(u.uWear, real ? 0 : WEAR); gl.uniform1f(u.uEcht, real ? 1 : 0); gl.uniform1f(u.uAir, L.air); gl.uniform3f(u.uL, L.l[0], L.l[1], L.l[2]); gl.uniform2f(u.uUp, L.up[0], L.up[1]);
  gl.drawArrays(gl.TRIANGLES, 0, 3); return take(out ?? document.createElement('canvas'), w, h);
}

const N = 96, lights = new Map();
/** Licht im Rahmen eines gekippten Bauteils, auf Stufen gerundet. sun: Sonnenrichtung im Bild (0 rechts, PI/2 oben), a: Neigung im Uhrzeigersinn. */
export function light(sun, a, air, flip = false) {
  const m = (x) => ((Math.round(x / TAU * N) % N) + N) % N, i = m(sun + a), j = m(a), k = air > 0.66 ? 2 : air > 0.2 ? 1 : 0, key = `${i}.${j}.${k}${flip ? 'f' : ''}`; let L = lights.get(key);
  if (!L) { const f = i / N * TAU, g = j / N * TAU, s = flip ? -1 : 1; L = { key, l: [Math.cos(f) * 0.82 * s, Math.sin(f) * 0.82, 0.572], up: [-Math.sin(g) * s, Math.cos(g)], air: k / 2 }; lights.set(key, L); } return L;
}
/** Sonne fürs Material: Am Boden scheint sie nie von unten, nachts steht dort der Mond. */
export const lampAngle = (sun, low) => { if (!low) return sun; const s = Math.sin(sun); return s >= 0.22 ? sun : s < -0.2 ? 2.2 : Math.cos(sun) >= 0 ? 0.22 : Math.PI - 0.22; };
const STUDIO = [light(2.15, 0, 1), light(2.15, 0, 1, true)];
export const studio = (flip) => STUDIO[flip ? 1 : 0];

const tiles = new Map();
/** Kachel 512 x 512 für Wände (0) oder Boden (1), Licht von links nach rechts in fünf Stufen */
export function tile(kind, sun) {
  const k = Math.round(Math.cos(sun) * 2), key = kind + ':' + k; if (tiles.has(key)) return tiles.get(key); if (!ready()) return null;
  room(512, 512); const { p, u } = prog.tile, x = k / 2 * 0.75, y = 0.5, l = Math.hypot(x, y, 0.62); gl.useProgram(p); gl.uniform1f(u.uKind, kind); gl.uniform3f(u.uL, x / l, y / l, 0.62 / l); gl.drawArrays(gl.TRIANGLES, 0, 3);
  const c = take(document.createElement('canvas'), 512, 512); tiles.set(key, c); return c;
}
const pats = new WeakMap();
/** Muster an fester Stelle: Ursprung x/y in Bildpunkten, size = Kantenlänge der Kachel in Bildpunkten */
export function pattern(c, kind, sun, x, y, size) {
  const t = tile(kind, sun); if (!t) return null; let m = pats.get(c); if (!m) pats.set(c, m = new Map()); let p = m.get(t); if (!p) m.set(t, p = c.createPattern(t, 'repeat')); p.setTransform(new DOMMatrix([size / 512, 0, 0, size / 512, x, y])); return p;
}
