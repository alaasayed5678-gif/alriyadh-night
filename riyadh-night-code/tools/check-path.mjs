// Walks the camera path and reports any place where it comes within 5 m of a building.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const r = path.join(import.meta.dirname, '..'), d = path.join(r, '.next', 'check'); fs.mkdirSync(d, { recursive: true });
const cp = (a, b) => fs.writeFileSync(path.join(d, b), fs.readFileSync(path.join(r, a), 'utf8').replaceAll('@/lib/state', './state.mts').replaceAll("'./glsl'", "'./glsl.mts'"));
cp('scene/city.ts', 'city.mts'); cp('scene/glsl.ts', 'glsl.mts'); cp('scene/path.ts', 'path.mts'); cp('lib/state.ts', 'state.mts');
const { cityLists, FAISAL } = await import(pathToFileURL(path.join(d, 'city.mts'))), { sample } = await import(pathToFileURL(path.join(d, 'path.mts'))), { Vector3 } = await import('three');
const { low, tall } = cityLists(1), all = [...low, ...tall, { x: FAISAL.x, z: FAISAL.z, w: 50, d: 50, h: 270 }], p = new Vector3(), l = new Vector3(), hit = new Map();
for (let t = 0; t <= 12; t += .002) { sample(t, p, l); for (const b of all) { const m = 5, R = b.r ? Math.hypot(b.w, b.d) / 2 : 0; if (p.y < b.h + m && Math.abs(p.x - b.x) < (R || b.w / 2) + m && Math.abs(p.z - b.z) < (R || b.d / 2) + m) hit.set(b, [...(hit.get(b) || []), +t.toFixed(3)]); } }
for (const [b, t] of hit) console.log(`t ${t[0]}-${t.at(-1)}  box x${b.x | 0} z${b.z | 0} h${b.h | 0}`); console.log(hit.size ? hit.size + ' collisions' : 'path is clear');
