export type Tier = 'high' | 'mid' | 'low' | 'lite';
export const TIERS = {
  high: { dpr: 1.5, density: .95, lamps: 26000, cars: 2000, post: true, palms: false, green: 5200 },
  mid: { dpr: 1.25, density: .6, lamps: 14000, cars: 1300, post: true, palms: true, green: 2600 },
  low: { dpr: 1, density: .4, lamps: 8000, cars: 700, post: false, palms: true, green: 1500 },
};
export function detect(): Tier {
  const q = new URLSearchParams(location.search).get('q') as Tier | null; if (q && ['high', 'mid', 'low', 'lite'].includes(q)) return q;
  try { const s = localStorage.getItem('riyadh-q') as Tier | null; if (s) return s; } catch {}
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 'lite';
  const c = document.createElement('canvas'), gl = c.getContext('webgl2'); if (!gl) return 'lite';
  const e = gl.getExtension('WEBGL_debug_renderer_info'), name = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); gl.getExtension('WEBGL_lose_context')?.loseContext();
  const nav = navigator as any, mem = nav.deviceMemory ?? 8, cores = navigator.hardwareConcurrency ?? 8;
  if (/swiftshader|llvmpipe|basic render/i.test(name) || nav.connection?.saveData || mem <= 2 || cores <= 2) return 'lite';
  if (matchMedia('(pointer: coarse)').matches) return mem <= 4 ? 'low' : 'mid';
  return mem <= 4 || /Intel/i.test(name) ? 'mid' : 'high';
}
