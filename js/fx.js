// 演出モード。ルールには触れず、プレイに合わせて背景・粒子・文字を動かす
// game.js は fx〜() の各関数を出来事のたびに呼ぶ。演出がオフなら何もしない
import { $, fit } from './util.js';
import { W, TONE, cells } from './rules.js';
import { settings, save } from './settings.js';
import { S } from './game.js';
import { audio, beats } from './audio.js';
import { colours, sprite } from './draw.js';
import { render } from './ui.js';
import { FRAG } from './shader.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const MAX = matchMedia('(pointer: coarse)').matches ? 900 : 2400; // 粒子の上限

export const FX = { gl: null, u: {}, tried: false, time: 0, pulse: 0, kick: 0, ring: 9, power: 0, from: 0, to: 0, mix: 1, rgb: null, drop: 0, beat: 0, parts: [], rings: [], words: [] };

// 背景用のWebGL。使えない環境では静止した背景のまま
function scenery() {
  if (FX.tried) return;
  FX.tried = true;
  const gl = $('sky').getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return;
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return;
  gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
  for (const k of 'RTPKHQXYMABG') FX.u[k] = gl.getUniformLocation(p, k);
  FX.gl = gl;
}

const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
const glow = t => colours()[t === 1 ? 2 : t];
// 盤面のマス (x, y) の中心の画面座標
const spot = (x, y) => { const r = $('board').getBoundingClientRect(), s = r.width / W; return [r.left + (x + .5) * s, r.top + (y + .5) * s]; };

function burst([x, y], colour, n, speed) {
  if (calm.matches) n = Math.ceil(n / 4);
  for (let i = 0; i < n && FX.parts.length < MAX; i++) {
    const a = Math.random() * 6.283, v = speed * (.2 + Math.random());
    FX.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: .5 + Math.random() * 1.3, size: 3 + Math.random() * 9, colour, seed: Math.random() * 6.283 });
  }
}

/* 出来事ごとの演出 */
export function fxMove(n) { if (settings.effects) FX.kick = Math.min(.6, FX.kick + n); }
export function fxLock(c, t) {
  if (!settings.effects) return;
  for (const [x, y] of c) if (y >= 0) burst(spot(x, y + .4), glow(t), 5, 130);
  FX.drop = 5;
  fxMove(.12);
}
export function fxClear(n) {
  if (!settings.effects) return;
  FX.ring = 0;
  FX.power = [0, .3, .45, .65, 1.2][n];
  const [x, y] = spot(4.5, S.clearing.reduce((a, b) => a + b) / n);
  for (let i = 0; i < n; i++) FX.rings.push({ x, y, age: -i * .09, colour: glow(i % 2 ? 3 : 2), big: n === 4 ? 1.6 : 1 });
  if (n === 4) { FX.words.push({ s: 'FOURFOLD!', age: 0 }); FX.drop = 14; FX.kick = .6; }
}
// 消えるマスがそのまま光の粒になる
export function fxWipe() {
  if (!settings.effects) return;
  const four = S.clearing.length === 4;
  for (const y of S.clearing) for (const x of [5 - S.wipe, 4 + S.wipe]) burst(spot(x, y), glow(S.board[y * W + x]), four ? 26 : 16, four ? 420 : 240);
}
export function fxLevel() {
  if (!settings.effects) return;
  FX.ring = 0; FX.power = .9;
  FX.words.push({ s: `LEVEL ${S.level}`, age: 0 });
}
export function fxCurtain(y) {
  if (settings.effects) for (let x = 0; x < W; x++) if (S.board[y * W + x]) burst(spot(x, y), glow(S.board[y * W + x]), 5, 90);
}

// 毎フレーム呼ぶ。dt は前のフレームからの秒数
export function fxFrame(dt) {
  if (!settings.effects) return;
  scenery();
  const well = $('board').parentNode, still = calm.matches, fade = (v, k) => v * Math.exp(-dt * k);
  // 拍に合わせた脈動。音が出ているときは曲、消音中は時計に合わせる
  let hit = false;
  if (audio && !settings.muted && S.mode === 'play') while (beats.length && beats[0] <= audio.currentTime) { beats.shift(); hit = true; }
  else if ((FX.beat += dt) > .8) { FX.beat = 0; hit = true; }
  FX.pulse = hit && !still ? 1 : fade(FX.pulse, 4);
  FX.kick = fade(FX.kick, 1.6); FX.drop = fade(FX.drop, 11);
  FX.ring += dt;
  FX.time += dt * (still ? .15 : 1 + S.level * .05 + FX.kick * 2);
  well.style.transform = !still && FX.drop > .1 ? `translateY(${FX.drop.toFixed(2)}px)` : '';
  if (S.level % 4 !== FX.to) { FX.from = FX.to; FX.to = S.level % 4; FX.mix = 0; }
  FX.mix = Math.min(1, FX.mix + dt * .7);
  const want = [2, 3, 4].map(i => rgb(colours()[i]));
  FX.rgb = FX.rgb ? FX.rgb.map((c, i) => c.map((v, j) => v + (want[i][j] - v) * Math.min(1, dt * 2))) : want;
  sky(still);
  sparks(dt, well.getBoundingClientRect(), still, fade);
}

function sky(still) {
  const gl = FX.gl;
  if (!gl) return;
  const cv = gl.canvas, q = Math.min(.75, 1100 / Math.max(innerWidth, innerHeight));
  const w = Math.max(1, Math.round(innerWidth * q)), h = Math.max(1, Math.round(innerHeight * q));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
  gl.uniform2f(FX.u.R, w, h);
  const v = { T: FX.time, P: FX.pulse, K: FX.kick, H: FX.ring, Q: still ? 0 : FX.power * Math.exp(-FX.ring * 1.6), X: FX.from, Y: FX.to, M: FX.mix };
  for (const k in v) gl.uniform1f(FX.u[k], v[k]);
  ['A', 'B', 'G'].forEach((k, i) => gl.uniform3fv(FX.u[k], FX.rgb[i]));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// 手前の粒子・輪・文字
function sparks(dt, b, still, fade) {
  const [c, w] = fit($('sparks')), k = w / innerWidth;
  c.setTransform(k, 0, 0, k, 0, 0);
  c.globalCompositeOperation = 'lighter';
  c.strokeStyle = colours()[2]; c.lineWidth = 8; c.globalAlpha = .12 + FX.pulse * .3;
  c.strokeRect(b.left - 5, b.top - 5, b.width + 10, b.height + 10);
  // 速く落としている間の残光。下を押したまま終わっても、幕の後に残らないようプレイ中に限る
  if (S.mode === 'play' && S.repeat && S.piece) for (const [x, y] of cells(S.piece)) if (y >= 0 && Math.random() < .3) burst(spot(x, y - .5), glow(TONE[S.piece.t]), 1, 25);
  if (Math.random() < dt * 14) burst([Math.random() * innerWidth, innerHeight * (.4 + Math.random() * .6)], glow(Math.random() < .5 ? 2 : 3), 1, 20);
  FX.parts = FX.parts.filter(p => (p.age += dt) < p.life);
  for (const p of FX.parts) {
    p.vx = fade(p.vx, 1.9) + Math.sin(p.seed + p.age * 4) * 90 * dt;
    p.vy = fade(p.vy, 1.9) - 70 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    const r = p.size * (1 - p.age / p.life * .6);
    c.globalAlpha = 1 - p.age / p.life;
    c.drawImage(sprite(p.colour, 32, g => {
      const f = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      f.addColorStop(0, '#fff'); f.addColorStop(.25, p.colour); f.addColorStop(1, p.colour + '00');
      g.fillStyle = f; g.fillRect(0, 0, 32, 32);
    }), p.x - r, p.y - r, r * 2, r * 2);
  }
  FX.rings = FX.rings.filter(r => (r.age += dt) < 1);
  for (const r of FX.rings) if (r.age > 0 && !still) {
    c.globalAlpha = .7 * (1 - r.age) ** 2; c.strokeStyle = r.colour; c.lineWidth = 1 + 6 * (1 - r.age) ** 2;
    c.beginPath(); c.arc(r.x, r.y, (1 - (1 - r.age) ** 3) * b.height * .6 * r.big, 0, 6.283); c.stroke();
  }
  c.globalCompositeOperation = 'source-over';
  FX.words = FX.words.filter(o => (o.age += dt) < 1.2);
  FX.words.forEach((o, i) => {
    const z = b.width / (o.s.length + 1) * (still ? 1 : 1 + .25 * Math.exp(-o.age * 9));
    c.globalAlpha = Math.min(1, (1.2 - o.age) * 2);
    c.font = `${z}px "Press Start 2P", monospace`; c.textAlign = 'center'; c.lineWidth = z / 5; c.lineJoin = 'round';
    const x = b.left + b.width / 2, y = b.top + b.height * .36 + i * z * 1.8;
    c.strokeStyle = colours()[4]; c.strokeText(o.s, x, y); c.fillStyle = '#fff'; c.fillText(o.s, x, y);
  });
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
}

export function toggleEffects() {
  settings.effects = !settings.effects;
  save('effects');
  FX.parts = []; FX.rings = []; FX.words = []; beats.length = 0;
  $('board').parentNode.style.transform = '';
  render();
}
