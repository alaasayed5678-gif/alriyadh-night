import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { U } from '@/lib/state';
import { COMMON, OUT, WINDOWS } from './glsl';
import { FAISAL, KAFD, ROAD_X, TOWN, points, rng } from './city';

/** aMat: 0 dark metal, 1 glowing (aTint = light), 2 glass with windows, 3 mud brick, 4 leaves, 5 gold glass ball, 6 PIF crystal, 7 town wall (mud, removed in 1950) */
const tag = (g0: THREE.BufferGeometry, mat: number, tint: number[] = [1, 1, 1]) => {
  const g = g0.index ? g0.toNonIndexed() : g0, n = g.attributes.position.count; if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
  g.setAttribute('aMat', new THREE.Float32BufferAttribute(new Float32Array(n).fill(mat), 1)); const t = new Float32Array(n * 3); for (let i = 0; i < n; i++) t.set(tint, i * 3); g.setAttribute('aTint', new THREE.Float32BufferAttribute(t, 3)); return g;
};
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
const cyl = (r1: number, r0: number, h: number, x: number, y: number, z: number, s = 24, open = false) => new THREE.CylinderGeometry(r1, r0, h, s, 1, open).translate(x, y + h / 2, z);
const tube = (pts: number[][], r: number, seg = 60) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...(p as [number, number, number])))), seg, r, 6);
const at = (g: THREE.BufferGeometry, x: number, z: number, y = 0) => g.translate(x, y, z);

export const solidMaterial = () => new THREE.ShaderMaterial({
  uniforms: U as any, side: THREE.DoubleSide,
  vertexShader: `attribute float aMat; attribute vec3 aTint; uniform float uWall; varying float vK; varying vec3 vW,vN,vT; varying vec2 vU; ${COMMON}
  void main(){ vK=aMat; vT=aTint; vU=uv; vN=normal; vec3 p=position;
    if(aMat>6.5) p.y*=max(uWall,.0001); else if(aMat<2.5||aMat>4.5) p.y*=max(cityLit(p.xz),.0001);
    vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); if(aMat>6.5&&uWall<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
  fragmentShader: `varying float vK; varying vec3 vW,vN,vT; varying vec2 vU; uniform vec3 uArch; ${COMMON} ${WINDOWS}
  void main(){ vec3 N=normalize(vN), V=normalize(cameraPosition-vW); if(dot(N,V)<0.) N=-N; vec3 c, R=reflect(-V,N); float fr=pow(1.-max(dot(N,V),0.),4.);
    vec3 env=mix(vec3(.050,.040,.065),vec3(.010,.013,.034),smoothstep(-.1,.6,R.y));
    if(vK<.5) c=vT*(.05+env*2.2+.07*exp(-vW.y/10.));
    else if(vK<1.5) c=vT;
    else if(vK<2.5) c=env*(.6+fr)+windows(vec2(abs(N.x)>abs(N.z)?vW.z:vW.x,vW.y),vec2(3.4,4.),3.,.42)*vT+vec3(1.,.66,.36)*.14*exp(-vW.y/10.);
    else if(vK<3.5||vK>6.5){ vec2 q=vec2((abs(N.x)>abs(N.z)?vW.z:vW.x),vW.y); float n=vnoise(q*1.6)*.5+vnoise(q*6.)*.3+vnoise(q*22.)*.2; 
      float strata=.88+.12*sin(vW.y*5.2+n*3.); vec3 mud=vec3(.62,.40,.24)*(.55+.6*n)*strata; float up=exp(-vW.y/7.5); float sp=.72+.28*cos(q.x*.72);
      c=mud*(vec3(1.35,.92,.55)*(.10+1.05*up*sp)*max(.35,1.-abs(N.y))+vec3(.05,.05,.10)); if(vK>6.5) c*=.62; }
    else if(vK<4.5) c=vT*(.10+.55*exp(-abs(vW.y-5.)/6.)*max(.2,.6-.4*N.y));
    else if(vK<5.5){ vec2 g=vec2(atan(N.x,N.z)*6.,N.y*9.); vec2 f=abs(fract(g)-.5); float rib=smoothstep(.40,.48,max(f.x,f.y)); c=vec3(1.,.66,.26)*(.55+.9*max(dot(N,V),0.))*(1.-.55*rib)+vec3(1.,.85,.6)*pow(max(R.y,0.),8.)*.5; }
    else { float a=h21(floor(vec2(dot(N,vec3(13.1,3.3,7.7))*9.,2.))); c=env*(1.1+1.6*fr+a*.9)+windows(vec2(atan(vW.x-vT.x,vW.z-vT.z)*24.,vW.y),vec2(3.2,4.1),8.,.30)*1.0; c+=vec3(.62,.62,1.)*smoothstep(.012,.0,min(vU.x,min(vU.y,1.-vU.x-vU.y)))*.9; }
    if(vK<2.5||(vK>4.5&&vK<6.5)) c*=cityLit(vW.xz);
    gl_FragColor=vec4(atmos(c,vW)*uDim,1.); ${OUT} }`,
});

function podium() {
  // The two curved wings of the mall and hotel, spread like a butterfly from the tower's foot.
  const g: THREE.BufferGeometry[] = [];
  for (const s of [1, -1]) {
    const sh = new THREE.Shape(); sh.moveTo(36 * s, -7); sh.quadraticCurveTo(58 * s, -30, 90 * s, -66); sh.quadraticCurveTo(97 * s, -8, 92 * s, 62); sh.quadraticCurveTo(58 * s, 30, 36 * s, 7); sh.closePath();
    g.push(tag(new THREE.ExtrudeGeometry(sh, { depth: 19, bevelEnabled: false, curveSegments: 20 }).rotateX(-Math.PI / 2), 2, [1.1, .95, .8]));
    g.push(tag(new THREE.ExtrudeGeometry(sh, { depth: 1.1, bevelEnabled: false, curveSegments: 20 }).rotateX(-Math.PI / 2).translate(0, 19, 0), 1, [.62, .50, .36]));
    g.push(tag(new THREE.ExtrudeGeometry(sh, { depth: .6, bevelEnabled: false, curveSegments: 20 }).rotateX(-Math.PI / 2).translate(0, 20.1, 0), 0, [.35, .33, .4]));
  }
  return g;
}
function faisaliah() {
  // 267 m: four leaning corner beams, glass between them, the gold ball in the open lantern, a spire.
  const g: THREE.BufferGeometry[] = [], w = (y: number) => 23 * Math.pow(Math.max(0, 1 - y / 256), .62) + .35;
  for (let i = 0; i < 24; i++) { const y0 = i * 7.9, y1 = y0 + 7.5; const b = new THREE.CylinderGeometry(w(y1) * 1.32, w(y0) * 1.32, y1 - y0, 4, 1).rotateY(Math.PI / 4).translate(0, (y0 + y1) / 2, 0); g.push(tag(b, 2, [1, .92, .8])); }
  for (const h of [58, 112, 158]) g.push(tag(box(w(h) * 2 + 2.4, 1.3, w(h) * 2 + 2.4, 0, h, 0), 1, [1.1, .82, .48]));
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const pts: number[][] = []; for (let y = 0; y <= 256; y += 8) pts.push([a * (w(y) + .7), y, b * (w(y) + .7)]); g.push(tag(tube(pts, .8), 1, [.34, .29, .25])); }
  g.push(tag(new THREE.SphereGeometry(10.6, 36, 24).translate(0, 203, 0), 5)); g.push(tag(cyl(.25, 1.1, 24, 0, 243, 0, 8), 1, [1.6, 1.5, 1.35]));
  return g.map(x => at(x, FAISAL.x, FAISAL.z));
}
function pif() {
  // 385 m crystal: an octagon that turns as it rises, all in triangles.
  const lv = [[0, 25], [88, 33], [205, 35], [312, 29], [371, 17]], p: number[] = [], uv: number[] = [];
  const pt = (i: number, k: number) => { const a = (k + (i % 2) * .5) / 8 * 6.2832; return [Math.sin(a) * lv[i][1], lv[i][0] + (i === 4 ? Math.sin(a) * 14 : 0), Math.cos(a) * lv[i][1]]; };
  const tri = (a: number[], b: number[], c: number[]) => { p.push(...a, ...b, ...c); uv.push(0, 0, 1, 0, 0, 1); };
  for (let i = 0; i < 4; i++) for (let k = 0; k < 8; k++) { const o = i % 2; tri(pt(i, k), pt(i, k + 1), pt(i + 1, o ? k + 1 : k)); tri(pt(i + 1, o ? k + 1 : k), pt(i, k + (o ? 0 : 1)), pt(i + 1, o ? k : k + 1)); }
  for (let k = 0; k < 8; k++) tri(pt(4, k), pt(4, k + 1), [0, 352, 0]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  return [tag(at(g, KAFD.x, KAFD.z), 6, [KAFD.x, 0, KAFD.z])];
}
function masmak() {
  const g: THREE.BufferGeometry[] = [], S = 23, mud = (x: THREE.BufferGeometry) => g.push(tag(x, 3)), dark = [.10, .055, .03];
  const tri = (x: number, y: number, z: number, ry: number, s = .75) => { const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([-s * .55, 0, 0, s * .55, 0, 0, 0, s * 1.3, 0], 3)); t.computeVertexNormals(); g.push(tag(t.rotateY(ry).translate(x, y, z), 1, dark)); };
  for (const [x, z, w, d] of [[0, S, 2 * S, 2.4], [0, -S, 2 * S, 2.4], [S, 0, 2.4, 2 * S], [-S, 0, 2.4, 2 * S]]) mud(box(w, 10.6, d, x, 0, z));
  mud(box(2 * S - 4, 7, 2 * S - 4, 0, 0, 0)); mud(box(11, 16.5, 11, -7, 0, -6)); mud(box(17, 9.6, 12, 9, 0, 9));
  for (const [x, z] of [[S, S], [S, -S], [-S, S], [-S, -S]]) { mud(cyl(4.9, 6.3, 18, x, 0, z, 40)); mud(cyl(5.3, 5.2, .7, x, 15.4, z, 40)); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; mud(new THREE.ConeGeometry(.62, 1.5, 4).translate(x + Math.sin(a) * 4.7, 18.7, z + Math.cos(a) * 4.7)); } for (const [y, n] of [[7, 10], [12.6, 14]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283, r = 6.3 - 1.4 * (y / 18) + .06; tri(x + Math.sin(a) * r, y, z + Math.cos(a) * r, a); } }
  for (let i = -8; i <= 8; i++) for (const k of [1, -1]) { mud(new THREE.ConeGeometry(.7, 1.6, 4).translate(i * 2.05, 11.4, k * S)); mud(new THREE.ConeGeometry(.7, 1.6, 4).translate(k * S, 11.4, i * 2.05)); if (Math.abs(i) > 2) tri(i * 2.05, 7.4, k * (S + 1.27), k > 0 ? 0 : Math.PI); tri(k * (S + 1.27), 7.4, i * 2.05, k * Math.PI / 2); }
  // the palm-wood gate with its small door
  g.push(tag(box(4.4, 5.6, .5, 0, 0, S + 1.3), 0, [.9, .42, .18])); g.push(tag(box(1, 1.5, .2, -.6, .7, S + 1.6), 1, [.02, .012, .008]));
  for (const x of [-3.4, 3.4]) g.push(tag(box(.4, .7, .4, x, 3.6, S + 1.4), 1, [3, 1.75, .75]));
  return g.map(x => at(x, TOWN.x, TOWN.z));
}
function wall() {
  const g: THREE.BufferGeometry[] = [], n = 26, r = 318;
  for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283, x0 = Math.cos(a) * r, z0 = Math.sin(a) * r, x1 = Math.cos(b) * r, z1 = Math.sin(b) * r, l = Math.hypot(x1 - x0, z1 - z0);
    if (i % 7 !== 3) g.push(new THREE.BoxGeometry(l, 7.6, 2.6).rotateY(-Math.atan2(z1 - z0, x1 - x0)).translate((x0 + x1) / 2, 3.8, (z0 + z1) / 2)); g.push(cyl(4, 5, 11, x0, 0, z0, 14)); }
  return g.map(x => at(tag(x, 7), TOWN.x, TOWN.z));
}
function roadside(quick: boolean) {
  const g: THREE.BufferGeometry[] = [], pole: number[] = [.16, .16, .19];
  // Lamp posts, footbridges across the highway, and sign gantries (their panels are separate, they carry text).
  for (let z = -5200; z < 2400; z += 40) { g.push(tag(cyl(.10, .17, 12, ROAD_X, 0, z + 20, 6), 0, pole)); g.push(tag(box(18, .16, .16, ROAD_X, 11.9, z + 20), 0, pole)); for (const x of [-9, 9]) g.push(tag(box(1.5, .14, .5, ROAD_X + x, 11.75, z + 20), 1, [2.6, 2.1, 1.45])); }
  for (const z of [-1500, -2010, -2960]) { g.push(tag(box(58, 3.2, 4.2, ROAD_X, 15.4, z), 2, [1.3, 1.2, 1.1])); g.push(tag(box(58, .35, 4.6, ROAD_X, 18.6, z), 1, [.60, .54, .95])); g.push(tag(box(58, .3, 4.6, ROAD_X, 15.1, z), 0, pole)); for (const x of [-27, 0, 27]) g.push(tag(box(1.4, 15.2, 2, ROAD_X + x, 0, z), 0, [.42, .40, .42])); }
  for (const z of SIGNS) { for (const x of [3, 25]) g.push(tag(box(.45, 16.6, .45, ROAD_X + x, 0, z), 0, [1.4, 1.4, 1.5])); g.push(tag(box(22.4, .4, .4, ROAD_X + 14, 16.4, z), 0, [1.4, 1.4, 1.5])); }
  return g;
}
export const SIGNS = [-1330, -2420];

export function landmarkGeometry() { return mergeGeometries([...podium(), ...faisaliah(), ...pif()])!; }
export function townGeometry() { return mergeGeometries([...masmak(), ...wall()])!; }
export function roadsideGeometry(q: boolean) { return mergeGeometries(roadside(q))!; }

/** Date palms: trunk and arched fronds, instanced. */
export function palmGeometry(few: boolean) {
  const parts: THREE.BufferGeometry[] = [tag(cyl(.17, .27, 7, 0, 0, 0, 7), 4, [.22, .14, .08])];
  const n = few ? 11 : 24;
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 * 2.4, up = 1.5 - (i / n) * 2.3, len = 4.3, p: number[] = [], ca = Math.cos(a), sa = Math.sin(a);
    const P = (t: number, side: number) => { const r = len * t, y = 7 + up * t * 1.5 - 2.5 * t * t, w = .95 * Math.sin(Math.PI * Math.min(1, t * .86 + .1)) * side; return [ca * r - sa * w, y - Math.abs(side) * .28 * (1 - t), sa * r + ca * w]; };
    for (let k = 0; k < 6; k++) { const t0 = k / 6, t1 = (k + .95) / 6, tip = Math.min(1, (k + 1.7) / 6); for (const s of [1, -1]) p.push(...P(t0, 0), ...P(t1, 0), ...P(tip, s)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); parts.push(tag(g, 4, [.24, .26, .10])); }
  return mergeGeometries(parts)!;
}
export function palmSpots() {
  const R = rng(12), m: THREE.Matrix4[] = [], q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const add = (x: number, z: number) => { const s = .85 + R() * .45; m.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(up, R() * 6.28).clone(), new THREE.Vector3(s, s, s))); };
  for (let z = -3400; z < 700; z += 20) { add(ROAD_X + 33.5, z + R() * 4); add(ROAD_X - 33.5, z + R() * 4); }
  for (let i = 0; i < 9; i++) for (const s of [1, -1]) for (const k of [1, -1]) add(s * (14 + i * 8), k * (84 + (i % 2) * 11 + i * 2));
  for (let i = 0; i < 26; i++) { const a = R() * 6.283, r = 40 + R() * 24; add(TOWN.x + Math.cos(a) * r, TOWN.z + Math.sin(a) * r + (Math.sin(a) > .4 ? 12 : 0)); }
  for (let i = 0; i < 150; i++) { const a = R() * 6.283, r = 345 + R() * 75; add(TOWN.x + Math.cos(a) * r, TOWN.z + Math.sin(a) * r); }
  return m;
}
export const palmMaterial = () => { const m = solidMaterial(); m.vertexShader = m.vertexShader.replace('vN=normal; vec3 p=position;', 'vN=mat3(instanceMatrix)*normal; vec3 p=(instanceMatrix*vec4(position,1.)).xyz;'); return m; };

/** Riyadh Metro: six lines in their own colours. A drawing of the network, not a survey. */
const METRO: [string, number[][]][] = [
  ['#2f7bff', [[330, 5200], [300, 3600], [150, 2300], [100, 900], [100, -900], [100, -2600], [-60, -4100], [120, -5600]]],
  ['#ff3b46', [[-4600, 700], [-2600, 160], [-900, -420], [100, -620], [1500, -720], [3000, -500], [4800, 200]]],
  ['#ff9b2f', [[-4800, 3300], [-2800, 2900], [-900, 3050], [900, 3260], [2700, 2700], [4600, 2500]]],
  ['#ffd84a', [[60, -4200], [1200, -4550], [2400, -5000], [3300, -5900], [4200, -6500]]],
  ['#35c46b', [[1100, -500], [900, 600], [820, 1700], [1050, 2600], [1250, 3000]]],
  ['#9a63ff', [[60, -4050], [1100, -3700], [2300, -3300], [3000, -2300], [3300, -1000], [3300, 300]]],
];
export function metroGeometry() {
  return mergeGeometries(METRO.map(([hex, pts], i) => { const g = tube(pts.map(p => [p[0], 46 + i * 5, p[1]]), 13, 220); const n = g.index ? g.toNonIndexed() : g, c = new THREE.Color(hex), cnt = n.attributes.position.count, a = new Float32Array(cnt * 3), b = new Float32Array(cnt); for (let k = 0; k < cnt; k++) { a.set([c.r, c.g, c.b], k * 3); b[k] = i; } n.setAttribute('aTint', new THREE.BufferAttribute(a, 3)); n.setAttribute('aLine', new THREE.BufferAttribute(b, 1)); return n; }))!;
}
export function boulevardGeometry() { const pts: number[][] = []; for (let i = 0; i <= 20; i++) pts.push([-5200 + i * 520, 30, -1500 + Math.sin(i * .9) * 210 + i * 18]); return tube(pts, 26, 300); }
/** kind 0 metro, 1 Sports Boulevard */
export const ribbonMaterial = (kind: number) => new THREE.ShaderMaterial({
  uniforms: U as any, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, defines: { KIND: kind },
  vertexShader: `${kind ? '' : 'attribute vec3 aTint; attribute float aLine;'} varying vec2 vU; varying vec3 vT,vW; varying float vL; void main(){ vU=uv; ${kind ? 'vT=vec3(.22,1.,.45); vL=0.;' : 'vT=aTint; vL=aLine;'} vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform float uMetro,uGreen; varying vec2 vU; varying vec3 vT,vW; varying float vL; ${COMMON}
  void main(){ float g=KIND==0?uMetro:uGreen; float on=clamp(g*1.7-vL*.12,0.,1.); if(vU.x>on||g<.002) discard; float head=exp(-(on-vU.x)*60.)*step(on,.995); 
    float train=KIND==0?pow(max(0.,1.-abs(fract(vU.x*7.-uTime*.05)-.5)*9.),2.):.35*vnoise(vec2(vU.x*160.,uTime*.4)); float fade=smoothstep(0.,.05,g);
    gl_FragColor=vec4((vT*1.15+vec3(1.)*(train*.9+head*2.))*fade*(1.-hazeAmount(vW)*.75)*uDim,1.); ${OUT} }`,
});
export function greenPoints(n: number) {
  const R = rng(44), p: number[] = [], c: number[] = [], s: number[] = [];
  for (let i = 0; i < n; i++) { const band = R() < .4; const x = -5200 + R() * 10400, z = band ? -1500 + (R() - .5) * 700 : -5200 + R() * 9600; p.push(x, 14, z); const t = R(); c.push(.12 + t * .25, .85, .30 + t * .15); s.push(3 + R() * 3); }
  return points(p, c, s);
}
export function beacons() {
  const p: number[] = [], c: number[] = [], s: number[] = []; for (const [x, y, z] of [[33, 303.5, 0], [-33, 303.5, 0], [FAISAL.x, 268, FAISAL.z], [KAFD.x, 387, KAFD.z], [-262, 246, -2330]]) { p.push(x, y, z); c.push(1, .10, .06); s.push(3.4); } return points(p, c, s);
}
/** Road sign panel, drawn with the site's own font. */
export function signTexture(lines: [string, string][]) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d')!; x.fillStyle = '#0a5a3c'; x.fillRect(0, 0, 1024, 256); x.strokeStyle = '#e9f2ec'; x.lineWidth = 7; x.strokeRect(12, 12, 1000, 232); x.beginPath(); x.moveTo(512, 24); x.lineTo(512, 232); x.stroke();
  x.fillStyle = '#f4f8f5'; x.textAlign = 'center'; x.direction = 'rtl';
  lines.forEach(([a, b], i) => { const cx = 768 - i * 512; x.font = '700 58px "Thmanyah Sans"'; x.fillText(a, cx, 98, 450); x.font = '400 32px "Thmanyah Sans"'; x.fillText(b, cx, 146, 450); x.beginPath(); x.moveTo(cx - 8, 226); x.lineTo(cx - 8, 190); x.lineTo(cx - 24, 190); x.lineTo(cx, 164); x.lineTo(cx + 24, 190); x.lineTo(cx + 8, 190); x.lineTo(cx + 8, 226); x.fill(); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
}
