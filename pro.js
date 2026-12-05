(()=>{'use strict';
if(window.__barskovPro)return;window.__barskovPro=true;
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='barskov_pro_v1',load=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){return {}}};
let data=Object.assign({student:{name:'',grade:'8',goal:'Олимпиада'},classes:[],experiments:[],assignments:[],completed:[]},load());
let cloudClient=null,cloudUser=null,cloudStatus='Supabase не настроен',cloudBusy=false,cloudPending=false,cloudWriteStamp=0,cloudTimer=0,cloudChannel=null,authSubscription=null;
function snapshot(){return {pro:data,academy:localStorage.getItem('barskov_academy_v1'),plus:localStorage.getItem('barskov_plus_v1')}}
function applySnapshot(x){if(!x)return;if(x.pro&&typeof x.pro==='object')data=Object.assign(data,x.pro);if(typeof x.academy==='string')localStorage.setItem('barskov_academy_v1',x.academy);if(typeof x.plus==='string')localStorage.setItem('barskov_plus_v1',x.plus);localStorage.setItem(KEY,JSON.stringify(data))}
function save(){data.updatedAt=Date.now();localStorage.setItem(KEY,JSON.stringify(data));if(cloudClient&&cloudUser){clearTimeout(cloudTimer);cloudTimer=setTimeout(()=>syncCloud(false),900)}}
function showCloudStatus(){const el=$('#pro-cloud-status');if(el)el.textContent=cloudStatus}
async function syncCloud(preferRemote=false){
 if(!cloudClient||!cloudUser)return;
 if(cloudBusy){cloudPending=true;return}
 cloudBusy=true;cloudStatus='Синхронизация…';showCloudStatus();
 try{
  const uid=cloudUser.id;
  const {data:row,error}=await cloudClient.from('user_data').select('payload,updated_at').eq('user_id',uid).maybeSingle();
  if(error)throw error;
  if(!cloudUser||cloudUser.id!==uid)return;
  const localStamp=Number(data.updatedAt||0),remoteStamp=row?Date.parse(row.updated_at)||0:0;
  if(row&&preferRemote&&localStamp===0){applySnapshot(row.payload);data.updatedAt=remoteStamp;localStorage.setItem(KEY,JSON.stringify(data))}
  else if(row&&remoteStamp>localStamp&&!cloudPending){applySnapshot(row.payload);data.updatedAt=remoteStamp;localStorage.setItem(KEY,JSON.stringify(data))}
  else{
   const writeStamp=Math.max(Date.now(),localStamp+1);
   const payload=snapshot();
   cloudWriteStamp=writeStamp;
   const {error:writeError}=await cloudClient.from('user_data').upsert({user_id:uid,payload,updated_at:new Date(writeStamp).toISOString()},{onConflict:'user_id'});
   if(writeError)throw writeError;
   if(Number(data.updatedAt||0)<=writeStamp){data.updatedAt=writeStamp;localStorage.setItem(KEY,JSON.stringify(data))}
  }
  cloudStatus='Облако синхронизировано · '+new Date().toLocaleTimeString('ru-RU');
 }catch(e){cloudStatus='Ошибка облака: '+(e.message||'проверь настройки Supabase')}
 finally{
  cloudBusy=false;cloudWriteStamp=0;showCloudStatus();
  if(cloudPending&&cloudClient&&cloudUser){cloudPending=false;clearTimeout(cloudTimer);cloudTimer=setTimeout(()=>syncCloud(false),120)}
 }
}
async function initCloud(){
 const cfg=window.BARSKOV_SUPABASE||{};
 if(!cfg.url||!cfg.anonKey){cloudStatus='Добавь Project URL и anon/publishable key в supabase-config.js';return}
 try{
  if(!window.supabase?.createClient)await new Promise((resolve,reject)=>{const sc=document.createElement('script');sc.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';sc.onload=resolve;sc.onerror=()=>reject(new Error('Не загрузился Supabase SDK'));document.head.append(sc)});
  cloudClient=window.supabase.createClient(cfg.url,cfg.anonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  const {data:sessionData,error}=await cloudClient.auth.getSession();if(error)throw error;
  if(sessionData.session){const refreshed=await cloudClient.auth.refreshSession();if(!refreshed.error&&refreshed.data.session)sessionData.session=refreshed.data.session}
  cloudUser=sessionData.session?.user||null;
  cloudStatus=cloudUser?'Вход выполнен: '+cloudUser.email:'Supabase подключён · войди или зарегистрируйся';
  if(cloudUser){await syncCloud(false);watchCloud()}
  if(authSubscription)authSubscription.unsubscribe();
  const authResult=cloudClient.auth.onAuthStateChange((event,session)=>{
   cloudUser=session?.user||null;
   cloudStatus=cloudUser?'Вход выполнен: '+cloudUser.email:'Вы не вошли';
   if(cloudUser){setTimeout(()=>{syncCloud(false);watchCloud()},0)}else if(cloudChannel){cloudClient.removeChannel(cloudChannel);cloudChannel=null}
   showCloudStatus();
  });
  authSubscription=authResult.data.subscription;
 }catch(e){cloudStatus='Не удалось подключить Supabase: '+(e.message||e);console.error(e)}
}
function watchCloud(){
 if(!cloudClient||!cloudUser)return;
 if(cloudChannel)cloudClient.removeChannel(cloudChannel);
 const watchedUser=cloudUser.id;
 cloudChannel=cloudClient.channel('user-data-'+watchedUser).on('postgres_changes',{event:'*',schema:'public',table:'user_data',filter:'user_id=eq.'+watchedUser},payload=>{
  if(!cloudUser||cloudUser.id!==watchedUser||!payload.new)return;
  const stamp=Date.parse(payload.new.updated_at)||0;
  if(cloudBusy){if(stamp>Math.max(Number(data.updatedAt||0),cloudWriteStamp))cloudPending=true;return;}
  if(stamp>Number(data.updatedAt||0)){applySnapshot(payload.new.payload);data.updatedAt=stamp;localStorage.setItem(KEY,JSON.stringify(data));cloudStatus='Получены изменения с другого устройства';showCloudStatus();if(tab==='student'||tab==='teacher')draw()}
 }).subscribe();
}

const topics=['Механика','Работа и энергия','Давление','Тепловые явления','Электричество','Оптика','Колебания и волны','Астрономия и эксперименты'];
const css='.pro-launch{position:fixed;left:18px;bottom:18px;z-index:99989;background:#1749d1;color:white;border:2px solid #17263d;padding:13px 18px;font-weight:900;box-shadow:5px 5px 0 #ff6b35;cursor:pointer}.pro-shade{display:none;position:fixed;inset:0;z-index:999999;background:#08111ded;padding:14px;align-items:center;justify-content:center}.pro-shade.open{display:flex}.pro-panel{width:min(1120px,100%);height:min(92vh,900px);overflow:auto;background:#f5f2e9;color:#17263d;border:2px solid #17263d;padding:18px;box-shadow:10px 10px 0 #1749d1;font:14px/1.5 system-ui}.pro-panel *{box-sizing:border-box}.pro-head{display:flex;justify-content:space-between;align-items:center;gap:12px;border-bottom:1px solid #c9c6bc;padding-bottom:12px}.pro-head h2{margin:0;font-size:25px;letter-spacing:-.05em}.pro-close,.pro-btn{border:1.5px solid #17263d;background:#1749d1;color:white;padding:10px 14px;font-weight:900;cursor:pointer;box-shadow:3px 3px 0 #ff6b35}.pro-btn.alt{background:#fffdf8;color:#17263d;box-shadow:3px 3px 0 #d9d5ca}.pro-tabs{display:flex;gap:7px;overflow:auto;padding:13px 0}.pro-tabs button{white-space:nowrap;border:1px solid #bcb8ad;background:#fffdf8;padding:9px 12px;font-weight:850;cursor:pointer}.pro-tabs button.active{background:#17263d;color:white}.pro-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px}.pro-card{background:#fffdf8;border:1px solid #d0ccc1;padding:14px;box-shadow:3px 3px 0 #e4e0d5}.pro-card h3{margin:0 0 8px}.pro-panel input,.pro-panel select,.pro-panel textarea{width:100%;padding:10px;border:1px solid #bdb9af;background:white;color:#17263d;margin:5px 0 10px}.pro-panel label{display:block;font-weight:800}.pro-muted{color:#697487;font-size:12px}.pro-stage{height:390px;background:#08172d;position:relative;margin:12px 0;border:1px solid #263d60;touch-action:pan-y}.pro-stage canvas{width:100%;height:100%;display:block}.pro-controls{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}.pro-readout{padding:10px;background:#eaf0ff;border-left:4px solid #1749d1;margin:10px 0}.pro-table{width:100%;border-collapse:collapse}.pro-table td,.pro-table th{border-bottom:1px solid #ddd;padding:8px;text-align:left}.pro-chip{display:inline-block;background:#eaf0ff;padding:3px 8px;margin:2px;font-size:11px;font-weight:800}.pro-ok{color:#187346}.pro-warn{color:#a85c00}.pro-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.pro-graph{width:100%;height:190px;background:#fff;border:1px solid #d0ccc1}.pro-panel details{background:#fffdf8;border:1px solid #ddd;padding:10px;margin:7px 0}.pro-panel summary{cursor:pointer;font-weight:850}@media(max-width:600px){.pro-shade{padding:4px}.pro-panel{height:96vh;padding:10px}.pro-stage{height:300px}.pro-launch{left:10px;bottom:10px}}';
const style=document.createElement('style');style.textContent=css;document.head.append(style);
const launch=document.createElement('button');launch.className='pro-launch';launch.textContent='⚡ Физика PRO';
const shade=document.createElement('div');shade.className='pro-shade';shade.innerHTML='<section class="pro-panel"><header class="pro-head"><div><div class="pro-muted">ФИЗИКА С БАРСКОВЫМ · PRO</div><h2>Исследуй. Измеряй. Развивайся.</h2></div><button class="pro-close">Закрыть ✕</button></header><nav class="pro-tabs"></nav><main id="pro-content"></main></section>';
document.body.append(launch,shade);
const tabs=[['3d','🧊 3D-движок'],['labs','🧪 Лабораторные'],['student','🎓 Ученик'],['teacher','🧑‍🏫 Учитель'],['account','☁️ Аккаунт'],['audit','🔎 Аудит задач']];
let tab='3d',renderer=null,raf=0,sceneGroup=null,resizeObs=null;
const stop3d=()=>{if(raf)cancelAnimationFrame(raf);raf=0;if(resizeObs)resizeObs.disconnect();resizeObs=null;if(renderer){renderer.dispose();renderer.domElement.remove()}renderer=null;sceneGroup=null};
function open(){shade.classList.add('open');draw()}
function close(){stop3d();shade.classList.remove('open')}
launch.onclick=open;shade.querySelector('.pro-close').onclick=close;shade.addEventListener('click',e=>{if(e.target===shade)close()});
window.__barskovProSync=()=>{if(cloudClient&&cloudUser){data.updatedAt=Date.now();localStorage.setItem(KEY,JSON.stringify(data));clearTimeout(cloudTimer);cloudTimer=setTimeout(()=>syncCloud(false),900)}};
initCloud();
function draw(){stop3d();const nav=shade.querySelector('.pro-tabs');nav.innerHTML=tabs.map(t=>'<button data-t="'+t[0]+'" class="'+(tab===t[0]?'active':'')+'">'+t[1]+'</button>').join('');nav.querySelectorAll('button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;draw()});const c=$('#pro-content');c.innerHTML=render();wire()}
function render(){
if(tab==='account')return '<div class="pro-grid"><div class="pro-card"><div class="pro-muted">SUPABASE AUTH · ОБЛАЧНЫЙ ПРОФИЛЬ</div><h3>Аккаунт ученика</h3><p>Регистрация по электронной почте и паролю. Пароль обрабатывает Supabase Auth.</p><label>Email<input id="pro-auth-email" type="email" autocomplete="email" placeholder="you@example.com"></label><label>Пароль<input id="pro-auth-password" type="password" minlength="8" autocomplete="current-password" placeholder="Не менее 8 символов"></label><div class="pro-actions"><button class="pro-btn" id="pro-signup">Создать аккаунт</button><button class="pro-btn alt" id="pro-signin">Войти</button><button class="pro-btn alt" id="pro-signout">Выйти</button></div><div class="pro-readout" id="pro-cloud-status">'+esc(cloudStatus)+'</div><button class="pro-btn" id="pro-sync">Синхронизировать сейчас</button><p class="pro-muted">Если включено подтверждение email, проверь почту после регистрации.</p></div><div class="pro-card"><h3>Резервные копии прогресса</h3><p>Автоматическая копия создаётся при первом сохранении и затем не чаще одного раза в 24 часа при изменениях. Храним до 30 последних копий. Можно создать копию вручную, скачать её или восстановить прогресс.</p><div class="pro-actions"><button class="pro-btn" id="pro-backup-now">Создать копию сейчас</button></div><div class="pro-readout" id="pro-backup-status">Загружаю список копий…</div><div id="pro-backups"></div><p class="pro-muted">Копии доступны только владельцу аккаунта. В них входят профиль, прогресс Академии, лабораторные работы, классы и задания этого аккаунта. Для общего журнала класса с отдельными аккаунтами учеников потребуется отдельная функция связи учитель–ученик.</p></div></div>';
if(tab==='3d')return '<div class="pro-card"><div class="pro-muted">WEBGL · THREE.JS · УПРАВЛЯЕМАЯ 3D-СЦЕНА</div><div class="pro-grid"><label>Модель<select id="pro-model"><option value="pendulum">Маятник</option><option value="orbit">Орбитальное движение</option><option value="field">Электрическое поле</option><option value="gas">Молекулярный газ</option></select></label><label>Параметр модели<input id="pro-param" type="range" min="1" max="10" value="4"><span id="pro-param-v">4</span></label><label>Скорость анимации<input id="pro-speed" type="range" min=".2" max="2" step=".1" value="1"></label></div><div class="pro-stage" id="pro-stage"></div><div class="pro-readout" id="pro-3d-info">Загружаю 3D-движок…</div><p class="pro-muted">Перетаскивай мышью или пальцем, чтобы вращать сцену. Колёсико меняет масштаб. Модели учебные, параметры и масштабы указаны отдельно.</p></div>';
if(tab==='labs')return '<div class="pro-grid"><div class="pro-card"><h3>Проведи эксперимент</h3><label>Лабораторная работа<select id="pro-lab"><option value="ohm">Закон Ома</option><option value="density">Определение плотности</option><option value="pressure">Давление жидкости</option><option value="heat">Нагрев воды</option><option value="lens">Собирающая линза</option><option value="pendulum">Маятник</option></select></label><div id="pro-lab-inputs"></div><button class="pro-btn" id="pro-measure">Добавить измерение</button><button class="pro-btn alt" id="pro-reset-lab">Сбросить опыт</button></div><div class="pro-card"><h3>Результаты и график</h3><div id="pro-lab-result" class="pro-readout">Выбери эксперимент и измени параметры</div><svg id="pro-graph" class="pro-graph" viewBox="0 0 500 190" role="img" aria-label="График измерений"></svg><div class="pro-actions"><button class="pro-btn" id="pro-report">Скачать отчёт</button></div></div></div><div class="pro-card"><h3>Журнал измерений</h3><div id="pro-measures"></div></div>';
if(tab==='student')return '<div class="pro-grid"><div class="pro-card"><h3>Профиль ученика</h3><label>Имя<input id="pro-name" value="'+esc(data.student.name)+'" placeholder="Как тебя зовут?"></label><label>Класс<select id="pro-grade">'+['7','8','9'].map(x=>'<option '+(data.student.grade===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label><label>Цель<select id="pro-goal">'+['Школьная физика','Подготовка к ОГЭ','Олимпиада','Углублённое изучение'].map(x=>'<option '+(data.student.goal===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label><button class="pro-btn" id="pro-save-student">Сохранить профиль</button></div><div class="pro-card"><h3>Мой прогресс</h3><div class="pro-readout"><b>'+data.completed.length+'</b> отметок о выполнении · <b>'+data.experiments.length+'</b> измерений</div><p>Учебная цель: '+esc(data.student.goal)+'</p><p>Класс: '+esc(data.student.grade)+'</p><p>Основной прогресс тренажёров хранится в локальном профиле Академии и дополнительной лаборатории.</p></div><div class="pro-card"><h3>Перенос между устройствами</h3><p>Экспортируй профиль и импортируй JSON на другом устройстве.</p><div class="pro-actions"><button class="pro-btn" id="pro-export">Экспорт профиля</button><label class="pro-btn alt">Импорт JSON<input type="file" id="pro-import" accept="application/json" style="display:none"></label></div></div></div>';
if(tab==='teacher')return '<div class="pro-card" id="pro-teacher-cloud"><h3>Общий кабинет учителя</h3><div id="pro-teacher-cloud-body">Проверяю доступ…</div></div><div class="pro-grid"><div class="pro-card"><h3>Класс и ученики</h3><label>Название класса<input id="pro-class" placeholder="Например, 8А"></label><label>Добавить ученика<input id="pro-pupil" placeholder="Имя ученика"></label><button class="pro-btn" id="pro-add-pupil">Добавить</button><div id="pro-roster"></div></div><div class="pro-card"><h3>Задание классу</h3><label>Тема<select id="pro-assignment-topic">'+topics.map(x=>'<option>'+x+'</option>').join('')+'</select></label><label>Инструкция<textarea id="pro-assignment-text" rows="3" placeholder="Что нужно выполнить?"></textarea></label><label>Срок<input id="pro-deadline" type="date"></label><button class="pro-btn" id="pro-create-assignment">Создать задание</button><div id="pro-assignment-list"></div></div></div><div class="pro-card"><h3>Обмен и ведомость</h3><p>Можно экспортировать список класса, задания и ведомость. Общая синхронизация между устройствами требует серверной базы и входа по аккаунту — GitHub Pages сам по себе её не предоставляет.</p><div class="pro-actions"><button class="pro-btn" id="pro-export-class">Экспорт класса и заданий</button><label class="pro-btn alt">Импорт данных<input type="file" id="pro-import-class" accept="application/json" style="display:none"></label><button class="pro-btn alt" id="pro-csv">Скачать ведомость CSV</button></div><div id="pro-class-status"></div></div>';
const bank=window.__barskovTaskBank||[],school=window.__barskovSchoolBank||[],main=window.__barskovOlympiadBank||[];
const source=main.length?main:bank;const all=source.map(x=>Array.isArray(x)?({topic:x[0],q:x[1],a:x[2],unit:x[3],explain:x[4],level:x[5]}):({topic:x.t,q:x.q,a:x.a,unit:x.u,explain:x.e,level:x.level}));
const unique=new Map();all.forEach(x=>{const k=x.q.trim().toLowerCase();if(!unique.has(k))unique.set(k,x)});
const arr=[...unique.values()],dups=all.length-arr.length,missing=arr.filter(x=>!x.topic||!x.q||!Number.isFinite(Number(x.a))||!x.unit||!x.explain),topicsCount=topics.map(t=>[t,arr.filter(x=>x.topic===t).length]);
const mismatch=arr.filter(x=>{const a=Number(x.a);return !Number.isFinite(a)||Math.abs(a)>1e12||x.explain.length<35||/[?]$/.test(x.explain)});
return '<div class="pro-grid"><div class="pro-card"><h3>Проверка банка задач</h3><div class="pro-readout"><b>'+arr.length+'</b> уникальных формулировок · <b>'+dups+'</b> повторов в двух банках · <b>'+missing.length+'</b> неполных записей</div><p>Найдены данные из '+(main.length?'основного':'')+(bank.length?' и дополнительного':'')+' банка. Автоматический аудит проверяет структуру и повторы, но не заменяет экспертную проверку физического решения.</p></div><div class="pro-card"><h3>Проверки качества</h3><p>Короткие/подозрительные объяснения: '+mismatch.length+'</p><p>Отсутствующие поля или нечисловые ответы: '+missing.length+'</p><p>Точные повторы формулировок: '+dups+'</p></div></div><div class="pro-card"><h3>Распределение по темам</h3><table class="pro-table"><tr><th>Тема</th><th>Задач</th></tr>'+topicsCount.map(x=>'<tr><td>'+esc(x[0])+'</td><td>'+x[1]+'</td></tr>').join('')+'</table></div><div class="pro-card"><h3>Подозрительные записи для ручной проверки</h3><div style="max-height:350px;overflow:auto">'+mismatch.slice(0,100).map((x,i)=>'<details><summary>'+esc(x.topic)+' · '+esc(x.level)+' · '+esc(x.q.slice(0,140))+'</summary><p><b>Ответ:</b> '+esc(x.a)+' '+esc(x.unit)+'</p><p>'+esc(x.explain)+'</p></details>').join('')+'</div><p class="pro-muted">Отметки аудита не изменяют ответы в исходном банке.</p></div>';
}
function wire(){
if(tab==='account')initAccount();
if(tab==='3d')init3d();
if(tab==='labs')initLabs();
if(tab==='student'){
$('#pro-save-student').onclick=()=>{data.student={name:$('#pro-name').value.trim(),grade:$('#pro-grade').value,goal:$('#pro-goal').value};save();draw()};
$('#pro-export').onclick=()=>download('barskov-profile.json',JSON.stringify({pro:data,academy:localStorage.getItem('barskov_academy_v1'),plus:localStorage.getItem('barskov_plus_v1')},null,2),'application/json');
$('#pro-import').onchange=async e=>{try{const x=JSON.parse(await e.target.files[0].text());if(x.pro)data=x.pro;if(x.academy)localStorage.setItem('barskov_academy_v1',x.academy);if(x.plus)localStorage.setItem('barskov_plus_v1',x.plus);save();draw()}catch(err){alert('Не удалось импортировать файл: '+err.message)}};
}
if(tab==='teacher'){initTeacher();initTeacherCabinet()}
}
function initAccount(){
 const email=()=>$('#pro-auth-email').value.trim(),password=()=>$('#pro-auth-password').value,status=$('#pro-cloud-status');
 const run=async action=>{if(!cloudClient){status.textContent=cloudStatus;return}status.textContent='Выполняется…';try{await action()}catch(e){const code=e.code||e.error_code||'';const message=String(e.message||'');let hint=message||'не удалось выполнить запрос';if(code==='email_address_not_authorized'||/email address not authorized/i.test(message))hint='Supabase пока не отправляет письма на этот адрес. Настрой собственный SMTP в Authentication → Emails → SMTP Settings.';else if(code==='over_email_send_rate_limit'||/email rate limit exceeded/i.test(message))hint='Превышен лимит отправки писем. Подожди или подключи собственный SMTP.';else if(/redirect.*not.*allow|not.*allow.*redirect/i.test(message))hint='Адрес возврата сайта не разрешён. Добавь '+location.origin+location.pathname+' в Authentication → URL Configuration → Redirect URLs.';status.textContent='Ошибка: '+hint}};
 $('#pro-signup').onclick=()=>run(async()=>{const e=email(),p=password();if(!e||!/^\S+@\S+\.\S+$/.test(e)||p.length<8){status.textContent='Укажи корректный email и пароль не короче 8 символов';return}const {data:result,error}=await cloudClient.auth.signUp({email:e,password:p,options:{emailRedirectTo:location.origin+location.pathname}});if(error)throw error;status.textContent=result.session?'Аккаунт создан, вход выполнен':'Аккаунт создан. Подтверди email по ссылке из письма.'});
 $('#pro-signin').onclick=()=>run(async()=>{const e=email(),p=password();if(!e||!p){status.textContent='Введи email и пароль';return}const {error}=await cloudClient.auth.signInWithPassword({email:e,password:p});if(error)throw error;status.textContent='Вход выполнен'});
 $('#pro-signout').onclick=()=>run(async()=>{const {error}=await cloudClient.auth.signOut();if(error)throw error;status.textContent='Вы вышли из аккаунта'});
 $('#pro-sync').onclick=()=>syncCloud(false);
 const backupStatus=$('#pro-backup-status'),backupList=$('#pro-backups');
 async function loadBackups(){
  if(!cloudUser){backupStatus.textContent='Войди в аккаунт, чтобы управлять резервными копиями.';backupList.innerHTML='';return}
  backupStatus.textContent='Загружаю резервные копии…';
  const {data:rows,error}=await cloudClient.from('user_data_backups').select('id,source,created_at').eq('user_id',cloudUser.id).order('created_at',{ascending:false}).limit(30);
  if(error){backupStatus.textContent='Не удалось загрузить копии: '+error.message;return}
  backupStatus.textContent=rows.length?'Найдено копий: '+rows.length:'Копий пока нет. Создай первую вручную.';
  backupList.innerHTML=rows.map(row=>'<div class="pro-readout"><b>'+new Date(row.created_at).toLocaleString('ru-RU')+'</b> · '+(row.source==='manual'?'Ручная копия':'Автоматическая копия')+'<div class="pro-actions"><button class="pro-btn alt" data-backup-download="'+row.id+'">Скачать</button><button class="pro-btn alt" data-backup-restore="'+row.id+'">Восстановить</button></div></div>').join('');
  backupList.querySelectorAll('[data-backup-download]').forEach(button=>button.onclick=async()=>{
   const {data:row,error}=await cloudClient.from('user_data_backups').select('payload,created_at').eq('id',button.dataset.backupDownload).eq('user_id',cloudUser.id).single();
   if(error){backupStatus.textContent='Ошибка скачивания: '+error.message;return}
   download('barskov-backup-'+new Date(row.created_at).toISOString().slice(0,10)+'.json',JSON.stringify(row.payload,null,2),'application/json');
   backupStatus.textContent='Резервная копия скачана.'
  });
  backupList.querySelectorAll('[data-backup-restore]').forEach(button=>button.onclick=async()=>{
   if(!confirm('Заменить текущий прогресс данными выбранной копии? Текущие данные сначала сохранятся в облаке, если это возможно.'))return;
   const {data:row,error}=await cloudClient.from('user_data_backups').select('payload').eq('id',button.dataset.backupRestore).eq('user_id',cloudUser.id).single();
   if(error){backupStatus.textContent='Ошибка чтения копии: '+error.message;return}
   const {error:saveCurrentError}=await cloudClient.from('user_data_backups').insert({user_id:cloudUser.id,payload:snapshot(),source:'manual'});
   if(saveCurrentError){backupStatus.textContent='Не удалось сохранить текущий прогресс перед восстановлением: '+saveCurrentError.message;return}
   const {error:restoreError}=await cloudClient.from('user_data').upsert({user_id:cloudUser.id,payload:row.payload,updated_at:new Date().toISOString()},{onConflict:'user_id'});
   if(restoreError){backupStatus.textContent='Не удалось восстановить: '+restoreError.message;return}
   applySnapshot(row.payload);data.updatedAt=Date.now();localStorage.setItem(KEY,JSON.stringify(data));
   backupStatus.textContent='Прогресс восстановлен из резервной копии.';
   cloudStatus='Прогресс восстановлен из резервной копии';showCloudStatus();
   loadBackups();
  });
 }
 $('#pro-backup-now').onclick=async()=>{
  if(!cloudUser){backupStatus.textContent='Сначала войди в аккаунт.';return}
  backupStatus.textContent='Создаю резервную копию…';
  const {error}=await cloudClient.from('user_data_backups').insert({user_id:cloudUser.id,payload:snapshot(),source:'manual'});
  if(error){backupStatus.textContent='Не удалось создать копию: '+error.message;return}
  backupStatus.textContent='Резервная копия создана.';
  loadBackups();
 };
 loadBackups();
 showCloudStatus();
}
function download(name,content,type){const u=URL.createObjectURL(new Blob([content],{type:type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function initTeacherCabinet(){
 const root=$('#pro-teacher-cloud-body');if(!root)return;
 const isTeacher=()=>cloudUser?.app_metadata?.role==='teacher';
 const setStatus=s=>{const el=$('#pro-teacher-status');if(el)el.textContent=s};
 const profileName=p=>p?.name||p?.student?.name||'Ученик';
 const academyOf=p=>{try{return typeof p?.academy==='string'?JSON.parse(p.academy):(p?.academy||{})}catch(e){return {}}};
 const counts=p=>{const d=p?.pro||{},a=academyOf(p);return {completed:Array.isArray(a.done)?a.done.length:0,mistakes:Array.isArray(a.mistakes)?a.mistakes.length:0,exams:Array.isArray(a.exams)?a.exams.length:0,xp:Number(a.xp||0),experiments:Array.isArray(d.experiments)?d.experiments.length:0,assignments:Array.isArray(d.assignments)?d.assignments.length:0,grade:d.student?.grade||'—',goal:d.student?.goal||'—'}};
 async function load(){
  if(!cloudClient||!cloudUser){root.innerHTML='<p>Войди в аккаунт, чтобы открыть общий кабинет или отправить запрос учителю.</p>';return}
  if(isTeacher()){
   const {data:profile,error:profileError}=await cloudClient.from('teacher_profiles').select('id,display_name').eq('id',cloudUser.id).maybeSingle();
   if(profileError){root.textContent='Не удалось открыть кабинет: '+profileError.message;return}
   if(!profile){root.textContent='Профиль учителя не найден. Обнови страницу или войди заново.';return}
   root.innerHTML='<p>Код кабинета — твой идентификатор. Передай его ученикам, чтобы они отправили запрос на подключение.</p><div class="pro-readout"><b>Код кабинета</b><div style="word-break:break-all">'+esc(profile.id)+'</div><div class="pro-actions"><button class="pro-btn alt" id="pro-copy-teacher-code">Скопировать код</button></div></div><div class="pro-readout" id="pro-teacher-status">Загружаю список учеников…</div><h4>Запросы на подключение</h4><div id="pro-teacher-requests"></div><h4>Подключённые ученики и прогресс</h4><div id="pro-teacher-students"></div>';
   $('#pro-copy-teacher-code').onclick=()=>{navigator.clipboard?.writeText(profile.id).then(()=>setStatus('Код кабинета скопирован.')).catch(()=>setStatus('Не удалось скопировать код.'))};
   const {data:links,error}=await cloudClient.from('teacher_student_links').select('id,teacher_id,student_id,status,created_at').eq('teacher_id',cloudUser.id).order('created_at',{ascending:false});
   if(error){setStatus('Ошибка загрузки связей: '+error.message);return}
   const pending=links.filter(x=>x.status==='pending'),approved=links.filter(x=>x.status==='approved');
   const requests=$('#pro-teacher-requests'),students=$('#pro-teacher-students');
   requests.innerHTML=pending.map(x=>'<div class="pro-readout"><b>Запрос ученика</b><div class="pro-muted">'+esc(x.student_id)+'</div><div class="pro-actions"><button class="pro-btn" data-approve="'+x.id+'">Подтвердить</button><button class="pro-btn alt" data-reject="'+x.id+'">Отклонить</button></div></div>').join('')||'<p class="pro-muted">Новых запросов нет.</p>';
   requests.querySelectorAll('[data-approve]').forEach(b=>b.onclick=async()=>{b.disabled=true;const {error}=await cloudClient.from('teacher_student_links').update({status:'approved',approved_at:new Date().toISOString()}).eq('id',b.dataset.approve).eq('teacher_id',cloudUser.id);if(error){setStatus('Не удалось подтвердить: '+error.message);b.disabled=false;return}load()});
   requests.querySelectorAll('[data-reject]').forEach(b=>b.onclick=async()=>{b.disabled=true;const {error}=await cloudClient.from('teacher_student_links').update({status:'rejected'}).eq('id',b.dataset.reject).eq('teacher_id',cloudUser.id);if(error){setStatus('Не удалось отклонить: '+error.message);b.disabled=false;return}load()});
   if(!approved.length){students.innerHTML='<p class="pro-muted">Пока нет подключённых учеников. Передай им код кабинета.</p>';setStatus('Ожидают подтверждения: '+pending.length+' · подключено: 0');return}
   const ids=approved.map(x=>x.student_id);
   const [{data:rows,error:rowsError},{data:backups,error:backupError}]=await Promise.all([
    cloudClient.from('user_data').select('user_id,payload,updated_at').in('user_id',ids),
    cloudClient.from('user_data_backups').select('id,user_id,source,created_at').in('user_id',ids).order('created_at',{ascending:false}).limit(Math.min(1000,ids.length*30))
   ]);
   if(rowsError){setStatus('Не удалось прочитать прогресс: '+rowsError.message);return}
   if(backupError){setStatus('Прогресс загружен, но резервные копии недоступны: '+backupError.message)}
   const byUser=new Map((rows||[]).map(x=>[x.user_id,x]));
   const backupByUser=new Map();(backups||[]).forEach(b=>{if(!backupByUser.has(b.user_id))backupByUser.set(b.user_id,[]);if(backupByUser.get(b.user_id).length<30)backupByUser.get(b.user_id).push(b)});
   students.innerHTML=approved.map(link=>{
    const row=byUser.get(link.student_id),p=row?.payload||{},n=counts(p),bs=backupByUser.get(link.student_id)||[];
    const academy=academyOf(p),exams=Array.isArray(academy.exams)?academy.exams:[],mistakes=Array.isArray(academy.mistakes)?academy.mistakes:[];return '<details><summary>'+esc(profileName(p.pro?.student))+' · '+esc(n.grade)+' класс · '+n.completed+' заданий · '+n.exams+' контрольных</summary><div class="pro-readout"><div><b>Аккаунт:</b> '+esc(link.student_id)+'</div><div><b>Учебная цель:</b> '+esc(n.goal)+'</div><div><b>Последняя синхронизация:</b> '+(row?new Date(row.updated_at).toLocaleString('ru-RU'):'данных пока нет')+'</div><div><b>Академия:</b> '+n.completed+' отметок о выполнении · '+n.mistakes+' ошибок · '+n.exams+' контрольных · '+n.xp+' XP</div><div><b>Лабораторные:</b> '+n.experiments+' измерений · <b>Задания PRO:</b> '+n.assignments+'</div><details><summary>Результаты контрольных и экзаменов ('+exams.length+')</summary>'+(exams.slice().reverse().map(x=>'<div class="pro-readout"><b>'+esc(x.type||'Работа')+'</b> · '+esc(x.score)+'/'+esc(x.total)+'<div class="pro-muted">'+(x.date?new Date(x.date).toLocaleString('ru-RU'):'Дата не указана')+'</div></div>').join('')||'<p class="pro-muted">Пока нет завершённых работ.</p>')+'</details><details><summary>Журнал ошибок ('+mistakes.length+')</summary>'+(mistakes.slice().reverse().slice(0,30).map(x=>'<div class="pro-readout"><b>'+esc(x.q||'Задача')+'</b><div>Ответ ученика: '+esc(x.g||'—')+' · Правильный: '+esc(x.a||'—')+' '+esc(x.u||'')+'</div></div>').join('')||'<p class="pro-muted">Ошибок нет.</p>')+'</details><div class="pro-actions"><button class="pro-btn alt" data-student-export="'+link.student_id+'">Скачать прогресс</button><button class="pro-btn alt" data-student-backup="'+link.student_id+'">Создать копию</button><button class="pro-btn alt" data-student-unlink="'+link.id+'">Отключить ученика</button></div><label>Восстановить резервную копию<select data-student-backup-select="'+link.student_id+'"><option value="">Выбери копию ('+bs.length+')</option>'+bs.map(b=>'<option value="'+b.id+'">'+new Date(b.created_at).toLocaleString('ru-RU')+' · '+(b.source==='manual'?'ручная':'автоматическая')+'</option>').join('')+'</select></label><button class="pro-btn" data-student-restore="'+link.student_id+'">Восстановить выбранную копию</button></div></details>';
   }).join('');
   students.querySelectorAll('[data-student-export]').forEach(b=>b.onclick=()=>{const row=byUser.get(b.dataset.studentExport);if(row)download('barskov-student-'+b.dataset.studentExport+'.json',JSON.stringify(row.payload,null,2),'application/json');else setStatus('У ученика ещё нет синхронизированного прогресса.')});
   students.querySelectorAll('[data-student-backup]').forEach(b=>b.onclick=async()=>{const id=b.dataset.studentBackup,row=byUser.get(id);if(!row){setStatus('Нет облачного прогресса для резервирования.');return}b.disabled=true;const {error}=await cloudClient.from('user_data_backups').insert({user_id:id,payload:row.payload,source:'manual'});b.disabled=false;if(error){setStatus('Не удалось создать копию: '+error.message);return}setStatus('Резервная копия ученика создана.');load()});
   students.querySelectorAll('[data-student-restore]').forEach(b=>b.onclick=async()=>{const id=b.dataset.studentRestore,sel=students.querySelector('[data-student-backup-select="'+id+'"]'),backupId=sel?.value;if(!backupId){setStatus('Сначала выбери резервную копию.');return}if(!confirm('Восстановить прогресс этого ученика из выбранной копии? Текущие данные ученика сначала будут сохранены отдельной ручной копией.'))return;b.disabled=true;const {data:backup,error:readError}=await cloudClient.from('user_data_backups').select('payload').eq('id',backupId).eq('user_id',id).single();if(readError){setStatus('Не удалось прочитать копию: '+readError.message);b.disabled=false;return}const current=byUser.get(id);if(current){const {error:saveError}=await cloudClient.from('user_data_backups').insert({user_id:id,payload:current.payload,source:'manual'});if(saveError){setStatus('Не удалось сохранить текущий прогресс перед восстановлением: '+saveError.message);b.disabled=false;return}}const {error:restoreError}=await cloudClient.from('user_data').upsert({user_id:id,payload:backup.payload,updated_at:new Date().toISOString()},{onConflict:'user_id'});if(restoreError){setStatus('Не удалось восстановить: '+restoreError.message);b.disabled=false;return}setStatus('Резервная копия восстановлена. Ученик получит обновлённый прогресс при синхронизации.');load()});
   students.querySelectorAll('[data-student-unlink]').forEach(b=>b.onclick=async()=>{if(!confirm('Отключить ученика от кабинета? Доступ к его данным прекратится.'))return;const {error}=await cloudClient.from('teacher_student_links').delete().eq('id',b.dataset.studentUnlink).eq('teacher_id',cloudUser.id);if(error){setStatus('Не удалось отключить ученика: '+error.message);return}load()});
   setStatus('Подключено учеников: '+approved.length+' · ожидают подтверждения: '+pending.length);
   return;
  }
  root.innerHTML='<p>Чтобы подключиться к учителю, введи код его кабинета. Учитель увидит запрос и сам решит, одобрить ли доступ.</p><label>Код кабинета учителя<input id="pro-teacher-code-input" placeholder="UUID кабинета учителя"></label><button class="pro-btn" id="pro-student-request">Отправить запрос</button><div class="pro-readout" id="pro-teacher-status"></div><h4>Мои подключения</h4><div id="pro-my-teachers">Загружаю…</div>';
  $('#pro-student-request').onclick=async()=>{const id=$('#pro-teacher-code-input').value.trim();if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)){setStatus('Проверь код: нужен UUID кабинета учителя.');return}const {error}=await cloudClient.from('teacher_student_links').insert({teacher_id:id,student_id:cloudUser.id,status:'pending'});if(error){setStatus(/duplicate|unique/i.test(error.message)?'Запрос или подключение уже существует.':'Не удалось отправить запрос: '+error.message);return}setStatus('Запрос отправлен. Дождись подтверждения учителя.');loadMy()};
  async function loadMy(){const el=$('#pro-my-teachers');if(!el)return;const {data:links,error}=await cloudClient.from('teacher_student_links').select('id,teacher_id,status,created_at').eq('student_id',cloudUser.id);if(error){el.textContent='Ошибка: '+error.message;return}el.innerHTML=links.map(x=>'<div class="pro-readout">Кабинет '+esc(x.teacher_id)+' · '+(x.status==='approved'?'подключено':x.status==='pending'?'ожидает подтверждения':'отклонено')+(x.status==='pending'?' <button class="pro-btn alt" data-cancel-link="'+x.id+'">Отменить</button>':'')+'</div>').join('')||'Запросов пока нет';el.querySelectorAll('[data-cancel-link]').forEach(b=>b.onclick=async()=>{const {error}=await cloudClient.from('teacher_student_links').delete().eq('id',b.dataset.cancelLink).eq('student_id',cloudUser.id);if(error){setStatus('Не удалось отменить: '+error.message);return}loadMy()})}
  await loadMy();
 }
 load().catch(e=>{root.textContent='Ошибка кабинета: '+(e.message||e)});
}
function initTeacher(){const roster=$('#pro-roster'),assign=$('#pro-assignment-list');function refresh(){roster.innerHTML=data.classes.map((c,i)=>'<div class="pro-readout"><b>'+esc(c.name)+'</b><br>'+c.pupils.map((p,j)=>esc(p)+' <button data-del="'+i+':'+j+'">×</button>').join(' · ')+'</div>').join('')||'Пока нет классов';assign.innerHTML=data.assignments.map((a,i)=>'<div class="pro-readout"><b>'+esc(a.topic)+'</b> · '+esc(a.class)+' · до '+esc(a.deadline||'без срока')+'<p>'+esc(a.text)+'</p><button data-assign="'+i+'">Удалить</button></div>').join('')||'Заданий пока нет';roster.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{let [i,j]=b.dataset.del.split(':').map(Number);data.classes[i].pupils.splice(j,1);save();refresh()});assign.querySelectorAll('[data-assign]').forEach(b=>b.onclick=()=>{data.assignments.splice(Number(b.dataset.assign),1);save();refresh()})}$('#pro-add-pupil').onclick=()=>{const name=$('#pro-pupil').value.trim(),cl=$('#pro-class').value.trim();if(!name||!cl)return;let c=data.classes.find(x=>x.name===cl);if(!c){c={name:cl,pupils:[]};data.classes.push(c)}if(!c.pupils.includes(name))c.pupils.push(name);save();$('#pro-pupil').value='';refresh()};$('#pro-create-assignment').onclick=()=>{const cl=$('#pro-class').value.trim()||data.classes[0]?.name||'Класс';data.assignments.push({class:cl,topic:$('#pro-assignment-topic').value,text:$('#pro-assignment-text').value.trim(),deadline:$('#pro-deadline').value,created:new Date().toISOString()});save();refresh()};$('#pro-export-class').onclick=()=>download('barskov-class.json',JSON.stringify({classes:data.classes,assignments:data.assignments},null,2),'application/json');$('#pro-import-class').onchange=async e=>{try{const x=JSON.parse(await e.target.files[0].text());if(Array.isArray(x.classes))data.classes=x.classes;if(Array.isArray(x.assignments))data.assignments=x.assignments;save();refresh()}catch(err){alert('Ошибка импорта: '+err.message)}};$('#pro-csv').onclick=()=>{let rows=[['Класс','Ученик','Статус'],...data.classes.flatMap(c=>c.pupils.map(p=>[c.name,p,'Не отмечено']))];download('barskov-gradebook.csv','\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(';')).join('\n'),'text/csv')};refresh()}
function initLabs(){
const specs={ohm:[['Напряжение U, В',12,1,24,.05],['Сопротивление R, Ом',6,1,100,.1]],density:[['Масса m, кг',2,.1,20,.001],['Объём V, л',1,.1,20,.01]],pressure:[['Плотность ρ, кг/м³',1000,100,15000,5],['Глубина h, м',2,.1,20,.005]],heat:[['Масса воды m, кг',1,.1,10,.001],['Изменение температуры ΔT, °C',30,1,100,.2]],lens:[['Фокусное расстояние f, см',10,2,50,.1],['Расстояние до предмета a, см',30,2,150,.2]],pendulum:[['Длина l, м',1,.1,5,.002],['Время 10 колебаний, с',20,2,60,.2]]};
let measurements=[];
function sample(v,res){return v+(Math.random()-.5)*res}
function calc(){
const mode=$('#pro-lab').value,raw=[...$('#pro-lab-inputs').querySelectorAll('input[data-i]')].map(x=>Number(x.value)),n=Number($('#pro-repeat').value),spec=specs[mode],trials=[];
for(let j=0;j<n;j++){const v=raw.map((x,i)=>sample(x,spec[i][4]));let x,y,formula,result,theory,unit,detail='';
if(mode==='ohm'){x=v[0];y=x/v[1];theory=raw[0]/raw[1];formula='I = U/R';unit='А';result='Сила тока I = '+y.toFixed(3)+' А; мощность P = '+(x*y).toFixed(2)+' Вт'}
if(mode==='density'){x=v[1];y=v[0]/(x/1000);theory=raw[0]/(raw[1]/1000);formula='ρ = m/V';unit='кг/м³';result='Плотность ρ = '+y.toFixed(0)+' кг/м³'}
if(mode==='pressure'){x=v[1];y=v[0]*9.81*x;theory=raw[0]*9.81*raw[1];formula='p = ρgh';unit='Па';result='Гидростатическое давление p = '+y.toFixed(0)+' Па'}
if(mode==='heat'){x=v[1];const useful=v[0]*4186*x;y=useful/.85;theory=raw[0]*4186*raw[1]/.85;formula='Qₕ = cmΔT / η, η≈0,85';unit='Дж';result='Энергия нагревателя Q = '+y.toFixed(0)+' Дж; воде передано '+useful.toFixed(0)+' Дж';detail='Учтены теплопотери около 15%'}
if(mode==='lens'){x=v[1];y=Math.abs(x-v[0])<1e-8?Infinity:v[0]*x/(x-v[0]);theory=Math.abs(raw[1]-raw[0])<1e-8?Infinity:raw[0]*raw[1]/(raw[1]-raw[0]);formula='1/f = 1/a + 1/b';unit='см';result=!Number.isFinite(y)?'Предмет в фокусе: изображение на бесконечности':y<0?'Виртуальное изображение, b = '+y.toFixed(2)+' см':'Действительное изображение, b = '+y.toFixed(2)+' см';detail='Знак b определяет тип изображения'}
if(mode==='pendulum'){x=v[0];y=v[1]/10;theory=2*Math.PI*Math.sqrt(raw[0]/9.81);formula='T = t₁₀/10; T₀ = 2π√(l/g)';unit='с';result='Измеренный период T = '+y.toFixed(3)+' с; теория T₀ = '+theory.toFixed(3)+' с'}
trials.push({x,y,theory,formula,result,unit,detail,raw:v});
}
const valid=trials.filter(t=>Number.isFinite(t.y)),avg=valid.length?valid.reduce((a,t)=>a+t.y,0)/valid.length:Infinity,sd=valid.length>1?Math.sqrt(valid.reduce((a,t)=>a+(t.y-avg)**2,0)/(valid.length-1)):0,se=sd/Math.sqrt(Math.max(1,valid.length)),theory=trials[0].theory,delta=Number.isFinite(theory)&&theory!==0?Math.abs(avg-theory)/Math.abs(theory)*100:NaN;
const first=trials[0],precision=Number.isFinite(avg)?'Среднее: '+avg.toFixed(mode==='density'?0:3)+' '+first.unit+'; случайная погрешность среднего ≈ ±'+se.toFixed(mode==='density'?0:3)+' '+first.unit:'Изображение на бесконечности';
const compare=Number.isFinite(delta)?'Расхождение с расчётом: '+delta.toFixed(2)+'%':'';
const result=first.result+' · '+precision+(compare?' · '+compare:'')+(first.detail?' · '+first.detail:'');
$('#pro-lab-result').textContent=first.formula+' · '+result;
return {mode,x:valid.length?valid.reduce((a,t)=>a+t.x,0)/valid.length:first.x,y:avg,formula:first.formula,result,vals:raw,repeats:n,standardError:se,theory,relativeError:delta,trials};
}
function graph(){const svg=$('#pro-graph');if(!measurements.length){svg.innerHTML='';return}const valid=measurements.filter(m=>Number.isFinite(m.x)&&Number.isFinite(m.y));if(!valid.length){svg.innerHTML='';return}const minX=Math.min(...valid.map(m=>m.x)),maxX=Math.max(...valid.map(m=>m.x)),minY=Math.min(...valid.map(m=>m.y)),maxY=Math.max(...valid.map(m=>m.y)),dx=maxX-minX||1,dy=maxY-minY||1;const pts=valid.map(m=>(40+(m.x-minX)/dx*420)+','+(165-(m.y-minY)/dy*135)).join(' ');svg.innerHTML='<path d="M40 12V165H475" fill="none" stroke="#17263d"/><polyline points="'+pts+'" fill="none" stroke="#1749d1" stroke-width="3"/>'+valid.map(m=>'<circle cx="'+(40+(m.x-minX)/dx*420)+'" cy="'+(165-(m.y-minY)/dy*135)+'" r="4" fill="#ff6b35"/>').join('')+'<text x="250" y="185" text-anchor="middle" font-size="10">Серия измерений</text>'}
function refresh(){const mode=$('#pro-lab').value;measurements=[];$('#pro-lab-inputs').innerHTML=specs[mode].map((x,i)=>'<label>'+x[0]+'<input type="number" step="any" value="'+x[1]+'" min="'+x[2]+'" max="'+x[3]+'" data-i="'+i+'"><small class="pro-muted">Цена деления прибора: ±'+x[4]+'</small></label>').join('');calc();graph();$('#pro-measures').innerHTML='Измерений пока нет'}
$('#pro-lab').onchange=refresh;
$('#pro-measure').onclick=()=>{const m=calc();measurements.push(m);data.experiments.push({...m,date:new Date().toISOString()});save();$('#pro-measures').innerHTML=measurements.map((x,i)=>'<div class="pro-readout">Серия №'+(i+1)+' · '+esc(x.result)+'<br><small>'+x.repeats+' повторов · погрешность среднего '+(Number.isFinite(x.standardError)?x.standardError.toPrecision(2):'—')+'</small></div>').join('');graph()};
$('#pro-reset-lab').onclick=()=>{measurements=[];refresh()};
$('#pro-report').onclick=()=>{const mode=$('#pro-lab').value;download('physics-lab-report.txt','Лабораторная работа: '+mode+'\nДата: '+new Date().toLocaleString('ru-RU')+'\nМодель учитывает случайную погрешность измерений и повторные опыты.\n'+measurements.map((m,i)=>(i+1)+'. '+m.formula+'; '+m.result+'; повторов: '+m.repeats+'; стандартная ошибка: '+m.standardError).join('\n')+'\nВывод: сравните среднее экспериментальное значение с теоретическим; оцените случайную и приборную погрешности.','text/plain')};
const repeat=document.createElement('label');repeat.innerHTML='Повторные измерения<select id="pro-repeat"><option value="1">1 опыт</option><option value="3" selected>3 опыта</option><option value="5">5 опытов</option><option value="10">10 опытов</option></select>';$('#pro-lab-inputs').after(repeat);refresh()
}
function init3d(){
const info=$('#pro-3d-info'),stage=$('#pro-stage');function loadThree(){if(window.THREE){start();return}const sc=document.createElement('script');sc.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.min.js';sc.onload=start;sc.onerror=()=>{info.textContent='Не удалось загрузить Three.js. Проверь интернет-соединение; остальная часть сайта продолжает работать.'};document.head.append(sc)}
function start(){if(!window.THREE){info.textContent='Three.js недоступен';return}try{const THREE=window.THREE;let scene=new THREE.Scene();scene.background=new THREE.Color(0x08172d);let camera=new THREE.PerspectiveCamera(45,1,.1,100);camera.position.set(5,4,8);renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));stage.append(renderer.domElement);scene.add(new THREE.AmbientLight(0xffffff,.8));let light=new THREE.PointLight(0xffffff,2);light.position.set(4,6,5);scene.add(light);sceneGroup=new THREE.Group();scene.add(sceneGroup);
const mat=(color,metalness)=>new THREE.MeshStandardMaterial({color:color,metalness:metalness||.1,roughness:.35});
const sphere=(r,color,pos)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,32,24),mat(color));o.position.set(...pos);sceneGroup.add(o);return o};
const rod=(a,b,r,color)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=new THREE.Vector3().subVectors(B,A),o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),16),mat(color));o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());sceneGroup.add(o);return o};
const line=(points,color)=>{const geo=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p)));const o=new THREE.Line(geo,new THREE.LineBasicMaterial({color:color}));sceneGroup.add(o);return o};
let moving=[],model=$('#pro-model').value;
function build(){sceneGroup.clear();moving=[];model=$('#pro-model').value;const p=Number($('#pro-param').value);
if(model==='pendulum'){sphere(.12,0xff6b35,[0,2,0]);rod([0,2,0],[Math.sin(.6)*p/3,2-Math.cos(.6)*p/3,0],.035,0x69c5ff);const bob=sphere(.28,0xffb23f,[Math.sin(.6)*p/3,2-Math.cos(.6)*p/3,0]),pendRod=rod([0,2,0],bob.position.toArray(),.035,0x69c5ff);moving.push(t=>{const q=.6*Math.sin(t*$('#pro-speed').value);bob.position.set(Math.sin(q)*p/3,2-Math.cos(q)*p/3,0);const A=new THREE.Vector3(0,2,0),B=bob.position.clone(),d=new THREE.Vector3().subVectors(B,A);pendRod.position.copy(A).add(B).multiplyScalar(.5);pendRod.scale.y=d.length()/(p/3);pendRod.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize())});info.textContent='Маятник: T = 2π√(l/g). Длина модели регулируется ползунком.'}
if(model==='orbit'){sphere(.7,0xffb23f,[0,0,0]);const pts=[];for(let i=0;i<=100;i++){const a=i/100*Math.PI*2;pts.push([p/2*Math.cos(a),0,p/2*Math.sin(a)])}line(pts,0x69c5ff);const sat=sphere(.18,0x65c9ff,[p/2,0,0]);moving.push(t=>{const a=t*$('#pro-speed').value/2;sat.position.set(p/2*Math.cos(a),0,p/2*Math.sin(a))});info.textContent='Орбита: при μ=1 скорость v=√(1/r), период T=2πr/v. Условные единицы.'}
if(model==='field'){sphere(.35,0xff6b35,[-1.4,0,0]);sphere(.35,0x65a5ff,[1.4,0,0]);for(let k=-3;k<=3;k++){const pts=[];for(let i=0;i<=80;i++){const x=-2.7+i/80*5.4,y=k*.22+.42*Math.sin(i/80*Math.PI*2+k);pts.push([x,y,Math.sin(k+i/80)*.08])}line(pts,0x72c8ff)}info.textContent='Линии поля — качественная иллюстрация распределения поля двух зарядов, не численное решение уравнений.'}
if(model==='gas'){const box=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(4,4,4)),new THREE.LineBasicMaterial({color:0x69c5ff}));sceneGroup.add(box);for(let i=0;i<Math.round(p*5);i++){const m=sphere(.055,0xffb23f,[(Math.random()-.5)*3.6,(Math.random()-.5)*3.6,(Math.random()-.5)*3.6]),v=[(Math.random()-.5)*.045,(Math.random()-.5)*.045,(Math.random()-.5)*.045];moving.push(t=>{m.position.x+=v[0]*$('#pro-speed').value;m.position.y+=v[1]*$('#pro-speed').value;m.position.z+=v[2]*$('#pro-speed').value;for(const k of ['x','y','z'])if(Math.abs(m.position[k])>1.85){m.position[k]=Math.sign(m.position[k])*1.85;v[k==='x'?0:k==='y'?1:2]*=-1}})}info.textContent='Молекулярный газ: частицы движутся хаотично внутри сосуда. Число частиц меняется ползунком.'}
}
function size(){const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}resizeObs=new ResizeObserver(size);resizeObs.observe(stage);size();build();$('#pro-model').onchange=build;$('#pro-param').oninput=()=>{$('#pro-param-v').textContent=$('#pro-param').value;build()};let dragging=false,lastX=0,lastY=0;renderer.domElement.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId)});renderer.domElement.addEventListener('pointerup',()=>dragging=false);renderer.domElement.addEventListener('pointermove',e=>{if(!dragging)return;sceneGroup.rotation.y+=(e.clientX-lastX)*.008;sceneGroup.rotation.x+=(e.clientY-lastY)*.008;lastX=e.clientX;lastY=e.clientY});renderer.domElement.addEventListener('wheel',e=>{camera.position.multiplyScalar(e.deltaY>0?1.08:.92);camera.position.clampLength(3,18)},{passive:true});const clock=new THREE.Clock();function frame(){if(!shade.classList.contains('open')||tab!=='3d'){stop3d();return}raf=requestAnimationFrame(frame);const t=clock.getElapsedTime();moving.forEach(fn=>fn(t));renderer.render(scene,camera)}frame()}catch(e){info.textContent='WebGL недоступен в этом браузере: '+e.message}}
loadThree()
}
function auditExpose(){window.__barskovProData=data}
draw();
})();