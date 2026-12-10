// 日本語と英語の切り替え。日本語の文をそのまま見出しにして英語を引く
import { $ } from './util.js';
import { settings, save } from './settings.js';

const EN = {
  'フォーフォールド': 'Fourfold', 'フォー': 'FOUR', 'フォールド': 'FOLD',
  'スコア': 'Score', 'ハイスコア': 'High score', 'ライン': 'Lines', 'レベル': 'Level', '得点': 'Score',
  '移動': 'Move', '右回転': 'Rotate right', '左回転': 'Rotate left', '速く落とす': 'Soft drop', '一時停止': 'Pause', '音': 'Sound',
  '左へ': 'Move left', '右へ': 'Move right', 'ゲーム盤': 'Playfield', '次のブロックと統計': 'Next piece and statistics', 'ブロックの出現数': 'Piece counts',
  '次': 'Next', '4ライン率': 'Quad rate', 'I待ち': 'Drought', 'バーン': 'Burn',
  '全ラインのうち4ライン消しで消した割合': 'Share of lines cleared four at a time',
  '最後にI(棒)が出てからのブロック数': 'Pieces since the last I piece',
  '最後の4ライン消し以降に、それ以外で消したライン数': 'Lines cleared one to three at a time since the last quad',
  '開始レベルを下げる': 'Lower start level', '開始レベルを上げる': 'Raise start level', '開始レベル': 'Start level', 'シード': 'Seed', 'ランダム': 'Random', '今回のシード': 'Seed',
  '準備はいい？': 'Ready?', '一時停止中': 'Paused', 'ゲームオーバー': 'Game over', 'スタート': 'Start', '再開': 'Resume', 'もう一度': 'Play again', '最初から': 'Restart',
  '演出': 'Effects', '演出 オン': 'Effects on', '演出 オフ': 'Effects off', '音 オン': 'Sound on', '音 オフ': 'Sound off', '点': ' points', '、ハイスコア更新！': ', new high score!',
  'Xでシェア': 'Share on X', '4ライン消し': 'Quads', '最長I待ち': 'Longest drought', 'ハイスコア更新！': 'New high score!',
  '共有できませんでした': 'Couldn’t share', '画像をコピーしました。ポストの入力欄に貼り付けてください': 'Image copied. Paste it into your post.',
  '画像を保存しました。ポストに添付してください': 'Image saved. Attach it to your post.',
  '曲': 'Music', '曲を替える': 'Change music',
  'ホールド': 'Hold', 'ハードドロップ': 'Hard drop', 'ルール': 'Rules', 'クラシック': 'Classic', 'モダン': 'Modern',
  'Tスピン': 'T-spins', 'コンボ': 'Combo', 'ラインを消したTスピンの回数': 'T-spins that cleared lines', '続けてラインを消している回数': 'Consecutive line clears so far',
  '最大コンボ': 'Best combo',
  '0000と0001で始まるシードは使えません': 'Seeds starting with 0000 or 0001 can’t be used', '0〜9とA〜Fの6桁で入力してください': 'Enter 6 characters, 0–9 or A–F',
};

export const t = s => settings.lang === 'ja' ? s : EN[s] ?? s;

// HTMLに書かれた固定の文と属性を集めておき、切り替え時に差し替える
const fixed = [];
for (const el of document.body.querySelectorAll('*')) {
  for (const n of el.childNodes) if (n.nodeType === 3 && EN[n.data.trim()]) { const s = n.data.trim(); fixed.push(() => { n.data = t(s); }); }
  for (const a of ['aria-label', 'title', 'placeholder']) { const s = el.getAttribute(a); if (EN[s]) fixed.push(() => el.setAttribute(a, t(s))); }
}

export function localize() {
  const ja = settings.lang === 'ja';
  document.documentElement.lang = settings.lang;
  document.title = t('フォーフォールド');
  for (const f of fixed) f();
  $('lang').textContent = ja ? 'EN' : '日本語';
  $('lang').lang = ja ? 'en' : 'ja';
  $('lang').setAttribute('aria-label', ja ? 'Switch to English' : '日本語に切り替え');
}

export function toggleLang() {
  settings.lang = settings.lang === 'ja' ? 'en' : 'ja';
  save('lang');
  localize();
}
