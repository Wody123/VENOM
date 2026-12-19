export const N = 64;
export const FIN_AT = [10, 24];
export const RAYS = 12;
export const SPIT_COST = 25;
export const VENOM_REGEN = 16;
export const MAX_PARTICLES = 1400;
export const TAU = Math.PI * 2;

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a, b) => a + Math.random() * (b - a);
export const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
export const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const fmt = (s) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0');
export const $ = (id) => document.getElementById(id);