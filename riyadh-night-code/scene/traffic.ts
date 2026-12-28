import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { U } from '@/lib/state';
import { COMMON, OUT } from './glsl';
import { ROAD_X, rng } from './city';

const L = 10400, Z0 = -6400; // the traffic loop, metres
/** One car, nose to -z. aPart: 0 paint, 1 glass, 2 headlight, 3 tail light, 4 tyre, 5 beam on the road, 6 red smear on the road */
function car() {
  const part = (g: THREE.BufferGeometry, k: number) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); n.setAttribute('aPart', new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count).fill(k), 1)); return n; };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, k: number, tw = 1, td = 1) => {
    const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * tw, p.getY(i), p.getZ(i) * td); g.translate(x, y, z); g.computeVertexNormals(); return part(g, k); };
  const quad = (w: number, d: number, z: number, k: number) => part(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, .07, z), k);
  // Side profiles pushed out to the car's width, with rounded edges.
  const hull = (pts: [number, number][], width: number, k: number, bev = .07) => { const sh = new THREE.Shape(); pts.forEach(([z, y], i) => (i ? sh.lineTo(z, y) : sh.moveTo(z, y))); sh.closePath();
    return part(new THREE.ExtrudeGeometry(sh, { depth: width - bev * 2, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2 }).translate(0, 0, -(width - bev * 2) / 2).rotateY(-Math.PI / 2), k); };
  const w: THREE.BufferGeometry[] = [
    hull([[-2.24, .34], [-2.3, .56], [-2.18, .74], [-1.7, .86], [-1.0, .94], [1.6, 1.0], [2.2, .97], [2.3, .8], [2.26, .36]], 1.86, 0),
    hull([[-1.12, .92], [-.32, 1.38], [.2, 1.45], [.8, 1.43], [1.72, .98]], 1.56, 1, .1), hull([[-.3, 1.44], [.2, 1.5], [.82, 1.48], [.8, 1.46], [.2, 1.47]], 1.3, 0, .03)];
  for (const x of [-.66, .66]) { w.push(box(.42, .13, .1, x, .70, -2.30, 2), box(.5, .10, .1, x, .84, 2.33, 3)); for (const z of [-1.45, 1.45]) { const t = new THREE.CylinderGeometry(.34, .34, .24, 10).rotateZ(Math.PI / 2).translate(x * 1.28, .34, z); w.push(part(t, 4)); } }
  w.push(quad(5.2, 17, -10.6, 5), quad(2.6, 7, 5.6, 6)); return mergeGeometries(w)!;
}
export function trafficData(count: number) {
  const R = rng(3), off = new Float32Array(count * 4), col = new Float32Array(count * 3);
  const paints = [[.72, .72, .74], [.72, .72, .74], [.55, .55, .56], [.03, .03, .04], [.03, .03, .04], [.16, .17, .19], [.24, .03, .03], [.05, .08, .2], [.42, .35, .24]];
  for (let i = 0; i < count; i++) {
    const olaya = R() < .24, dir = R() < .5 ? -1 : 1, lane = Math.floor(R() * (olaya ? 3 : 4)); // right-hand traffic: heading north (-z) is on the +x side
    const x = olaya ? 100 - dir * (3 + lane * 3.6) : ROAD_X - dir * (7.9 + lane * 3.7);
    off.set([x, R() * L, dir * (olaya ? 11 + R() * 5 : 17 + (3 - lane) * 3.2 + R() * 4), R()], i * 4); col.set(paints[Math.floor(R() * paints.length)], i * 3);
  }
  return { off, col };
}
const MOVE = `attribute vec4 aOff; attribute vec3 aPaint; ${COMMON} vec3 carPos(){ return vec3(aOff.x,0.,${Z0}.+mod(aOff.y+aOff.z*uTime,${L}.)); }`;
export function carGeometry(count: number) {
  const { off, col } = trafficData(count), g = new THREE.InstancedBufferGeometry(), c = car(); g.attributes = { ...c.attributes } as any;
  g.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 4)); g.setAttribute('aPaint', new THREE.InstancedBufferAttribute(col, 3)); g.instanceCount = count; return g;
}
export const carMaterial = () => new THREE.ShaderMaterial({
  uniforms: U as any, transparent: true, depthWrite: true,
  vertexShader: `attribute float aPart; varying float vP; varying vec3 vW,vN,vL,vC; ${MOVE}
  void main(){ float s=aOff.z>0.?-1.:1.; vec3 q=position; q.xz*=s; vec3 o=carPos(); vW=q+o; vN=normal; vN.xz*=s; vL=position; vP=aPart; vC=aPaint; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);
    if(distance(o,cameraPosition)>900.||cityLit(o.xz)<.5) gl_Position=vec4(2.,2.,2.,1.); }`,
  fragmentShader: `varying float vP; varying vec3 vW,vN,vL,vC; ${COMMON}
  void main(){ vec3 N=normalize(vN), V=normalize(cameraPosition-vW); vec3 c; float a=1.;
    if(vP>4.5){ if(vP<5.5){ float z=(-vL.z-2.1)/17.; float w=mix(.7,2.5,z); a=exp(-vL.x*vL.x/(w*w))*smoothstep(0.,.08,z)*pow(1.-z,1.6); c=vec3(1.,.90,.72); a*=.42; } else { float z=(vL.z-2.1)/7.; a=exp(-vL.x*vL.x*1.3)*pow(1.-z,1.5)*.5; c=vec3(1.,.07,.035); } }
    else if(vP>3.5) c=vec3(.008); else if(vP>2.5) c=vec3(1.9,.05,.03); else if(vP>1.5) c=vec3(3.4,3.1,2.6);
    else { vec3 R=reflect(-V,N); float lamp=exp(-pow((abs(fract((vW.z+R.z*8.)/40.)-.5))*40.,2.)/26.)*max(R.y,0.); float fr=.06+.94*pow(1.-max(dot(N,V),0.),5.);
      vec3 base=vP<.5?vC:vec3(.012,.014,.02); c=base*(.075+.16*max(N.y,0.)*(.5+lamp)+.05*max(N.z*sign(vL.z),0.))+vec3(1.,.80,.54)*lamp*(.16+fr)*.8+vec3(.09,.075,.11)*(.06+fr); if(vP<.5&&vW.y<.5) c*=.4; }
    if(vP<4.5) c=atmos(c,vW); gl_FragColor=vec4(c*uDim,a); ${OUT} }`,
});
/** The same cars as light points, so traffic reads from the air. */
export function carLights(count: number) {
  const { off, col } = trafficData(count), n = count * 2, p = new Float32Array(n * 3), o = new Float32Array(n * 4), c = new Float32Array(n * 3), e = new Float32Array(n);
  for (let i = 0; i < count; i++) for (let k = 0; k < 2; k++) { o.set(off.subarray(i * 4, i * 4 + 4), (i * 2 + k) * 4); c.set(col.subarray(i * 3, i * 3 + 3), (i * 2 + k) * 3); e[i * 2 + k] = k; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aOff', new THREE.BufferAttribute(o, 4)); g.setAttribute('aPaint', new THREE.BufferAttribute(c, 3)); g.setAttribute('aEnd', new THREE.BufferAttribute(e, 1)); return g;
}
export const carLightMaterial = () => new THREE.ShaderMaterial({
  uniforms: U as any, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `attribute float aEnd; uniform float uPx; varying vec3 vC; ${MOVE}
  void main(){ float s=aOff.z>0.?1.:-1.; vec3 w=carPos()+vec3(0.,.75,(aEnd<.5?2.4:-2.4)*s); vec3 v=normalize(cameraPosition-w); float face=(aEnd<.5?1.:-1.)*s*v.z;
    vec4 m=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*m; float d=-m.z, px=(aEnd<.5?3.4:2.4)*uPx/d; gl_PointSize=clamp(px,2.,30.);
    float k=smoothstep(-.15,.5,face)*min(1.,.35+px*.5)*smoothstep(8.,75.,d); vC=(aEnd<.5?vec3(1.,.93,.80)*1.5:vec3(1.,.09,.05)*1.7)*k*(1.-hazeAmount(w))*uDim*cityLit(w.xz); if(k<.004) gl_Position=vec4(2.,2.,2.,1.); }`,
  fragmentShader: `varying vec3 vC; void main(){ vec2 q=gl_PointCoord-.5; float r=dot(q,q)*4.; if(r>1.) discard; gl_FragColor=vec4(vC*(pow(1.-r,4.)*1.5+.10*(1.-r)),1.); ${OUT} }`,
});
