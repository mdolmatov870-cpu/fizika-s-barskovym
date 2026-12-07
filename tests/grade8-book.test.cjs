const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const tasks = JSON.parse(fs.readFileSync(path.join(root, 'grade8/tasks.json'), 'utf8'));

test('все номера трёх глав присутствуют ровно один раз', () => {
  assert.equal(tasks.length, 997);
  assert.equal(new Set(tasks.map(task => task.id)).size, tasks.length);
  for (const [chapter, maximum] of [[1, 289], [2, 467], [3, 241]]) {
    for (let number = 1; number <= maximum; number++) {
      assert.equal(tasks.some(task => task.id === `${chapter}.${number}`), true);
    }
  }
});

test('каждая запись ведёт к существующему скану и не получает чужой ответ', () => {
  for (const task of tasks) {
    assert.equal(task.chapter, Number(task.id.split('.')[0]));
    assert.ok(task.images.length);
    for (const image of task.images) assert.ok(fs.existsSync(path.join(root, image)), `${task.id}: ${image}`);
    assert.equal(task.correctAnswer, undefined);
    if (task.page_estimated) assert.equal(task.recognized, false);
  }
});

test('заголовки электрических подразделов не подменяют задачи 2.1–2.9', () => {
  for (let number = 1; number <= 9; number++) {
    const task = tasks.find(item => item.id === `2.${number}`);
    assert.equal(task.page, 40);
    assert.equal(task.side, 'L');
  }
  const last = tasks.find(item => item.id === '3.241');
  assert.equal(last.page, 144);
  assert.equal(last.page_estimated, false);
});

test('сверенные условия связаны с точными страницами', () => {
  const corrections = JSON.parse(fs.readFileSync(path.join(root, 'grade8/verified-conditions.json'), 'utf8'));
  assert.ok(Object.keys(corrections).length >= 112);
  assert.equal(tasks.filter(task => task.page_estimated).length, 0);
  for (let number = 1; number <= 105; number++) assert.ok(corrections[`1.${number}`], `1.${number}`);
  for (const [id, correction] of Object.entries(corrections)) {
    const task = tasks.find(item => item.id === id);
    assert.equal(task.page, correction.page, id);
    assert.equal(task.side, correction.side, id);
    assert.equal(task.text, correction.text, id);
    assert.deepEqual(task.images, [`grade8/pages/${String(correction.page).padStart(3, '0')}-${correction.side}.webp`, ...(correction.extra_images || [])], id);
    assert.equal(task.verified_statement, true, id);
  }
});

test('OCR с явными разделителями колонок не показывается как готовое условие', () => {
  for (const task of tasks) {
    if (task.text.includes('|') && !task.verified_statement) assert.equal(task.recognized, false, task.id);
  }
});
