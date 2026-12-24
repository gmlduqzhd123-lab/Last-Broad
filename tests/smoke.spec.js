// 두 에피소드가 열리고, 첫 장면이 진행되고, 화면이 가로로 넘치지 않는지 확인한다.
import { test, expect } from '@playwright/test';
import { act } from './play.js';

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

test('1화: 첫 화면에서 무슨 일인지 알려 주고, 사고 방송을 들은 뒤 12:32로 돌아가 조사를 시작한다', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./');
  // 무슨 일이 났고 내가 누구이며 무엇을 알아내야 하는지가 스크롤 없이 보인다
  const role = page.locator('#first-broadcast [data-t="firstBroadcastRole"]');
  await expect(role).toBeInViewport({ ratio: 1 });
  for (const words of ['12:36', '정답이 먼저', '너는 방송 당번', '누가, 왜']) await expect(role).toContainText(words);

  // 사고 방송을 들으면 되감기 규칙이 나온다
  await page.locator('#first-broadcast-action').click();
  const tape = page.locator('#first-broadcast-tape');
  await expect(tape).toBeVisible();
  await expect(tape).toContainText('나는 그런 말을 한 적이 없는데?');
  await expect(tape.locator('p').last()).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#first-broadcast [data-t="firstBroadcastRule"]')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#first-broadcast-action')).toBeInViewport({ ratio: 1 });
  await expectNoHorizontalOverflow(page);
  await page.locator('#first-broadcast-action').click();

  await expect(page.locator('#game')).toBeVisible();
  await expect(page.locator('#mission')).toHaveText('12:36에 정답 대신 문제가 나가게 하자');
  await expect(page.locator('#clock')).toHaveText('12:32');
  // 가로로 든 휴대폰에서도 첫 행동이 스크롤 없이 보여야 한다
  await expect(page.locator('[data-action="mute"]')).toBeInViewport({ ratio: 1 });
  // 어디를 볼지는 스스로 고른다. 추천 버튼이 없어야 한다
  await expect(page.locator('.action[data-primary="true"]:visible')).toHaveCount(0);

  // 한 곳을 살펴보면 시계가 1분 가고, 다시 보는 데는 시간이 들지 않는다
  await act(page, 'mute');
  await expect(page.locator('#clock')).toHaveText('12:33');
  await act(page, 'mute');
  await expect(page.locator('#clock')).toHaveText('12:33');

  // 수첩이 열리고 닫힌다
  await page.locator('#journal-open').click();
  await expect(page.locator('#journal')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#journal')).toBeHidden();
  await expectNoHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test('2화: 공지를 확인하고 체육관으로 방송하면 두 반이 같은 장소로 간다', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await page.goto('./episode-2.html');
  await expect(page.locator('#field-time')).toHaveText('08:32');

  // 두 반의 말 → 칠판 → 08:35 공지를 직접 골라 살펴본다. 고르는 동안에는 추천 버튼이 없다
  const send = page.locator('#field-send');
  const field = (id) => page.locator(`[data-field-action="${id}"]:visible`).first();
  const story = page.locator('#field-story');
  const clockBottom = () => page.locator('.field-clock').evaluate((clock) => clock.getBoundingClientRect().bottom);
  await field('rooms').click();
  await expect(page.locator('#field-discovery')).toContainText('어제 16:20');
  for (const step of ['board', 'wait', 'notice']) {
    await expect(page.locator('main .primary:visible')).toHaveCount(0);
    await field(step).click();
    // 방금 알아낸 글이 위쪽 시계에 가리지 않는다
    await expect(story).toBeInViewport({ ratio: 1 });
    if (isMobile) expect((await story.boundingBox()).y).toBeGreaterThanOrEqual(await clockBottom() - 1);
  }
  await field('send').click();
  await expect(send).toBeVisible();

  // 칠판 장소표와 선생님의 08:35 최종 공지를 함께 근거로 체육관을 방송한다
  // 근거가 미리 골라져 있거나, 보내기 전에 맞고 틀림이 보이면 안 된다
  await expect(page.locator('#field-reference')).toHaveValue('');
  await expect(page.locator('#field-send-go')).toBeDisabled();
  await page.locator('#field-reference').selectOption('official');
  await page.locator('input[name="field-venue"][value="yard"]').check();
  await expect(page.locator('#field-send-message')).toBeEmpty();
  await page.locator('input[name="field-venue"][value="gym"]').check();
  await expect(page.locator('#field-send-message')).toBeEmpty();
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
  const title = await page.locator('#field-result-title').boundingBox();
  if (isMobile) expect(title.y).toBeGreaterThanOrEqual(await clockBottom() - 1);
  // 헷갈리게 한 것이 어제 녹음이었다는 사실이 결과 화면에 나온다
  await expect(page.locator('#field-result-cause')).toContainText('어제');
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
