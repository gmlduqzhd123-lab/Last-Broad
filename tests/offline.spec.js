// 서비스 워커가 설치되고, 미리 받을 파일이 모두 있고, 들어간 에피소드의 녹음만 받는지 확인한다.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

test.use({ serviceWorkers: 'allow' });
test.describe.configure({ mode: 'serial' });
test.skip(({ isMobile }) => isMobile, '한 화면 크기에서만 확인해도 충분해요');

// sw.js를 가짜 self로 실행해 목록을 그대로 꺼낸다
function swLists() {
  const self = { registration: { scope: 'http://localhost/' }, location: { origin: 'http://localhost' }, addEventListener() {} };
  return new Function('self', sw.replace("'use strict';", '') + '; return { SHELL, EPISODE_AUDIO };')(self);
}

test('미리 받는 파일이 모두 서버에 있다', async ({ request }) => {
  const { SHELL, EPISODE_AUDIO } = swLists();
  expect(EPISODE_AUDIO.school.length).toBeGreaterThan(0);
  expect(EPISODE_AUDIO.field.length).toBeGreaterThan(0);
  for (const path of [...SHELL, ...EPISODE_AUDIO.school, ...EPISODE_AUDIO.field]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
  }
});

test('1화에 들어가면 서비스 워커가 화면과 1화 녹음만 저장한다', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(async () => page.evaluate(async () => {
    const audio = await caches.open('last-broad-school-audio-1');
    const urls = (await audio.keys()).map((request) => request.url);
    return { school: urls.filter((url) => url.includes('/audio/school-')).length, field: urls.filter((url) => url.includes('/audio/field-')).length };
  }), { timeout: 20_000 }).toEqual({ school: swLists().EPISODE_AUDIO.school.length, field: 0 });
  const shell = await page.evaluate(async () => {
    const name = (await caches.keys()).find((key) => /^last-broad-school-v\d+$/.test(key));
    return name ? (await (await caches.open(name)).keys()).length : 0;
  });
  expect(shell).toBeGreaterThan(10);
});
