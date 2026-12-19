import { N, clamp, rand, $ } from './config.js';
import { canvas, ctx, view, G, sim, pointer, head, P, entities } from './state.js';
import { readPalette, buildBg } from './sprites.js';
import { updateSerpent, emit, splat, spit } from './serpent.js';
import { startGame, togglePause, gameStep, hitEnemies } from './game.js';
import { updateHud } from './hud.js';
import { render } from './renderer.js';

function resize() {
  view.DPR = Math.min(2, window.devicePixelRatio || 1);
  view.W = window.innerWidth;
  view.H = window.innerHeight;
  canvas.width = Math.round(view.W * view.DPR);
  canvas.height = Math.round(view.H * view.DPR);
  ctx.setTransform(view.DPR, 0, 0, view.DPR, 0, 0);
  view.S = clamp(Math.min(view.W, view.H * 1.25) / 900, 0.55, 1.2);
  view.SEG = 7.4 * view.S;
  buildBg();
}

function step(dt) {
  sim.time += dt;
  updateSerpent(dt);

  for (let i = entities.shots.length - 1; i >= 0; i--) {
    const s = entities.shots[i];
    s.x += s.vx * dt; s.y += s.vy * dt; s.t -= dt;
    emit(s.x, s.y, rand(-25, 25), rand(-25, 25), rand(3, 6) * view.S, rand(0.3, 0.7), 0.8, 3);
    if (hitEnemies(s) || s.t <= 0) { splat(s.x, s.y); entities.shots.splice(i, 1); }
  }

  let w = 0;
  for (let i = 0; i < entities.particles.length; i++) {
    const p = entities.particles[i];
    p.life -= dt;
    if (p.life <= 0) continue;
    const k = Math.exp(-dt * p.d);
    p.vx *= k; p.vy *= k; p.x += p.vx * dt; p.y += p.vy * dt;
    entities.particles[w++] = p;
  }
  entities.particles.length = w;

  for (let i = entities.puddles.length - 1; i >= 0; i--) {
    entities.puddles[i].age += dt;
    entities.puddles[i].life -= dt;
    if (entities.puddles[i].life <= 0) entities.puddles.splice(i, 1);
  }

  gameStep(dt);
}

$('start').addEventListener('click', startGame);
$('retry').addEventListener('click', startGame);
window.addEventListener('pointermove', (e) => {
  pointer.x = e.clientX; pointer.y = e.clientY; pointer.last = sim.time;
}, { passive: true });
canvas.addEventListener('pointerdown', (e) => {
  pointer.x = e.clientX; pointer.y = e.clientY; pointer.last = sim.time; spit();
});
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'p' || k === 'escape') togglePause();
  else if (k === ' ') { e.preventDefault(); spit(); }
});
window.addEventListener('resize', resize);

resize();
readPalette();
pointer.x = view.W * 0.5; pointer.y = view.H * 0.5;
head.x = view.W * 0.5; head.y = view.H * 0.5;
for (let i = 0; i < N; i++) { P[i].x = head.x - i * view.SEG; P[i].y = head.y; }
for (let k = 0; k < 360; k++) step(1 / 60);
entities.particles = [];
entities.puddles = [];
entities.shots = [];
sim.time = 0;
pointer.last = -99;

let prev = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - prev) / 1000);
  prev = now;
  if (G.state !== 'pause') step(dt);
  render();
  updateHud(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);