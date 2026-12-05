// TetrisGYMのシードモード(SPS)と同じ抽選。シードは16進6桁
// 参考: https://github.com/kirjavascript/TetrisGYM の src/playstate/spawnnext.asm
export const tidy = s => s.normalize('NFKC').trim().toUpperCase();
// 0000と0001で始まると乱数が止まる
export const valid = s => /^[0-9A-F]{6}$/.test(s) && parseInt(s.slice(0, 4), 16) > 1;

// T J Z O S L I の内部番号
const SPAWN_ID = [0x02, 0x07, 0x08, 0x0A, 0x0B, 0x0E, 0x12];

export function seeded(seed) {
  const n = parseInt(seed, 16);
  return { reg: n >> 8, count: n & 255, step: ((n >> 4 & 15) || 16) + 3, last: 0 };
}

// 3バイト目の上位桁を0にしないと、TetrisGYMのv4とv5以降の両方で同じ順番になる
export function randomSeed() {
  const hex = (n, d) => n.toString(16).toUpperCase().padStart(d, '0');
  return hex(2 + Math.floor(Math.random() * 65534), 4) + hex(16 + Math.floor(Math.random() * 240), 2);
}

// 次のブロックの番号(rules.js の SHAPES の並び)を返す。q は seeded() の結果で、呼ぶたびに進む
export function deal(q) {
  const next = () => { q.reg = ((q.reg >> 9 ^ q.reg >> 1) & 1) << 15 | q.reg >> 1; }; // 16ビットLFSR
  for (let i = 0; i < q.step; i++) next();
  q.count = q.count + 1 & 255;
  let t = (q.reg >> 8) + q.count & 7;
  if (t === 7 || SPAWN_ID[t] === q.last) { // 直前と同じなら一度だけ引き直す
    next();
    t = ((q.reg >> 8 & 7) + q.last) % 7;
  }
  q.last = SPAWN_ID[t];
  return t;
}
