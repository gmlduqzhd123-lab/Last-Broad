// 1화를 실제로 눌러 진행하는 도우미. 조사 단계에는 추천 버튼이 없으므로 살펴볼 곳을 차례로 고른다.
import { expect } from '@playwright/test';

export const PLACES = ['mute', 'schedule', 'hallVisit', 'practice'];

export async function visible(page, selector) {
  const match = page.locator(selector).filter({ visible: true }).first();
  return (await match.count()) ? match : null;
}

export const act = (page, id) => page.locator(`[data-action="${id}"]:visible`).first().click();
export const investigating = (page) => page.evaluate(() => document.body.dataset.investigating === 'true');

export async function startEpisodeOne(page, path = './') {
  await page.goto(path);
  await page.locator('#first-broadcast-action').click();
  await expect(page.locator('#first-broadcast-scene')).toHaveAttribute('data-held', 'true');
  await page.locator('#first-broadcast-action').click();
  await expect(page.locator('#clock')).toHaveText('12:32');
}

export async function matchSound(page, id) {
  await page.locator(`[data-archive-listen="${id}"]`).click();
  await page.locator(`[data-archive="${id}"]`).click();
}

// 조사 화면에서 다음 한 번: 안 본 곳 → 소리 맞추기 → 원인 고르기 → 12:24 파일 틀기
async function investigateStep(page) {
  if (await visible(page, '[data-action="air-noon"]')) return act(page, 'air-noon');
  if (await visible(page, '[data-action="caseBack"]')) {
    // 단서가 모자라면 다른 원인이라도 시험하거나 지켜본 뒤 다시 돌아온다
    const theory = await visible(page, ['theory-file', 'theory-mic', 'theory-door', 'watch'].map((id) => `[data-action="${id}"]:enabled`).join(','));
    return theory ? (await visible(page, '[data-action="theory-file"]:enabled') ?? theory).click() : act(page, 'caseBack');
  }
  if (await visible(page, '[data-archive-listen="morning"]') && !(await page.locator('li[data-matched="true"]').count())) return matchSound(page, 'morning');
  const { compared } = await page.evaluate(() => JSON.parse(localStorage.getItem('hallyeo-fm-quiz-final-v1')));
  for (const id of ['practice', 'schedule', 'mute', 'hallVisit']) {
    const place = await visible(page, `[data-action="${id}"]:enabled`);
    if (place && ((await place.getAttribute('data-seen')) !== 'true' || (id === 'practice' && !compared))) return place.click();
  }
  return act(page, 'think');
}

// 다음에 누를 버튼. 없으면 null (두 교실이 문제를 푸는 중처럼 시간이 흐르는 장면)
async function nextTarget(page) {
  const dialog = await page.evaluate(() => document.querySelector('dialog[open]')?.id ?? '');
  if (dialog) return (await visible(page, `#${dialog} .primary:enabled`)) ?? visible(page, `#${dialog} button:enabled`);
  // 결승 문제는 ③ 풍향계, 예비 문제는 ① 고체가 정답
  for (const selector of ['#answer-list button:has-text("풍향계")', '#answer-list button:has-text("고체")',
    '#first-broadcast-action', '.action[data-primary="true"]:enabled', '#ending-skip', 'main button.primary:enabled']) {
    const found = await visible(page, selector);
    if (found) return found;
  }
  return null;
}

export async function playUntilEnding(page, title = '') {
  const ending = page.locator('#ending:not([hidden]) #ending-title');
  for (let step = 0; step < 90; step++) {
    // 결말 제목이 보여도 예비 문제 풀이와 발표 장면이 남아 있을 수 있어, 결말이 기록된 뒤에 멈춘다
    const recorded = await page.evaluate(() => {
      const { run, unlocked } = JSON.parse(localStorage.getItem('hallyeo-fm-quiz-final-v1')) ?? {};
      return Boolean(run?.outcome) && unlocked.includes(run.outcome);
    });
    if (recorded && (await ending.count()) && (await ending.textContent()).includes(title) && !(await visible(page, '#ending-skip'))) return;
    if (await investigating(page)) await investigateStep(page);
    else {
      const target = await nextTarget(page);
      if (target) await target.click();
      else await page.waitForTimeout(300);
    }
  }
  throw new Error(`결말 '${title}'에 닿지 못했어요`);
}
