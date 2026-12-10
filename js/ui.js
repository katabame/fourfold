// 盤面の外側(得点、統計、開始画面、ボタン)の表示
import { $ } from './util.js';
import { SHAPES, NAMES } from './rules.js';
import { tidy, valid } from './seed.js';
import { settings } from './settings.js';
import { S, best, badSeed } from './game.js';
import { colours, mini, queue } from './draw.js';
import { t } from './i18n.js';
import { prepare, shareNote } from './share.js';
import { track } from './audio.js';

$('stats').innerHTML = SHAPES.map((_, i) => `<div><canvas class="mini" role="img" aria-label="${NAMES[i]}"></canvas><span></span></div>`).join('');

const pad = (n, d) => String(n).padStart(d, '0');

export function render() {
  const root = document.documentElement, m = S.mode;
  root.style.setProperty('--ground', colours()[4]);
  root.style.setProperty('--edge', colours()[2]);
  root.classList.toggle('fx', settings.effects);
  root.classList.toggle('modern', S.rule === 'modern');

  $('score').textContent = pad(S.score, 6);
  $('best').textContent = pad(best, 6);
  $('lines').textContent = pad(S.lines, 3);
  $('level').textContent = pad(S.level, 2);
  $('quadrate').textContent = S.lines ? `${Math.round(S.quad / S.lines * 100)}%` : '--';
  $('drought').textContent = S.drought;
  $('drought').classList.toggle('hot', S.drought >= 13); // 13個以上の「日照り」は赤で知らせる
  $('burn').textContent = S.burn;
  if (S.rule === 'modern') { queue($('next'), S.queue); mini($('hold'), S.hold, S.swapped); }
  else mini($('next'), S.next);
  $('spins').textContent = S.spins;
  $('combo').textContent = Math.max(0, S.combo);
  [...$('stats').children].forEach((d, i) => { mini(d.firstChild, i); d.lastChild.textContent = S.stats[i]; });

  $('panel').hidden = m === 'play' || m === 'curtain';
  $('head').textContent = t({ ready: '準備はいい？', pause: '一時停止中', over: 'ゲームオーバー' }[m] ?? '');
  $('msg').textContent = m === 'over' ? S.score + t('点') + (S.record ? t('、ハイスコア更新！') : '') : '';
  $('msg').hidden = m !== 'over';
  for (const r of ['classic', 'modern']) $(r).setAttribute('aria-pressed', settings.rule === r);
  $('from').textContent = `${t('開始レベル')} ${S.start}`;
  const startsWithZeros = valid('1' + tidy($('seed').value).slice(1));
  $('used').textContent = badSeed
    ? t(startsWithZeros ? '0000と0001で始まるシードは使えません' : '0〜9とA〜Fの6桁で入力してください')
    : S.seed && `${t(m === 'ready' ? 'シード' : '今回のシード')} ${S.seed}`;
  $('used').hidden = !badSeed && !S.seed;
  $('go').textContent = t({ ready: 'スタート', pause: '再開', over: 'もう一度' }[m] ?? '');
  $('again').hidden = m !== 'pause';
  $('share').hidden = m !== 'over';
  if (m === 'over') prepare(); // 押されるまでに結果画像を用意しておく
  $('note').textContent = m === 'over' ? shareNote() : '';
  $('note').hidden = !$('note').textContent;
  $('effects').textContent = t(settings.effects ? '演出 オン' : '演出 オフ');

  $('pause').textContent = t(m === 'pause' ? '再開' : '一時停止');
  $('pause').disabled = m !== 'play' && m !== 'pause';
  $('sound').textContent = t(settings.muted ? '音 オフ' : '音 オン');
  $('track').textContent = `♪ ${track().name}`;
  $('track').setAttribute('aria-label', `${t('曲を替える')}: ${track().name}`);
}
