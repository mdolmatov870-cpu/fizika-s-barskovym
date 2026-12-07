const test = require('node:test');
const assert = require('node:assert/strict');
const { stepsFor, render } = require('../task-hints.js');

test('подсказки к тепловой задаче раскрывают идею, формулу и ход', () => {
  const steps = stepsFor({ text: 'В калориметре смешали горячую и холодную воду', recognized: true });
  assert.deepEqual(steps.map(step => step.title), ['Идея', 'Формула', 'Ход решения']);
  assert.match(steps[1].text, /Q = cmΔt/);
  assert.doesNotMatch(steps.map(step => step.text).join(' '), /Верный ответ:/);
});

test('сомнительное OCR сначала направляет к скану', () => {
  const steps = stepsFor({ text: '�� | 5', recognized: false }, { formula: 'Q = cmΔt' });
  assert.match(steps[0].text, /скане/);
  assert.match(steps[1].text, /Q = cmΔt/);
});

test('подсказки скрыты до нажатия и экранируют текст', () => {
  const html = render({ text: '<img src=x>', recognized: true }, { formula: '<script>alert(1)</script>' });
  assert.equal((html.match(/data-hint-step hidden/g) || []).length, 3);
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(!html.includes('<script>'));
});

test('поиск задач работает без выбранного урока', () => {
  const html = render({ text: 'Неизвестная задача', recognized: true }, null);
  assert.match(html, /Выбери физический закон/);
});
