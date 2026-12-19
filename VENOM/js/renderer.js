import { TAU, rand, rgba } from './config.js';
import { ctx, view, pal, G, sim, pointer, spores, entities } from './state.js';
import { bgCanvas, glowAt, sprite, redSprite } from './sprites.js';
import { drawPuddles, drawFins, drawRibs, drawSpine, drawHead } from './serpent.js';
import { drawWraith, drawBoss } from './game.js';

function drawSpores() {
  const { W, H } = view;
  for (const s of spores) {
    const x = (s.x * W + Math.sin(sim.time * 0.5 + s.ph) * 24 + W) % W;
    const y = ((s.y * H - sim.time * s.v) % H + H) % H;
    glowAt(x, y, s.s * 3.2, 0.35 + 0.3 * Math.sin(sim.time * 2 + s.ph));
  }
}

function drawPickups() {
  const { S } = view;
  for (const p of entities.pickups) {
    const a = p.age > 13 ? (Math.sin(sim.time * 20) > 0 ? 1 : 0.3) : 1;
    const by = p.y + Math.sin(sim.time * 2 + p.x) * 4, z = 11 * S;
    glowAt(p.x, by, 26 * S, 0.75 * a);
    ctx.save();
    ctx.translate(p.x, by);
    ctx.scale(Math.cos(sim.time * 2.5), 1);
    ctx.fillStyle = rgba([200, 255, 120], 0.95 * a);
    ctx.strokeStyle = rgba([255, 255, 230], a);
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, -z * 1.4); ctx.lineTo(z * 0.8, 0); ctx.lineTo(0, z * 1.4); ctx.lineTo(-z * 0.8, 0); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}

function drawBolts() {
  const { S } = view;
  ctx.lineCap = 'round';
  for (const b of entities.bolts) {
    const m = Math.hypot(b.vx, b.vy) || 1;
    ctx.strokeStyle = 'rgba(255,110,50,0.85)';
    ctx.lineWidth = 3 * S;
    ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - (b.vx / m) * 46 * S, b.y - (b.vy / m) * 46 * S); ctx.stroke();
    glowAt(b.x, b.y, 18 * S, 1, redSprite);
  }
}

function drawParticles() {
  for (const p of entities.particles) {
    const k = p.life / p.max, r = p.s * (0.7 + 0.9 * (1 - k));
    glowAt(p.x, p.y, r * 2, Math.pow(k, 1.2) * p.a, p.red ? redSprite : sprite);
  }
  for (const s of entities.shots) {
    glowAt(s.x, s.y, 20 * view.S, 1);
    glowAt(s.x, s.y, 9 * view.S, 1);
  }
}

function drawReticle() {
  ctx.save();
  ctx.translate(pointer.x, pointer.y);
  ctx.rotate(sim.time * 0.6);
  ctx.strokeStyle = rgba(pal.core, 0.85);
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU);
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
    ctx.lineTo(Math.cos(a) * 20, Math.sin(a) * 20);
  }
  ctx.stroke();
  ctx.fillStyle = rgba(pal.core, 1);
  ctx.beginPath(); ctx.arc(0, 0, 1.6, 0, TAU); ctx.fill();
  ctx.restore();
}

export function render() {
  const { W, H, S } = view;
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, W, H);
  const sh = G.shake * 6 * S, playing = G.state !== 'menu';
  ctx.save();
  if (sh) ctx.translate(rand(-sh, sh), rand(-sh, sh));
  const px = (pointer.x / W - 0.5) * -22, py = (pointer.y / H - 0.5) * -14;
  if (bgCanvas) ctx.drawImage(bgCanvas, -30 + px, -30 + py, W + 60, H + 60);
  else { ctx.fillStyle = '#050a05'; ctx.fillRect(0, 0, W, H); }
  ctx.globalCompositeOperation = 'lighter';
  glowAt(W * 0.47 + px, H * 0.42 + py, Math.min(W, H) * 0.55, 0.14 + 0.08 * Math.sin(sim.time * 1.6));
  drawSpores();
  if (playing) {
    drawPickups();
    ctx.globalCompositeOperation = 'source-over';
    if (entities.boss) drawBoss();
    entities.enemies.forEach(drawWraith);
    ctx.globalCompositeOperation = 'lighter';
    drawBolts();
    drawPuddles();
    drawFins();
    drawRibs();
    drawSpine();
    drawHead();
    drawParticles();
    if (G.state === 'play') drawReticle();
  }
  ctx.restore();
  ctx.globalCompositeOperation = 'source-over';
}