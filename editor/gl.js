// Penggubah WebGL2: setiap lapisan -> gred/kesan/topeng -> adun -> peralihan. Preview dan eksport guna kod yang sama.
import { GPU, val, ease, visual, mainOf, clamp } from './core.js';
import { drawText } from './text.js';

const VS = `#version 300 es
out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}`;
const HEAD = `#version 300 es
precision highp float;precision highp sampler3D;in vec2 v;out vec4 O;
float h1(float n){return fract(sin(n)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
`;
const LAYER = HEAD + GPU.map((k, i) => `#define p_${k} P[${i}]`).join('\n') + `
uniform float P[${GPU.length}];uniform sampler2D T,C;uniform sampler3D L;
uniform vec2 R,S;uniform float k,time,A,gA;uniform vec4 X;uniform vec2 F;uniform int useC,useL,mask,minv,key,adj;uniform vec3 kc;uniform float lN;
const vec3 W=vec3(.2126,.7152,.0722);
vec4 raw(vec2 u){vec2 d=k*max(X.z,.001)*S;
 float e=min(min((u.x-p_cl)*d.x,(1.-p_cr-u.x)*d.x),min((u.y-p_ct)*d.y,(1.-p_cb-u.y)*d.y));
 vec2 q=clamp(u,.5/S,1.-.5/S);return texture(T,vec2(q.x,1.-q.y))*(adj==1?1.:clamp(e+.5,0.,1.));}
vec4 soft(vec2 u,float r){if(r<.0002)return raw(u);vec4 s=vec4(0);float n=0.;vec2 a=vec2(S.y/S.x,1.)*r;float j=h2(v*R)*6.283;
 for(int i=0;i<36;i++){float f=float(i),q=sqrt((f+.5)/36.),t=f*2.39996+j;s+=raw(u+vec2(cos(t),sin(t))*q*a);n+=1.;}return s/n;}
vec4 smp(vec2 u){vec4 c;
 if(p_fRad>0.){c=vec4(0);float j=h2(v*R);for(int i=0;i<20;i++)c+=raw(mix(u,vec2(.5),(float(i)+j)/20.*p_fRad*.35));return c/20.;}
 c=soft(u,p_blur*p_blur*.12);
 if(p_shp>0.){vec2 d=1.2/S;vec4 b=(raw(u+vec2(d.x,0))+raw(u-vec2(d.x,0))+raw(u+vec2(0,d.y))+raw(u-vec2(0,d.y)))*.25;c.rgb=clamp(c.rgb+(c.rgb-b.rgb)*p_shp*2.5,0.,c.a);}
 return c;}
vec3 hsv(vec3 c){vec4 K=vec4(0,-1./3.,2./3.,-1),p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g)),q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y);return vec3(abs(q.z+(q.w-q.y)/(6.*d+1e-5)),d/(q.x+1e-5),q.x);}
vec3 rgb(vec3 c){vec3 p=abs(fract(c.xxx+vec3(1,2./3.,1./3.))*6.-3.);return c.z*mix(vec3(1),clamp(p-1.,0.,1.),c.y);}
vec3 whl(float x,float y){return vec3(x,-.5*x+.866*y,-.5*x-.866*y);}
vec3 grade(vec3 c){
 c*=exp2(p_ex*.4545);
 c*=1.+vec3(.22,.02,-.24)*p_te+vec3(.1,-.12,.1)*p_ti;
 vec3 li=whl(p_lX,p_lY)*.18+p_lL*.25,ga=whl(p_mX,p_mY)*.35+p_mL*.7,gn=1.+whl(p_gX,p_gY)*.35+p_gL*.6;
 c=c*gn+li*(1.-clamp(c,0.,1.));c=pow(max(c,0.),exp2(-ga));
 float y=dot(c,W);
 c+=p_sh*.32*(1.-smoothstep(0.,.55,y))*(.25+c)+p_hi*.32*smoothstep(.45,1.,y)*c+p_wh*.3*smoothstep(.65,1.,y)+p_bl*.2*(1.-smoothstep(0.,.3,y));
 c=(c-.435)*(p_co>0.?1.+p_co*1.2:1.+p_co*.8)+.435;
 if(useC==1){c=clamp(c,0.,1.);c=vec3(texture(C,vec2(c.r*.99609+.00195,.5)).r,texture(C,vec2(c.g*.99609+.00195,.5)).g,texture(C,vec2(c.b*.99609+.00195,.5)).b);}
 y=dot(c,W);float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));
 c=mix(vec3(y),c,max(0.,1.+p_sa+p_vi*(1.-clamp(mx-mn,0.,1.))*(p_vi>0.?1.2:1.)));
 if(p_ah!=0.||p_as!=0.||p_al!=0.){vec3 q=hsv(clamp(c,0.,1.));float d=abs(fract(q.x-p_qh/360.+.5)-.5)*360.;
  float m=(1.-smoothstep(p_qw*.5,p_qw*.5+18.,d))*smoothstep(p_qs-.05,p_qs+.05,q.y)*smoothstep(.02,.1,q.z);
  vec3 z=rgb(vec3(fract(q.x+p_ah/360.+1.),clamp(q.y*(1.+p_as),0.,1.),q.z));z*=1.+p_al*.8;c=mix(c,z,m);}
 if(useL==1){vec3 z=clamp(c,0.,1.);c=mix(c,texture(L,z*(lN-1.)/lN+.5/lN).rgb,p_li);}
 c=c*(1.-p_fa*.25)+p_fa*.13;
 if(p_fPos>0.){float n=mix(24.,3.,p_fPos);c=floor(c*n+.5)/n;}
 return clamp(c,0.,1.);}
void main(){vec2 q=vec2(v.x,1.-v.y);
 vec2 d=(q-.5-X.xy)*R;float a=radians(X.w),cs=cos(a),sn=sin(a);
 if(p_fShk>0.){float t=time*9.;d+=(vec2(sin(t*1.7)+sin(t*2.9+1.),cos(t*2.1)+sin(t*3.3))*.012)*p_fShk*R.y;}
 d=vec2(cs*d.x+sn*d.y,-sn*d.x+cs*d.y);
 float z=k*max(X.z,.001)*(1.+p_fPul*.12*pow(.5+.5*sin(time*6.283*2.),6.))*(1.+p_fShk*.04);
 vec2 u=adj==1?q:d/(z*S)*F+.5;vec2 lu=u;
 if(adj==1&&(p_fPul>0.||p_fShk>0.))u=(d/(z*S))+.5;
 if(p_fFsh>0.){vec2 e=u-.5;u=.5+e*(1.+dot(e,e)*2.*p_fFsh)/(1.+.5*p_fFsh);}
 if(p_fMir>.5)u.x=u.x>.5?1.-u.x:u.x;
 if(p_fKal>.5){vec2 e=u-.5;float r=length(e),t=mod(atan(e.y,e.x)+time*.2,1.0472);u=.5+r*vec2(cos(abs(t-.5236)),sin(abs(t-.5236)));}
 if(p_fWav>0.)u+=vec2(sin(u.y*18.+time*5.),cos(u.x*14.+time*4.))*.018*p_fWav;
 if(p_fPix>0.){vec2 n=vec2(S.x/S.y,1.)*mix(220.,14.,sqrt(p_fPix));u=(floor(u*n)+.5)/n;}
 float tk=floor(time*14.);
 if(p_fGli>0.){float b=floor(u.y*mix(8.,26.,h1(tk)));if(h2(vec2(b,tk))<p_fGli*.45)u.x+=(h2(vec2(tk,b))-.5)*.22*p_fGli;}
 if(p_fVhs>0.){u.x+=(sin(u.y*90.+time*20.)*.0016+(h2(vec2(floor(u.y*240.),tk))-.5)*.006)*p_fVhs;u.x+=smoothstep(.02,0.,abs(fract(u.y-time*.13)-.5))*.02*p_fVhs;}
 vec4 c=smp(u);float sp=p_fRgb*.02+p_fVhs*.005+p_fGli*.012*step(.4,h1(tk+3.));
 if(sp>0.){vec4 a1=smp(u+vec2(sp,0)),b1=smp(u-vec2(sp,0));c=vec4(a1.r,c.g,b1.b,max(c.a,max(a1.a,b1.a)));}
 if(p_fGlo>0.){vec4 g=soft(u,.05);c.rgb=min(vec3(c.a),c.rgb+max(g.rgb-.25,0.)*p_fGlo*.9);}
 float al=c.a;vec3 g=al>0.?c.rgb/al:vec3(0);
 if(key==1){vec2 e=vec2(-.1146*g.r-.3854*g.g+.5*g.b,.5*g.r-.4542*g.g-.0458*g.b),f=vec2(-.1146*kc.r-.3854*kc.g+.5*kc.b,.5*kc.r-.4542*kc.g-.0458*kc.b);
  float m=smoothstep(p_kT,p_kT+p_kS,distance(e,f));al*=m;
  float s=max(0.,dot(e,normalize(f+1e-5))-.02)*p_kP;vec3 n=normalize(kc+1e-4);if(kc.g>kc.r&&kc.g>kc.b)g.g=mix(g.g,min(g.g,max(g.r,g.b)),p_kP);else if(kc.b>kc.r&&kc.b>kc.g)g.b=mix(g.b,min(g.b,max(g.r,g.g)),p_kP);else g-=n*s;}
 g=grade(g);
 if(p_vig!=0.){float w=smoothstep(.35,1.05,length((lu-.5)*vec2(1.15,1.15))*1.3);g*=p_vig>0.?1.-w*p_vig:1.;g+=p_vig<0.?-p_vig*w:0.;}
 if(p_fLek>0.){float w=smoothstep(.75,0.,distance(lu,vec2(.5+.7*sin(time*.6),.1+.3*cos(time*.43))));g=1.-(1.-g)*(1.-vec3(1.,.42,.16)*w*p_fLek*.8);}
 if(p_fVhs>0.)g*=1.-.12*p_fVhs*step(.5,fract(q.y*270.));
 if(p_grain>0.)g+=(h2(q*R+fract(time)*61.)-.5)*.28*p_grain*(1.-abs(dot(g,W)-.5));
 if(mask>0){vec2 e=lu-vec2(p_mx,p_my);e.x*=S.x/S.y;float b=radians(p_ma);e=vec2(cos(b)*e.x+sin(b)*e.y,-sin(b)*e.x+cos(b)*e.y);vec2 hs=vec2(p_mw*S.x/S.y,p_mh)*.5;float m,f=max(p_mf*.5,.0015);
  if(mask==1)m=(length(e/hs)-1.)*min(hs.x,hs.y);else if(mask==2){vec2 w=abs(e)-hs;m=length(max(w,0.))+min(max(w.x,w.y),0.);}else if(mask==3)m=e.y;else m=abs(e.y)-hs.y;
  m=1.-smoothstep(-f,f,m);al*=minv==1?1.-m:m;}
 al*=clamp(A,0.,1.);O=vec4(clamp(g,0.,1.)*al,al);}`;
export const BLENDS = { normal: 'Biasa', multiply: 'Darab', screen: 'Skrin', overlay: 'Tindih', soft: 'Cahaya lembut', add: 'Tambah', dodge: 'Dodge', darken: 'Gelapkan', lighten: 'Cerahkan', diff: 'Beza', color: 'Warna sahaja' };
const BLEND = HEAD + `uniform sampler2D B,T;uniform int m;
void main(){vec4 b=texture(B,v),s=texture(T,v);if(m==0||s.a<=0.){O=s+b*(1.-s.a);return;}
vec3 x=b.a>0.?b.rgb/b.a:vec3(0),y=s.rgb/s.a,r;
if(m==1)r=x*y;else if(m==2)r=1.-(1.-x)*(1.-y);else if(m==3)r=mix(2.*x*y,1.-2.*(1.-x)*(1.-y),step(.5,x));else if(m==4)r=mix(x-(1.-2.*y)*x*(1.-x),x+(2.*y-1.)*(sqrt(x)-x),step(.5,y));
else if(m==5)r=min(x+y,1.);else if(m==6)r=min(x/max(1.-y,.001),1.);else if(m==7)r=min(x,y);else if(m==8)r=max(x,y);else if(m==9)r=abs(x-y);else r=clamp(y+dot(x-y,vec3(.2126,.7152,.0722)),0.,1.);
O=vec4(mix(b.rgb,(r*b.a+y*(1.-b.a)),s.a),b.a+s.a*(1.-b.a));}`;
export const TRANS = { fade: 'Larut', black: 'Ke hitam', white: 'Kilat putih', slideL: 'Tolak kiri', slideU: 'Tolak atas', cover: 'Tindih', wipe: 'Sapu', diag: 'Sapu serong', circle: 'Bulatan', zoom: 'Zoom masuk', whip: 'Libas', spin: 'Pusing', glitch: 'Glitch', blur: 'Kabur', pixel: 'Piksel', blinds: 'Bidai', ripple: 'Riak', burn: 'Bakar' };
const TRANSF = HEAD + `uniform sampler2D B,T;uniform float p;uniform int m;uniform float ar;
vec4 a(vec2 u){return texture(B,u);}vec4 b(vec2 u){return texture(T,u);}
vec4 in1(vec2 u,bool s){vec2 w=1.-abs(1.-mod(u,2.));return s?b(w):a(w);}
float ns(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
void main(){float e=p*p*(3.-2.*p),t=1.-abs(2.*p-1.);vec2 c=v-.5;vec4 r;bool s=p>.5;
if(m==0)r=mix(a(v),b(v),e);
else if(m==1)r=s?b(v)*(2.*p-1.):a(v)*(1.-2.*p);
else if(m==2)r=mix(s?b(v):a(v),vec4(1),t*t);
else if(m==3)r=v.x<1.-e?a(v+vec2(e,0)):b(v-vec2(1.-e,0));
else if(m==4)r=v.y>e?a(v-vec2(0,e)):b(v+vec2(0,1.-e));
else if(m==5){r=v.x<1.-e?a(v)*(1.-.35*e):b(v-vec2(1.-e,0));}
else if(m==6)r=mix(b(v),a(v),smoothstep(-.02,.02,v.x-e*1.04+.02));
else if(m==7)r=mix(b(v),a(v),smoothstep(-.03,.03,(v.x+1.-v.y)*.5-e*1.06+.03));
else if(m==8)r=mix(b(v),a(v),smoothstep(-.01,.01,length(c*vec2(ar,1.))-e*length(vec2(ar,1.))*.52));
else if(m==9){vec4 q=vec4(0);for(int i=0;i<16;i++){float z=(float(i)+h2(gl_FragCoord.xy))/16.*t*.25;q+=in1(.5+c*(s?mix(.6,1.,2.*p-1.):1.-.7*p)*(1.-z),s);}r=q/16.;}
else if(m==10){vec4 q=vec4(0);float o=(s?-1.:0.)+e;for(int i=0;i<20;i++)q+=in1(v+vec2(o+((float(i)+h2(gl_FragCoord.xy))/20.-.5)*t*.35,0),s);r=q/20.;}
else if(m==11){float g=(s?e-1.:e)*2.6;vec2 q=c*vec2(ar,1.);vec4 w=vec4(0);for(int i=0;i<12;i++){float h=g+(float(i)/12.-.5)*t*.5;w+=in1(mat2(cos(h),sin(h),-sin(h),cos(h))*q*(1.-.3*t)/vec2(ar,1.)+.5,s);}r=w/12.;}
else if(m==12){float k=floor(p*18.),y=floor(v.y*22.);float o=(h2(vec2(y,k))-.5)*.35*t*step(.45,h2(vec2(k,y)));vec2 u=fract(v+vec2(o,0));float d=.025*t;vec4 A=s?b(u):a(u);r=vec4((s?b(u+vec2(d,0)):a(u+vec2(d,0))).r,A.g,(s?b(u-vec2(d,0)):a(u-vec2(d,0))).b,A.a);}
else if(m==13){vec4 q=vec4(0);for(int i=0;i<32;i++){float f=float(i),w=f*2.4+h2(gl_FragCoord.xy)*6.28;vec2 u=v+vec2(cos(w)/ar,sin(w))*sqrt(f/32.)*t*.09;q+=mix(in1(u,false),in1(u,true),e);}r=q/32.;}
else if(m==14){vec2 n=vec2(ar,1.)*mix(300.,12.,t);vec2 u=(floor(v*n)+.5)/n;r=mix(a(u),b(u),step(.5,p));}
else if(m==15)r=fract(v.y*9.)<e*1.02?b(v):a(v);
else if(m==16){float d=length(c*vec2(ar,1.));vec2 u=v+normalize(c+1e-4)*sin(d*40.-p*22.)*.025*t;r=mix(in1(u,false),in1(u,true),e);}
else{float n=ns(v*vec2(ar,1.)*7.)*.65+ns(v*vec2(ar,1.)*21.)*.35,d=n-p*1.2+.1;r=d<0.?b(v):a(v);r.rgb+=vec3(1.,.45,.1)*smoothstep(.1,0.,abs(d))*step(.01,t);r=min(r,1.);}
O=r;}`;
const COPY = HEAD + `uniform sampler2D T;uniform float dz,al;void main(){vec4 c=texture(T,v);O=al>.5?c:vec4(c.rgb+(h2(gl_FragCoord.xy)-.5)*dz,1);}`;
const FILL = HEAD + `uniform sampler2D T;uniform vec2 sc;void main(){vec4 s=vec4(0);for(int i=0;i<25;i++){vec2 o=(vec2(i%5,i/5)-2.)*.035;s+=texture(T,(v-.5)*sc*.9+.5+o*sc);}O=vec4(s.rgb/25.*.62,1);}`;

const ANIM = { fade: 'Pudar', up: 'Naik', down: 'Turun', left: 'Dari kiri', right: 'Dari kanan', pop: 'Letus', zoom: 'Zoom besar', spin: 'Pusing', drop: 'Jatuh melantun', type: 'Menaip', word: 'Kata demi kata' };
export { ANIM };
/** Transformasi akhir termasuk animasi masuk/keluar. */
export function xform(c, t) {
  let x = val(c, 'x', t), y = val(c, 'y', t), s = val(c, 's', t), r = val(c, 'r', t), o = val(c, 'o', t);
  const go = (a, u) => { // u: 1 = di tempatnya, 0 = hilang
    if (!a || u >= 1) return; const e = ease.out(u), f = 1 - e;
    if (a.type === 'type' || a.type === 'word') return;
    o *= clamp(u * 2, 0, 1);
    if (a.type === 'up') y += f * .18; if (a.type === 'down') y -= f * .18; if (a.type === 'left') x -= f * .5; if (a.type === 'right') x += f * .5;
    if (a.type === 'pop') s *= .3 + .7 * ease.back(u); if (a.type === 'zoom') s *= 1 + f * .8; if (a.type === 'spin') { r -= f * 180; s *= .2 + .8 * e; }
    if (a.type === 'drop') y -= (1 - ease.bounce(u)) * .5;
  };
  const a = c.anim || {}; if (a.in) go(a.in, clamp(t / a.in.d, 0, 1)); if (a.out) go(a.out, clamp((c.dur - t) / a.out.d, 0, 1));
  if (a.loop) { const q = t * Math.PI * 2; if (a.loop === 'float') y += Math.sin(q * .5) * .012; if (a.loop === 'pulse') s *= 1 + .05 * Math.sin(q); if (a.loop === 'swing') r += 5 * Math.sin(q * .7); if (a.loop === 'zoomin') s *= 1 + .18 * t / c.dur; if (a.loop === 'zoomout') s *= 1.18 - .18 * t / c.dur; if (a.loop === 'pan') { s *= 1.15; x += .06 * (1 - 2 * t / c.dur); } }
  return { x, y, s, r, o };
}
export const curveY = (pts, x) => { // Hermite monoton
  const n = pts.length; if (x <= pts[0][0]) return pts[0][1]; if (x >= pts[n - 1][0]) return pts[n - 1][1];
  const d = [], m = []; for (let i = 0; i < n - 1; i++) d[i] = (pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]);
  for (let i = 0; i < n; i++) m[i] = i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  let i = 0; while (x > pts[i + 1][0]) i++;
  const h = pts[i + 1][0] - pts[i][0], u = (x - pts[i][0]) / h, u2 = u * u, u3 = u2 * u;
  return clamp((2 * u3 - 3 * u2 + 1) * pts[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (3 * u2 - 2 * u3) * pts[i + 1][1] + (u3 - u2) * h * m[i + 1], 0, 1);
};

/** Lapisan aktif pada masa t, dari bawah ke atas. */
export function layersAt(p, t) {
  const out = [];
  for (const tr of p.tracks) {
    if (tr.type === 'audio' || tr.hide) continue;
    const L = tr.clips;
    if (tr.type === 'main') {
      let hit = null;
      for (let i = 0; i < L.length - 1; i++) { const c = L[i], cut = c.start + c.dur; if (c.tr && Math.abs(t - cut) < c.tr.d / 2) { hit = { trans: c.tr, a: c, b: L[i + 1], p: (t - cut) / c.tr.d + .5 }; break; } }
      if (!hit) { const c = L.find(c => t >= c.start - 1e-6 && t < c.start + c.dur - 1e-6); if (c) hit = { a: c }; }
      if (hit) out.push(hit);
    } else for (const c of L) if (visual(c) && t >= c.start - 1e-6 && t < c.start + c.dur - 1e-6) out.push({ a: c });
  }
  return out;
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    const g = this.g = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!g) throw Error('Pelayar ini tidak menyokong WebGL2.');
    this.f16 = !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float'));
    this.tex = new Map(); this.txt = document.createElement('canvas'); this.build();
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.f16 = !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float')); this.tex.clear(); this.build(); const { w, h } = this; this.w = 0; this.resize(w, h); });
  }
  build() {
    const g = this.g; g.bindVertexArray(g.createVertexArray());
    this.pr = {}; for (const [n, f] of Object.entries({ layer: LAYER, blend: BLEND, trans: TRANSF, copy: COPY, fill: FILL })) this.pr[n] = this.prog(f, n);
    this.black = this.newTex(); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4));
    this.black3 = g.createTexture(); g.bindTexture(g.TEXTURE_3D, this.black3); g.texImage3D(g.TEXTURE_3D, 0, g.RGBA8, 1, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4));
  }
  prog(fs, n) {
    const g = this.g, p = g.createProgram();
    for (const [ty, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, fs]]) { const h = g.createShader(ty); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw Error(n + ': ' + g.getShaderInfoLog(h)); g.attachShader(p, h); }
    g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(n + ': ' + g.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const q = g.getActiveUniform(p, i).name; u[q.replace('[0]', '')] = g.getUniformLocation(p, q); }
    return { p, u };
  }
  newTex() { const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b); return t; }
  fbo(w, h, f16 = this.f16) {
    const g = this.g, t = this.newTex(); f16 ? g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, w, h, 0, g.RGBA, g.HALF_FLOAT, null) : g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null);
    const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0);
    if (f16 && g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) { this.f16 = false; g.deleteTexture(t); g.deleteFramebuffer(f); return this.fbo(w, h, false); }
    return { t, f, w, h };
  }
  resize(w, h) {
    if (w === this.w && h === this.h) return; const g = this.g;
    for (const f of this.fb || []) { g.deleteTexture(f.t); g.deleteFramebuffer(f.f); }
    this.w = this.canvas.width = this.txt.width = w; this.h = this.canvas.height = this.txt.height = h;
    this.fb = [0, 1, 2, 3, 4].map(() => this.fbo(w, h)); this.small = this.fbo(192, 192, false); this.fb.push(this.small);
    for (const e of this.tex.values()) e.stamp = null;
  }
  pass(n, dst, tx, set) {
    const g = this.g, { p, u } = this.pr[n]; g.useProgram(p); g.bindFramebuffer(g.FRAMEBUFFER, dst ? dst.f : null); g.viewport(0, 0, dst ? dst.w : this.w, dst ? dst.h : this.h);
    tx.forEach(([k, t, d3], i) => { if (!u[k]) return; g.activeTexture(g.TEXTURE0 + i); g.bindTexture(d3 ? g.TEXTURE_3D : g.TEXTURE_2D, t); g.uniform1i(u[k], i); });
    set?.(u, g); g.drawArrays(g.TRIANGLES, 0, 3);
  }
  upload(id, src, stamp) {
    const g = this.g; let e = this.tex.get(id); if (!e) this.tex.set(id, e = { t: this.newTex() });
    if (stamp == null || e.stamp !== stamp) { g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, e.t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); e.stamp = stamp; e.w = src.width; e.h = src.height; }
    e.used = this.tick; return e;
  }
  curveTex(c) {
    const key = 'cv' + c.id, st = JSON.stringify(c.curves), g = this.g; let e = this.tex.get(key); if (!e) this.tex.set(key, e = { t: this.newTex() }); e.used = this.tick;
    if (e.stamp !== st) {
      const d = new Uint8Array(1024), id = [[0, 0], [1, 1]], q = c.curves;
      for (let i = 0; i < 256; i++) { const x = curveY(q.m || id, i / 255);['r', 'g', 'b'].forEach((k, j) => d[i * 4 + j] = Math.round(255 * curveY(q[k] || id, x))); d[i * 4 + 3] = 255; }
      g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, e.t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 256, 1, 0, g.RGBA, g.UNSIGNED_BYTE, d); e.stamp = st;
    } return e.t;
  }
  lutTex(id, lut) {
    const g = this.g; let e = this.tex.get('lut' + id); if (e) return e.used = this.tick, e.t; e = { t: g.createTexture(), used: this.tick, d3: true }; this.tex.set('lut' + id, e);
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_3D, e.t); for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_R, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_3D, a, b);
    g.texImage3D(g.TEXTURE_3D, 0, g.RGBA8, lut.n, lut.n, lut.n, 0, g.RGBA, g.UNSIGNED_BYTE, lut.data); return e.t;
  }
  /** Lukis satu klip ke dst. under = tekstur komposit di bawah (lapisan pelarasan). */
  layer(p, c, t, dst, frames, under) {
    const lt = t - c.start; let X = xform(c, clamp(lt, 0, c.dur)), T, sw = this.w, sh = this.h, k = 1, F = [1, 1];
    if (c.kind === 'text' || c.kind === 'shape') {
      const st = drawText(this.txt, p, c, clamp(lt, 0, c.dur), X, this.tex.get(c.id)?.stamp); T = this.upload(c.id, this.txt, st).t; X = { x: 0, y: 0, s: 1, r: 0, o: X.o };
    } else if (c.kind === 'adjust') T = under;
    else {
      const f = frames(c, t); if (!f) return false; T = f.t; sw = f.w; sh = f.h; const a = this.w / sw, b = this.h / sh; k = c.fit === 'cover' ? Math.max(a, b) : Math.min(a, b); F = [c.fh ? -1 : 1, c.fv ? -1 : 1];
    }
    const lut = c.lut && this.getLut?.(c.lut), kc = c.key ? [1, 3, 5].map(i => parseInt(c.key.slice(i, i + 2), 16) / 255) : [0, 0, 0];
    this.pass('layer', dst, [['T', T], ['C', c.curves ? this.curveTex(c) : this.black], ['L', lut ? this.lutTex(c.lut, lut) : this.black3, 1]], (u, g) => {
      g.uniform1fv(u.P, GPU.map(q => val(c, q, lt))); g.uniform2f(u.R, this.w, this.h); g.uniform2f(u.S, sw, sh); g.uniform1f(u.k, k); g.uniform1f(u.time, Math.max(0, lt)); g.uniform1f(u.A, X.o);
      g.uniform4f(u.X, X.x, X.y, X.s, X.r); g.uniform2f(u.F, ...F); g.uniform1i(u.useC, c.curves ? 1 : 0); g.uniform1i(u.useL, lut ? 1 : 0); g.uniform1f(u.lN, lut ? lut.n : 1);
      g.uniform1i(u.mask, c.mask || 0); g.uniform1i(u.minv, c.minv ? 1 : 0); g.uniform1i(u.key, c.key ? 1 : 0); g.uniform3f(u.kc, ...kc); g.uniform1i(u.adj, c.kind === 'adjust' ? 1 : 0);
    }); return true;
  }
  clear(f, c = [0, 0, 0, 0]) { const g = this.g; g.bindFramebuffer(g.FRAMEBUFFER, f.f); g.clearColor(...c); g.clear(g.COLOR_BUFFER_BIT); }
  /** frames(c,t) memulangkan {t,w,h} tekstur bingkai semasa klip. */
  draw(p, t, frames) {
    if (this.lost) return; this.tick = (this.tick || 0) + 1; const g = this.g; g.disable(g.BLEND);
    let [A, B, L, M, N] = this.fb; const bg = [1, 3, 5].map(i => parseInt(p.bg.slice(i, i + 2), 16) / 255);
    this.clear(A, [...bg, 1]); const ls = layersAt(p, t), m = mainOf(p);
    const one = (c, dst) => { // klip + latar kabur, legap
      if (p.bgBlur && (c.kind === 'video' || c.kind === 'image')) { const f = frames(c, t); if (f) { const a = f.w / f.h, b = this.w / this.h; this.pass('fill', this.small, [['T', f.t]], (u) => g.uniform2f(u.sc, a > b ? b / a : 1, a > b ? 1 : a / b)); this.pass('fill', dst, [['T', this.small.t]], u => g.uniform2f(u.sc, 1, 1)); } else this.clear(dst, [...bg, 1]); }
      else this.clear(dst, [...bg, 1]);
    };
    const comp = (c, under) => { if (!this.layer(p, c, t, L, frames, under.t)) return under; const o = under === A ? B : under === B ? A : under === M ? N : M; this.pass('blend', o, [['B', under.t], ['T', L.t]], u => g.uniform1i(u.m, Math.max(0, Object.keys(BLENDS).indexOf(c.blend || 'normal')))); return o; };
    let cur = A;
    for (const l of ls) {
      const isMain = m.clips.includes(l.a);
      if (l.trans) {
        // a -> A/B, salin ke small tidak cukup; guna M/N untuk b
        one(l.a, A); let ra = comp(l.a, A); one(l.b, M); let rb = comp(l.b, M); const o = ra === A ? B : A;
        this.pass('trans', o, [['B', ra.t], ['T', rb.t]], u => { g.uniform1f(u.p, clamp(l.p, 0, 1)); g.uniform1i(u.m, Math.max(0, Object.keys(TRANS).indexOf(l.trans.type))); g.uniform1f(u.ar, this.w / this.h); }); cur = o;
      } else { if (isMain) { one(l.a, A); cur = A; } cur = comp(l.a, cur); }
    }
    this.out = cur; this.pass('copy', null, [['T', cur.t]], u => { g.uniform1f(u.dz, 1 / 255); g.uniform1f(u.al, 0); });
    if (this.tick % 120 === 0) for (const [k, e] of this.tex) if (this.tick - e.used > 240) { g.deleteTexture(e.t); this.tex.delete(k); }
  }
  /** Piksel kecil untuk skop. */
  pixels() { const g = this.g; this.pass('copy', this.small, [['T', this.out.t]], u => { g.uniform1f(u.dz, 0); g.uniform1f(u.al, 1); }); const d = new Uint8Array(192 * 192 * 4); g.readPixels(0, 0, 192, 192, g.RGBA, g.UNSIGNED_BYTE, d); return d; }
  destroy() { this.g.getExtension('WEBGL_lose_context')?.loseContext(); }
}
export function parseCube(txt) {
  let n = 0; const v = []; for (const l of txt.split('\n')) { const s = l.trim(); if (!s || s[0] === '#') continue; if (s.startsWith('LUT_3D_SIZE')) n = +s.split(/\s+/)[1]; else if (/^[-\d.]/.test(s)) { const q = s.split(/\s+/).map(Number); v.push(q[0], q[1], q[2]); } }
  if (!n || n > 65 || v.length !== n ** 3 * 3) throw Error('Fail .cube ini bukan LUT 3D yang sah.');
  const data = new Uint8Array(n ** 3 * 4); for (let i = 0; i < n ** 3; i++) { for (let j = 0; j < 3; j++) data[i * 4 + j] = Math.round(255 * clamp(v[i * 3 + j], 0, 1)); data[i * 4 + 3] = 255; } return { n, data };
}
