const { test, expect } = require('@playwright/test');
const origin = `http://127.0.0.1:${process.env.TEST_PORT || 4173}`;

test('карта и точное условие задачи 8 класса', async ({ page }) => {
  await page.goto(`${origin}/#learning-dashboard`);
  await expect(page.locator('.cover-person img')).toHaveAttribute('src', 'assets/barskov-photo.png');
  await expect(page.locator('#learning-dashboard .map-track')).toBeVisible();
  await page.locator('#learning-dashboard [data-grade="8"]').click();
  await page.locator('#learning-dashboard [data-screen="search"]').click();
  await page.locator('#map-search-input').fill('1.2');
  const task = page.locator('#map-search-results .map-search-result');
  await expect(task).toHaveCount(1);
  await expect(task).toContainText('железный котелок');
  await expect(task.locator('details.problem-source')).toHaveAttribute('open', '');
  await expect(task.locator('details.problem-source img')).toHaveAttribute('src', 'grade8/pages/005-R.webp');
  await page.locator('#map-search-input').fill('1.1');
  await expect(task).toHaveCount(1);
  await expect(task).toContainText('3 л воды');
  await expect(task.locator('.ocr-warning')).toHaveCount(0);
  await page.locator('#map-search-input').fill('1.30');
  await expect(task).toHaveCount(1);
  await expect(task.locator('details.problem-source img')).toHaveCount(2);
  await page.locator('#map-search-input').fill('1.39');
  await expect(task).toContainText('Q, Дж: 440; 195; 40');
  await page.locator('#map-search-input').fill('1.53');
  await expect(task.locator('details.problem-source img')).toHaveCount(2);
  await page.locator('#map-search-input').fill('1.78');
  await expect(task.locator('details.problem-source img')).toHaveAttribute('src', 'grade8/pages/013-L.webp');
  await expect(task.locator('.map-hint-step:not([hidden])')).toHaveCount(0);
  await task.locator('[data-show-hint]').click();
  await expect(task.locator('.map-hint-step:not([hidden])')).toHaveCount(1);
  await task.locator('[data-show-hint]').click();
  await expect(task.locator('.map-hint-step:not([hidden])')).toHaveCount(2);
  await page.locator('#map-search-input').fill('1.98');
  await expect(task.locator('details.problem-source img')).toHaveAttribute('src', 'grade8/pages/015-L.webp');
});

test('сомнительное условие 7 класса показывает скан', async ({ page }) => {
  await page.goto(`${origin}/#learning-dashboard`);
  await expect(page.locator('#learning-dashboard .map-track')).toBeVisible();
  await page.locator('#learning-dashboard [data-grade="7"]').click();
  await page.locator('#learning-dashboard [data-screen="search"]').click();
  await page.locator('#map-search-input').fill('2.10');
  const task = page.locator('#map-search-results .map-search-result');
  await expect(task).toHaveCount(1);
  await expect(task.locator('details.problem-source')).toHaveAttribute('open', '');
  await expect(task.locator('details.problem-source img')).toHaveAttribute('src', /problem-pages\/\d+\.webp/);
  await expect(task.locator('.map-hints')).toBeVisible();
});
