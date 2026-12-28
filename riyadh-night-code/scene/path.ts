import { Vector3 } from 'three';
/** Camera keys. t = chapter index + progress inside it. Read it as a shot list. */
type K = [t: number, x: number, y: number, z: number, lx: number, ly: number, lz: number, fov: number];
export const KEYS: K[] = [
  // 0 the opening aerial, from the south
  [0.00, -30, 262, 1230, 0, 158, 0, 35],
  [0.55, -6, 258, 1090, 0, 160, 0, 35],
  // 1 down to the tower, then up its face
  [1.00, 60, 232, 830, 0, 160, 0, 37],
  [1.30, 105, 170, 470, 0, 150, 0, 42],
  [1.55, 74, 92, 196, -4, 160, 0, 52],
  [1.78, 26, 120, 118, -4, 218, 0, 56],
  // 2 the gate: level with the arch, through it, out over the road
  [2.00, 5, 196, 118, 0, 244, 0, 54],
  [2.20, 0, 240, 104, 0, 246, -60, 48],
  [2.36, 0, 246, 52, 0, 243, -300, 56],
  [2.50, 0, 246, 0, 0, 232, -700, 70],
  [2.64, -4, 243, -62, -20, 214, -900, 66],
  [2.85, -46, 206, -230, -110, 120, -1000, 54],
  // 3 King Fahd Road, just above the cars
  [3.00, -108, 142, -430, -146, 50, -1000, 50],
  [3.22, -150, 40, -790, -148, 14, -1300, 54],
  [3.45, -145, 9.5, -1190, -145, 9, -1600, 60],
  [3.75, -139, 7.2, -1840, -144, 10, -2300, 62],
  // 4 up and around the financial district
  [4.00, -147, 24, -2440, -40, 70, -3300, 56],
  [4.25, -240, 120, -2960, 90, 150, -3800, 50],
  [4.55, -330, 250, -3420, 150, 185, -3860, 48],
  [4.80, -360, 380, -4180, 170, 190, -3800, 46],
  // 5 rises over the whole city and turns south
  [5.00, -120, 620, -4820, 160, 130, -3300, 46],
  [5.30, 260, 900, -4300, 200, 60, -1500, 46],
  [5.70, 560, 820, -1500, 700, 20, 1200, 46],
  // 6 the old town
  [6.00, 900, 520, 1500, 1240, 10, 3000, 44],
  [6.18, 1215, 120, 3010, 1300, 10, 3300, 42],
  [6.34, 1276, 13, 3392, 1300, 9.5, 3300, 46],
  [6.52, 1334, 17, 3402, 1300, 10, 3300, 46],
  [6.75, 1420, 190, 3760, 1300, 0, 3280, 46],
  // 7 the city grows out of it
  [7.00, 1420, 620, 4400, 1250, 0, 3000, 46],
  [7.40, 1200, 1500, 5300, 1050, 0, 2300, 46],
  [7.75, 700, 2150, 5600, 600, 0, 1300, 46],
  // 8 straight down, almost a map
  [8.00, 380, 2900, 4300, 330, 0, 900, 46],
  [8.45, 200, 3500, 1900, 180, 0, 100, 46],
  [8.75, 60, 3000, 2500, 40, 0, 0, 44],
  // 9 landmarks
  [9.00, -200, 1300, 2800, 40, 60, 600, 40],
  [9.30, -330, 330, 1880, 90, 150, 700, 40],
  [9.70, -430, 260, 1220, 70, 150, 300, 42],
  // 10 the plan of the coming city
  [10.00, -900, 900, 2300, 0, 40, 0, 42],
  [10.22, -1500, 1900, 3500, 100, 0, -700, 46],
  [10.50, -900, 2000, 2700, 100, 0, -1300, 46],
  [10.78, 900, 1150, -2400, 1450, 0, -5200, 46],
  // 11 back to the panorama
  [11.00, 1500, 900, -2600, 200, 60, -1800, 46],
  [11.40, 720, 440, 1480, 40, 190, 0, 38],
  [12.00, -90, 285, 1330, 10, 238, 0, 36],
];
const n = KEYS.length, A = new Array(8).fill(0);
// Cubic Hermite with time-aware tangents; a tangent goes flat where a value turns, so nothing overshoots.
const M = KEYS.map((k, i) => k.map((_, c) => { if (!c) return 0; const a = KEYS[Math.max(0, i - 1)], b = KEYS[Math.min(n - 1, i + 1)]; if (i === 0 || i === n - 1) return 0;
  const d0 = (k[c] - a[c]) / (k[0] - a[0]), d1 = (b[c] - k[c]) / (b[0] - k[0]); if (d0 * d1 <= 0) return 0; const h0 = k[0] - a[0], h1 = b[0] - k[0]; return 3 * (h0 + h1) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1); }));
export function sample(t: number, pos: Vector3, look: Vector3) {
  t = Math.min(Math.max(t, 0), 12); let i = 0; while (i < n - 2 && KEYS[i + 1][0] < t) i++;
  const a = KEYS[i], b = KEYS[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u;
  for (let c = 1; c < 8; c++) A[c] = (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * h * M[i][c] + (-2 * u3 + 3 * u2) * b[c] + (u3 - u2) * h * M[i + 1][c];
  pos.set(A[1], A[2], A[3]); look.set(A[4], A[5], A[6]); return A[7] as number;
}
const ramp = (t: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Population chapter: years against the radius of the lit city. */
export const GROWTH: [number, number, number][] = [[7.1, 1974, 0.67], [7.24, 1992, 2.8], [7.38, 2004, 4.1], [7.5, 2010, 5.2], [7.66, 2022, 7.0]];
export function world(t: number) {
  // The lights go out until only the walled town is left, then return with the census.
  let r = 1e5; if (t > 5.55 && t < 7.9) { const out = ramp(t, 5.55, 6.14), grow = ramp(t, 6.86, 7.7); r = t < 6.5 ? Math.exp(mix(Math.log(14000), Math.log(150), out)) : Math.exp(mix(Math.log(150), Math.log(14000), Math.pow(grow, .62))); if (t > 7.7) r = 14000 + (t - 7.7) * 2e5; }
  return {
    lit: r, wall: ramp(t, 5.9, 6.1) * (1 - ramp(t, 6.56, 6.74)),
    metro: ramp(t, 10.04, 10.36) * (1 - ramp(t, 11.02, 11.3)), green: ramp(t, 10.36, 10.62) * (1 - ramp(t, 11.02, 11.3)), expo: ramp(t, 10.6, 10.76) * (1 - ramp(t, 11.1, 11.4)),
    dim: 1 - .42 * (ramp(t, 8.02, 8.2) * (1 - ramp(t, 8.8, 9))) - .58 * (ramp(t, 9.05, 9.25) * (1 - ramp(t, 9.75, 9.95))),
    fog: mix(1, .5, ramp(t, 7.2, 8)) + .5 * ramp(t, 8.9, 9.4) - .45 * ramp(t, 10, 10.3) + .45 * ramp(t, 11, 11.4),
    arch: 1 + .55 * ramp(t, 2.2, 2.46) * (1 - ramp(t, 2.52, 2.7)),
  };
}
