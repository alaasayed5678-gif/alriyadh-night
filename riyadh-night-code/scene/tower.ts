import * as THREE from 'three';
import { U } from '@/lib/state';
import { COMMON, OUT, WINDOWS } from './glsl';

/** Kingdom Centre. Height 302.3 m is the real one; width and depth are read off reference photos.
 *  Plan: two shallow arcs that meet at narrow lit end walls. Top third: an inverted arch, closed by the sky bridge. */
export const H = 302.3;
const P = 2.25, ybO = 190, ybI = 203, ZE = 3.4;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hw = (y: number) => 36.5 - 3 * ss(150, H, y);
const hd = (y: number) => 20.5 - 7.5 * ss(120, H + 40, y);
const aO = hw(H) * 0.885, aI = aO - 4.6;
const zf = (x: number, y: number) => ZE + (hd(y) - ZE) * Math.max(0, 1 - (x / hw(y)) ** 2);
const hole = (y: number) => (y <= ybO ? 0 : aO * Math.pow((y - ybO) / (H - ybO), 1 / P));
const under = (x: number) => 279 + 6.5 * (1 - (x / aI) ** 2);

export function towerGeometry() {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], kind: number[] = [], idx: number[] = [];
  type V3 = [number, number, number];
  const grid = (nu: number, nv: number, k: number, f: (u: number, v: number) => { p: V3; uv: [number, number]; n?: V3 }, flip = false) => {
    const base = pos.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const r = f(i / nu, j / nv); pos.push(...r.p); uv.push(...r.uv); kind.push(k);
      if (r.n) nor.push(...r.n); else {
        const e = 1e-3, u = i / nu, v = j / nv, a = f(Math.min(1, u + e), v).p, b = f(Math.max(0, u - e), v).p, c = f(u, Math.min(1, v + e)).p, d = f(u, Math.max(0, v - e)).p;
        const n = new THREE.Vector3(a[0] - b[0], a[1] - b[1], a[2] - b[2]).cross(new THREE.Vector3(c[0] - d[0], c[1] - d[1], c[2] - d[2])).normalize().multiplyScalar(flip ? -1 : 1);
        nor.push(n.x, n.y, n.z);
      }
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
  };
  // Rows: even up to the foot of the arch, then packed where the arch turns.
  const rows: number[] = []; for (let i = 0; i <= 19; i++) rows.push(ybO * i / 19); for (let i = 1; i <= 44; i++) rows.push(ybO + (H - ybO) * Math.pow(i / 44, P));
  const row = (v: number) => { const f = v * (rows.length - 1), i = Math.min(rows.length - 2, Math.floor(f)); return rows[i] + (rows[i + 1] - rows[i]) * (f - i); };
  for (const sz of [1, -1]) for (const sx of [1, -1]) grid(16, rows.length - 1, 0, (u, v) => {
    const y = row(v), h = hole(y), x = h + (hw(y) - h) * u, z = zf(x, y), e = .05;
    const n = new THREE.Vector3(-(zf(x + e, y) - zf(x - e, y)) / (2 * e), -(zf(x, y + e) - zf(x, y - e)) / (2 * e), 1).normalize();
    return { p: [x * sx, y, z * sz], uv: [x * sx, y], n: [n.x * sx, n.y, n.z * sz] };
  });
  // End walls: the lit vertical slots.
  for (const sx of [1, -1]) grid(6, 40, 1, (u, v) => ({ p: [hw(v * H) * sx - sx * .9 * (1 - Math.abs(u * 2 - 1)), v * H, (u * 2 - 1) * ZE], uv: [u * 2 - 1, v * H], n: [sx, 0, 0] }));
  // The splayed, floodlit reveal of the arch.
  const O = (s: number): V3 => { const x = s * aO, y = ybO + (H - ybO) * Math.pow(Math.abs(s), P); return [x, y, zf(Math.abs(x), y)]; };
  const I = (s: number): V3 => { const x = s * aI, y = ybI + (H - ybI) * Math.pow(Math.abs(s), P); return [x, y, 1.6]; };
  for (const sz of [1, -1]) grid(120, 10, 2, (u, v) => {
    const s = u * 2 - 1, a = O(s), b = I(s), k = 1 - (1 - v) ** 1.25;
    return { p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, (a[2] + (b[2] - a[2]) * v) * sz], uv: [s, v] };
  }, sz > 0 ? false : true);
  grid(120, 1, 2, (u, v) => { const b = I(u * 2 - 1); return { p: [b[0], b[1], 1.6 - 3.2 * v], uv: [u * 2 - 1, 1] }; });
  // Sky bridge.
  const bx = aO - .4, zt = (x: number) => zf(Math.abs(x), H) * .86, zb = (x: number) => zt(x) * .52;
  for (const sz of [1, -1]) grid(48, 8, 3, (u, v) => { const x = (u * 2 - 1) * bx, y = under(Math.min(aI, Math.abs(x))); return { p: [x, y + (H - y) * v, (zb(x) + (zt(x) - zb(x)) * v) * sz], uv: [x, v] }; }, sz < 0);
  grid(48, 4, 4, (u, v) => { const x = (u * 2 - 1) * bx; return { p: [x, under(Math.min(aI, Math.abs(x))), (v * 2 - 1) * zb(x)], uv: [x, v] }; });
  grid(48, 2, 5, (u, v) => { const x = (u * 2 - 1) * hw(H); return { p: [x, H, (v * 2 - 1) * zf(Math.abs(x), H)], uv: [x, v] }; });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1)); g.setIndex(idx);
  return g;
}

export const towerMaterial = () => new THREE.ShaderMaterial({
  uniforms: U as any, side: THREE.DoubleSide,
  vertexShader: `attribute float aKind; varying float vK; varying vec2 vU; varying vec3 vW,vN; ${COMMON}
  void main(){ vK=aKind; vU=uv; vN=normal; vec3 p=position; p.y*=max(.0001,cityLit(vec2(0.))); vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
  fragmentShader: `uniform vec3 uArch; uniform float uArchI; varying float vK; varying vec2 vU; varying vec3 vW,vN; ${COMMON} ${WINDOWS}
  void main(){
    vec3 N=normalize(vN), V=normalize(cameraPosition-vW); if(dot(N,V)<0.) N=-N; vec3 c=vec3(0.);
    if(vK<.5){
      // Reflective glass: the sky above, the lit streets below.
      vec2 px=vec2(vU.x/1.6,vU.y/2.1); vec2 pid=floor(px); vec3 Np=normalize(N+(vec3(h21(pid),h21(pid+7.),h21(pid+13.))-.5)*.018);
      vec3 R=reflect(-V,Np); float fr=.12+.88*pow(1.-max(dot(N,V),0.),4.);
      vec3 sky=mix(vec3(.055,.045,.085),vec3(.010,.013,.034),smoothstep(0.,.7,R.y));
      if(R.y<-.02){ vec2 q=vW.xz+R.xz*(-vW.y/R.y); float d=length(q-vW.xz); sky=streets(q,10.)*.55*exp(-d/1500.)+vec3(.035,.025,.035); sky=mix(sky,HAZE_LOW,1.-exp(-d/2600.)); }
      c=sky*(.35+fr);
      vec2 fw=fwidth(px); float line=max((1.-smoothstep(0.,.05+fw.x,abs(fract(px.x)-.5)*2.-.0))*0.,0.);
      float gx=smoothstep(.46-fw.x,.5,abs(fract(px.x)-.5)), gy=smoothstep(.45-fw.y,.5,abs(fract(px.y)-.5));
      c*=1.-.45*max(gx*(1.-smoothstep(.2,.7,fw.x)),gy*(1.-smoothstep(.2,.7,fw.y)));
      float lower=1.-smoothstep(172.,186.,vU.y);
      float bands=smoothstep(.0,.4,vU.y/60.);
      c+=windows(vU+vec2(400.,0.),vec2(2.1,4.2),4.7,.17+.16*(1.-bands))*lower*1.25;
      float mech=smoothstep(.6,.0,abs(vU.y-168.)-.7)*step(.35,h21(vec2(floor(vU.x/3.2),3.))); c+=vec3(.9,.95,1.)*mech*.8;
      // Upper legs: the small dotted grid.
      vec2 dg=vec2(vU.x/4.2,vU.y/6.), df=(fract(dg)-.5)*vec2(4.2,6.); float dw=fwidth(dg.x)*4.2;
      c+=vec3(1.,.80,.52)*(1.-lower)*(1.-smoothstep(.28,.42+dw,length(df)))*1.5/(1.+dw*.6);
      c+=vec3(1.,.72,.42)*.16*exp(-vU.y/16.);
    } else if(vK<1.5){
      float s=1.-smoothstep(.10,.34,abs(vU.x)); c=vec3(.012,.014,.03)+vec3(.85,.92,1.)*s*(.55+.45*step(.12,fract(vU.y/12.6)))*.95;
    } else if(vK<2.5){
      float v=vU.y, s=abs(vU.x); vec2 pn=vec2(vU.x*42.,v*5.); vec2 fw=fwidth(pn); vec2 e=smoothstep(.47-fw,vec2(.5),abs(fract(pn)-.5))*(1.-smoothstep(.15,.6,fw));
      float wash=mix(1.15,.42,smoothstep(0.,1.,v))*(.78+.35*sin(s*3.1))*(.86+.14*smoothstep(.0,.3,s));
      wash*=.92+.16*h21(floor(pn)); c=uArch*wash*(1.-.32*max(e.x,e.y))*uArchI; c=mix(c,c*vec3(.72,.76,1.18),v*.55);
    } else if(vK<3.5){
      float v=vU.y; float slot=smoothstep(.42,.45,v)*(1.-smoothstep(.70,.73,v)); float mul=smoothstep(.44,.5,abs(fract(vU.x/2.4)-.5))*(1.-smoothstep(.1,.6,fwidth(vU.x/2.4)));
      vec3 shell=uArch*(.70-.28*v)*uArchI; vec3 glass=vec3(.05,.06,.10)+vec3(1.,.78,.48)*.42*(.6+.4*h21(vec2(floor(vU.x/2.4),2.)));
      c=mix(shell,glass*(1.-.6*mul),slot);
    } else if(vK<4.5){ c=uArch*(.42+.4*smoothstep(.5,.0,abs(vU.y-.5)))*uArchI*(1.-.22*smoothstep(.45,.5,abs(fract(vU.x/3.)-.5))); }
    else c=vec3(.02,.022,.035);
    gl_FragColor=vec4(atmos(c,vW)*uDim,1.); ${OUT} }`,
});
