// Alles vor dem Fenster: Sterne in drei Tiefen, Nebel und Milchstraße, Sonne mit Lichthof und Linsenspiegelungen,
// der Himmelskörper, bei dem man ist, und ferne Planeten.
//
// Die Gruppe `space` steht in den Achsen des Spiels: x und y sind die Bahnebene, z ragt heraus. Gedreht wird nur diese
// Gruppe, das Cockpit bleibt stehen. Der nahe Himmelskörper wird je Bildpunkt berechnet (Strahl gegen Kugel), darum stimmt
// der Horizont vom Boden bis in den fernen Weltraum ohne Kanten.
import {
  AddEquation, AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CanvasTexture, ClampToEdgeWrapping, Color, CustomBlending, DataTexture, DoubleSide, DstAlphaFactor, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial,
  OrthographicCamera, PlaneGeometry, Points, PointsMaterial, RepeatWrapping, RingGeometry, Scene, ShaderMaterial, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector3, Vector4, WebGLRenderTarget, OneFactor, ZeroFactor,
} from './vendor/three.js';
import { FEAT } from '../render/skygl.js';
import { BODIES, BODY_LIST, bodyAbs, biomeAt, isWater, zoneMix } from '../data/bodies.js';
import { TAU, clamp, lerp, smooth, rng, hash2 } from '../core/util.js';

const FAR_PLANETS = 2, R_DOME = 1500, R_PLANET = 780;
/** Sonne und Planeten liegen ein wenig neben der Bahnebene, sonst reihte sich alles auf einer Linie auf. */
const SUN_TILT = 0.42;
/** Ferne Körper werden vergrößert gezeigt, wie durch ein Teleobjektiv. Im Maßstab wären es Punkte. */
export const apparent = (R, dist) => { const a = Math.asin(clamp(R / Math.max(dist, R * 1.0001), 0, 0.99999)); return a < 0.0004 ? 0 : clamp(a * 7, 0.022, Math.max(0.1, a)); };

const NOISE = `
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973)+uSeed*.013);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float s=0.,a=.5,n=0.;for(int i=0;i<OCT;i++){s+=a*vn(p);n+=a;p=p*2.03+17.1;a*=.55;}return s/n;}`;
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
 vec3 c=vec3(.0022,.0032,.0075)+vec3(.010,.014,.030)*fbm(d*1.3);
 c+=band*(vec3(.030,.042,.082)*(.3+1.1*stars)+vec3(.060,.040,.030)*core*stars);
 c+=bulge*band*vec3(.24,.15,.085)*(.4+stars);
 c*=1.25;float n1=pow(smoothstep(.46,.86,fbm(q*2.1+vec3(1.,9.,4.))),1.5);float f1=pow(1.-abs(fbm(q*4.6+2.)*2.-1.),4.);
 float n2=pow(smoothstep(.48,.88,fbm(q*1.8+vec3(19.,3.,8.))),1.6);float n3=pow(smoothstep(.52,.86,fbm(q*2.7+vec3(5.,29.,13.))),1.8);
 c+=n1*(.30+1.5*f1)*vec3(.045,.185,.215);c+=n2*(.35+1.1*f1)*vec3(.205,.052,.150);c+=n3*(.4+f1)*vec3(.260,.120,.035);
 c+=pow(max(dot(d,normalize(vec3(.72,.35,-.28))),0.),42.)*(.25+f1*1.8)*vec3(.22,.10,.30);
 c*=1.-dust*.88;gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),1.);}`;

/** Planetenoberfläche als Weltkarte: Farbe in RGB, Wolkendichte in A. Dieselben Zonen und Merkmale wie in der 2D-Ansicht. */
const SURFACE = `varying vec2 vUv;uniform float uSeed;uniform vec4 uFeat,uFeat2;uniform vec3 uC0,uC1,uC2;uniform sampler2D uZone;
#define OCT 6
${NOISE}${DIR}
vec2 crater(vec3 p){vec3 i=floor(p),f=fract(p);float d=9.,r=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(float(x),float(y),float(z)),q=i+g;vec3 o=vec3(h3(q),h3(q+7.7),h3(q+15.1));float rr=.16+.34*h3(q+31.)*h3(q+3.);float e=length(g+.2+.6*o-f)/rr;if(e<d){d=e;r=h3(q+51.);}}return vec2(d,r);}
vec3 dent(vec3 c,vec3 p,float a){vec2 k=crater(p);c=mix(c,c*(.6+.25*k.y),(1.-smoothstep(.55,.85,k.x))*a);return mix(c,mix(c,vec3(1.),.36),smoothstep(.7,.84,k.x)*(1.-smoothstep(.92,1.2,k.x))*a);}
void main(){vec3 q=dirOf(vUv);float lat=q.z,psi=atan(q.y,q.x);float big=fbm(q*2.6+3.);float wob=(big-.5)*uFeat2.z*smoothstep(0.,.22,abs(lat));
 vec4 z=texture2D(uZone,vec2(fract((psi+wob)/6.2831853+.5),.5));vec3 col=z.rgb;bool wet=z.a<.75;float t=fbm(q*9.+11.),fine=fbm(q*46.+5.),mid=fbm(q*20.+31.);float tone=(t-.5)*1.5+(mid-.5)*.8+(fine-.5)*.7;
 if(uFeat.z>0.){float w=fbm(vec3(q.xy*2.2,lat*7.))-.5;w+=(fbm(vec3(q.xy*7.,lat*26.)+w*3.)-.5)*.35;float y=lat*uFeat.z+w*uFeat2.w;float k=clamp(.5+.3*sin(y*6.28)+.2*sin(y*15.1+1.3)+(t-.5)*.35,0.,1.);
  col=k<.5?mix(uC2*1.1,uC1,k*2.):mix(uC1,uC0,k*2.-1.);if(uFeat2.y>1.5){vec3 s=q-normalize(vec3(.75,.55,-.36));s.z*=2.1;float e=length(s);col=mix(col,vec3(.79,.36,.24),1.-smoothstep(.13,.21,e));col=mix(col,vec3(.94,.62,.45),(1.-smoothstep(.04,.11,e))*.7);}
 }else if(wet){col=z.rgb*(.72+.4*fbm(q*5.));}
 else{col*=1.+tone*.75;col=mix(col,mix(col,vec3(1.),.25),clamp(tone,0.,1.));if(uFeat.x>0.){col=dent(col,q*5.,uFeat.x);col=dent(col,q*17.+9.,uFeat.x*.8);col=dent(col,q*44.+4.,uFeat.x*.55);}}
 if(uFeat.y>0.){float r=abs(fbm(q*4.+21.)-.5)*2.,r2=abs(fbm(q*9.+41.)-.5)*2.;col=mix(col,uC2,clamp((1.-smoothstep(.012,.05,r))+.7*(1.-smoothstep(.01,.06,r2)),0.,1.)*uFeat.y);}
 if(uFeat2.y<1.5){float e=abs(lat)+(t-.5)*.16;col=mix(col,vec3(.93,.96,1.),smoothstep(uFeat2.y-.02,uFeat2.y+.02,e));}
 if(uFeat2.x>0.){float w=fbm(vec3(q.xy*1.7,lat*4.2));float k=clamp(.5+(w-.5)*1.7+.18*sin(lat*11.+w*6.),0.,1.);vec3 h=k<.5?mix(uC1*.8,uC1,k*2.):mix(uC1,uC0,k*2.-1.);col=mix(col,h,uFeat2.x);}
 float cloud=0.;if(uFeat.w>0.){vec3 s=q+.24*(vec3(fbm(q*2.3+71.),fbm(q*2.3+83.),fbm(q*2.3+97.))-.5);float a=fbm(s*vec3(3.4,3.4,6.)+61.),b=fbm(s*13.+31.);cloud=smoothstep(.47,.70,a*.72+b*.28+(uFeat.w-.5)*.22);cloud*=.55+.45*smoothstep(.3,.7,b);}
 gl_FragColor=vec4(clamp(col,0.,1.),1.-cloud);}`;

const DOME_VS = 'varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const DOME = `varying vec3 vDir;uniform vec3 uO,uSun,uSkyA,uSkyB,uHaze,uLand;uniform float uC,uEye,uAtm,uDens,uTime,uSeed,uNight,uCloudy,uHills,uHillR,uPlasma,uSpace,uDetail,uWet,uCrat,uDry;uniform sampler2D uNeb,uSurf;
#define OCT 4
${NOISE}
vec2 uvOf(vec3 n){return vec2(atan(n.y,n.x)/6.2831853+.5,asin(clamp(n.z,-1.,1.))/3.14159265+.5);}
vec4 globe(sampler2D s,vec3 n){vec2 u=uvOf(n),a=dFdx(u),b=dFdy(u);a.x=fract(a.x+.5)-.5;b.x=fract(b.x+.5)-.5;return textureGrad(s,u,a,b);}
// Kraterfeld als Höhe: je Zelle einer, Mulde mit Wall. Acht Nachbarzellen genügen, weil keiner über seine Zelle hinausragt.
float pits(vec3 p){vec3 i=floor(p-.5);float s=0.;for(int x=0;x<2;x++)for(int y=0;y<2;y++)for(int z=0;z<2;z++){vec3 g=i+vec3(float(x),float(y),float(z));float k=h3(g);if(k>.7)continue;vec3 o=fract(k*vec3(173.3,311.7,471.1));float r=.13+.24*o.x*o.y+.06*o.z,d=length(p-g-.5-(o-.5)*.36)/r;if(d<1.7)s+=r*(min(d*d-1.,0.)+.5*exp(-(d-1.05)*(d-1.05)*16.));}return s;}
/** Wie viel heller ein Hang durch seine Neigung zur Sonne wird */
float slope(vec3 n,vec3 st,float f,float a){return (pits(n*f)-pits(n*f+st*.09))*a*uCrat;}
void main(){vec3 D=normalize(vDir),up=normalize(uO);float b=dot(uO,D),disc=b*b-uC,sunUp=dot(up,uSun),day=smoothstep(-.18,.22,sunUp),sinE=dot(D,up),pix=length(fwidth(D))*.7+1e-6;
 // Anteil des Bodens an diesem Bildpunkt: am Rand ein weicher Übergang statt Treppenstufen
 float ang=b<0.?-disc/((sqrt(max(uC+1.-b*b,0.))+1.)*max(-b,1e-5)):9.,gnd=clamp(.5-ang/pix,0.,1.),cover=0.;vec3 col=vec3(0.),ground=vec3(0.);
 if(gnd>0.){
  float t=-b-sqrt(max(disc,0.));vec3 n=normalize(uO+D*t);vec4 s=globe(uSurf,n);float dry=uDry*(1.-smoothstep(.003,.018,t));vec3 al=mix(s.rgb*s.rgb,uLand*uLand,dry);float cl=(1.-s.a)*uCloudy;
  // Nahaufnahme: zusätzliche Oktaven, die mit der Entfernung verschwinden
  float d1=1.-smoothstep(.02,.35,t),d2=(1.-smoothstep(.0006,.012,t))*uDetail;if(d1>0.)al*=1.+(fbm(n*180.)-.5)*1.1*d1;
  float nd=dot(n,uSun),rel=0.;vec3 st=uSun-n*nd;
  if(d2>0.){float a0=fbm(n*5200.),a1=fbm(n*5200.+st*.45);al*=1.+(a0-.5)*.6*d2;rel+=(a0-a1)*2.2*d2;}
  float d3=(1.-smoothstep(.0002,.003,t))*uDetail;if(d3>0.){float a0=fbm(n*41000.),a1=fbm(n*41000.+st*.45);al*=1.+(a0-.5)*.5*d3;rel+=(a0-a1)*1.8*d3;}
  if(uCrat>0.){float k=(1.-smoothstep(.08,.6,t))*uDetail;if(k>0.)rel+=slope(n,st,230.,9.*k);k=(1.-smoothstep(.02,.12,t))*uDetail;if(k>0.)rel+=slope(n,st,1100.,10.*k);k=(1.-smoothstep(.002,.022,t))*uDetail;if(k>0.)rel+=slope(n,st,4300.,10.*k);}
  float lit=smoothstep(-.10,.06,nd)*max(nd*.92+.08,0.);vec3 warm=mix(vec3(1.,.42,.16),vec3(1.,.96,.90),smoothstep(-.02,.32,nd));if(uAtm<=0.){lit=max(nd,0.);warm=vec3(1.,.97,.92);}lit*=clamp(1.+rel,.12,2.2);
  float sea=uWet*step(s.r*1.25,s.b)*(1.-dry),wet=sea*(1.-cl);vec3 base=al*mix(1.,.42,sea);col=base*(lit*warm*1.5+(uAtm>0.?vec3(.006,.008,.012):vec3(.080,.094,.125)*(1.+rel*.5))*(1.-smoothstep(-.05,.15,nd)));
  if(wet>0.){vec3 hv=normalize(uSun-D);float sp=pow(max(dot(n,hv),0.),220.)*1.6+pow(max(dot(n,hv),0.),26.)*.16;col+=warm*sp*wet*smoothstep(-.02,.1,nd);}
  if(uCloudy>0.){vec4 sh=globe(uSurf,normalize(n+uSun*.006));col*=1.-(1.-sh.a)*.45*uCloudy*smoothstep(0.,.3,nd);float c2=smoothstep(.12,.86,cl+(fbm(n*62.)-.5)*.75*step(.02,cl)+(fbm(n*340.)-.5)*.35*step(.02,cl)*d1);col=mix(col,vec3(.70,.74,.80)*lit*warm*1.15,clamp(c2,0.,1.)*mix(1.,.0,uDens*smoothstep(.0,.6,uDens)));}
  if(uNight>0.&&nd<.1&&uWet*step(s.r*1.25,s.b)<.5){float w=smoothstep(.52,.70,fbm(n*17.))*smoothstep(.62,.80,vn(n*230.));w+=smoothstep(.60,.78,fbm(n*17.))*.10;col+=vec3(1.,.55,.18)*w*1.2*(1.-smoothstep(-.10,.06,nd))*(1.-cl);}
  if(uAtm>0.){float mu=max(0.,-dot(n,D)),rim=pow(1.-mu,6.),lum=smoothstep(-.22,.25,nd);float f=1.-exp(-t*uDens*7.);vec3 hz=mix(uHaze*uHaze,uSkyA*uSkyA*1.4,.45)*mix(vec3(1.,.42,.18),vec3(1.),smoothstep(-.12,.22,nd));col=mix(col,hz*mix(.015,1.,lum),clamp(max(f,rim*.72),0.,1.));}
  ground=col;col=vec3(0.);
 }
 if(gnd<1.){
  vec3 nb=texture2D(uNeb,uvOf(D)).rgb;nb*=nb;col+=nb*(.35+nb*1.1)*uSpace;
  if(uAtm>0.){
   float el=max(sqrt(max(0.,uC+1.-b*b))-1.,0.);if(b>0.)el=uEye-1.;vec3 tp=normalize(uO+D*max(0.,-b));float nd=dot(tp,uSun),dl=smoothstep(-.24,.22,nd);
   // Leuchtender Saum: unten weißlich, darüber blau, am Rand der Nacht rot. Nachts bleibt ein grüner Hauch.
   float g=exp(-el/(uAtm*.075)),g2=exp(-el/(uAtm*.24));vec3 gc=mix(uSkyA*uSkyA*1.7,uHaze*uHaze*1.5,g)*mix(vec3(1.5,.42,.12),vec3(1.),smoothstep(-.10,.20,nd));col+=gc*(g*.62+g2*.5)*dl*(b<0.?1.:.0)*(1.-uDens);
   float ag=exp(-(el-uAtm*.55)*(el-uAtm*.55)/(uAtm*uAtm*.01));col+=vec3(.06,.22,.12)*ag*.16*(1.-dl)*(b<0.?1.:0.);
   // In der Lufthülle: Himmel mit Dämmerung und Wolken
   if(uDens>.002){float h=clamp(sinE,0.,1.);vec3 sk=mix(uSkyB*uSkyB,uSkyA*uSkyA,pow(h,.5));float toSun=max(0.,dot(normalize(D-up*sinE+1e-4),normalize(uSun-up*sunUp+1e-4)));
    float dk=exp(-abs(sunUp)*6.)*(1.-h*.7)*(.35+.65*toSun);vec3 dusk=mix(vec3(1.05,.36,.10),vec3(.30,.16,.34),smoothstep(.05,.6,h));sk=mix(sk,dusk,clamp(dk,0.,1.)*.9);sk=mix(vec3(dot(sk,vec3(.3,.59,.11))),sk,1.35)*mix(.006,.62,day);sk+=vec3(.9,.75,.5)*pow(max(dot(D,uSun),0.),24.)*.35*day;
    if(uCloudy>0.&&sinE>.015){vec2 p=(D-up*sinE).xy/(sinE+.1);float z=(D-up*sinE).z/(sinE+.1);vec3 cq=vec3(p*1.5+uTime*.004,z*1.5);float k=smoothstep(.50,.72,fbm(cq+3.)*.72+.28*fbm(cq*3.7));sk=mix(sk,mix(vec3(.012,.016,.026),mix(vec3(.60,.63,.68),dusk,clamp(dk,0.,1.)*.6),day),k*.85*smoothstep(.015,.16,sinE)*smoothstep(.35,.95,uDens));}
    col=mix(col,sk,clamp(uDens*1.05,0.,1.)*mix(.55,1.,day));}
  }
 }
 // Hügelketten stehen hinter dem Horizont, nie davor. Von vorn nach hinten, bis der Bildpunkt gedeckt ist.
 if(uHills>0.&&gnd<1.&&sinE<.24){vec3 f=normalize(D-up*sinE),tg=cross(up,f);float az=atan(f.z,dot(f,normalize(cross(up,vec3(0.,0.,1.))))),e=max(asin(clamp(sinE,-1.,1.))+atan(sqrt(uC)),0.);vec2 r=vec2(cos(az),sin(az));vec3 sum=vec3(0.);
  vec4 s=textureLod(uSurf,uvOf(normalize(up+f*.03)),2.);vec3 land=uWet*step(s.r*1.25,s.b)>.5?uLand*uLand:s.rgb*s.rgb;
  for(int i=0;i<3;i++){float fi=float(i),am=uHills*(.50+.42*fi);vec2 q=r*(3.2+fi*2.6);float top=am*(fbm(vec3(q,fi*7.+uHillR))*1.75-.42+(fbm(vec3(q*7.,fi*5.+uHillR))-.5)*.34);
   float a=clamp((top-e)/pix+.5,0.,1.)*(1.-cover);if(a<=0.)continue;
   // Hangneigung aus Rauschen in Bogenmaß: waagerecht und senkrecht gleich fein, darum keine Schlieren
   float F=46.-9.*fi;vec3 c=vec3(r*F,e*F*1.5+fi*9.+uHillR);float h0=fbm(c),hx=fbm(c+vec3(-r.y,r.x,0.)*.35),hy=fbm(c+vec3(0.,0.,.35));vec3 N=normalize(up*.62-f*.72+tg*(h0-hx)*2.8+up*(h0-hy)*2.2);float nl=max(dot(N,uSun),0.)*smoothstep(-.06,.05,sunUp);
   vec3 hc=land*(.82+.36*h0)*(nl*mix(vec3(1.,.5,.22),vec3(1.,.96,.91),uAtm>0.?smoothstep(0.,.32,sunUp):1.)*1.5+(uAtm>0.?vec3(.40,.46,.55)*mix(.012,1.,day):vec3(.080,.094,.125)));
   vec3 fog=mix(uHaze*uHaze,uSkyB*uSkyB,.6)*mix(.008,.55,day);if(uAtm>0.)hc=mix(hc,fog,clamp(.12+.20*fi,0.,.85)*uDens);sum+=hc*a;cover+=a;if(cover>.99)break;}
  col=col*(1.-cover)+sum;}
 col=mix(col,ground,gnd);
 if(uPlasma>0.){float k=fbm(vec3(D.xy*5.,D.z*5.-uTime*3.));col+=vec3(1.9,.62,.18)*uPlasma*(.25+k*k*1.8);}
 gl_FragColor=vec4(col,(1.-gnd)*(1.-cover));}`; // Alpha ist die Himmelsmaske: Sterne und Sonne leuchten nur, wo sie 1 ist

/** Ferne Planeten: Textur, Tag und Nacht, leuchtender Rand */
const PLANET_VS = 'varying vec3 vN,vW,vL;void main(){vL=normalize(position);vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const PLANET = `varying vec3 vN,vW,vL;uniform sampler2D uSurf;uniform vec3 uSun,uRim,uCam;uniform float uCloudy,uVeil,uAir;
void main(){vec3 n=normalize(vL);vec2 u=vec2(atan(n.y,n.x)/6.2831853+.5,asin(clamp(n.z,-1.,1.))/3.14159265+.5);vec2 a=dFdx(u),b=dFdy(u);a.x=fract(a.x+.5)-.5;b.x=fract(b.x+.5)-.5;vec4 s=textureGrad(uSurf,u,a,b);
 vec3 N=normalize(vN),V=normalize(uCam-vW);float nd=dot(N,uSun);vec3 c=s.rgb*s.rgb;c=mix(c,vec3(.72,.76,.82),(1.-s.a)*uCloudy);c*=max(smoothstep(-.06,.08,nd)*nd,0.)*1.7+.02;
 float rim=pow(1.-max(dot(N,V),0.),3.2);c+=uRim*uRim*rim*(.12+1.5*smoothstep(-.25,.5,nd))*uAir;gl_FragColor=vec4(c,uVeil);}`;

const STAR_COLORS = [['#9db8ff', 0.16], ['#c4d4ff', 0.24], ['#f4f6ff', 0.26], ['#fff1dc', 0.16], ['#ffd2a1', 0.12], ['#ffae74', 0.06]];
/** Additiv, aber nur auf freiem Himmel: Die Kuppel legt im Alpha ab, wo Boden und Berge sind. */
const SKY_ONLY = { transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: DstAlphaFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor };
/** Ändert eine Zeile in einem Shader von Three.js. Fehlt sie nach einem Versionswechsel, soll das auffallen statt still zu verpuffen. */
export const patch = (code, from, to) => { if (!code.includes(from)) throw new Error('Shaderzeile fehlt: ' + from); return code.replace(from, to); };
const skyOnly = (s) => { s.fragmentShader = patch(s.fragmentShader, '#include <fog_fragment>', '#include <fog_fragment>\n gl_FragColor.rgb *= gl_FragColor.a;'); };
const hex = (h, out) => { out.set(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255); return out; };
const dot = (size, stops) => { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); for (const [p, a] of stops) g.addColorStop(p, a); x.fillStyle = g; x.fillRect(0, 0, size, size); return c; };

export class Starfield {
  constructor(renderer, bin, { rich = true } = {}) {
    this.renderer = renderer; this.bin = bin; this.rich = rich; this.space = new Group(); this.time = { value: 0 }; this.layers = []; this.maps = new Map(); this.color = new Color(); this.v = new Vector3(); this.q = { x: 0, y: 0 }; this.sun = new Vector3(0, 0, 1); this.mainId = null; this.slots = []; this.drift = new Vector3(); this.plasma = 0; this.glare = 0;
    this.block = { value: new Vector4(0, -1, 0, 2) }; // Richtung zum nahen Körper und Kosinus seines Sehwinkels: Dahinter leuchtet kein Stern
  }
  tex(canvas) { const t = this.bin.add(new CanvasTexture(canvas)); t.colorSpace = SRGBColorSpace; return t; }

  build() { this.buildStars(); this.buildBaker(); this.nebula = this.bake(NEBULA, { uSeed: { value: 4 } }, this.rich ? 2048 : 1024, false); this.buildDome(); this.buildSun(); this.buildPlanets(); return this.space; }

  // ---------- Sterne ----------
  buildStars() {
    const soft = this.tex(dot(64, [[0, 'rgba(255,255,255,1)'], [0.16, 'rgba(255,255,255,.85)'], [0.4, 'rgba(255,255,255,.22)'], [1, 'rgba(255,255,255,0)']])), k = this.rich ? 1 : 0.55, pole = new Vector3(0.46, -0.38, 0.8).normalize(), d = new Vector3(), col = new Color(), r = rng(2024);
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
  bake(fragmentShader, uniforms, w, mips) {
    const rt = this.bin.add(new WebGLRenderTarget(w, w / 2, { depthBuffer: false, generateMipmaps: mips, minFilter: mips ? LinearMipmapLinearFilter : LinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: ClampToEdgeWrapping, anisotropy: 4 }));
    const m = new ShaderMaterial({ vertexShader: FULL, fragmentShader, uniforms, depthTest: false, depthWrite: false }), old = this.renderer.getRenderTarget(); this.quad.material = m; this.renderer.setRenderTarget(rt); this.renderer.render(this.bakeScene, this.bakeCam); this.renderer.setRenderTarget(old); m.dispose(); return rt;
  }
  /** Weltkarte eines Himmelskörpers. Höchstens vier bleiben auf der Grafikkarte. */
  surface(b, w) {
    let e = this.maps.get(b.id); if (e && e.w >= w) { this.maps.delete(b.id); this.maps.set(b.id, e); return e.rt.texture; } if (e) { this.bin.free(e.rt); this.maps.delete(b.id); }
    const N = 1024, d = new Uint8Array(N * 4), a = new Vector3(), c = new Vector3(), l = new Vector3(); for (let i = 0; i < N; i++) {
      let wet = false; if (b.zones) { const [z1, z2, k] = zoneMix(b, (i + 0.5) / N * TAU - Math.PI), h0 = z1.h0 * k + z2.h0 * (1 - k); wet = !!b.liquid && h0 < -150; if (wet) hex(b.liquid.col[h0 < -600 ? 1 : 0], c); else { hex(z1.col[1], a); hex(z2.col[1], c).lerp(a, k); hex(z1.col[0], l); c.multiplyScalar(0.7).addScaledVector(l, 0.3); } } else hex(b.col[1], c);
      d[i * 4] = c.x * 255; d[i * 4 + 1] = c.y * 255; d[i * 4 + 2] = c.z * 255; d[i * 4 + 3] = wet ? 128 : 255;
    }
    const zone = new DataTexture(d, N, 1); zone.minFilter = zone.magFilter = LinearFilter; zone.wrapS = RepeatWrapping; zone.needsUpdate = true; const [f1, f2] = FEAT[b.id]; let seed = 0; for (const k of b.id) seed = (seed * 31 + k.charCodeAt(0)) % 997;
    const rt = this.bake(SURFACE, { uSeed: { value: seed }, uFeat: { value: new Vector4(...f1) }, uFeat2: { value: new Vector4(...f2) }, uC0: { value: hex(b.col[0], new Vector3()) }, uC1: { value: hex(b.col[1], new Vector3()) }, uC2: { value: hex(b.col[2], new Vector3()) }, uZone: { value: zone } }, w, true); zone.dispose();
    this.maps.set(b.id, e = { rt, w }); if (this.maps.size > 4) for (const [k, o] of this.maps) if (k !== b.id && k !== this.mainId && !this.slots.some((s) => s.id === k)) { this.bin.free(o.rt); this.maps.delete(k); break; } return rt.texture;
  }

  // ---------- Himmelskuppel mit nahem Himmelskörper ----------
  buildDome() {
    const v = () => ({ value: new Vector3() }), f = (x = 0) => ({ value: x }); this.u = { uO: v(), uSun: { value: this.sun }, uSkyA: v(), uSkyB: v(), uHaze: v(), uLand: v(), uC: f(), uEye: f(1), uAtm: f(), uDens: f(), uTime: this.time, uSeed: f(3), uNight: f(), uCloudy: f(), uHills: f(), uHillR: f(), uPlasma: f(), uSpace: f(1), uDetail: f(), uWet: f(), uCrat: f(), uDry: f(), uNeb: { value: this.nebula.texture }, uSurf: { value: null } };
    const m = this.bin.add(new ShaderMaterial({ vertexShader: DOME_VS, fragmentShader: DOME, uniforms: this.u, side: BackSide, depthWrite: false })), dome = new Mesh(this.bin.add(new SphereGeometry(R_DOME, 24, 16)), m); dome.frustumCulled = false; dome.renderOrder = 5; this.space.add(dome); // nach dem Cockpit, damit verdeckte Bildpunkte nichts kosten
  }
  setMain(b) {
    this.mainId = b.id; const u = this.u, a = b.atmo; u.uSurf.value = this.surface(b, this.rich ? 2048 : 1024); hex(a ? a.sky[0] : '#000000', u.uSkyA.value); hex(a ? a.sky[1] : '#000000', u.uSkyB.value); hex(a ? a.haze : '#000000', u.uHaze.value); u.uAtm.value = a ? a.h / b.R : 0; u.uCloudy.value = FEAT[b.id][0][3] ? 1 : 0; u.uNight.value = b.id === 'erde' ? 1 : 0; u.uWet.value = b.liquid ? 1 : 0; u.uDetail.value = b.terr ? 1 : 0; u.uCrat.value = FEAT[b.id][0][0];
  }

  // ---------- Sonne ----------
  buildSun() {
    const spr = (canvas, size, color, o = {}) => { const s = new Sprite(this.bin.add(new SpriteMaterial({ map: this.tex(canvas), color, transparent: true, depthWrite: false, blending: AdditiveBlending, ...o }))); s.scale.setScalar(size); s.renderOrder = 7; return s; };
    const disc = dot(128, [[0, '#ffffff'], [0.42, '#ffffff'], [0.5, 'rgba(255,240,205,.55)'], [0.75, 'rgba(255,214,150,.12)'], [1, 'rgba(255,190,110,0)']]), halo = dot(256, [[0, 'rgba(255,236,200,.75)'], [0.08, 'rgba(255,214,150,.34)'], [0.3, 'rgba(255,170,90,.10)'], [1, 'rgba(255,140,60,0)']]);
    const ray = document.createElement('canvas'); ray.width = ray.height = 256; const x = ray.getContext('2d'); x.translate(128, 128); for (let i = 0; i < 12; i++) { x.rotate(TAU / 12); const g = x.createLinearGradient(0, 0, i % 3 ? 70 : 126, 0); g.addColorStop(0, 'rgba(255,240,215,.5)'); g.addColorStop(1, 'rgba(255,220,170,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, -2.2); x.lineTo(126, 0); x.lineTo(0, 2.2); x.fill(); }
    this.sunSprites = [spr(disc, 62, new Color(7, 6.2, 5)), spr(halo, 620, new Color(0.75, 0.62, 0.48)), spr(ray, 330, new Color(0.8, 0.72, 0.6))]; for (const s of this.sunSprites) { Object.assign(s.material, SKY_ONLY); s.material.onBeforeCompile = skyOnly; this.space.add(s); }
    // Spiegelungen in der Scheibe: hängen an der Kamera und wandern gegen die Sonne
    const ring = dot(128, [[0, 'rgba(255,255,255,.10)'], [0.72, 'rgba(255,255,255,.16)'], [0.86, 'rgba(255,255,255,.55)'], [0.94, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,0)']]), blob = dot(128, [[0, 'rgba(255,255,255,.5)'], [0.7, 'rgba(255,255,255,.3)'], [0.85, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,0)']]);
    this.ghosts = [[-0.35, 0.05, '#66c8d8', blob], [-0.62, 0.11, '#4f8f86', ring], [-0.95, 0.035, '#ffb066', blob], [-1.35, 0.17, '#5a6fb0', ring]].map(([k, size, col, cv]) => { const s = spr(cv, size, new Color(col), { depthTest: false, opacity: 0 }); s.renderOrder = 20; return { s, k }; }); this.ghostGroup = new Group(); for (const g of this.ghosts) this.ghostGroup.add(g.s);
  }

  // ---------- Ferne Planeten ----------
  buildPlanets() {
    const geo = this.bin.add(new SphereGeometry(1, 48, 32)), ringGeo = this.bin.add(new RingGeometry(1.25, 2.25, 72, 1)), c = document.createElement('canvas'); c.width = 256; c.height = 4; const x = c.getContext('2d'); for (let i = 0; i < 256; i++) { const k = i / 256, a = k > 0.55 && k < 0.61 ? 0.04 : (0.35 + 0.6 * hash2(i >> 2, 3)) * smooth(0, 0.08, k) * smooth(1, 0.94, k); x.fillStyle = `rgba(236,214,170,${a})`; x.fillRect(i, 0, 1, 4); } const uv = ringGeo.attributes.uv, p = ringGeo.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, Math.hypot(p.getX(i), p.getY(i)) - 1.25, 0.5); const rt = this.tex(c);
    for (let i = 0; i < FAR_PLANETS; i++) {
      const u = { uSurf: { value: null }, uSun: { value: new Vector3() }, uRim: { value: new Vector3() }, uCam: { value: new Vector3() }, uCloudy: { value: 0 }, uVeil: { value: 1 }, uAir: { value: 1 } }, mesh = new Mesh(geo, this.bin.add(new ShaderMaterial({ vertexShader: PLANET_VS, fragmentShader: PLANET, uniforms: u, transparent: true }))), ring = new Mesh(ringGeo, this.bin.add(new MeshBasicMaterial({ map: rt, transparent: true, side: DoubleSide, depthWrite: false, color: new Color(0.7, 0.68, 0.62) }))); ring.rotation.set(1.15, 0.35, 0); mesh.add(ring); mesh.visible = false; mesh.renderOrder = 8; ring.renderOrder = 9; this.space.add(mesh); this.slots.push({ mesh, ring, u, id: null });
    }
  }
  /** Die zwei auffälligsten Nachbarn: das Reiseziel zuerst, dann was am größten erscheint */
  chooseFar(s) {
    let a = null, b = null, A = -1, B = -1; for (const k of BODY_LIST) { if (k === s.body || k.star) continue; bodyAbs(k, s.ut, this.q); const d = Math.hypot(this.q.x - s.abs.x, this.q.y - s.abs.y), w = k === s.target.body ? 9 : (k.R / d) * (k.par === s.body || k === s.body.par || k.par === s.body.par && !k.par.star ? 4 : 1); if (k !== s.target.body && !apparent(k.R, d) && !s.body.star && k.par?.star) continue; if (w > A) { b = a; B = A; a = k; A = w; } else if (w > B) { b = k; B = w; } }
    for (let i = 0; i < FAR_PLANETS; i++) { const k = i ? b : a, e = this.slots[i]; if (!k) { e.mesh.visible = false; e.id = null; continue; } if (e.id !== k.id) { e.id = k.id; e.u.uSurf.value = this.surface(k, 1024); hex(k.atmo ? k.atmo.haze : k.col[0], e.u.uRim.value); e.u.uAir.value = k.atmo ? 1 : 0.22; e.u.uCloudy.value = FEAT[k.id][0][3] ? 1 : 0; e.ring.visible = !!k.rings; } }
  }

  /**
   * Je Bild. `pos` ist der Ort des Schiffs über dem nahen Körper als geglättete Richtung und Höhe, `drift` die Kamerabewegung.
   */
  update(dt, s, view) {
    this.time.value += dt; const u = this.u, b = s.body; if (this.mainId !== b.id) this.setMain(b); if ((this.farT = (this.farT ?? 1) + dt) > 1.5) { this.farT = 0; this.chooseFar(s); }
    const h = Math.max(view.height, 9) / b.R, eye = 1 + h; u.uO.value.set(view.up.x * eye, view.up.y * eye, 0); u.uEye.value = eye; u.uC.value = h * (2 + h); u.uDens.value = s.air;
    const l = Math.hypot(s.abs.x, s.abs.y) || 1; this.sun.set(-s.abs.x / l, -s.abs.y / l, SUN_TILT).normalize(); const sunUp = this.sun.x * view.up.x + this.sun.y * view.up.y, day = smooth(-0.18, 0.22, sunUp);
    u.uHills.value = b.terr ? lerp(0.075, 0, smooth(150, 5200, view.height)) : 0; if (u.uHills.value) { const c = biomeAt(b, Math.atan2(view.up.y, view.up.x))?.col[1] ?? b.col[1]; hex(c, u.uLand.value); const dry = b.liquid && !isWater(b, Math.atan2(view.up.y, view.up.x)) ? smooth(0, 0.03, u.uHills.value) : 0; u.uDry.value += (dry - u.uDry.value) * (s.landed ? 1 : Math.min(1, dt * 1.5)); // die Weltkarte ist gröber als die Küste, ein Startplatz an Land soll nicht im Wasser stehen
      u.uHillR.value = Math.round(Math.atan2(view.up.y, view.up.x) * 60); }
    this.plasma += (smooth(0.35, 0.95, s.hot) - this.plasma) * Math.min(1, dt * 3); u.uPlasma.value = this.plasma * 0.8; const veil = s.air * lerp(0.35, 1, day); u.uSpace.value = 1 - veil; const seen = Math.asin(clamp(1 / eye, 0, 1)); this.block.value.set(-view.up.x, -view.up.y, 0, Math.cos(seen));
    for (const y of this.layers) { y.m.opacity = clamp(1 - veil * 1.15, 0, 1); y.p.visible = y.m.opacity > 0.01; y.p.position.copy(view.drift).multiplyScalar(-y.move * 60); }
    // Sonne: verschwindet hinter dem Horizont, wird in der Luft rötlich
    const dip = Math.acos(clamp(1 / eye, 0, 1)), alt = Math.asin(clamp(sunUp, -1, 1)) + dip, open = smooth(-0.02, 0.025, alt) * (b.id === 'venus' || b.id === 'titan' ? 1 - s.air * 0.96 : 1), size = clamp((7.48e9 / l) ** 0.6, 0.3, 1.7); this.sunOpen = open; this.sunWarm = s.air * smooth(0.5, 0, Math.max(0, sunUp)); for (let i = 0; i < 3; i++) { const q = this.sunSprites[i]; q.position.copy(this.sun).multiplyScalar(1000); q.visible = open > 0.01; q.material.opacity = open; q.scale.setScalar([62, 620, 330][i] * (i ? 0.6 + 0.4 * size : size)); }
    for (const e of this.slots) { if (!e.id) continue; const k = BODIES[e.id]; bodyAbs(k, s.ut, this.q); const dx = this.q.x - s.abs.x, dy = this.q.y - s.abs.y, d = Math.hypot(dx, dy), a = apparent(k.R, d); e.mesh.visible = a > 0; if (!a) continue; const z = (hash2(k.a % 1e5, 3) - 0.5) * 0.34 * Math.min(1, d / (k.R * 12)); this.v.set(dx / d, dy / d, z).normalize(); const low = this.v.x * -view.up.x + this.v.y * -view.up.y > Math.cos(seen); e.mesh.visible = !low; e.mesh.position.copy(this.v).multiplyScalar(R_PLANET); e.mesh.scale.setScalar(Math.tan(a) * R_PLANET); const free = u.uHills.value / 0.075, rise = Math.asin(clamp(this.v.x * view.up.x + this.v.y * view.up.y, -1, 1)) + dip - a; e.u.uVeil.value = (1 - veil * 0.72) * lerp(1, smooth(0.05, 0.15, rise), free); // hinter Bergen verschwinden sie
      bodyAbs(k, s.ut, this.q); const m = Math.hypot(this.q.x, this.q.y) || 1; e.u.uSun.value.set(-this.q.x / m, -this.q.y / m, SUN_TILT).normalize().transformDirection(this.space.matrixWorld); }
  }
  /** Linsenspiegelungen: gegenüber der Sonne, solange sie im Bild und nicht verdeckt ist */
  flare(camera, sunView, blocked, dt) {
    const front = sunView.z < -0.2, x = front ? sunView.x / -sunView.z : 9, y = front ? sunView.y / -sunView.z : 9, want = front && !blocked ? this.sunOpen * smooth(1.5, 0.35, Math.hypot(x, y)) : 0; this.glare += (want - this.glare) * Math.min(1, dt * 9); for (const g of this.ghosts) { g.s.position.set(x * g.k, y * g.k, -1); g.s.material.opacity = this.glare * 0.32; g.s.visible = this.glare > 0.01; }
  }
}
