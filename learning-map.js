(() => {
  'use strict';
  const root = document.getElementById('learning-dashboard');
  if (!root || typeof units === 'undefined') return;
  const KEY = 'barskov-learning-map-v1';
  const APP_KEY = 'barskov-app-v5';
  const grades = { '7':'Механика и силы', '8':'Тепло, ток и свет', '9':'Движение, волны и атом' };
  const sections = [
    { id: 'mechanics', grade: '7', name: 'Механика', icon: '↗', tone: 'blue', pick: (u, i) => i === 0 },
    { id: 'pressure', grade: '7', name: 'Давление и жидкости', icon: '◉', tone: 'sky', pick: (u, i) => i === 4 },
    { id: 'energy', grade: '7', name: 'Работа и энергия', icon: '✦', tone: 'amber', pick: (u, i) => i === 5 },
    { id: 'thermo', grade: '8', name: 'Тепловые явления', icon: '◒', tone: 'coral', pick: (u, i, j) => i === 1 && j < 2 },
    { id: 'molecular', grade: '8', name: 'Состояния вещества', icon: '◌', tone: 'amber', pick: (u, i, j) => i === 1 && j === 2 },
    { id: 'electricity', grade: '8', name: 'Электричество', icon: 'ϟ', tone: 'violet', pick: (u, i) => i === 2 },
    { id: 'magnetism', grade: '8', name: 'Магнетизм', icon: '⊙', tone: 'mint', pick: (u, i, j) => i === 7 && j < 2 },
    { id: 'optics', grade: '8', name: 'Оптика', icon: '◇', tone: 'sky', pick: (u, i) => i === 3 },
    { id: 'waves', grade: '8', name: 'Колебания и волны', icon: '∿', tone: 'pink', pick: (u, i) => i === 6 },
    { id: 'space', grade: '8', name: 'Вселенная', icon: '✧', tone: 'blue', pick: (u, i, j) => i === 7 && j === 2 },
    ...(window.BarskovGrade9 || [])
  ];
  const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; } };
  let state = read(KEY, { done: [], favorites: [] });
  if (!Array.isArray(state.done)) state.done = [];
  if (!Array.isArray(state.favorites)) state.favorites = [];
  if (!state.activity || typeof state.activity !== 'object') state.activity = {};
  const supportedGrade = grade => Object.hasOwn(grades, grade);
  if (!supportedGrade(state.grade)) {
    const savedGrade = String(read(APP_KEY, {profile:{grade:'7'}}).profile?.grade);
    state.grade = supportedGrade(savedGrade) ? savedGrade : '7';
  }
  if (!state.finishedAt || typeof state.finishedAt !== 'object') state.finishedAt = {};
  const dateLabel = date => date.toLocaleDateString('ru-RU');
  const percent = (n, count) => count ? Math.round(n / count * 100) : 0;
  const routeHashes = {'#learning-search':'search','#learning-progress':'progress','#learning-dashboard':'home'};
  let screen = routeHashes[location.hash] || 'home';
  const bank9 = window.BarskovGrade9Tasks || [];
  const renderTask9 = (task,extra) => window.BarskovGrade9Practice.render(task,extra);
  if (!state.solved9 || typeof state.solved9 !== 'object') state.solved9 = {};
  if (!state.mistakes9 || typeof state.mistakes9 !== 'object') state.mistakes9 = {};
  let activeSection = null;
  let activeLesson = null;
  let activeTaskId = null;
  let grade8Tasks = null;
  const save = () => {
    localStorage.setItem(KEY, JSON.stringify(state));
    document.dispatchEvent(new Event('barskov:map-updated'));
  };
  const modules = section => section.lessons
    ? section.lessons.map(content => ({key:`grade9:${section.id}:${content.id}`, title:content.title, content, hasTasks:bank9.some(task=>task.lesson===content.id)}))
    : units.flatMap((unit, i) => unit.lessons.flatMap((lesson, j) => section.pick(unit, i, j, lesson) ? [{ key: `${section.id}:${i}:${j}`, title: lesson.title, unit: i, lesson: j, hasTasks: section.grade==='8'?['thermo','molecular','electricity','optics'].includes(section.id):Boolean(lesson.bookFilter && lesson.bookFilter !== 'none') }] : []));
  if (!state.migrated) {
    const prior = new Set(read(APP_KEY, { completed: [] }).completed || []);
    sections.flatMap(modules).forEach(item => { if (prior.has(item.unit) && !state.done.includes(item.key)) state.done.push(item.key); });
    state.migrated = true;
    save();
  }
  if (!state.gradeMigrated) {
    state.done = [...new Set(state.done.map(key => key.replace(/^mechanics:4:/,'pressure:4:').replace(/^mechanics:5:/,'energy:5:')))];
    state.gradeMigrated = true;
    save();
  }
  const doneCount = section => modules(section).filter(item => state.done.includes(item.key)).length;
  const gradeSections = () => sections.filter(section => section.grade === state.grade);
  const total = () => gradeSections().reduce((sum, section) => sum + modules(section).length, 0);
  const completed = () => gradeSections().reduce((sum, section) => sum + doneCount(section), 0);
  const current = () => gradeSections().find(section => doneCount(section) < modules(section).length) || gradeSections().at(-1);
  const next = () => { const section = current(); return { section, module: modules(section).find(item => !state.done.includes(item.key))  }; };
  const app = () => {
    const profile = read(APP_KEY, { profile: { name: 'Ученик', grade: '7' }, xp: 0, streak: 0 });
    return {...profile, xp:(Number(profile.xp)||0)+10*Object.keys(state.solved9).length};
  };
  const allModules = () => sections.flatMap(modules);
  const recent = () => allModules().filter(item => state.done.includes(item.key) && Number.isFinite(state.finishedAt[item.key]))
    .sort((a,b) => state.finishedAt[b.key] - state.finishedAt[a.key]);
  const renderBrief = () => {
    const brief = document.getElementById('lab-brief');
    if (!brief) return;
    const upcoming = next();
    const today = recent().some(item => dateLabel(new Date(state.finishedAt[item.key])) === dateLabel(new Date()));
    const mastery = completed();
    const session = document.getElementById('cover-session');
    const tip = document.getElementById('mentor-tip');
    if (session) {
      session.hidden = false;
      session.innerHTML = `<div><small>${state.grade} КЛАСС · СЛЕДУЮЩИЙ УРОК</small><strong>${safe(upcoming.module?.title || 'Маршрут завершён')}</strong></div>
        <div><span>${mastery} из ${total()} уроков</span><progress max="100" value="${percent(mastery,total())}" aria-label="Прогресс класса"></progress></div>`;
    }
    if (tip) {
      tip.hidden = false;
      tip.textContent = !upcoming.module ? 'Повтори тему, которая далась сложнее всего.' :
        upcoming.module.hasTasks ? 'Перед решением выпиши данные и проверь единицы.' :
        'Попробуй объяснить формулу своими словами.';
    }
    brief.hidden = false;
    brief.innerHTML = `<div><small>ЦЕЛЬ НА СЕГОДНЯ</small><strong>${today ? '✓ Выполнена' : 'Пройди один урок'}</strong><span>${today ? 'Урок завершён сегодня' : 'Урок засчитывается после практики, если в нём есть задача'}</span></div>
      <div><small>ДОСТИЖЕНИЕ</small><strong>${!mastery ? 'Первый шаг впереди' : mastery===total() ? 'Весь маршрут' : mastery>=5 ? 'Пять уроков' : 'Первый шаг'}</strong><a href="#learning-progress" data-route="progress">Мой прогресс →</a></div>`;
  };
  const status = (section, index) => {
    const n = doneCount(section), count = modules(section).length;
    if (count && n === count) return 'Завершён';
    if (n) return 'В процессе';
    if (gradeSections().slice(0,index).some(previous => doneCount(previous) < modules(previous).length)) return 'Пока закрыт';
    return 'Доступен';
  };
  const nav = () => [['home','Главная','⌂'],['search','Поиск задач','⌕'],['progress','Мой прогресс','▥'],['favorites','Избранные задачи','☆'],['rating','Рейтинг','♛'],...(state.grade==='9'?[['practice9','Практика 9 класса','∑']]:[]),['settings','Настройки','⚙']].map(([id,label,icon]) => `<button type="button" class="map-nav-item ${screen === id ? 'selected' : ''}" data-screen="${id}"><span aria-hidden="true">${icon}</span>${label}</button>`).join('');
  const map = () => {
    const upcoming = next();
    return gradeSections().map((section, index) => {
      const n = doneCount(section), count = modules(section).length;
      const label = status(section,index);
      const done = label === 'Завершён', locked = label === 'Пока закрыт';
      const here = Boolean(upcoming.module && upcoming.section.id === section.id);
      const icon = done ? '✓' : locked ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>' : section.icon;
      return `<div class="map-stop stop-${index % 2 ? 'right' : 'left'} ${here ? 'is-current' : ''} ${done ? 'is-done' : ''} ${locked ? 'is-locked' : ''}">
        <button type="button" class="map-node tone-${section.tone}" data-section="${section.id}" ${here?'aria-current="step"':''} aria-label="${safe(section.name)}. ${n} из ${count} модулей. ${here?'Ты здесь. ':''}${label}"><span aria-hidden="true">${icon}</span></button>
        <button type="button" class="map-stop-copy" data-section="${section.id}">
          <span class="map-stop-kicker">${here ? '● Ты здесь' : label}</span><strong>${safe(section.name)}</strong>
          <span>${n} из ${count} модулей</span>${here ? `<span class="map-next-title">Дальше · ${safe(upcoming.module.title)}</span>` : ''}
          <i class="map-meter"><i style="width:${percent(n,count)}%"></i></i>
        </button>
      </div>`;
    }).join('');
  };
  const gradePicker = () => `<div class="map-grade-picker" role="group" aria-label="Выбери класс">${Object.entries(grades).map(([grade,label]) => `<button type="button" data-grade="${grade}" aria-pressed="${state.grade===grade}" class="${state.grade===grade?'selected':''}">${grade} класс <small>${label}</small></button>`).join('')}</div>`;
  const home = () => { const upcoming = next(), count = total(), n = completed(); return `<div class="map-hero"><div><p class="map-eyebrow">ТВОЯ ТРАЕКТОРИЯ · ${state.grade} КЛАСС</p><h1>Карта <em>обучения</em></h1><p>Выбери класс, чтобы открыть свой маршрут.</p>${gradePicker()}</div><div class="map-hero-action"><button type="button" class="map-primary" data-action="continue">${upcoming.module?'К следующему уроку':'К прогрессу'} <span aria-hidden="true">↗</span></button></div></div><div class="map-columns"><section class="map-route" aria-labelledby="map-route-title"><div class="map-section-head"><div><p class="map-eyebrow">КАРТА ОБУЧЕНИЯ · ${state.grade} КЛАСС</p><h2 id="map-route-title">Твой маршрут</h2></div><span>${n} / ${count} модулей</span></div><div class="map-track">${map()}</div></section><aside class="map-insights"><div class="map-card map-progress-card"><p class="map-eyebrow">ЛИЧНЫЙ ПРОГРЕСС</p><div class="map-big-number">${count ? Math.round(n / count * 100) : 0}<span>%</span></div><div class="map-wide-meter"><i style="width:${count ? Math.round(n / count * 100) : 0}%"></i></div><p>Пройдено ${n} из ${count} модулей ${state.grade} класса</p><div class="map-divider"></div><small>СЕЙЧАС ИЗУЧАЕШЬ</small><strong>${safe(current().name)}</strong></div><div class="map-card"><p class="map-eyebrow">ДОСТИЖЕНИЯ</p><div class="map-achievements"><span class="${n ? 'earned' : ''}">✦ Первый шаг</span><span class="${n >= 5 ? 'earned' : ''}">✦ 5 модулей</span><span class="${n === count && count ? 'earned' : ''}">✦ Весь маршрут</span></div></div></aside></div>`; };
  const sectionView = section => { const items = modules(section), n = doneCount(section), index = gradeSections().findIndex(s=>s.id===section.id), locked = status(section,index)==='Пока закрыт', hasBook=['thermo','molecular','electricity','optics'].includes(section.id); return `<div class="map-detail"><button type="button" class="map-back" data-screen="home">← К маршруту</button><p class="map-eyebrow">${section.grade} КЛАСС · ${n} ИЗ ${items.length} МОДУЛЕЙ</p><h1>${safe(section.name)}</h1><p>${locked?'Следующий раздел по маршруту ещё не открыт, но темы можно просмотреть заранее.':'Открой теорию и реши задачу из сборника, если она доступна.'}</p><div class="map-module-list">${items.map((item, index) => `<article class="map-module ${state.done.includes(item.key) ? 'done' : ''} ${locked?'locked':''}"><span class="map-module-number">${String(index + 1).padStart(2,'0')}</span><div><strong>${safe(item.title)}</strong><small>${locked?'Предпросмотр · ':''}${item.hasTasks || section.grade==='8'&&hasBook ? 'Теория · задача из сборника' : 'Теория'}</small></div><button type="button" data-lesson="${item.key}">${state.done.includes(item.key)?'Повторить →':'Открыть →'}</button><span class="map-check" aria-label="${state.done.includes(item.key)?'Пройдено':'Не пройдено'}">${state.done.includes(item.key) ? '✓' : '○'}</span></article>`).join('')}</div></div>`; };
  const lessonSection = item => sections.find(section => item.content ? item.key.startsWith('grade9:'+section.id+':') : item.key.startsWith(section.id+':'));
  const lessonView = () => { const item=activeLesson, lesson=item.content || units[item.unit].lessons[item.lesson], section=lessonSection(item), activity=state.activity[item.key]||{}; return `<div class="map-detail map-lesson"><button type="button" class="map-back" data-back-section="${section.id}">← К разделу</button><p class="map-eyebrow">${section.grade} КЛАСС · ${safe(section.name)}</p><h1>${safe(item.title)}</h1><div class="map-lesson-steps"><span class="${activity.theory?'done':''}">1. Теория ${activity.theory?'✓':''}</span>${item.hasTasks?`<span class="${activity.task?'done':''}">2. Задача ${activity.task?'✓':''}</span>`:''}</div><article class="map-lesson-theory"><h2>Разберись в теме</h2><p>${safe(lesson.theory)}</p><div class="map-lesson-formula">${safe(lesson.formula)}</div><p class="map-lesson-tip">${safe(lesson.tip)}</p><button type="button" class="map-primary" data-theory-done="${item.key}">${activity.theory?'✓ Теория изучена':'Теорию прочитал(а) →'}</button>${lesson.lab? '<button type="button" class="map-back map-lab-link" data-action="pendulum">Проверить на маятнике ↗</button>':''}</article>${item.hasTasks?'<article class="map-lesson-problem"><h2>Попробуй решить</h2><div id="map-lesson-task">Загружаю задачу из сборника…</div></article>':''}${state.done.includes(item.key)?'<p class="map-lesson-success">✓ Урок пройден. Можно двигаться дальше по маршруту.</p>':''}</div>`; };
  const progressStats = () => {
    const titles = recent().slice(0,5);
    const all = allModules();
    const known = all.filter(item => state.done.includes(item.key)).length;
    const practiced = all.filter(item => !item.content && item.hasTasks && state.activity[item.key]?.task).length + Object.keys(state.solved9).length;
    const a = app();
    return `<div class="lab-stats"><div><small>Уроки · 7–9 классы</small><strong>${known} / ${all.length}</strong></div><div><small>Решённые задачи</small><strong>${practiced}</strong></div><div><small>Опыт</small><strong>${Number(a.xp) || 0} XP</strong></div></div>
      <div class="lab-progress-actions"><button type="button" class="map-primary" data-action="continue">${next().module ? 'Следующий урок →' : 'К маршруту →'}</button> <button type="button" class="map-back" data-action="account">Облачный аккаунт ↗</button></div>
      <section class="lab-history"><h2>Последние уроки</h2>${titles.length ? `<ul>${titles.map(item => `<li><button type="button" data-lesson="${item.key}">${safe(item.title)}</button><time datetime="${new Date(state.finishedAt[item.key]).toISOString()}">${safe(dateLabel(new Date(state.finishedAt[item.key])))}</time></li>`).join('')}</ul>` : '<p>Здесь появятся уроки, завершённые после обновления.</p>'}</section>`;
  };
  const progressView = () => `<div class="map-detail"><p class="map-eyebrow">ЛИЧНАЯ СВОДКА</p><h1>Мой прогресс</h1>${gradePicker()}<p>Пройдено ${completed()} из ${total()} модулей ${state.grade} класса. Отмечай модуль после изучения теории и решения доступных задач.</p>${progressStats()}<div class="map-summary-grid">${gradeSections().map((s,i) => `<button type="button" data-section="${s.id}"><strong>${safe(s.name)}</strong><span>${doneCount(s)} / ${modules(s).length} · ${status(s,i)}</span><i class="map-wide-meter"><i style="width:${modules(s).length ? Math.round(doneCount(s)/modules(s).length*100) : 0}%"></i></i></button>`).join('')}</div></div>`;
  const favoritesView = () => `<div class="map-detail"><p class="map-eyebrow">ЛИЧНАЯ ПОДБОРКА</p><h1>Избранные задачи</h1><p>Сохрани номер задачи из сборника Замятнина, чтобы быстро вернуться к условию и рисунку.</p><form id="map-favorite-form"><label for="map-favorite-id">Номер задачи</label><div><input id="map-favorite-id" placeholder="Например, 2.45 или Ф.17.1" required><button type="submit" class="map-primary">Добавить</button></div><small id="map-favorite-message" role="status"></small></form><div id="map-favorite-list">${state.favorites.length ? state.favorites.map(id => `<div class="map-favorite"><strong>${safe(id)}</strong><span class="map-favorite-link" data-favorite-link="${safe(id)}">Загружаю условие…</span><button type="button" data-remove-favorite="${safe(id)}" aria-label="Удалить ${safe(id)} из избранного">×</button></div>`).join('') : '<p class="map-empty">Пока нет сохранённых задач.</p>'}</div></div>`;
  const bankFilters9 = () => `<div class="grade9-filters">
    <label>Тема<select id="map-topic9"><option value="">Все темы</option>${[...new Set(bank9.map(task=>task.topic))].map(topic=>`<option>${safe(topic)}</option>`).join('')}</select></label>
    <label>Уровень<select id="map-level9"><option value="">Все уровни</option>${[...new Set(bank9.map(task=>task.level))].map(level=>`<option>${safe(level)}</option>`).join('')}</select></label></div>`;
  let bankPage = 0, practice9Mode = 'daily';
  const practice9View = () => {
    const day = new Date();
    const dayIndex = Math.floor(Date.UTC(day.getFullYear(),day.getMonth(),day.getDate())/86400000);
    const base = bank9.filter(task=>task.level==='Школьная');
    const daily = base[dayIndex % base.length];
    const blocks = new Map();
    for (const task of bank9) if (task.level!=='Олимпиадная' && !blocks.has(task.topic)) blocks.set(task.topic, task);
    const pool = practice9Mode==='mistakes' ? bank9.filter(task=>state.mistakes9[task.id]&&!state.solved9[task.id])
      : practice9Mode==='review' ? [...blocks.values()] : [daily].filter(Boolean);
    const solved = pool.filter(task=>state.solved9[task.id]).length;
    return `<div class="map-detail"><p class="map-eyebrow">9 КЛАСС</p><h1>Практика</h1><div class="grade9-practice-tabs">
      ${[['daily','Задача дня'],['mistakes','Работа над ошибками'],['review','Подготовка к ОГЭ']].map(([mode,label])=>`<button type="button" class="map-primary" data-practice9="${mode}" aria-pressed="${practice9Mode===mode}">${label}</button>`).join('')}
      </div>${practice9Mode==='review'?'<p>Тематическая подборка по курсу 9 класса. Пройди темы по порядку и проверь ответы.</p>':''}
      <p class="grade9-practice-count" role="status">${solved} из ${pool.length} в подборке решено</p>
      ${pool.length?pool.map(task=>renderTask9(task)).join(''):'<p>Здесь появятся задачи с неверными попытками.</p>'}</div>`;
  };
  const searchView = () => state.grade === '9'
    ? `<div class="map-detail"><p class="map-eyebrow">9 КЛАСС · БАНК ЗАДАЧ</p><h1>Поиск задач</h1><p>${bank9.length} авторских задач с подсказками и решениями.</p>${gradePicker()}
      <label class="map-search-label" for="map-search-input">Номер, название или тема</label><input id="map-search-input" class="map-search-input" type="search" placeholder="Например, импульс">
      ${bankFilters9()}<div id="map-search-results"></div></div>`
    : `<div class="map-detail"><p class="map-eyebrow">СБОРНИК ЗАМЯТНИНА · ${state.grade} КЛАСС</p><h1>Поиск задач</h1><p>${state.grade==='8'?'Ищи задачу по номеру или теме. Текст распознан со скана; точные формулы и рисунки сверяй с изображением страницы.':'Ищи по номеру или тексту условия. Ответ раскрывается прямо здесь.'}</p>${gradePicker()}<label class="map-search-label" for="map-search-input">Номер или тема</label><input id="map-search-input" class="map-search-input" type="search" placeholder="Например, 2.45 или скорость"><div id="map-search-results"><p class="map-empty">Загружаю задачи…</p></div></div>`;
  const ratingView = () => `<div class="map-detail"><p class="map-eyebrow">УЧЕБНЫЙ РЕЙТИНГ</p><h1>Рейтинг</h1><p>Здесь виден твой личный результат. Общий рейтинг появится, когда будет подключено сравнение учеников.</p><div class="map-rating"><span>01</span><strong>${safe(app().profile?.name || 'Ученик')}</strong><b>${Number(app().xp) || 0} XP</b></div></div>`;
  const settingsView = () => `<div class="map-detail"><p class="map-eyebrow">ЛИЧНЫЙ ПРОФИЛЬ</p><h1>Настройки</h1><p>Имя и класс сохраняются на этом устройстве.</p><form id="map-settings-form" class="map-settings"><label>Имя<input name="name" maxlength="40" value="${safe(app().profile?.name || 'Ученик')}" required></label><label>Класс<select name="grade">${Object.keys(grades).map(g => `<option ${state.grade === g ? 'selected' : ''}>${g}</option>`).join('')}</select></label><button type="submit" class="map-primary">Сохранить</button><small id="map-settings-message" role="status"></small></form></div>`;
  const render = () => {
    renderBrief();
    const a = app();
    root.innerHTML = `<div class="map-shell"><aside class="map-sidebar"><div class="map-brand"><span>Φ</span><b>Физика<br>с Барсковым</b></div><p class="map-sidebar-label">НАВИГАЦИЯ</p><nav aria-label="Меню ученика">${nav()}</nav><div class="map-sidebar-foot"><span class="map-avatar">${safe((a.profile?.name || 'У')[0]).toUpperCase()}</span><div><strong>${safe(a.profile?.name || 'Ученик')}</strong><small>${state.grade} класс · ${Number(a.xp) || 0} XP</small></div></div></aside><div class="map-main"><div class="map-topbar"><span>КАРТА УЧЕНИКА <b> / ${state.grade} КЛАСС / ${activeLesson?safe(activeLesson.title):activeSection ? safe(activeSection.name) : screen === 'home' ? 'ГЛАВНАЯ' : ({search:'ЗАДАЧИ',progress:'ПРОГРЕСС',favorites:'ИЗБРАННОЕ',rating:'РЕЙТИНГ',practice9:'ПРАКТИКА',settings:'НАСТРОЙКИ'})[screen]}</b></span><div><span>✦ ${completed()} модулей</span><span>⚡ ${Number(a.streak) || 0} дней</span><span class="map-top-avatar">${safe((a.profile?.name || 'У')[0]).toUpperCase()}</span></div></div>${activeLesson?lessonView():activeSection ? sectionView(activeSection) : screen === 'home' ? home() : screen === 'search' ? searchView() : screen === 'progress' ? progressView() : screen === 'favorites' ? favoritesView() : screen === 'rating' ? ratingView() : screen === 'practice9' && state.grade==='9' ? practice9View() : settingsView()}</div></div>`;
    root.querySelector('.map-main h1')?.setAttribute('tabindex','-1');
    if (screen === 'favorites') hydrateFavorites();
    if (screen === 'search') { if(state.grade==='9') searchResults(); else hydrateSearch(); }
    if (activeLesson) hydrateLesson();
  };
  const hydrateFavorites = async () => {
    try { await window.__barskovEnsureTaskbook?.(); } catch { return; }
    root.querySelectorAll('[data-favorite-link]').forEach(el => { const task = window.__barskovTaskbook7?.find(t => t.id === el.dataset.favoriteLink); el.innerHTML = task ? `<a href="books/fizika-7-zamyatnin.pdf#page=${task.page}" target="_blank" rel="noopener">${safe(task.text.slice(0,95))}… ↗</a>` : 'Номер не найден в сборнике'; });
  };
  const attachHints = (container, task, lesson, beforeSelector) => {
    if (!window.BarskovTaskHints) return;
    const holder = document.createElement('div');
    holder.innerHTML = window.BarskovTaskHints.render(task, lesson);
    const hints = holder.firstElementChild;
    const anchor = container.querySelector(beforeSelector);
    if (anchor) anchor.before(hints); else container.append(hints);
  };
  const searchResults = () => {
    const area = root.querySelector('#map-search-results'); if (!area) return;
    const query = root.querySelector('#map-search-input').value.trim().toLowerCase();
    if(state.grade==='9'){
      const topic=root.querySelector('#map-topic9').value, level=root.querySelector('#map-level9').value;
      const matches=bank9.filter(task=>(!topic||task.topic===topic)&&(!level||task.level===level)&&
        (!query||[task.id,task.title,task.text,task.topic].some(value=>value.toLowerCase().includes(query))));
      const size=8, last=Math.max(0,Math.ceil(matches.length/size)-1);
      bankPage=Math.min(bankPage,last);
      area.innerHTML=`<p class="grade9-practice-count" role="status">Найдено: ${matches.length}</p>${matches.slice(bankPage*size,(bankPage+1)*size).map(task=>renderTask9(task)).join('')}
        ${last?`<div class="grade9-pagination"><button type="button" data-bank-page="${bankPage-1}" ${bankPage===0?'disabled':''}>← Назад</button><span>${bankPage+1} / ${last+1}</span><button type="button" data-bank-page="${bankPage+1}" ${bankPage===last?'disabled':''}>Дальше →</button></div>`:''}`;
      return;
    }
    if(state.grade==='8'){
      const exactNumber=/^[123]\.\d{1,3}$/.test(query);
      const matches=(grade8Tasks||[]).filter(task=>!query||(exactNumber?task.id===query:(task.id+' '+task.text+' '+task.topic).toLowerCase().includes(query))).slice(0,40);
      area.innerHTML=matches.length?matches.map(task=>`<article class="map-search-result"><div><strong>${safe(task.id)}</strong><span>${safe(task.topic)}</span></div><p>${safe(task.recognized===false?'Условие смотри на скане ниже.':task.text)}</p>${task.verified_statement?'':task.recognized?'<p class="ocr-warning">Текст распознан автоматически. Сверь формулы и числа со сканом.</p>':''}<details class="problem-source"${exactNumber?' open':''}><summary>Условие и рисунок из книги <span aria-hidden="true">⌄</span></summary>${task.images.slice(0,3).map(path=>`<img src="${safe(path)}" loading="lazy" alt="Страница задачи ${safe(task.id)}">`).join('')}</details><p class="muted">Автоматическая проверка ответа пока недоступна.</p></article>`).join(''):'<p class="map-empty">Ничего не найдено.</p>';
      matches.forEach((task, i) => attachHints(area.querySelectorAll('.map-search-result')[i], task, null, 'p.muted'));
      return;
    }
    const exactBookNumber=/^\d+\.\d+$/.test(query);
    const matches = (window.__barskovTaskbook7 || []).filter(task => !query || (exactBookNumber?task.id===query:(task.id + ' ' + task.text + ' ' + task.topic).toLowerCase().includes(query))).slice(0,40);
    area.innerHTML = matches.length ? matches.map(task => `<article class="map-search-result"><div><strong>${safe(task.id)}</strong><span>${safe(task.topic)}</span></div><p>${safe(task.statementNeedsReview?'Текст условия требует сверки. Открой скан страницы сборника ниже.':task.text)}</p>${task.statementNeedsReview?'<p class="ocr-warning">Распознавание этой задачи требует проверки. Сверь условие и обозначения с оригиналом книги.</p>':''}${window.BarskovAnswerCheck.renderForm(task)}<details class="answer-reveal"><summary>Показать ответ и решение <span aria-hidden="true">⌄</span></summary><div class="answer-reveal-body"><p class="muted">Распознанный текст; формулы и числа можно сверить со сканом ниже.</p>${task.answerText ? `<p class="answer-text">${safe(task.answerText)}</p>` : '<p>Текст ответа не удалось надёжно распознать.</p>'}<details class="answer-scan"><summary>Сверить со страницей книги</summary><div class="answer-scan-scroll"><img src="answers/${task.answerImagePage}.webp" alt="Страница ${task.answerImagePage} с ответом к задаче ${safe(task.id)}" loading="lazy">${task.answerImagePageAlt ? '<img src="answers/' + task.answerImagePageAlt + '.webp" alt="Соседняя страница ключа" loading="lazy">' : ''}</div></details></div></details><a href="books/fizika-7-zamyatnin.pdf#page=${task.page}" target="_blank" rel="noopener">Условие и рисунок ↗</a></article>`).join('') : '<p class="map-empty">Ничего не найдено.</p>';
    matches.forEach((task,i)=>{if(!task.statementNeedsReview)return;const article=area.querySelectorAll('.map-search-result')[i];const preview=document.createElement('details');preview.className='problem-source';preview.open=true;preview.innerHTML=`<summary>Читать условие на скане <span aria-hidden="true">⌄</span></summary><img src="problem-pages/${task.page}.webp" loading="lazy" alt="Страница ${task.originalPage} сборника с задачей ${safe(task.id)}">`;article.querySelector('form.answer-check')?.before(preview)});
    matches.forEach((task, i) => attachHints(area.querySelectorAll('.map-search-result')[i], task, null, '.answer-reveal'));
  };
  const loadGrade8 = async () => {
    if (grade8Tasks) return grade8Tasks;
    const response=await fetch(new URL('grade8/tasks.json?v=grade8-7',document.baseURI),{signal:AbortSignal.timeout(15000)});
    if(!response.ok) throw new Error('Сборник 8 класса недоступен');
    grade8Tasks=await response.json();
    return grade8Tasks;
  };
  const finishActivity = (key, part) => {
    const activity=state.activity[key]||{};
    activity[part]=true;
    if(part==='theory'){
      const lesson=sections.flatMap(modules).find(item=>item.key===key);
      if(!lesson?.hasTasks || lesson.content && bank9.some(task=>task.lesson===lesson.content.id && state.solved9[task.id])) activity.task=true;
    }
    state.activity[key]=activity;
    if(activity.theory && activity.task && !state.done.includes(key)) {
      state.done.push(key);
      state.finishedAt[key] = Date.now();
    }
    save();render();
  };
  const grade8TopicPattern = {
    thermo: [/температур|внутренн.*энерг/i,/теплоемк|количеств.*теплот|нагрев/i],
    molecular: [,,/плавлен|испарен|конденсац|лед|парообраз/i],
    electricity: [/заряд|сил. ток/i,/напряжен|сопротивлен/i,/мощност|энерги.*ток/i],
    optics: [/источник.*свет|тень|прямолинейн/i,/отражен|зеркал/i,/преломлен|линз/i]
  };
  const hydrateLesson = async () => {
    const item=activeLesson, target=root.querySelector('#map-lesson-task');
    if(!item||!target)return;
    const section=lessonSection(item);
    if(item.content){
      const picks=bank9.filter(task=>task.lesson===item.content.id);
      if(!picks.length)return;
      const [first,...rest]=picks;
      activeTaskId=first.id;
      target.innerHTML=renderTask9(first)+`<details class="grade9-other"><summary>Ещё задачи по теме (${rest.length})</summary>${rest.map(task=>renderTask9(task)).join('')}</details>`;
      return;
    }
    const lesson=units[item.unit].lessons[item.lesson];
    try {
      const all=section.grade==='8'?await loadGrade8():(await window.__barskovEnsureTaskbook?.(),window.__barskovTaskbook7||[]);
      if(activeLesson?.key!==item.key)return;
      const chapter={thermo:1,molecular:1,electricity:2,optics:3}[section.id];
      const filter=lesson.bookFilter;
      const matcher=grade8TopicPattern[section.id]?.[item.lesson];
      const pool=section.grade==='8'&&chapter&&matcher?all.filter(task=>task.chapter===chapter&&task.recognized&&matcher.test(task.text.slice(0,350))):section.grade==='8'?[]:all.filter(task=>filter==='appendix'?/^[МРФ]\./.test(task.id):filter&&filter!=='none'&&task.id.startsWith(filter));
      if(!pool.length){activeTaskId=null;target.innerHTML='<p>Для этой темы не удалось надёжно подобрать задачу из сборника. Прогресс засчитывается после теории.</p>';if(!state.activity[item.key]?.task){state.activity[item.key]={...(state.activity[item.key]||{}),task:true};if(state.activity[item.key].theory&&!state.done.includes(item.key)){state.done.push(item.key);save();render();return}save()}return}
      const task=pool[(item.lesson*7)%pool.length], activity=state.activity[item.key]||{};
      activeTaskId=task.id;
      const source=section.grade==='8'?`<details class="problem-source" open><summary>Страница сборника с задачей ${safe(task.id)}</summary>${task.images.slice(0,2).map(path=>`<img src="${safe(path)}" loading="lazy" alt="Страница задачи ${safe(task.id)}">`).join('')}</details>`:task.statementNeedsReview?`<details class="problem-source" open><summary>Условие и рисунок на скане</summary><img src="problem-pages/${task.page}.webp" loading="lazy" alt="Задача ${safe(task.id)} на странице книги"></details>`:`<a href="books/fizika-7-zamyatnin.pdf#page=${task.page}" target="_blank" rel="noopener">Открыть рисунок и страницу книги ↗</a>`;
      const check=section.grade==='7'&&task.checkType?window.BarskovAnswerCheck.renderForm(task):`<button type="button" class="map-primary" data-solved="${item.key}">${activity.task?'✓ Задача решена':'Я решил(а) задачу'}</button><p class="muted">${section.grade==='8'?'Ответ для автоматической проверки ещё не привязан к этой задаче.':'Для этой задачи автоматическая проверка пока недоступна.'}</p>`;
      target.innerHTML=`<p class="map-task-id">ЗАДАЧА ${safe(task.id)} · ${safe(task.topic)}</p><p>${safe(section.grade==='8'&&task.recognized===false?'Условие смотри на скане ниже.':task.statementNeedsReview?'Условие смотри на скане ниже.':task.text)}</p>${section.grade==='8'&&!task.verified_statement&&task.recognized?'<p class="ocr-warning">Текст распознан автоматически. Числа, формулы и рисунки сверяй со сканом.</p>':''}${source}${check}`;
      attachHints(target, task, lesson, 'form.answer-check, button[data-solved]');
    } catch { if(activeLesson?.key===item.key)target.textContent='Не удалось загрузить задачу. Обнови страницу и попробуй снова.'; }
  };
  const hydrateSearch = async () => { try { if(state.grade==='8')await loadGrade8();else await window.__barskovEnsureTaskbook?.(); searchResults(); } catch (error) { console.error('Не удалось загрузить задачи', error); const area = root.querySelector('#map-search-results'); if (area) area.textContent = 'Не удалось загрузить задачи. Обнови страницу.'; } };
  root.addEventListener('input', event => { if (event.target.id === 'map-search-input') {bankPage=0;searchResults();} });
  root.addEventListener('change', event => {
    if (['map-topic9','map-level9'].includes(event.target.id)) {bankPage=0;searchResults();}
  });
  const openLesson = item => {
    if (!item) return;
    activeLesson=item;activeTaskId=null;activeSection=null;screen='home';render();
    root.scrollIntoView({behavior:'smooth',block:'start'});
  };
  const showScreen = name => {
    screen = name;
    activeSection = null;
    activeLesson = null;
    render();
    root.scrollIntoView({block:'start'});
  };
  const continueRoute = () => {
    const item = next().module;
    if (item) openLesson(item);
    else showScreen(screen === 'progress' ? 'home' : 'progress');
  };
  document.getElementById('top')?.addEventListener('click', event => {
    const link = event.target.closest('a[data-route]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    if (link.dataset.route === 'continue') continueRoute();
    else showScreen(link.dataset.route);
    root.querySelector('.map-main h1')?.focus({preventScroll:true});
  });
  document.addEventListener('barskov:answer-attempt',event=>{
    const {id,result,grade} = event.detail;
    if(grade!=='9')return;
    if(result==='correct'){
      state.solved9[id] ||= Date.now();
      delete state.mistakes9[id];
      save();
      renderBrief();
      if(screen==='practice9'){
        const count=root.querySelector('.grade9-practice-count');
        if(count) count.textContent=`${[...root.querySelectorAll('.grade9-task')].filter(el=>state.solved9[el.dataset.problem]).length} из ${root.querySelectorAll('.grade9-task').length} в подборке решено`;
      }
    }else if(['incorrect','partial-unit'].includes(result) && !state.solved9[id]){
      state.mistakes9[id]=Date.now();
      save();
    }
  });
  document.addEventListener('barskov:answer-correct',event=>{
    if(!activeLesson)return;
    const id=event.detail?.id;
    const eligible = activeLesson.content ? bank9.some(task=>task.id===id&&task.lesson===activeLesson.content.id) : id===activeTaskId;
    if(eligible&&!state.activity[activeLesson.key]?.task)finishActivity(activeLesson.key,'task');
  });
  root.addEventListener('click', event => {
    const target = event.target.closest('button'); if (!target) return;
    if ('showHint' in target.dataset) { const panel=target.closest('.map-hints'); const next=panel?.querySelector('.map-hint-step[hidden]'); if(!next)return; next.hidden=false; const remaining=panel.querySelectorAll('.map-hint-step[hidden]').length; if(remaining)target.textContent=`Показать подсказку ${3-remaining+1} из 3`; else target.remove(); return; }
    if (target.dataset.practice9) { practice9Mode=target.dataset.practice9;render(); }
    else if ('bankPage' in target.dataset) { bankPage=Number(target.dataset.bankPage);searchResults();root.querySelector('#map-search-results')?.scrollIntoView(); }
    else if (supportedGrade(target.dataset.grade)) { bankPage=0;if(screen==='practice9')screen='home';state.grade=target.dataset.grade; activeSection=null;activeLesson=null; save(); const value=read(APP_KEY,{});value.profile={...(value.profile||{}),grade:state.grade};localStorage.setItem(APP_KEY,JSON.stringify(value));render(); }
    else if (target.dataset.screen) { screen = target.dataset.screen; activeSection = null; activeLesson=null;render(); root.scrollIntoView({ behavior: 'smooth' }); }
    else if (target.dataset.backSection) { activeLesson=null;activeSection=sections.find(s=>s.id===target.dataset.backSection);render(); }
    else if (target.dataset.section) { activeLesson=null;activeSection = sections.find(s => s.id === target.dataset.section); screen = 'home'; render(); root.scrollIntoView({ behavior: 'smooth' }); }
    else if (target.dataset.lesson) openLesson(sections.flatMap(modules).find(m => m.key === target.dataset.lesson));
    else if (target.dataset.theoryDone) finishActivity(target.dataset.theoryDone,'theory');
    else if (target.dataset.solved) finishActivity(target.dataset.solved,'task');
    else if (target.dataset.action === 'continue') continueRoute();
    else if (target.dataset.action === 'pendulum') {
      document.querySelector('.pro-launch')?.click();
      document.querySelector('.pro-tabs [data-t="labs"]')?.click();
      const lab = document.getElementById('pro-lab');
      if (lab) { lab.value = 'pendulum'; lab.dispatchEvent(new Event('change')); }
    }
    else if (target.dataset.action === 'account') {
      document.querySelector('.pro-launch')?.click();
      document.querySelector('.pro-tabs [data-t="account"]')?.click();
    }
    else if (target.dataset.removeFavorite) { state.favorites = state.favorites.filter(id => id !== target.dataset.removeFavorite); save(); render(); }
  });
  root.addEventListener('submit', async event => {
    event.preventDefault();
    if (event.target.id === 'map-settings-form') { const data = new FormData(event.target), value = read(APP_KEY,{}); value.profile = { ...(value.profile || {}), name: String(data.get('name')).trim() || 'Ученик', grade: String(data.get('grade')) }; localStorage.setItem(APP_KEY, JSON.stringify(value)); if(supportedGrade(value.profile.grade)){state.grade=value.profile.grade;save()} render(); root.querySelector('#map-settings-message').textContent = 'Сохранено'; }
    if (event.target.id === 'map-favorite-form') { const input = root.querySelector('#map-favorite-id'), id = input.value.trim().toUpperCase().replace(/^F\./,'Ф.').replace(/^M\./,'М.').replace(/^R\./,'Р.'); const message = root.querySelector('#map-favorite-message'); try { await window.__barskovEnsureTaskbook?.(); } catch { message.textContent = 'Не удалось загрузить сборник'; return; } if (!window.__barskovTaskbook7?.some(task => task.id.toUpperCase() === id)) { message.textContent = 'Номер не найден в сборнике'; return; } if (!state.favorites.includes(id)) state.favorites.push(id); save(); render(); }
  });
  document.getElementById('exitBtn')?.addEventListener('click', () => { document.body.classList.remove('map-studying'); setTimeout(() => root.scrollIntoView({ behavior: 'smooth' }), 50); });
  window.addEventListener('barskov:map-synced', () => {
    const remote=read(KEY,null);
    if(!remote)return;
    state={...state,...remote};
    render();
  });
  render();
  if (routeHashes[location.hash] && location.hash !== '#learning-dashboard') root.scrollIntoView();
  window.addEventListener('popstate', () => {
    const route = routeHashes[location.hash];
    if (route) showScreen(route);
  });
})();
