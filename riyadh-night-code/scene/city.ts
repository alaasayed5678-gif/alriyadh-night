import * as THREE from 'three';
import { U } from '@/lib/state';
import { COMMON, OUT, WINDOWS } from './glsl';

export const TOWN = { x: 1300, z: 3300 }, KAFD = { x: 170, z: -3850 }, ROAD_X = -150, FAISAL = { x: 250, z: 300 };
export const rng = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
type B = { x: number; z: number; r?: number; w: number; h: number; d: number; seed: number; style: number; taper?: number; twist?: number };

/** style: 0 low-rise, 1 glass tower, 2 mud house (old town, never shrinks), 3 KAFD glass */
export function boxes(list: B[], segs: number) {
  const src = new THREE.BoxGeometry(1, 1, 1, 1, segs, 1).translate(0, .5, 0), g = new THREE.InstancedBufferGeometry();
  g.index = src.index; g.attributes = { ...src.attributes } as any;
  const a = new Float32Array(list.length * 3), b = new Float32Array(list.length * 3), c = new Float32Array(list.length * 4);
  list.forEach((o, i) => { a.set([o.x, o.z, o.r || 0], i * 3); b.set([o.w, o.h, o.d], i * 3); c.set([o.seed, o.style, o.taper || 0, o.twist || 0], i * 4); });
  g.setAttribute('aPos', new THREE.InstancedBufferAttribute(a, 3)); g.setAttribute('aSize', new THREE.InstancedBufferAttribute(b, 3)); g.setAttribute('aMisc', new THREE.InstancedBufferAttribute(c, 4));
  g.instanceCount = list.length; return g;
}
export const boxMaterial = () => new THREE.ShaderMaterial({
  uniforms: U as any,
  vertexShader: `attribute vec3 aPos,aSize; attribute vec4 aMisc; varying vec3 vW,vN,vS; varying vec2 vU; varying vec4 vM; ${COMMON}
  void main(){ vec3 p=position; vec3 n=normal; vS=aSize; vM=aMisc;
    float k=1.-aMisc.z*p.y; p.xz*=k; vU=abs(n.y)>.5 ? p.xz*aSize.xz : vec2((abs(n.x)>.5?p.z*aSize.z:p.x*aSize.x)+aSize.x,p.y*aSize.y);
    float grow=aMisc.y>1.5&&aMisc.y<2.5?1.:cityLit(aPos.xy); vec3 q=p*aSize; q.y*=max(grow,.0001);
    float a=aPos.z+aMisc.w*p.y, s=sin(a), c=cos(a); q.xz=mat2(c,s,-s,c)*q.xz; n.xz=mat2(c,s,-s,c)*n.xz;
    vW=q+vec3(aPos.x,0.,aPos.y); vN=n; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); if(grow<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
  fragmentShader: `varying vec3 vW,vN,vS; varying vec2 vU; varying vec4 vM; const float RX2=${ROAD_X}.; ${COMMON} ${WINDOWS}
  void main(){ vec3 N=normalize(vN), V=normalize(cameraPosition-vW); float st=vM.y, sd=vM.x; vec3 c;
    float tone=.55+.6*h11(sd*77.);
    if(N.y>.5){ // roofs
      vec2 e=vS.xz*.5*(1.-vM.z)-abs(vU); float par=1.-smoothstep(.3,1.4,min(e.x,e.y));
      c=vec3(.030,.026,.034)*tone+vec3(.05,.036,.026)*par; 
      float lamp=step(.84,h11(sd*31.)); if(st>1.5&&st<2.5){ c=vec3(.058,.037,.023)*tone+vec3(.045,.028,.016)*par; lamp=0.; } vec2 lp=(vec2(h11(sd*3.),h11(sd*5.))-.5)*vS.xz*.6; c+=vec3(1.,.70,.38)*lamp*exp(-dot(vU-lp,vU-lp)/14.)*.22;
      if(st>.5&&st<1.5) c+=vec3(.7,.8,1.)*par*step(.72,h11(sd*13.))*.9;
    } else {
      float fr=pow(1.-max(dot(N,V),0.),4.);
      if(st<.5){ c=vec3(.052,.040,.034)*tone; c+=vec3(1.,.56,.24)*.10*exp(-vW.y/4.)*(.4+h11(sd*9.)); c*=.86+.14*step(.12,fract(vW.y/3.7)); c+=windows(vU,vec2(3.2,3.7),sd*50.,.16)*.95;
        float sh=(1.-smoothstep(3.1,3.5,vW.y))*smoothstep(.5,.7,vW.y)*step(abs(vW.x-RX2),130.); float bay=floor(vU.x/7.); float bw=fwidth(vU.x/7.); float open_=step(.42,h21(vec2(bay,sd*91.)))*smoothstep(.03,.07+bw,abs(fract(vU.x/7.)-.5)*-1.+.5); 
        c+=mix(vec3(1.,.74,.44),vec3(.74,.86,1.),step(.62,h21(vec2(bay,sd*7.))))*sh*open_*(.75+.5*vnoise(vU*2.5)); }
      else if(st<1.5||st>2.5){ vec3 R=reflect(-V,N); c=mix(vec3(.040,.030,.048),vec3(.010,.013,.034),smoothstep(0.,.6,R.y))*(.5+fr);
        if(R.y<-.03){ vec2 q=vW.xz+R.xz*(-vW.y/R.y); c+=streets(q,14.)*.16; }
        c+=windows(vU,vec2(mix(2.6,4.6,h11(sd*19.)),3.9),sd*50.,st>2.5?.24:.20)*1.1; c+=vec3(1.,.66,.36)*.13*exp(-vW.y/12.);
        float ed=min(fract(vU.x/vS.x),1.-fract(vU.x/vS.x))*vS.x; float fw=fwidth(vU.x); float led=h11(sd*23.);
        vec3 lc=mix(vec3(.55,.48,1.),vec3(1.,.82,.55),step(.5,h11(sd*29.))); 
        if(led>.70) c+=lc*(1.-smoothstep(.25,.7+fw,ed))*1.1/(1.+fw*.8);
        float top=vS.y-vU.y; c+=lc*step(.62,h11(sd*41.))*(1.-smoothstep(1.,2.6,top))*1.2;
      } else { c=vec3(.13,.082,.048)*tone*(.35+.9*exp(-vW.y/4.5)); c+=windows(vU,vec2(3.4,3.4),sd*50.,.16)*vec3(1.,.72,.42)*.9; }
    }
    c*=mix(.0,1.,st>1.5&&st<2.5?1.:cityLit(vW.xz));
    gl_FragColor=vec4(atmos(c,vW)*uDim,1.); ${OUT} }`,
});

export function cityLists(density: number) {
  const R = rng(7), low: B[] = [], tall: B[] = [];
  const near = (x: number, z: number, a: { x: number; z: number }, r: number) => Math.hypot(x - a.x, z - a.z) < r;
  for (let i = -38; i < 38; i++) for (let j = -84; j < 74; j++) {
    const x = i * 100 + 50, z = j * 64 + 32;
    if (i === -2) continue;                                   // King Fahd Road runs here
    if (Math.abs(x) < 101 && Math.abs(z) < 150) continue;     // Kingdom Centre and its wings
    if (near(x, z, TOWN, 440)) continue;
    if (Math.abs(x - KAFD.x) < 400 && Math.abs(z - KAFD.z) < 470) continue;
    if (Math.abs(x - FAISAL.x) < 52 && Math.abs(z - FAISAL.z) < 80) continue;
    const spine = i >= -4 && i <= 2, close = Math.abs(x) < 900, far = !close;
    if (R() > (far ? density : spine ? 1 : Math.max(density, .8))) continue;
    if (R() < (spine ? .02 : .035)) continue;                                 // empty lots, parks
    const avenue = i === -3 || i === -1 || i === 0 || i === 1;
    if (spine && avenue && R() < (z < 0 ? .62 : .42)) {       // the strip of towers between the two avenues
      const quiet = Math.abs(x) < 120 && z > -700 && z < 1500; // keep the way to the arch open
      const h = quiet ? 14 + R() * 26 : 38 + Math.pow(R(), 1.9) * (i === -3 && z < -2850 && z > -3650 ? 20 : 165)  /* the camera climbs past here */, w = 26 + R() * 24, d = 24 + R() * 18;
      tall.push({ x: x + (R() - .5) * 20, z: z + (R() - .5) * 6, r: 0, w, h, d, seed: quiet ? .05 + R() * .1 : R(), style: quiet ? 0 : 1, taper: R() < .22 ? .12 + R() * .22 : 0 });
      if (R() < .6) low.push({ x: x + (x > 0 ? -34 : 34), z, w: 18, h: 8 + R() * 10, d: 44, seed: R(), style: 0 }); continue;
    }
    if (close) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      if (R() < .07) continue; const w = 27 + R() * 15, d = 17 + R() * 8;
      low.push({ x: x + a * 22.5, z: z + b * 13.5, w, h: 7 + R() * (spine ? 20 : 8) + (R() < .03 ? 22 : 0), d, seed: R(), style: 0 });
    } else for (const a of [-1, 1]) low.push({ x: x + a * 22.5, z, w: 32 + R() * 10, h: 7 + R() * 7 + (R() < .025 ? 26 : 0), d: 34 + R() * 14, seed: R(), style: 0 });
  }
  // King Abdullah Financial District: a tight group of faceted glass towers.
  const K = rng(21);
  for (let a = 0; a < 7; a++) for (let b = 0; b < 8; b++) {
    const x = KAFD.x - 330 + a * 110 + (K() - .5) * 26, z = KAFD.z - 390 + b * 110 + (K() - .5) * 26, r = Math.hypot(x - KAFD.x, z - KAFD.z);
    if (r < 72 || x < -78 || K() < .12) continue;
    tall.push({ x, z, r: (K() - .5) * .9, w: 34 + K() * 20, h: 55 + (1 - r / 620) * 130 * (.35 + K()) , d: 30 + K() * 18, seed: K(), style: 3, taper: K() < .6 ? .1 + K() * .4 : 0, twist: K() < .2 ? (K() - .5) * 1.1 : 0 });
  }
  tall.push({ x: -262, z: -2330, w: 40, h: 244, d: 40, r: .2, seed: .73, style: 1, twist: 2.3, taper: .12 }); // Al Majdoul, the twisted one
  // Old town: mud houses inside the wall.
  const M = rng(5);
  for (let i = 0; i < 1900; i++) { const a = M() * 6.283, r = 56 + Math.sqrt(M()) * 244; if (r < 150 && Math.sin(a) > .35 && Math.abs(Math.cos(a)) < .62) continue; const x = TOWN.x + Math.cos(a) * r, z = TOWN.z + Math.sin(a) * r; low.push({ x: Math.round(x / 13) * 13 + (M() - .5) * 3, z: Math.round(z / 16) * 16, w: 10 + M() * 5, h: 3.5 + M() * M() * 7, d: 9.5 + M() * 4, seed: M(), style: 2 }); }
  return { low, tall };
}

export const groundMaterial = () => new THREE.ShaderMaterial({
  uniforms: U as any,
  vertexShader: `varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
  fragmentShader: `uniform float uGreen,uExpo; varying vec3 vW; ${COMMON}
  const float RX=${ROAD_X}.;
  vec3 lampMirror(vec3 R, float rough){ // planar mirror of the two rows of road lamps
    if(R.y<.015) return vec3(0.); vec2 q=vW.xz+R.xz*(12./R.y); float dz=(abs(fract(q.y/40.)-.5))*40.; float dx=min(abs(q.x-RX-9.),abs(q.x-RX+9.));
    float s=rough*(1.+length(q-vW.xz)*.012); return vec3(1.,.80,.52)*exp(-(dx*dx+dz*dz*.22)/(s*s))*min(1.,8./s); }
  void main(){
    vec2 p=vW.xz; float d=distance(cameraPosition,vW), fw=max(fwidth(p.x),fwidth(p.y)); float lit=cityLit(p);
    vec3 c=mix(vec3(.030,.022,.020),vec3(.018,.015,.020),lit)*(.7+.6*vnoise(p*.02)); 
    vec3 V=normalize(cameraPosition-vW), R=reflect(-V,vec3(0.,1.,0.)); float fr=pow(1.-V.y,5.);
    float rx=p.x-RX, road=1.-smoothstep(36.,37.+fw,abs(rx));
    float plaza=step(abs(p.x),100.)*step(abs(p.y),128.);
    vec3 st=streets(p,fw)*lit; 
    // District-scale variation: some quarters bright, some dim.
    st*=.45+.95*vnoise(p*.0016+4.); float ext=1.-smoothstep(5600.,9800.,length(p-vec2(0.,-400.)));
    // Close up a street is asphalt with a centre line, and an empty lot is a car park.
    float nearK=(1.-smoothstep(.25,1.1,fw))*lit*(1.-road)*(1.-plaza)*smoothstep(420.,440.,distance(p,uTown)); if(nearK>.01){ vec2 q=p/vec2(100.,64.), d2=abs(q-floor(q+.5))*vec2(100.,64.); 
      float ln=max((1.-smoothstep(.08,.16+fw,d2.x))*step(.5,fract(p.y/7.)),(1.-smoothstep(.08,.16+fw,d2.y))*step(.5,fract(p.x/7.)));
      float isl=step(8.5,d2.x)*step(8.5,d2.y); vec2 b=vec2(p.x/2.7,p.y/13.); float bay=isl*(1.-smoothstep(.02,.05+fw*.4,abs(fract(b.x)-.5)))*step(.28,abs(fract(b.y)-.5)); float kerb=(1.-smoothstep(.15,.3+fw,abs(min(d2.x,d2.y)-6.6)))*step(5.,max(d2.x,d2.y));
      c+=nearK*(vec3(.20,.17,.13)*(ln*.7+bay*.45+kerb*.35)+vec3(.030,.020,.012)*isl*(.5+vnoise(p*.05))); }
    c+=st*1.05*ext*(1.-road)*(1.-plaza);
    // Far quarters are only light: sparkles that stay a few pixels wide.
    float lv=max(0.,log2(fw*1.3/9.)); float s=9.*exp2(floor(lv)); vec2 id=floor(p/s); float r=h21(id);
    vec2 f=fract(p/s)-.5; float sp=step(.86,r)*exp(-dot(f,f)*14.); c+=mix(vec3(1.,.62,.28),vec3(1.,.9,.78),step(.6,h21(id+9.)))*sp*smoothstep(2.,7.,fw)*.75*ext*lit*(.3+vnoise(p*.0016+4.));
    if(road>0.){ float x=abs(rx); vec3 a=vec3(.017,.018,.024)*(.92+.16*vnoise(p*3.1));
      float w=fw*1.1; float dash=step(.55,fract(p.y/12.)); float lanes=0.;
      for(int i=1;i<4;i++){ lanes+=(1.-smoothstep(.09,.13+w,abs(x-6.-float(i)*3.7)))*dash; } lanes+=(1.-smoothstep(.1,.15+w,abs(x-5.6)))+(1.-smoothstep(.1,.15+w,abs(x-21.2)));
      float kerb=(1.-smoothstep(3.2,3.6,x))+smoothstep(22.6,23.,x)*(1.-smoothstep(25.,25.4,x));
      a=mix(a,vec3(.055,.050,.048),kerb*.8); a+=vec3(.55,.53,.5)*lanes*.42*(1.-smoothstep(.12,.7,fw));
      float lz=(abs(fract(p.y/40.)-.5))*40.; float pool=mix(exp(-(lz*lz+sq(x-9.))/170.),.35,smoothstep(.8,4.,fw)); a+=a*vec3(26.,20.,12.)*pool*.32+vec3(1.,.66,.34)*pool*mix(.050,.62,smoothstep(.8,5.,fw));
      a+=lampMirror(R,1.3+1.6*vnoise(p*.12))*(.14+.9*fr)*.95*(1.-kerb);
      c=mix(c,a*lit,road); }
    if(plaza>0.){ vec2 t=p/6.; float g=max(smoothstep(.46-fw/6.,.5,abs(fract(t.x)-.5)),smoothstep(.46-fw/6.,.5,abs(fract(t.y)-.5))); c=vec3(.045,.036,.034)*(1.-.4*g)+vec3(1.,.70,.40)*.11*exp(-abs(length(p*vec2(.7,1.))-58.)/16.); c*=lit; }
    // The old quarter keeps a warmer, denser light once the city has grown around it.
    c+=vec3(1.,.55,.22)*.10*smoothstep(430.,300.,distance(p,uTown))*smoothstep(2500.,6000.,uLitR)*(.4+vnoise(p*.04));
    // Around the fort: packed earth, low warm light.
    float td=distance(p,uTown); c+=vec3(.34,.20,.10)*.30*exp(-td/70.)+vec3(.16,.09,.045)*.35*exp(-td/260.)*(.5+vnoise(p*.05));
    // Expo 2030 site, north: rings of light.
    float ed=distance(p,vec2(1500.,-5600.)); float ring=exp(-sq((fract(ed/105.-uTime*.05)-.5)*6.))*(1.-smoothstep(560.,640.,ed)); c+=mix(vec3(.62,.5,1.),vec3(1.,.84,.56),ed/640.)*(ring*1.1+.25*exp(-ed/220.))*uExpo;
    gl_FragColor=vec4(atmos(c,vW)*uDim,1.); ${OUT} }`,
});

export const skyMaterial = () => new THREE.ShaderMaterial({
  uniforms: U as any, side: THREE.BackSide, depthWrite: false,
  vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
  fragmentShader: `varying vec3 vD; ${COMMON}
  void main(){ vec3 d=normalize(vD); float y=max(d.y,0.);
    vec3 glow=vec3(.075,.040,.020)*exp(-y*15.); vec3 c=mix(vec3(.0045,.006,.020),vec3(.016,.015,.046),exp(-y*4.2)); c=mix(c,hazeColor(d),exp(-y*6.5))+glow*smoothstep(0.,.03,y); 
    float a=atan(d.x,-d.z); c+=vec3(.018,.011,.036)*smoothstep(.0,.09,y)*exp(-y*4.)*(.5+.5*sin(a*2.+.7)); 
    float a2=mod(a,6.28318); float cl=mix(vnoise(vec2(a*5.,y*16.))*.6+vnoise(vec2(a*13.,y*40.))*.4,vnoise(vec2(a2*5.,y*16.))*.6+vnoise(vec2(a2*13.,y*40.))*.4,smoothstep(2.2,2.9,abs(a))); c+=vec3(.030,.020,.034)*smoothstep(.45,.9,cl)*exp(-y*5.)*smoothstep(0.,.05,y);
    vec2 g=vec2(a*190.,asin(d.y)*190.); vec2 id=floor(g); vec2 f=fract(g)-.5-(vec2(h21(id),h21(id+5.))-.5)*.6; float r=h21(id+17.);
    float s=step(.972,r)*exp(-dot(f,f)*46.)*(.35+.65*h21(id+3.))*(.75+.25*sin(uTime*(1.+3.*r)+r*90.)); c+=vec3(.82,.86,1.)*s*smoothstep(.10,.45,y)*1.1;
    gl_FragColor=vec4(c*uDim,1.); ${OUT} }`,
});

/** Street lamps, seen as points from far away. size in metres. */
export function lampPoints(n: number) {
  const R = rng(99), p: number[] = [], c: number[] = [], s: number[] = [];
  const add = (x: number, y: number, z: number, col: number[], size: number) => { p.push(x, y, z); c.push(...col); s.push(size); };
  for (let k = 0; k < n; k++) {
    const alongZ = R() < .5, ave = R() < .34; let x: number, z: number; const rad = Math.pow(R(), .62) * 8600, a = R() * 6.283; x = Math.cos(a) * rad; z = Math.sin(a) * rad - 400;
    if (alongZ) { const i = ave ? Math.round((x / 100 - 1) / 8) * 8 + 1 : Math.round(x / 100); x = i * 100 + (R() < .5 ? -1 : 1) * (ave ? 14 : 6); z = Math.round(z / 34) * 34; }
    else { const j = ave ? Math.round((z / 64 - 5) / 10) * 10 + 5 : Math.round(z / 64); z = j * 64 + (R() < .5 ? -1 : 1) * (ave ? 12 : 6); x = Math.round(x / 34) * 34; }
    if (Math.hypot(x - TOWN.x, z - TOWN.z) < 430 || Math.abs(x - ROAD_X) < 40 || (Math.abs(x) < 100 && Math.abs(z) < 128)) continue;
    const t = R(); add(x, 8.5, z, ave ? [1, .84, .62] : t < .7 ? [1, .58, .24] : t < .95 ? [1, .86, .66] : [.62, .72, 1], ave ? 3.1 : 2.1);
  }
  for (let z = -7600; z < 4600; z += 40) for (const q of [-9, 9]) add(ROAD_X + q, 12, z + 20, [1, .82, .56], 2.6);
  return points(p, c, s);
}
export function points(p: number[], c: number[], s: number[]) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 1)); return g;
}
/** mode 0 lamps, 1 red aircraft beacons, 2 trees of Green Riyadh */
export const pointMaterial = (mode: number) => new THREE.ShaderMaterial({
  uniforms: U as any, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, defines: { MODE: mode },
  vertexShader: `attribute vec3 aCol; attribute float aS; uniform float uPx,uGreen; varying vec3 vC; ${COMMON}
  void main(){ vec4 m=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; float d=-m.z; float px=aS*uPx/d; float mn=1.8; gl_PointSize=clamp(px,mn,46.);
    float k=min(1.,.22+px/mn*.8)*smoothstep(3.,26.,d); float r=h21(position.xz);
    #if MODE==0
      k*=cityLit(position.xz)*(.55+.9*vnoise(position.xz*.0016+4.))*(.88+.12*sin(uTime*(1.+2.*r)+r*50.));
    #elif MODE==1
      k*=2.2*pow(.5+.5*sin(uTime*2.1+r*6.28),6.)*cityLit(position.xz);
    #else
      k=min(k*2.,1.)*smoothstep(0.,.18,uGreen*1.2-r); gl_PointSize*=1.25;
    #endif
    vC=aCol*k*1.45*(1.-hazeAmount(position))*uDim; if(k<.004) gl_Position=vec4(2.,2.,2.,1.); }`,
  fragmentShader: `varying vec3 vC; void main(){ vec2 q=gl_PointCoord-.5; float r=dot(q,q)*4.; if(r>1.) discard; float a=pow(1.-r,2.2); gl_FragColor=vec4(vC*a*1.7,1.); ${OUT} }`,
});
