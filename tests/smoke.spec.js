// 두 에피소드가 열리고, 첫 장면이 진행되고, 화면이 가로로 넘치지 않는지 확인한다.
import { test, expect } from '@playwright/test';

const PAGES = [
  { name: '1화', path: './' },
  { name: '2화', path: './episode-2.html' },
];

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('response', (response) => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
  return errors;
}

async function expectNoHorizontalOverflow(page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, '가로 스크롤이 생기면 안 돼요').toBeLessThanOrEqual(0);
}

for (const { name, path } of PAGES) {
  for (const lang of ['ko', 'en']) {
    test(`${name} ${lang}: 오류 없이 열리고 첫 행동을 누를 수 있다`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto(path + (lang === 'en' ? '?lang=en' : ''));
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      const primary = page.locator('button.primary:visible').first();
      await expect(primary).toBeVisible();
      await expect(primary).toBeInViewport();
      await expectNoHorizontalOverflow(page);
      expect(errors).toEqual([]);
    });
  }
}

test('1화: 첫 방송을 멈추고 8분 되감으면 결승 준비 화면이 열린다', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./');
  await expect(page.locator('#first-broadcast')).toBeVisible();
  await page.locator('#first-broadcast-action').click();
  await page.locator('#first-broadcast-action').click();
  await expect(page.locator('#game')).toBeVisible();
  await expect(page.locator('#mission')).not.toBeEmpty();
  await expect(page.locator('#clock')).toHaveText('12:32');
  // 가로로 든 휴대폰에서도 첫 행동이 스크롤 없이 보여야 한다
  await expect(page.locator('.action[data-primary="true"]:visible').first()).toBeInViewport();

  // 첫 행동(마이크 끄기)을 하면 시계가 1분 간다
  await page.locator('.action[data-primary="true"]:visible').first().click();
  await expect(page.locator('#clock')).toHaveText('12:33');

  // 수첩이 열리고 닫힌다
  await page.locator('#journal-open').click();
  await expect(page.locator('#journal')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#journal')).toBeHidden();
  await expectNoHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test('2화: 공지를 확인하고 체육관으로 방송하면 두 반이 같은 장소로 간다', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./episode-2.html');
  await expect(page.locator('#field-time')).toHaveText('08:32');

  // 추천 행동을 따라가다 방송 창이 열리면 멈춘다
  const send = page.locator('#field-send');
  for (let step = 0; step < 10 && !(await send.isVisible()); step++) {
    const dialogPrimary = page.locator('dialog[open] .primary:visible').first();
    const next = (await dialogPrimary.count()) ? dialogPrimary : page.locator('main .primary:visible').first();
    await next.click();
  }
  await expect(send).toBeVisible();

  // 칠판 장소표와 선생님의 08:35 최종 공지를 함께 근거로 체육관을 방송한다
  await page.locator('#field-reference').selectOption('official');
  await page.locator('input[name="field-venue"][value="gym"]').check();
  await expect(page.locator('#field-send-risk')).toBeHidden();
  await page.locator('#field-send-go').click();

  // 출발 시각까지 기다리면 결과가 나온다
  const result = page.locator('#field-result');
  for (let step = 0; step < 6 && !(await result.isVisible()); step++) {
    await page.locator('main .primary:visible').first().click();
  }
  await expect(page.locator('#field-result')).toBeVisible();
  await expect(page.locator('#field-result-title')).not.toBeEmpty();
  await expect(page.locator('#field-result')).toContainText('체육관으로 함께');
  await expectNoHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test('QR: 위쪽 줄 QR은 모든 화면에서 보이고, 휴대폰은 메뉴 안에도 있다', async ({ page, isMobile }) => {
  await page.goto('./');
  const topQr = page.locator('.tools > [data-qr]');
  await expect(topQr).toBeVisible();
  await topQr.click();
  await expect(page.locator('.yq-back')).toBeVisible();
  if (isMobile) {
    await page.keyboard.press('Escape');
    await expect(page.locator('.yq-back')).toBeHidden();
    await page.locator('#menu summary').click();
    await page.locator('.menu-qr').click();
    await expect(page.locator('.yq-back')).toBeVisible();
  }
});
