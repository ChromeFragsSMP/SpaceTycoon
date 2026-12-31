// Filmdurchgang: setzt Himmel und Zeichnung zusammen und legt Bloom, Lichtstrahlen, nasse Flächen und Farbgebung darüber.
// Alles Teure läuft in einem Viertel der Auflösung. Wird das Bild zäh, schaltet lower() Stufe um Stufe ab, am Ende ganz.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { FILM, grading, rgb } from '../core/tokens.js';
const VS = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
const HEAD = `precision highp float;varying vec2 v;uniform sampler2D uSky,uScene;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
vec4 sc(vec2 p){return texture2D(uScene,vec2(p.x,1.-p.y));}
vec3 both(vec2 p){vec4 s=sc(p);return texture2D(uSky,p).rgb*(1.-s.a)+s.rgb;}`;
// Was leuchtet? Flammen, Lampen, Glanzlichter und die Sonnenscheibe, nicht aber helle Wolken oder weißer Lack
const BRIGHT = `${HEAD}uniform vec2 uPx;uniform float uDay,uAsp;uniform vec3 uSun;
vec3 br(vec2 p){vec4 s=sc(p);vec3 k=texture2D(uSky,p).rgb;float m=max(s.r,max(s.g,s.b)),lo=min(s.r,min(s.g,s.b));float t=mix(.6,.955,uDay);
 float a=smoothstep(t,min(1.,t+.22),m)*mix(1.,.55+.45*smoothstep(.1,.4,m-lo),uDay);
 float d=length((p-uSun.xy)*vec2(uAsp,1.));float q=uSun.z*(1.-s.a)*smoothstep(.2,.0,d)*smoothstep(.72,1.,dot(k,vec3(.333)));return s.rgb*a*1.15+k*q*.8+k*(1.-s.a)*smoothstep(.55,1.,dot(k,vec3(.333)))*(1.-uDay)*.35;}
void main(){gl_FragColor=vec4((br(v+uPx*vec2(-1.,-1.))+br(v+uPx*vec2(1.,-1.))+br(v+uPx*vec2(-1.,1.))+br(v+uPx))*.25,1.);}`;
const DOWN = 'precision highp float;varying vec2 v;uniform sampler2D uT;uniform vec2 uPx;void main(){vec3 c=texture2D(uT,v).rgb*4.;c+=texture2D(uT,v+uPx*vec2(-1.,-1.)).rgb+texture2D(uT,v+uPx*vec2(1.,-1.)).rgb+texture2D(uT,v+uPx*vec2(-1.,1.)).rgb+texture2D(uT,v+uPx).rgb;gl_FragColor=vec4(c/8.,1.);}';
const UP = `precision highp float;varying vec2 v;uniform sampler2D uT,uB;uniform vec2 uPx;uniform float uK;
void main(){vec2 p=uPx;vec3 c=texture2D(uT,v+vec2(-2.*p.x,0.)).rgb+texture2D(uT,v+vec2(2.*p.x,0.)).rgb+texture2D(uT,v+vec2(0.,2.*p.y)).rgb+texture2D(uT,v-vec2(0.,2.*p.y)).rgb;
 c+=2.*(texture2D(uT,v+p).rgb+texture2D(uT,v-p).rgb+texture2D(uT,v+vec2(p.x,-p.y)).rgb+texture2D(uT,v+vec2(-p.x,p.y)).rgb);gl_FragColor=vec4(texture2D(uB,v).rgb*uK+c/12.,1.);}`;
// Volumetrisches Licht: Sonnenstrahlen an Kanten vorbei, dazu Kegel und Schein von Lampen, abgeschattet durch alles, was im Weg steht
const RAYS = `${HEAD}uniform float uAsp,uAir,uTime,uRays;uniform vec3 uSun,uSunC;uniform vec4 uP[3],uD[3];uniform vec3 uC[3];
void main(){vec3 o=vec3(0.);float j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
 if(uSun.z>0.){vec2 d=(uSun.xy-v)/18.;float far=length(d*18.*vec2(uAsp,1.));vec2 p=v+d*j;float w=1.,s=0.;
  for(int i=0;i<18;i++){vec2 q=clamp(p,vec2(.002),vec2(.998));float l=dot(texture2D(uSky,q).rgb,vec3(.333));float n=length((p-uSun.xy)*vec2(uAsp,1.));s+=(1.-sc(q).a)*smoothstep(.45,.95,l)*smoothstep(.5,.03,n)*w;w*=.95;p+=d;}
  o+=uSunC*s/11.*uSun.z*uAir*smoothstep(1.5,.1,far);}
 for(int i=0;i<3;i++){if(uP[i].w<=0.)continue;vec2 q=(v-uP[i].xy)*vec2(uAsp,1.);float r=length(q)/uP[i].z;if(r>=1.)continue;
  float c=uD[i].z<-1.?1.:smoothstep(uD[i].z,uD[i].w,dot(q/max(length(q),1e-4),uD[i].xy));if(c<=0.)continue;
  float t=1.;vec2 st=(v-uP[i].xy)/9.,p=uP[i].xy+st*(1.+j);for(int k=1;k<9;k++){t*=1.-sc(clamp(p,vec2(.002),vec2(.998))).a*.2;p+=st;}
  float fog=.62+.76*vn(v*vec2(uAsp,1.)*7.+vec2(uTime*.05,-uTime*.02))*vn(v*vec2(uAsp,1.)*2.6-uTime*.03);
  o+=uC[i]*uP[i].w*c*t*fog*(1.-r)*(1.-r)/(.35+r*1.6);}
 gl_FragColor=vec4(o,1.);}`;
const MAIN = `${HEAD}uniform sampler2D uBloom,uRay;uniform vec2 uRes,uRPx;uniform float uTime,uBl,uRy,uDay,uCon;uniform vec4 uW[2],uWo[2];uniform vec3 uWc[2];
${grading}
void main(){vec4 s=sc(v);vec3 c=texture2D(uSky,v).rgb*(1.-s.a)+s.rgb;
 // Nasse Flächen: Pfützen spiegeln klar, der feuchte Rest nur verwaschen. Erkannt wird der Belag an seiner Farbe.
 for(int i=0;i<2;i++){vec4 W=uW[i];if(W.z<=0.||v.y>W.x||v.y<W.y)continue;float k=(W.x-v.y)/(W.x-W.y);float tol=mix(.55,1.,uDay);float hit=1.-smoothstep(.17*tol,.33*tol,distance(c,uWc[i]));if(hit<=0.)continue;
  vec2 m=vec2((v.x*uRes.x-uWo[i].x)/uWo[i].y,k*uWo[i].z);float n=vn(m*vec2(.21,.75))*.66+vn(m*vec2(.7,2.1)+5.)*.34;float pud=smoothstep(.45,.56,n)*smoothstep(0.,.07,k)*smoothstep(1.,.93,k);
  vec2 rp=vec2(vn(m*vec2(2.2,5.)+uTime*.35)-.5,vn(m*vec2(1.6,6.)-uTime*.3)-.5)*vec2(.0022,.006);vec2 u=vec2(v.x+rp.x,W.w+(W.w-v.y)*uWo[i].w+rp.y);u=clamp(u,vec2(.002),vec2(.998));
  vec3 clear=both(u),mud=(clear+both(u+vec2(.004,.012))+both(u+vec2(-.004,.024))+both(u+vec2(0.,.04)))*.25;float fr=mix(.24,.74,pud)*W.z*(1.-.3*k);
  vec3 wet=c*mix(.84,.52,pud);c=mix(c,wet+mix(mud,clear,pud)*fr,hit);}
 vec3 b=texture2D(uBloom,v).rgb,r=vec3(0.);if(uRy>0.)r=(texture2D(uRay,v+uRPx).rgb+texture2D(uRay,v-uRPx).rgb+texture2D(uRay,v+vec2(uRPx.x,-uRPx.y)).rgb+texture2D(uRay,v+vec2(-uRPx.x,uRPx.y)).rgb)*.25*uRy;
 c=c*c;c+=b*b*uBl+b*uBl*.12+(r*r*.6+r*.22)*(1.-s.a*.955)+c*r*4.2*s.a;
 // Farbgebung: weiche Filmkurve, dann der gemeinsame Schritt aus tokens.js
 c=max(c,0.);vec3 f=(c*(2.05*c+.2))/(c*(1.86*c+.62)+.12);c=mix(c/(1.+max(c-.8,0.)*.7),f,uCon);c=sqrt(clamp(c,0.,1.));
 gl_FragColor=vec4(grading(c,v),1.);}`;

/** auto: bei zu langen Bildzeiten selbst drosseln. cap: So viel hat das Gerät bisher verkraftet, gilt für alle Räume bis zur nächsten Wahl der Grafik. */
export const tuning = { auto: true, cap: 3 };
/** Stufe je Einstellung: 3 alles, 2 ohne Lichtstrahlen und Nässe, 0 aus */
export const LEVEL = { hoch: 3, mittel: 2, niedrig: 0 };

export class Film {
  /** gl: Kontext des Himmels (oder eigener), out: dessen Leinwand, scene: Zeichnung, die danach nur noch als Vorlage dient */
  constructor(gl, out, scene, level = 3) {
    this.gl = gl; this.out = out; this.scene = scene; this.level = 0; this.slow = 0; level = Math.min(level, tuning.cap); this.t = 0; this.sky = null; if (!gl || !level) return;
    try { this.init(); this.set(level); out.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost(); }); out.addEventListener('webglcontextrestored', () => this.found(gl)); } catch (e) { console.warn('Filmlook aus: ' + e.message); this.gl = null; this.set(0); }
  }
  init() {
    const gl = this.gl, mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }, vs = mk(gl.VERTEX_SHADER, VS);
    const prog = (fs) => { const p = gl.createProgram(); gl.attachShader(p, vs); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, a.name); } return { p, u }; };
    this.P = { bright: prog(BRIGHT), down: prog(DOWN), up: prog(UP), rays: prog(RAYS), main: prog(MAIN) }; this.F = {}; this.vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.sceneTex = this.tex();
  }
  tex() { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); return t; }
  /** Zwischenbild in gewünschter Größe */
  buf(name, w, h) {
    const gl = this.gl; let f = this.F[name]; w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); if (f && f.w === w && f.h === h) return f; if (!f) f = this.F[name] = { t: this.tex(), f: gl.createFramebuffer() }; f.w = w; f.h = h;
    gl.bindTexture(gl.TEXTURE_2D, f.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, f.t, 0); return f;
  }
  get on() { return this.level > 0; }
  set(level) { this.level = this.gl ? level : 0; this.scene.style.opacity = this.on ? '0' : ''; this.slow = 0; if (this.gl && !this.on) this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null); }
  /** Bild zu zäh? Liefert true, wenn hier etwas abgeschaltet werden konnte. */
  lower() { if (!this.on) return false; tuning.cap = this.level === 3 ? 2 : 0; this.set(tuning.cap); return true; }
  /** Bildzeiten beobachten, für Räume ohne eigene Drosselung */
  watch(dt) { if (!tuning.auto || !this.on) return false; if (dt > 0.036 && dt < 0.3) this.slow += Math.min(4, dt / 0.036); else this.slow = Math.max(0, this.slow - 0.4); return this.slow > 40 && this.lower(); }
  lost() { if (this.gl) this.before = this.level; this.gl = null; this.level = 0; this.scene.style.opacity = ''; }
  /** Die Grafikkarte ist wieder da: neu einrichten und weiter wie zuvor */
  found(gl) { this.gl = gl; this.sky = null; try { this.init(); this.set(Math.min(this.before ?? 0, tuning.cap)); } catch (e) { console.warn('Filmlook aus: ' + e.message); this.lost(); } }
  /** Der Himmel zeichnet hierhin statt auf die Leinwand. */
  target(w, h) { const f = this.buf('sky', w, h); this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, f.f); this.gl.viewport(0, 0, f.w, f.h); this.sky = f; }
  pass(name, to, w, h, tex) {
    const gl = this.gl, { p, u } = this.P[name]; gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(0, 0, w, h); gl.useProgram(p); let i = 0; for (const k in tex) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[k]); gl.uniform1i(u[k], i++); } return u;
  }
  /** o: { day 0..1, air 0..1, sun: {x, y, on}, sunCol, lights: [{x, y, r, k, col, dir, cos: [aus, voll]}], wet: [...], shade, lite, con }. Orte in Anteilen des Bilds, y nach oben. */
  draw(dt, o) {
    if (!this.on) return; const gl = this.gl; if (gl.isContextLost()) { this.lost(); return; } this.t += dt; const W = this.scene.width, H = this.scene.height; if (this.out.width !== W || this.out.height !== H) { this.out.width = W; this.out.height = H; }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); if (!this.sky) { const f = this.buf('sky', 2, 2); this.sky = f; }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.sceneTex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.scene); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    const T = { uSky: this.sky.t, uScene: this.sceneTex }, k = 4 * Math.max(1, Math.sqrt(W * H / 2.6e6)), w = W / k, h = H / k, sun = o.sun?.on ? o.sun : { x: 0.5, y: 0.5, on: 0 }, go = () => gl.drawArrays(gl.TRIANGLES, 0, 3); let u;
    const b0 = this.buf('b0', w, h), b1 = this.buf('b1', w / 2, h / 2), b2 = this.buf('b2', w / 4, h / 4), b3 = this.buf('b3', w / 8, h / 8), c2 = this.buf('c2', w / 4, h / 4), c1 = this.buf('c1', w / 2, h / 2), c0 = this.buf('c0', w, h);
    u = this.pass('bright', b0.f, b0.w, b0.h, T); gl.uniform2f(u.uPx, 0.25 / b0.w, 0.25 / b0.h); gl.uniform1f(u.uDay, o.day); gl.uniform1f(u.uAsp, W / H); gl.uniform3f(u.uSun, sun.x, sun.y, sun.on ? 1 : 0); go();
    for (const [a, b] of [[b0, b1], [b1, b2], [b2, b3]]) { u = this.pass('down', b.f, b.w, b.h, { uT: a.t }); gl.uniform2f(u.uPx, 1 / a.w, 1 / a.h); go(); }
    for (const [a, b, c, m] of [[b3, b2, c2, 0.8], [c2, b1, c1, 0.8], [c1, b0, c0, 0.55]]) { u = this.pass('up', c.f, c.w, c.h, { uT: a.t, uB: b.t }); gl.uniform2f(u.uPx, 0.5 / a.w, 0.5 / a.h); gl.uniform1f(u.uK, m); go(); }
    const L = (o.lights ?? []).filter((x) => x.k > 0.01).slice(0, 3), rays = this.level > 2 && (L.length > 0 || sun.on && o.air > 0.05); let ry = null;
    if (rays) {
      ry = this.buf('ray', w * 0.8, h * 0.8); u = this.pass('rays', ry.f, ry.w, ry.h, T); gl.uniform1f(u.uAsp, W / H); gl.uniform1f(u.uAir, o.air); gl.uniform1f(u.uTime, this.t); gl.uniform3f(u.uSun, sun.x, sun.y, sun.on && o.air > 0.05 ? sun.on : 0); gl.uniform3fv(u.uSunC, o.sunCol ?? [1, 0.9, 0.7]);
      const p = new Float32Array(12), d = new Float32Array(12), c = new Float32Array(9); L.forEach((x, i) => { p.set([x.x, x.y, x.r, x.k], i * 4); d.set(x.dir ? [x.dir[0], x.dir[1], x.cos[0], x.cos[1]] : [0, 0, -2, 0], i * 4); c.set(x.col, i * 3); }); gl.uniform4fv(u.uP, p); gl.uniform4fv(u.uD, d); gl.uniform3fv(u.uC, c); go();
    }
    u = this.pass('main', null, W, H, { ...T, uBloom: c0.t, uRay: (ry ?? c0).t }); gl.uniform2f(u.uRes, W, H); gl.uniform2f(u.uRPx, ry ? 1.5 / ry.w : 0, ry ? 1.5 / ry.h : 0); gl.uniform1f(u.uTime, this.t); gl.uniform1f(u.uBl, o.bloom ?? FILM.bloom); gl.uniform1f(u.uRy, rays ? 1 : 0); gl.uniform1f(u.uDay, o.day); gl.uniform1f(u.uCon, o.con ?? 0.62);
    const a = new Float32Array(8), b = new Float32Array(8), c = new Float32Array(6);
    if (this.level > 2) (o.wet ?? []).slice(0, 2).forEach((x, i) => { a.set([x.top, x.bottom, x.k, x.mirror], i * 4); b.set([x.x0, x.scale, x.depth, x.stretch ?? 1], i * 4); c.set(x.col, i * 3); }); gl.uniform4fv(u.uW, a); gl.uniform4fv(u.uWo, b); gl.uniform3fv(u.uWc, c); go(); gl.activeTexture(gl.TEXTURE0);
  }
}
/** Farbe eines Belags, nachdem Nacht und Dämmerung darüberliegen */
export const veil = (hex, ...over) => { let c = rgb(hex); for (const [col, a] of over) { const o = rgb(col); c = c.map((x, i) => x * (1 - a) + o[i] * a); } return c; };
