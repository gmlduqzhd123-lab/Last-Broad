#!/usr/bin/env node
// 캐시 버전을 한 번에 올린다: sw.js의 VERSION과 HTML의 ?v= 값을 같은 숫자로 맞춘다.
// 사용법: node tools/bump-version.mjs        → 1 올림
//         node tools/bump-version.mjs 50     → 50으로 지정
//         node tools/bump-version.mjs --check → 값이 모두 같은지만 확인 (CI용)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SW = 'sw.js';
const PAGES = ['index.html', 'episode-2.html', 'en/index.html'];
const read = (file) => readFileSync(join(root, file), 'utf8');

const current = Number(read(SW).match(/const VERSION = (\d+);/)?.[1]);
if (!current) throw new Error('sw.js에서 VERSION을 찾지 못했어요.');

const found = new Map();
for (const page of PAGES) {
  for (const [, value] of read(page).matchAll(/\?v=(\d+)/g)) found.set(page + ' ?v=' + value, Number(value));
}

if (process.argv[2] === '--check') {
  const wrong = [...found].filter(([, value]) => value !== current).map(([label]) => label);
  if (wrong.length) {
    console.error('sw.js VERSION ' + current + '와 다른 값: ' + wrong.join(', '));
    process.exit(1);
  }
  console.log('캐시 버전 ' + current + ' 일치');
  process.exit(0);
}

const next = process.argv[2] ? Number(process.argv[2]) : current + 1;
if (!Number.isInteger(next) || next <= 0) throw new Error('버전은 양의 정수여야 해요.');

writeFileSync(join(root, SW), read(SW).replace(/const VERSION = \d+;/, 'const VERSION = ' + next + ';'));
for (const page of PAGES) writeFileSync(join(root, page), read(page).replace(/\?v=\d+/g, '?v=' + next));
console.log('캐시 버전 ' + current + ' → ' + next);
