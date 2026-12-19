import { N, TAU, clamp, rand, fmt, $ } from './config.js';
import { ctx, view, G, sim, pointer, head, P, Q, entities, CRACKS } from './state.js';
import { glowAt, redSprite } from './sprites.js';
import { emit } from './serpent.js';

export function burst(x, y, n, speed, red) {
  for (let k = 0; k < n; k++) {
    const a = rand(0, TAU), v = rand(0.25, 1) * speed * view.S;
    emit(x, y, Math.cos(a) * v, Math.sin(a) * v, rand(3, 7) * view.S, rand(0.4, 1.1), 1, 2.6, red);
  }
}

export function touching(x, y, r) {
  if (Math.hypot(head.x - x, head.y - y) < r + 16 * view.S) return true;
  for (let i = 4; i < N; i += 4) if (Math.hypot(Q[i].x - x, Q[i].y - y) < r + 6 * view.S) return true;
  return false;
}

export function hurt(n) {
  if (G.state !== 'play') return;
  G.hp = Math.max(0, G.hp - n);
  G.flash = 1;
  G.shake = 1;
  burst(head.x, head.y, 14, 220, false);
  if (G.hp <= 0) finish(false);
}

export function addKill(n) {
  G.kills = Math.min(G.goal, G.kills + n);
  if (G.kills >= G.goal) finish(true);
}

function hitWraith(e) {
  e.hp--;
  e.flash = 1;
  burst(e.x, e.y, 8, 200, true);
  if (e.hp <= 0) {
    entities.enemies.splice(entities.enemies.indexOf(e), 1);
    burst(e.x, e.y, 26, 300, true);
    addKill(1);
  }
}

function hitBoss() {
  entities.boss.hp--;
  entities.boss.flash = 1;
  burst(entities.boss.x - entities.boss.r * 0.6, entities.boss.y, 10, 260, true);
  if (entities.boss.hp <= 0) {
    burst(entities.boss.x, entities.boss.y, 90, 520, true);
    entities.boss = null;
    entities.bolts = [];
    addKill(4);
  }
}

export function hitEnemies(s) {
  if (G.state !== 'play') return false;
  for (const e of entities.enemies) {
    if (Math.hypot(e.x - s.x, e.y - s.y) < e.r + 14 * view.S) { hitWraith(e); return true; }
  }
  if (entities.boss && Math.hypot(entities.boss.x - s.x, entities.boss.y - s.y) < entities.boss.r * 0.8) {
    hitBoss(); return true;
  }
  for (let i = entities.bolts.length - 1; i >= 0; i--) {
    if (Math.hypot(entities.bolts[i].x - s.x, entities.bolts[i].y - s.y) < 22 * view.S) {
      burst(entities.bolts[i].x, entities.bolts[i].y, 10, 200, true);
      entities.bolts.splice(i, 1);
      return true;
    }
  }
  return false;
}

function spawnWraith() {
  const { W, H, S } = view;
  const r = Math.random();
  const x = r < 0.4 ? W + 60 : rand(W * 0.3, W * 0.9);
  const y = r < 0.4 ? rand(H * 0.15, H * 0.85) : (r < 0.7 ? -60 : H + 60);
  entities.enemies.push({ x, y, vx: 0, vy: 0, r: 20 * S, hp: 2, ph: rand(0, TAU), flash: 0, cd: 0, sp: rand(95, 150) * S });
}

export function resetGame() {
  const { W, H, S, SEG } = view;
  Object.assign(G, { hp: 100, shards: 0, kills: 0, t: 0, spawn: 1.2, shardT: 3, flash: 0, shake: 0 });
  entities.enemies = [];
  entities.bolts = [];
  entities.pickups = [];
  entities.shots.length = 0;
  entities.particles.length = 0;
  entities.puddles.length = 0;
  entities.boss = { x: W * 0.84, y: H * 0.45, vy: 0, r: 110 * S, hp: 16, max: 16, fire: 2.5, flash: 0, open: 0 };
  sim.venom = 100;
  head.x = W * 0.25; head.y = H * 0.5; head.vx = head.vy = 0;
  pointer.x = W * 0.3; pointer.y = H * 0.5; pointer.last = sim.time;
  for (let i = 0; i < N; i++) { P[i].x = head.x - i * SEG; P[i].y = head.y; }
}

export function startGame() {
  resetGame();
  $('menu').hidden = true;
  $('end').hidden = true;
  $('pause').hidden = true;
  document.body.classList.add('playing');
  if (document.activeElement) document.activeElement.blur();
  G.state = 'play';
}

export function finish(win) {
  G.state = win ? 'win' : 'over';
  $('end-title').textContent = win ? 'STAGE CLEARED' : 'YOU HAVE FALLEN';
  $('end-sub').textContent = win ? 'Time ' + fmt(G.t) + ' - the void retreats' : 'Void creatures slain: ' + G.kills + ' / ' + G.goal;
  setTimeout(() => { if (G.state === 'win' || G.state === 'over') $('end').hidden = false; }, 900);
}

export function togglePause() {
  if (G.state === 'play') { G.state = 'pause'; $('pause').hidden = false; }
  else if (G.state === 'pause') { G.state = 'play'; $('pause').hidden = true; }
}

export function gameStep(dt) {
  if (G.state !== 'play') return;
  const { W, H, S } = view;
  G.t += dt;
  G.flash = Math.max(0, G.flash - dt * 2.5);
  G.shake = Math.max(0, G.shake - dt * 3.5);

  G.spawn -= dt;
  if (G.spawn <= 0) {
    if (entities.enemies.length < 4) spawnWraith();
    G.spawn = rand(2.4, 3.8);
  }
  G.shardT -= dt;
  if (G.shardT <= 0) {
    if (entities.pickups.length < 3) entities.pickups.push({ x: rand(W * 0.12, W * 0.85), y: rand(H * 0.2, H * 0.8), age: 0 });
    G.shardT = rand(5, 8);
  }

  for (const e of entities.enemies) {
    e.ph += dt * 3; e.flash = Math.max(0, e.flash - dt * 5); e.cd -= dt;
    const dx = head.x - e.x, dy = head.y - e.y, d = Math.hypot(dx, dy) || 1;
    const tx = (dx / d) * e.sp + Math.cos(e.ph * 0.7) * 45 * S;
    const ty = (dy / d) * e.sp + Math.sin(e.ph) * 45 * S;
    e.vx += (tx - e.vx) * dt * 2;
    e.vy += (ty - e.vy) * dt * 2;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    if (e.cd <= 0 && touching(e.x, e.y, e.r)) { hurt(7); e.cd = 1; }
  }

  if (entities.boss) {
    const b = entities.boss;
    b.flash = Math.max(0, b.flash - dt * 5);
    b.open = Math.max(0, b.open - dt * 2);
    const ty = clamp(H * 0.3 + head.y * 0.4, H * 0.25, H * 0.75);
    b.vy += ((ty - b.y) * 2.2 - b.vy * 3) * dt;
    b.y += b.vy * dt;
    b.x = W * 0.84 + Math.sin(G.t * 0.7) * 14 * S;
    b.fire -= dt;
    if (b.fire <= 0) {
      const rage = b.hp < b.max * 0.4;
      b.fire = rage ? 1.5 : 2.4;
      b.open = 1;
      const n = rage ? 3 : 2, mx = b.x - b.r * 1.05, my = b.y + b.r * 0.1;
      const base = Math.atan2(head.y - my, head.x - mx);
      for (let k = 0; k < n; k++) {
        const a = base + (k - (n - 1) / 2) * 0.2, v = 430 * S + 120;
        entities.bolts.push({ x: mx, y: my, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 4 });
      }
    }
  }

  for (let i = entities.bolts.length - 1; i >= 0; i--) {
    const b = entities.bolts[i];
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    emit(b.x, b.y, rand(-20, 20), rand(-20, 20), rand(3, 5) * S, rand(0.3, 0.6), 0.8, 3, true);
    if (touching(b.x, b.y, 8 * S)) { hurt(9); burst(b.x, b.y, 12, 240, true); entities.bolts.splice(i, 1); }
    else if (b.life <= 0 || b.x < -80 || b.y < -80 || b.y > H + 80) entities.bolts.splice(i, 1);
  }

  for (let i = entities.pickups.length - 1; i >= 0; i--) {
    const p = entities.pickups[i];
    p.age += dt;
    if (Math.hypot(head.x - p.x, head.y - p.y) < 30 * S) {
      entities.pickups.splice(i, 1);
      G.hp = Math.min(100, G.hp + 8);
      G.shards++;
      burst(p.x, p.y, 12, 160, false);
      if (G.shards >= 6) { G.shards = 0; G.hp = 100; sim.venom = 100; burst(head.x, head.y, 40, 380, false); }
    } else if (p.age > 16) entities.pickups.splice(i, 1);
  }
}

export function drawWraith(e) {
  const r = e.r, a0 = Math.atan2(e.vy, e.vx) + Math.PI;
  const lit = e.flash > 0.3;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.globalCompositeOperation = 'source-over';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = lit ? '#ff9a80' : '#150708';
  for (let k = 0; k < 7; k++) {
    const a = a0 + (k - 3) * 0.55, L = r * (2.4 + 0.5 * Math.sin(k * 2)), w = Math.sin(e.ph + k) * r * 0.9;
    ctx.lineWidth = r * 0.22;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(Math.cos(a) * L * 0.5 - Math.sin(a) * w, Math.sin(a) * L * 0.5 + Math.cos(a) * w, Math.cos(a) * L, Math.sin(a) * L);
    ctx.stroke();
  }
  ctx.beginPath();
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * TAU + e.ph * 0.15, rr = r * (k % 2 ? 0.8 : 1.3);
    ctx[k ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = lit ? '#ff9a80' : '#14070a';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,70,40,0.8)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.globalCompositeOperation = 'lighter';
  glowAt(0, 0, r * 1.8, 0.9, redSprite);
  ctx.fillStyle = 'rgba(255,230,200,0.95)';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.2, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawBoss() {
  const b = entities.boss, u = b.r / 100, t = G.t;
  const yc = (x) => -6 + 26 * Math.sin(x / 85 + t * 1.3);
  const th = (x) => 62 - (x - 60) * 0.11;
  const fill = b.flash > 0.3 ? '#7a3a30' : '#0d0709';
  const path = (pts) => pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1]));

  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.scale(u, u);
  ctx.globalCompositeOperation = 'source-over';
  ctx.lineJoin = 'round';

  ctx.fillStyle = fill;
  ctx.strokeStyle = 'rgba(255,70,40,0.55)';
  ctx.lineWidth = 1;
  for (let x = 70; x < 400; x += 26) {
    const y = yc(x) - th(x), h = 34 + 14 * Math.sin(x * 0.7);
    ctx.beginPath(); ctx.moveTo(x - 10, y + 4); ctx.lineTo(x + 18, y - h); ctx.lineTo(x + 12, y + 8); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  ctx.beginPath();
  path([[-125, 2], [-100, -20], [-62, -34], [-30, -56], [-8, -98], [8, -58], [34, -72], [52, -106], [64, -62]]);
  for (let x = 80; x <= 420; x += 20) ctx.lineTo(x, yc(x) - th(x));
  for (let x = 420; x >= 80; x -= 20) ctx.lineTo(x, yc(x) + th(x));
  path([[60, 50], [20, 24], [-30, 14], [-80, 8]]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,80,50,0.5)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.save();
  ctx.translate(20, 26);
  ctx.rotate(-b.open * 0.5 - 0.06);
  ctx.beginPath();
  path([[0, 8], [-50, 10], [-110, 2], [-150, -16], [-110, -8], [-50, -6], [0, -6]]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#d9cbb8';
  [[-112, 4, -102, 5, -106, 30], [-80, 8, -72, 9, -76, 28]].forEach((f) => {
    ctx.beginPath(); ctx.moveTo(f[0], f[1]); ctx.lineTo(f[2], f[3]); ctx.lineTo(f[4], f[5]); ctx.closePath(); ctx.fill();
  });

  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  glowAt(-70, 10 + b.open * 10, 70, 0.35 + 0.5 * b.open, redSprite);
  for (const c of CRACKS) {
    ctx.beginPath(); path(c);
    ctx.strokeStyle = 'rgba(255,60,25,0.25)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,120,70,0.9)'; ctx.lineWidth = 1.2; ctx.stroke();
  }
  glowAt(-36, -26, 30, 1, redSprite);
  ctx.fillStyle = 'rgba(255,230,200,1)';
  ctx.beginPath(); ctx.ellipse(-36, -26, 6, 2.4, 0.4, 0, TAU); ctx.fill();
  ctx.restore();

  const bw = 170 * view.S, bx = b.x - 120 * u, by = b.y - 128 * u;
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(bx, by, bw, 5);
  ctx.fillStyle = '#ff4a2a'; ctx.fillRect(bx, by, bw * Math.max(0, b.hp) / b.max, 5);
  ctx.strokeStyle = 'rgba(255,120,80,0.6)'; ctx.strokeRect(bx - 0.5, by - 0.5, bw + 1, 6);
  ctx.font = '11px Marcellus, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(255,205,185,0.9)';
  ctx.fillText('VOID DEVOURER', bx, by - 7);
}