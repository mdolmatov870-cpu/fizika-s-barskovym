/* Проверка только тех ответов, которые вручную привязаны к номеру, главе и странице ключа. */
(function (root) {
  'use strict';
  const chapter = n => `Глава ${n} · `;
  const verified = {
    '1.5': [1,301,54,'°'], '1.7':[1,301,1724,'м'], '1.9':[1,301,7.62,'мм'],
    '1.13':[1,301,30,'кг'], '1.20':[1,301,40,'сут'],
    '1.24':[1,301,1.85,'км'], '1.26':[1,301,2.53,'км/ч'],
    '2.1':[2,302,5,'м/с'], '2.3':[2,302,4500,'м'], '2.4':[2,302,360,'м'],
    '2.5':[2,302,400,'м'], '2.7':[2,302,86,'см'],
    '2.10':[2,302,0.44,'с'],
    '6.3':[6,334,15,'Дж']
  };
  const verifiedText = {
    '1.32':[1,301,['одинаково','одинаковый','одинаковые','равны','равен']],
    '2.2':[2,302,['гусеница']]
  };
  // Тексты и страницы ниже сверены по сканам исходного сборника (PDF с обложкой).
  const statementCorrections = {
    '1.30': {page:7, originalPage:14, text:'На рисунке в одном и том же масштабе изображены три геометрические фигуры и линейка. Определите цену деления линейки и площади заштрихованных фигур.'},
    '1.31': {page:7, originalPage:14, text:'Определите площади фигур (см. рисунок). Площадь одной клетки 1 см².'},
    '1.33': {page:7, originalPage:14, text:'По линии экватора Землю обтянули обручем, а затем увеличили его длину на 1 метр. Сможет ли кошка подлезть под обруч?'},
    '1.34': {page:8, originalPage:15, text:'Определите цену деления шкалы и показания прибора с учётом абсолютной погрешности (см. рисунок). Примечание: по умолчанию абсолютная погрешность равна половине цены деления прибора.'},
    '1.35': {page:8, originalPage:15, text:'Определите цену деления каждого сосуда (см. рисунок) и объёмы налитых в них жидкостей.'},
    '1.36': {page:9, originalPage:16, text:'Определите цену деления и показания приборов (см. рисунок).'},
    '1.37': {page:9, originalPage:16, text:'Определите объём камушка, погружённого в мензурку (см. рисунок), с учётом абсолютной погрешности.'},
    '1.38': {page:9, originalPage:16, text:'Определите цену деления часов (см. рисунок). Ответ выразите в минутах.'},
    '1.39': {page:9, originalPage:16, text:'Имеются два неоднородных шнура и зажигалка. Если поджечь любой из шнуров, то он полностью сгорит за час. Как нужно действовать, чтобы таким способом отмерить 45 минут? Резать и рвать шнуры нельзя.'},
    '1.42': {page:10, originalPage:17, text:'Экспериментатор Глюк предложил для измерения времени измерять длину пути, пройденного концом часовой стрелки его наручных часов. Взяв необходимые данные из рисунка, определите, чему будет равна длительность: а) часа, выраженная в миллиметрах; б) суток — в сантиметрах; в) года — в метрах.'},
    '1.48': {page:13, originalPage:20, text:'На рисунке приведена фотография мерного сосуда с вертикальными стенками до погружения в него цилиндрического груза. На ней видно, что объём воды в сосуде равен 40 мл. На соседнем рисунке видна фотография сосуда после погружения цилиндра. Чему равен объём грузика?'},
    '1.49': {page:13, originalPage:20, text:'На рисунке приведено изображение кончика иглы, наблюдаемой в микроскоп. Расстояние между делениями 0 и 1 соответствует одному миллиметру. Чему равен внешний диаметр иглы d? Найдите толщину стенок иглы h.'},
    '1.50': {page:13, originalPage:20, text:'Внешний радиус рулона скотча равен R = 60 мм, а толщина рулона d = 19 мм (см. рисунок). Длина ленты в рулоне L = 150 м. Пользуясь этими данными, определите количество слоёв в рулоне и толщину одного слоя.'},
    '1.51': {page:14, originalPage:21, text:'Исследуя плотность неизвестной жидкости, экспериментатор Глюк провёл серию измерений. Поставив мерный стакан с жидкостью на весы, он сфотографировал установку (показания весов в граммах), а затем, долив ещё немного жидкости, сделал второй снимок (см. рисунок). Через несколько дней Глюк понял, что из-за поломки в день эксперимента показания весов были завышенными ровно на 10 %. Помогите экспериментатору определить плотность неизвестной жидкости и массу пустого мерного стакана.'},
    '5.1': {page:171, originalPage:178, text:'Определите давления в обозначенных на рисунке точках. Все указанные на рисунке величины, плотность жидкости ρ и атмосферное давление p₀ считайте известными.'}
  };
  const units = {
    'м':['length',1], 'см':['length',.01], 'мм':['length',.001], 'км':['length',1000],
    'с':['time',1], 'сек':['time',1], 'мин':['time',60], 'ч':['time',3600], 'час':['time',3600], 'сут':['time',86400],
    'м/с':['speed',1], 'см/с':['speed',.01], 'км/ч':['speed',1/3.6], 'км/час':['speed',1/3.6],
    'кг':['mass',1], 'г':['mass',.001], 'т':['mass',1000],
    'па':['pressure',1], 'кпа':['pressure',1000], 'мпа':['pressure',1000000],
    'дж':['energy',1], 'кдж':['energy',1000], 'н':['force',1], 'кн':['force',1000],
    'м/с²':['acceleration',1], 'см/с²':['acceleration',.01],
    'кгм/с':['momentum',1], 'н·с':['momentum',1],
    'мс':['time',.001], 'мкс':['time',1e-6], 'нс':['time',1e-9],
    'нм':['length',1e-9], 'мкм':['length',1e-6], 'гц':['frequency',1], 'кгц':['frequency',1000], 'мгц':['frequency',1e6],
    'вб':['flux',1], 'мвб':['flux',.001], 'в':['voltage',1], 'мв':['voltage',.001],
    'дж/кг':['specific-energy',1], 'кдж/кг':['specific-energy',1000],
    'н·м':['torque',1], 'дптр':['optical-power',1], 'м⁻¹':['optical-power',1],
    '%':['dimensionless',.01],
    'кг/м³':['density',1], 'г/см³':['density',1000],
    '°':['angle',1], '°c':['temperature',1], '°с':['temperature',1], 'град':['angle',1],
    '':['dimensionless',1]
  };
  const normalizeUnit = s => s.toLowerCase().replace(/\s+/g,'').replace(/\^3|³/g,'³').replace(/\^2|²/g,'²').replace(/кг[·⋅*]м/g,'кгм').replace(/н[⋅*]([см])/g,'н·$1').replace(/[µμ]/g,'мк').replace(/секунд[аыу]?/g,'с').replace(/часов|часа/g,'час');
  function parseNumber(value) {
    let s=value.trim().replace(/\s/g,'').replace(/,/g,'.').replace(/[−–]/g,'-').replace(/×|·|⋅/g,'*').replace(/⁻/g,'-').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g,c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c));
    const fraction=/^([+-]?(?:\d+(?:\.\d*)?|\.\d+))\/([+-]?(?:\d+(?:\.\d*)?|\.\d+))/.exec(s);
    if(fraction){const d=Number(fraction[2]);return d ? {value:Number(fraction[1])/d,length:fraction[0].length} : null;}
    const scientific=/^([+-]?(?:\d+(?:\.\d*)?|\.\d+))(?:\*10\^?([+-]?\d+)|[eе]([+-]?\d+))?/i.exec(s);
    if(!scientific)return null;
    return {value:Number(scientific[1])*10**Number(scientific[2]||scientific[3]||0),length:scientific[0].length};
  }
  function parseQuantity(input) {
    const compact=String(input).trim().replace(/\s/g,'');
    const number=parseNumber(compact);
    if(!number || !Number.isFinite(number.value))return null;
    const unit=normalizeUnit(compact.slice(number.length));
    return units[unit] ? {value:number.value*units[unit][1],dimension:units[unit][0]} : null;
  }
  const normText = s => String(s).toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');
  function prepareTasks(tasks) {
    const counts=new Map();for(const task of tasks)counts.set(task.id,(counts.get(task.id)||0)+1);
    for(const task of tasks){
      task.bookNumber=task.id;
      const pageFix=root.__barskovPageFixes?.[task.id];
      if(pageFix)Object.assign(task,pageFix);
      const correction=statementCorrections[task.id];
      if(correction){Object.assign(task,correction);task.recognized=true;task.statementVerified=true;}
      // Подозрительные условия остаются доступными, но требуют сверки с оригиналом.
      task.statementNeedsReview=!task.statementVerified && (task.recognized===false || /[|#©$^]/.test(task.text) || (task.figure && (/Рис\.\s*\d+[.,]\d+/.test(task.text) && task.text.length>500 || /№/.test(task.text))));
      // На скане № 1.9 указано 3,28 фута; OCR ошибочно прочитал цифру как 8.
      if(task.id==='1.9')task.text=task.text.replace('8,28 фута','3,28 фута');
      // На скане № 2.7 указано 300 м; OCR ошибочно прочитал цифру как 800.
      if(task.id==='2.7')task.text=task.text.replace('800 м','300 м');
      task.correctAnswer=null; task.answerUnit=null; task.answerTolerance=null; task.acceptedAnswers=[]; task.checkType=null;
      task.answerVerification=null;
      if(counts.get(task.id)!==1){ task.answerBindingError='duplicate-id'; continue; }
      const row=verified[task.id], txt=verifiedText[task.id], key=row||txt;
      if(!key || !task.topic.startsWith(chapter(key[0])) || task.answerSourcePage!==key[1] || task.answerImagePage!==key[1] || (!task.answerExact && task.id!=='2.1'))continue;
      task.checkType=row?'numeric':'text';
      task.answerVerification={method:'id-chapter-page',sourcePage:key[1]};
      task.correctAnswer=row?row[2]:txt[2][0]; task.answerUnit=row?row[3]:null;
      task.answerTolerance=row?{relative:0.001,absolute:0.000000001}:null;
      task.acceptedAnswers=row?[]:txt[2].slice(1);
      if(task.id==='1.24')task.acceptedAnswers.push({value:1.852,unit:'км'});
    }
    return tasks;
  }
  function checkDetailed(task,input) {
    if(!task || !task.checkType)return 'unavailable';
    if(task.checkType==='text')return [task.correctAnswer,...task.acceptedAnswers].some(v=>normText(v)===normText(input))?'correct':'incorrect';
    const got=parseQuantity(input), variants=[{value:task.correctAnswer,unit:task.answerUnit},...task.acceptedAnswers];
    if(!got)return 'incorrect';
    const close=(a,b)=>{const tolerance=task.answerTolerance||{};return Math.abs(a-b)<=Math.max(tolerance.absolute||0,Math.abs(b)*(tolerance.relative||0))};
    if(variants.some(v=>{const target=parseQuantity(String(v.value)+v.unit);return target&&target.dimension===got.dimension&&close(got.value,target.value)}))return 'correct';
    if(variants.some(v=>close(got.value,Number(v.value))))return 'partial-unit';
    return 'incorrect';
  }
  function check(task,input){const result=checkDetailed(task,input);return result==='partial-unit'?'incorrect':result}
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function solvedIds(grade){
    try {
      return grade==='9'
        ? Object.keys(JSON.parse(localStorage.getItem('barskov-learning-map-v1')||'{}').solved9||{})
        : JSON.parse(localStorage.getItem('barskov_academy_v1')||'{}').bookDone||[];
    } catch { return []; }
  }
  function renderForm(task){const done=typeof localStorage!=='undefined'&&solvedIds(task.grade).includes(task.id);return `<form class="answer-check${done?' is-correct':''}" data-task-id="${esc(task.id)}"><label for="answer-${esc(task.id)}">Проверь своё решение</label><div class="answer-check-row"><input id="answer-${esc(task.id)}" name="answer" type="text" placeholder="Введите ваш ответ" aria-label="Введите ваш ответ" autocomplete="off"><button type="submit">Проверить</button></div><p class="answer-check-result" role="status" aria-live="polite">${done?'✓ Верно! Задача решена.':''}</p></form>`}
  if(typeof document!=='undefined')document.addEventListener('submit',event=>{
    const form=event.target.closest?.('form.answer-check');if(!form)return;event.preventDefault();
    const bank=form.dataset.taskId.startsWith('9-') ? root.BarskovGrade9Tasks : root.__barskovTaskbook7;
    const task=bank?.find(t=>t.id===form.dataset.taskId);
    const result=checkDetailed(task,form.elements.answer.value);const output=form.querySelector('.answer-check-result');
    form.classList.toggle('is-correct',result==='correct');form.classList.toggle('is-incorrect',result==='incorrect');form.classList.toggle('is-partial',result==='partial-unit');
    output.textContent=result==='correct'?'✓ Верно!':result==='partial-unit'?'Число похоже на верное. Проверь единицу измерения.':result==='incorrect'?'Пока неверно, попробуй ещё раз':'Автоматическая проверка для этой задачи пока недоступна';
    if(task) document.dispatchEvent(new CustomEvent('barskov:answer-attempt',{detail:{id:task.id,result,grade:task.grade}}));
    if(result==='correct'){
      document.dispatchEvent(new CustomEvent('barskov:answer-correct',{detail:{id:task.id}}));
    }
  });
  const api={prepareTasks,parseQuantity,check,checkDetailed,renderForm,verified};
  root.BarskovAnswerCheck=api;
  if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
