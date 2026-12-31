// Himmel, Horizont und Planetenkugeln als Shader. Ein Programm für alles: Blick vom Boden, aus der Umlaufbahn
// und als Kugel für Karte und Menüs. Ohne WebGL springt eine schlichte 2D-Fassung ein.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
import { P, al, glsl } from '../core/tokens.js';
import { BODIES, zoneMix, thOf } from '../data/bodies.js';
import { TAU, clamp, lerp, smooth } from '../core/util.js';

const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS = `
precision highp float;
uniform vec2 uRes,uOff;uniform vec3 uSunPx,uHillD;uniform float uF,uEye,uC,uTh,uAtm,uDens,uTime,uSeed,uDisc,uPitch,uHills,uNight,uFar,uDip,uDet,uCl,uSunOn;
uniform vec3 uSun,uSkyA,uSkyB,uHaze,uCloud,uC0,uC1,uC2,uHill;
uniform vec4 uFeat,uFeat2,uBody;uniform sampler2D uZone,uBodyT;
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973)+uSeed*.013);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p,float px){float s=0.,a=.5,n=0.;for(int i=0;i<6;i++){float w=a*(1.-smoothstep(.3,1.2,px));s+=w*vn(p);n+=w;if(px>1.2)break;p=p*2.03+17.1;px*=2.03;a*=.55;}return n>0.?s/n:.5;}
float step4(float x,float n){float y=x*n,f=floor(y);return (f+smoothstep(.36,.64,y-f))/n;}
vec2 crater(vec3 p){vec3 i=floor(p),f=fract(p);float d=9.,r=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(float(x),float(y),float(z));vec3 q=i+g;
 vec3 o=vec3(h3(q),h3(q+7.7),h3(q+15.1));float rr=.16+.34*h3(q+31.)*h3(q+3.);float e=length(g+.2+.6*o-f)/rr;if(e<d){d=e;r=h3(q+51.);}}return vec2(d,r);}
float bowl(vec3 p){float d=crater(p).x;return exp(-(d-.88)*(d-.88)*26.)*.42-(1.-smoothstep(.2,.86,d));}
vec3 surf(vec3 n,float psi,float px,out float wet){
 float lat=n.z;float cs=cos(uTh),sn=sin(uTh);vec3 q=vec3(n.x*cs+n.y*sn,-n.x*sn+n.y*cs,n.z);
 float big=fbm(q*2.6+3.,px*2.6);
 float wob=(big-.5)*uFeat2.z*smoothstep(0.,.22,abs(lat));
 vec4 z=texture2D(uZone,vec2(fract((psi+wob)/6.28318+.5),.5));
 vec3 col=z.rgb;wet=step(z.a,.75);
 float t=fbm(q*9.+11.,px*9.);float fine=fbm(q*70.+5.,px*70.);
 float dt=.5;if(uDet>0.&&px*uDet<1.2)dt=fbm(q*uDet,px*uDet);
 float tone=step4(clamp((t-.5)*1.5+(fine-.5)*.5+(dt-.5)*.55*step(.001,uDet)+.5,0.,1.),4.);
 if(uFeat.z>0.){
  float w=(fbm(vec3(q.xy*2.2,lat*7.),px*7.)-.5);float y=lat*uFeat.z+w*uFeat2.w;
  float b=.5+.5*sin(y*6.28)*.6+.4*sin(y*15.1+1.3)*.5;float k=step4(clamp(b+(t-.5)*.35,0.,1.),5.);
  col=k<.5?mix(uC2*1.15,uC1,k*2.):mix(uC1,uC0,k*2.-1.);wet=0.;
  if(uFeat2.y>1.5){vec3 s=q-normalize(vec3(.75,.55,-.36));s.z*=2.1;float e=length(s);col=mix(col,${glsl(P.rost3, 1.21)},1.-smoothstep(.16,.2,e));col=mix(col,${glsl(P.rost4, 1.2)},(1.-smoothstep(.07,.1,e))*.7);}
 }else{
  vec3 lo=col*.66,hi=mix(col,vec3(1.),.24);
  col=tone<.5?mix(lo,col,tone*2.):mix(col,hi,tone*2.-1.);
  if(wet>.5){float dp=step4(clamp(fbm(q*5.,px*5.)*1.2-.1,0.,1.),4.);col=mix(z.rgb*.72,z.rgb*1.2,dp);}
  if(uFeat.x>0.&&wet<.5){
   vec2 c=crater(q*5.);float a=(1.-smoothstep(.3,1.,px*5.))*uFeat.x;
   col=mix(col,col*(.62+.2*c.y),(1.-smoothstep(.72,.8,c.x))*a);col=mix(col,mix(col,vec3(1.),.35),smoothstep(.74,.82,c.x)*(1.-smoothstep(.95,1.06,c.x))*a);
   float a2=(1.-smoothstep(.3,1.,px*22.))*uFeat.x;if(a2>.01){c=crater(q*22.+9.);col=mix(col,col*.7,(1.-smoothstep(.7,.8,c.x))*a2);col=mix(col,mix(col,vec3(1.),.28),smoothstep(.72,.84,c.x)*(1.-smoothstep(.96,1.1,c.x))*a2);}
  }
  if(uFeat.y>0.){float r=abs(fbm(q*4.+21.,px*4.)-.5)*2.;float r2=abs(fbm(q*9.+41.,px*9.)-.5)*2.;float l=(1.-smoothstep(.012,.035+px*6.,r))+.7*(1.-smoothstep(.01,.04+px*12.,r2));col=mix(col,uC2,clamp(l,0.,1.)*uFeat.y);}
  float ice=uFeat2.y;if(ice<1.5){float e=abs(lat)+(t-.5)*.16;col=mix(col,${glsl(P.stahl5, 1.13)},smoothstep(ice-.01,ice+.015,e));if(e>ice)wet=0.;}
 }
 if(uFeat2.x>0.){float w=fbm(vec3(q.xy*1.7,lat*4.2)+vec3(uTime*.01,0.,0.),px*4.);float k=step4(clamp(.5+(w-.5)*1.7+.18*sin(lat*11.+w*6.),0.,1.),4.);vec3 h=k<.5?mix(uC1*.8,uC1,k*2.):mix(uC1,uC0,k*2.-1.);col=mix(col,h,uFeat2.x);wet=0.;}
 if(uFeat.w>0.){float a=fbm(q*vec3(3.4,3.4,6.)+vec3(uTime*.004,uTime*.002,0.)+61.,px*5.);float b=fbm(q*14.+31.,px*14.);float k=smoothstep(.53,.565,a*.78+b*.22+(uFeat.w-.5)*.25);col=mix(col,uCloud,k*.93);if(k>.3)wet=0.;}
 return col;}
void main(){
 vec2 s=(gl_FragCoord.xy-.5*uRes-uOff)/uF;
 vec3 eye,dir;float cp=cos(uPitch),sp=sin(uPitch);
 if(uDisc>.5){dir=normalize(vec3(s.x,-1.,s.y));}else{dir=vec3(s.x,s.y*cp-sp,cp+s.y*sp);dir=normalize(dir);}
 float b=uEye*dir.y,D=b*b-uC;vec3 col=vec3(0.);float al=1.;
 float sunUp=uSun.y;float day=smoothstep(-.18,.2,sunUp);
 bool hit=D>0.&&b<0.;
 float edge=1.;
 if(hit){
  float t=-b-sqrt(D);vec3 p=vec3(0.,uEye,0.)+dir*t;vec3 n=normalize(p);
  float px=t/uF/max(.12,-dot(n,dir));float psi=uTh+atan(n.x,n.y);float wet;
  col=surf(n,psi,px,wet);
  vec3 L=uSun;float nd=dot(n,L);float rel=0.;
  if(uDisc>.5&&uFeat.z<=0.&&wet<.5&&uFeat2.x<.5){ // Relief der Kugel: Hänge zum Licht sind heller, Kraterwände werfen ihren Schatten
   float cs=cos(uTh),sn=sin(uTh);vec3 q=vec3(n.x*cs+n.y*sn,-n.x*sn+n.y*cs,n.z),T=L-n*nd;T=vec3(T.x*cs+T.y*sn,-T.x*sn+T.y*cs,T.z);
   rel=(fbm(q*9.+11.,px*9.)-fbm((q+T*.03)*9.+11.,px*9.))*1.3+(fbm(q*24.+31.,px*24.)-fbm((q+T*.012)*24.+31.,px*24.))*1.1;
   if(uFeat.x>0.&&px<.12)rel+=(bowl(q*5.)-bowl((q+T*.02)*5.))*.55*uFeat.x;}
  float lit=mix(step4(clamp(nd*1.25+.16,0.,1.),5.),clamp(nd*1.25+.16,0.,1.),uDisc*.5);lit=clamp(lit+rel*smoothstep(-.1,.25,nd),0.,1.12);
  vec3 nc=mix(${glsl(P.see2, 0.82)},uHaze*.2,.35);
  if(uAtm<=0.&&uDisc<.5)nc=${glsl(P.stahl4, 0.4)}; // Nachtseite ohne Luft: Sternenlicht, sonst bliebe Schwarz vor Schwarz
  vec3 lc=uAtm>0.?mix(${glsl(P.rost5, 1.08)},vec3(1.),smoothstep(0.,.35,nd)):vec3(1.);if(uDet>0.){float f=smoothstep(-.08,.22,sunUp);lit=max(lit,f*.86);lc=mix(lc,vec3(1.),f*.8);}
  vec3 base=col;col=base*mix(nc,lc,lit);
  if(wet>.5){vec3 hv=normalize(L-dir);col+=${glsl(P.gold5, 1)}*pow(max(dot(n,hv),0.),90.)*.7*step(0.,nd);}
  if(uNight>.5&&nd<.05&&wet<.5){float cs=cos(uTh),sn=sin(uTh);vec3 q=vec3(n.x*cs+n.y*sn,-n.x*sn+n.y*cs,n.z);float w=smoothstep(.58,.7,fbm(q*16.,px*16.))*smoothstep(.6,.75,vn(q*160.));col+=${glsl(P.gold3, 1.05)}*w*.8*(1.-smoothstep(-.12,.05,nd))*(1.-smoothstep(.002,.02,px));}
  if(uAtm>0.){float f=1.-exp(-t*uDens*uFar);float rim=pow(1.-max(0.,-dot(n,dir)),3.);float lum=smoothstep(-.2,.25,nd);col=mix(col,uHaze*mix(.12,1.,lum),clamp(max(f,rim*.75*(1.-uDens*.92)),0.,1.));}
  if(uAtm<=0.&&uDisc<.5){float saum=pow(1.-max(0.,-dot(n,dir)),5.);col+=${glsl(P.stahl5, 0.28)}*saum*(1.-smoothstep(-.1,.2,nd));}
  if(uDisc>.5){edge=smoothstep(0.,1.,sqrt(D)*uF/2.2/ max(.0001,1.));float r=sqrt(max(0.,1.-D/ (uEye*uEye-uC)));col*=1.;}
 }
 if(!hit){
  float lum=0.;
  // Sterne
  if(uDisc<.5){vec3 g=dir*180.;vec3 c=floor(g);float r=h3(c);if(r>.972){vec3 o=vec3(h3(c+3.),h3(c+5.),h3(c+9.));float d=length(fract(g)-.2-.6*o);float m=(r-.972)/.028;m*=m;float tw=.8+.2*sin(uTime*2.+r*900.);col+=mix(${glsl(P.see6)},${glsl(P.gold5)},o.x)*(1.-smoothstep(.04,.16+.2*m,d))*(.4+.8*m)*tw;}
  float mw=smoothstep(.5,.0,abs(dot(dir,normalize(vec3(.5,.72,.2)))));col+=${glsl(P.see3, 0.45)}*mw*mw*step4(fbm(dir*4.,.001),5.)*.75;}
  float el=max(0.,(b<0.?sqrt(max(0.,uC+1.-b*b))-1.:uEye-1.+max(0.,dir.y)*.6));
  if(uAtm>0.){
   // Atmosphärensaum am Rand der Kugel
   vec3 tp=normalize(vec3(0.,uEye,0.)+dir*max(0.,-b));float nd=dot(tp,uSun);float g=exp(-el/(uAtm*.22));float dl=smoothstep(-.22,.2,nd);
   vec3 gc=mix(mix(uSkyA,uHaze,.45),uHaze,g)*mix(${glsl(P.rost4, 1.2)},vec3(1.),smoothstep(-.12,.2,nd));
   float ga=g*dl;if(uDisc>.5)ga*=b<0.?.85:0.;
   if(uDisc>.5){col=gc*ga;al=ga;}
   else{
    float up=clamp(sin(clamp(asin(clamp(dir.y,-1.,1.))+uDip,0.,1.57)),0.,1.);vec3 sk=mix(uSkyB,uSkyA,pow(up,.55));
    vec3 dusk=mix(mix(${glsl(P.rost4)},${glsl(P.rost5)},smoothstep(0.,.18,up)),mix(uSkyA,${glsl(P.see4)},.6),smoothstep(.12,.6,up));float dk=exp(-abs(sunUp)*5.5)*(1.-up*.6)*(.45+.55*max(0.,dot(normalize(vec3(dir.x,0.,dir.z)),normalize(vec3(uSun.x,.0001,uSun.z)))));
    sk=mix(sk,dusk,clamp(dk*1.15,0.,1.)*.92);vec3 nightc=${glsl(P.see2, 0.5)}+uSkyA*.05;sk=mix(nightc,sk,day);
    float a=clamp(uDens*1.02,0.,1.);col=mix(col,sk,a*mix(.72,1.,day));col=mix(col,gc,ga*(1.-a)*.95);
    if(uFeat.w>0.&&uCl>0.&&dir.y>0.){vec2 cp2=dir.xz/(dir.y+.12);vec3 cq=vec3(cp2*1.3+vec2(uTh*220.+uTime*.004,0.),uSeed);float k=smoothstep(.52,.58,fbm(cq,.01)*.8+.2*fbm(cq*4.,.02));col=mix(col,mix(uCloud*${glsl(P.see5, 0.147)},mix(uCloud,dusk,clamp(dk,0.,1.)*.6),day),k*.8*uCl*smoothstep(.0,.1,dir.y));}
   }
  }else if(uDisc>.5)al=0.;
  if(uDisc<.5&&uSunPx.z>0.){float q=length(s*uF-uSunPx.xy)/uSunPx.z;float air=uDens;vec3 w=mix(${glsl(P.creme, 1.03)},${glsl(P.gold5, 1)},air);
  float gl=exp(-max(0.,q-1.)*1.1)*.4+exp(-q*.28)*.2+exp(-q*.07)*.1*air;col=col+(vec3(1.)-col*.6)*mix(${glsl(P.creme, 1.03)},${glsl(P.gold4, 1)},air)*gl*step(-.3,sunUp);col=mix(col,w,(1.-smoothstep(.94,1.03,q))*uSunOn);}
  // Ein großer Nachbar am Himmel: der Mond über der Erde, Jupiter über Io
  if(uDisc<.5&&uBody.z>0.){vec2 q=(s*uF-uBody.xy)/uBody.z;if(max(abs(q.x),abs(q.y))<1.){vec4 t=texture2D(uBodyT,q*vec2(.5,-.5)+.5);float veil=uDens*mix(.25,.86,day);col=mix(col,col*(1.-t.a)+t.rgb,(1.-veil)*uBody.w);}}
 }
 // Hügelketten in der Ferne, solange man tief ist. Der Boden davor bleibt sichtbar.
 if(uDisc<.5&&uHills>0.){
  float tg=hit?-b-sqrt(D):1e9;float e=dir.y/length(dir.xz),az=atan(dir.x,dir.z);
  for(int i=0;i<3;i++){float fi=float(i);float d=i==0?uHillD.x:(i==1?uHillD.y:uHillD.z);if(tg<d)continue;float ph=az*(2.2+fi*1.3)+uTh/d*(2.2+fi*1.3)*.22+fi*31.;
    float n0=fbm(vec3(ph*1.6,fi*7.,uSeed),.12),n1=fbm(vec3(ph*1.6+.09,fi*7.,uSeed),.12);float am=uHills*(1.-.3*fi);
   float hh=am*(.12+1.05*n0);float top=(hh-(uEye-1.))/d-d*.5;
   if(e<top){vec3 hc=mix(uHill*.62,mix(uHill,vec3(1.),.06),fi*.5);float dn=(top-e)*d/am;float sl=(n0-n1)*9.*sign(uSun.x+.0001);
    float r=clamp(.5+sl*(1.-dn*.6)+(fbm(vec3(ph*5.,dn*6.+ph*1.5,fi+uSeed),.05)-.5)*1.5-dn*.22,0.,1.);r=step4(r,3.);hc*=.7+.5*r;hc*=mix(${glsl(P.see2, 0.99)},vec3(1.),smoothstep(-.1,.25,sunUp));
    float f=uAtm>0.?clamp(.62-.22*fi+1.-exp(-d*uDens*uFar),0.,.9):0.;vec3 fog=mix(${glsl(P.see2, 0.6)},mix(uSkyB,uHaze,.35),day);fog=mix(fog,${glsl(P.rost4)},exp(-abs(sunUp)*7.)*.55);col=mix(hc,fog,f);}}
 }
 if(uDisc>.5){if(hit){al=1.;}gl_FragColor=vec4(col*al,al);}else gl_FragColor=vec4(col,1.);
}`;

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

/** Merkmale je Himmelskörper: Krater, Risse, Bänder, Wolken | Dunst, Eiskappe (sin der Breite, >1.5 = roter Fleck), Verzerrung, Hügelabstand oder Bandwirbel */
export const FEAT = {
  merkur: [[0.95, 0, 0, 0], [0, 1.2, 1.5, 1]], venus: [[0, 0, 0, 0], [0.92, 1.2, 1.2, 1]], erde: [[0, 0, 0, 0.42], [0, 0.86, 2.6, 1]], mond: [[0.9, 0, 0, 0], [0, 1.2, 1.8, 1]],
  mars: [[0.35, 0, 0, 0], [0, 0.88, 1.8, 1]], phobos: [[1, 0.2, 0, 0], [0, 1.2, 1, 0.12]], deimos: [[0.5, 0, 0, 0], [0, 1.2, 1, 0.1]], ceres: [[0.9, 0, 0, 0], [0, 1.2, 1.4, 0.5]],
  jupiter: [[0, 0, 3.4, 0], [0, 2, 0, 0.5]], io: [[0.25, 0, 0, 0], [0, 1.2, 2.2, 1]], europa: [[0, 0.75, 0, 0], [0, 1.2, 1.6, 1]], ganymed: [[0.4, 0.3, 0, 0], [0, 0.9, 2, 1]], kallisto: [[1, 0, 0, 0], [0, 1.2, 1.5, 1]],
  saturn: [[0, 0, 4.2, 0], [0, 1.2, 0, 0.16]], enceladus: [[0.12, 0.5, 0, 0], [0, 1.2, 1.4, 0.3]], titan: [[0, 0, 0, 0], [0.88, 1.2, 1.2, 1]],
  uranus: [[0, 0, 1.6, 0], [0, 1.2, 0, 0.1]], miranda: [[0.4, 0.45, 0, 0], [0, 1.2, 2.2, 0.3]], neptun: [[0, 0, 2.6, 0], [0, 1.2, 0, 0.5]], triton: [[0.1, 0.35, 0, 0], [0, 0.72, 1.6, 0.8]], pluto: [[0.3, 0.12, 0, 0], [0, 1.2, 1.9, 0.7]], sonne: [[0, 0, 0, 0], [1, 1.2, 0, 1]],
};
/** Je weiter draußen, desto kleiner die Sonne. */
const sunSize = (b) => { let a = b; while (a.par?.par) a = a.par; return clamp((7.48e9 / (a.a || 7.48e9)) ** 0.6, 0.12, 1.7); };
const seedOf = (id) => { let s = 0; for (const c of id) s = (s * 31 + c.charCodeAt(0)) % 997; return s; };

const BODY_PAD = 2.45; // Rand um den Nachbarn, damit auch Saturns Ringe ins Bild passen
export class SkyGL {
  constructor(canvas, { alpha = false } = {}) {
    this.cv = canvas;
    const gl = this.gl = canvas.getContext('webgl', { alpha, antialias: false, depth: false, premultipliedAlpha: true, preserveDrawingBuffer: alpha, powerPreference: 'high-performance' });
    if (!gl) throw new Error('kein WebGL');
    this.zones = new Map(); this.init();
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.dead = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.zones.clear(); this.bt = null; this.btId = null; this.init(); this.dead = false; });
  }
  init() {
    const gl = this.gl, mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(o)); return o; };
    const p = this.p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Programm: ' + gl.getProgramInfoLog(p));
    gl.useProgram(p); const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
    this.u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); this.u[a.name] = gl.getUniformLocation(p, a.name); }
  }
  zone(b) {
    const gl = this.gl; let t = this.zones.get(b.id);
    if (!t) {
      const N = 1024, d = new Uint8Array(N * 4);
      for (let i = 0; i < N; i++) {
        const th = (i + 0.5) / N * TAU - Math.PI; let c, wet = false;
        if (b.zones) {
          const [z1, z2, w] = zoneMix(b, th), a = hex(z1.col[1]), e = hex(z2.col[1]), l = hex(z1.col[0]), h0 = z1.h0 * w + z2.h0 * (1 - w); wet = !!b.liquid && h0 < -150;
          c = wet ? hex(b.liquid.col[h0 < -600 ? 1 : 0]) : a.map((x, k) => lerp(e[k], x, w) * 0.7 + l[k] * 0.3);
        } else c = hex(b.col[1]);
        for (let k = 0; k < 3; k++) d[i * 4 + k] = Math.round(clamp(c[k], 0, 1) * 255); d[i * 4 + 3] = wet ? 128 : 255;
      }
      t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.zones.set(b.id, t);
    }
    gl.bindTexture(gl.TEXTURE_2D, t);
  }
  /** Bild des Nachbarn am Himmel als zweite Textur. */
  bodyTex(id) {
    const gl = this.gl; gl.activeTexture(gl.TEXTURE1);
    if (this.btId !== id) {
      this.btId = id; this.bt ??= gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.bt);
      const c = document.createElement('canvas'); c.width = c.height = 512; drawPlanet(c.getContext('2d'), id, 256, 256, 256 / BODY_PAD);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    } else gl.bindTexture(gl.TEXTURE_2D, this.bt);
    gl.uniform1i(this.u.uBodyT, 1); gl.activeTexture(gl.TEXTURE0);
  }
  common(b, time) {
    const gl = this.gl, u = this.u, [f1, f2] = FEAT[b.id], a = b.atmo;
    this.zone(b); gl.uniform4fv(u.uFeat, f1); gl.uniform4fv(u.uFeat2, f2); gl.uniform1f(u.uSeed, seedOf(b.id)); gl.uniform1f(u.uTime, time);
    gl.uniform3fv(u.uC0, hex(b.col[0])); gl.uniform3fv(u.uC1, hex(b.col[1])); gl.uniform3fv(u.uC2, hex(b.col[2]));
    gl.uniform3fv(u.uSkyA, hex(a ? a.sky[0] : P.see1)); gl.uniform3fv(u.uSkyB, hex(a ? a.sky[1] : P.see1)); gl.uniform3fv(u.uHaze, hex(a ? a.haze : P.see1)); gl.uniform3fv(u.uCloud, hex(a?.clouds ?? P.creme));
    gl.uniform1f(u.uAtm, a ? a.h / b.R : 0); gl.uniform1f(u.uNight, b.id === 'erde' ? 1 : 0);
  }
  size(w, h) { this.gl.useProgram(this.p); if (this.film?.on) { this.film.target(w, h); return; } this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null); if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } this.gl.viewport(0, 0, w, h); }

  /**
   * Blick aus Höhe h (m über Grund) am Winkel th. sun = Sonnenstand über dem Horizont in rad (lokal, 0 = rechts am Horizont).
   * yh = Lage des Horizonts unter der Bildmitte als Anteil der Bildhöhe.
   */
  draw({ body: b, th, h, sun, yh, time, w, hgt, dens, hill = P.fels3, hills = 0, near = null }) {
    if (this.dead) return;
    const gl = this.gl, u = this.u, F = hgt * 0.86, H = Math.max(h, 9) / b.R, eye = 1 + H, dip = Math.acos(1 / eye);
    this.size(w, hgt); this.common(b, time);
    gl.uniform1f(u.uDisc, 0); gl.uniform2f(u.uRes, w, hgt); gl.uniform2f(u.uOff, 0, 0); gl.uniform1f(u.uF, F);
    gl.uniform1f(u.uEye, eye); gl.uniform1f(u.uC, H * (2 + H)); gl.uniform1f(u.uTh, th); gl.uniform1f(u.uPitch, dip - Math.atan(yh * hgt / F));
    const c = Math.cos(sun), s = Math.sin(sun), l = Math.hypot(c * 0.85, s * 0.8, 0.72); gl.uniform3f(u.uSun, c * 0.85 / l, s * 0.8 / l, 0.72 / l * (s > -0.2 ? 1 : 0.4));
    gl.uniform1f(u.uDens, b.atmo ? dens : 0); gl.uniform1f(u.uFar, b.atmo ? b.R / (b.atmo.H * (b.id === 'venus' ? 2 : b.id === 'titan' ? 3 : 22)) : 0);
    const lim = Math.min(15e3, b.R * 0.1) * 0.085, hk = Math.min(hills, lim) * (1 - smooth(900, 2600, h)); gl.uniform1f(u.uHills, hk / b.R); gl.uniform3fv(u.uHill, hex(hill)); gl.uniform1f(u.uDip, dip); gl.uniform1f(u.uDet, b.terr && h < 4000 ? b.R / 46 : 0);
    gl.uniform1f(u.uCl, b.atmo && FEAT[b.id][0][3] ? 1 - smooth(1800, 4200, h) : 0);
    const far = Math.min(15e3, b.R * 0.1), k = far / b.R; gl.uniform3f(u.uHillD, k, k * 0.45, k * 0.16);
    // Sonne auf den Schirm werfen
    const pt = dip - Math.atan(yh * hgt / F), cp = Math.cos(pt), sp = Math.sin(pt), Y = s * 0.8 / l, Z = 0.72 / l, zc = Z * cp - Y * sp, yc = Y * cp + Z * sp;
    this.sunAt = { x: 0.5 + c * 0.85 / l / zc * F / w, y: 0.5 + yc / zc * F / hgt, on: zc > 0.05 && s > -0.3 ? 1 : 0 };
    gl.uniform3f(u.uSunPx, c * 0.85 / l / zc * F, yc / zc * F, zc > 0.05 && s > -0.3 ? hgt * 0.034 * sunSize(b) : 0);
    gl.uniform1f(u.uSunOn, b.id === 'venus' || b.id === 'titan' ? 1 - clamp(dens * 1.4, 0, 1) : 1);
    if (near) { this.bodyTex(near.id); gl.uniform4f(u.uBody, near.x, near.y, near.r * BODY_PAD, near.a ?? 1); } else gl.uniform4f(u.uBody, 0, 0, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Ganze Kugel mit transparentem Rand. lon = Blickwinkel, sun = Richtung des Lichts [x, y, z] im Bild. */
  disc(b, size, { lon = 0, time = 0, sun = [-0.55, 0.62, 0.5] } = {}) {
    const gl = this.gl, u = this.u, D = 6, k = b.atmo && !b.gas ? 0.93 : 0.985; this.size(size, size); this.common(b, time); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(u.uDisc, 1); gl.uniform2f(u.uRes, size, size); gl.uniform2f(u.uOff, 0, 0); gl.uniform1f(u.uF, size * 0.5 * k * Math.sqrt(D * D - 1));
    gl.uniform1f(u.uEye, D); gl.uniform1f(u.uC, D * D - 1); gl.uniform1f(u.uTh, lon); gl.uniform1f(u.uPitch, 0); gl.uniform4f(u.uBody, 0, 0, 0, 0); gl.uniform1f(u.uHills, 0); gl.uniform1f(u.uDet, 0); gl.uniform1f(u.uCl, 0); gl.uniform3f(u.uSunPx, 0, 0, 0); gl.uniform1f(u.uDens, 0); gl.uniform1f(u.uFar, 0);
    const l = Math.hypot(...sun); gl.uniform3f(u.uSun, sun[0] / l, sun[2] / l, sun[1] / l); gl.uniform1f(u.uNight, 0);
    gl.uniform3f(u.uHill, 0, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

/** Ersatz ohne WebGL: Verlauf, Sterne, Horizontbogen. */
export class SkyFlat {
  constructor(canvas) { this.cv = canvas; this.ctx = canvas.getContext('2d'); }
  draw({ body: b, h, sun, yh, w, hgt, dens }) {
    const c = this.cv, x = this.ctx; if (c.width !== w || c.height !== hgt) { c.width = w; c.height = hgt; }
    const day = smooth(-0.18, 0.2, Math.sin(sun)), y = hgt * (0.5 + yh), eye = 1 + Math.max(h, 9) / b.R, rho = Math.asin(1 / eye);
    x.fillStyle = P.see1; x.fillRect(0, 0, w, hgt); x.fillStyle = P.see6;
    for (let i = 0; i < 160; i++) { const a = (i * 7919) % 997 / 997, d = (i * 104729) % 991 / 991; x.globalAlpha = 0.3 + 0.7 * ((i * 31) % 17) / 17; x.fillRect(a * w, d * hgt, 1.4, 1.4); }
    x.globalAlpha = 1;
    if (b.atmo && dens > 0) { const g = x.createLinearGradient(0, 0, 0, y); g.addColorStop(0, b.atmo.sky[0]); g.addColorStop(1, b.atmo.sky[1]); x.globalAlpha = clamp(dens, 0, 1) * (0.15 + 0.85 * day); x.fillStyle = g; x.fillRect(0, 0, w, hgt); x.globalAlpha = 1; }
    const R = Math.min(1e6, hgt * 0.86 * Math.tan(rho) + 40); x.fillStyle = b.col[1]; x.beginPath(); x.arc(w / 2, y + R, R, 0, TAU); x.fill();
    if (b.atmo) { x.strokeStyle = b.atmo.haze; x.globalAlpha = 0.6 * day; x.lineWidth = 6; x.stroke(); x.globalAlpha = 1; }
    x.fillStyle = al(P.see1, 0.8 * (1 - day)); x.fillRect(0, y - 2, w, hgt);
  }
}

// ---------- Kugeln für Karte und Menüs ----------
let discGL = null, tried = false; const cache = new Map();
/** Liefert ein (gemerktes) Bild der Kugel, der Durchmesser entspricht fast der Kantenlänge. */
export function planet(id, size = 256, lon = null) {
  const b = BODIES[id], key = id + size + (lon ?? ''); let c = cache.get(key); if (c) return c;
  if (!tried) { tried = true; try { discGL = new SkyGL(document.createElement('canvas'), { alpha: true }); } catch { discGL = null; } }
  c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
  if (discGL && !discGL.dead) { x.imageSmoothingQuality = 'high'; discGL.disc(b, Math.min(1024, size * 2), { lon: lon ?? LON[id] ?? 0.6, sun: b.star ? [0, 0.1, 1] : undefined }); x.drawImage(discGL.cv, 0, 0, size, size); } // doppelt so fein gerechnet und verkleinert: glatte Kanten
  else { const g = x.createRadialGradient(size * 0.36, size * 0.34, size * 0.05, size / 2, size / 2, size * 0.5); g.addColorStop(0, b.col[0]); g.addColorStop(0.55, b.col[1]); g.addColorStop(1, b.col[2]); x.fillStyle = g; x.beginPath(); x.arc(size / 2, size / 2, size * 0.48, 0, TAU); x.fill(); }
  cache.set(key, c); if (cache.size > 90) cache.delete(cache.keys().next().value);
  return c;
}
const LON = { erde: thOf(115), mond: thOf(330), mars: thOf(200), pluto: thOf(150), io: thOf(300), europa: thOf(310), ceres: thOf(140), jupiter: 0.35 };

/** Zeichnet eine Kugel samt Ringen in einen Kontext, Mittelpunkt x/y, Radius r in Pixeln. Die Auflösung richtet sich nach den Gerätepixeln. */
export function drawPlanet(ctx, id, x, y, r) {
  const b = BODIES[id]; if (r < 0.7) { ctx.fillStyle = b.dot; ctx.beginPath(); ctx.arc(x, y, Math.max(0.7, r), 0, TAU); ctx.fill(); return; }
  const t = ctx.getTransform(), need = r * 2 * Math.hypot(t.a, t.b), want = need > 512 ? 1024 : need > 256 ? 512 : need > 128 ? 256 : need > 56 ? 128 : 64, img = planet(id, want), k = b.atmo && !b.gas ? 1 / 0.93 : 1 / 0.985, q = r * k;
  if (b.rings) ring(ctx, x, y, r, false);
  if (b.star) { const g = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 2.6); g.addColorStop(0, al(P.gold4, 0.55)); g.addColorStop(1, al(P.gold3, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, TAU); ctx.fill(); }
  if (b.star) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, P.creme); g.addColorStop(0.7, P.gold4); g.addColorStop(1, P.gold3); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); return; }
  ctx.drawImage(img, x - q, y - q, q * 2, q * 2);
  if (b.rings) ring(ctx, x, y, r, true);
}
function ring(ctx, x, y, r, front) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.32); ctx.scale(1, 0.3);
  for (const [a, w, c] of [[1.42, 0.2, al(P.haut4, 0.75)], [1.68, 0.24, al(P.sand5, 0.9)], [1.95, 0.12, al(P.sand3, 0.8)], [2.14, 0.13, al(P.sand4, 0.75)]]) { ctx.strokeStyle = c; ctx.lineWidth = r * w; ctx.beginPath(); ctx.arc(0, 0, r * a, front ? 0 : Math.PI, front ? Math.PI : TAU); ctx.stroke(); }
  ctx.restore();
}
export const makeSky = (canvas) => { try { return new SkyGL(canvas); } catch (e) { console.warn(e.message); const c = canvas.cloneNode(); canvas.replaceWith(c); return new SkyFlat(c); } };
