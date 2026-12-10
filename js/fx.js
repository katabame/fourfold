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

export const FX = { gl: null, u: {}, tried: false, time: 0, pulse: 0, kick: 0, ring: 9, power: 0, from: 0, to: 0, mix: 1, rgb: null, drop: 0, shake: 0, flash: 0, beat: 0, parts: [], rings: [], beams: [], words: [] };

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
  const [x, y] = spot(c.reduce((a, p) => a + p[0], 0) / c.length, c.reduce((a, p) => a + p[1], 0) / c.length + .4);
  FX.rings.push({ x, y, age: 0, colour: glow(t), big: .16, speed: 2.6 });
  FX.drop = 5;
  fxMove(.12);
}
export function fxClear(n) {
  if (!settings.effects) return;
  FX.ring = 0;
  FX.power = [0, .3, .45, .65, 1.2][n];
  const [x, y] = spot(4.5, S.clearing.reduce((a, b) => a + b) / n);
  for (let i = 0; i < n; i++) FX.rings.push({ x, y, age: -i * .09, colour: glow(i % 2 ? 3 : 2), big: n === 4 ? 1.6 : 1, speed: 1 });
  // 消える段から画面の端まで伸びる光の帯
  S.clearing.forEach((row, i) => FX.beams.push({ y: spot(0, row)[1], age: -i * .03, colour: glow(i % 2 ? 3 : 2), big: n === 4 ? 1.5 : 1 }));
  FX.shake = Math.max(FX.shake, [0, 2, 3, 5, 12][n]);
  FX.flash = Math.max(FX.flash, [0, 0, .06, .12, .38][n]);
  if (n === 4) { FX.words.push({ s: 'FOURFOLD!', age: 0 }); FX.drop = 14; FX.kick = .6; }
}
// モダンモードの技の名前(Tスピン、連続ボーナス、コンボ、全消し)
export function fxWord(s) { if (settings.effects) FX.words.push({ s, age: 0 }); }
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
  const [x, y] = spot(4.5, 10);
  FX.rings.push({ x, y, age: 0, colour: glow(2), big: 2.2, speed: .8 }, { x, y, age: -.12, colour: glow(3), big: 1.8, speed: .8 });
  // 盤の両側から光の粒が立ちのぼる
  for (let row = 1; row < 20; row += 2) for (const side of [-1, W]) burst(spot(side, row), glow(row % 4 ? 2 : 3), 3, 160);
  FX.flash = Math.max(FX.flash, .2);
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
  FX.kick = fade(FX.kick, 1.6); FX.drop = fade(FX.drop, 11); FX.shake = fade(FX.shake, 9); FX.flash = fade(FX.flash, 8);
  FX.ring += dt;
  FX.time += dt * (still ? .15 : 1 + S.level * .05 + FX.kick * 2);
  const jx = (Math.random() - .5) * FX.shake, jy = (Math.random() - .5) * FX.shake + FX.drop;
  well.style.transform = !still && (FX.drop > .1 || FX.shake > .3) ? `translate(${jx.toFixed(2)}px,${jy.toFixed(2)}px)` : '';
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
  const dot = colour => sprite(colour, 32, g => {
    const f = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    f.addColorStop(0, '#fff'); f.addColorStop(.25, colour); f.addColorStop(1, colour + '00');
    g.fillStyle = f; g.fillRect(0, 0, 32, 32);
  });
  // 光の帯。丸い光を横に引き伸ばし、芯と淡い広がりを重ねる
  const cell = b.width / W;
  FX.beams = FX.beams.filter(o => (o.age += dt) < .8);
  for (const o of FX.beams) if (o.age > 0) {
    const k = 1 - o.age / .8, span = b.width + (innerWidth * 1.6 - b.width) * (1 - (1 - o.age / .8) ** 4) * o.big;
    const x = b.left + b.width / 2 - span / 2;
    c.globalAlpha = k * .55; c.drawImage(dot(o.colour), x, o.y - cell * 1.6 * k * o.big, span, cell * 3.2 * k * o.big);
    c.globalAlpha = k; c.drawImage(dot(o.colour), x + span * .1, o.y - cell * .3 * k, span * .8, cell * .6 * k);
  }
  FX.parts = FX.parts.filter(p => (p.age += dt) < p.life);
  c.lineCap = 'round';
  for (const p of FX.parts) {
    p.vx = fade(p.vx, 1.9) + Math.sin(p.seed + p.age * 4) * 90 * dt;
    p.vy = fade(p.vy, 1.9) - 70 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    const r = p.size * (1 - p.age / p.life * .6);
    c.globalAlpha = 1 - p.age / p.life;
    // 速い粒は進んできた方へ光の尾を引く
    if (!still && Math.abs(p.vx) + Math.abs(p.vy) > 80) {
      c.strokeStyle = p.colour; c.lineWidth = r * .45;
      c.beginPath(); c.moveTo(p.x - p.vx * .06, p.y - p.vy * .06); c.lineTo(p.x, p.y); c.stroke();
    }
    c.drawImage(dot(p.colour), p.x - r, p.y - r, r * 2, r * 2);
  }
  FX.rings = FX.rings.filter(r => (r.age += dt * r.speed) < 1);
  for (const r of FX.rings) if (r.age > 0 && !still) {
    c.globalAlpha = .7 * (1 - r.age) ** 2; c.strokeStyle = r.colour; c.lineWidth = 1 + 6 * (1 - r.age) ** 2;
    c.beginPath(); c.arc(r.x, r.y, (1 - (1 - r.age) ** 3) * b.height * .6 * r.big, 0, 6.283); c.stroke();
  }
  // 画面全体の閃光
  if (!still && FX.flash > .01) { c.globalAlpha = FX.flash; c.fillStyle = '#fff'; c.fillRect(0, 0, innerWidth, innerHeight); }
  c.globalCompositeOperation = 'source-over';
  FX.words = FX.words.filter(o => (o.age += dt) < 1.2);
  FX.words.forEach((o, i) => {
    const z = b.width / (o.s.length + 1) * (still ? 1 : 1 + .25 * Math.exp(-o.age * 9));
    c.globalAlpha = Math.min(1, (1.2 - o.age) * 2);
    c.font = `${z}px "Press Start 2P", monospace`; c.textAlign = 'center'; c.lineWidth = z / 5; c.lineJoin = 'round';
    const x = b.left + b.width / 2, y = b.top + b.height * .36 + i * z * 1.8;
    c.strokeStyle = colours()[4]; c.strokeText(o.s, x, y);
    c.shadowColor = colours()[2]; c.shadowBlur = z * .8; c.fillStyle = '#fff'; c.fillText(o.s, x, y);
    c.shadowBlur = 0;
  });
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
}

export function toggleEffects() {
  settings.effects = !settings.effects;
  save('effects');
  FX.parts = []; FX.rings = []; FX.beams = []; FX.words = []; FX.shake = FX.flash = 0; beats.length = 0;
  $('board').parentNode.style.transform = '';
  render();
}
