import { ctx, pal, view } from './state.js';
import { rgba } from './config.js';



export let sprite = null;
export let redSprite = null;
export let bgCanvas = null;

const bgImg = new Image();
bgImg.onload = () => buildBg();
bgImg.src = './bg.jpg';

export function mkSprite(c0, c1) {
  const s = document.createElement('canvas');
  s.width = s.height = 64;
  const g = s.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, rgba(c0, 1));
  gr.addColorStop(0.16, rgba(c0, 0.85));
  gr.addColorStop(0.45, rgba(c1, 0.3));
  gr.addColorStop(1, rgba(c1, 0));
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  return s;
}

export function readPalette() {
  const cs = getComputedStyle(document.body);
  const get = (n) => cs.getPropertyValue(n).trim().split(/\s+/).map(Number);
  pal.line = get('--line-rgb');
  pal.dim = get('--line-dim-rgb');
  pal.core = get('--core-rgb');
  pal.glow = get('--glow-rgb');
  pal.ink = get('--ink-rgb');
  pal.eye = get('--eye-rgb');
  pal.additive = cs.getPropertyValue('--blend').trim() === 'lighter';
  sprite = mkSprite(pal.core, pal.glow);
  redSprite = mkSprite([255, 225, 190], [255, 40, 25]);
}

export function glowAt(x, y, r, alpha, spr) {
  ctx.globalAlpha = alpha;
  ctx.drawImage(spr || sprite, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

export function buildBg() {
  if (!bgImg.naturalWidth || !view.W) return;
  const pw = view.W + 60, ph = view.H + 60;
  bgCanvas = document.createElement('canvas');
  bgCanvas.width = pw * view.DPR;
  bgCanvas.height = ph * view.DPR;
  const g = bgCanvas.getContext('2d');
  g.scale(view.DPR, view.DPR);
  const sc = Math.max(pw / bgImg.naturalWidth, ph / bgImg.naturalHeight);
  const iw = bgImg.naturalWidth * sc, ih = bgImg.naturalHeight * sc;
  g.drawImage(bgImg, (pw - iw) / 2, (ph - ih) / 2, iw, ih);
  g.fillStyle = 'rgba(0,8,2,0.3)';
  g.fillRect(0, 0, pw, ph);
  const v = g.createRadialGradient(pw / 2, ph / 2, Math.min(pw, ph) * 0.25, pw / 2, ph / 2, Math.max(pw, ph) * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.72)');
  g.fillStyle = v;
  g.fillRect(0, 0, pw, ph);
}