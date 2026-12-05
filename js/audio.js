// 効果音と曲。どちらもこのゲームのために作った独自のもので、録音した音源は使っていない
// 音はすべて Web Audio の発振器でその場で合成する
import { settings } from './settings.js';
import { S } from './game.js';

// 曲「Falling Lights」。作曲: Claude(AnthropicのAI)。このゲームのためのオリジナル曲で、既存の曲をもとにしていない
// イ短調、1小節は8分音符8つ
// [MIDI音番号, 8分音符の数]、0は休符
const VERSE = [
  [69,2],[72,2],[76,3],[74,1], [72,2],[69,1],[72,1],[77,4], [76,2],[74,1],[72,1],[67,2],[72,2], [74,6],[0,2],
  [69,1],[72,1],[76,1],[81,1],[79,2],[76,2], [77,2],[76,1],[74,1],[72,2],[69,2], [71,2],[68,2],[71,2],[74,2], [76,6],[0,2],
];
const BRIDGE = [
  [74,3],[77,1],[81,2],[77,2], [76,3],[72,1],[69,4], [72,2],[77,2],[76,2],[74,2], [76,4],[79,4],
  [77,2],[74,2],[72,2],[69,2], [71,2],[74,2],[80,4], [81,6],[76,2], [69,6],[0,2],
];
const SONG = [...VERSE, ...VERSE, ...BRIDGE];
// 演出モードで加える低音。1小節ごとの根音(Am F C G Am F E E ×2、Dm Am F C Dm E Am Am)
const VERSE_ROOTS = [45, 41, 48, 43, 45, 41, 40, 40];
const ROOTS = [...VERSE_ROOTS, ...VERSE_ROOTS, 38, 45, 41, 48, 38, 40, 45, 45];
// 演出モードの操作音に使う音階(イ短調の5音)
const SCALE = [57,60,62,64,67,69,72,74,76,79,81,84,86,88,91];
const pitch = m => 440 * 2 ** ((m - 69) / 12);

export let audio = null;
// 演出モードで、これから鳴る拍の時刻
export const beats = [];
let echo = null, at = 0, note = 0, step = 0;

// ブラウザは操作の後でないと音を出せないので、開始や再開のときに呼ぶ
export function wake() {
  try { audio ??= new AudioContext(); audio.resume().catch(() => {}); } catch { audio = null; }
}
export function tone(f, len, type = 'square', vol = .05, when = 0) {
  if (!audio || settings.muted) return;
  const o = audio.createOscillator(), g = audio.createGain(), t = when || audio.currentTime;
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(.0005, t + len);
  o.connect(g).connect(audio.destination);
  if (settings.effects) {
    if (!echo) { // 残響
      echo = audio.createDelay(); echo.delayTime.value = .3;
      const back = audio.createGain(); back.gain.value = .38;
      echo.connect(back).connect(echo); back.connect(audio.destination);
    }
    g.connect(echo);
  }
  o.start(t); o.stop(t + len);
  return o;
}
// 演出モードの操作音。ブロックの位置に応じて曲の音階で鳴る
export const chime = x => tone(pitch(SCALE[Math.max(0, Math.min(14, x))]), .35, 'sine', .07);

// 毎フレーム呼び、少し先までの音符を予約する
export function music() {
  if (!audio || settings.muted || S.mode !== 'play') { at = 0; return; }
  if (at < audio.currentTime) at = audio.currentTime + .05;
  while (at < audio.currentTime + .15) {
    const [m, n] = SONG[note], len = n * .2, fx = settings.effects;
    if (m) tone(pitch(m), len * (fx ? 1.5 : .95), fx ? 'triangle' : 'square', fx ? .06 : .022, at);
    for (let i = 0; i < n; i++, step = (step + 1) % 192) if (fx) {
      const w = at + i * .2, root = ROOTS[step >> 3];
      tone(pitch(root + (step % 2 ? 12 : 0)), .22, 'triangle', .09, w);
      if (step % 2 === 0) tone(130, .16, 'sine', .16, w)?.frequency.exponentialRampToValueAtTime(42, w + .12);
      if (step % 4 === 0) beats.push(w);
    }
    at += len;
    note = (note + 1) % SONG.length;
  }
}
