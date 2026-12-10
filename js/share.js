// ゲームオーバー時の結果画像と、Xへの共有
import { SHAPES, MODERN, TONE, W, cells } from './rules.js';
import { settings } from './settings.js';
import { S, best } from './game.js';
import { block, colours } from './draw.js';
import { t } from './i18n.js';

export const SITE = 'https://fourfold.kataba.me';
export const CARD = { w: 1200, h: 675 }; // Xのタイムラインで切れずに出る16:9
const CELL = 30, NUM = '"Press Start 2P",monospace', TEXT = 'DotGothic16,"Hiragino Sans","Noto Sans JP",sans-serif';

// 今のゲームの結果画像。ゲームオーバーになったら作り始め、押されたときにはすぐ渡せるようにしておく
let card = null;
export const shareNote = () => card?.note ?? '';

const key = () => [settings.lang, S.rule, S.asc, S.won, S.seed, S.score, S.lines, S.level, S.stats.join('')].join();

export function prepare() {
  if (card?.key === key()) return card;
  const it = card = { key: key(), file: null, note: '', name: `fourfold-${S.seed || 'game'}-${S.score}.png` };
  it.blob = fonts()
    .then(() => new Promise(r => paint().toBlob(r, 'image/png')))
    .then(b => { it.file = new File([b], it.name, { type: 'image/png' }); return b; });
  return it;
}

// 使う字だけを読み込む。読めなくても代わりの書体で描く
const fonts = () => Promise.all([
  document.fonts?.load(`24px ${NUM}`, '0123456789%-→MAXOUT'),
  document.fonts?.load(`24px ${TEXT}`, labels().join('')),
]).catch(() => {});

const labels = () => ['フォーフォールド', 'ゲームオーバー', 'スコア', 'ライン', 'レベル', '開始レベル', '4ライン率', '4ライン消し', '最長I待ち', 'ハイスコア', 'ハイスコア更新！', 'シード', 'Tスピン', '最大コンボ', 'クラシック', 'モダン', 'ローグライク', 'ステージ', '強化', '全ステージクリア！', 'アセンション'].map(t);
const modern = () => S.rule !== 'classic', rogue = () => S.rule === 'rogue';

export function paint() {
  const cv = document.createElement('canvas');
  cv.width = CARD.w; cv.height = CARD.h;
  const c = cv.getContext('2d'), col = colours(), edge = col[2];
  const text = (s, x, y, size, { font = TEXT, color = '#fff', align = 'left' } = {}) => {
    c.font = `${size}px ${font}`; c.fillStyle = color; c.textAlign = align; c.fillText(s, x, y);
  };

  // 舞台: 盤のあたりをレベルの色で照らす
  c.fillStyle = '#07070c'; c.fillRect(0, 0, CARD.w, CARD.h);
  const light = c.createRadialGradient(400, 300, 0, 400, 300, 900);
  light.addColorStop(0, col[4] + 'b0'); light.addColorStop(1, col[4] + '00');
  c.fillStyle = light; c.fillRect(0, 0, CARD.w, CARD.h);

  // 最後の盤面(幕が下りる前の状態)
  const bx = 70, by = 38;
  c.fillStyle = edge; c.fillRect(bx - 9, by - 9, W * CELL + 18, 20 * CELL + 18);
  c.fillStyle = '#fff'; c.fillRect(bx - 6, by - 6, W * CELL + 12, 20 * CELL + 12);
  c.fillStyle = '#000'; c.fillRect(bx, by, W * CELL, 20 * CELL);
  c.fillStyle = '#ffffff12';
  for (let x = 1; x < W; x++) c.fillRect(bx + x * CELL, by, 1, 20 * CELL);
  for (let y = 1; y < 20; y++) c.fillRect(bx, by + y * CELL, W * CELL, 1);
  c.save();
  c.beginPath(); c.rect(bx, by, W * CELL, 20 * CELL); c.clip();
  S.board.forEach((v, i) => { if (v) block(c, bx + (i % W) * CELL, by + Math.floor(i / W) * CELL, CELL, v, col); });
  if (S.piece) for (const [x, y] of cells(S.piece)) if (y >= 0) block(c, bx + x * CELL, by + y * CELL, CELL, TONE[S.piece.t], col);
  c.restore();

  // 見出しと得点
  const L = 450, R = 1140;
  const [title, over, score, lines, level, start, rate, quads, longest, high, record, seed, spins, combo, classic, mod, rog, stg, perks, won, ascn] = labels();
  text(title, L, 88, 44);
  // 右上は2段にする。上にルール、下に結果。題名と重ならないよう、入りきらなければ字を小さくする
  const room = R - L - c.measureText(title).width - 24, end = S.won ? won : over;
  let size = 28;
  for (; size > 16; size -= 2) { c.font = `${size}px ${TEXT}`; if (c.measureText(end).width <= room) break; }
  text(rogue() ? rog + (S.asc ? ` ${ascn} ${S.asc}` : '') : modern() ? mod : classic, R, 50, 18, { align: 'right', color: '#ffffffa0' });
  text(end, R, 90, size, { align: 'right', color: S.won ? '#ffd84a' : '#ffffffc0' });
  c.fillStyle = edge; c.fillRect(L, 112, R - L, 4);
  text(score, L, 168, 26);
  // ハイスコア。更新したときは今回のスコアと同じなので、代わりに更新を知らせる
  if (S.record) text(record, R, 168, 26, { align: 'right', color: '#ffd84a' });
  else {
    const n = String(best).padStart(6, '0');
    text(n, R, 168, 22, { font: NUM, align: 'right', color: '#d0d0da' });
    text(high, R - c.measureText(n).width - 14, 168, 22, { align: 'right', color: '#d0d0da' });
  }
  // 上限の999999に届いたら、得点を金色にしてMAXOUTの札を添える
  const gold = '#ffd84a';
  text(String(S.score).padStart(6, '0'), L, 262, 72, { font: NUM, color: maxout() ? gold : '#fff' });
  if (maxout()) {
    c.save();
    c.shadowColor = gold; c.shadowBlur = 24;
    c.fillStyle = gold; c.fillRect(R - 206, 196, 206, 60);
    c.restore();
    text('MAXOUT', R - 103, 241, 28, { font: NUM, align: 'center', color: '#07070c' });
  }

  // 統計の箱 3×2
  const boxes = rogue() ? [
    [stg, `${S.stage}/10`], [lines, S.lines], [perks, S.perks.length],
    [rate, S.lines ? `${Math.round(S.quad / S.lines * 100)}%` : '--'], [spins, S.spins], [combo, S.maxcombo],
  ] : [
    [lines, S.lines], [level, S.level], [start, S.start],
    [rate, S.lines ? `${Math.round(S.quad / S.lines * 100)}%` : '--'],
    ...modern() ? [[spins, S.spins], [combo, S.maxcombo]] : [[quads, S.quad / 4], [longest, S.longest]],
  ];
  const gap = 16, bw = (R - L - gap * 2) / 3, bh = 88;
  boxes.forEach(([label, value], i) => {
    const hot = label === longest && value >= 13; // 画面の「I待ち」と同じく、13個以上は赤
    const x = L + (i % 3) * (bw + gap), y = 292 + Math.floor(i / 3) * (bh + gap);
    c.fillStyle = '#000000d0'; c.fillRect(x, y, bw, bh);
    c.strokeStyle = edge; c.lineWidth = 3; c.strokeRect(x + 1.5, y + 1.5, bw - 3, bh - 3);
    text(label, x + 16, y + 32, 20);
    text(String(value), x + 16, y + 72, 26, { font: NUM, color: hot ? '#ff5a4a' : '#fff' });
  });

  // ブロックごとの出現数
  const pw = (R - L) / 7, s = 12;
  (modern() ? MODERN : SHAPES).forEach((rot, i) => {
    const p = rot[0], xs = p.map(q => q[0]), top = Math.min(...p.map(q => q[1])), cx = L + pw * i + pw / 2;
    const ox = cx - (Math.max(...xs) - Math.min(...xs) + 1) * s / 2 - Math.min(...xs) * s;
    for (const [x, y] of p) block(c, ox + x * s, 512 + (y - top) * s, s, TONE[i], col);
    text(String(S.stats[i]), cx, 572, 18, { font: NUM, align: 'center' });
  });

  // シードと場所
  c.fillStyle = edge; c.fillRect(L, 596, R - L, 2);
  if (S.seed) text(`${seed} ${S.seed}`, L, 640, 22, { color: '#d0d0da' });
  text(SITE.replace('https://', ''), R, 640, 16, { font: NUM, align: 'right', color: '#d0d0da' });
  return cv;
}

// 得点が上限(999999)に届いたか
const maxout = () => !modern() && S.score >= 999999; // 上限はクラシックだけ

export function message() {
  const ja = settings.lang === 'ja', mx = maxout() ? ' MAXOUT！' : '';
  const line = ja
    ? `フォーフォールド${rogue() ? `(ローグライク${S.asc ? ` アセンション${S.asc}` : ''})` : modern() ? '(モダン)' : ''}で${S.score}点！${mx} ${rogue() ? (S.won ? '全10ステージクリア！' : `ステージ${S.stage}まで到達`) : `${S.lines}ライン レベル${S.level}`}${S.seed ? ` シード${S.seed}` : ''}`
    : `I scored ${S.score} in Fourfold${rogue() ? ` (Roguelike${S.asc ? ` Ascension ${S.asc}` : ''})` : modern() ? ' (Modern)' : ''}!${mx.replace('！', '!')} ${rogue() ? (S.won ? 'Cleared all 10 stages!' : `Reached stage ${S.stage}`) : `${S.lines} lines, level ${S.level}`}${S.seed ? `, seed ${S.seed}` : ''}`;
  return `${line}\n#Fourfold ${SITE}`;
}

// 端末の共有画面で画像ごと渡せればそれを使う。できなければ画像をコピー(だめなら保存)してXの投稿画面を開く
export async function share() {
  const it = prepare(), text = message();
  if (it.file && navigator.canShare?.({ files: [it.file], text })) {
    try { await navigator.share({ files: [it.file], text }); }
    catch (e) { if (e.name !== 'AbortError') it.note = t('共有できませんでした'); }
    return;
  }
  let copied = false;
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': it.blob })]);
    copied = true;
  } catch {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(await it.blob), download: it.name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  open(`https://x.com/intent/tweet?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  it.note = t(copied ? '画像をコピーしました。ポストの入力欄に貼り付けてください' : '画像を保存しました。ポストに添付してください');
}
