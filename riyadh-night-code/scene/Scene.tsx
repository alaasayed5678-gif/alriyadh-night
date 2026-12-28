'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { BlendFunction, ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import { S, U } from '@/lib/state';
import { TIERS, type Tier } from './quality';
import { sample, world } from './path';
import { SPOTS } from '@/lib/spots';
import { towerGeometry, towerMaterial } from './tower';
import { ROAD_X, boxMaterial, boxes, cityLists, groundMaterial, lampPoints, pointMaterial, skyMaterial } from './city';
import { carGeometry, carLightMaterial, carLights, carMaterial } from './traffic';
import { SIGNS, beacons, boulevardGeometry, greenPoints, landmarkGeometry, metroGeometry, palmGeometry, palmMaterial, palmSpots, ribbonMaterial, roadsideGeometry, signTexture, solidMaterial, townGeometry } from './landmarks';

type G = Exclude<Tier, 'lite'>;
const damp = THREE.MathUtils.damp;

function Rig({ onFrame }: { onFrame: (dt: number) => void }) {
  const { camera, size, gl, advance } = useThree(), pos = useMemo(() => new THREE.Vector3(), []), look = useMemo(() => new THREE.Vector3(), []);
  const ePos = useMemo(() => new THREE.Vector3(), []), eLook = useMemo(() => new THREE.Vector3(), []), cur = useRef({ x: 0, y: 150, z: 0, r: 900, k: 0, mx: 0, my: 0, yaw: 0, pitch: .28 });
  // Timing hook for tests: draws one frame now and waits for the GPU to finish it.
  useEffect(() => { const w = window as any; if (w.__riyadh) w.__riyadh.frame = () => { advance(performance.now()); const g = gl.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); }; }, [advance, gl]);
  useFrame((st, raw) => {
    const dt = Math.min(raw, .05); onFrame(raw); const cam = camera as THREE.PerspectiveCamera;
    S.t = S.jump ? S.target : damp(S.t, S.target, 5.5, dt); S.jump = false;
    if (Math.abs(S.t - S.target) < 1e-5) S.t = S.target;
    const t = S.t, w = world(t), time = st.clock.elapsedTime, c = cur.current; let fov = sample(t, pos, look);
    c.mx = damp(c.mx, S.mouse.x, 2.5, dt); c.my = damp(c.my, S.mouse.y, 2.5, dt);
    c.k = damp(c.k, S.explore ? 1 : 0, 2.2, dt); if (c.k < .0005) c.k = 0;
    // Hand-held drift and a little parallax with the pointer, scaled to how far the subject is.
    const d = Math.min(260, pos.distanceTo(look)), side = new THREE.Vector3().subVectors(look, pos).normalize().cross(cam.up).normalize();
    const calm = t > 2.15 && t < 2.7 ? .25 : 1;
    pos.addScaledVector(side, (c.mx * .05 + Math.sin(time * .21) * .006) * d * calm); pos.y += (-c.my * .025 + Math.sin(time * .17 + 1) * .004) * d * calm;
    if (c.k > 0) { const s = SPOTS.find(q => q.id === S.explore) || SPOTS.find(q => q.id === 'kingdom')!; const e = 1.9;
      c.x = damp(c.x, s.at[0], e, dt); c.y = damp(c.y, s.at[1], e, dt); c.z = damp(c.z, s.at[2], e, dt); c.r = damp(c.r, s.r * S.zoom, e, dt); S.yaw -= dt * .012; c.yaw = damp(c.yaw, S.yaw, 5, dt); c.pitch = damp(c.pitch, S.pitch, 5, dt);
      ePos.set(c.x + Math.sin(c.yaw) * Math.cos(c.pitch) * c.r, Math.max(6, c.y + Math.sin(c.pitch) * c.r), c.z + Math.cos(c.yaw) * Math.cos(c.pitch) * c.r); eLook.set(c.x, c.y, c.z);
      const k = c.k * c.k * (3 - 2 * c.k); pos.lerp(ePos, k); look.lerp(eLook, k); fov = THREE.MathUtils.lerp(fov, 42, k); }
    // On tall screens open the lens so the subject still fits.
    const asp = size.width / size.height, wide = asp < 1.45 ? Math.pow(1.45 / asp, asp < 1 ? .52 : .6) : 1; fov = Math.min(88, 2 * Math.atan(Math.tan(fov * Math.PI / 360) * wide) * 180 / Math.PI);
    cam.position.copy(pos); cam.lookAt(look); cam.rotateZ(Math.sin(time * .13) * .0015); if (Math.abs(cam.fov - fov) > .001) { cam.fov = fov; } cam.updateProjectionMatrix();
    U.uTime.value = time % 5000; U.uPx.value = size.height * gl.getPixelRatio() / (2 * Math.tan(fov * Math.PI / 360));
    U.uLitR.value = w.lit; U.uWall.value = w.wall; U.uMetro.value = w.metro; U.uGreen.value = w.green; U.uExpo.value = w.expo; U.uDim.value = THREE.MathUtils.lerp(w.dim, 1, c.k); U.uFog.value = w.fog; U.uArchI.value = w.arch;
    // The arch drifts between warm white and pale violet, as the real one changes colour.
    const h = .5 + .5 * Math.sin(time * .12 + t); U.uArch.value.setRGB(THREE.MathUtils.lerp(1, .84, h), THREE.MathUtils.lerp(.95, .86, h), THREE.MathUtils.lerp(.88, 1.06, h));
  }, -1);
  return null;
}

const still = { frustumCulled: false } as const;
function Mesh2({ g, m, o = 0 }: { g: THREE.BufferGeometry; m: THREE.Material; o?: number }) { return <mesh geometry={g} material={m} renderOrder={o} {...still} />; }
function Points2({ g, m, o = 5 }: { g: THREE.BufferGeometry; m: THREE.Material; o?: number }) { return <points geometry={g} material={m} renderOrder={o} {...still} />; }

function Core({ q }: { q: (typeof TIERS)[G] }) {
  const a = useMemo(() => { const { low, tall } = cityLists(q.density); return { sky: new THREE.SphereGeometry(10, 48, 32), skyM: skyMaterial(), ground: new THREE.PlaneGeometry(44000, 44000, 1, 1).rotateX(-Math.PI / 2), groundM: groundMaterial(), tower: towerGeometry(), towerM: towerMaterial(), low: boxes(low, 1), tall: boxes(tall, 14), boxM: boxMaterial(), lamps: lampPoints(q.lamps), lampM: pointMaterial(0), marks: landmarkGeometry(), solidM: solidMaterial(), beac: beacons(), beacM: pointMaterial(1) }; }, [q]);
  return <><Mesh2 g={a.tower} m={a.towerM} /><Mesh2 g={a.marks} m={a.solidM} /><Mesh2 g={a.tall} m={a.boxM} /><Mesh2 g={a.low} m={a.boxM} /><Mesh2 g={a.ground} m={a.groundM} o={1} /><Mesh2 g={a.sky} m={a.skyM} o={2} /><Points2 g={a.lamps} m={a.lampM} /><Points2 g={a.beac} m={a.beacM} /></>;
}
function Traffic({ q }: { q: (typeof TIERS)[G] }) {
  const a = useMemo(() => ({ g: carGeometry(q.cars), m: carMaterial(), l: carLights(q.cars), lm: carLightMaterial(), r: roadsideGeometry(q.palms), rm: solidMaterial() }), [q]);
  return <><Mesh2 g={a.r} m={a.rm} /><Mesh2 g={a.g} m={a.m} o={3} /><Points2 g={a.l} m={a.lm} o={6} /></>;
}
function Details({ q }: { q: (typeof TIERS)[G] }) {
  const a = useMemo(() => { const spots = palmSpots(), p = new THREE.InstancedMesh(palmGeometry(q.palms), palmMaterial(), spots.length); spots.forEach((m, i) => p.setMatrixAt(i, m)); p.frustumCulled = false;
    return { p, town: townGeometry(), tm: solidMaterial(), metro: metroGeometry(), mm: ribbonMaterial(0), bou: boulevardGeometry(), bm: ribbonMaterial(1), green: greenPoints(q.green), gm: pointMaterial(2) }; }, [q]);
  const signs = useMemo(() => [signTexture([['مركز الملك عبدالله المالي', 'King Abdullah Financial District'], ['طريق الملك فهد', 'King Fahd Road']]), signTexture([['المطار', 'Airport'], ['شمال الرياض', 'North Riyadh']])], []);
  return <><primitive object={a.p} /><Mesh2 g={a.town} m={a.tm} /><Mesh2 g={a.metro} m={a.mm} o={7} /><Mesh2 g={a.bou} m={a.bm} o={7} /><Points2 g={a.green} m={a.gm} />
    {SIGNS.map((z, i) => <mesh key={z} position={[ROAD_X + 14, 13.7, z + .3]} renderOrder={3}><planeGeometry args={[21, 5.25]} /><meshBasicMaterial map={signs[i]} color="#8f8f8f" toneMapped={false} /></mesh>)}</>;
}

export default function Scene({ tier, onReady, onTooSlow }: { tier: G; onReady: () => void; onTooSlow: () => void }) {
  const q = TIERS[tier], [stage, setStage] = useState(0), [dpr, setDpr] = useState(q.dpr), [post, setPost] = useState(q.post), [on, setOn] = useState(true);
  const perf = useRef({ n: 0, sum: 0, warm: 0, dpr: q.dpr, post: q.post, bad: 0 }), auto = useMemo(() => !new URLSearchParams(location.search).has('q'), []);
  // The city arrives in order: tower and skyline, then traffic, then the details further down the road.
  useEffect(() => { if (stage >= 3) return; const id = setTimeout(() => { setStage(s => s + 1); if (stage === 0) onReady(); }, stage === 0 ? 120 : 500); return () => clearTimeout(id); }, [stage, onReady]);
  useEffect(() => { const f = () => setOn(!document.hidden); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);
  const onFrame = (dt: number) => { const p = perf.current; if (!auto || dt > .4) return; if (++p.warm < 150) return; p.n++; p.sum += dt; if (p.n < 70) return; const ms = p.sum / p.n * 1000; p.n = 0; p.sum = 0;
    if (ms < 25) { p.bad = 0; return; } p.bad++; if (p.dpr > .8) { p.dpr = Math.max(.8, p.dpr - .25); setDpr(p.dpr); } else if (p.post) { p.post = false; setPost(false); } else if (ms > 60 && p.bad > 3) onTooSlow(); };
  return <Canvas dpr={Math.min(dpr, (typeof window === 'undefined' ? 1 : window.devicePixelRatio) * 1.0 < 1 ? 1 : dpr)} frameloop={on ? 'always' : 'never'} camera={{ near: 1.2, far: 30000, fov: 34, position: [0, 430, 1500] }} gl={{ antialias: !q.post, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, preserveDrawingBuffer: typeof location !== 'undefined' && location.search.includes('shots') }}>
    <Rig onFrame={onFrame} />
    <Core q={q} />{stage > 0 && <Traffic q={q} />}{stage > 1 && <Details q={q} />}
    {post && <EffectComposer multisampling={tier === 'high' ? 4 : 0} stencilBuffer={false}><Bloom mipmapBlur intensity={.62} luminanceThreshold={.62} luminanceSmoothing={.5} radius={.72} /><ToneMapping mode={ToneMappingMode.ACES_FILMIC} /><Vignette offset={.24} darkness={.62} /><Noise premultiply blendFunction={BlendFunction.ADD} opacity={.05} /></EffectComposer>}
  </Canvas>;
}
