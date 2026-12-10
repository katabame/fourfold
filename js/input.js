// キーボード、画面のボタン、タッチ操作
import { $ } from './util.js';
import { settings, save } from './settings.js';
import { S, press, lift, pause, go, begin, setStart, setRule, choose, clearSeedError } from './game.js';
import { wake, TRACKS } from './audio.js';
import { toggleEffects } from './fx.js';
import { toggleLang } from './i18n.js';
import { render } from './ui.js';
import { share } from './share.js';

const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'down', ArrowUp: 'cw', KeyX: 'cw', KeyZ: 'ccw', Space: 'hard', KeyC: 'hold', ShiftLeft: 'hold', ShiftRight: 'hold' }; // ハードドロップとホールドはモダンモードだけで効く

// 曲を順に替える。遊んでいる途中でも替えられる
function nextTrack() {
  settings.track = (settings.track + 1) % TRACKS.length;
  save('track');
  render();
}
function mute() {
  settings.muted = !settings.muted;
  save('muted');
  if (!settings.muted) wake();
  render();
}

addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.id === 'seed') { // 入力中はゲームのキー操作を止める
    // 一時停止中は新しいゲームを始め、それ以外は開始ボタンと同じ動きをする
    if (e.key === 'Enter' && !e.isComposing && !e.repeat) { e.preventDefault(); if (S.mode === 'pause') begin(); else go(); }
    return;
  }
  const k = KEYS[e.code], onButton = e.target.closest?.('button');
  if (S.mode !== 'play' && onButton && (e.code === 'Space' || e.code === 'Enter')) return;
  if (k || e.code === 'Enter' || e.code === 'Space') e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'KeyP' || e.code === 'Escape') pause();
  else if (e.code === 'KeyM') mute();
  else if (e.code === 'KeyN') nextTrack();
  else if (e.code === 'KeyE') toggleEffects();
  else if (S.mode === 'pick' && /^Digit[1-3]$/.test(e.code)) choose(e.code.slice(-1) - 1);
  else if (S.mode === 'play') press(k);
  else if (e.code === 'Enter') go();
  else if (k === 'left' || k === 'right') setStart(k === 'left' ? -1 : 1);
});
addEventListener('keyup', e => lift(KEYS[e.code]));

// タッチ用の十字ボタン。押している間を held として扱う
// iOSのSafariは pointerdown を止めても文字の選択や拡大鏡が出るので、ボタンの間の隙間も含めて touchstart を止める
$('pad').addEventListener('touchstart', e => e.preventDefault(), { passive: false });
for (const b of $('pad').children) {
  b.addEventListener('pointerdown', e => { e.preventDefault(); getSelection()?.removeAllRanges(); b.setPointerCapture(e.pointerId); press(b.dataset.k); });
  for (const type of ['pointerup', 'pointercancel']) b.addEventListener(type, () => lift(b.dataset.k));
  b.addEventListener('contextmenu', e => e.preventDefault());
}

// CSSで止めきれない端末のために、選択の始まりも止める。選んでよいのはシード欄と今回のシードだけ
const selectable = n => (n?.nodeType === 1 ? n : n?.parentElement)?.closest('input, #used');
document.addEventListener('selectstart', e => { if (!selectable(e.target)) e.preventDefault(); });
document.addEventListener('selectionchange', () => {
  const s = getSelection();
  if (s?.rangeCount && !s.isCollapsed && !selectable(s.anchorNode) && !selectable(document.activeElement)) s.removeAllRanges();
});

$('seed').oninput = clearSeedError;
$('effects').onclick = toggleEffects;
$('lang').onclick = () => { toggleLang(); render(); };
$('go').onclick = go;
$('again').onclick = begin;
$('share').onclick = () => share().finally(render);
$('classic').onclick = () => setRule('classic');
$('modern').onclick = () => setRule('modern');
$('rogue').onclick = () => setRule('rogue');
$('offers').onclick = e => { const b = e.target.closest('button'); if (b) choose(Number(b.dataset.i)); };
$('minus').onclick = () => setStart(-1);
$('plus').onclick = () => setStart(1);
$('pause').onclick = () => pause();
$('sound').onclick = () => { mute(); if (S.mode === 'play') $('sound').blur(); };
$('track').onclick = () => { nextTrack(); if (S.mode === 'play') $('track').blur(); };

// 別の窓やタブに移ったら一時停止する
addEventListener('blur', () => pause(true));
document.addEventListener('visibilitychange', () => document.hidden && pause(true));
