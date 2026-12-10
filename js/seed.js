// NES版の練習用ROMで広く使われているシードモード(SPS)と同じ抽選。シードは16進6桁
export const tidy = s => s.normalize('NFKC').trim().toUpperCase();
// 0000と0001で始まると乱数が止まる
export const valid = s => /^[0-9A-F]{6}$/.test(s) && parseInt(s.slice(0, 4), 16) > 1;

// T J Z O S L I の内部番号
const SPAWN_ID = [0x02, 0x07, 0x08, 0x0A, 0x0B, 0x0E, 0x12];

export function seeded(seed) {
  const n = parseInt(seed, 16);
  return { reg: n >> 8, count: n & 255, step: ((n >> 4 & 15) || 16) + 3, last: 0 };
}

// 3バイト目の上位桁を0にしないと、その練習用ROMの旧版(v4)と新版(v5以降)の両方で同じ順番になる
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

// モダンモードの抽選。7種類を1袋にして混ぜ、袋が空になったら次の袋を作る。同じシードなら同じ順番になる
export function bagged(seed) {
  let n = parseInt(seed, 16) >>> 0;
  n = Math.imul(n ^ n >>> 16, 0x45d9f3b) >>> 0; // シードの近い値でも順番がばらけるように混ぜる
  return { rng: n || 1, bag: [] };
}
// 0以上n未満の整数。32ビットのxorshiftで q.rng を進める
export function roll(q, n) {
  q.rng ^= q.rng << 13; q.rng ^= q.rng >>> 17; q.rng ^= q.rng << 5; q.rng >>>= 0;
  return q.rng % n;
}
export function pick(q) {
  if (!q.bag.length) {
    const b = [0, 1, 2, 3, 4, 5, 6];
    for (let i = 6; i > 0; i--) {
      const j = roll(q, i + 1);
      [b[i], b[j]] = [b[j], b[i]];
    }
    q.bag = b;
  }
  return q.bag.shift();
}
