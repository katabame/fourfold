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
  'アセンション': 'Ascension', 'アセンション {n} が解放されました！': 'Ascension {n} unlocked!', '(ほか、下の段階の変化もすべて)': ' (plus every lower level)',
  'ステージ5の邪魔な段が2段増える': 'Stage 5 starts with two more junk rows', '各ステージで置けるブロックが3個減る': 'Three fewer pieces in every stage',
  '落ちる速さが1レベル分速くなる': 'Pieces fall one level faster', '強化の候補が2つになる': 'Only two upgrades to choose from',
  'ステージ10のせり上がりが6個ごとになる': 'In stage 10, junk rises every six pieces', 'ステージ1が邪魔な段2段から始まる': 'Stage 1 starts with two junk rows',
  '各ステージのノルマが2ライン増える': 'Every quota is two lines higher', 'お守りが候補に出なくなる': 'Charms no longer appear',
  '接地してから固定するまでが短くなる': 'Pieces lock sooner after landing', '落ちる速さがさらに2レベル分速くなる': 'Pieces fall two more levels faster',
  'ローグライク': 'Roguelike', 'ステージ': 'Stage', 'ノルマ': 'Quota', '残り': 'Left', '強化': 'Upgrades',
  'このステージで消すライン数': 'Lines to clear in this stage', 'このステージで置けるブロックの残り': 'Pieces left in this stage',
  'ステージ {n} クリア！': 'Stage {n} cleared!', '全ステージクリア！': 'All stages cleared!', '強化を1つ選んでください': 'Choose one upgrade',
  'C か Shift で、今のブロックを取っておける': 'Keep the current piece for later with C or Shift',
  'Space で、一番下まで一気に落とす': 'Drop straight to the bottom with Space',
  '影': 'Ghost', '着地する位置が見える': 'See where the piece will land',
  '先読み': 'Preview', '「次」が2個多く見える': 'See two more upcoming pieces',
  '壁蹴り': 'Wall kicks', '壁際や床際でも、ずらして回せる': 'Rotate against walls and the floor by nudging the piece',
  '7種1袋': 'Bag of seven', '7個ごとに7種類が1回ずつ出る': 'Every seven pieces contain each shape once',
  'ゆっくり': 'Slower', '落ちる速さが1レベル分遅くなる': 'Pieces fall one level slower',
  '予備': 'Spares', '各ステージで置けるブロックが6個増える': 'Six more pieces in every stage',
  '片付け': 'Sweep', '今の盤の下から4段を消す': 'Remove the bottom four rows now',
  '上乗せ': 'Bonus lines', '4ライン消しはノルマに2ライン多く数える': 'Quads count two extra lines toward the quota',
  'お守り': 'Charm', '失敗しても1度だけ、盤を空にしてやり直せる': 'Once, after a failure, retry the stage with an empty board',
  '猶予': 'Grace', '接地してから固定するまでが0.25秒長くなる': 'Pieces wait 0.25 seconds longer before locking',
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
