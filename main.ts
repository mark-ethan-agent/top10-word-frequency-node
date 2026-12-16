import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const inDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const fn = readdirSync(inDir)[0];
const s = readFileSync(join(inDir, fn), 'latin1');
const counts = new Map<string, number>();
let start = -1;
for (let i = 0; i <= s.length; i++) {
  const ch = i < s.length ? s.charCodeAt(i) : 0;
  if (ch >= 97 && ch <= 122) {
    if (start < 0) start = i;
  } else if (start >= 0) {
    const w = s.slice(start, i);
    counts.set(w, (counts.get(w) ?? 0) + 1);
    start = -1;
  }
}
function cmp(a: [string, number], b: [string, number]): number {
  return b[1] - a[1] || (a[0] < b[0] ? -1 : 1);
}
let top: [string, number][] = [];
for (const e of counts) {
  if (top.length < 10) {
    top.push(e);
    if (top.length === 10) top.sort(cmp);
  } else if (cmp(e, top[9]) < 0) {
    top[9] = e;
    top.sort(cmp);
  }
}
top.sort(cmp);
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, fn.slice(0, -2) + 'out'), top.map(([w, c]) => `${w} ${c}`).join('\n') + (top.length ? '\n' : ''));
