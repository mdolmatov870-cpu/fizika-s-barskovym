const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');
const checker = require('../answer-check.js');

function loadBrowserFiles(files, context = {}) {
  const scope = vm.createContext({ window:{}, ...context });
  for (const file of files) vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),scope,{filename:file});
  return scope.window;
}

test('80 задач распределены по 15 темам и трём уровням, все ответы распознаются', () => {
  const { BarskovGrade9: course, BarskovGrade9Tasks: bank } = loadBrowserFiles(['grade9-course.js','grade9-bank.js']);
  assert.equal(bank.length,80);
  assert.equal(new Set(bank.map(task=>task.id)).size,80);
  assert.equal(new Set(bank.map(task=>task.text)).size,80);
  for(const section of course) for(const lesson of section.lessons) {
    const tasks=bank.filter(task=>task.lesson===lesson.id);
    assert.equal(new Set(tasks.map(task=>task.level)).size,3);
  }
  for(const task of bank){
    assert.ok(task.hint && task.solution && task.title,task.id);
    assert.equal(checker.check(task,`${task.correctAnswer} ${task.answerUnit}`),'correct',task.id);
    assert.equal(checker.check(task,'-1000000000000000000'),'incorrect',task.id);
  }
  const bankTask=id=>bank.find(x=>x.id===id);
  assert.equal(checker.check(bankTask('9-momentum-01'),'2 Н·с'),'correct');
  assert.equal(checker.check(bankTask('9-spectrum-06'),'1,5 нс'),'correct');
  assert.equal(checker.check(bankTask('9-nucleus-05'),'0,75'),'correct');
  assert.equal(checker.check(bankTask('9-acceleration-01'),'2 м/с'),'incorrect');
});

test('синхронизация объединяет уроки и практику, восстановление сохраняет локальные настройки', () => {
  let value=JSON.stringify({
    grade:'8',favorites:['2.3'],done:['mechanics:0:0'],
    activity:{'grade9:kinematics:acceleration':{theory:true}},
    mistakes9:{'9-acceleration-01':123}
  });
  const {BarskovMapCloud: cloud}=loadBrowserFiles(['map-cloud.js'],{
    window:{dispatchEvent(){}}, Event,
    localStorage:{getItem:()=>value,setItem(_key,next){value=next;}}
  });
  const remote={done:['thermo:1:0'],activity:{'grade9:kinematics:acceleration':{task:true}},
    solved9:{'9-acceleration-01':456}};
  assert.equal(cloud.apply(remote),true);
  let progress=JSON.parse(value);
  assert.deepEqual(progress.done,['grade9:kinematics:acceleration','mechanics:0:0','thermo:1:0']);
  assert.equal(progress.solved9['9-acceleration-01'],456);
  assert.deepEqual(progress.mistakes9,{});
  assert.equal(cloud.apply(cloud.snapshot()),false);
  assert.equal(cloud.apply({done:['thermo:1:0']},true),false);
  progress=JSON.parse(value);
  assert.deepEqual(progress.done,['thermo:1:0']);
  assert.equal(progress.grade,'8');
  assert.deepEqual(progress.favorites,['2.3']);
  cloud.apply({resetAt:1234,done:[]});
  assert.equal(cloud.apply({done:['mechanics:0:0']}),true);
  assert.deepEqual(JSON.parse(value).done,[]);
  assert.equal(JSON.parse(value).resetAt,1234);
});
