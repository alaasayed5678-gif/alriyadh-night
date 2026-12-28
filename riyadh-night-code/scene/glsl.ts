/** Shared shader code: night haze, the street grid, hashes. Everything in the city glows by its own light. */
export const COMMON = /* glsl */ `
uniform float uTime, uFog, uLitR, uDim; uniform vec2 uTown;
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
/* 1 inside the lit city, 0 in the desert outside it (the history scene shrinks it). */
float cityLit(vec2 p){ float d=distance(p,uTown); return 1.-smoothstep(uLitR*.86,uLitR*1.08+40.,d+(h21(floor(p/90.))-.5)*uLitR*.12); }
const vec3 HAZE_LOW=vec3(.047,.037,.060), HAZE_HI=vec3(.010,.012,.034);
float sq(float x){ return x*x; }
vec3 hazeColor(vec3 dir){ float k=exp(-max(dir.y,0.)*7.); return mix(HAZE_HI,HAZE_LOW,k); }
float hazeAmount(vec3 wp){
  vec3 v=wp-cameraPosition; float d=length(v); float b=1./340.; float dy=v.y*b; 
  float k=abs(dy)>1e-3 ? (1.-exp(-dy))/dy : 1.;
  float a=1.-exp(-uFog*.00027*d*exp(-cameraPosition.y*b*.55)*clamp(k,0.,3.)); return max(a,smoothstep(7500.,19000.,d)); }
vec3 atmos(vec3 c, vec3 wp){ return mix(c, hazeColor(normalize(wp-cameraPosition)), hazeAmount(wp)); }
/* The street grid: blocks are 100 x 64 m, wide avenues every 8 and 10 blocks. */
vec3 streets(vec2 p, float fw){
  vec2 g=vec2(100.,64.), q=p/g, id=floor(q+.5), d=abs(q-id)*g;
  float ax=step(abs(mod(id.x,8.)-1.),.1), az=step(abs(mod(id.y,10.)-5.),.1);
  float wx=mix(4.,11.,ax), wz=mix(4.,10.,az), s=1.5+fw;
  float mx=1.-smoothstep(wx-1.,wx+s,d.x), mz=1.-smoothstep(wz-1.,wz+s,d.y);
  float lx=(abs(fract(p.y/34.)-.5))*34., lz=(abs(fract(p.x/34.)-.5))*34.;
  float far=smoothstep(1.2,5.,fw);
  float px=mix(exp(-(lx*lx+d.x*d.x*.7)/110.),.42,far), pz=mix(exp(-(lz*lz+d.y*d.y*.7)/110.),.42,far);
  float bx=.25+.75*h11(id.x+3.), bz=.25+.75*h11(id.y+71.);
  vec3 warm=vec3(1.,.54,.19), white=vec3(1.,.72,.42);
  /* Every quarter has its own character: some glow, some sleep, some keep only one direction of streets. */
  vec2 sb=floor((p-vec2(100.,320.))/vec2(800.,640.)); float r1=h21(sb+2.), r2=h21(sb+31.); float q1=mix(.18,1.35,r1*r1+.15), sx=mix(1.,.12,step(.72,r2)), sz=mix(1.,.12,step(r2,.25));
  bx*=q1*sx; bz*=q1*sz; float av=.55+.75*vnoise(p*.006);
  vec3 c=mix(warm,white,ax)*mx*px*mix(bx,2.3*av,ax)+mix(warm,white,az)*mz*pz*mix(bz,2.0*av,az);
  vec2 bx2=abs(p-vec2(0.,-300.)); float rim=smoothstep(3800.,3500.,bx2.x)*smoothstep(5100.,4700.,bx2.y);
  return c*mix(.5,1.,far)*mix(.45,1.,rim)*max(smoothstep(400.,440.,distance(p,uTown)),.8*smoothstep(2500.,6000.,uLitR)); }
`;
export const OUT = /* glsl */ `
  gl_FragColor=clamp(gl_FragColor,0.,24.); gl_FragColor.rgb*=1.32;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;
/** Window lights that keep their sparkle at any distance: the cell doubles until it is a few pixels wide. */
export const WINDOWS = /* glsl */ `
vec3 winLayer(vec2 c, float lv, float seed, float dens){
  float s=exp2(lv); vec2 q=c/s, id=floor(q), f=fract(q);
  float r=h21(id+seed*91.7+lv*13.1), flr=h21(vec2(id.y,seed*37.));
  float run=h21(vec2(floor(id.x/5.),id.y)+seed*17.); float on=step(1.-dens*(.25+2.6*flr*flr*step(.45,run)),r);
  float m=smoothstep(.10,.22,f.x)*smoothstep(.96,.84,f.x)*smoothstep(.18,.30,f.y)*smoothstep(.90,.78,f.y);
  float t=h21(id+seed*11.3); vec3 col=mix(vec3(1.,.58,.25),vec3(1.,.84,.62),smoothstep(.3,.9,t)); col=mix(col,vec3(.66,.80,1.),step(.90,t));
  return col*on*m*(.35+1.1*h21(id.yx+seed*5.)); }
vec3 windows(vec2 uv, vec2 cell, float seed, float dens){
  vec2 c=uv/cell; vec2 w=fwidth(c); float lv=max(0.,log2(max(w.x,w.y)*2.6)); float a=floor(lv);
  return mix(winLayer(c,a,seed,dens),winLayer(c,a+1.,seed,dens),fract(lv)); }
`;
