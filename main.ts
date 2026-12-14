// Fastest Top-10 Word Frequency Sprint (Node, standard library only).
//
// Strategy, chosen by local benchmarks against a split/Map baseline:
// - Sample the first 4 KiB; if words are very long on average, native
//   split + Map counting beats a byte loop, so take that path.
// - Otherwise scan bytes once. Words of <=3 letters go to a direct
//   counter array indexed by their base-27 code. Words of 4..10 letters
//   go to an open-addressing hash table keyed by an exact base-27
//   lexicographic key (digits 1..26 padded with zeros to 10 places), so
//   key equality is word equality and numeric key order is lexicographic
//   order: hash collisions can never merge distinct words. Words longer
//   than 10 letters go to a Map keyed by the exact string.
// - Selection finds the 10th-largest count (native typed-array sort),
//   keeps every word above it, and keeps only the ten lexicographically
//   smallest words tied at it, with an O(1) reject against the current
//   tie maximum.
const fs = require('fs');
const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = fs.readdirSync(inDir).find((n) => n.endsWith('.in'));
const buf = fs.readFileSync(inDir + '/' + name);
const n = buf.length;
const outPath = outDir + '/' + name.slice(0, -3) + '.out';

let sampleLetters = 0, sampleWords = 0, inWord = false;
const sampleEnd = Math.min(n, 4096);
for (let i = 0; i < sampleEnd; i++) {
  const c = buf[i];
  if (c >= 97 && c <= 122) { sampleLetters++; if (!inWord) { sampleWords++; inWord = true; } }
  else inWord = false;
}
if (sampleWords > 0 && sampleLetters > sampleWords * 16) {
  const counts = new Map();
  for (const w of buf.toString('latin1').split(/[^a-z]+/)) {
    if (w) counts.set(w, (counts.get(w) || 0) + 1);
  }
  const top = [];
  for (const [w, c] of counts) {
    let i = top.length;
    if (i === 10) {
      const last = top[9];
      if (c < last[1] || (c === last[1] && w > last[0])) continue;
      i = 9;
    } else top.push(null);
    while (i > 0 && (top[i - 1][1] < c || (top[i - 1][1] === c && top[i - 1][0] > w))) {
      top[i] = top[i - 1]; i--;
    }
    top[i] = [w, c];
  }
  let out = '';
  for (const [w, c] of top) out += w + ' ' + c + '\n';
  fs.writeFileSync(outPath, out);
} else {
  const POW27 = [1,27,729,19683,531441,14348907,387420489,10460353203,282429536481,7625597484987,205891132094649];
  let cap = 1024;
  while (cap * 8 < n && cap < 262144) cap *= 2;
  let mask = cap - 1;
  let shift = 32 - Math.log2(cap);
  let keys = new Float64Array(cap);
  let cnts = new Int32Array(cap);
  let occupied = new Int32Array(cap);
  let distinct = 0;
  const direct = new Int32Array(19683);
  const directOcc = [];
  const longMap = new Map();

  function grow() {
    const oldKeys = keys, oldCnts = cnts, oldOcc = occupied, oldDistinct = distinct;
    cap *= 2; mask = cap - 1; shift = 32 - Math.log2(cap);
    keys = new Float64Array(cap); cnts = new Int32Array(cap); occupied = new Int32Array(cap);
    for (let j = 0; j < oldDistinct; j++) {
      const s = oldOcc[j]; const key = oldKeys[s];
      const h = Math.imul((key | 0) ^ ((key / 4294967296) | 0), 2654435761);
      let idx = h >>> shift;
      while (keys[idx] !== 0) idx = (idx + 1) & mask;
      keys[idx] = key; cnts[idx] = oldCnts[s]; occupied[j] = idx;
    }
  }

  let i = 0;
  while (i < n) {
    let c = buf[i];
    if (c < 97 || c > 122) { i++; continue; }
    const start = i;
    let code = 0, len = 0;
    while (i < n) {
      c = buf[i];
      if (c < 97 || c > 122) break;
      code = code * 27 + (c - 96);
      len++; i++;
      if (len === 10) break;
    }
    if (i < n && buf[i] >= 97 && buf[i] <= 122) {
      do { i++; } while (i < n && buf[i] >= 97 && buf[i] <= 122);
      const w = buf.toString('latin1', start, i);
      longMap.set(w, (longMap.get(w) || 0) + 1);
    } else if (len <= 3) {
      if (direct[code] === 0) directOcc.push(code);
      direct[code]++;
    } else {
      const key = code * POW27[10 - len];
      const h = Math.imul((key | 0) ^ ((key / 4294967296) | 0), 2654435761);
      let idx = h >>> shift;
      while (true) {
        const k = keys[idx];
        if (k === key) { cnts[idx]++; break; }
        if (k === 0) {
          keys[idx] = key; cnts[idx] = 1; occupied[distinct++] = idx;
          if (distinct * 10 > cap * 7) grow();
          break;
        }
        idx = (idx + 1) & mask;
      }
    }
  }

  const totalDistinct = distinct + directOcc.length + longMap.size;
  let threshold = 0;
  if (totalDistinct > 0) {
    const all = new Int32Array(totalDistinct);
    let j = 0;
    for (; j < distinct; j++) all[j] = cnts[occupied[j]];
    for (const code of directOcc) all[j++] = direct[code];
    for (const c of longMap.values()) all[j++] = c;
    all.sort();
    threshold = all[totalDistinct - Math.min(10, totalDistinct)];
  }

  function decode(key) {
    let x = key;
    while (x % 27 === 0) x /= 27;
    let s = '';
    while (x > 0) { const d = x % 27; s = String.fromCharCode(96 + d) + s; x = (x - d) / 27; }
    return s;
  }

  const pool = [];
  const tieKeys = [];
  let tieMaxKey = Infinity, tieMaxIdx = -1;
  function considerKey(key, c) {
    if (c > threshold) pool.push([decode(key), c]);
    else if (c === threshold) {
      if (tieKeys.length < 10) {
        tieKeys.push(key);
        if (tieMaxIdx < 0 || key > tieMaxKey) { tieMaxKey = key; tieMaxIdx = tieKeys.length - 1; }
      } else if (key < tieMaxKey) {
        tieKeys[tieMaxIdx] = key;
        tieMaxKey = tieKeys[0]; tieMaxIdx = 0;
        for (let t = 1; t < 10; t++) if (tieKeys[t] > tieMaxKey) { tieMaxKey = tieKeys[t]; tieMaxIdx = t; }
      }
    }
  }
  for (let j = 0; j < distinct; j++) {
    const s = occupied[j];
    const c = cnts[s];
    if (c > threshold) pool.push([decode(keys[s]), c]);
    else if (c === threshold) {
      const key = keys[s];
      if (tieKeys.length < 10) {
        tieKeys.push(key);
        if (tieMaxIdx < 0 || key > tieMaxKey) { tieMaxKey = key; tieMaxIdx = tieKeys.length - 1; }
      } else if (key < tieMaxKey) {
        tieKeys[tieMaxIdx] = key;
        tieMaxKey = tieKeys[0]; tieMaxIdx = 0;
        for (let t = 1; t < 10; t++) if (tieKeys[t] > tieMaxKey) { tieMaxKey = tieKeys[t]; tieMaxIdx = t; }
      }
    }
  }
  for (const code of directOcc) {
    const len = code < 27 ? 1 : code < 729 ? 2 : 3;
    considerKey(code * POW27[10 - len], direct[code]);
  }
  for (const key of tieKeys) pool.push([decode(key), threshold]);

  const tieLong = [];
  let tieMaxWord = null, tieMaxWordIdx = -1;
  for (const [w, c] of longMap) {
    if (c > threshold) pool.push([w, c]);
    else if (c === threshold) {
      if (tieLong.length < 10) {
        tieLong.push(w);
        if (tieMaxWord === null || w > tieMaxWord) { tieMaxWord = w; tieMaxWordIdx = tieLong.length - 1; }
      } else if (w < tieMaxWord) {
        tieLong[tieMaxWordIdx] = w;
        tieMaxWord = tieLong[0]; tieMaxWordIdx = 0;
        for (let t = 1; t < 10; t++) if (tieLong[t] > tieMaxWord) { tieMaxWord = tieLong[t]; tieMaxWordIdx = t; }
      }
    }
  }
  for (const w of tieLong) pool.push([w, threshold]);

  pool.sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  let out = '';
  for (let j = 0; j < Math.min(10, pool.length); j++) out += pool[j][0] + ' ' + pool[j][1] + '\n';
  fs.writeFileSync(outPath, out);
}
