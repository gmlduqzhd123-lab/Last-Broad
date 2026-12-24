// 지난 버전(v48)에서 실제로 저장된 기록과 브라우저에 남은 예전 HTML로도 1화가 이어지는지 확인한다.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { act, investigating, playUntilEnding } from './play.js';

const KEY = 'hallyeo-fm-quiz-final-v1';
const fixture = (name) => readFileSync(new URL('./fixtures/' + name, import.meta.url), 'utf8');
const SAVES = JSON.parse(fixture('old-saves.json'));

test.use({ actionTimeout: 6_000 });
test.skip(({ isMobile }) => isMobile, '저장 기록은 화면 크기와 관계없어 한 번만 확인해요');

for (const [name, save] of Object.entries(SAVES)) {
  test(`예전 기록 이어 하기: ${name}`, async ({ page }) => {
    test.setTimeout(40_000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(([key, value]) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, value);
    }, [KEY, JSON.stringify(save)]);
    await page.goto('./');
    await expect(page.locator('#game')).toBeVisible();
    // 모은 단서와 회차가 그대로 남는다
    const read = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), KEY);
    if (await page.locator('#journal-open').isEnabled()) {
      await page.locator('#journal-open').click();
      await page.keyboard.press('Escape');
    }
    const loaded = await read();
    expect(loaded.loop).toBe(save.loop);
    expect(loaded.known).toEqual(expect.arrayContaining(save.known));
    if (save.run.outcome) expect(loaded.unlocked).toEqual(expect.arrayContaining(save.unlocked));
    // 막히지 않고 결말까지 간다
    await playUntilEnding(page);
    expect((await read()).unlocked.length).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });
}

test('브라우저에 남은 예전 HTML과 새 스크립트가 만나도 1화를 끝까지 할 수 있다', async ({ page }) => {
  test.setTimeout(60_000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route((url) => url.pathname === '/' || url.pathname.endsWith('/index.html'),
    (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body: fixture('index-v48.html') }));
  await page.goto('./');
  await page.locator('#first-broadcast-action').click();
  await page.locator('#first-broadcast-action').click();
  expect(await investigating(page)).toBe(true);
  await act(page, 'mute');
  await expect(page.locator('#clock')).toHaveText('12:33');
  await playUntilEnding(page, '방송 정상');
  await expect(page.locator('#case-report')).toBeVisible();
  expect(errors).toEqual([]);
});
