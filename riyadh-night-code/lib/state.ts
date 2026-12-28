import { Color, Vector2 } from 'three';
/** Mutable state shared by the scroll layer and the render loop (never through React). */
export const S = {
  target: 0, t: 0, explore: null as null | string, yaw: 0, pitch: 0.28, zoom: 1,
  mouse: new Vector2(), ready: false, jump: false,
};
const v = <T,>(value: T) => ({ value });
/** One uniform object, shared by reference by every material in the world. */
export const U = {
  uTime: v(0), uPx: v(900), uFog: v(1), uLitR: v(1e5), uWall: v(0), uTown: v(new Vector2(1300, 3300)),
  uMetro: v(0), uGreen: v(0), uExpo: v(0), uArch: v(new Color(1, 0.97, 0.95)), uArchI: v(1), uDim: v(1),
};
