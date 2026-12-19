import { N, RAYS, SPIT_COST, VENOM_REGEN, MAX_PARTICLES, TAU, clamp, lerp, rand, rgba, angleDiff } from './config.js';
import { ctx, view, pal, G, sim, pointer, lure, head, P, Q, fins, entities, reduceMotion } from './state.js';
import { glowAt } from './sprites.js';

export function girth(t) {
  if (t < 0.28) return Math.sin((t / 0.28) * Math.PI / 2);
  return Math.pow(1 - (t - 0.28) / 0.72, 1.15);
}

export const ribLength = (i) => view.S * (6 + 56 * girth(i / (N - 1)));

export function emit(x, y, vx, vy, size, life, alpha, drag, red) {
  if (entities.particles.length >= MAX_PARTICLES) return;
  entities.particles.push({ x, y, vx, vy, s: size, life, max: life, a: alpha, d: drag, red });
}

export function splat(x, y) {
  entities.puddles.push({
    x, y, r: rand(26, 38) * view.S, age: 0, life: 7, max: 7,
    pts: Array.from({ length: 9 }, () => rand(0.72, 1.25)), rot: rand(0, TAU)
  });
  if (entities.puddles.length > 24) entities.puddles.shift();
  for (let k = 0; k < 30; k++) {
    const a = rand(0, TAU), v = rand(60, 320) * view.S;
    emit(x, y, Math.cos(a) * v, Math.sin(a) * v, rand(3, 7) * view.S, rand(0.5, 1.3), 1, 3.2);
  }
}

export function fangTips() {
  const q = Q[0], j = head.jaw * 10;
  const c = Math.cos(head.ang), s = Math.sin(head.ang), k = view.S * 1.15;
  return [-1, 1].map((side) => {
    const lx = 30, ly = side * (4 + j * 0.8);
    return { x: q.x + (lx * c - ly * s) * k, y: q.y + (lx * s + ly * c) * k };
  });
}

export function spit() {
  if (G.state !== 'play' || sim.venom < SPIT_COST) return;
  sim.venom -= SPIT_COST;
  sim.spitKick = 1;
  const c = Math.cos(head.ang), s = Math.sin(head.ang);
  const reach = 640 * view.S, flight = 0.42, k = view.S * 1.15;
  entities.shots.push({
    x: Q[0].x + c * 28 * k,
    y: Q[0].y + s * 28 * k,
    vx: (c * reach) / flight,
    vy: (s * reach) / flight,
    t: flight
  });
  head.vx -= c * 380 * view.S;
  head.vy -= s * 380 * view.S;
}

export function updateSerpent(dt) {
  const { W, H, S, SEG } = view;
  const idle = sim.time - pointer.last > 1.4 && !reduceMotion && G.state !== 'play';
  sim.wander = lerp(sim.wander, idle ? 1 : 0, 1 - Math.exp(-dt * 1.2));
  const rx = Math.min(W * 0.26, 300), ry = Math.min(H * 0.22, 200);
  lure.x = clamp(pointer.x + Math.cos(sim.time * 0.55) * rx * sim.wander, 40, W - 40);
  lure.y = clamp(pointer.y + Math.sin(sim.time * 0.83 + 0.6) * ry * sim.wander, 40, H - 40);

  head.vx += ((lure.x - head.x) * 26 - head.vx * 8.5) * dt;
  head.vy += ((lure.y - head.y) * 26 - head.vy * 8.5) * dt;
  let sp = Math.hypot(head.vx, head.vy);
  const cap = 1500 * S + 500;
  if (sp > cap) { head.vx *= cap / sp; head.vy *= cap / sp; sp = cap; }
  head.x += head.vx * dt;
  head.y += head.vy * dt;
  sim.speed = lerp(sim.speed, sp, 1 - Math.exp(-dt * 8));

  P[0].x = head.x;
  P[0].y = head.y;
  for (let i = 1; i < N; i++) {
    const a = P[i - 1], b = P[i];
    const dx = b.x - a.x, dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 0.0001;
    b.x = a.x + (dx / d) * SEG;
    b.y = a.y + (dy / d) * SEG;
  }

  const energy = (reduceMotion ? 0.15 : 0.3) + 0.7 * clamp(sim.speed / 600, 0, 1);
  for (let i = 0; i < N; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)];
    let tx = b.x - a.x, ty = b.y - a.y;
    const d = Math.hypot(tx, ty) || 1;
    tx /= d; ty /= d;
    const t = i / (N - 1), ramp = Math.min(1, i / 7);
    const amp = S * (2 + 16 * Math.pow(t, 0.8)) * energy * ramp * ramp;
    const off = amp * Math.sin(sim.time * 7 - i * 0.28);
    Q[i].x = P[i].x - ty * off;
    Q[i].y = P[i].y + tx * off;
  }

  for (let i = 0; i < N; i++) {
    const a = Q[Math.max(0, i - 1)], b = Q[Math.min(N - 1, i + 1)];
    const tx = b.x - a.x, ty = b.y - a.y;
    const d = Math.hypot(tx, ty) || 1;
    Q[i].tx = tx / d; Q[i].ty = ty / d; Q[i].nx = -ty / d; Q[i].ny = tx / d;
  }

  const target = Math.atan2(Q[0].y - Q[3].y, Q[0].x - Q[3].x);
  head.ang += angleDiff(target, head.ang) * (1 - Math.exp(-dt * 16));

  sim.spitKick = Math.max(0, sim.spitKick - dt * 2.4);
  const jawTarget = 0.12 + 0.2 * clamp(sim.speed / 900, 0, 1) + sim.spitKick * 0.9;
  head.jaw = lerp(head.jaw, jawTarget, 1 - Math.exp(-dt * 14));
  sim.venom = Math.min(100, sim.venom + VENOM_REGEN * dt);

  for (const f of fins) {
    const q = Q[f.idx];
    for (let k = 0; k < RAYS; k++) {
      const u = k / (RAYS - 1), ang = lerp(0.25, 1.9, u);
      const dx = q.tx * Math.cos(ang) + q.nx * f.side * Math.sin(ang);
      const dy = q.ty * Math.cos(ang) + q.ny * f.side * Math.sin(ang);
      const len = S * f.scale * (66 + 88 * Math.sin(Math.PI * (0.12 + 0.76 * u)));
      const r = f.rays[k];
      r.tx = q.x + dx * len; r.ty = q.y + dy * len;
      if (!r.ready) { r.x = r.tx; r.y = r.ty; r.ready = true; }
      const rate = 1 - Math.exp(-dt * (5.5 + u * 2));
      r.x += (r.tx - r.x) * rate;
      r.y += (r.ty - r.y) * rate;
    }
  }

  if (!reduceMotion) {
    for (const tip of fangTips()) {
      if (Math.random() < dt * 5) emit(tip.x, tip.y, rand(-12, 12), rand(-12, 12), rand(2.5, 4.5) * S, rand(0.7, 1.2), 0.9, 2);
    }
    const shed = clamp(sim.speed / 55, 0, 14) * dt;
    let n = shed + (Math.random() < (shed % 1) ? 1 : 0);
    for (; n >= 1; n--) {
      const i = Math.floor(rand(N * 0.3, N - 1)), q = Q[i];
      const side = Math.random() < 0.5 ? -1 : 1;
      emit(q.x + q.nx * side * rand(0, 14) * S, q.y + q.ny * side * rand(0, 14) * S,
        q.nx * side * rand(5, 22), q.ny * side * rand(5, 22), rand(2, 4.5) * S, rand(0.9, 1.7), 0.5, 1.6);
    }
  }
}

export function drawPuddles() {
  for (const p of entities.puddles) {
    const grow = 1 - Math.exp(-p.age * 14);
    const a = clamp(p.life / 2.5, 0, 1), r = p.r * grow;
    glowAt(p.x, p.y, r * 1.7, 0.55 * a);
    ctx.beginPath();
    const n = p.pts.length;
    const pt = (k) => {
      const ang = p.rot + (k / n) * TAU, rr = r * p.pts[k % n];
      return [p.x + Math.cos(ang) * rr, p.y + Math.sin(ang) * rr];
    };
    const [sx, sy] = pt(0), [nx, ny] = pt(1);
    ctx.moveTo((sx + nx) / 2, (sy + ny) / 2);
    for (let k = 1; k <= n; k++) {
      const [cx, cy] = pt(k), [ex, ey] = pt(k + 1);
      ctx.quadraticCurveTo(cx, cy, (cx + ex) / 2, (cy + ey) / 2);
    }
    ctx.closePath();
    ctx.fillStyle = rgba(pal.glow, 0.2 * a);
    ctx.fill();
    ctx.strokeStyle = rgba(pal.core, 0.55 * a);
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

export function drawFins() {
  const { S } = view;
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = rgba(pal.line, 0.42);
  ctx.beginPath();
  for (const f of fins) {
    const q = Q[f.idx];
    for (let k = 0; k < RAYS; k++) {
      const r = f.rays[k];
      const cx = q.x + (r.tx - q.x) * 0.5 + q.tx * 14 * S;
      const cy = q.y + (r.ty - q.y) * 0.5 + q.ty * 14 * S;
      ctx.moveTo(q.x, q.y);
      ctx.quadraticCurveTo(cx, cy, r.x, r.y);
    }
  }
  ctx.stroke();

  ctx.strokeStyle = rgba(pal.line, 0.2);
  ctx.beginPath();
  for (const f of fins) {
    const q = Q[f.idx];
    for (let k = 0; k < RAYS - 1; k++) {
      const a = f.rays[k], b = f.rays[k + 1];
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const tx = (a.tx + b.tx) / 2, ty = (a.ty + b.ty) / 2;
      const cx = q.x + (tx - q.x) * 0.5 + q.tx * 14 * S;
      const cy = q.y + (ty - q.y) * 0.5 + q.ty * 14 * S;
      ctx.moveTo(q.x, q.y);
      ctx.quadraticCurveTo(cx, cy, lerp(q.x, mx, 0.86), lerp(q.y, my, 0.86));
    }
  }
  ctx.stroke();
}

export function drawRibs() {
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = rgba(pal.line, 0.5);
  ctx.beginPath();
  for (let i = 3; i < N; i++) {
    const q = Q[i];
    const L = ribLength(i) * (1 + 0.07 * Math.sin(sim.time * 2.2 - i * 0.35));
    for (let side = -1; side <= 1; side += 2) {
      const nx = q.nx * side, ny = q.ny * side;
      ctx.moveTo(q.x, q.y);
      ctx.quadraticCurveTo(
        q.x + nx * L * 0.95 + q.tx * L * 0.05, q.y + ny * L * 0.95 + q.ty * L * 0.05,
        q.x + nx * L * 0.78 + q.tx * L * 0.75, q.y + ny * L * 0.78 + q.ty * L * 0.75
      );
    }
  }
  ctx.stroke();

  ctx.strokeStyle = rgba(pal.line, 0.26);
  ctx.beginPath();
  for (let i = 4; i < N - 1; i++) {
    const a = Q[i], b = Q[i + 1];
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const L = ribLength(i) * 0.62;
    for (let side = -1; side <= 1; side += 2) {
      const nx = a.nx * side, ny = a.ny * side;
      ctx.moveTo(mx, my);
      ctx.quadraticCurveTo(mx + nx * L * 0.95, my + ny * L * 0.95,
        mx + nx * L * 0.7 + a.tx * L * 0.8, my + ny * L * 0.7 + a.ty * L * 0.8);
    }
  }
  ctx.stroke();
}

export function drawSpine() {
  const { S, SEG } = view;
  ctx.lineWidth = 1;
  ctx.strokeStyle = rgba(pal.core, pal.additive ? 0.4 : 0.55);
  ctx.beginPath();
  ctx.moveTo(Q[0].x, Q[0].y);
  for (let i = 1; i < N; i++) ctx.lineTo(Q[i].x, Q[i].y);
  ctx.stroke();

  ctx.fillStyle = rgba(pal.line, 0.88);
  for (let i = 2; i < N; i++) {
    const q = Q[i], w = S * (1.5 + 2.8 * girth(i / (N - 1)));
    ctx.beginPath();
    ctx.ellipse(q.x, q.y, SEG * 0.42, w, Math.atan2(q.ty, q.tx), 0, TAU);
    ctx.fill();
  }

  const idx = N - 1 - ((sim.time * 20) % (N + 16));
  for (let i = 0; i < N; i++) {
    const d = Math.abs(i - idx);
    if (d < 6) glowAt(Q[i].x, Q[i].y, S * 13 * (1 - d / 6), 0.9 * (1 - d / 6));
  }
  for (let i = 8; i < N; i += 6) glowAt(Q[i].x, Q[i].y, S * 7, 0.3);
}

export function drawHead() {
  const { S } = view;
  const q = Q[0], j = head.jaw * 10;
  ctx.save();
  ctx.translate(q.x, q.y);
  ctx.rotate(head.ang);
  ctx.scale(S * 1.15, S * 1.15);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  ctx.strokeStyle = rgba(pal.line, 0.65);
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let side = -1; side <= 1; side += 2) {
    for (let k = 0; k < 3; k++) {
      ctx.moveTo(-6 - k * 3.5, side * (8.5 + k * 1.2));
      ctx.quadraticCurveTo(-20 - k * 7, side * (15 + k * 5), -40 - k * 9, side * (16 + k * 11));
    }
  }
  ctx.stroke();

  ctx.strokeStyle = rgba(pal.line, 0.85);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let side = -1; side <= 1; side += 2) {
    ctx.moveTo(-10, side * 6);
    ctx.lineTo(21, side * (2.5 + j));
  }
  ctx.stroke();

  const prev = ctx.globalCompositeOperation;
  ctx.globalCompositeOperation = 'source-over';
  ctx.beginPath();
  ctx.moveTo(25, 0);
  ctx.bezierCurveTo(21, -4, 12, -8, 3, -11);
  ctx.bezierCurveTo(-6, -13.5, -14, -9.5, -17, -4);
  ctx.lineTo(-18, 0);
  ctx.lineTo(-17, 4);
  ctx.bezierCurveTo(-14, 9.5, -6, 13.5, 3, 11);
  ctx.bezierCurveTo(12, 8, 21, 4, 25, 0);
  ctx.closePath();
  ctx.fillStyle = rgba(pal.ink, 1);
  ctx.fill();
  ctx.globalCompositeOperation = prev;
  ctx.strokeStyle = rgba(pal.line, 0.95);
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.lineWidth = 0.8;
  ctx.strokeStyle = rgba(pal.line, 0.45);
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-14, 0);
  for (let side = -1; side <= 1; side += 2) {
    ctx.moveTo(12, side * 2.2);
    ctx.quadraticCurveTo(2, side * 7.5, -9, side * 8);
  }
  ctx.stroke();

  ctx.fillStyle = rgba(pal.line, 1);
  for (let side = -1; side <= 1; side += 2) {
    ctx.beginPath();
    ctx.moveTo(15, side * 2.4);
    ctx.quadraticCurveTo(24, side * (2.8 + j * 0.3), 30, side * (4 + j * 0.8));
    ctx.quadraticCurveTo(23, side * 1.4, 19, side * 1.5);
    ctx.closePath();
    ctx.fill();
  }

  const ph = sim.time % 2.3;
  if (ph < 0.55) {
    const e = Math.sin((ph / 0.55) * Math.PI), len = 6 + 20 * e;
    ctx.strokeStyle = rgba(pal.eye, 0.9);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(24, 0); ctx.lineTo(24 + len, 0);
    ctx.moveTo(24 + len, 0); ctx.lineTo(24 + len + 5, -3.2);
    ctx.moveTo(24 + len, 0); ctx.lineTo(24 + len + 5, 3.2);
    ctx.stroke();
  }

  for (let side = -1; side <= 1; side += 2) {
    glowAt(-1, side * 5.2, 11, 1);
    ctx.fillStyle = rgba(pal.eye, 1);
    ctx.beginPath(); ctx.ellipse(-1, side * 5.2, 3.2, 1.7, 0.25 * side, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba(pal.ink, 1);
    ctx.beginPath(); ctx.ellipse(-0.6, side * 5.2, 0.7, 1.6, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
}