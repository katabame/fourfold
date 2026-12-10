// 盤面の外側(得点、統計、開始画面、ボタン)の表示
import { $ } from './util.js';
import { SHAPES, NAMES, STAGES, PERKS, ASCENSIONS } from './rules.js';
import { tidy, valid } from './seed.js';
import { settings } from './settings.js';
import { S, best, badSeed, can, budget, quota, unlocked } from './game.js';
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
  root.classList.toggle('modern', S.rule !== 'classic');
  root.classList.toggle('rogue', S.rule === 'rogue');
  root.classList.toggle('has-hold', can('hold'));
  root.classList.toggle('has-hard', can('hard'));
  for (const n of [1, 3, 5]) root.classList.toggle('peek' + n, S.rule === 'rogue' && S.peek === n); // 「次」の枠の高さ

  $('score').textContent = pad(S.score, 6);
  $('best').textContent = pad(best, 6);
  $('lines').textContent = pad(S.lines, 3);
  $('level').textContent = pad(S.level, 2);
  $('quadrate').textContent = S.lines ? `${Math.round(S.quad / S.lines * 100)}%` : '--';
  $('drought').textContent = S.drought;
  $('drought').classList.toggle('hot', S.drought >= 13); // 13個以上の「日照り」は赤で知らせる
  $('burn').textContent = S.burn;
  if (S.rule !== 'classic') { queue($('next'), S.queue.slice(0, S.rule === 'rogue' ? S.peek : 5)); if (can('hold')) mini($('hold'), S.hold, S.swapped); }
  else mini($('next'), S.next);
  $('spins').textContent = S.spins;
  $('combo').textContent = Math.max(0, S.combo);
  [...$('stats').children].forEach((d, i) => { mini(d.firstChild, i); d.lastChild.textContent = S.stats[i]; });

  if (S.rule === 'rogue') {
    $('stage').textContent = `${S.stage}/${STAGES.length}`;
    $('quota').textContent = `${Math.min(S.got, quota())}/${quota()}`;
    $('asc').textContent = S.asc;
    $('ascrow').hidden = !S.asc;
    $('left').textContent = Math.max(0, budget() - S.used);
    $('left').classList.toggle('hot', budget() - S.used <= 5);
  }

  $('panel').hidden = m === 'play' || m === 'curtain';
  $('panel').classList.toggle('picking', m === 'pick');
  $('head').textContent = m === 'pick' ? t('ステージ {n} クリア！').replace('{n}', S.stage)
    : m === 'over' && S.won ? t('全ステージクリア！') : t({ ready: '準備はいい？', pause: '一時停止中', over: 'ゲームオーバー' }[m] ?? '');
  $('msg').textContent = m === 'pick' ? t('強化を1つ選んでください')
    : m === 'over' ? S.score + t('点') + (S.record ? t('、ハイスコア更新！') : '') + (S.opened ? ' ' + t('アセンション {n} が解放されました！').replace('{n}', S.opened) : '') : '';
  $('msg').hidden = m !== 'over' && m !== 'pick';
  // 選べる強化。数字キーでも選べる
  const offers = m === 'pick' ? S.offers : [];
  if ($('offers').dataset.shown !== offers.join() + settings.lang) {
    $('offers').dataset.shown = offers.join() + settings.lang;
    $('offers').replaceChildren(...offers.map((id, i) => {
      const p = PERKS.find(q => q.id === id), b = document.createElement('button');
      b.dataset.i = i;
      b.innerHTML = `<b><kbd>${i + 1}</kbd>${t(p.name)}</b><small>${t(p.text)}</small>`;
      return b;
    }));
  }
  $('step').hidden = settings.rule === 'rogue' && !unlocked(); // ローグライクはステージ1から。解放したアセンションがあれば段階を選ぶ
  for (const r of ['classic', 'modern', 'rogue']) $(r).setAttribute('aria-pressed', settings.rule === r);
  $('from').textContent = settings.rule === 'rogue' ? `${t('アセンション')} ${Math.min(settings.ascension, unlocked())}` : `${t('開始レベル')} ${S.start}`;
  // 選んでいる段階で加わる変化。一番新しいものだけを示す
  const a = Math.min(settings.ascension, unlocked());
  $('ascnote').textContent = settings.rule === 'rogue' && a ? t(ASCENSIONS[a - 1]) + (a > 1 ? t('(ほか、下の段階の変化もすべて)') : '') : '';
  $('ascnote').hidden = !$('ascnote').textContent;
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
