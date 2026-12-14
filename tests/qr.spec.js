// QR 창의 그림을 실제로 해독해 아래에 적힌 주소와 같은지 확인한다.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const jsQR = readFileSync(createRequire(import.meta.url).resolve('jsqr/dist/jsQR.js'), 'utf8');

test.skip(({ isMobile }) => isMobile, '큰 화면에서 한 번만 확인해요');

for (const [name, path, expected] of [
  ['1화', './', 'https://gmlduqzhd123-lab.github.io/Last-Broad/'],
  ['2화', './episode-2.html', 'https://gmlduqzhd123-lab.github.io/Last-Broad/episode-2.html'],
]) {
  test(`${name}: QR 그림과 적힌 주소가 같다`, async ({ page }) => {
    await page.goto(path);
    await page.locator('.tools > [data-qr]').click();
    const dialog = page.locator('.yq-back');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.yq-url')).toHaveText(expected.replace(/^https:\/\//, ''));
    await page.addScriptTag({ content: jsQR });
    const decoded = await page.evaluate(async () => {
      const img = document.querySelector('.yq-qr');
      await img.decode();
      const size = 444, canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      const context = canvas.getContext('2d');
      context.fillStyle = '#fff';
      context.fillRect(0, 0, size, size);
      context.drawImage(img, 12, 12, 420, 420);
      return window.jsQR(context.getImageData(0, 0, size, size).data, size, size)?.data;
    });
    expect(decoded).toBe(expected);
  });
}
