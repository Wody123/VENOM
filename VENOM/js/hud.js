import { TAU, clamp, fmt, $ } from './config.js';
import { view, G, sim, head, entities } from './state.js';

const mg = $('mini').getContext('2d');
let hudClock = 0, lastShards = -1;

function drawMini() {
  const s = 150, c = s / 2;
  mg.clearRect(0, 0, s, s);
  mg.save();
  mg.beginPath(); mg.arc(c, c, c - 3, 0, TAU); mg.clip();
  mg.fillStyle = 'rgba(4,14,6,0.8)'; mg.fillRect(0, 0, s, s);
  mg.strokeStyle = 'rgba(150,255,100,0.18)'; mg.lineWidth = 1;
  [20, 40, 60].forEach((r) => { mg.beginPath(); mg.arc(c, c, r, 0, TAU); mg.stroke(); });
  mg.beginPath(); mg.moveTo(c, 0); mg.lineTo(c, s); mg.moveTo(0, c); mg.lineTo(s, c); mg.stroke();
  if (mg.createConicGradient) {
    const g = mg.createConicGradient(sim.time * 2, c, c);
    g.addColorStop(0, 'rgba(160,255,90,0.35)');
    g.addColorStop(0.12, 'rgba(160,255,90,0)');
    g.addColorStop(1, 'rgba(160,255,90,0)');
    mg.fillStyle = g;
    mg.fillRect(0, 0, s, s);
  }
  const dot = (x, y, col, r) => {
    mg.fillStyle = col; mg.beginPath();
    mg.arc(c + ((x - head.x) / view.W) * s * 1.2, c + ((y - head.y) / view.H) * s * 1.2, r, 0, TAU);
    mg.fill();
  };
  entities.pickups.forEach((p) => dot(p.x, p.y, '#b8ff70', 2));
  entities.enemies.forEach((e) => dot(e.x, e.y, '#ff4a2a', 3));
  if (entities.boss) dot(entities.boss.x, entities.boss.y, '#ff4a2a', 6);
  mg.translate(c, c);
  mg.rotate(head.ang + Math.PI / 2);
  mg.fillStyle = '#d8ffb0';
  mg.beginPath(); mg.moveTo(0, -7); mg.lineTo(5, 6); mg.lineTo(0, 3); mg.lineTo(-5, 6); mg.closePath(); mg.fill();
  mg.restore();
}

export function updateHud(dt) {
  if (G.state === 'menu') return;
  $('hp-fill').style.transform = 'scaleX(' + (G.hp / 100).toFixed(3) + ')';
  $('hp-fill').classList.toggle('low', G.hp < 30);
  $('hurt').style.opacity = (G.flash * 0.55).toFixed(2);
  hudClock -= dt;
  if (hudClock > 0) return;
  hudClock = 0.06;
  if (G.shards !== lastShards) {
    lastShards = G.shards;
    document.querySelectorAll('#pips i').forEach((el, i) => el.classList.toggle('on', i < G.shards));
  }
  document.querySelectorAll('#vpips i').forEach((el, i) => {
    const f = clamp((sim.venom - i * 25) / 25, 0, 1);
    el.style.opacity = (0.2 + 0.8 * f).toFixed(2);
    el.classList.toggle('on', f >= 1);
  });
  $('kills').textContent = G.kills + ' / ' + G.goal;
  $('clock').textContent = fmt(G.t);
  drawMini();
}