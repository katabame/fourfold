// 遊ぶ人ごとの設定。変更は save() で次回に引き継ぐ
import { store } from './util.js';

const saved = store.get('lang', '');

export const settings = {
  muted: store.get('muted', false) === true,
  effects: store.get('effects', false) === true,
  rule: store.get('rule', 'classic') === 'modern' ? 'modern' : 'classic', // 次に始めるゲームのルール
  lang: saved === 'ja' || saved === 'en' ? saved : /^ja/i.test(navigator.language) ? 'ja' : 'en',
};

export const save = key => store.set(key, settings[key]);
