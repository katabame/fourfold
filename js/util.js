// どのモジュールからも使う小さな道具
export const $ = id => document.getElementById(id);

// localStorage は使えない環境もあるので、失敗しても既定値で動かす
// 保存名の tetris- は改名前からの名残。変えると今までのハイスコアと設定が消えるので残している
export const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('tetris-' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('tetris-' + k, JSON.stringify(v)); } catch {} },
};

// キャンバスを表示サイズと画面密度に合わせて消去し、描画用の文脈を返す
export function fit(cv) {
  const r = devicePixelRatio || 1, w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const c = cv.getContext('2d');
  c.clearRect(0, 0, w, h);
  return [c, w, h];
}
