import { N, FIN_AT, RAYS, rand, TAU } from './config.js';

export const canvas = document.getElementById('stage');
export const ctx = canvas.getContext('2d');
export const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const view = { W: 0, H: 0, DPR: 1, S: 1, SEG: 7 };
export const pal = { line: [0, 0, 0], dim: [0, 0, 0], core: [0, 0, 0], glow: [0, 0, 0], ink: [0, 0, 0], eye: [0, 0, 0], additive: false };

export const G = { state: 'menu', hp: 100, shards: 0, kills: 0, goal: 10, t: 0, spawn: 0, shardT: 0, flash: 0, shake: 0 };
export const sim = { time: 0, wander: 0, venom: 100, spitKick: 0, speed: 0 };
export const pointer = { x: 0, y: 0, last: -99 };
export const lure = { x: 0, y: 0 };
export const head = { x: 0, y: 0, vx: 0, vy: 0, ang: 0, jaw: 0.12 };

export const P = Array.from({ length: N }, () => ({ x: 0, y: 0 }));
export const Q = Array.from({ length: N }, () => ({ x: 0, y: 0, tx: 1, ty: 0, nx: 0, ny: 1 }));

export const fins = [];
FIN_AT.forEach((idx, fi) => {
  [-1, 1].forEach((side) => {
    fins.push({
      idx,
      side,
      scale: fi === 0 ? 1 : 0.76,
      rays: Array.from({ length: RAYS }, () => ({ x: 0, y: 0, ready: false, tx: 0, ty: 0 }))
    });
  });
});

export const entities = {
  particles: [],
  puddles: [],
  shots: [],
  enemies: [],
  bolts: [],
  pickups: [],
  boss: null
};

export const spores = Array.from({ length: 70 }, () => ({
  x: Math.random(),
  y: Math.random(),
  s: rand(1, 3),
  v: rand(6, 18),
  ph: rand(0, TAU)
}));

export const CRACKS = Array.from({ length: 16 }, () => {
  let x = rand(-70, 330), y = rand(-60, 70);
  const pts = [[x, y]];
  for (let i = 0; i < 4; i++) {
    x += rand(-20, 24);
    y += rand(-16, 16);
    pts.push([x, y]);
  }
  return pts;
});