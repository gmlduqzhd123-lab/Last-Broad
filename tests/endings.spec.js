// 1화를 실제로 끝까지 진행해 세 결말을 모두 보고, '처음부터 다시'로 기록이 지워지는지 확인한다.
// 각 화면에서 추천 행동을 누르고, 수첩에서는 사고 녹음과 연습 원본을 비교하고, 채점에서는 정답을 고른다.
import { test, expect } from '@playwright/test';

test.skip(({ isMobile }) => isMobile, '긴 진행은 큰 화면에서 한 번만 확인해요');
test.setTimeout(240_000);

async function visible(page, selector) {
  const match = page.locator(selector).filter({ visible: true }).first();
  return (await match.count()) ? match : null;
}

// 다음에 누를 버튼을 고른다. 없으면 null (두 교실이 푸는 중처럼 시간이 흐르는 장면)
async function nextTarget(page) {
  const dialog = await page.evaluate(() => document.querySelector('dialog[open]')?.id ?? '');
  if (dialog === 'journal') {
    for (const id of ['leak', 'practice']) {
      const add = await visible(page, `[data-recording="${id}"]`);
      if (add && (await add.getAttribute('aria-pressed')) !== 'true') return add;
    }
    const file = await visible(page, '#source-choice [data-source="file"]');
    if (file && (await file.getAttribute('aria-pressed')) !== 'true') return file;
    for (const selector of ['#connect:enabled', '#journal-swap', '#journal-compare-actions .primary:enabled', '#journal-rewind', '#journal .primary:enabled', '#journal-close']) {
      const found = await visible(page, selector);
      if (found) return found;
    }
    return null;
  }
  if (dialog) return (await visible(page, `#${dialog} .primary:enabled`)) ?? visible(page, `#${dialog} button:enabled`);
  if (await visible(page, '#answer-list button')) {
    // 결승 문제는 ③ 풍향계, 예비 문제는 ① 고체가 정답
    return (await visible(page, '#answer-list button:has-text("풍향계")'))
      ?? (await visible(page, '#answer-list button:has-text("고체")'))
      ?? visible(page, '#answer-list button');
  }
  for (const selector of ['#first-broadcast-action', '.action[data-primary="true"]:enabled', '#ending-routes button', 'main button.primary:enabled']) {
    const found = await visible(page, selector);
    if (found) return found;
  }
  return null;
}

// 대화창을 닫은 직후에는 메뉴가 뒤늦게 닫힐 수 있어, 항목이 보일 때까지 다시 연다
async function openMenu(page) {
  await expect(async () => {
    if (!(await page.locator('#menu').evaluate((menu) => menu.open))) await page.locator('#menu summary').click();
    await expect(page.locator('#replay-intro')).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 5_000 });
}

async function playUntilEnding(page, title) {
  const ending = page.locator('#ending:not([hidden]) #ending-title');
  for (let step = 0; step < 80; step++) {
    if ((await ending.count()) && (await ending.textContent()).includes(title)) return;
    const target = await nextTarget(page);
    if (target) await target.click();
    else await page.waitForTimeout(500);
  }
  throw new Error(`결말 '${title}'에 닿지 못했어요`);
}

test('1화: 세 결말을 모두 볼 수 있고, 처음부터 다시 하면 기록이 지워진다', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('./');

  await playUntilEnding(page, '방송 정상');
  await expect(page.locator('#loop')).toHaveText('1회차');
  await (await visible(page, '#ending-routes button')).click();
  await playUntilEnding(page, '마지막 한 문제');
  await expect(page.locator('#loop')).toHaveText('2회차');
  await (await visible(page, '#ending-routes button')).click();
  await playUntilEnding(page, '결과 발표 보류');
  await expect(page.locator('#loop')).toHaveText('3회차');
  // 마지막 결말 뒤 12:41 후일담이 열려 있으면 닫는다
  if (await page.locator('#epilogue').evaluate((dialog) => dialog.open)) await page.locator('#epilogue-close').click();
  await expect(page.locator('dialog[open]')).toHaveCount(0);

  // 결말 기록에 세 결말이 모두 남는다
  await openMenu(page);
  await page.locator('#menu-ending-records').click();
  await expect(page.locator('#ending-records-list > *')).toHaveCount(3);
  await page.keyboard.press('Escape');

  // 처음부터 다시: 취소하면 그대로, 확인하면 첫 방송 화면으로
  await openMenu(page);
  await page.locator('#menu-reset').click();
  await page.locator('#reset-cancel').click();
  await expect(page.locator('#loop')).toHaveText('3회차');
  await openMenu(page);
  await page.locator('#menu-reset').click();
  await page.locator('#reset-confirm').click();
  await expect(page.locator('#first-broadcast')).toBeVisible();
  await openMenu(page);
  await expect(page.locator('#menu-ending-records')).toBeHidden();
  expect(await page.evaluate(() => [localStorage.getItem('hallyeo-fm-field-day-v1'), JSON.parse(localStorage.getItem('hallyeo-fm-quiz-final-v1') ?? '{}').unlocked ?? []]))
    .toEqual([null, []]);
  expect(errors).toEqual([]);
});
