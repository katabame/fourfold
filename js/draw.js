// 盤面とブロックの描画
import { $, fit } from './util.js';
import { W, H, SHAPES, TONE, PALETTES, cells } from './rules.js';
import { settings } from './settings.js';
import { S } from './game.js';

// 今のレベルの色。[なし, 白, ブロックA, ブロックB, 地色]
export const colours = () => { const p = PALETTES[S.level % 10]; return ['', '#fff', p[1], p[2], p[0]]; };

// 一度描いた絵を使い回す
const sprites = new Map();
export function sprite(key, size, paint) {
  let im = sprites.get(key);
  if (!im) {
    if (sprites.size > 120) sprites.clear();
    im = document.createElement('canvas');
    im.width = im.height = size;
    paint(im.getContext('2d'));
    sprites.set(key, im);
  }
  return im;
}

// NES風の1マス。t はブロックの色の種類(rules.js の TONE)
export function block(c, x, y, s, t, col) {
  if (settings.effects) return crystal(c, x, y, s, t, col);
  const g = Math.max(1, s / 16), a = x + g / 2, b = y + g / 2, w = s - g, e = w * .14;
  c.fillStyle = col[t]; c.fillRect(a, b, w, w);
  c.fillStyle = '#ffffff73'; c.fillRect(a, b, w, e); c.fillRect(a, b, e, w);
  c.fillStyle = '#00000047'; c.fillRect(a, b + w - e, w, e); c.fillRect(a + w - e, b, e, w);
  if (t === 1) { c.fillStyle = col[2]; c.fillRect(a, b, w, w); c.fillStyle = col[1]; c.fillRect(a + e, b + e, w - 2 * e, w - 2 * e); }
  if (t === 3) { c.fillStyle = '#00000038'; c.beginPath(); c.moveTo(a + e, b + w - e); c.lineTo(a + w - e, b + w - e); c.lineTo(a + w - e, b + e); c.fill(); }
}

// 演出モードの光る1マス。種類ごとの模様は通常の見た目と揃えてある
function crystal(c, x, y, s, t, col) {
  const n = Math.ceil(s), p = Math.ceil(n * .3), hue = t === 1 ? col[2] : col[t];
  c.drawImage(sprite([t, n, hue].join(), n + 2 * p, g => {
    const f = g.createLinearGradient(p, p, p + n, p + n);
    f.addColorStop(0, '#fff'); f.addColorStop(.3, hue); f.addColorStop(1, hue);
    g.shadowColor = hue; g.shadowBlur = p;
    g.fillStyle = f; g.fillRect(p + 1, p + 1, n - 2, n - 2);
    g.shadowBlur = 0;
    g.fillStyle = t === 1 ? '#ffffffe0' : '#00000040';
    if (t === 3) { g.beginPath(); g.moveTo(p + n * .15, p + n * .85); g.lineTo(p + n * .85, p + n * .85); g.lineTo(p + n * .85, p + n * .15); g.fill(); }
    else g.fillRect(p + n * .24, p + n * .24, n * .52, n * .52);
    g.strokeStyle = '#ffffffb0'; g.lineWidth = Math.max(1, n / 18); g.strokeRect(p + 1.5, p + 1.5, n - 3, n - 3);
  }), x - p * s / n, y - p * s / n, s + 2 * p * s / n, s + 2 * p * s / n);
}

// 「次」や出現数の小さなブロック
export function mini(cv, t) {
  const [c, w, h] = fit(cv);
  if (!w) return;
  const p = SHAPES[t][0], xs = p.map(q => q[0]), ys = p.map(q => q[1]), s = Math.min(w / 4, h / 2);
  const ox = (w - (Math.max(...xs) - Math.min(...xs) + 1) * s) / 2 - Math.min(...xs) * s;
  const oy = (h - (Math.max(...ys) + 1) * s) / 2;
  for (const [x, y] of p) block(c, ox + x * s, oy + y * s, s, TONE[t], colours());
}

export function draw() {
  const [c, w] = fit($('board')), s = w / W, col = colours();
  c.fillStyle = '#ffffff12';
  for (let x = 1; x < W; x++) c.fillRect(Math.round(x * s), 0, 1, s * H);
  for (let y = 1; y < H; y++) c.fillRect(0, Math.round(y * s), w, 1);
  if (S.mode === 'pause') return; // 一時停止中は盤面を隠す
  S.board.forEach((t, i) => {
    const x = i % W, y = Math.floor(i / W);
    if (t && !(S.clearing.includes(y) && x >= 5 - S.wipe && x < 5 + S.wipe)) block(c, x * s, y * s, s, t, col);
  });
  if (S.piece) for (const [x, y] of cells(S.piece)) block(c, x * s, y * s, s, TONE[S.piece.t], col);
  // ゲームオーバーの幕が上から下りる
  const rows = S.mode === 'over' ? H : S.mode === 'curtain' ? Math.floor(S.wait / 4) : 0;
  c.fillStyle = settings.effects ? '#000000b8' : '#000';
  c.fillRect(0, 0, w, rows * s);
  if (!settings.effects) for (let y = 0; y < rows; y++) [2, 1, 3].forEach((t, i) => { c.fillStyle = col[t]; c.fillRect(0, (y + i * .3) * s, w, s * .3); });
}
