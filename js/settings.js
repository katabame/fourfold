// 遊ぶ人ごとの設定。変更は save() で次回に引き継ぐ
import { store } from './util.js';

const saved = store.get('lang', '');

export const settings = {
  muted: store.get('muted', false) === true,
  effects: store.get('effects', false) === true,
  track: Math.max(0, Number(store.get('track', 0)) || 0), // 曲の番号(audio.js の TRACKS)
  ascension: Math.max(0, Number(store.get('ascension', 0)) || 0), // ローグライクで次に挑むアセンションの段階
  rule: ['modern', 'rogue'].includes(store.get('rule', '')) ? store.get('rule', '') : 'classic', // 次に始めるゲームのルール
  lang: saved === 'ja' || saved === 'en' ? saved : /^ja/i.test(navigator.language) ? 'ja' : 'en',
};

export const save = key => store.set(key, settings[key]);
