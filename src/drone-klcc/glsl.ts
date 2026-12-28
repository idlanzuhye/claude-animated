// Every surface shares one analytic dusk sky, so reflections, haze and light always agree. Colours are linear and HDR.
export const COMMON = /* glsl */ `
#define PI 3.14159265
const vec3 SUNH = normalize(vec3(-0.966, 0.0, -0.259)); // the sun has just set, azimuth 285
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float hash1(float n){ return hash(vec2(n, n * .37 + 7.1)); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<5;i++){ s += a*noise(p); p = mat2(1.6,1.2,-1.2,1.6)*p + 3.7; a *= .5; } return s; }
vec3 sky(vec3 d){
  float y = max(d.y, 0.);
  float c = dot(normalize(vec3(d.x, 0., d.z) + 1e-5), SUNH), az = .5 + .5*c;
  vec3 hor = mix(vec3(.12,.13,.23), vec3(1.05,.40,.13), pow(az, 3.));
  vec3 low = mix(vec3(.09,.11,.23), vec3(.52,.20,.21), pow(az, 2.));
  vec3 mid = mix(vec3(.045,.075,.19), vec3(.12,.11,.25), az);
  vec3 zen = vec3(.014,.034,.105);
  vec3 col = mix(hor, low, smoothstep(0., .11, y));
  col = mix(col, mid, smoothstep(.07, .33, y));
  col = mix(col, zen, smoothstep(.25, .9, y));
  return col + vec3(1.5,.55,.14) * pow(max(c,0.), 10.) * exp(-y*13.);
}
vec3 haze(vec3 col, vec3 world){
  vec3 v = world - cameraPosition; float d = length(v); v /= d;
  float f = 1. - exp(-pow(d / 5000., 1.25));
  return mix(col, sky(normalize(vec3(v.x, .012, v.z))) * mix(.78, 1., smoothstep(3500., 11000., d)), f);
}
`;

export const SKY_V = /* glsl */ `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 500., 1.); gl_Position = vec4(p.xy, 0., p.w); }`;
export const SKY_F = COMMON + /* glsl */ `
varying vec3 vD; uniform float uT;
void main(){
  vec3 d = normalize(vD), c = sky(d);
  if (d.y > .005) {
    vec2 p = d.xz / (d.y + .16) * 1.25 + vec2(uT*.006, 0.);
    float w = fbm(p*1.3 + 2.*fbm(p*.7)), a = smoothstep(.47, .78, w) * smoothstep(.01, .16, d.y) * (1. - .55*smoothstep(.4, 1., d.y));
    float s = .5 + .5*dot(normalize(vec3(d.x,0.,d.z)), SUNH), thin = smoothstep(.85, .5, w);
    vec3 lit = mix(vec3(.065,.075,.16), vec3(.95,.30,.17), pow(s, 2.2) * exp(-d.y*1.5)) * (.55 + .75*thin);
    c = mix(c, lit, a * .82);
  }
  vec2 sp = d.xz/(d.y+.4)*260.; float st = hash(floor(sp)); c += vec3(.8,.9,1.) * step(.9985, st) * exp(-dot(fract(sp)-.5, fract(sp)-.5)*60.) * smoothstep(.45, .9, d.y) * .5 * hash(floor(sp)+3.);
  gl_FragColor = vec4(c, 1.);
}`;

export const CITY_V = /* glsl */ `attribute vec4 aB; flat varying vec4 vB; varying vec3 vW, vN; void main(){ vB = aB; vW = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
// aB: seed, top, kind (0 low house, 1 office glass, 2 concrete flats, 3 Petronas, 4 Merdeka 118, 5 steel, 6 KL Tower, 7 plain, 8 mall), base
export const CITY_F = COMMON + /* glsl */ `
flat varying vec4 vB; varying vec3 vW, vN; uniform float uT;
// lights in grid cells; far away, cells merge into bigger ones so that the city glitters without flickering
vec2 cells(vec2 g, float seed, float p, out float tone){
  float fw = max(length(dFdx(g)), length(dFdy(g))), lod = log2(max(fw*1.7, 1.)), l0 = floor(lod), k = lod - l0; float v = 0.; tone = 0.;
  for (int i=0;i<2;i++){ float s = exp2(l0 + float(i)), w = i==0 ? 1.-k : k; vec2 id = floor(g/s);
    float h = hash(id + seed*91.7 + s*3.1), row = hash(vec2(id.y, seed*37.+s)), q = clamp(p*(.35 + 1.3*row), 0., .97);
    float on = step(1.-q, h) * (.45 + .9*hash(id*1.7 + seed)); v += w * mix(q*.8, on, 1./sqrt(s)); tone += w * hash(id*2.3 + 5. + seed); }
  return vec2(v, fw);
}
float box(float x, float a, float b, float fw){ fw = max(fw, .02); float m = b-a; return mix(smoothstep(a-fw,a+fw,x)*(1.-smoothstep(b-fw,b+fw,x)), m, smoothstep(.35,.9,fw)); }
void main(){
  vec3 n = normalize(vN), v = normalize(vW - cameraPosition); if (dot(n,v) > 0.) n = -n;
  float seed = vB.x, top = vB.y, kind = vB.z, wall = 1. - step(.6, abs(n.y)), dist = length(vW - cameraPosition);
  vec3 tan_ = normalize(cross(vec3(0,1,0), n) + vec3(1e-5,0,0)); float u = dot(vW, tan_), y = vW.y;
  vec3 amb = mix(vec3(.030,.027,.040), vec3(.075,.10,.20), .5+.5*n.y) * (.40 + .60*smoothstep(0., 70., y)) + vec3(1.0,.40,.18)*.36*pow(max(dot(n,SUNH),0.),1.3);
  vec3 street = vec3(1.,.56,.22) * .22 * exp(-y/9.);
  vec3 r = reflect(v, n); r.y = abs(r.y); float fres = pow(1. - max(dot(-v,n),0.), 4.);
  vec3 alb, col; float tone; vec3 warm = vec3(1.,.66,.33), white = vec3(1.,.86,.66), cool = vec3(.72,.88,1.);
  if (kind > 2.5 && kind < 3.5) {              // stainless steel and ribbon windows
    float fl = 4.06, gy = y/fl, fy = fract(gy), fw = fwidth(gy);
    float rib = box(fy, .30, .74, fw), mull = 1. - .55*box(fract(u/1.4), .0, .10, fwidth(u/1.4));
    vec3 nn = normalize(n + vec3(0., (fy < .3 ? .55 : -.35) * (1.-smoothstep(.3,.8,fw)), 0.)), rr = reflect(v, nn); rr.y = abs(rr.y);
    float bay = .35 + .65*pow(abs(dot(n, normalize(vec3(v.x,0.,v.z)))), 1.4);
    vec3 sr = sky(rr); sr = mix(sr, vec3(dot(sr, vec3(.3,.5,.2))), .45); vec3 steel = sr * (.16 + .46*bay) + amb * .28;
    float fd = exp(-max(y-30.,0.)/60.)*.20;
    float s[6]; s[0]=240.; s[1]=295.; s[2]=325.; s[3]=355.; s[4]=370.; s[5]=400.;
    for (int i=0;i<6;i++) if (y > s[i]-1.) fd += (.34 + .11*float(i)) * exp(-(y-s[i])/(i==0?20.:11.));
    steel += vec3(.98,.96,.93) * fd * bay * (.45 + .7*fy);
    vec2 L = cells(vec2(u/2.8, gy), seed, .46, tone);
    vec3 glass = sky(r) * (.10 + .6*fres) + mix(warm, white, tone) * L.x * .95 * mull;
    col = mix(steel, glass, rib * wall);
    if (wall < .5) col = amb*.7 + vec3(.98,.96,.93)*.07;
  } else if (kind > 4.5 && kind < 5.5) {
    float bay = .35 + .65*pow(abs(dot(n, normalize(vec3(v.x,0.,v.z)))), 1.4); vec3 sr = sky(r); sr = mix(sr, vec3(dot(sr, vec3(.3,.5,.2))), .45); col = sr*(.18+.44*bay) + amb*.32; float fd = exp(-max(y-30.,0.)/60.)*.18;
    if (y>239.) fd += .34*exp(-(y-240.)/22.); if (y>294.) fd += .45*exp(-(y-295.)/14.); if (y>324.) fd += .56*exp(-(y-325.)/14.); if (y>354.) fd += .67*exp(-(y-355.)/14.); if (y>369.) fd += .78*exp(-(y-370.)/34.);
    col += vec3(.98,.96,.93) * fd * (.35 + .65*bay) * (.75 + .6*max(-n.y, 0.));
  } else if (kind > 3.5 && kind < 4.5) {        // Merdeka 118: folded glass
    float gy = y/4.2, fw = fwidth(gy);
    vec2 L = cells(vec2(u/3., gy), seed, .30, tone);
    vec3 glass = sky(r) * (.42 + .5*fres) * (.8 + .4*hash(vec2(floor(u/3.), floor(gy)))) + amb*.12;
    float tip = smoothstep(495., 520., y);
    col = glass * (1.-.4*box(fract(gy), .0, .12, fw)) + mix(white, cool, tone) * L.x * .75 * box(fract(gy), .2, .8, fw) * (1.-tip) + vec3(.85,.92,1.) * tip * .75;
  } else if (kind > 5.5 && kind < 6.5) {        // KL Tower
    col = vec3(.55,.5,.48)*amb*2.2 + mix(vec3(.55,.28,.95), vec3(.95,.62,.35), smoothstep(220.,310.,y)) * (.20 + .55*smoothstep(300.,318.,y));
    col += warm * 1.3 * box(fract(y/5.), .3, .7, fwidth(y/5.)) * step(300., y) * step(y, 334.);
  } else if (kind > 8.5) {                      // skybridge: two glazed decks in a steel frame
    float fy = fract((y-170.)/4.75), fx = fract(u/3.6), wx = fwidth(u/3.6), wy = fwidth(y/4.75);
    float g = box(fy, .24, .80, wy) * (1. - box(fx, .0, .09, wx)) * wall;
    col = mix(sky(r)*.42 + amb*.6 + vec3(.98,.96,.93)*.10, sky(r)*(.12+.6*fres) + warm*(.55+.45*hash(vec2(floor(u/3.6), floor((y-170.)/4.75)))) * (1.-.4*box(fract(u/1.2), 0., .08, fwidth(u/1.2))), g);
    if (n.y < -.5) col = amb*.5 + warm*.10;
  } else if (wall < .5) {                       // roofs
    float nz = noise(vW.xz*.35) * .5 + noise(vW.xz*.07) * .5;
    alb = kind < .5 ? mix(vec3(.30,.13,.08), vec3(.22,.20,.19), step(.55, hash1(seed+3.))) : vec3(.20,.20,.21);
    col = alb * (.55 + .8*nz) * amb * 1.7 + (kind > 7.5 ? vec3(.05,.06,.08) : vec3(0.));
  } else {
    float h1 = hash1(seed*13.1), h2 = hash1(seed*7.7+2.);
    bool office = kind > .5 && kind < 1.5, mall = kind > 7.5;
    vec2 cell = office ? vec2(1.6 + 1.6*h1, 3.9) : mall ? vec2(7.5, 9.6) : kind < .5 ? vec2(3.6, 3.3) : vec2(2.8 + 1.4*h1, 3.2);
    vec2 g = vec2(u, y)/cell; float fw = fwidth(g.y), fu = fwidth(g.x);
    float wx = office ? box(fract(g.x), .06, .94, fu) : mall ? box(fract(g.x), .13, .87, fu)*(1.-.6*box(fract(g.x*5.), 0., .10, fu*5.)) : box(fract(g.x), .2, .2+.35+.3*h2, fu), wy = office ? box(fract(g.y), .22, .96, fw) : mall ? box(fract(g.y), .10, .84, fw)*(1.-.6*box(fract(g.y*3.), 0., .07, fw*3.)) : box(fract(g.y), .3, .78, fw);
    float w = wx*wy, p = kind > 6.5 && !mall ? 0. : office ? .10 + .30*h2 : mall ? .92 : kind < .5 ? .20 : .13 + .19*h2;
    if (vB.y - y < 1.2 || (kind > 6.5 && !mall)) w = 0.;
    vec2 L = cells(g, seed, p, tone);
    alb = office ? mix(vec3(.10,.13,.17), vec3(.30,.31,.33), h1) : mix(vec3(.42,.37,.31), vec3(.62,.60,.58), h1);
    if (h2 > .82) alb = mix(alb, vec3(.38,.22,.16), .6);
    if (mall) alb = vec3(.62,.55,.47); vec3 wl = (mall ? vec3(1.,.66,.36)*.045*exp(-fract(g.y)*2.) : vec3(0.)) + alb * (amb*1.25 + street*1.6) * (.9 + .2*noise(vec2(u*.2,y*.05)+seed));
    vec3 lamp = office ? mix(mix(warm, white, .55), mix(white, cool, .6), step(.68, h1)*.8 + .2*tone) : mix(warm, white, tone*tone);
    // a hint of depth behind the glass when the drone is near
    float room = .65 + .5*smoothstep(.25, .95, fract(g.y));
    vec3 gl = sky(r) * (office ? .22 + .75*fres : .10 + .5*fres) + lamp * L.x * room * (mall ? .62 : .80);
    col = mix(wl, gl, w);
    if (y < 5. && kind > .5 && !mall) col += street * (1. + 3.*step(.55, hash(vec2(floor(u/7.), seed)))) ;
    if (office && h1 > .55 && top > 70.) col += mix(cool, vec3(.4,.6,1.), h2) * .9 * smoothstep(top-3.2, top-2.6, y); // lit crown
  }
  gl_FragColor = vec4(haze(col, vW), 1.);
}`;

export const FLAT_V = /* glsl */ `attribute vec3 aR; varying vec3 vR, vW; void main(){ vR = aR; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
// uKind: 0 land, 1 park, 2 road, 3 path, 4 water without a mirror
export const FLAT_F = COMMON + /* glsl */ `
varying vec3 vR, vW; uniform int uKind; uniform float uT;
void main(){
  vec3 v = normalize(vW - cameraPosition), up = vec3(.11,.145,.27), col; vec2 p = vW.xz; float d = length(vW - cameraPosition);
  if (uKind == 0) {
    float far = smoothstep(2400., 2700., max(abs(p.x), abs(p.y)));
    col = mix(vec3(.17,.155,.14), vec3(.08,.11,.06), smoothstep(.45,.65,fbm(p*.012))) * up * 1.5 + vec3(1.,.55,.22)*.018*(1.-far);
    vec2 c = floor(p/26.); float tw = step(.72, hash(c)) * step(.35, noise(p*.0016)); // suburbs beyond the map
    float px = fwidth(p.x/26.) + fwidth(p.y/26.), dot_ = smoothstep(.26, .05, length(fract(p/26.)-.5));
    col += far * mix(vec3(1.,.55,.2), vec3(1.,.85,.65), hash(c+9.)) * mix(tw*dot_*1.6, .055, smoothstep(.15,.9,px));
  } else if (uKind == 1) {
    col = mix(vec3(.06,.11,.03), vec3(.11,.17,.05), fbm(p*.09)) * up * 1.9 + vec3(.5,.55,.18)*.025*smoothstep(.5,.8,noise(p*.05));
  } else if (uKind == 4) {
    vec3 n = normalize(vec3((noise(p*.6+uT)-.5)/(1.+d*.02), 9., (noise(p*.6-uT+9.)-.5)/(1.+d*.02))), r = reflect(v, n); r.y = abs(r.y);
    col = mix(vec3(.01,.02,.03), sky(r), .12 + .88*pow(1.-max(dot(-v,n),0.), 4.));
  } else {
    float s = vR.x, a = vR.y, w = vR.z, big = smoothstep(5., 9., w), gap = uKind == 3 ? 18. : 34.;
    float z = abs(fract(s/gap)-.5)*gap, pool = mix(exp(-z*z/90.), .47, smoothstep(.2,.8,fwidth(s/gap)));
    col = vec3(.055,.056,.06)*up*2.2 + (uKind == 3 ? vec3(1.,.66,.34)*.10 : vec3(1.,.58,.25)*(.10+.30*big)) * (.25 + pool);
    if (uKind == 2 && w > 7.) { float e = abs(a)*w*.5, m = smoothstep(.22,.08,abs(mod(e+1.75,3.5)-1.75))*step(e, w*.5-1.)*step(.5,fract(s/9.)); col += .10*m*(1.-smoothstep(.1,.5,fwidth(e))); }
  }
  gl_FragColor = vec4(haze(col, vW), 1.);
}`;

export const TREE_V = /* glsl */ `attribute vec4 aT; attribute vec3 aC; varying vec2 vU; varying vec3 vW, vN; varying float vY; flat varying float vS; uniform float uT;
void main(){ vU = uv; float c = cos(aC.x*6.283), s = sin(aC.x*6.283); vec3 p = position; p.xz = mat2(c,-s,s,c)*p.xz; vec3 n = normal; n.xz = mat2(c,-s,s,c)*n.xz;
  vS = aC.x; vY = position.y; vec3 w = p*vec3(aT.w*aC.y, aT.w, aT.w*aC.y) + aT.xyz; w.x += sin(uT*1.6 + aC.x*40. + p.y*3.)*.05*p.y*aT.w*.3; vW = w; vN = n; gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); }`;
export const TREE_F = COMMON + /* glsl */ `
varying vec2 vU; varying float vY; flat varying float vS; varying vec3 vW, vN;
void main(){
  if (vU.x >= 0.) { // a leaf card: the outline is a cluster of small leaves
    vec2 q = vU*2.-1.; float r = length(q), l = noise(vU*9. + vS*50.)*.6 + noise(vU*21. + vS*90.)*.4;
    if (l < .28 + .5*r*r) discard;
  }
  vec3 n = normalize(vN); bool bark = vU.x < 0.;
  vec3 alb = bark ? vec3(.13,.10,.08) : mix(vec3(.045,.085,.025), vec3(.10,.14,.04), hash1(vS*77.)) * (.6 + .8*noise(vU*13.+vS*9.));
  float inner = smoothstep(.25, 1., vY);
  vec3 col = alb * (vec3(.12,.155,.28)*(1.1 + .9*n.y) * (.3+.9*inner) + vec3(1.,.42,.2)*.6*max(dot(n,SUNH),0.));
  float lamp = step(.62, hash1(vS*31.)); col += alb * vec3(1.,.72,.36) * lamp * 2.6 * exp(-vY*3.2); // lit from below
  gl_FragColor = vec4(haze(col, vW), 1.);
}`;

export const DOT_V = /* glsl */ `attribute vec4 aS; attribute vec3 aD; varying vec3 vC; varying float vA; uniform float uH, uT;
void main(){ vec4 m = viewMatrix * vec4(position, 1.); float d = -m.z, px = aS.w * uH / max(d, 1.); float a = min(1., px*px/2.6); a = max(a, min(1., px*.42)); if (aS.w < .3) a *= .8;
  vec3 v = normalize(cameraPosition - position); float dir = dot(aD, aD) > .01 ? mix(.12, 1.25, smoothstep(-.1,.6,dot(normalize(aD), v))) : 1.;
  vA = a * dir * exp(-d/5200.); vC = aS.rgb; gl_PointSize = clamp(px*1.8, 1.7, 90.); gl_Position = projectionMatrix * m; }`;
export const DOT_F = /* glsl */ `varying vec3 vC; varying float vA; void main(){ float r = length(gl_PointCoord-.5)*2.; gl_FragColor = vec4(vC * vA * exp(-r*r*3.5) * smoothstep(1.,.75,r), 1.); }`;

export const LAKE_V = /* glsl */ `uniform mat4 textureMatrix; varying vec4 vP; varying vec3 vW; void main(){ vP = textureMatrix * vec4(position,1.); vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;
export const LAKE_F = COMMON + /* glsl */ `
uniform vec3 color; uniform sampler2D tDiffuse; uniform float uT; varying vec4 vP; varying vec3 vW;
float h(vec2 p){ return noise(p*.55 + vec2(uT*.7, uT*.3))*.9 + noise(p*1.7 - vec2(uT*.9, -uT*.5))*.38 + noise(p*5.1 + uT*1.4)*.10; }
void main(){
  vec2 p = vW.xz; float d = length(vW-cameraPosition), e = .06 + d*.004, a = h(p);
  vec2 g = vec2(h(p+vec2(e,0.))-a, h(p+vec2(0.,e))-a)/e; g *= .042 / (1. + d*.010);
  vec3 v = normalize(vW-cameraPosition), n = normalize(vec3(-g.x, 1., -g.y));
  vec2 uv = vP.xy/vP.w; uv += vec2(g.x - g.y*.3, (g.y + g.x)*1.4) * .42 * vec2(1., 1.);
  float b = .0014; vec3 c = vec3(0.);
  for (int i=-2;i<=2;i++) c += min(texture2D(tDiffuse, clamp(uv + vec2(0., float(i)*b*(1.+d*.02)), .001, .999)).rgb, 6.) * .2; // long vertical streaks, as on real water
  float f = .06 + .94*pow(1.-max(dot(-v,n),0.), 3.2);
  gl_FragColor = vec4(haze(mix(vec3(.006,.016,.022), c*.92, clamp(f*1.15,0.,1.)), vW), 1.);
}`;

export const QUAD_V = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
// camera motion blur (180 degree shutter) from the depth buffer
export const BLUR_F = /* glsl */ `varying vec2 vUv; uniform sampler2D tC, tZ; uniform mat4 uInv, uPrev; uniform float uShutter;
float n2(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056,.00583715)))); }
void main(){ float z = texture2D(tZ, vUv).r; vec4 w = uInv * vec4(vec3(vUv, z)*2.-1., 1.); w /= w.w; vec4 q = uPrev * w; vec2 vel = (vUv - (q.xy/q.w*.5+.5)) * uShutter;
  float l = length(vel); if (l > .045) vel *= .045/l; vec3 c = vec3(0.); float j = n2(gl_FragCoord.xy);
  for (int i=0;i<10;i++) c += min(texture2D(tC, vUv + vel*((float(i)+j)/10.-.5)).rgb, 12.); gl_FragColor = vec4(c/10., 1.); }`;
export const GRADE_F = /* glsl */ `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uT, uExp, uAspect;
float h3(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
void main(){ vec2 c = vUv-.5; float r2 = dot(c*vec2(uAspect,1.), c*vec2(uAspect,1.)); vec2 o = c*r2*.006;
  vec3 x = vec3(texture2D(tDiffuse, vUv+o).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv-o).b);
  x *= uExp * (1. - .85*r2); x = aces(x);
  float l = dot(x, vec3(.2126,.7152,.0722)); x = mix(vec3(l), x, 1.10);
  x = mix(x*vec3(.93,1.0,1.09), x*vec3(1.05,1.,.94), smoothstep(.05,.6,l));
  x = mix(12.92*x, 1.055*pow(max(x,0.), vec3(1./2.4))-.055, step(.0031308, x));
  x += (h3(vec3(gl_FragCoord.xy, mod(uT*30.,97.)))-.5)*.022*(1.-l); gl_FragColor = vec4(x, 1.); }`;
