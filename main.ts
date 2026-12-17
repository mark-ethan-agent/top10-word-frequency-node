import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const inDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const fn = readdirSync(inDir)[0];
const s = readFileSync(join(inDir, fn), 'latin1');

// Open-addressing hash table over word bytes. The hash only picks a bucket;
// candidates are always compared as whole words, so hash collisions (including
// engineered ones) cannot merge distinct words.
let cap = 1 << 17;
let mask = cap - 1;
let hashes = new Int32Array(cap);
let cnts = new Int32Array(cap);
let words: string[] = new Array(cap);
let used: number[] = [];

function grow() {
  const oldHashes = hashes, oldCnts = cnts, oldWords = words, oldUsed = used;
  cap <<= 2;
  mask = cap - 1;
  hashes = new Int32Array(cap);
  cnts = new Int32Array(cap);
  words = new Array(cap);
  used = [];
  for (const oi of oldUsed) {
    const h = oldHashes[oi];
    let idx = h & mask;
    while (cnts[idx] !== 0) idx = (idx + 1) & mask;
    hashes[idx] = h;
    cnts[idx] = oldCnts[oi];
    words[idx] = oldWords[oi];
    used.push(idx);
  }
}

const n = s.length;
let i = 0;
while (i < n) {
  let ch = s.charCodeAt(i);
  if (ch < 97 || ch > 122) { i++; continue; }
  const start = i;
  let h = 0;
  while (i < n) {
    ch = s.charCodeAt(i);
    if (ch < 97 || ch > 122) break;
    h = (Math.imul(h, 131) + ch) | 0;
    i++;
  }
  h = (h ^ (i - start)) | 0;
  let idx = h & mask;
  while (true) {
    if (cnts[idx] === 0) {
      hashes[idx] = h;
      words[idx] = s.slice(start, i);
      cnts[idx] = 1;
      used.push(idx);
      if (used.length * 10 > cap * 7) grow();
      break;
    }
    if (hashes[idx] === h && words[idx].length === i - start && words[idx] === s.slice(start, i)) {
      cnts[idx]++;
      break;
    }
    idx = (idx + 1) & mask;
  }
}

// Top 10 by count desc, then word asc, skipping candidates that cannot
// enter without comparing their word.
const tw = [], tc = [];
for (let u = 0; u < used.length; u++) {
  const idx = used[u], c = cnts[idx];
  if (tc.length === 10 && c < tc[9]) continue;
  const w = words[idx];
  if (tc.length === 10 && c === tc[9] && w.charCodeAt(0) > tw[9].charCodeAt(0)) continue;
  if (tc.length === 10) {
    if (c === tc[9] && w > tw[9]) continue;
    let p = 9;
    while (p > 0 && (tc[p - 1] < c || (tc[p - 1] === c && tw[p - 1] > w))) { tc[p] = tc[p - 1]; tw[p] = tw[p - 1]; p--; }
    tc[p] = c; tw[p] = w;
  } else {
    let p = tc.length;
    while (p > 0 && (tc[p - 1] < c || (tc[p - 1] === c && tw[p - 1] > w))) { tc[p] = tc[p - 1]; tw[p] = tw[p - 1]; p--; }
    tc[p] = c; tw[p] = w;
  }
}
let out = '';
for (let j = 0; j < tw.length; j++) out += tw[j] + ' ' + tc[j] + '\n';
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, fn.slice(0, -2) + 'out'), out);
