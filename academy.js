(()=>{'use strict';if(window.__barskovAcademyV2)return;window.__barskovAcademyV2=true;document.getElementById('ba-launch')?.remove();document.getElementById('ba-shade')?.remove();window.__barskovAcademy=true;
const KEY='barskov_academy_v1';let topics=[],bank=[],taskbookPromise=null;window.__barskovOlympiadBank=bank;function loadTaskbook(data){if(!Array.isArray(data)||!data.length)throw new Error('Каталог задач пуст');window.BarskovAnswerCheck?.prepareTasks(data);topics=Array.from(new Set(data.map(x=>x.topic)));bank=data.map(x=>[x.topic,x.text,null,'','',x.level,x.page,x.id,x.originalPage,x.figure,x.recognized!==false,x.answerPage,x.answerSourcePage,x.solutionPage,x.solutionSourcePage,x.answerExact,x.answerText,x.answerImagePage,x.answerImagePageAlt]);window.__barskovOlympiadBank=bank;return bank}function ensureTaskbook(){if(bank.length)return Promise.resolve(bank);if(Array.isArray(window.__barskovTaskbook7))return Promise.resolve(loadTaskbook(window.__barskovTaskbook7));if(taskbookPromise)return taskbookPromise;taskbookPromise=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=new URL('taskbook-7.js?v=4',document.baseURI).href;script.onload=()=>{try{resolve(loadTaskbook(window.__barskovTaskbook7))}catch(e){reject(e)}};script.onerror=()=>reject(new Error('Не удалось загрузить каталог задач'));document.head.append(script)}).catch(e=>{taskbookPromise=null;throw e});return taskbookPromise}window.__barskovEnsureTaskbook=ensureTaskbook;
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{xp:0,done:[],mistakes:[],exams:[]}}catch(e){return{xp:0,done:[],mistakes:[],exams:[]}}}
let state=load();state.bookDone=Array.isArray(state.bookDone)?state.bookDone:[];let taskPage=0;const save=()=>{localStorage.setItem(KEY,JSON.stringify(state));window.__barskovProSync?.()};const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
document.addEventListener('barskov:answer-correct',event=>{const id=event.detail?.id;if(id&&!state.bookDone.includes(id)){state.bookDone.push(id);save()}});
const css=`
:root{color-scheme:light;--paper:#f5f2e9;--ink:#17263d;--blue:#1749d1;--orange:#ff6b35;--lime:#d7f36a;--line:#d7d4ca;--muted:#667184}
html{scroll-behavior:smooth}
body{background:var(--paper)!important;color:var(--ink)!important;font-family:Manrope,Inter,ui-sans-serif,system-ui,sans-serif!important;line-height:1.62!important}
body:before{content:"";position:fixed;inset:0;pointer-events:none;z-index:0;opacity:.34;background-image:radial-gradient(#1749d1 0.65px,transparent .65px);background-size:22px 22px;mask-image:linear-gradient(to bottom,#000,transparent 72%)}
body>*{position:relative}
h1,h2,h3,h4{font-family:Manrope,Inter,ui-sans-serif,system-ui,sans-serif!important;letter-spacing:-.055em!important;line-height:1.06!important;color:var(--ink)!important;font-weight:850!important}
h1{font-size:clamp(2.7rem,8vw,7.2rem)!important}
h2{font-size:clamp(2rem,5vw,4rem)!important}
h3{font-size:clamp(1.25rem,2.7vw,1.8rem)!important}
p,li{color:#46536a}
a{color:var(--blue)!important;text-decoration-thickness:1.5px;text-underline-offset:4px}
a:hover{color:var(--orange)!important}
button,.button,[role=button],input[type=submit]{font:inherit!important;font-weight:800!important;border-radius:4px!important;transition:transform .22s cubic-bezier(.2,.8,.2,1),box-shadow .22s,background .22s!important}
button:hover,.button:hover,[role=button]:hover{transform:translateY(-3px) rotate(-.5deg);box-shadow:5px 6px 0 rgba(23,73,209,.16)}
button:active{transform:translateY(0) scale(.98)}
input,select,textarea{background:#fffdf8!important;color:var(--ink)!important;border:1.5px solid #c9c6bc!important;border-radius:4px!important;padding:.8rem 1rem!important}
input:focus,select:focus,textarea:focus{outline:3px solid #1749d133!important;border-color:var(--blue)!important}
img,svg,video{max-width:100%}
hr{border:0;border-top:1px solid var(--line)}
table{border-collapse:collapse;overflow:hidden}
th{background:#1749d1;color:#fff}td,th{padding:.75rem;border-bottom:1px solid var(--line)}
.card,article,.card-item,.lesson-card,.topic-card,.task-card,.feature-card,.experiment-card{background:#fffdf8!important;border:1px solid #d9d5ca!important;border-radius:5px!important;box-shadow:5px 5px 0 #e4e0d5!important;transition:transform .25s,box-shadow .25s!important}
.card:hover,article:hover,.card-item:hover,.lesson-card:hover,.topic-card:hover,.task-card:hover,.feature-card:hover,.experiment-card:hover{transform:translateY(-4px);box-shadow:8px 10px 0 #d9e0f3!important}
section{scroll-margin-top:90px}
::selection{background:var(--lime);color:var(--ink)}
@keyframes rise-in{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:translateY(0)}}
@keyframes drift{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-9px) rotate(2deg)}}
@keyframes orbit{to{transform:rotate(360deg)}}
@keyframes pulse-dot{0%,100%{transform:scale(.8);opacity:.55}50%{transform:scale(1.2);opacity:1}}
@keyframes draw-line{from{stroke-dashoffset:500}to{stroke-dashoffset:0}}
body h1,body h2,body h3{animation:rise-in .65s both}
body .card,body article,body .lesson-card,body .topic-card,body .task-card{animation:rise-in .55s both}
.physics-diagram svg path{stroke-dasharray:500;animation:draw-line 1.4s ease-out both}
@media(max-width:680px){body{font-size:15px!important}h1{font-size:2.7rem!important}button{max-width:100%}}
#ba-launch{position:fixed;right:24px;bottom:94px;z-index:100001;background:var(--blue)!important;color:#fff!important;border:2px solid var(--ink)!important;border-radius:4px!important;padding:16px 22px!important;font-weight:900!important;box-shadow:5px 5px 0 var(--orange)!important;letter-spacing:-.02em}
#ba-launch:hover{transform:translate(-3px,-3px)!important;box-shadow:9px 9px 0 var(--orange)!important}
#ba-shade{display:none;position:fixed;inset:0;z-index:100100;background:rgba(13,25,48,.72);backdrop-filter:blur(9px);padding:clamp(8px,2vw,24px);align-items:center;justify-content:center}
#ba-shade.open{display:flex;animation:rise-in .28s both}
#ba-panel{width:min(1180px,100%);max-height:94vh;overflow:auto;background:var(--paper);color:var(--ink);border:2px solid var(--ink);border-radius:5px;padding:clamp(14px,2.4vw,30px);font:15px/1.6 Manrope,Inter,system-ui,sans-serif;box-shadow:14px 14px 0 var(--orange)}
#ba-panel *{box-sizing:border-box}
#ba-head{display:flex;justify-content:space-between;align-items:center;gap:14px;border-bottom:2px solid var(--ink);padding-bottom:18px}
#ba-panel h2{color:var(--ink)!important;margin:4px 0;font-size:clamp(1.6rem,3vw,2.5rem)!important}
#ba-panel h3{margin:18px 0 9px;color:var(--ink)!important}
#ba-panel p{color:#4b586c}
#ba-panel button{background:var(--blue);color:#fff;border:1.5px solid var(--ink);border-radius:4px;padding:10px 15px;font-weight:850;cursor:pointer;box-shadow:3px 3px 0 var(--ink)}
#ba-panel button:hover{background:var(--orange);color:var(--ink);transform:translate(-2px,-2px);box-shadow:5px 5px 0 var(--ink)}
#ba-panel button:disabled{opacity:.5;cursor:default}
#ba-panel #ba-close{background:var(--lime);color:var(--ink)}
#ba-tabs{display:flex;gap:8px;flex-wrap:nowrap;overflow-x:auto;padding:16px 0;margin:0 0 10px;scrollbar-width:thin}
#ba-tabs button{white-space:nowrap;flex:0 0 auto;background:#fffdf8;color:var(--ink);border:1.5px solid var(--ink);padding:9px 13px;box-shadow:2px 2px 0 #c6c2b8}
#ba-tabs button.active{background:var(--lime);color:var(--ink);box-shadow:3px 3px 0 var(--orange);transform:translate(-1px,-1px)}
#ba-panel input,#ba-panel select{width:100%;background:#fffdf8;color:var(--ink);border:1.5px solid #aaa99f;border-radius:4px;padding:10px 12px;margin:5px 0}
#ba-panel input[type=range]{padding:0;accent-color:var(--blue)}
#ba-panel .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:13px}
#ba-panel .card{background:#fffdf8;border:1.5px solid #d3d0c7;border-radius:4px;padding:16px;margin:10px 0;box-shadow:4px 4px 0 #e2dfd5;animation:rise-in .45s both}
#ba-panel .muted{color:#687489;font-size:13px}
#ba-panel .big{font-size:32px;font-weight:950;color:var(--blue);letter-spacing:-.05em}
#ba-panel .result{background:#e8efff;border:1.5px solid var(--blue);padding:14px;border-radius:4px;margin-top:12px}
#ba-panel .q{font-size:19px;font-weight:800;margin:14px 0;color:var(--ink)}
#ba-panel .bar{height:10px;background:#e1ded4;border-radius:0;overflow:hidden}
#ba-panel .bar span{display:block;height:100%;background:linear-gradient(90deg,var(--blue),var(--orange));border-radius:0;transition:width .8s cubic-bezier(.2,.8,.2,1)}
#ba-panel .svgbox{background:#eef1f7;border:1.5px solid #c6cbd5;border-radius:4px;padding:10px;overflow:hidden}
#ba-panel svg{max-width:100%;height:auto}
#ba-panel .foot{font-size:12px;color:#788194;margin-top:16px}
#ba-panel .stat-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px}
#ba-panel .stat{background:#fffdf8;border:1.5px solid var(--ink);border-radius:4px;padding:14px;box-shadow:3px 3px 0 #d9d6cd}
#ba-panel .stat strong{display:block;color:var(--blue);font-size:30px}
#ba-panel .topic-progress{display:grid;grid-template-columns:minmax(110px,1fr) 2fr 38px;gap:8px;align-items:center;margin:10px 0}
#ba-panel .topic-progress .bar{height:9px}
#ba-panel button:focus-visible,#ba-panel input:focus-visible,#ba-panel select:focus-visible{outline:3px solid var(--orange);outline-offset:3px}
.physics-diagram{margin:14px 0 18px;padding:12px;background:#e9eef8;border:1.5px solid #b8c5dd;border-radius:4px;overflow:hidden}
.physics-diagram svg{display:block;max-width:100%;height:auto}
.physics-diagram svg rect:first-child{fill:#e9eef8;stroke:#9aabc9}
.physics-diagram svg text{fill:#17263d!important}
.diagram-caption{font-size:11px;color:#667184;text-align:right;padding:4px}
.physics-diagram text{user-select:none}
@media(max-width:600px){#ba-panel{padding:13px;border-radius:4px}#ba-launch{right:13px;bottom:88px;padding:13px 17px!important}#ba-head{align-items:flex-start}#ba-tabs{gap:6px}#ba-tabs button{font-size:12px!important;padding:8px 10px}}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{scroll-behavior:auto!important;transition:none!important;animation:none!important}}
`;

const style=document.createElement('style');style.textContent=css;document.head.append(style);
const launch=document.createElement('button');launch.id='ba-launch';launch.textContent='Открыть лабораторию ↗';const shade=document.createElement('div');shade.id='ba-shade';shade.innerHTML='<section id="ba-panel"><header id="ba-head"><div><div class="muted">PHYSICS LAB · УЧЕБНАЯ СРЕДА</div><h2>Центр исследований</h2></div><button id="ba-close">Закрыть ✕</button></header><nav id="ba-tabs"></nav><main id="ba-content"></main><div class="foot">Результаты и прогресс сохраняются локально в браузере.</div></section>';document.body.append(launch,shade);
const tabs=[['sim','🚀 Симуляции'],['lab','🔌 Эксперименты'],['models','🧬 3D-модели'],['formulas','📘 Формулы'],['profile','📊 Мой прогресс'],['bank','📚 Задачи 7 класса'],['daily','⭐ Задача дня']];let tab='sim',exam=null;
const $=q=>shade.querySelector(q);launch.onclick=()=>{shade.classList.add('open');draw()};$('#ba-close').onclick=()=>shade.classList.remove('open');shade.onclick=e=>{if(e.target===shade)shade.classList.remove('open')};
function draw(){const nav=$('#ba-tabs');nav.innerHTML=tabs.map(t=>'<button data-t="'+t[0]+'" class="'+(tab===t[0]?'active':'')+'">'+t[1]+'</button>').join('');nav.querySelectorAll('button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;draw()});const c=$('#ba-content');c.innerHTML=render();wire(c)}
function taskMarkup(q){
  const done=state.bookDone.includes(q[7]);
  const scan=q[17]?'<details class="answer-scan"><summary>Сверить со страницей книги</summary><div class="answer-scan-scroll"><img src="answers/'+q[17]+'.webp" alt="Страница '+q[17]+' с ответом к задаче '+esc(q[7])+'" loading="lazy">'+(q[18]?'<img src="answers/'+q[18]+'.webp" alt="Соседняя страница ключа" loading="lazy">':'')+'</div></details>':'';
  const response=q[16]?'<p class="answer-text">'+esc(q[16])+'</p>':'<p class="muted">Текст ответа не удалось надёжно распознать. Он показан на скане ниже.</p>';
  const answer='<details class="answer-reveal"><summary>Показать ответ и решение <span aria-hidden="true">⌄</span></summary><div class="answer-reveal-body"><p class="muted">'+(q[13]?'Распознанный текст решения':'Распознанный ответ из книги')+' · проверь формулы и числа по скану.</p>'+response+scan+'</div></details>';
  const needsReview=window.__barskovTaskbook7.find(t=>t.id===q[7])?.statementNeedsReview;
  const statement=needsReview?'Текст условия требует сверки. Открой скан страницы сборника ниже.':q[1];
  const source=needsReview?'<details class="problem-source" open><summary>Читать условие на скане <span aria-hidden="true">⌄</span></summary><img src="problem-pages/'+q[6]+'.webp" loading="lazy" alt="Страница '+q[8]+' сборника с задачей '+esc(q[7])+'"></details>':'';
  return '<details class="card"><summary><b>'+esc(q[7])+'</b> · '+esc(q[5])+'<br>'+esc(statement.slice(0,190))+(statement.length>190?'…':'')+'</summary><p>'+esc(statement)+'</p>'+(needsReview?'<p class="ocr-warning">Текст распознан с ошибками. Читай условие и обозначения на скане ниже.</p>':'')+source+window.BarskovAnswerCheck.renderForm(window.__barskovTaskbook7.find(t=>t.id===q[7]))+'<p class="muted">'+esc(q[0])+' · страница сборника '+q[8]+'</p>'+(q[9]?'<p class="muted">📐 На странице есть рисунок или схема</p>':'')+(q[10]===false?'<p class="muted">Формулировку сверь со сканом.</p>':'')+'<p><a href="books/fizika-7-zamyatnin.pdf#page='+q[6]+'" target="_blank" rel="noopener">Открыть условие и рисунок ↗</a></p>'+answer+'<button type="button" data-bookdone="'+esc(q[7])+'">'+(done?'✓ Решено (отменить)':'Отметить решённой')+'</button></details>'
}
function drawBookList(c){const topic=c.querySelector('#banktopic').value,level=c.querySelector('#banklevel').value,term=c.querySelector('#book-search').value.trim().toLowerCase(),all=bank.filter(q=>(topic==='Все главы'||q[0]===topic)&&(level==='Все типы'||q[5]===level)&&(!term||[q[7],q[0],q[1]].join(' ').toLowerCase().includes(term))),size=30,pages=Math.max(1,Math.ceil(all.length/size));taskPage=Math.min(taskPage,pages-1);const page=all.slice(taskPage*size,(taskPage+1)*size);c.querySelector('#banklist').innerHTML='<p class="muted">Показано '+(all.length?taskPage*size+1:0)+'–'+Math.min((taskPage+1)*size,all.length)+' из '+all.length+'</p>'+page.map(taskMarkup).join('')+(all.length?'':'<p class="card">По этому запросу задач нет.</p>');c.querySelector('#book-page-state').textContent='Страница '+(taskPage+1)+' из '+pages;c.querySelector('#book-prev').disabled=taskPage===0;c.querySelector('#book-next').disabled=taskPage>=pages-1;c.querySelector('#book-prev').onclick=()=>{taskPage--;drawBookList(c)};c.querySelector('#book-next').onclick=()=>{taskPage++;drawBookList(c)};c.querySelectorAll('[data-bookdone]').forEach(b=>b.onclick=()=>{const id=b.dataset.bookdone,i=state.bookDone.indexOf(id);if(i<0)state.bookDone.push(id);else state.bookDone.splice(i,1);save();drawBookList(c)})}
function render(){
if(tab==='profile'){let solved=state.bookDone.length;return '<h3>Мой прогресс по сборнику</h3><p class="muted">Отметки сохраняются только в этом браузере. Ответы сверяй с оригинальной страницей.</p><div class="stat-grid"><div class="stat"><strong>'+solved+'</strong>отмечено решёнными</div><div class="stat"><strong>'+bank.length+'</strong>заданий в индексе</div><div class="stat"><strong>'+Math.round(solved/Math.max(1,bank.length)*100)+'%</strong>отмечено</div></div><h3>По главам</h3>'+topics.map(t=>{let ids=bank.filter(q=>q[0]===t).map(q=>q[7]),n=ids.filter(id=>state.bookDone.includes(id)).length,p=Math.round(n/Math.max(1,ids.length)*100);return '<div class="topic-progress"><span>'+esc(t)+'</span><div class="bar"><span style="width:'+p+'%"></span></div><b>'+n+'/'+ids.length+'</b></div>'}).join('')+'<p class="foot">Старые отметки и результаты сохранены в хранилище браузера, но новый каталог их не использует.</p>'}
if(tab==='sim')return '<div class="card"><h3>Симулятор движения тела</h3><p>Меняй начальную скорость и ускорение. Наблюдай, как меняются путь и скорость.</p><div class="grid"><label>Начальная скорость v₀, м/с<input id="v0" type="range" min="0" max="20" value="4"><b id="v0v">4</b></label><label>Ускорение a, м/с²<input id="acc" type="range" min="-4" max="8" value="2"><b id="accv">2</b></label><label>Время t, с<input id="tm" type="range" min="1" max="10" value="5"><b id="tmv">5</b></label></div><div class="result" id="simout"></div><div class="svgbox" id="simsvg"></div><p class="muted">Модель равнопеременного прямолинейного движения: v=v₀+at; s=v₀t+at²/2.</p></div><div class="card"><h3>Свободное падение</h3><p>Измени высоту и оцени время падения (сопротивлением воздуха пренебрегаем).</p><label>Высота, м<input id="height" type="range" min="1" max="100" value="20"></label><div class="big" id="fallout"></div></div>';
if(tab==='lab')return `<div class="card circuit-workspace"><div class="lab-head"><div><h3>Собери электрическую цепь</h3><p>Добавляй элементы, выбирай соединение и замыкай выключатель. Приборы покажут, что происходит в цепи.</p></div><span class="lab-chip">КОНСТРУКТОР</span></div><div class="grid"><label>Напряжение источника U, В<input id="voltage" type="range" min="1" max="24" value="12"><b id="uv">12 В</b></label><label>Сопротивление каждого резистора R, Ом<input id="resistance" type="range" min="1" max="40" value="4"><b id="rv">4 Ом</b></label></div><div class="circuit-toolbar"><b>Добавить элемент</b><button type="button" class="circuit-add" data-part="lamp">＋ Лампочка</button><button type="button" class="circuit-add" data-part="resistor">＋ Резистор</button><button type="button" class="circuit-add" data-part="ammeter">＋ Амперметр</button><button type="button" class="circuit-add" data-part="voltmeter">＋ Вольтметр</button><label class="circuit-mode-label">Соединение<select id="circuit-mode"><option value="series">Последовательное</option><option value="parallel">Параллельное</option><option value="mixed">Смешанное</option></select></label><button type="button" id="circuit-switch" class="circuit-switch" aria-pressed="true">Выключатель: замкнут</button></div><p class="muted" id="circuit-layout-note" hidden>Первый потребитель стоит последовательно, остальные образуют параллельные ветви.</p><div id="circuit-parts" class="circuit-parts" aria-live="polite"></div><div class="svgbox circuit-board"><svg id="circuit-diagram" viewBox="0 0 760 270" role="img" aria-label="Схема собранной электрической цепи"></svg></div><div class="result" id="circuitout" aria-live="polite"></div><p class="muted">Подсказка: амперметр включают последовательно, вольтметр — параллельно участку цепи. В модели приборы идеальные.</p></div><div class="card"><h3>Тепловой эксперимент</h3><p>Измени массу воды и нагрев, чтобы рассчитать количество полученной теплоты.</p><label>Масса воды, кг<input id="mass" type="range" min="1" max="5" value="1"></label><label>Изменение температуры, °C<input id="delta" type="range" min="1" max="80" value="20"></label><div id="heatout" class="result"></div></div>`;
if(tab==='models')return '<div class="grid"><div class="card"><h3>Модель атома</h3><div class="svgbox"><svg viewBox="0 0 300 210"><ellipse cx="150" cy="105" rx="120" ry="48" fill="none" stroke="#ffd400" stroke-width="3" transform="rotate(0 150 105)"/><ellipse cx="150" cy="105" rx="120" ry="48" fill="none" stroke="#75b9ff" stroke-width="3" transform="rotate(60 150 105)"/><ellipse cx="150" cy="105" rx="120" ry="48" fill="none" stroke="#6bd7bd" stroke-width="3" transform="rotate(120 150 105)"/><circle cx="150" cy="105" r="15" fill="#ffd400"/><circle cx="270" cy="105" r="7" fill="#fff"/><circle cx="90" cy="53" r="7" fill="#fff"/><circle cx="92" cy="156" r="7" fill="#fff"/></svg></div><p>Условная схема атома: ядро и электроны. Не в масштабе.</p></div><div class="card"><h3>Магнитное поле</h3><div class="svgbox"><svg viewBox="0 0 300 210"><rect x="95" y="75" width="110" height="60" rx="8" fill="#263e61" stroke="#ffd400" stroke-width="3"/><text x="120" y="112" fill="#fff" font-size="24">N</text><text x="175" y="112" fill="#fff" font-size="24">S</text>'+[0,1,2,3].map((n)=>'<path d="M'+(100-n*12)+' 75 C'+(40-n*12)+' 10 '+(260+n*12)+' 10 '+(200+n*12)+' 75" fill="none" stroke="#78baff" stroke-width="2"/><path d="M'+(100-n*12)+' 135 C'+(40-n*12)+' 200 '+(260+n*12)+' 200 '+(200+n*12)+' 135" fill="none" stroke="#78baff" stroke-width="2"/>').join('')+'</svg></div><p>Силовые линии магнитного поля вне магнита идут от северного полюса к южному.</p></div><div class="card"><h3>Линза и лучи</h3><div class="svgbox"><svg viewBox="0 0 300 170"><path d="M150 15 Q115 85 150 155 Q185 85 150 15" fill="#78baff" fill-opacity=".25" stroke="#ffd400" stroke-width="3"/><path d="M15 35 H150 L260 65 M15 85 H150 H260 M15 135 H150 L260 105" fill="none" stroke="#ffca55" stroke-width="2"/><path d="M260 65 L250 59 M260 65 L250 71 M260 105 L250 99 M260 105 L250 111" stroke="#ffca55" stroke-width="2"/></svg></div><p>Схема прохождения лучей через собирающую линзу.</p></div></div><p class="muted">Это учебные схематические 2D-модели, а не физически точная 3D-симуляция.</p>';
if(tab==='formulas')return '<h3>Умная тетрадь формул</h3><input id="formula-search" placeholder="Найти формулу или величину..."><div id="formula-list"></div>';
if(tab==='bank')return '<h3>Задачник 7 класса · '+bank.length+' задач</h3><p class="muted">Сборник М. Ю. Замятнина «Основы механики». В конце книги есть ответы ко всем задачам и подробные решения для 24 олимпиадных задач приложения. Текст распознан автоматически; формулы, числа и рисунки сверяй со сканами.</p><div class="grid"><label>Поиск по номеру или тексту<input id="book-search" type="search" placeholder="Например, 2.45 или скорость"></label><label>Глава<select id="banktopic"><option>Все главы</option>'+topics.map(t=>'<option>'+esc(t)+'</option>').join('')+'</select></label><label>Тип задач<select id="banklevel"><option>Все типы</option><option>Тренировочная</option><option>Олимпиадная</option><option>Нужна сверка</option></select></label></div><div id="banklist"></div><div class="grid"><button id="book-prev">← Назад</button><div class="muted" id="book-page-state"></div><button id="book-next">Дальше →</button></div>'
if(tab==='daily'){if(!bank.length)return '<div class="card">Задача дня загружается…</div>';let d=new Date().toISOString().slice(0,10),idx=[...d].reduce((a,ch)=>a+ch.charCodeAt(0),0)%bank.length,q=bank[idx];return '<div class="card"><div class="muted">ЗАДАЧА ИЗ СБОРНИКА · '+new Date().toLocaleDateString('ru-RU')+'</div><h3>Задача дня</h3><p>Реши её на бумаге, затем отметь вручную. Полная страница со схемой откроется в оригинальном сборнике.</p>'+taskMarkup(q)+'</div>'}
return '<h3>Повторение ошибок</h3><p class="muted">Попробуй решить задачу повторно, прежде чем открывать объяснение.</p>'+(state.mistakes.length?state.mistakes.slice().map((m,i)=>({m,i})).reverse().map(x=>'<div class="card"><b>'+esc(x.m.q)+'</b><p>Твой ответ: '+esc(x.m.g)+' · верный: '+x.m.a+' '+esc(x.m.u)+'</p><button data-retry="'+x.i+'">Решить ещё раз</button><div id="retry-area-'+x.i+'"></div></div>').join(''):'<div class="card">Пока ошибок нет. Неверные ответы из контрольных и банка будут сохраняться здесь.</div>');
}
const formulas=[['Скорость','v=s/t','Путь разделить на время','м/с'],['Плотность','ρ=m/V','Масса разделить на объём','кг/м³'],['Второй закон Ньютона','F=ma','Сила равна массе, умноженной на ускорение','Н'],['Давление','p=F/S','Сила разделить на площадь','Па'],['Давление жидкости','p=ρgh','Плотность × g × глубина','Па'],['Работа','A=Fs','Сила × путь','Дж'],['Мощность','P=A/t','Работа разделить на время','Вт'],['Кинетическая энергия','E=mv²/2','Половина произведения массы на квадрат скорости','Дж'],['Количество теплоты','Q=cmΔt','Удельная теплоёмкость × масса × изменение температуры','Дж'],['Закон Ома','I=U/R','Напряжение разделить на сопротивление','А'],['Электрическая мощность','P=UI','Напряжение × сила тока','Вт'],['Заряд','q=It','Сила тока × время','Кл'],['Частота','ν=1/T','Единица разделить на период','Гц'],['Угол отражения','α отражения = α падения','Угол отражения равен углу падения','°'],['Оптическая сила','D=1/F','Единица разделить на фокусное расстояние в метрах','дптр']];
function physicsDiagram(topic){
const common='font-family:Arial,sans-serif;font-size:13px;fill:#dce7f7';
const base='<rect x="1" y="1" width="498" height="132" rx="12" fill="#0c1728" stroke="#30445f"/>';
let art='';
if(topic==='Механика')art='<path d="M35 105H465" stroke="#8da4c2" stroke-width="3"/><rect x="210" y="69" width="68" height="34" rx="5" fill="#f4c84a"/><path d="M245 65V25m0 0l-7 11m7-11l7 11" stroke="#69c5ff" stroke-width="3" fill="none"/><path d="M285 86H390m0 0l-10 -7m10 7l-10 7" stroke="#69c5ff" stroke-width="3" fill="none"/><text x="255" y="18" style="'+common+'">N</text><text x="335" y="76" style="'+common+'">v, F</text><text x="206" y="123" style="'+common+'">тело</text>';
else if(topic==='Работа и энергия')art='<path d="M65 108L245 32L435 108Z" fill="#1b3854" stroke="#7ea7d5" stroke-width="3"/><rect x="200" y="48" width="38" height="25" rx="4" transform="rotate(-23 219 60)" fill="#f4c84a"/><path d="M219 45L265 26m0 0l-12 0m12 0l-5 10" stroke="#69c5ff" stroke-width="3" fill="none"/><text x="278" y="25" style="'+common+'">A = Fs</text><text x="70" y="124" style="'+common+'">h</text><text x="350" y="124" style="'+common+'">путь s</text>';
else if(topic==='Давление')art='<path d="M145 20V111H355V20" fill="#163a55" stroke="#8da4c2" stroke-width="3"/><path d="M148 48H352V108H148Z" fill="#1d78a1" opacity=".65"/><path d="M250 32V96m0 0l-7 -12m7 12l7 -12" stroke="#f4c84a" stroke-width="3" fill="none"/><path d="M145 48H355" stroke="#69c5ff" stroke-width="2" stroke-dasharray="5 4"/><text x="270" y="82" style="'+common+'">h</text><text x="365" y="54" style="'+common+'">p = ρgh</text><text x="164" y="40" style="'+common+'">жидкость</text>';
else if(topic==='Тепловые явления')art='<rect x="82" y="28" width="125" height="78" rx="8" fill="#1b3854" stroke="#69c5ff" stroke-width="2"/><rect x="292" y="28" width="125" height="78" rx="8" fill="#543022" stroke="#f4a44a" stroke-width="2"/><path d="M220 67H280m0 0l-10 -8m10 8l-10 8" stroke="#f4c84a" stroke-width="4" fill="none"/><text x="118" y="72" style="'+common+'">холоднее</text><text x="324" y="72" style="'+common+'">теплее</text><text x="220" y="25" style="'+common+'">Q</text><text x="186" y="124" style="'+common+'">тепло передаётся к более холодному телу</text>';
else if(topic==='Электричество')art='<path d="M90 35H195m110 0H410V104H90V35" stroke="#f4c84a" stroke-width="3" fill="none"/><path d="M195 35l8 -13v26l8 -26v26l8 -26v26l8 -13h78" stroke="#69c5ff" stroke-width="3" fill="none"/><path d="M90 52V87m-12 -25h24m-18 17h12" stroke="#f4c84a" stroke-width="3"/><text x="225" y="17" style="'+common+'">R</text><text x="55" y="105" style="'+common+'">U</text><text x="350" y="91" style="'+common+'">I →</text><text x="160" y="125" style="'+common+'">замкнутая цепь</text>';
else if(topic==='Оптика')art='<path d="M250 16V116" stroke="#aabbd3" stroke-width="3" stroke-dasharray="5 4"/><path d="M35 104L250 55L450 18" stroke="#f4c84a" stroke-width="3" fill="none"/><path d="M35 104L250 55L450 92" stroke="#69c5ff" stroke-width="3" fill="none"/><text x="55" y="94" style="'+common+'">падающий луч</text><text x="340" y="14" style="'+common+'">отражённый</text><text x="260" y="124" style="'+common+'">нормаль</text>';
else if(topic==='Колебания и волны')art='<path d="M30 70H470M50 20V115" stroke="#8da4c2" stroke-width="2"/><path d="M50 70 C85 5 120 5 155 70S225 135 260 70S330 5 365 70S435 135 470 70" stroke="#69c5ff" stroke-width="3" fill="none"/><path d="M50 116V122M155 116V122M260 116V122" stroke="#f4c84a" stroke-width="2"/><text x="92" y="20" style="'+common+'">λ</text><text x="390" y="55" style="'+common+'">y(t)</text><text x="435" y="126" style="'+common+'">x</text>';
else art='<circle cx="250" cy="68" r="13" fill="#f4c84a"/><circle cx="250" cy="68" r="47" fill="none" stroke="#69c5ff" stroke-width="2" stroke-dasharray="5 4"/><circle cx="250" cy="21" r="6" fill="#7bd3ff"/><path d="M250 68L297 68" stroke="#f4c84a" stroke-width="2"/><text x="270" y="60" style="'+common+'">r</text><text x="270" y="101" style="'+common+'">орбита</text><text x="18" y="124" style="'+common+'">Небесное тело и орбита</text>';
return '<div class="physics-diagram" role="img" aria-label="Учебная схема: '+topic+'"><svg viewBox="0 0 500 134" width="100%" height="134" xmlns="http://www.w3.org/2000/svg">'+base+art+'</svg><div class="diagram-caption">Схема к теме · условное изображение, не в масштабе</div></div>';
}
function questionUI(q,id,hints){return '<div class="q">'+esc(q[1])+'</div><div class="physics-diagram">'+physicsDiagram(q[0])+'</div><div class="muted">Ответ: '+esc(q[3])+'</div><input id="'+id+'ans" type="number" step="any" placeholder="Введи числовой ответ"><button id="'+id+'check">Проверить</button><div id="'+id+'feedback"></div>'}
function evaluate(q,raw){const n=Number(raw),ok=raw!==''&&Number.isFinite(n)&&Math.abs(n-q[2])<Math.max(.02,Math.abs(q[2])*.01);return ok}
function attachQuestion(c,q,id,award=10){c.querySelector('#'+id+'check').onclick=()=>{let raw=c.querySelector('#'+id+'ans').value;if(raw==='')return;let ok=evaluate(q,raw);c.querySelector('#'+id+'feedback').className='result';c.querySelector('#'+id+'feedback').innerHTML=(ok?'<b>Верно! +'+award+' XP</b>':'<b>Пока неверно.</b>')+'<p>'+esc(q[4])+'</p>';if(ok){state.xp+=award;state.done.push(q[0]);}else state.mistakes.push({q:q[1],g:raw,a:q[2],u:q[3],e:q[4]});save();c.querySelector('#'+id+'check').disabled=true}}
function wire(c){
if(tab==='profile'){}
if(tab==='sim'){let update=()=>{let v=+c.querySelector('#v0').value,a=+c.querySelector('#acc').value,t=+c.querySelector('#tm').value,s=v*t+a*t*t/2,vf=v+a*t;['v0','acc','tm'].forEach(id=>c.querySelector('#'+id+'v').textContent=c.querySelector('#'+id).value);c.querySelector('#simout').innerHTML='Скорость через '+t+' с: <b>'+vf.toFixed(2)+' м/с</b><br>Перемещение: <b>'+s.toFixed(2)+' м</b><br>Ускорение: <b>'+a+' м/с²</b>';let x=Math.max(15,Math.min(290,15+s*2));c.querySelector('#simsvg').innerHTML='<svg viewBox="0 0 320 75"><path d="M10 55 H310" stroke="#789" stroke-width="3"/><rect x="'+x+'" y="30" width="24" height="18" rx="4" fill="#ffd400"/><circle cx="'+(x+6)+'" cy="51" r="4" fill="#fff"/><circle cx="'+(x+19)+'" cy="51" r="4" fill="#fff"/><text x="10" y="18" fill="#fff">Старт</text><text x="260" y="18" fill="#ffd400">Движение →</text></svg>';};c.querySelectorAll('#v0,#acc,#tm').forEach(x=>x.oninput=update);update();let fall=()=>{let h=+c.querySelector('#height').value;c.querySelector('#fallout').textContent='Высота '+h+' м · время падения ≈ '+Math.sqrt(2*h/9.81).toFixed(2)+' с';};c.querySelector('#height').oninput=fall;fall()}
if(tab==='lab'){
const circuitCss='.lab-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}.lab-chip{font-size:10px;font-weight:900;letter-spacing:.08em;padding:6px 9px;border-radius:99px;background:#d7f36a;color:#17263d}.circuit-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:16px 0}.circuit-toolbar>b{width:100%;font-size:12px}.circuit-add,.circuit-switch{border:1px solid currentColor;border-radius:9px;padding:8px 11px;font:inherit;font-size:12px;font-weight:800;cursor:pointer;background:rgba(255,255,255,.08);color:inherit}.circuit-add:hover,.circuit-switch:hover{transform:translateY(-1px)}.circuit-mode-label{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:800}.circuit-mode-label select{max-width:180px}.circuit-switch{background:#d7f36a;color:#17263d}.circuit-parts{display:flex;gap:7px;flex-wrap:wrap;min-height:34px;margin:10px 0}.circuit-part{display:inline-flex;align-items:center;gap:7px;padding:6px 9px;border-radius:8px;background:rgba(23,38,61,.08);font-size:12px;font-weight:800}.circuit-part button{border:0;border-radius:50%;width:20px;height:20px;background:#f04435;color:white;font-weight:900;cursor:pointer}.circuit-board{overflow:hidden}.circuit-board svg{display:block;width:100%;min-width:320px;color:inherit}.circuit-board text{font-family:inherit}@media(max-width:600px){.circuit-mode-label{width:100%;justify-content:space-between}.circuit-toolbar{gap:6px}.circuit-add,.circuit-switch{font-size:11px;padding:7px 8px}}';
if(!document.getElementById('circuit-styles')){const cs=document.createElement('style');cs.id='circuit-styles';cs.textContent=circuitCss;document.head.append(cs);}

const names={lamp:'Лампочка',resistor:'Резистор',ammeter:'Амперметр',voltmeter:'Вольтметр'};
let parts=['lamp','resistor'],closed=true;const maxParts=5;
const escPart=s=>String(s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
function renderCircuit(){
const u=+c.querySelector('#voltage').value,r=+c.querySelector('#resistance').value,mode=c.querySelector('#circuit-mode').value;
const loads=parts.filter(p=>p==='lamp'||p==='resistor');
const rs=loads.map(p=>p==='lamp'?6:r);
const mixed=mode==='mixed';
const ready=loads.length>=(mixed?3:1);
const seriesSum=values=>values.reduce((sum,value)=>sum+value,0);
const parallelSum=values=>1/values.reduce((sum,value)=>sum+1/value,0);
const req=!ready?0:mode==='series'?seriesSum(rs):mixed?rs[0]+parallelSum(rs.slice(1)):parallelSum(rs);
c.querySelector('#circuit-layout-note').hidden=!mixed;
const current=closed&&req>0?u/req:0,power=current*current*req;
c.querySelector('#uv').textContent=u+' В';c.querySelector('#rv').textContent=r+' Ом';
c.querySelector('#circuit-switch').textContent='Выключатель: '+(closed?'замкнут':'разомкнут');
c.querySelector('#circuit-switch').setAttribute('aria-pressed',String(closed));
c.querySelector('#circuit-parts').innerHTML=parts.map((p,i)=>'<span class="circuit-part">'+names[p]+' <button type="button" data-remove="'+i+'" aria-label="Убрать '+names[p]+'">×</button></span>').join('')||'<span class="muted">Добавь элементы из панели выше.</span>';c.querySelectorAll('.circuit-add').forEach(btn=>{btn.disabled=parts.length>=maxParts||(['ammeter','voltmeter'].includes(btn.dataset.part)&&parts.includes(btn.dataset.part));btn.title=parts.length>=maxParts?'Максимум 5 элементов в схеме':btn.disabled?'Прибор уже установлен':''});
// The voltmeter measures the complete load; the ammeter measures total current.
const wire=current>0?'#64e4d7':'#859ab3', ink='#a2c2ea';
const line=(x1,y1,x2,y2)=>'<path d="M'+x1+' '+y1+' L'+x2+' '+y2+'" fill="none" stroke="'+wire+'" stroke-width="4"/>';
const symbol=(part,x,y,vertical=false)=>{
  const shape=part==='lamp'?'<circle r="15" fill="'+(current>0?'#ffda76':'#526782')+'" stroke="'+ink+'" stroke-width="3"/><path d="M-9 -9 L9 9 M9 -9 L-9 9" stroke="'+ink+'" stroke-width="3"/>':'<rect x="-20" y="-12" width="40" height="24" fill="#d9e8ff" stroke="'+ink+'" stroke-width="3"/>';
  return '<g transform="translate('+x+' '+y+')'+(vertical?' rotate(90)':'')+'">'+shape+'</g>';
};
const meter=(letter,x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="16" fill="#152742" stroke="'+ink+'" stroke-width="3"/><text x="'+x+'" y="'+(y+6)+'" text-anchor="middle" fill="'+ink+'" font-size="17" font-weight="bold">'+letter+'</text>';
let diagram='<text x="40" y="22" fill="currentColor" font-size="13">Источник '+u+' В · лампа 6 Ом · резистор '+r+' Ом</text>';
diagram+=line(40,50,40,130)+line(40,150,40,280)+line(40,280,340,280)+line(390,280,720,280)+line(720,280,720,50)+line(720,50,605,50);
diagram+='<path d="M23 130 H57 M30 150 H50" stroke="'+ink+'" stroke-width="4"/><circle cx="340" cy="280" r="4" fill="'+ink+'"/><circle cx="390" cy="280" r="4" fill="'+ink+'"/><path d="M340 280 L'+(closed?'390 280':'384 258')+'" stroke="'+ink+'" stroke-width="4"/><text x="365" y="310" text-anchor="middle" fill="currentColor" font-size="12">'+(closed?'замкнуто':'разомкнуто')+'</text>';
if(parts.includes('ammeter')) diagram+=line(40,50,84,50)+meter('A',100,50)+line(116,50,155,50);
else diagram+=line(40,50,155,50);
if(mode==='series'){
  if(loads.length){
    const gap=450/loads.length;
    loads.forEach((part,i)=>{const x=155+gap*(i+.5),w=part==='lamp'?15:20; diagram+=line(155+gap*i,50,x-w,50)+symbol(part,x,50)+line(x+w,50,155+gap*(i+1),50);});
  } else diagram+='<text x="380" y="55" text-anchor="middle" fill="currentColor" font-size="13">Добавь потребитель</text>';
} else if(ready){
  const branchStart=mixed?300:155;
  const branches=mixed?loads.slice(1):loads;
  if(mixed){
    const w=loads[0]==='lamp'?15:20;
    diagram+=line(155,50,225-w,50)+symbol(loads[0],225,50)+line(225+w,50,branchStart,50);
  }
  const ys=branches.map((_,i)=>85+i*105/Math.max(1,branches.length-1));
  diagram+=line(branchStart,50,branchStart,ys.at(-1))+line(605,50,605,ys.at(-1));
  const x=(branchStart+605)/2;
  branches.forEach((part,i)=>{
    const y=ys[i],w=part==='lamp'?15:20;
    diagram+=line(branchStart,y,x-w,y)+symbol(part,x,y)+line(x+w,y,605,y);
  });
} else diagram+='<text x="380" y="55" text-anchor="middle" fill="currentColor" font-size="13">'+(mixed?'Нужны три потребителя':'Добавь потребитель')+'</text>';
if(parts.includes('voltmeter')) diagram+=line(155,50,155,230)+line(155,230,364,230)+meter('V',380,230)+line(396,230,605,230)+line(605,230,605,50);
c.querySelector('#circuit-diagram').setAttribute('viewBox','0 0 760 320');
c.querySelector('#circuit-diagram').innerHTML=diagram;
const modeText={series:'последовательное',parallel:'параллельное',mixed:'смешанное'}[mode];
const meters=(parts.includes('ammeter')?'<br>Показание амперметра: <b>'+(current).toFixed(2)+' А</b>':'')+(parts.includes('voltmeter')?'<br>Показание вольтметра: <b>'+((closed&&req>0)?u:0).toFixed(2)+' В</b>':'');c.querySelector('#circuitout').innerHTML=ready?(closed?'Эквивалентное сопротивление: <b>'+req.toFixed(2)+' Ом</b><br>Сила тока: <b>'+current.toFixed(2)+' А</b><br>Мощность цепи: <b>'+power.toFixed(2)+' Вт</b><br>Тип соединения: '+modeText+'. Закон Ома: I = U/R.': '<b>Цепь разомкнута.</b> Сила тока равна 0 А. Замкни выключатель, чтобы запустить ток.')+meters:mixed?'<b>Добавь хотя бы три потребителя.</b> Один будет стоять последовательно с двумя параллельными ветвями.':'<b>Цепь не собрана.</b> Добавь лампочку или резистор, чтобы появился потребитель.';
}
c.querySelectorAll('.circuit-add').forEach(btn=>btn.onclick=()=>{if(parts.length>=maxParts)return;parts.push(btn.dataset.part);renderCircuit()});
c.querySelector('#circuit-parts').onclick=e=>{const b=e.target.closest('[data-remove]');if(!b)return;parts.splice(+b.dataset.remove,1);renderCircuit()};
c.querySelector('#circuit-switch').onclick=()=>{closed=!closed;renderCircuit()};
c.querySelector('#circuit-mode').onchange=renderCircuit;
c.querySelectorAll('#voltage,#resistance').forEach(x=>x.oninput=renderCircuit);
let heat=()=>{let m=+c.querySelector('#mass').value,d=+c.querySelector('#delta').value;c.querySelector('#heatout').innerHTML='Q = cmΔt = 4200·'+m+'·'+d+' = <b>'+(4200*m*d/1000).toFixed(1)+' кДж</b>.'};
c.querySelectorAll('#mass,#delta').forEach(x=>x.oninput=heat);
renderCircuit();heat()
}
if(tab==='formulas'){let draw=()=>{let q=c.querySelector('#formula-search').value.toLowerCase();c.querySelector('#formula-list').innerHTML=formulas.filter(f=>f.join(' ').toLowerCase().includes(q)).map(f=>'<div class="card"><b>'+esc(f[0])+'</b><div class="big">'+esc(f[1])+'</div><p>'+esc(f[2])+'</p><span class="muted">Единица: '+esc(f[3])+'</span></div>').join('')};c.querySelector('#formula-search').oninput=draw;draw()}
if(tab==='bank'){taskPage=0;let draw=()=>drawBookList(c);c.querySelector('#banktopic').onchange=draw;c.querySelector('#banklevel').onchange=draw;c.querySelector('#book-search').oninput=()=>{taskPage=0;draw()};draw()}
if(tab==='daily')c.querySelectorAll('[data-bookdone]').forEach(b=>b.onclick=()=>{const id=b.dataset.bookdone,i=state.bookDone.indexOf(id);if(i<0)state.bookDone.push(id);else state.bookDone.splice(i,1);save();draw()});
if(['bank','daily','profile'].includes(tab)&&!bank.length)ensureTaskbook().then(()=>draw()).catch(()=>{const list=c.querySelector('#banklist');if(list)list.textContent='Не удалось загрузить задачи. Обнови страницу и попробуй снова.'});
}
draw();
})();
