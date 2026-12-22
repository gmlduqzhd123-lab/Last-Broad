// 실수와 고장 상황: 두 번 탭, 망가진 저장 기록, 저장 공간 부족, 공용 기기 초기화, 메뉴, 전자칠판 전체 화면
import { test, expect } from '@playwright/test';

const EP1_KEY = 'hallyeo-fm-quiz-final-v1';
const EP2_KEY = 'hallyeo-fm-field-day-v1';

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  return errors;
}

async function startEpisodeOne(page) {
  await page.goto('./');
  await page.locator('#first-broadcast-action').click();
  await expect(page.locator('#first-broadcast-scene')).toHaveAttribute('data-held', 'true');
  await page.locator('#first-broadcast-action').click();
  await expect(page.locator('#clock')).toHaveText('12:32');
}

test('1화: 행동 버튼을 빠르게 두 번 눌러도 한 단계만 진행된다', async ({ page }, testInfo) => {
  const errors = watchErrors(page);
  await startEpisodeOne(page);
  const expected = ['12:33', '12:34', '12:35'];
  for (const clock of expected) {
    const button = page.locator('.action[data-primary="true"]:visible').first();
    await expect(button).toBeVisible();
    // 새 버튼이 눌릴 수 있게 된 뒤, 사람이 두 번 탭하듯 같은 자리를 0.1초 간격으로 누른다
    await button.click({ trial: true });
    const box = await button.boundingBox();
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    if (testInfo.project.use.hasTouch) {
      await page.touchscreen.tap(x, y);
      await page.waitForTimeout(100);
      await page.touchscreen.tap(x, y);
    } else {
      await page.mouse.click(x, y);
      await page.waitForTimeout(100);
      await page.mouse.click(x, y);
    }
    await expect(page.locator('#clock')).toHaveText(clock);
    await page.waitForTimeout(400);
    await expect(page.locator('#clock'), '두 번째 탭이 다음 행동을 누르면 안 돼요').toHaveText(clock);
    if (await page.locator('dialog[open]').count()) await page.keyboard.press('Escape');
  }
  expect(errors).toEqual([]);
});

const BROKEN_SAVES = ['{망가진', '"글자"', '[]', 'null', JSON.stringify({ version: 2, loop: -5, known: 'x', run: { elapsed: 9999 } }),
  JSON.stringify({ version: 1, run: { elapsed: 3, room: 'studio', log: [{ minute: 'a' }] } })];

test('망가진 저장 기록이 있어도 두 화 모두 처음 화면으로 열린다', async ({ page }) => {
  const errors = watchErrors(page);
  for (const broken of BROKEN_SAVES) {
    await page.goto('./');
    await page.evaluate(([a, b, value]) => { localStorage.setItem(a, value); localStorage.setItem(b, value); }, [EP1_KEY, EP2_KEY, broken]);
    await page.reload();
    await expect(page.locator('button.primary:visible').first(), broken).toBeVisible();
    await page.goto('./episode-2.html');
    await expect(page.locator('#field-actions .primary:visible').first(), broken).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('저장 공간이 가득 차도 오류 없이 계속 진행된다', async ({ page }) => {
  const errors = watchErrors(page);
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new DOMException('가득 참', 'QuotaExceededError'); };
  });
  await startEpisodeOne(page);
  await page.locator('.action[data-primary="true"]:visible').first().click();
  await expect(page.locator('#clock')).toHaveText('12:33');
  await page.goto('./episode-2.html');
  await page.locator('#field-actions .primary:visible').first().click();
  await expect(page.locator('#field-time')).toHaveText('08:33');
  expect(errors).toEqual([]);
});

test('2화 메뉴: 처음부터 다시 하면 두 화의 기록이 지워지고, 취소하면 그대로다', async ({ page }) => {
  const errors = watchErrors(page);
  await startEpisodeOne(page);
  await page.goto('./episode-2.html');
  await page.locator('#field-actions .primary:visible').first().click();
  await expect(page.locator('#field-time')).toHaveText('08:33');

  await page.locator('#field-menu summary').click();
  await page.locator('#field-menu-reset').click();
  await expect(page.locator('#field-reset-dialog')).toBeVisible();
  await expect(page.locator('#field-reset-cancel')).toBeFocused();
  await page.locator('#field-reset-cancel').click();
  await expect(page.locator('#field-time')).toHaveText('08:33');

  await page.locator('#field-menu summary').click();
  await page.locator('#field-menu-reset').click();
  await page.locator('#field-reset-confirm').click();
  await expect(page.locator('#field-time')).toHaveText('08:32');
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key))?.run?.elapsed, EP2_KEY)).toBe(0);
  expect(await page.evaluate((key) => localStorage.getItem(key), EP1_KEY)).toBeNull();
  await page.goto('./');
  await expect(page.locator('#first-broadcast')).toBeVisible();
  expect(errors).toEqual([]);
});

test('뒤로 가기로 되살아난 화면이 저장 기록과 다르면 다시 연다', async ({ page }) => {
  await startEpisodeOne(page);
  await page.locator('.action[data-primary="true"]:visible').first().click();
  await expect(page.locator('#clock')).toHaveText('12:33');
  // 다른 화면에서 기록을 지운 뒤 브라우저가 이 화면을 캐시에서 그대로 되살린 상황
  await page.evaluate((key) => localStorage.removeItem(key), EP1_KEY);
  await Promise.all([
    page.waitForEvent('load'),
    page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))),
  ]);
  await expect(page.locator('#first-broadcast')).toBeVisible();
});

test('메뉴는 Esc나 바깥을 누르면 닫힌다', async ({ page }) => {
  for (const [path, menu] of [['./', '#menu'], ['./episode-2.html', '#field-menu']]) {
    await page.goto(path);
    await page.locator(menu + ' summary').click();
    await expect(page.locator(menu + ' .menu-items')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator(menu + ' .menu-items')).toBeHidden();
    await expect(page.locator(menu + ' summary')).toBeFocused();
    await page.locator(menu + ' summary').click();
    await page.locator('main').first().click({ position: { x: 5, y: 5 } });
    await expect(page.locator(menu + ' .menu-items')).toBeHidden();
  }
});

test.describe('전자칠판', () => {
  test.use({ viewport: { width: 1920, height: 1080 } });
  test('전체 화면에서는 화면이 커지고, 세로로 넘치지 않으며, 끝내면 원래대로 돌아온다', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', '큰 화면 한 번만 확인');
    for (const path of ['./', './episode-2.html']) {
      await page.goto(path);
      await page.locator('details.menu summary').click();
      await page.locator('[data-fullscreen]').click();
      await expect(page.locator('html')).toHaveAttribute('data-board', 'true');
      expect(Number(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--board-zoom')))).toBeGreaterThan(1.2);
      expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
      await page.evaluate(() => document.exitFullscreen());
      await expect(page.locator('html')).not.toHaveAttribute('data-board', 'true');
    }
  });
});

test('게임 도중 화면을 돌려도 진행이 그대로이고 다음 행동이 화면 안에 있다', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.use.hasTouch, '휴대폰·태블릿만');
  const errors = watchErrors(page);
  const { width, height } = page.viewportSize();
  await startEpisodeOne(page);
  await page.locator('.action[data-primary="true"]:visible').first().click();
  await expect(page.locator('#clock')).toHaveText('12:33');
  for (const size of [{ width: height, height: width }, { width, height }]) {
    await page.setViewportSize(size);
    await expect(page.locator('#clock')).toHaveText('12:33');
    await expect(page.locator('.action[data-primary="true"]:visible').first()).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
  await page.goto('./episode-2.html');
  await page.locator('#field-actions .primary:visible').first().click();
  await expect(page.locator('#field-time')).toHaveText('08:33');
  await page.setViewportSize({ width: height, height: width });
  await expect(page.locator('#field-time')).toHaveText('08:33');
  // 행동 뒤에는 교실 답신을 보는 버튼이 다음 행동이 된다
  await expect(page.locator('button.primary:visible').first()).toBeInViewport();
  expect(errors).toEqual([]);
});

test('배포 직후 브라우저에 남은 예전 HTML(메뉴 없음)과 새 스크립트가 만나도 2화가 열린다', async ({ page }) => {
  const errors = watchErrors(page);
  await page.route('**/episode-2.html', async (route) => {
    const response = await route.fetch();
    const html = (await response.text())
      .replace(/<details class="menu" id="field-menu">[\s\S]*?<\/details>/, '<button class="utility" id="field-language" type="button" lang="en">English</button>')
      .replace(/<dialog id="field-reset-dialog"[\s\S]*?<\/dialog>/, '');
    await route.fulfill({ response, body: html });
  });
  await page.goto('./episode-2.html');
  await expect(page.locator('#field-menu')).toHaveCount(0);
  await page.locator('#field-actions .primary:visible').first().click();
  await expect(page.locator('#field-time')).toHaveText('08:33');
  await page.locator('#field-language').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(errors).toEqual([]);
});

test('2화: 기다리라는 방송을 두 번 탭해도 교실 답신 단계로 건너뛰지 않는다', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.use.hasTouch, '휴대폰에서만 같은 자리에 다음 버튼이 나타난다');
  await page.goto('./episode-2.html');
  const button = page.locator('#field-actions .primary:visible').first();
  await button.click({ trial: true });
  const box = await button.boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(120);
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(300);
  const briefing = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).run.briefing, EP2_KEY);
  expect(briefing, '두 번째 탭이 교실 답신 보기를 누르면 안 돼요').toEqual({ kind: 'hold', beat: 'call' });
});
