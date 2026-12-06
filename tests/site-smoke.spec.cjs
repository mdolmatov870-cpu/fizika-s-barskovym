const { test, expect } = require('@playwright/test');

async function openSite(page) {
  const pageErrors = [];
  const consoleErrors = [];
  const failedRequests = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('response', response => { if (/academy\\.js|extras\\.js/.test(response.url())) console.log('ASSET', response.status(), response.url()); });
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('requestfailed', request => failedRequests.push(request.url() + ': ' + request.failure()?.errorText));
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
  try {
    await expect(page.locator('#ba-launch')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#bp-launch')).toBeVisible();
  } catch (error) {
    const status = await page.locator('#status').textContent().catch(() => 'status element missing');
    throw new Error('Site loader failed. Status: ' + status + '. Page errors: ' + pageErrors.join(' | ') + '. Failed requests: ' + failedRequests.join(' | ') + '. Original: ' + error.message);
  }
  return [...pageErrors, ...consoleErrors];
}

test('academy: all tabs, diagrams, filters, simulations, lab, test and exam', async ({ page }) => {
  const errors = await openSite(page);
  await page.locator('#ba-launch').click();
  const tabs = ['sim', 'lab', 'models', 'formulas', 'adaptive', 'profile', 'summative', 'exam', 'bank', 'daily', 'errors'];
  for (const tab of tabs) {
    await page.locator('#ba-tabs button[data-t="' + tab + '"]').click();
    await expect(page.locator('#ba-content')).not.toBeEmpty();
  }

  await page.locator('#ba-tabs button[data-t="bank"]').click();
  console.log('ACADEMY_LAUNCHERS', await page.locator('#ba-launch').count(), 'SCRIPTS', await page.locator('script[src]').evaluateAll(nodes => nodes.map(n => n.src)));
  console.log('ACADEMY_FLAGS', await page.evaluate(() => ({ legacy: window.__barskovAcademy, current: window.__barskovAcademyV2 })));
  console.log('ACADEMY_FILE', await page.evaluate(async () => { const t = await (await fetch('/academy.js?v=64095bd')).text(); return { length: t.length, schoolRows: (t.match(/Школьные · базовый/g) || []).length, versioned: t.includes('__barskovAcademyV2') }; }));
  console.log('BANK_LEVEL_OPTIONS', await page.locator('#banklevel option').allTextContents());
  await page.locator('#banklevel').selectOption({ label: 'Школьные · базовый' });
  await expect(page.locator('#banklist')).toContainText('Показано 40 из 240 задач');
  await page.locator('#banklist details summary').first().click();
  await expect(page.locator('#banklist .physics-diagram svg').first()).toBeVisible();
  await page.locator('#banklevel').selectOption({ label: 'III · сложный' });
  await page.locator('#banktopic').selectOption({ label: 'Электричество' });
  const lampTask = page.locator('#banklist details').filter({ hasText: 'Электрическая лампа мощностью 60 Вт' });
  await lampTask.locator('summary').click();
  await expect(lampTask).toContainText('15 Вт');
  await expect(lampTask).toContainText('Сопротивление лампы считаем постоянным');

  await page.locator('#ba-tabs button[data-t="sim"]').click();
  await page.locator('#v0').evaluate(el => { el.value = '8'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await expect(page.locator('#simout')).toContainText('Скорость через');

  await page.locator('#ba-tabs button[data-t="lab"]').click();
  await page.locator('#voltage').evaluate(el => { el.value = '18'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await expect(page.locator('#circuitout')).toContainText('А');

  await page.locator('#ba-tabs button[data-t="formulas"]').click();
  await page.locator('#formula-search').fill('скорость');
  await expect(page.locator('#formula-list')).toContainText('Скорость');

  await page.locator('#ba-tabs button[data-t="summative"]').click();
  await page.locator('#sumstart').click();
  await expect(page.locator('#sumans')).toBeVisible();

  await page.locator('#ba-tabs button[data-t="exam"]').click();
  await page.locator('#examstart').click();
  await expect(page.locator('#exans')).toBeVisible();

  expect(errors).toEqual([]);
});

test('extras: all tabs and interactive controls', async ({ page }) => {
  const errors = await openSite(page);
  await page.locator('#bp-launch').click();
  const tabs = ['league', '3d', 'lab', 'battle', 'gen', 'oge', 'helper', 'daily', 'errors', 'map'];
  for (const tab of tabs) {
    await page.locator('#bp-tabs button[data-tab="' + tab + '"]').click();
    await expect(page.locator('#bp-content')).not.toBeEmpty();
  }

  await page.locator('#bp-tabs button[data-tab="lab"]').click();
  await page.locator('#lab-mode').selectOption({ label: 'Закон Ома' });
  await expect(page.locator('#lab-out')).toContainText('А');

  await page.locator('#bp-tabs button[data-tab="gen"]').click();
  await expect(page.locator('#gen-area .physics-diagram svg')).toBeVisible();
  await page.locator('#gen-new').click();
  await expect(page.locator('#gen-area .physics-diagram svg')).toBeVisible();

  for (const tab of ['battle', 'oge']) {
    await page.locator('#bp-tabs button[data-tab="' + tab + '"]').click();
    await page.locator('#' + (tab === 'battle' ? 'battle-start' : 'oge-start')).click();
    await expect(page.locator('#round-val')).toBeVisible();
    await page.locator('#round-val').fill('0');
    await page.locator('#round-check').click();
    await page.locator('#round-next').click();
  }

  await page.locator('#bp-tabs button[data-tab="helper"]').click();
  await page.locator('#help-q').fill('Как найти скорость?');
  await page.locator('#help-send').click();
  await expect(page.locator('#help-out')).toContainText('v=s/t');

  await page.locator('#bp-tabs button[data-tab="daily"]').click();
  await expect(page.locator('#dailyq-val')).toBeVisible();
  await page.locator('#dailyq-val').fill('0');
  await page.locator('#dailyq-check').click();
  await expect(page.locator('#dailyq-out')).toContainText('Разберём решение');

  expect(errors).toEqual([]);
});

test('mobile layout loads both launchers', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors = await openSite(page);
  await page.locator('#ba-launch').click();
  await expect(page.locator('#ba-panel')).toBeVisible();
  await page.locator('#ba-close').click();
  await page.locator('#bp-launch').click();
  await expect(page.locator('#bp-panel')).toBeVisible();
  expect(errors).toEqual([]);
});


test('adaptive practice, learner dashboard and retry mistakes', async ({ page }) => {
  const errors = await openSite(page);
  await page.locator('#ba-launch').click();
  await page.locator('#ba-tabs button[data-t="adaptive"]').click();
  await page.locator('#adaptive-start').click();
  await expect(page.locator('#adaptiveqans')).toBeVisible();
  await page.locator('#adaptiveqans').fill('0');
  await page.locator('#adaptiveqcheck').click();
  await expect(page.locator('#adaptive-next')).toBeVisible();
  await page.locator('#adaptive-next').click();
  await expect(page.locator('#adaptiveqans')).toBeVisible();
  await page.locator('#ba-tabs button[data-t="profile"]').click();
  await expect(page.locator('#ba-content')).toContainText('Личный учебный профиль');
  const savedMistakes = await page.evaluate(() => JSON.parse(localStorage.getItem('barskov_academy_v1')).mistakes.length);
  expect(savedMistakes).toBeGreaterThan(0);
  await page.reload();
  await expect(page.locator('#ba-launch')).toBeVisible();
  await page.locator('#ba-launch').click();
  await page.locator('#ba-tabs button[data-t="errors"]').click();
  await expect(page.locator('[data-retry]').first()).toBeVisible();
  await page.locator('[data-retry]').first().click();
  await expect(page.locator('[id^="retry-area-"] input').first()).toBeVisible();
  expect(errors).toEqual([]);
});


test('extended physics laboratory models', async ({ page }) => {
  const errors = await openSite(page);
  await page.locator('#bp-launch').click();
  await page.locator('#bp-tabs button[data-tab="lab"]').click();
  for (const [mode, expected] of [['Давление жидкости', 'Па'], ['Нагрев воды', 'кДж'], ['Собирающая линза', 'Изображение']]) {
    await page.locator('#lab-mode').selectOption({ label: mode });
    await expect(page.locator('#lab-out')).toContainText(expected);
    await page.locator('#lab-inputs input').first().evaluate(el => { el.value = el.max; el.dispatchEvent(new Event('input', { bubbles: true })); });
    await expect(page.locator('#lab-out')).not.toBeEmpty();
  }
  expect(errors).toEqual([]);
});


test('homepage, motion and interactive 3D physics experiments', async ({ page }) => {
  const errors = await openSite(page);
  await expect(page.locator('.instrument')).toBeVisible();
  await expect(page.locator('.feature-copy h1')).toContainText('Физика');
  const swingAnimation = await page.locator('.suspension').evaluate(el => getComputedStyle(el).animationName);
  expect(swingAnimation).toBe('pendulum-swing');

  await page.locator('#bp-launch').click();
  await page.locator('#bp-tabs button[data-tab="3d"]').click();
  await expect(page.locator('#bp3-canvas')).toBeVisible();
  await expect(page.locator('#bp3-result')).toContainText('температур');

  await page.locator('#bp3-mode').selectOption('orbit');
  await expect(page.locator('#bp3-result')).toContainText('орбита');
  await page.locator('#bp3-radius').evaluate(el => { el.value = '6'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await expect(page.locator('#bp3-radius-v')).toContainText('6.0');

  await page.locator('#bp3-mode').selectOption('pendulum');
  await expect(page.locator('#bp3-result')).toContainText('период');
  await page.locator('#bp3-length').evaluate(el => { el.value = '2'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await expect(page.locator('#bp3-length-v')).toContainText('2.0');

  await page.locator('#bp3-mode').selectOption('gas');
  await page.locator('#bp3-temp').evaluate(el => { el.value = '600'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await expect(page.locator('#bp3-readout')).toContainText('600 K');
  expect(errors).toEqual([]);
});


test('Physics Pro: WebGL, virtual experiments, student profile, student tools and bank audit', async ({ page }) => {
  const errors = await openSite(page);
  await expect(page.locator('.pro-launch')).toBeVisible();
  await page.locator('.pro-launch').click();
  const tabs = ['3d', 'labs', 'student', 'audit'];
  for (const tab of tabs) await expect(page.locator('.pro-tabs button[data-t="' + tab + '"]')).toBeVisible();

  await page.locator('.pro-tabs button[data-t="labs"]').click();
  await page.locator('#pro-lab').selectOption('ohm');
  await page.locator('#pro-lab-inputs input').nth(0).fill('12');
  await page.locator('#pro-lab-inputs input').nth(1).fill('6');
  await page.locator('#pro-measure').click();
  await expect(page.locator('#pro-lab-result')).toContainText('Сила тока I =');
  await expect(page.locator('#pro-lab-result')).toContainText('Среднее:');
  const measuredCurrent = await page.locator('#pro-lab-result').textContent();
  const currentMatch = measuredCurrent.match(/Среднее: ([0-9.]+) А/);
  expect(currentMatch).not.toBeNull();
  expect(Math.abs(Number(currentMatch[1]) - 2)).toBeLessThan(0.03);
  await expect(page.locator('#pro-measures')).toContainText('А');
  await expect(page.locator('#pro-graph polyline')).toBeAttached();

  await page.locator('.pro-tabs button[data-t="student"]').click();
  await page.locator('#pro-name').fill('Тестовый ученик');
  await page.locator('#pro-grade').selectOption('9');
  await page.locator('#pro-save-student').click();
  await expect(page.locator('#pro-name')).toHaveValue('Тестовый ученик');

  await page.locator('.pro-tabs button[data-t="audit"]').click();
  await expect(page.locator('#pro-content')).toContainText('Проверка банка задач');
  await expect(page.locator('#pro-content')).toContainText('240');

  await page.locator('.pro-tabs button[data-t="3d"]').click();
  await expect(page.locator('#pro-stage')).toBeVisible();
  await expect(page.locator('#pro-3d-info')).not.toBeEmpty({ timeout: 15000 });
  expect(errors).toEqual([]);
});


test('Physics Pro: account UI and repeatable measurement uncertainty', async ({ page }) => {
  const errors = await openSite(page);
  await page.locator('.pro-launch').click();
  await page.locator('.pro-tabs button[data-t="account"]').click();
  await expect(page.locator('#pro-auth-email')).toBeVisible();
  await expect(page.locator('#pro-signup')).toBeVisible();
  await expect(page.locator('#pro-sync')).toBeVisible();

  await page.locator('.pro-tabs button[data-t="labs"]').click();
  await expect(page.locator('#pro-repeat')).toHaveValue('3');
  await page.locator('#pro-lab').selectOption('lens');
  await page.locator('#pro-repeat').selectOption('5');
  await page.locator('#pro-lab-inputs input').nth(0).fill('10');
  await page.locator('#pro-lab-inputs input').nth(1).fill('5');
  await page.locator('#pro-measure').click();
  await expect(page.locator('#pro-lab-result')).toContainText('Виртуальное изображение');
  await expect(page.locator('#pro-measures')).toContainText('5 повторов');
  expect(errors).toEqual([]);
});


test('Physics lab regression: circuit builder and virtual experiment models', async ({ page }) => {
  const errors = await openSite(page);

  // Electric circuit builder: series/parallel calculations, switch, meter readouts and part limit.
  await page.locator('#ba-launch').click();
  await page.locator('#ba-tabs button[data-t="lab"]').click();
  await expect(page.locator('#circuitout')).toContainText('10.00 Ом');
  await expect(page.locator('#circuitout')).toContainText('1.20 А');
  await page.locator('#circuit-mode').selectOption('parallel');
  await expect(page.locator('#circuitout')).toContainText('2.40 Ом');
  await expect(page.locator('#circuitout')).toContainText('5.00 А');
  await page.locator('.circuit-add[data-part="ammeter"]').click();
  await page.locator('.circuit-add[data-part="voltmeter"]').click();
  await expect(page.locator('#circuitout')).toContainText('Показание амперметра:');
  await expect(page.locator('#circuitout')).toContainText('Показание вольтметра:');
  await page.locator('#circuit-switch').click();
  await expect(page.locator('#circuitout')).toContainText('0 А');
  await page.locator('#circuit-switch').click();
  await page.locator('#circuit-parts [data-remove]').first().click();
  await expect(page.locator('#circuit-parts .circuit-part')).toHaveCount(3);

  // Virtual laboratory: live pendulum model, pause control, bounds validation and lens rays.
  await page.locator('#ba-close').click();
  await page.locator('.pro-launch').click();
  await page.locator('.pro-tabs button[data-t="labs"]').click();
  await page.locator('#pro-lab').selectOption('pendulum');
  await expect(page.locator('#pro-lab-sim')).toContainText('Теория: T₀');
  await expect(page.locator('#pro-lab-sim')).toContainText('измерено:');
  await page.locator('#pro-sim-toggle').click();
  await expect(page.locator('#pro-sim-toggle')).toHaveText('Продолжить');
  await page.locator('#pro-lab-inputs input').first().fill('0');
  await page.locator('#pro-measure').click();
  await expect(page.locator('#pro-lab-result')).toContainText('период');
  await expect(page.locator('#pro-lab-inputs input').first()).toHaveValue('0.1');
  await page.locator('#pro-lab').selectOption('lens');
  await page.locator('#pro-lab-inputs input').nth(0).fill('10');
  await page.locator('#pro-lab-inputs input').nth(1).fill('5');
  await expect(page.locator('#pro-lab-sim')).toContainText('Виртуальное изображение');
  await expect(page.locator('#pro-lab-sim svg')).toBeVisible();
  await page.locator('#pro-lab-inputs input').nth(1).fill('10');
  await expect(page.locator('#pro-lab-sim')).toContainText('в фокусе');
  await expect(page.locator('#pro-lab-result')).toContainText('на бесконечности');
  expect(errors).toEqual([]);
});


test('homepage metadata and accessible loading state', async ({ page }) => {
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveTitle(/Физика с Барсковым/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /Интерактивная физика/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://mdolmatov870-cpu.github.io/fizika-s-barskovym/');
  await expect(page.locator('#ba-launch')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('#ba-launch')).toHaveRole('button');
});
