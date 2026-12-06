const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const checker = require('../answer-check.js');

global.window = {};
eval(fs.readFileSync(require.resolve('../taskbook-7.js'), 'utf8'));
global.__barskovPageFixes=JSON.parse(fs.readFileSync(require.resolve('../task-page-fixes.js'),'utf8').split('=',2)[1].trim().replace(/;$/,''));
const tasks = checker.prepareTasks(window.__barskovTaskbook7);
const task = id => tasks.find(item => item.id === id);

test('привязка ответа требует уникального ID, главы и подтверждённой страницы', () => {
  assert.equal(task('1.5').correctAnswer, 54);
  assert.equal(task('1.5').answerUnit, '°');
  assert.equal(task('1.5').answerSourcePage, 301);
  assert.match(task('1.9').text,/3,28 фута/);
  assert.equal(checker.check(task('2.1'), '5 м/с'), 'correct');
  assert.equal(checker.check(task('1.1'), '25 м/с'), 'unavailable'); // несколько ответов
  const impostor = [{...task('1.5'), topic:'Глава 2 · Механическое движение'}];
  checker.prepareTasks(impostor);
  assert.equal(impostor[0].checkType, null);
  const duplicates = [{...task('1.5')},{...task('1.5')}];
  checker.prepareTasks(duplicates);
  assert.ok(duplicates.every(item => item.checkType === null));
});

test('правильный, неправильный и повторный ответы', () => {
  assert.equal(checker.check(task('1.5'), '53°'), 'incorrect');
  assert.equal(checker.check(task('1.5'), ' 54 ° '), 'correct');
  assert.equal(checker.check(task('1.5'), '54'), 'incorrect');
  assert.equal(checker.check(task('1.9'), '7,62 мм'), 'correct');
  assert.equal(checker.check(task('1.9'), '0.762 см'), 'correct');
  assert.equal(checker.check(task('1.9'), '7.7 мм'), 'incorrect');
  assert.match(task('2.7').text,/300 м/);
  assert.equal(checker.check(task('2.7'), '86 см'), 'correct');
  assert.equal(checker.check(task('1.24'), '1,852 км'), 'correct');
});

test('дроби, десятичные числа, научная запись и перевод единиц', () => {
  const sample = {checkType:'numeric',correctAnswer:0.5,answerUnit:'м/с',answerTolerance:{relative:0.001,absolute:1e-9},acceptedAnswers:[]};
  for(const answer of ['0,5 м/с','0.5 м/с','1/2 м/с','5e-1 м/с','5×10⁻¹ м/с','50 см/с','1.8 км/ч'])
    assert.equal(checker.check(sample,answer),'correct',answer);
  assert.equal(checker.check(sample,'0,51 м/с'),'incorrect');
  assert.equal(checker.check(sample,'0,5 кг'),'incorrect');
  assert.equal(checker.check(sample,'0,5'),'incorrect');
});

test('текст сравнивается отдельно, варианты ответа поддерживаются', () => {
  assert.equal(checker.check(task('2.2'),' ГУСЕНИЦА! '),'correct');
  assert.equal(checker.check(task('2.2'),'червяк'),'incorrect');
  assert.equal(checker.check(task('1.32'),'Равны'),'correct');
  const sample={checkType:'numeric',correctAnswer:1,answerUnit:'м',answerTolerance:{relative:0.001},acceptedAnswers:[{value:100,unit:'см'}]};
  assert.equal(checker.check(sample,'100 см'),'correct');
});

test('частично верное число замечается, но задача не засчитывается', () => {
  const sample={checkType:'numeric',correctAnswer:0.5,answerUnit:'м/с',answerTolerance:{relative:0.001,absolute:1e-9},acceptedAnswers:[]};
  assert.equal(checker.checkDetailed(sample,'0,5'),'partial-unit');
  assert.equal(checker.checkDetailed(sample,'0,5 кг'),'partial-unit');
  assert.equal(checker.check(sample,'0,5'),'incorrect');
  assert.equal(checker.checkDetailed(sample,'50 см/с'),'correct');
  assert.equal(checker.checkDetailed(sample,'0,6 м/с'),'incorrect');
  assert.equal(checker.checkDetailed(task('5.1'),'5 Па'),'unavailable');
});

test('исправленные условия открывают правильные страницы сборника', () => {
  assert.equal(task('1.31').text,'Определите площади фигур (см. рисунок). Площадь одной клетки 1 см².');
  assert.equal(task('1.34').page,8);
  assert.equal(task('1.35').originalPage,15);
  assert.equal(task('1.39').page,9);
  assert.match(task('1.39').text,/два неоднородных шнура/);
  assert.match(task('5.1').text,/p₀/);
  assert.equal(task('1.42').page,10);
  assert.equal(task('1.51').page,14);
  assert.match(task('1.51').text,/завышенными ровно на 10 %/);
  for(const id of ['1.30','1.31','1.33','1.34','1.35','1.36','1.37','1.38','1.39','1.42','1.48','1.49','1.50','1.51','5.1']){
    assert.equal(task(id).statementVerified,true,id);
    assert.equal(task(id).statementNeedsReview,false,id);
  }
});

test('каждая задача с сомнительным OCR имеет скан нужной страницы', () => {
  const flagged=tasks.filter(item=>item.statementNeedsReview);
  assert.ok(flagged.length>300);
  for(const item of flagged){
    assert.equal(item.originalPage-item.page,7,item.id);
    assert.ok(fs.existsSync(require('node:path').join(__dirname,'..','problem-pages',`${item.page}.webp`)),item.id);
  }
});

test('однозначные номера задач исправляют ссылку на скан', () => {
  assert.equal(task('2.109').originalPage,41);
  assert.equal(task('2.109').page,34);
  assert.equal(task('1.39').page,9);
});
