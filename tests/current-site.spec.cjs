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

test('титульная страница ведёт к уроку, а кабинет показывает сохранённое завершение', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const key = 'barskov-learning-map-v1';
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, JSON.stringify({
        grade: '7', done: [], favorites: [], migrated: true, gradeMigrated: true,
        activity: { 'mechanics:0:0': { task: true } }
      }));
    }
  });
  await page.goto(origin);
  await expect(page.locator('#cover-title')).toContainText('с Барсковым');
  await expect(page.locator('#cover-session')).toBeInViewport({ratio: 1});
  await expect(page.locator('.cover-cta')).toBeInViewport({ratio: 1});
  await expect(page.locator('#lab-brief')).toContainText('Пройди один урок');
  await page.locator('.cover-cta').click();
  await expect(page.locator('.map-lesson h1')).toBeVisible();
  const title = await page.locator('.map-lesson h1').textContent();
  await page.locator('.map-lesson [data-theory-done]').click();
  await expect(page.locator('.map-lesson-success')).toBeVisible();
  await expect(page.locator('#lab-brief')).toContainText('Выполнена');
  await page.reload();
  await page.locator('.lab-nav [data-route="progress"]').click();
  await expect(page.locator('.lab-history')).toContainText(title);
  await expect(page.locator('#cover-session')).toContainText('1 из');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('быстрые входы открывают действующие лаборатории и задачу дня', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(origin);
  await page.locator('#pro-entry .pro-launch').click();
  await expect(page.locator('#pro-lab')).toBeVisible();
  await page.keyboard.press('Escape');
  if (await page.locator('.pro-shade').isVisible()) await page.locator('.pro-shade .pro-close').click();
  await page.locator('[data-academy-tab="daily"]').click();
  await expect(page.locator('#ba-tabs [data-t="daily"]')).toHaveClass('active');
});

test('конструктор цепей рассчитывает три соединения и показания приборов', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(origin);
  await page.locator('#academy-entry #ba-launch').click();
  const result = page.locator('#circuitout');
  const mode = page.locator('#circuit-mode');
  await expect(result).toContainText('1.20 А');
  await mode.selectOption('parallel');
  await expect(result).toContainText('5.00 А');
  await mode.selectOption('mixed');
  await expect(result).toContainText('Добавь хотя бы три');
  await page.locator('.circuit-add[data-part="resistor"]').click();
  await expect(result).toContainText('8.00 Ом');
  await expect(result).toContainText('1.50 А');
  await expect(result).toContainText('18.00 Вт');
  await page.locator('.circuit-add[data-part="ammeter"]').click();
  await expect(page.locator('.circuit-add[data-part="ammeter"]')).toBeDisabled();
  await page.locator('.circuit-add[data-part="voltmeter"]').click();
  await expect(result).toContainText('Показание вольтметра: 12.00 В');
  await page.locator('#circuit-switch').click();
  await expect(result).toContainText('Показание амперметра: 0.00 А');
  await expect(result).toContainText('Показание вольтметра: 0.00 В');
  const fits = await page.locator('#circuit-diagram').evaluate(svg =>
    svg.getBoundingClientRect().right <= svg.parentElement.getBoundingClientRect().right);
  expect(fits).toBe(true);
});

test('лаборатория строит график измерений и меняет изображение при переходе через фокус', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(origin);
  await page.locator('#pro-entry .pro-launch').click();
  await expect(page.locator('#pro-protocol')).toContainText('При постоянном сопротивлении');
  expect(await page.locator('.pro-lab-workspace').evaluate(workspace => {
    const top = selector => workspace.querySelector(selector).getBoundingClientRect().top;
    return top('#pro-lab-inputs') < top('#pro-lab-sim') &&
      top('#pro-lab-sim') < top('#pro-lab-result') &&
      top('#pro-lab-result') < top('#pro-measure') &&
      top('#pro-measure') < top('.pro-experiment-series');
  })).toBe(true);
  await expect(page.locator('#pro-graph')).toBeHidden();
  await page.locator('#pro-measure').click();
  const voltage = page.locator('#pro-lab-inputs input').first();
  await voltage.fill('');
  await voltage.pressSequentially('18');
  await expect(voltage).toHaveValue('18');
  await expect(page.locator('#pro-lab-sim')).toContainText('3.00 А');
  await page.locator('#pro-measure').click();
  await expect(page.locator('#pro-graph circle')).toHaveCount(2);
  await expect(page.locator('#pro-graph')).toContainText('U, В');
  await page.locator('#pro-lab').selectOption('lens');
  await expect(page.locator('#pro-graph')).toBeHidden();
  await expect(page.locator('#pro-lab-sim')).toContainText('Действительное изображение');
  const distance = page.locator('#pro-lab-inputs input').nth(1);
  await distance.fill('10');
  await expect(page.locator('#pro-lab-sim')).toContainText('Предмет в фокусе');
  await distance.fill('5');
  await expect(page.locator('#pro-lab-sim')).toContainText('Виртуальное изображение');
});

test('карта различает пройденный, текущий и закрытый этапы', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('barskov-learning-map-v1', JSON.stringify({
      grade: '8', done: ['thermo:1:0', 'thermo:1:1'], favorites: [],
      migrated: true, gradeMigrated: true
    }));
  });
  await page.goto(`${origin}/#learning-dashboard`);
  await expect(page.locator('.map-stop.is-done [data-section="thermo"].map-node')).toHaveText('✓');
  const current = page.locator('.map-stop.is-current');
  await expect(current.locator('[aria-current="step"]')).toHaveAttribute('data-section', 'molecular');
  await expect(current).toContainText('Ты здесь');
  await expect(current.locator('.map-next-title')).toContainText('Дальше');
  await expect(page.locator('.map-stop.is-locked svg').first()).toBeVisible();
});

test('маршрут 9 класса независим от прогресса и сборников других классов', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${origin}/#learning-dashboard`);
  const map = page.locator('#learning-dashboard');
  await map.locator('[data-grade="9"]').click();
  await expect(map.locator('.map-track')).toContainText('Движение и законы Ньютона');
  await expect(map.locator('.map-track')).toContainText('Атом и ядро');
  await map.getByRole('button', { name: 'К следующему уроку' }).click();
  await expect(map.locator('.map-lesson h1')).toHaveText('Ускорение и график скорости');
  await map.locator('[data-theory-done]').click();
  const task = map.locator('[data-problem="9-acceleration-01"]');
  await task.locator('input').fill('200 см/с²');
  await task.getByRole('button', { name:'Проверить' }).click();
  await expect(map.locator('.map-lesson-success')).toBeVisible();
  await page.reload();
  await expect(map.locator('.map-track .map-next-title')).toContainText('Законы Ньютона');
  await map.locator('[data-screen="search"]').click();
  await expect(map).toContainText('80 авторских задач');
  await map.locator('#map-topic9').selectOption('Ускорение и график скорости');
  await map.locator('#map-level9').selectOption('Повышенная');
  await expect(map.locator('.grade9-task')).toHaveCount(2);
  await expect(map.getByRole('img', {name:/Скорость растёт/})).toBeVisible();
  await map.locator('#map-search-input').fill('9-acceleration-03');
  const graphTask=map.locator('[data-problem="9-acceleration-03"]');
  await graphTask.locator('input').fill('7 м');
  await graphTask.getByRole('button',{name:'Проверить'}).click();
  await expect(graphTask.locator('[role="status"]')).toContainText('Пока неверно');
  await map.locator('[data-screen="practice9"]').click();
  await map.locator('[data-practice9="mistakes"]').click();
  await expect(graphTask).toBeVisible();
  await graphTask.locator('input').fill('2400 см');
  await graphTask.getByRole('button',{name:'Проверить'}).click();
  await expect(graphTask.locator('[role="status"]')).toContainText('Верно');
  await map.locator('[data-practice9="review"]').click();
  await expect(map.locator('.grade9-task')).toHaveCount(15);
  await map.locator('[data-screen="search"]').click();
  await map.locator('[data-grade="8"]').click();
  await map.locator('#map-search-input').fill('1.2');
  await expect(map.locator('#map-search-results')).toContainText('железный котелок');
  await map.locator('[data-grade="7"]').click();
  await map.locator('#map-search-input').fill('2.10');
  await expect(map.locator('#map-search-results .problem-source img')).toHaveAttribute('src', /problem-pages/);
  const local = await page.evaluate(() => JSON.parse(localStorage.getItem('barskov-learning-map-v1')));
  expect(local.done).toContain('grade9:kinematics:acceleration');
});

test('аккаунт доступен с клавиатуры и возвращает фокус после закрытия', async ({ page }) => {
  await page.goto(origin);
  const open = page.getByRole('button', { name: 'Аккаунт' });
  await open.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Практикум' });
  await expect(dialog.locator('#pro-auth-email')).toBeVisible();
  await expect(dialog.locator('.pro-close')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.locator('#pro-backup-now')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
});

test('облачный кабинет: регистрация, вход, синхронизация и восстановление копии', async ({ page }) => {
  // Mock the SDK boundary so this test never creates users or writes to the live project.
  await page.addInitScript(() => {
    const session = { user: { id: 'test-student', email: 'learner@example.test' } };
    let onAuth, remote = null;
    const backups = [];
    window.supabase = { createClient: () => ({
      auth: {
        getSession: async () => ({ data: { session: null } }),
        onAuthStateChange(fn) { onAuth = fn; return { data: { subscription: { unsubscribe() {} } } }; },
        signUp: async ({ email }) => ({ data: { session: null, user: { email } } }),
        async signInWithPassword() { onAuth('SIGNED_IN', session); return { data: { session } }; },
        async signOut() { onAuth('SIGNED_OUT', null); return {}; }
      },
      channel: () => ({ on() { return this; }, subscribe() { return this; } }),
      removeChannel() {},
      from(table) {
        let id;
        return {
          select() { return this; },
          eq(key, value) { if (key === 'id') id = value; return this; },
          order() { return this; },
          async maybeSingle() { return { data: remote }; },
          async limit() { return { data: [...backups].reverse() }; },
          async single() { return { data: backups.find(row => row.id === id) }; },
          async upsert(row) {
            if (table !== 'user_data') throw new Error(table);
            remote = structuredClone(row);
            return {};
          },
          async insert(row) {
            if (table !== 'user_data_backups') throw new Error(table);
            backups.push({ ...structuredClone(row), id: String(backups.length + 1), created_at: new Date().toISOString() });
            return {};
          }
        };
      }
    }) };
  });
  await page.goto(origin);
  await page.getByRole('button', { name: 'Аккаунт' }).click();
  const status = page.locator('#pro-cloud-status');
  await expect(status).toContainText('Supabase подключён');
  await page.locator('#pro-auth-email').fill('learner@example.test');
  await page.locator('#pro-auth-password').fill('test-snapshot-password');
  await page.locator('#pro-signup').click();
  await expect(status).toContainText('Подтверди email');
  await page.locator('#pro-signin').click();
  await expect(status).toContainText('Облако синхронизировано');
  await page.locator('#pro-backup-now').click();
  await expect(page.locator('[data-backup-restore]')).toHaveCount(1);
  const download = page.waitForEvent('download');
  await page.locator('[data-backup-download]').click();
  expect((await download).suggestedFilename()).toMatch(/\.json$/);
  page.once('dialog', dialog => dialog.accept());
  await page.locator('[data-backup-restore]').click();
  await expect(status).toContainText('Прогресс восстановлен');
  await expect(page.locator('[data-backup-restore]')).toHaveCount(2);
  await page.locator('#pro-signout').click();
  await expect(status).toContainText('Вы вышли');
  await expect(page.locator('[data-backup-restore]')).toHaveCount(0);
});

test('Академия и PRO открывают все разделы из общей навигации', async ({ page }) => {
  await page.goto(origin);
  await page.locator('#academy-entry #ba-launch').click();
  for (const [tab, content] of [
    ['sim', '#v0'], ['models', '.svgbox'], ['formulas', '#formula-search'],
    ['bank', '#book-search'], ['daily', '#ba-content .card'], ['profile', '#ba-content .stat-grid']
  ]) {
    await page.locator(`#ba-tabs [data-t="${tab}"]`).click();
    await expect(page.locator(content).first()).toBeVisible();
  }
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Аккаунт' }).click();
  for (const [tab, content] of [
    ['3d', '#pro-model'], ['labs', '#pro-lab'], ['student', '#pro-content .pro-card'], ['audit', '#pro-content .pro-card']
  ]) {
    await page.locator(`.pro-tabs [data-t="${tab}"]`).click();
    await expect(page.locator(content).first()).toBeVisible();
  }
});

test('тёмные поверхности и читаемый текст на уроках, в задачах и лабораториях', async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(origin);
  const dark = async selector => {
    const colors = await page.locator(selector).first().evaluate(element => {
      const css = getComputedStyle(element);
      return {background:css.backgroundColor,color:css.color};
    });
    expect(['rgb(17, 30, 51)','rgb(29, 49, 80)','rgb(13, 27, 48)']).toContain(colors.background);
    expect(colors.color).toBe('rgb(244, 247, 255)');
  };
  await page.locator('.cover-cta').click();
  await dark('.map-lesson-theory');
  await dark('.map-lesson-formula');
  await page.locator('.map-nav-item[data-screen="home"]').click();
  await page.locator('#learning-dashboard [data-grade="9"]').click();
  await page.locator('.map-nav-item[data-screen="search"]').click();
  const search = page.locator('#map-search-input');
  await search.fill('9-acceleration-01');
  await dark('#map-search-input');
  await dark('.grade9-task');
  const answer = page.locator('.grade9-task .answer-check');
  for (const [input,state] of [['1 м/с²','incorrect'],['2 м','partial'],['2 м/с²','correct']]) {
    await answer.locator('input').fill(input);
    await answer.locator('button').click();
    await expect(answer).toHaveClass(new RegExp('is-'+state));
    const ratio = await answer.evaluate(form => {
      const luminance = value => value.match(/\d+/g).slice(0,3).reduce((sum,item,index)=>{
        const c = Number(item)/255;
        return sum + (c<=0.04045 ? c/12.92 : ((c+.055)/1.055)**2.4)*[.2126,.7152,.0722][index];
      },0);
      const bg = luminance(getComputedStyle(form).backgroundColor);
      const fg = luminance(getComputedStyle(form.querySelector('.answer-check-result')).color);
      return (Math.max(bg,fg)+.05)/(Math.min(bg,fg)+.05);
    });
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  }
  await page.locator('.map-nav-item[data-screen="settings"]').click();
  await dark('.map-settings input');
  await page.locator('#academy-entry #ba-launch').click();
  await dark('#ba-panel .circuit-workspace');
  await dark('#circuitout');
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Аккаунт'}).click();
  await dark('#pro-auth-email');
  await dark('#pro-cloud-status');
  await page.locator('.pro-tabs [data-t="labs"]').click();
  await dark('#pro-lab-result');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('контраст графика, фиолетового узла и состояний управления', async ({ page }) => {
  await page.setViewportSize({width:360,height:800});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(origin);
  const ratio = async (target, surface, property='color') => {
    const fg=await target.evaluate((e,key)=>getComputedStyle(e)[key],property);
    const bg=await surface.evaluate(e=>getComputedStyle(e).backgroundColor);
    const lum=value=>value.match(/[\d.]+/g).slice(0,3).reduce((sum,item,i)=>{
      const x=Number(item)/255;
      return sum+(x<=.04045?x/12.92:((x+.055)/1.055)**2.4)*[.2126,.7152,.0722][i];
    },0);
    const a=lum(fg),b=lum(bg);
    return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
  };
  await page.locator('#learning-dashboard [data-grade="9"]').click();
  const node=page.locator('.map-node.tone-violet').first();
  // Preview the same node before and after the preceding sections are complete.
  expect(await ratio(node,node)).toBeGreaterThanOrEqual(4.5);
  await node.evaluate(e=>e.closest('.map-stop').classList.remove('is-locked'));
  expect(await ratio(node,node)).toBeGreaterThanOrEqual(4.5);
  await page.locator('#pro-entry .pro-launch').click();
  const measure=page.locator('#pro-measure');
  expect(await ratio(measure,measure)).toBeGreaterThanOrEqual(4.5);
  await measure.hover();
  expect(await ratio(measure,measure)).toBeGreaterThanOrEqual(4.5);
  await page.mouse.down();
  expect(await ratio(measure,measure)).toBeGreaterThanOrEqual(4.5);
  await page.mouse.up();
  const graph=page.locator('#pro-graph');
  await expect(graph).toBeVisible();
  for(const label of await graph.locator('text').all()) {
    expect(await ratio(label,graph,'fill')).toBeGreaterThanOrEqual(4.5);
  }
  for(const [selector,property] of [['.pro-graph-grid','stroke'],['.pro-graph-axis','stroke'],['.pro-graph-point','fill'],['.pro-graph-legend','stroke']]) {
    expect(await ratio(graph.locator(selector).first(),graph,property)).toBeGreaterThanOrEqual(3);
  }
  await page.keyboard.press('Escape');
  await page.locator('#academy-entry #ba-launch').click();
  const meter=page.locator('.circuit-add[data-part="ammeter"]');
  await meter.click();
  await expect(meter).toBeDisabled();
  expect(await ratio(meter,meter)).toBeGreaterThanOrEqual(4.5);
  await page.keyboard.press('Tab');
  const focus=page.locator('#ba-panel :focus-visible');
  await expect(focus).toHaveCSS('outline-style','solid');
  expect(await ratio(focus,page.locator('#ba-panel'),'outlineColor')).toBeGreaterThanOrEqual(3);
});

test('axe-core WCAG AA: учебная карта, мобильный банк, цепи и PRO', async ({ page }) => {
  let axePath;
  try { axePath=require.resolve('axe-core/axe.min.js'); } catch { axePath=process.env.BARSKOV_AXE_PATH; }
  expect(axePath,'Установи axe-core или укажи BARSKOV_AXE_PATH').toBeTruthy();
  await page.setViewportSize({width:360,height:800});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(origin);
  await page.locator('#cover-session').waitFor();
  await page.addScriptTag({path:axePath});
  const audit=async scope=>{
    const violations=await page.evaluate(async scope=>(await window.axe.run(scope||document,{
      runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}
    })).violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})),scope);
    expect(violations).toEqual([]);
  };
  await audit();
  await page.locator('#learning-dashboard [data-grade="9"]').click();
  await page.locator('.lab-nav [data-route="search"]').click();
  await page.locator('#map-search-input').fill('9-optical-03');
  await audit('#learning-dashboard');
  await page.locator('#academy-entry #ba-launch').click();
  await audit('#ba-panel');
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Аккаунт'}).click();
  await audit('.pro-panel');
  await page.locator('.pro-tabs [data-t="labs"]').click();
  await page.locator('#pro-measure').click();
  await audit('.pro-panel');
});
