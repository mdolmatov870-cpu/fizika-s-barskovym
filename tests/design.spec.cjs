const { test, expect } = require('@playwright/test');

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test(`homepage and navigation at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#academy-entry #ba-launch')).toBeVisible();
    await expect(page.locator('#extras-entry #bp-launch')).toBeVisible();
    await expect(page.locator('#pro-entry .pro-launch')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Физика в движении/ })).toBeVisible();
    const length = page.locator('#string-length');
    await length.focus();
    await length.press('Home');
    await expect(page.locator('#period-label')).toHaveText('1,00 с');
    await length.press('End');
    await expect(page.locator('#period-label')).toHaveText('2,46 с');
    expect(await page.locator('[data-view="teacher"]').count()).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `test-results/home-${viewport.width}.png`, fullPage: true });
    await page.locator('#academy-entry #ba-launch').click();
    await page.locator('#ba-tabs button[data-t="lab"]').click();
    await expect(page.locator('#circuitout')).toContainText('1.20 А');
    await page.locator('#ba-close').click();
    await page.locator('#pro-entry .pro-launch').click();
    await page.locator('.pro-tabs button[data-t="account"]').click();
    await expect(page.locator('#pro-auth-email')).toBeVisible();
    expect(errors).toEqual([]);
  });
}
