// 起動とメインループ
import { $ } from './util.js';
import { FPS } from './rules.js';
import { S, load, tick } from './game.js';
import { music } from './audio.js';
import { draw } from './draw.js';
import { fxFrame } from './fx.js';
import { render } from './ui.js';
import { localize } from './i18n.js';
import './input.js';

// ゲームは60.0988fps固定で進め、画面のリフレッシュレートに左右されないようにする
let last = 0, debt = 0;
function frame(now) {
  const dt = Math.min(now - last, 100) / 1000;
  debt = Math.min(debt + now - last, 100);
  last = now;
  while (debt >= 1000 / FPS) { debt -= 1000 / FPS; tick(); }
  music();
  draw();
  fxFrame(dt);
  requestAnimationFrame(frame);
}

// claude.ai のアーティファクトとして開いたときは、更新をまたいで状態を引き継ぐ
function start(data) {
  load(data);
  localize();
  window.claude?.hot?.snapshot?.(() => S);
  const resize = new ResizeObserver(render);
  resize.observe($('board'));
  render();
  requestAnimationFrame(t => { last = t; frame(t); });
}

if (window.claude?.hot?.ready) window.claude.hot.ready(start);
else start(window.claude?.hot?.data);
