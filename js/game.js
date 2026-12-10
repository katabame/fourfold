// ゲームの進行。1フレーム(1/60秒)ごとに tick() を呼ぶと、NES版と同じタイミングで進む
import { $, store } from './util.js';
import { W, H, SHAPES, MODERN, KICKS, KICKS_I, TONE, POINTS, MODERN_POINTS, DEMO, DAS, ARR, LOCK, RESETS, gravity, fallRate, firstGoal, cells } from './rules.js';
import { tidy, valid, seeded, randomSeed, deal, bagged, pick } from './seed.js';
import { settings, save } from './settings.js';
import { tone, chime, wake } from './audio.js';
import { fxMove, fxLock, fxClear, fxWipe, fxLevel, fxCurtain, fxWord } from './fx.js';
import { render } from './ui.js';

// S はゲームの状態。JSONにそのまま保存できる値だけを持つ
// mode: ready(開始前) play pause curtain(終了の幕) over
// rule: classic(NES版に合わせたルール) modern(ホールド、ハードドロップ、壁蹴りのある回転などを足したルール)
export let S;
// ハイスコアはルールごとに分ける。クラシックは以前からの保存先をそのまま使う
export let best = 0;
const bestKey = rule => rule === 'modern' ? 'best-modern' : 'best';
function use(state) {
  S = state;
  best = Number(store.get(bestKey(S.rule), 0)) || 0;
}
export let badSeed = false;
// 横移動の溜め(DAS)。ブロックをまたいで引き継ぐ
export let das = 0;
let held = { left: false, right: false, down: false }, pressed = {}, dir = 0;

export const fresh = (start, rule = settings.rule) => {
  const modern = rule === 'modern', sps = modern ? bagged('898810') : seeded('898810');
  const queue = modern ? Array.from({ length: 5 }, () => pick(sps)) : [];
  return {
    mode: 'ready', rule, seed: '', sps, board: [...DEMO].map(Number), piece: null, next: queue[0] ?? 0, queue,
    score: 0, lines: 0, level: start, start, stats: Array(7).fill(0), quad: 0, drought: 0, longest: 0, burn: 0,
    clearing: [], wipe: 0, wait: 0, fall: 0, soft: 0, repeat: 0, hover: modern ? 0 : 96, frame: 0,
    goal: modern ? 10 : firstGoal(start), record: false,
    // モダンモードだけで使う。hold: ホールド中のブロック(-1はなし) swapped: このブロックでホールドしたか
    // lockt: 接地してからのフレーム数 resets: 接地中に動かして固定を延ばした回数 lowest: 届いた一番下の段
    // twist: 最後の操作が回転なら、通った壁蹴りの番号+1 combo: 続けて消した回数-1 b2b: 前の消し方が4ラインかTスピン
    hold: -1, swapped: false, lockt: 0, resets: 0, lowest: 0, twist: 0, combo: -1, b2b: false, maxcombo: 0, spins: 0,
  };
};
// 開始レベルの範囲。次に始めるゲームのルールで決まる
const range = () => settings.rule === 'modern' ? [1, 15] : [0, 19];
const clampStart = n => Math.min(range()[1], Math.max(range()[0], n));

// 保存しておいた状態から再開する。プレイ中だったものは一時停止にする。ルールのない古いデータはクラシック
export function load(data) {
  use(data?.board ? { ...fresh(data.start, data.rule ?? 'classic'), ...data, seed: data.sps ? data.seed : '' } : fresh(clampStart(0)));
  if (S.mode === 'play') S.mode = 'pause';
}

const fits = p => cells(p).every(([x, y]) => x >= 0 && x < W && y < H && (y < 0 || !S.board[y * W + x]));

export function begin() {
  const typed = tidy($('seed').value);
  badSeed = typed !== '' && !valid(typed);
  if (badSeed) { render(); $('seed').focus(); return; }
  use(fresh(clampStart(S.start)));
  S.board.fill(0);
  S.mode = 'play';
  S.seed = typed || randomSeed();
  if (S.rule === 'modern') {
    S.sps = bagged(S.seed);
    S.queue = Array.from({ length: 5 }, () => pick(S.sps));
    S.next = S.queue[0];
  } else {
    S.sps = seeded(S.seed);
    S.next = deal(S.sps);
  }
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
  let t;
  if (S.rule === 'modern') { // 5個先まで見えている列から出す
    t = S.queue.shift();
    S.queue.push(pick(S.sps));
    S.next = S.queue[0];
  } else {
    t = S.next;
    S.next = deal(S.sps);
  }
  S.stats[t]++;
  S.drought = t === 6 ? 0 : S.drought + 1;
  S.longest = Math.max(S.longest, S.drought); // このゲームで一番長かったI待ち
  S.swapped = false;
  enter(t);
}
// ブロックを出現位置に置く。モダンモードは盤の上端に下の段がそろう位置に出し、出せなければ終了
function enter(t) {
  S.piece = S.rule === 'modern' ? { t, r: 0, x: 4, y: 0, m: 1 } : { t, r: 0, x: 5, y: 0 };
  S.fall = S.soft = S.repeat = 0;
  S.lockt = S.resets = S.twist = S.lowest = 0;
  if (S.rule === 'modern' && !fits(S.piece)) return end();
  render();
}
function end() {
  S.mode = 'curtain';
  S.wait = 0;
  release();
  tone(110, .6, 'sawtooth');
  render();
}
const turned = p => { if (settings.effects) chime(p.x + 5); else tone(520, .05); fxMove(.07); };
function shift(dx, dy, dr = 0) {
  if (!S.piece) return false;
  const n = SHAPES[S.piece.t].length;
  const p = { ...S.piece, x: S.piece.x + dx, y: S.piece.y + dy, r: (S.piece.r + dr + n) % n };
  if (!fits(p)) return false;
  S.piece = p;
  if (p.m) { S.twist = 0; moved(); }
  if (dr) turned(p);
  return true;
}
// モダンモードの回転。そのまま回せなければ、決まった順にずらして入る場所を探す(壁蹴り)
function rotate(dr) {
  const p = S.piece, n = MODERN[p.t].length, r = (p.r + dr + n) % n;
  if (n === 1) return false; // Oは回しても形が変わらない
  const tries = (p.t === 6 ? KICKS_I : KICKS)[`${p.r}${r}`];
  for (let i = 0; i < tries.length; i++) {
    const q = { ...p, r, x: p.x + tries[i][0], y: p.y + tries[i][1] };
    if (!fits(q)) continue;
    S.piece = q;
    S.twist = i + 1;
    moved();
    turned(q);
    return true;
  }
  return false;
}
// 接地中に動かしたら、固定までの猶予を最初に戻す。延ばせるのは1個につき15回まで。より下の段に届いたら数え直す
function moved() {
  if (S.piece.y > S.lowest) { S.lowest = S.piece.y; S.resets = 0; }
  if (S.lockt > 0 && S.resets < RESETS) { S.lockt = 0; S.resets++; }
}
const grounded = () => !fits({ ...S.piece, y: S.piece.y + 1 });
// 着地する位置(モダンモードの影)
export function ghost() {
  if (!S.piece?.m) return null;
  let p = S.piece;
  while (fits({ ...p, y: p.y + 1 })) p = { ...p, y: p.y + 1 };
  return p;
}
// Tスピンの判定。最後の操作が回転で、Tの中心の斜め4マスのうち3つ以上が埋まっていること。
// 突き出た側の2マスが両方埋まっているか、最後の壁蹴り(5番目)で入ったなら普通のTスピン、それ以外はミニ
function spinKind(p) {
  if (p.t !== 0 || !S.twist) return '';
  const solid = (x, y) => x < 0 || x >= W || y >= H || (y >= 0 && S.board[y * W + x] > 0);
  const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([dx, dy]) => solid(p.x + dx, p.y + dy));
  if (c.filter(Boolean).length < 3) return '';
  return [[0, 1], [1, 2], [2, 3], [3, 0]][p.r].every(i => c[i]) || S.twist === 5 ? 'spin' : 'mini';
}
export function lock() {
  const modern = S.rule === 'modern';
  // クラシックは出現位置が塞がれたまま固定されたら終了。モダンは盤の上端より上に出たまま固定されたら終了
  if (modern ? cells(S.piece).some(([, y]) => y < 0) : !fits(S.piece)) return end();
  const spin = modern ? spinKind(S.piece) : '';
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
  if (modern) award(spin, S.clearing.length);
  S.wait = modern ? 0 : 10 + Math.min(4, Math.floor((low + 2) / 4)) * 2; // 低い位置ほど次が早く出る
  if (S.clearing.length) tone(S.clearing.length === 4 ? 1046 : 784, S.clearing.length === 4 ? .4 : .18); else tone(150, .06);
  render();
  if (modern && !S.clearing.length) spawn(); // モダンは待たずに次を出す。間のフレームで操作を取りこぼさないように
}
function collapse() {
  const n = S.clearing.length;
  for (const y of S.clearing) { S.board.splice(y * W, W); S.board.unshift(...Array(W).fill(0)); }
  S.clearing = [];
  S.lines += n;
  if (n === 4) { S.quad += 4; S.burn = 0; } else S.burn += n;
  if (S.lines >= S.goal) { S.level = (S.level + 1) % 256; S.goal += 10; fxLevel(); }
  if (S.rule !== 'modern') addScore(POINTS[n] * (S.level + 1)); // 消去後のレベルで計算する
  render();
  if (S.rule === 'modern') spawn();
}
// モダンモードの得点。消す前のレベルで計算する。
// 4ラインとライン消しのあるTスピンは「難しい消し方」で、続けると1.5倍。続けて消すとコンボ点が付く
function award(spin, n) {
  const P = MODERN_POINTS, lv = S.level;
  let pts = spin === 'spin' ? P.spin[n] : spin === 'mini' ? P.mini[Math.min(n, 2)] : P.line[n];
  const hard = n === 4 || (spin !== '' && n > 0), chain = hard && S.b2b;
  if (n) {
    if (chain) pts *= 1.5;
    S.b2b = hard;
    S.combo++;
    S.maxcombo = Math.max(S.maxcombo, S.combo);
    pts += 50 * S.combo;
    if (spin) S.spins++;
    // 消える段のほかに何も残らなければ全消し
    if (S.board.every((v, i) => !v || S.clearing.includes(Math.floor(i / W)))) { pts += P.clear[n]; fxWord('ALL CLEAR'); }
  } else S.combo = -1;
  addScore(Math.floor(pts * lv));
  if (spin) fxWord(spin === 'mini' ? 'T-SPIN MINI' : 'T-SPIN');
  if (chain) fxWord('BACK TO BACK');
  if (S.combo > 0) fxWord(`COMBO ${S.combo}`);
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
  S.score = S.rule === 'modern' ? S.score + n : Math.min(999999, S.score + n); // 上限はクラシックだけ
  if (S.score > best) { best = S.score; S.record = true; store.set(bestKey(S.rule), best); }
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
  if (S.rule === 'modern') return modernTick(hit);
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

// モダンモードの1フレーム。横移動は10フレーム溜めて2フレームごと。下を押している間も横に動ける
function modernTick(hit) {
  if (hit.hold && !S.swapped) {
    // 画面を描き直す前にホールドを入れ替えておく(spawn と enter はその場で描き直す)
    const t = S.piece.t, h = S.hold;
    S.hold = t;
    if (h < 0) spawn(); else enter(h);
    S.swapped = true;
    render();
    tone(330, .06);
    if (S.mode !== 'play') return;
  }
  if (hit.left || hit.right) { das = 0; glide(); }
  else if (dir && ++das >= DAS && (das - DAS) % ARR === 0) glide();
  if (hit.cw) rotate(1);
  if (hit.ccw) rotate(-1);
  if (hit.hard) { // その場で一番下まで落として固定する。1段2点
    let n = 0;
    while (shift(0, 1)) n++;
    addScore(n * 2);
    fxMove(.2);
    return lock();
  }
  // 重力。速く落とすと20倍の速さになり、1段1点
  const soft = held.down;
  S.repeat = soft ? 1 : 0;
  S.fall += soft ? Math.min(20, fallRate(S.level) * 20) : fallRate(S.level);
  while (S.fall >= 1 - 1e-9) { // 1/3段ずつ足したときの丸め誤差を許す
    S.fall = Math.max(0, S.fall - 1);
    if (!shift(0, 1)) { S.fall = 0; break; }
    if (soft) addScore(1);
  }
  // 接地してから30フレーム動かさなければ固定する。延ばせる回数を使い切ったら、接地したところで固定する
  if (!grounded()) { S.lockt = 0; return; }
  if (++S.lockt >= LOCK || S.resets >= RESETS) lock();
}
function glide() {
  if (shift(dir, 0)) { if (settings.effects) chime(S.piece.x); else tone(260, .03); fxMove(.04); }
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
  S.start = clampStart(S.start + d);
  if (S.mode === 'ready') use(fresh(S.start));
  render();
}
// ルールを選ぶ。開始レベルと同じく、一時停止中やゲームオーバー後に選んだものは次のゲームで使う
export function setRule(rule) {
  if (S.mode !== 'ready' && S.mode !== 'over' && S.mode !== 'pause') return;
  settings.rule = rule === 'modern' ? 'modern' : 'classic';
  save('rule');
  S.start = clampStart(S.start);
  if (S.mode === 'ready') use(fresh(S.start));
  render();
}
export const go = () => S.mode === 'pause' ? pause(false) : (S.mode === 'ready' || S.mode === 'over') && begin();
