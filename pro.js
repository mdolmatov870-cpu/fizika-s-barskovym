(()=>{'use strict';
if(window.__barskovPro)return;window.__barskovPro=true;
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='barskov_pro_v1',load=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){return {}}};
let data=Object.assign({student:{name:'',grade:'8',goal:'Олимпиада'},classes:[],experiments:[],assignments:[],completed:[]},load());
let cloudClient=null,cloudUser=null,cloudStatus='Supabase не настроен',cloudBusy=false,cloudPending=false,cloudWriteStamp=0,cloudTimer=0,cloudChannel=null,authSubscription=null;
let refreshAccountBackups = null;
function snapshot(){return {pro:data,academy:localStorage.getItem('barskov_academy_v1'),plus:localStorage.getItem('barskov_plus_v1'),map:window.BarskovMapCloud?.snapshot()}}
function applySnapshot(x,restore=false){
 if(!x)return false;
 if(x.pro&&typeof x.pro==='object')data=Object.assign(data,x.pro);
 if(typeof x.academy==='string')localStorage.setItem('barskov_academy_v1',x.academy);
 if(typeof x.plus==='string')localStorage.setItem('barskov_plus_v1',x.plus);
 localStorage.setItem(KEY,JSON.stringify(data));
 if(restore&&!x.map)return false;
 return Boolean(window.BarskovMapCloud?.apply(x.map,restore));
}
function save(){data.updatedAt=Date.now();localStorage.setItem(KEY,JSON.stringify(data));if(cloudClient&&cloudUser){clearTimeout(cloudTimer);cloudTimer=setTimeout(()=>syncCloud(false),900)}}
document.addEventListener('barskov:map-updated',()=>{if(cloudClient&&cloudUser)save()});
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
  if(row&&preferRemote&&localStamp===0){cloudPending=applySnapshot(row.payload)||cloudPending;data.updatedAt=remoteStamp;localStorage.setItem(KEY,JSON.stringify(data))}
  else if(row&&remoteStamp>localStamp&&!cloudPending){cloudPending=applySnapshot(row.payload)||cloudPending;data.updatedAt=remoteStamp;localStorage.setItem(KEY,JSON.stringify(data))}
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
function cloudFetch(input,options={}){
 const timeout=AbortSignal.timeout(12000);
 const caller=options.signal||input?.signal;
 return fetch(input,{...options,signal:caller?AbortSignal.any([caller,timeout]):timeout});
}
async function initCloud(){
 const cfg=window.BARSKOV_SUPABASE||{};
 if(!cfg.url||!cfg.anonKey){cloudStatus='Добавь Project URL и anon/publishable key в supabase-config.js';return}
 try{
  if(!window.supabase?.createClient)await new Promise((resolve,reject)=>{const sc=document.createElement('script');sc.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';const deadline=setTimeout(()=>{sc.remove();reject(new Error('Supabase SDK timeout'))},12000);sc.onload=()=>{clearTimeout(deadline);resolve()};sc.onerror=()=>{clearTimeout(deadline);reject(new Error('Не загрузился Supabase SDK'))};document.head.append(sc)});
  cloudClient=window.supabase.createClient(cfg.url,cfg.anonKey,{global:{fetch:cloudFetch},auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  const {data:sessionData,error}=await cloudClient.auth.getSession();if(error)throw error;
  if(sessionData.session){const refreshed=await cloudClient.auth.refreshSession();if(!refreshed.error&&refreshed.data.session)sessionData.session=refreshed.data.session}
  cloudUser=sessionData.session?.user||null;
  cloudStatus=cloudUser?'Вход выполнен: '+cloudUser.email:'Supabase подключён · войди или зарегистрируйся';
  showCloudStatus();
  if(cloudUser){await syncCloud(false);watchCloud()}
  if(authSubscription)authSubscription.unsubscribe();
  const authResult=cloudClient.auth.onAuthStateChange((event,session)=>{
   cloudUser=session?.user||null;
   cloudStatus=cloudUser?'Вход выполнен: '+cloudUser.email:'Вы не вошли';
   if(cloudUser){setTimeout(()=>{syncCloud(false);watchCloud()},0)}else if(cloudChannel){cloudClient.removeChannel(cloudChannel);cloudChannel=null}
   showCloudStatus();
   setTimeout(() => refreshAccountBackups?.(), 0);
  });
  authSubscription=authResult.data.subscription;
 }catch(e){cloudStatus='Не удалось подключить Supabase: '+(e.message||e);showCloudStatus();console.error(e)}
}
function watchCloud(){
 if(!cloudClient||!cloudUser)return;
 if(cloudChannel)cloudClient.removeChannel(cloudChannel);
 const watchedUser=cloudUser.id;
 cloudChannel=cloudClient.channel('user-data-'+watchedUser).on('postgres_changes',{event:'*',schema:'public',table:'user_data',filter:'user_id=eq.'+watchedUser},payload=>{
  if(!cloudUser||cloudUser.id!==watchedUser||!payload.new)return;
  const stamp=Date.parse(payload.new.updated_at)||0;
  if(cloudBusy){if(stamp>Math.max(Number(data.updatedAt||0),cloudWriteStamp))cloudPending=true;return;}
  if(stamp>Number(data.updatedAt||0)){const uploadMerged=applySnapshot(payload.new.payload);data.updatedAt=stamp;localStorage.setItem(KEY,JSON.stringify(data));cloudStatus='Получены изменения с другого устройства';showCloudStatus();if(tab==='student')draw();if(uploadMerged)save()}
 }).subscribe();
}

const topics=['Механика','Работа и энергия','Давление','Тепловые явления','Электричество','Оптика','Колебания и волны','Астрономия и эксперименты'];
const css='.pro-launch{position:fixed;left:18px;bottom:18px;z-index:99989;background:#1749d1;color:white;border:2px solid #17263d;padding:13px 18px;font-weight:900;box-shadow:5px 5px 0 #ff6b35;cursor:pointer}.pro-shade{display:none;position:fixed;inset:0;z-index:999999;background:#08111ded;padding:14px;align-items:center;justify-content:center}.pro-shade.open{display:flex}.pro-panel{width:min(1120px,100%);height:min(92vh,900px);overflow:auto;background:#f5f2e9;color:#17263d;border:2px solid #17263d;padding:18px;box-shadow:10px 10px 0 #1749d1;font:14px/1.5 system-ui}.pro-panel *{box-sizing:border-box}.pro-head{display:flex;justify-content:space-between;align-items:center;gap:12px;border-bottom:1px solid #c9c6bc;padding-bottom:12px}.pro-head h2{margin:0;font-size:25px;letter-spacing:-.05em}.pro-close,.pro-btn{border:1.5px solid #17263d;background:#1749d1;color:white;padding:10px 14px;font-weight:900;cursor:pointer;box-shadow:3px 3px 0 #ff6b35}.pro-btn.alt{background:#fffdf8;color:#17263d;box-shadow:3px 3px 0 #d9d5ca}.pro-tabs{display:flex;gap:7px;overflow:auto;padding:13px 0}.pro-tabs button{white-space:nowrap;border:1px solid #bcb8ad;background:#fffdf8;padding:9px 12px;font-weight:850;cursor:pointer}.pro-tabs button.active{background:#17263d;color:white}.pro-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px}.pro-card{background:#fffdf8;border:1px solid #d0ccc1;padding:14px;box-shadow:3px 3px 0 #e4e0d5}.pro-card h3{margin:0 0 8px}.pro-panel input,.pro-panel select,.pro-panel textarea{width:100%;padding:10px;border:1px solid #bdb9af;background:white;color:#17263d;margin:5px 0 10px}.pro-panel label{display:block;font-weight:800}.pro-muted{color:#697487;font-size:12px}.pro-stage{height:390px;background:#08172d;position:relative;margin:12px 0;border:1px solid #263d60;touch-action:pan-y}.pro-stage canvas{width:100%;height:100%;display:block}.pro-controls{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}.pro-readout{padding:10px;background:#eaf0ff;border-left:4px solid #1749d1;margin:10px 0}.pro-table{width:100%;border-collapse:collapse}.pro-table td,.pro-table th{border-bottom:1px solid #ddd;padding:8px;text-align:left}.pro-chip{display:inline-block;background:#eaf0ff;padding:3px 8px;margin:2px;font-size:11px;font-weight:800}.pro-ok{color:#187346}.pro-warn{color:#a85c00}.pro-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.pro-graph{width:100%;height:190px;background:#fff;border:1px solid #d0ccc1}.pro-panel details{background:#fffdf8;border:1px solid #ddd;padding:10px;margin:7px 0}.pro-panel summary{cursor:pointer;font-weight:850}@media(max-width:600px){.pro-shade{padding:4px}.pro-panel{height:96vh;padding:10px}.pro-stage{height:300px}.pro-launch{left:10px;bottom:10px}}';
const style=document.createElement('style');style.textContent=css;document.head.append(style);
const launch=document.createElement('button');launch.className='pro-launch';launch.textContent='⚡ Физика PRO';
const shade=document.createElement('div');shade.className='pro-shade';shade.innerHTML='<section class="pro-panel"><header class="pro-head"><div><div class="pro-muted">ФИЗИКА С БАРСКОВЫМ · PRO</div><h2>Практикум</h2></div><button class="pro-close">Закрыть ✕</button></header><nav class="pro-tabs"></nav><main id="pro-content"></main></section>';
document.body.append(launch,shade);
const tabs=[['3d','🪐 3D-миры'],['labs','🧪 Лаборатории'],['student','👤 Мой профиль'],['account','☁️ Мои данные'],['audit','🧠 Банк задач']];
let tab='3d',renderer=null,raf=0,sceneGroup=null,resizeObs=null;
const stop3d=()=>{if(raf)cancelAnimationFrame(raf);raf=0;if(resizeObs)resizeObs.disconnect();resizeObs=null;if(renderer){renderer.dispose();renderer.domElement.remove()}renderer=null;sceneGroup=null};
function open(){shade.classList.add('open');draw()}
function close(){stop3d();shade.classList.remove('open')}
launch.onclick=open;shade.querySelector('.pro-close').onclick=close;shade.addEventListener('click',e=>{if(e.target===shade)close()});
window.__barskovProSync=()=>{if(cloudClient&&cloudUser){data.updatedAt=Date.now();localStorage.setItem(KEY,JSON.stringify(data));clearTimeout(cloudTimer);cloudTimer=setTimeout(()=>syncCloud(false),900)}};
initCloud();
function draw(){stop3d();const nav=shade.querySelector('.pro-tabs');nav.innerHTML=tabs.map(t=>'<button data-t="'+t[0]+'" class="'+(tab===t[0]?'active':'')+'">'+t[1]+'</button>').join('');nav.querySelectorAll('button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;draw()});const c=$('#pro-content');c.innerHTML=render();wire()}
function render(){
if(tab==='account')return '<div class="pro-grid"><div class="pro-card"><div class="pro-muted">SUPABASE AUTH · ОБЛАЧНЫЙ ПРОФИЛЬ</div><h3>Аккаунт ученика</h3><p>Регистрация по электронной почте и паролю. Пароль обрабатывает Supabase Auth.</p><label>Email<input id="pro-auth-email" type="email" autocomplete="email" placeholder="you@example.com"></label><label>Пароль<input id="pro-auth-password" type="password" minlength="8" autocomplete="current-password" placeholder="Не менее 8 символов"></label><div class="pro-actions"><button class="pro-btn" id="pro-signup">Создать аккаунт</button><button class="pro-btn alt" id="pro-signin">Войти</button><button class="pro-btn alt" id="pro-signout">Выйти</button></div><div class="pro-readout" id="pro-cloud-status">'+esc(cloudStatus)+'</div><button class="pro-btn" id="pro-sync">Синхронизировать сейчас</button><p class="pro-muted">Если включено подтверждение email, проверь почту после регистрации.</p></div><div class="pro-card"><h3>Резервные копии прогресса</h3><p>Автоматическая копия создаётся при первом сохранении и затем не чаще одного раза в 24 часа при изменениях. Храним до 30 последних копий. Можно создать копию вручную, скачать её или восстановить прогресс.</p><div class="pro-actions"><button class="pro-btn" id="pro-backup-now">Создать копию сейчас</button></div><div class="pro-readout" id="pro-backup-status">Загружаю список копий…</div><div id="pro-backups"></div><p class="pro-muted">Копии доступны только владельцу аккаунта. В них входят профиль, прогресс учебной карты и Академии, результаты лабораторных работ. Прогресс можно переносить между устройствами через облачный аккаунт.</p></div></div>';
if(tab==='3d')return '<div class="pro-card"><div class="pro-muted">WEBGL · THREE.JS · УПРАВЛЯЕМАЯ 3D-СЦЕНА</div><div class="pro-grid"><label>Модель<select id="pro-model"><option value="pendulum">Маятник</option><option value="orbit">Орбитальное движение</option><option value="field">Электрическое поле</option><option value="gas">Молекулярный газ</option></select></label><label>Параметр модели<input id="pro-param" type="range" min="1" max="10" value="4"><span id="pro-param-v">4</span></label><label>Скорость анимации<input id="pro-speed" type="range" min=".2" max="2" step=".1" value="1"></label></div><div class="pro-stage" id="pro-stage"></div><div class="pro-readout" id="pro-3d-info">Загружаю 3D-движок…</div><p class="pro-muted">Перетаскивай мышью или пальцем, чтобы вращать сцену. Колёсико меняет масштаб. Модели учебные, параметры и масштабы указаны отдельно.</p></div>';
if(tab==='labs')return `<section class="pro-lab-workspace" aria-label="Виртуальная лаборатория"><div class="pro-experiment-grid"><div class="pro-card pro-experiment-controls"><h3>Параметры опыта</h3><label>Лабораторная работа<select id="pro-lab"><option value="ohm">Закон Ома</option><option value="density">Определение плотности</option><option value="pressure">Давление жидкости</option><option value="heat">Нагрев воды</option><option value="lens">Собирающая линза</option><option value="pendulum">Маятник</option></select></label><div id="pro-lab-inputs"></div></div><div class="pro-card pro-experiment-model"><h3>Установка</h3><div id="pro-lab-sim" class="pro-lab-sim"></div></div><div class="pro-card pro-experiment-readout"><h3>Показания</h3><div id="pro-lab-result" class="pro-readout"></div><div class="pro-actions"><button class="pro-btn" id="pro-measure">Записать измерение</button><button class="pro-btn alt" id="pro-reset-lab">Сбросить опыт</button></div></div></div><div id="pro-protocol" class="pro-card pro-protocol"></div><div class="pro-card pro-experiment-series"><h3>График измерений</h3><svg id="pro-graph" class="pro-graph" viewBox="0 0 500 190" role="img" aria-label="График измерений"></svg><div class="pro-actions"><button class="pro-btn" id="pro-report">Скачать отчёт</button></div></div><div class="pro-card pro-experiment-series"><h3>Журнал измерений</h3><div id="pro-measures"></div></div></section>`;
if(tab==='student')return '<div class="pro-grid"><div class="pro-card"><h3>Профиль ученика</h3><label>Имя<input id="pro-name" value="'+esc(data.student.name)+'" placeholder="Как тебя зовут?"></label><label>Класс<select id="pro-grade">'+['7','8','9'].map(x=>'<option '+(data.student.grade===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label><label>Цель<select id="pro-goal">'+['Школьная физика','Подготовка к ОГЭ','Олимпиада','Углублённое изучение'].map(x=>'<option '+(data.student.goal===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label><button class="pro-btn" id="pro-save-student">Сохранить профиль</button></div><div class="pro-card"><h3>Мой прогресс</h3><div class="pro-readout"><b>'+data.completed.length+'</b> отметок о выполнении · <b>'+data.experiments.length+'</b> измерений</div><p>Учебная цель: '+esc(data.student.goal)+'</p><p>Класс: '+esc(data.student.grade)+'</p><p>Основной прогресс тренажёров хранится в локальном профиле Академии и дополнительной лаборатории.</p></div><div class="pro-card"><h3>Перенос между устройствами</h3><p>Экспортируй профиль и импортируй JSON на другом устройстве.</p><div class="pro-actions"><button class="pro-btn" id="pro-export">Экспорт профиля</button><label class="pro-btn alt">Импорт JSON<input type="file" id="pro-import" accept="application/json" style="display:none"></label></div></div></div>';
const bank=window.__barskovTaskBank||[],school=window.__barskovSchoolBank||[],main=window.__barskovOlympiadBank||[];
const source=main.length?main:bank,bookOnly=source.length>0&&source.every(x=>Array.isArray(x)&&x.length>=9&&x[2]===null);const all=source.map(x=>Array.isArray(x)?({topic:x[0],q:x[1],a:x[2],unit:x[3],explain:x[4],level:x[5]}):({topic:x.t,q:x.q,a:x.a,unit:x.u,explain:x.e,level:x.level}));
const unique=new Map();all.forEach(x=>{const k=x.q.trim().toLowerCase();if(!unique.has(k))unique.set(k,x)});
const arr=[...unique.values()],dups=all.length-arr.length,missing=bookOnly?[]:arr.filter(x=>!x.topic||!x.q||!Number.isFinite(Number(x.a))||!x.unit||!x.explain),topicsCount=[...new Set(arr.map(x=>x.topic))].map(t=>[t,arr.filter(x=>x.topic===t).length]);
const mismatch=bookOnly?[]:arr.filter(x=>{const a=Number(x.a);return !Number.isFinite(a)||Math.abs(a)>1e12||x.explain.length<35||/[?]$/.test(x.explain)});
return '<div class="pro-grid"><div class="pro-card"><h3>Проверка банка задач</h3><div class="pro-readout"><b>'+arr.length+'</b> уникальных формулировок · <b>'+dups+'</b> повторов в двух банках · <b>'+missing.length+'</b> неполных записей</div><p>'+ (bookOnly?'Это каталог задач из сборника 7 класса. Сканы страниц содержат точные формулировки и рисунки; числовые ответы здесь не проверяются.':'Найдены данные из '+(main.length?'основного':'')+(bank.length?' и дополнительного':'')+' банка. Автоматический аудит проверяет структуру и повторы, но не заменяет экспертную проверку физического решения.') +'</p></div><div class="pro-card"><h3>Проверки качества</h3><p>Короткие/подозрительные объяснения: '+mismatch.length+'</p><p>Отсутствующие поля или нечисловые ответы: '+missing.length+'</p><p>Точные повторы формулировок: '+dups+'</p></div></div><div class="pro-card"><h3>Распределение по темам</h3><table class="pro-table"><tr><th>Тема</th><th>Задач</th></tr>'+topicsCount.map(x=>'<tr><td>'+esc(x[0])+'</td><td>'+x[1]+'</td></tr>').join('')+'</table></div><div class="pro-card"><h3>Подозрительные записи для ручной проверки</h3><div style="max-height:350px;overflow:auto">'+mismatch.slice(0,100).map((x,i)=>'<details><summary>'+esc(x.topic)+' · '+esc(x.level)+' · '+esc(x.q.slice(0,140))+'</summary><p><b>Ответ:</b> '+esc(x.a)+' '+esc(x.unit)+'</p><p>'+esc(x.explain)+'</p></details>').join('')+'</div><p class="pro-muted">Каталог связан со страницами оригинального сборника.</p></div>';
}
function wire(){if(tab==='audit'&&!(window.__barskovOlympiadBank||[]).length&&window.__barskovEnsureTaskbook)window.__barskovEnsureTaskbook().then(()=>draw()).catch(()=>{});
if(tab==='account')initAccount();
if(tab==='3d')init3d();
if(tab==='labs')initLabs();
if(tab==='student'){
$('#pro-save-student').onclick=()=>{data.student={name:$('#pro-name').value.trim(),grade:$('#pro-grade').value,goal:$('#pro-goal').value};save();draw()};
$('#pro-export').onclick=()=>download('barskov-profile.json',JSON.stringify({pro:data,academy:localStorage.getItem('barskov_academy_v1'),plus:localStorage.getItem('barskov_plus_v1')},null,2),'application/json');
$('#pro-import').onchange=async e=>{try{const x=JSON.parse(await e.target.files[0].text());if(x.pro)data=x.pro;if(x.academy)localStorage.setItem('barskov_academy_v1',x.academy);if(x.plus)localStorage.setItem('barskov_plus_v1',x.plus);save();draw()}catch(err){alert('Не удалось импортировать файл: '+err.message)}};
}
/* student-only workspace */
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
  if (!backupStatus.isConnected) return;
  const userId = cloudUser?.id;
  if(!userId){backupStatus.textContent='Войди в аккаунт, чтобы управлять резервными копиями.';backupList.innerHTML='';return}
  backupStatus.textContent='Загружаю резервные копии…';
  const {data:rows,error}=await cloudClient.from('user_data_backups').select('id,source,created_at').eq('user_id',userId).order('created_at',{ascending:false}).limit(30);
  if (cloudUser?.id !== userId || !backupStatus.isConnected) return;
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
   const restoredAt=Date.now();
   const payload=row.payload?.map?{...row.payload,map:{...row.payload.map,resetAt:restoredAt}}:row.payload;
   const {error:restoreError}=await cloudClient.from('user_data').upsert({user_id:cloudUser.id,payload,updated_at:new Date(restoredAt).toISOString()},{onConflict:'user_id'});
   if(restoreError){backupStatus.textContent='Не удалось восстановить: '+restoreError.message;return}
   applySnapshot(payload,true);data.updatedAt=restoredAt;localStorage.setItem(KEY,JSON.stringify(data));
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
 refreshAccountBackups = loadBackups;
 loadBackups();
 showCloudStatus();
}
function download(name,content,type){const u=URL.createObjectURL(new Blob([content],{type:type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function initLabs(){
if(!document.getElementById('pro-simulation-styles')){const labStyle=document.createElement('style');labStyle.id='pro-simulation-styles';labStyle.textContent=".pro-lab-sim{border:1px solid var(--pro-line,#d5dbea);border-radius:14px;padding:12px;margin:12px 0;background:var(--pro-soft,#f5f7fb)}.pro-lab-sim svg{display:block;width:100%;max-height:230px}.pro-sim-head,.pro-sim-actions{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.pro-sim-head span{font-size:12px;font-weight:800}.pro-sim-actions{margin-top:8px}.pro-pendulum-arm{animation-name:proPendulumSwing;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}.pro-lab-sim button{cursor:pointer}@keyframes proPendulumSwing{from{transform:rotate(-10deg)}to{transform:rotate(10deg)}}@media(prefers-reduced-motion:reduce){.pro-pendulum-arm{animation:none!important}}";document.head.append(labStyle);}

const specs={ohm:[['Напряжение U, В',12,1,24,.05],['Сопротивление R, Ом',6,1,100,.1]],density:[['Масса m, кг',2,.1,20,.001],['Объём V, л',1,.1,20,.01]],pressure:[['Плотность ρ, кг/м³',1000,100,15000,5],['Глубина h, м',2,.1,20,.005]],heat:[['Масса воды m, кг',1,.1,10,.001],['Изменение температуры ΔT, °C',30,1,100,.2]],lens:[['Фокусное расстояние f, см',10,2,50,.1],['Расстояние до предмета a, см',30,2,150,.2]],pendulum:[['Длина l, м',1,.1,5,.002],['Время 10 колебаний, с',20,2,60,.2]]};
const protocols={
  ohm:['Проверь, как напряжение влияет на ток','При постоянном сопротивлении I = U/R.','Запиши два измерения с одинаковым R и разным U.','Сравни, во сколько раз изменились напряжение и ток.','U, В','I, А'],
  density:['Найди плотность образца','ρ = m/V. Один литр равен 0,001 м³.','Введи массу и объём и запиши измерение.','Укажи плотность с единицами и оцени погрешность.','V, л','ρ, кг/м³'],
  pressure:['Исследуй давление на глубине','p = ρgh — давление столба жидкости без атмосферного давления.','Сохрани измерения на двух глубинах при одной плотности.','Проверь, пропорционально ли давление глубине.','h, м','p, Па'],
  heat:['Измерь энергию нагрева воды','Q = cmΔT. В модели воде передаётся 85% энергии нагревателя.','Зафиксируй массу и измени температуру в двух измерениях.','Сравни энергию нагревателя и теплоту, полученную водой.','ΔT, °C','Q, Дж'],
  lens:['Определи тип изображения','1/f = 1/a + 1/b. При b < 0 изображение мнимое.','Запиши измерения с предметом дальше фокуса и ближе фокуса.','Объясни, почему знак b меняется при переходе через фокус.','a, см','b, см'],
  pendulum:['Сравни период маятника с расчётом','При малых колебаниях T₀ = 2π√(l/g).','Введи время десяти колебаний и запиши серию. Удлини нить и повтори.','Сравни измеренный период с расчётом и объясни расхождение.','l, м','T, с']
};
let measurements=[];
function sample(v,res){return v+(Math.random()-.5)*res}
function calc(commit=false){
const mode=$('#pro-lab').value,spec=specs[mode],raw=[...$('#pro-lab-inputs').querySelectorAll('input[data-i]')].map((x,i)=>{const v=x.valueAsNumber,safe=Number.isFinite(v)?Math.min(spec[i][3],Math.max(spec[i][2],v)):spec[i][1];if(commit)x.value=String(safe);return safe}),n=Number($('#pro-repeat').value),trials=[];
for(let j=0;j<n;j++){const v=raw.map((x,i)=>sample(x,spec[i][4]));let x,y,formula,result,theory,unit,detail='';
if(mode==='ohm'){x=v[0];y=x/v[1];theory=raw[0]/raw[1];formula='I = U/R';unit='А';result='Сила тока I = '+y.toFixed(3)+' А; мощность P = '+(x*y).toFixed(2)+' Вт'}
if(mode==='density'){x=v[1];y=v[0]/(x/1000);theory=raw[0]/(raw[1]/1000);formula='ρ = m/V';unit='кг/м³';result='Плотность ρ = '+y.toFixed(0)+' кг/м³'}
if(mode==='pressure'){x=v[1];y=v[0]*9.81*x;theory=raw[0]*9.81*raw[1];formula='p = ρgh';unit='Па';result='Гидростатическое давление p = '+y.toFixed(0)+' Па'}
if(mode==='heat'){x=v[1];const useful=v[0]*4186*x;y=useful/.85;theory=raw[0]*4186*raw[1]/.85;formula='Qₕ = cmΔT / η, η≈0,85';unit='Дж';result='Энергия нагревателя Q = '+y.toFixed(0)+' Дж; воде передано '+useful.toFixed(0)+' Дж';detail='Учтены теплопотери около 15%'}
if(mode==='lens'){x=v[1];const inFocus=Math.abs(raw[1]-raw[0])<1e-8;y=inFocus||Math.abs(x-v[0])<1e-8?Infinity:v[0]*x/(x-v[0]);theory=inFocus?Infinity:raw[0]*raw[1]/(raw[1]-raw[0]);formula='1/f = 1/a + 1/b';unit='см';result=!Number.isFinite(y)?'Предмет в фокусе: изображение на бесконечности':y<0?'Виртуальное изображение, b = '+y.toFixed(2)+' см':'Действительное изображение, b = '+y.toFixed(2)+' см';detail=inFocus?'Идеальная модель: погрешность в фокусе не учитывается':'Знак b определяет тип изображения'}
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
function graph(){
  const svg=$('#pro-graph');
  const points=measurements.filter(m=>Number.isFinite(m.x)&&Number.isFinite(m.y)).sort((a,b)=>a.x-b.x);
  svg.toggleAttribute('hidden',!points.length);
  if(!points.length){svg.replaceChildren();return;}
  const [,,,,xLabel,yLabel]=protocols[$('#pro-lab').value];
  const bounds=key=>{
    const values=points.map(m=>m[key]), min=Math.min(...values), max=Math.max(...values);
    const padding=(max-min)*.08 || Math.max(Math.abs(min)*.08,.01);
    return [min-padding,max+padding];
  };
  const [minX,maxX]=bounds('x'),[minY,maxY]=bounds('y');
  const x=value=>67+(value-minX)/(maxX-minX)*410;
  const y=value=>157-(value-minY)/(maxY-minY)*124;
  const format=value=>value.toLocaleString('ru-RU',{maximumSignificantDigits:3});
  const ticks=Array.from({length:5},(_,i)=>{
    const xv=minX+i*(maxX-minX)/4,yv=minY+i*(maxY-minY)/4;
    return `<path d="M${x(xv)} 33V157M67 ${y(yv)}H477" class="pro-graph-grid"/><text x="${x(xv)}" y="173" text-anchor="middle">${format(xv)}</text><text x="60" y="${y(yv)+4}" text-anchor="end">${format(yv)}</text>`;
  }).join('');
  svg.innerHTML=`<g font-size="12" fill="currentColor">${ticks}<path d="M67 28V157H480" fill="none" class="pro-graph-axis"/><text x="15" y="17">${yLabel}</text><path d="M363 13h.01" class="pro-graph-legend"/><text x="373" y="17">Измерения</text><text x="479" y="187" text-anchor="end">${xLabel}</text>
  ${points.map(m=>`<circle cx="${x(m.x)}" cy="${y(m.y)}" r="4" class="pro-graph-point"><title>${format(m.x)} · ${format(m.y)}</title></circle>`).join('')}</g>`;
}
function renderSimulation(){
const mode=$('#pro-lab').value,vals=[...$('#pro-lab-inputs').querySelectorAll('input[data-i]')].map((x,i)=>{const s=specs[mode][i],v=x.valueAsNumber;return Number.isFinite(v)?Math.min(s[3],Math.max(s[2],v)):s[1]});
const box=$('#pro-lab-sim');let html='';
if(mode==='pendulum'){
const length=vals[0]||1,measured=vals[1]/10,period=2*Math.PI*Math.sqrt(length/9.81),speed=period/2,rod=70+length/5*70,bob=32+rod;
html='<div class="pro-sim-head"><b>Маятник</b><span>Теория: T₀ = '+period.toFixed(2)+' с · измерено: '+measured.toFixed(2)+' с</span></div><svg viewBox="0 0 440 250" role="img" aria-label="Анимированная модель математического маятника"><path d="M105 30 H335" stroke="currentColor" stroke-width="8" stroke-linecap="round"/><circle cx="220" cy="32" r="7" fill="#ff6b35"/><g class="pro-pendulum-arm" style="transform-box:view-box;transform-origin:220px 32px;animation-duration:'+speed.toFixed(2)+'s"><path d="M220 32 V'+bob.toFixed(1)+'" stroke="#74a9ff" stroke-width="5"/><circle cx="220" cy="'+(bob+6).toFixed(1)+'" r="23" fill="#ff6b35" stroke="#17263d" stroke-width="4"/><path d="M220 32 V'+(bob+6).toFixed(1)+'" stroke="#fff" stroke-width="2" stroke-dasharray="4 7"/></g><path d="M135 210 Q220 245 305 210" fill="none" stroke="currentColor" stroke-dasharray="5 6" opacity=".5"/><text x="220" y="238" text-anchor="middle" fill="currentColor" font-size="12">Малая амплитуда · без сопротивления воздуха</text></svg><div class="pro-sim-actions"><button type="button" class="pro-btn alt" id="pro-sim-toggle">Пауза</button><span class="pro-muted">Длина нити: '+length.toFixed(2)+' м · g = 9,81 м/с²</span></div>';
}else if(mode==='ohm'){
const u=vals[0]||12,r=vals[1]||6;
html='<div class="pro-sim-head"><b>Электрическая цепь</b><span>I = '+(u/r).toFixed(2)+' А</span></div><svg viewBox="0 0 440 170" role="img" aria-label="Схема цепи по закону Ома"><path d="M55 45 H165 M275 45 H385 V130 H55 V45" fill="none" stroke="#74a9ff" stroke-width="5"/><path d="M165 45 l12 -16 18 32 18 -32 18 32 18 -32 18 32 8 -16" fill="none" stroke="#ff6b35" stroke-width="5"/><path d="M55 70 V112 M40 82 H70 M45 98 H65" stroke="#74a9ff" stroke-width="4"/><circle cx="220" cy="45" r="5" fill="#ff6b35"/><text x="220" y="18" text-anchor="middle" fill="currentColor" font-size="13">R = '+r+' Ом</text><text x="220" y="158" text-anchor="middle" fill="currentColor" font-size="13">U = '+u+' В</text></svg>';
}else if(mode==='lens'){
const f=vals[0],obj=vals[1],b=Math.abs(obj-f)<1e-8?Infinity:f*obj/(obj-f);
const scale=Math.min(5,155/Math.max(obj,f,Number.isFinite(b)?Math.abs(b):0));
const xObject=220-obj*scale,focalPx=f*scale,imageX=220+b*scale;
const objectHeight=Number.isFinite(b)?Math.min(47,64*obj/Math.abs(b)):Math.min(47,55*obj/195/scale);
const objectY=85-objectHeight, imageY=85+objectHeight*b/obj;
const path=(d,color,extra='')=>`<path d="${d}" stroke="${color}" stroke-width="2.5" fill="none" ${extra}/>`;
const left=`M${xObject} ${objectY}`;
const edge=415;
const yParallel=objectY+(edge-220)*objectHeight/focalPx;
const yCenter=85+(edge-220)*objectHeight/(obj*scale);
let rays=path(`${left} H220 L${edge} ${yParallel}`,'#ffb363')+path(`${left} L220 85 L${edge} ${yCenter}`,'#74a9ff');
if(Number.isFinite(b)){
  if(b<0) rays+=path(`M${imageX} ${imageY} L220 ${objectY} M${imageX} ${imageY} L220 85`,'currentColor','stroke-dasharray="4 4"');
  rays+=path(`M${imageX} 85 V${imageY}`,'#69e4d7');
}
html='<div class="pro-sim-head"><b>Собирающая линза</b><span>'+(Number.isFinite(b)?(b>0?'Действительное':'Виртуальное')+' изображение · b = '+b.toFixed(1)+' см':'Предмет в фокусе · b → ∞')+'</span></div><svg viewBox="0 0 440 170" role="img" aria-label="Ход лучей через собирающую линзу"><path d="M18 85 H422" stroke="#91a9c5"/><path d="M220 18 Q185 85 220 152 Q255 85 220 18" fill="#73b9ff55" stroke="#74a9ff" stroke-width="3"/><path d="M'+xObject+' '+objectY+' V85" stroke="#ffb363" stroke-width="4"/>'+rays+'<path d="M'+(220-focalPx)+' 80 V90 M'+(220+focalPx)+' 80 V90" stroke="currentColor" stroke-width="2"/><text x="'+xObject+'" y="155" text-anchor="middle" fill="currentColor" font-size="10">Предмет</text><text x="220" y="165" text-anchor="middle" fill="currentColor" font-size="10">Линза</text><text x="220" y="12" text-anchor="middle" fill="currentColor" font-size="10">F</text></svg>';
}else if(mode==='heat'){
const m=vals[0]||1,d=vals[1]||30,q=m*4186*d;
html='<div class="pro-sim-head"><b>Нагрев воды</b><span>Q = '+(q/1000).toFixed(1)+' кДж</span></div><svg viewBox="0 0 440 170" role="img" aria-label="Нагрев воды в сосуде"><path d="M140 25 V130 Q140 145 155 145 H285 Q300 145 300 130 V25" fill="#73b9ff22" stroke="currentColor" stroke-width="4"/><path d="M148 88 Q220 78 292 88 V132 H148Z" fill="#73b9ff" opacity=".7"/><path d="M180 18 q-12 -12 0 -24 M220 18 q-12 -12 0 -24 M260 18 q-12 -12 0 -24" stroke="#ff6b35" stroke-width="3" fill="none"/><text x="220" y="165" text-anchor="middle" fill="currentColor" font-size="12">'+m.toFixed(2)+' кг воды · ΔT = '+d.toFixed(1)+' °C</text></svg>';
}else if(mode==='pressure'){
const rho=vals[0]||1000,h=vals[1]||2,probeY=45+Math.min(85,h/20*85);
html='<div class="pro-sim-head"><b>Давление жидкости</b><span>p = '+(rho*9.81*h).toFixed(0)+' Па</span></div><svg viewBox="0 0 440 170" role="img" aria-label="Давление жидкости в сосуде"><path d="M130 18 V145 H310 V18" fill="#73b9ff18" stroke="currentColor" stroke-width="4"/><path d="M134 45 H306 V141 H134Z" fill="#73b9ff" opacity=".45"/><path d="M134 45 H306" stroke="#74a9ff" stroke-width="3"/><path d="M220 48 V'+probeY.toFixed(1)+' m-8 -10 8 12 8 -12" stroke="#ff6b35" stroke-width="4" fill="none"/><text x="230" y="'+Math.max(62,probeY-8).toFixed(1)+'" fill="currentColor" font-size="12">h = '+h.toFixed(1)+' м</text><text x="220" y="164" text-anchor="middle" fill="currentColor" font-size="12">ρ = '+rho.toFixed(0)+' кг/м³</text></svg>';
}else{
const m=vals[0]||2,v=vals[1]||1,rho=m/(v/1000),fillY=140-Math.min(95,v/20*95);
html='<div class="pro-sim-head"><b>Определение плотности</b><span>ρ = '+rho.toFixed(0)+' кг/м³</span></div><svg viewBox="0 0 440 170" role="img" aria-label="Измерение массы и объёма"><path d="M125 30 H315 V145 H125Z" fill="#73b9ff22" stroke="currentColor" stroke-width="4"/><path d="M130 '+fillY.toFixed(1)+' H310 V140 H130Z" fill="#73b9ff" opacity=".5"/><path d="M90 145 H350 M220 145 V155" stroke="currentColor" stroke-width="4"/><text x="220" y="20" text-anchor="middle" fill="currentColor" font-size="12">m = '+m.toFixed(2)+' кг · V = '+v.toFixed(2)+' л</text></svg>';
}
box.innerHTML=html;
const toggle=$('#pro-sim-toggle');if(toggle)toggle.onclick=()=>{const arm=box.querySelector('.pro-pendulum-arm');const paused=arm.style.animationPlayState==='paused';arm.style.animationPlayState=paused?'running':'paused';toggle.textContent=paused?'Пауза':'Продолжить'};
}
function refresh(){const mode=$('#pro-lab').value;measurements=[];
const [goal,theory,method,conclusion]=protocols[mode];
$('#pro-protocol').innerHTML=`<div><small>ЦЕЛЬ ОПЫТА</small><h3>${goal}</h3><p>${theory}</p></div><details><summary>Ход работы и вывод</summary><p>${method}</p><p>${conclusion}</p></details>`;
$('#pro-lab-inputs').innerHTML=specs[mode].map((x,i)=>'<label>'+x[0]+'<input type="number" step="any" value="'+x[1]+'" min="'+x[2]+'" max="'+x[3]+'" data-i="'+i+'"><small class="pro-muted">Цена деления прибора: ±'+x[4]+'</small></label>').join('');calc();renderSimulation();graph();$('#pro-measures').innerHTML='Измерений пока нет'}
$('#pro-lab').onchange=refresh;
$('#pro-measure').onclick=()=>{const m=calc(true);measurements.push(m);data.experiments.push({...m,date:new Date().toISOString()});save();$('#pro-measures').innerHTML=measurements.map((x,i)=>'<div class="pro-readout">Серия №'+(i+1)+' · '+esc(x.result)+'<br><small>'+x.repeats+' повторов · погрешность среднего '+(Number.isFinite(x.standardError)?x.standardError.toPrecision(2):'—')+'</small></div>').join('');graph()};
$('#pro-reset-lab').onclick=()=>{measurements=[];refresh()};
$('#pro-report').onclick=()=>{const mode=$('#pro-lab').value;download('physics-lab-report.txt','Лабораторная работа: '+mode+'\nДата: '+new Date().toLocaleString('ru-RU')+'\nМодель учитывает случайную погрешность измерений и повторные опыты.\n'+measurements.map((m,i)=>(i+1)+'. '+m.formula+'; '+m.result+'; повторов: '+m.repeats+'; стандартная ошибка: '+m.standardError).join('\n')+'\nВывод: сравните среднее экспериментальное значение с теоретическим; оцените случайную и приборную погрешности.','text/plain')};
const repeat=document.createElement('label');repeat.innerHTML='Повторные измерения<select id="pro-repeat"><option value="1">1 опыт</option><option value="3" selected>3 опыта</option><option value="5">5 опытов</option><option value="10">10 опытов</option></select>';$('#pro-lab-inputs').after(repeat);$('#pro-lab-inputs').oninput=()=>{calc();renderSimulation()};$('#pro-repeat').onchange=()=>calc();refresh()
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
