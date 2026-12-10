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
// 演出モードで加える低音。1小節ごとの根音(Am F C G Am F E E ×2、Dm Am F C Dm E Am Am)
const VERSE_ROOTS = [45, 41, 48, 43, 45, 41, 40, 40];

// ほかの曲。作曲: Claude(AnthropicのAI)。どれもこのゲームのためのオリジナル曲で、既存の曲をもとにしていない
// 「Night Grid」ニ短調。夜の街の格子を走るような、少し速めの曲
const GRID_A = [
  [74,1],[0,1],[74,1],[77,1],[81,2],[79,1],[77,1], [74,2],[70,2],[74,1],[77,1],[74,2], [72,1],[0,1],[72,1],[76,1],[79,2],[76,1],[72,1], [76,4],[0,2],[69,1],[72,1],
  [74,1],[0,1],[74,1],[77,1],[81,2],[82,1],[81,1], [79,2],[77,2],[74,2],[70,2], [70,1],[74,1],[79,1],[77,1],[76,2],[74,1],[76,1], [73,4],[76,2],[0,2],
];
const GRID_B = [
  [77,2],[77,1],[79,1],[81,4], [79,2],[79,1],[77,1],[76,4], [74,1],[76,1],[77,1],[81,1],[86,3],[84,1], [81,6],[0,2],
  [82,2],[81,1],[79,1],[77,2],[74,2], [76,2],[73,2],[76,1],[79,1],[81,2], [77,2],[76,1],[74,1],[73,2],[76,2], [74,6],[0,2],
];
const GRID_ROOTS_A = [50, 46, 48, 45, 50, 46, 43, 45], GRID_ROOTS_B = [46, 48, 50, 50, 43, 45, 50, 50];
// 「Paper Lanterns」ハ長調。提灯がゆっくり昇っていくような、穏やかな曲
const LANTERN_A = [
  [76,3],[79,1],[81,2],[79,2], [76,2],[74,2],[72,4], [69,2],[72,2],[74,2],[76,2], [74,6],[0,2],
  [76,3],[79,1],[84,2],[81,2], [79,2],[76,2],[81,4], [77,2],[76,2],[74,2],[72,2], [74,4],[79,2],[0,2],
];
const LANTERN_B = [
  [81,3],[84,1],[81,2],[79,2], [79,3],[81,1],[79,2],[76,2], [76,2],[79,2],[83,4], [81,6],[0,2],
  [77,2],[81,2],[84,2],[81,2], [79,2],[83,2],[86,4], [84,6],[79,2], [72,6],[0,2],
];
const LANTERN_ROOTS_A = [48, 45, 41, 43, 48, 45, 38, 43], LANTERN_ROOTS_B = [41, 43, 40, 45, 41, 43, 48, 48];
// 「Overclock」ホ短調。刻みの細かい、急ぎ足の曲
const CLOCK_A = [
  [76,1],[76,1],[83,1],[76,1],[79,1],[76,1],[78,1],[76,1], [74,1],[76,1],[79,1],[78,1],[76,2],[71,2],
  [72,1],[72,1],[79,1],[72,1],[76,1],[72,1],[74,1],[76,1], [78,2],[74,2],[81,2],[78,2],
  [76,1],[76,1],[83,1],[76,1],[84,1],[83,1],[81,1],[79,1], [78,1],[79,1],[81,1],[83,1],[79,2],[76,2],
  [72,1],[76,1],[79,1],[84,1],[83,2],[79,2], [78,2],[75,2],[71,4],
];
const CLOCK_B = [
  [81,3],[83,1],[84,2],[81,2], [76,4],[81,2],[84,2], [83,3],[81,1],[79,2],[76,2], [71,4],[76,2],[79,2],
  [79,2],[81,2],[84,2],[88,2], [86,2],[84,2],[81,2],[78,2], [83,2],[78,2],[75,2],[78,2], [83,6],[0,2],
];
const CLOCK_ROOTS_A = [40, 40, 48, 50, 40, 40, 48, 47], CLOCK_ROOTS_B = [45, 45, 40, 40, 48, 50, 47, 47];

// 曲の一覧。beat は8分音符1つの秒数、roots は1小節ごとの根音
export const TRACKS = [
  { name: 'Falling Lights', beat: .2, song: [...VERSE, ...VERSE, ...BRIDGE], roots: [...VERSE_ROOTS, ...VERSE_ROOTS, 38, 45, 41, 48, 38, 40, 45, 45] },
  { name: 'Night Grid', beat: .17, song: [...GRID_A, ...GRID_A, ...GRID_B], roots: [...GRID_ROOTS_A, ...GRID_ROOTS_A, ...GRID_ROOTS_B] },
  { name: 'Paper Lanterns', beat: .23, song: [...LANTERN_A, ...LANTERN_B, ...LANTERN_A, ...LANTERN_B], roots: [...LANTERN_ROOTS_A, ...LANTERN_ROOTS_B, ...LANTERN_ROOTS_A, ...LANTERN_ROOTS_B] },
  { name: 'Overclock', beat: .15, song: [...CLOCK_A, ...CLOCK_A, ...CLOCK_B], roots: [...CLOCK_ROOTS_A, ...CLOCK_ROOTS_A, ...CLOCK_ROOTS_B] },
];
export const track = () => TRACKS[settings.track] ?? TRACKS[0];
// 演出モードの操作音に使う音階(イ短調の5音)
const SCALE = [57,60,62,64,67,69,72,74,76,79,81,84,86,88,91];
const pitch = m => 440 * 2 ** ((m - 69) / 12);

export let audio = null;
// 演出モードで、これから鳴る拍の時刻
export const beats = [];
let echo = null, at = 0, note = 0, step = 0, playing = null;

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
  const { song, roots, beat } = track();
  if (playing !== song) { playing = song; note = step = 0; at = 0; beats.length = 0; } // 曲を替えたら頭から
  if (at < audio.currentTime) at = audio.currentTime + .05;
  while (at < audio.currentTime + .15) {
    const [m, n] = song[note], len = n * beat, fx = settings.effects;
    if (m) tone(pitch(m), len * (fx ? 1.5 : .95), fx ? 'triangle' : 'square', fx ? .06 : .022, at);
    for (let i = 0; i < n; i++, step = (step + 1) % (roots.length * 8)) if (fx) {
      const w = at + i * beat, root = roots[step >> 3];
      tone(pitch(root + (step % 2 ? 12 : 0)), .22, 'triangle', .09, w);
      if (step % 2 === 0) tone(130, .16, 'sine', .16, w)?.frequency.exponentialRampToValueAtTime(42, w + .12);
      if (step % 4 === 0) beats.push(w);
    }
    at += len;
    note = (note + 1) % song.length;
  }
}
