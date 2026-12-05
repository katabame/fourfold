// ゲームの進行。1フレーム(1/60秒)ごとに tick() を呼ぶと、NES版と同じタイミングで進む
import { $, store } from './util.js';
import { W, H, SHAPES, TONE, POINTS, DEMO, gravity, firstGoal, cells } from './rules.js';
import { tidy, valid, seeded, randomSeed, deal } from './seed.js';
import { settings } from './settings.js';
import { tone, chime, wake } from './audio.js';
import { fxMove, fxLock, fxClear, fxWipe, fxLevel, fxCurtain } from './fx.js';
import { render } from './ui.js';

// S はゲームの状態。JSONにそのまま保存できる値だけを持つ
// mode: ready(開始前) play pause curtain(終了の幕) over
export let S;
export let best = Number(store.get('best', 0)) || 0;
export let badSeed = false;
// 横移動の溜め(DAS)。ブロックをまたいで引き継ぐ
export let das = 0;
let held = { left: false, right: false, down: false }, pressed = {}, dir = 0;

export const fresh = start => ({
  mode: 'ready', seed: '', sps: seeded('898810'), board: [...DEMO].map(Number), piece: null, next: 0,
  score: 0, lines: 0, level: start, start, stats: Array(7).fill(0), quad: 0, drought: 0, longest: 0, burn: 0,
  clearing: [], wipe: 0, wait: 0, fall: 0, soft: 0, repeat: 0, hover: 96, frame: 0, goal: firstGoal(start), record: false,
});

// 保存しておいた状態から再開する。プレイ中だったものは一時停止にする
export function load(data) {
  S = data?.board ? { ...fresh(data.start), ...data, seed: data.sps ? data.seed : '' } : fresh(0);
  if (S.mode === 'play') S.mode = 'pause';
}

const fits = p => cells(p).every(([x, y]) => x >= 0 && x < W && y < H && (y < 0 || !S.board[y * W + x]));

export function begin() {
  const typed = tidy($('seed').value);
  badSeed = typed !== '' && !valid(typed);
  if (badSeed) { render(); $('seed').focus(); return; }
  S = fresh(S.start);
  S.board.fill(0);
  S.mode = 'play';
  S.seed = typed || randomSeed();
  S.sps = seeded(S.seed);
  S.next = deal(S.sps);
  release();
  das = 0;
  spawn();
  document.activeElement?.blur();
  wake();
  render();
}
export function clearSeedError() {
  if (badSeed) { badSeed = false; render(); }
}
export function spawn() {
  S.piece = { t: S.next, r: 0, x: 5, y: 0 };
  S.stats[S.next]++;
  S.drought = S.next === 6 ? 0 : S.drought + 1;
  S.longest = Math.max(S.longest, S.drought); // このゲームで一番長かったI待ち
  S.next = deal(S.sps);
  S.fall = S.soft = S.repeat = 0;
  render();
}
function shift(dx, dy, dr = 0) {
  if (!S.piece) return false;
  const n = SHAPES[S.piece.t].length;
  const p = { ...S.piece, x: S.piece.x + dx, y: S.piece.y + dy, r: (S.piece.r + dr + n) % n };
  if (!fits(p)) return false;
  S.piece = p;
  if (dr) { if (settings.effects) chime(p.x + 5); else tone(520, .05); fxMove(.07); }
  return true;
}
export function lock() {
  if (!fits(S.piece)) { // 出現位置が塞がれたまま固定されたら終了
    S.mode = 'curtain';
    S.wait = 0;
    release();
    tone(110, .6, 'sawtooth');
    render();
    return;
  }
  // 次が出るまでの待ちは、一番下のマスではなく回転の中心の段で決まる。
  // NES版は中心の2段上から下を描き直し終えてから次を出す(updatePlayfield、playState_checkForCompletedRows)
  const c = cells(S.piece), low = H - 1 - S.piece.y;
  for (const [x, y] of c) if (y >= 0) S.board[y * W + x] = TONE[S.piece.t];
  fxLock(c, TONE[S.piece.t]);
  if (S.soft > 1) addScore(softPoints(S.soft));
  S.piece = null;
  S.wipe = 0;
  S.clearing = [];
  for (let y = 0; y < H; y++) if (S.board.slice(y * W, y * W + W).every(Boolean)) S.clearing.push(y);
  if (S.clearing.length) fxClear(S.clearing.length);
  S.wait = 10 + Math.min(4, Math.floor((low + 2) / 4)) * 2; // 低い位置ほど次が早く出る
  if (S.clearing.length) tone(S.clearing.length === 4 ? 1046 : 784, S.clearing.length === 4 ? .4 : .18); else tone(150, .06);
  render();
}
function collapse() {
  const n = S.clearing.length;
  for (const y of S.clearing) { S.board.splice(y * W, W); S.board.unshift(...Array(W).fill(0)); }
  S.clearing = [];
  S.lines += n;
  if (n === 4) { S.quad += 4; S.burn = 0; } else S.burn += n;
  if (S.lines >= S.goal) { S.level = (S.level + 1) % 256; S.goal += 10; fxLevel(); }
  addScore(POINTS[n] * (S.level + 1)); // 消去後のレベルで計算する
  render();
}
// ソフトドロップの点。本来は落とした段数(soft - 1)だが、NES版は下2桁(BCD)に2進数で足すため
// 一の位の繰り上がりが抜けたり、十の位の繰り上がりで一の位が消えたりする(addHoldDownPoints)
export function softPoints(soft, score = S.score) {
  const lo = score % 100;
  let a = ((Math.floor(lo / 10) * 16 + lo % 10 - 1 & 255) + soft) & 255;
  if ((a & 15) >= 10) a += 6;
  let carry = 0;
  if ((a & 240) >= 160) { a = (a & 240) + 96 & 255; carry = 100; }
  return (a >> 4) * 10 + (a & 15) + carry - lo;
}
export function addScore(n) {
  S.score = Math.min(999999, S.score + n);
  if (S.score > best) { best = S.score; S.record = true; store.set('best', best); }
}
function slide() {
  if (shift(dir, 0)) { if (settings.effects) chime(S.piece.x); else tone(260, .03); fxMove(.04); }
  else das = 16; // 壁や積みに当たると溜めが満タンになる
}
export function tick() {
  const hit = pressed;
  pressed = {};
  S.frame++;
  if (S.mode === 'curtain') {
    if (S.wait % 4 === 0) fxCurtain(S.wait / 4);
    if (++S.wait >= 80) { S.mode = 'over'; render(); }
  }
  if (S.mode !== 'play') return;
  if (S.clearing.length) { // 4フレームごとに5段階で消える(17〜20フレーム)
    if (S.frame % 4 === 0) { S.wipe++; fxWipe(); if (S.wipe === 5) collapse(); }
    return;
  }
  if (!S.piece) { // 出現待ちの間、横移動の溜めは増えも減りもしない
    if (--S.wait <= 0) spawn();
    return;
  }
  // 横移動: 16フレーム溜めてから6フレームごと。下を押している間は動けない
  if (!held.down) {
    if (hit.left || hit.right) { das = 0; slide(); }
    else if (dir && ++das >= 16) { das = 10; slide(); }
  }
  if (hit.cw) shift(0, 0, 1);
  if (hit.ccw) shift(0, 0, -1);
  // 落下: 最初のブロックだけは96フレーム、または下を押すまで静止する
  S.fall++;
  if (hit.down) S.hover = 0;
  if (S.hover > 0) { S.hover--; return; }
  let drop = false;
  if (S.repeat) {
    if (!held.down || dir) S.repeat = S.soft = 0;
    else if (++S.repeat >= 3) { S.repeat = 1; S.soft++; drop = true; }
  } else if (hit.down && !dir) S.repeat = 1; // ブロックごとに押し直しが必要
  if (drop || S.fall >= gravity(S.level)) {
    S.fall = 0;
    if (!shift(0, 1)) lock();
  }
}

/* 操作。キーやボタンは press() と lift() を呼ぶだけで、実際の動きは次の tick() で起きる */
function release() { held = { left: false, right: false, down: false }; pressed = {}; dir = 0; }
export function press(k) {
  if (S.mode !== 'play' || !k) return;
  pressed[k] = true;
  if (k in held) held[k] = true;
  if (k === 'left' || k === 'right') dir = k === 'left' ? -1 : 1;
}
export function lift(k) {
  if (!(k in held)) return;
  held[k] = false;
  dir = held.left && held.right ? dir : held.left ? -1 : held.right ? 1 : 0;
}
export function pause(on = S.mode === 'play') {
  if (S.mode !== (on ? 'play' : 'pause')) return;
  S.mode = on ? 'pause' : 'play';
  release();
  if (!on) { document.activeElement?.blur(); wake(); }
  render();
}
// 開始レベルを選ぶ。一時停止中に選んだレベルは「最初から」で使う
export function setStart(d) {
  if (S.mode !== 'ready' && S.mode !== 'over' && S.mode !== 'pause') return;
  S.start = Math.min(19, Math.max(0, S.start + d));
  if (S.mode === 'ready') S = fresh(S.start);
  render();
}
export const go = () => S.mode === 'pause' ? pause(false) : (S.mode === 'ready' || S.mode === 'over') && begin();
