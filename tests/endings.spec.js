// 1화를 실제로 끝까지 진행한다: 틀린 생각을 시험하고, 원인을 찾아 막고, 사건 보고서를 쓰고, 다른 두 결말도 본다.
import { test, expect } from '@playwright/test';
import { act, matchSound, playUntilEnding, startEpisodeOne } from './play.js';

test.skip(({ isMobile }) => isMobile, '긴 진행은 큰 화면에서 한 번만 확인해요');
test.setTimeout(120_000);
test.use({ actionTimeout: 10_000 });

// 대화창을 닫은 직후에는 메뉴가 뒤늦게 닫힐 수 있어, 항목이 보일 때까지 다시 연다
async function openMenu(page) {
  await expect(async () => {
    if (!(await page.locator('#menu').evaluate((menu) => menu.open))) await page.locator('#menu summary').click();
    await expect(page.locator('#replay-intro')).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 5_000 });
}

// 틀린 생각은 12:36에 정답이 또 나가는 장면과 새 단서로 이어지고, 되감으면 단서가 남는다
async function leakThenRewind(page, words) {
  await expect(page.locator('#clock')).toHaveText('12:36');
  await expect(page.locator('#theory-result')).toContainText(words);
  await expect(page.locator('[data-action="rewindNow"]')).toBeInViewport({ ratio: 1 });
  await act(page, 'rewindNow');
  await expect(page.locator('#clock')).toHaveText('12:32');
}

test('1화: 틀린 생각을 시험하며 원인을 찾아 막으면 사건 보고서가 완성된다', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await startEpisodeOne(page);

  // 단서가 없으면 어떤 원인도 시험할 수 없다
  await act(page, 'think');
  for (const theory of ['mic', 'door', 'file']) await expect(page.locator(`[data-action="theory-${theory}"]`)).toBeDisabled();
  await act(page, 'caseBack');

  await act(page, 'mute');
  await act(page, 'think');
  await act(page, 'theory-mic');
  await leakThenRewind(page, '마이크는 꺼져 있었다');

  await act(page, 'hallVisit');
  await act(page, 'think');
  await act(page, 'theory-door');
  await leakThenRewind(page, '아무도 들어오지 않았다');

  await act(page, 'schedule');
  // 지우의 말(12:24)과 순서표(08:41)가 다르지만, 화면이 그 점을 짚어 주지는 않는다
  await expect(page.locator('#scene-line')).toContainText('12:24');
  await expect(page.locator('#case-detail')).toContainText('08:41');
  await act(page, 'practice');
  await matchSound(page, 'blank');
  await expect(page.locator('#case-detail')).toContainText('다른 소리다');
  await matchSound(page, 'morning');
  await expect(page.locator('#case-detail')).toContainText('똑같다!');
  await act(page, 'think');
  await act(page, 'theory-file');
  await act(page, 'air-morning');
  await leakThenRewind(page, '08:41 파일에서 정답이 나왔다');

  await act(page, 'think');
  // 시험해 본 생각은 다시 고를 수 없다
  await expect(page.locator('[data-action="theory-mic"]')).toBeDisabled();
  await act(page, 'theory-file');
  await expect(page.locator('[data-action="air-morning"]')).toBeDisabled();
  await act(page, 'air-noon');
  await playUntilEnding(page, '방송 정상');

  const report = page.locator('#case-report');
  await expect(report).toContainText('미안해');
  await report.getByRole('button', { name: /같이 들어 보자/ }).click();
  await report.getByRole('button', { name: '결승 최종 진짜 최종' }).click();
  await expect(report).toContainText('내일이면 또 헷갈릴걸?');
  await report.getByRole('button', { name: '1224_결승문제' }).click();
  await expect(report).toContainText('사건 보고서');
  await expect(report).toContainText('마이크가 켜져 있었다');
  await expect(report).toContainText('무엇이 더 공평할까?');
  // 새로 고쳐도 보고서가 그대로다
  await page.reload();
  await expect(report).toContainText('무엇이 더 공평할까?');
  expect(errors).toEqual([]);
});

test('1화: 수첩과 힌트는 소리를 맞추기 전에 원인을 알려 주지 않는다', async ({ page }) => {
  await startEpisodeOne(page);
  await act(page, 'mute');
  await act(page, 'think');
  await act(page, 'theory-mic');
  await leakThenRewind(page, '마이크는 꺼져 있었다');
  const journal = page.locator('#journal');
  const spoilers = /아침|연필|연습/;
  await page.locator('#journal-open').click();
  await expect(journal).toContainText('딱, 딱');
  await expect(journal).not.toContainText(spoilers);
  await page.keyboard.press('Escape');
  await act(page, 'practice');
  await page.locator('#journal-open').click();
  await expect(journal).not.toContainText(spoilers);
  await expect(page.locator('[data-recording-source="practice"], #journal-clues [data-clip="practice"]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  for (let press = 0; press < 3; press++) {
    await act(page, 'hint');
    await expect(page.locator('#case-hint')).toContainText('지우');
    await expect(page.locator('#case-hint')).not.toContainText(/아침|연필|연습|08:41|12:24/);
  }
  // 소리를 맞춘 뒤에는 그 녹음이 수첩에 이름을 달고 나온다
  await matchSound(page, 'morning');
  await page.locator('#journal-open').click();
  await expect(page.locator('[data-recording-source="practice"]')).toHaveCount(1);
});

test('1화: 원인을 모른 채 다른 결말을 고르다 되감으면 다시 조사할 수 있다', async ({ page }) => {
  await startEpisodeOne(page);
  await act(page, 'mute');
  await act(page, 'think');
  await act(page, 'theory-mic');
  await page.locator('#guided-other-actions summary').click();
  await act(page, 'hold');
  await playUntilEnding(page, '보류');
  await page.locator('#ending-routes button').filter({ hasText: '예비' }).click();
  await act(page, 'waitUntilLeak');
  await page.locator('#review').click();
  await page.locator('#review-rewind').click();
  await expect(page.locator('[data-action="schedule"]')).toBeVisible();
});

test('1화: 세 결말을 모두 볼 수 있고, 처음부터 다시 하면 기록이 지워진다', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await startEpisodeOne(page);
  await playUntilEnding(page, '방송 정상');
  await expect(page.locator('#loop')).toHaveText('1회차');
  const report = page.locator('#case-report');
  await report.getByRole('button').first().click();
  await report.getByRole('button', { name: '1224_결승문제' }).click();
  await page.locator('[data-talk-goal="backup"]').click();
  // 도중에 되감아도 고른 목표가 남는다
  await act(page, 'waitUntilLeak');
  await expect(page.locator('#clock')).toHaveText('12:36');
  await page.locator('#review').click();
  await page.locator('#review-rewind').click();
  await expect(page.locator('#loop')).toHaveText('3회차');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('hallyeo-fm-quiz-final-v1')).run.goal)).toBe('backup');
  await playUntilEnding(page, '마지막 한 문제');
  await page.locator('#ending-routes button').filter({ visible: true }).first().click();
  await playUntilEnding(page, '결과 발표 보류');
  await expect(page.locator('#loop')).toHaveText('4회차');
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
  await expect(page.locator('#loop')).toHaveText('4회차');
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
