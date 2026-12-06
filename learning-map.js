(() => {
  'use strict';
  const root = document.getElementById('learning-dashboard');
  if (!root || typeof units === 'undefined') return;
  const KEY = 'barskov-learning-map-v1';
  const APP_KEY = 'barskov-app-v5';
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
    { id: 'space', grade: '8', name: 'Вселенная', icon: '✧', tone: 'blue', pick: (u, i, j) => i === 7 && j === 2 }
  ];
  const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; } };
  let state = read(KEY, { done: [], favorites: [] });
  if (!Array.isArray(state.done)) state.done = [];
  if (!Array.isArray(state.favorites)) state.favorites = [];
  if (!['7','8'].includes(state.grade)) state.grade = String(read(APP_KEY, {profile:{grade:'7'}}).profile?.grade) === '8' ? '8' : '7';
  let screen = 'home';
  let activeSection = null;
  const save = () => localStorage.setItem(KEY, JSON.stringify(state));
  const modules = section => units.flatMap((unit, i) => unit.lessons.flatMap((lesson, j) => section.pick(unit, i, j, lesson) ? [{ key: `${section.id}:${i}:${j}`, title: lesson.title, unit: i, lesson: j, hasTasks: lesson.bookFilter && lesson.bookFilter !== 'none' }] : []));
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
  const next = () => { const section = current(); return { section, module: modules(section).find(item => !state.done.includes(item.key)) || modules(section)[0] }; };
  const app = () => read(APP_KEY, { profile: { name: 'Ученик', grade: '7' }, xp: 0, streak: 0 });
  const status = (section, index) => {
    const n = doneCount(section), count = modules(section).length;
    if (count && n === count) return 'Завершён';
    if (n) return 'В процессе';
    if (gradeSections().slice(0,index).some(previous => doneCount(previous) < modules(previous).length)) return 'Пока закрыт';
    return 'Доступен';
  };
  const nav = () => [['home','Главная','⌂'],['search','Поиск задач','⌕'],['progress','Мой прогресс','▥'],['favorites','Избранные задачи','☆'],['rating','Рейтинг','♛'],['settings','Настройки','⚙']].map(([id,label,icon]) => `<button type="button" class="map-nav-item ${screen === id ? 'selected' : ''}" data-screen="${id}"><span aria-hidden="true">${icon}</span>${label}</button>`).join('');
  const map = () => gradeSections().map((section, index) => {
    const n = doneCount(section), count = modules(section).length, p = count ? Math.round(n / count * 100) : 0;
    return `<div class="map-stop stop-${index % 2 ? 'right' : 'left'} ${section.id === current().id ? 'is-current' : ''} ${status(section,index) === 'Пока закрыт' ? 'is-locked' : ''}"><button type="button" class="map-node tone-${section.tone}" data-section="${section.id}" aria-label="${safe(section.name)}. ${n} из ${count} модулей. ${status(section,index)}"><span aria-hidden="true">${section.icon}</span></button><button type="button" class="map-stop-copy" data-section="${section.id}"><span class="map-stop-kicker">ЭТАП ${String(index + 1).padStart(2,'0')} · ${status(section,index)}</span><strong>${safe(section.name)}</strong><span>${n} из ${count} модулей</span><i class="map-meter"><i style="width:${p}%"></i></i></button></div>`;
  }).join('');
  const gradePicker = () => `<div class="map-grade-picker" role="group" aria-label="Выбери класс"><button type="button" data-grade="7" aria-pressed="${state.grade==='7'}" class="${state.grade==='7'?'selected':''}">7 класс <small>Механика и силы</small></button><button type="button" data-grade="8" aria-pressed="${state.grade==='8'}" class="${state.grade==='8'?'selected':''}">8 класс <small>Тепло, ток и свет</small></button></div>`;
  const home = () => { const upcoming = next(), count = total(), n = completed(); return `<div class="map-hero"><div><p class="map-eyebrow">ТВОЯ ТРАЕКТОРИЯ · ${state.grade} КЛАСС</p><h1>Путь к<br><em>открытиям.</em></h1><p>Проходи уроки по порядку, возвращайся к пройденному и следи за своим прогрессом.</p>${gradePicker()}</div><div class="map-hero-action"><span>СЛЕДУЮЩИЙ ШАГ · ${state.grade} КЛАСС</span><strong>${safe(upcoming.module?.title || 'Маршрут пройден')}</strong><button type="button" class="map-primary" data-action="continue">Продолжить обучение <span aria-hidden="true">↗</span></button></div></div><div class="map-columns"><section class="map-route" aria-labelledby="map-route-title"><div class="map-section-head"><div><p class="map-eyebrow">КАРТА ОБУЧЕНИЯ · ${state.grade} КЛАСС</p><h2 id="map-route-title">Твой маршрут</h2></div><span>${n} / ${count} модулей</span></div><div class="map-track">${map()}</div></section><aside class="map-insights"><div class="map-card map-progress-card"><p class="map-eyebrow">ЛИЧНЫЙ ПРОГРЕСС</p><div class="map-big-number">${count ? Math.round(n / count * 100) : 0}<span>%</span></div><div class="map-wide-meter"><i style="width:${count ? Math.round(n / count * 100) : 0}%"></i></div><p>Пройдено ${n} из ${count} модулей ${state.grade} класса</p><div class="map-divider"></div><small>СЕЙЧАС ИЗУЧАЕШЬ</small><strong>${safe(current().name)}</strong></div><div class="map-card"><p class="map-eyebrow">РЕКОМЕНДАЦИЯ</p><h3>${safe(upcoming.module?.title || 'Повтори пройденное')}</h3><p>${upcoming.module?.hasTasks ? 'Разбери теорию и реши задачи из сборника Замятнина.' : 'Начни с теории. Задачи из сборника для этой темы пока не добавлены.'}</p><button type="button" class="map-text-button" data-action="continue">Перейти к уроку ↗</button></div><div class="map-card"><p class="map-eyebrow">ДОСТИЖЕНИЯ</p><div class="map-achievements"><span class="${n ? 'earned' : ''}">✦ Первый шаг</span><span class="${n >= 5 ? 'earned' : ''}">✦ 5 модулей</span><span class="${n === count && count ? 'earned' : ''}">✦ Весь маршрут</span></div></div></aside></div>`; };
  const sectionView = section => { const items = modules(section), n = doneCount(section), index = gradeSections().findIndex(s=>s.id===section.id), locked = status(section,index)==='Пока закрыт'; return `<div class="map-detail"><button type="button" class="map-back" data-screen="home">← К маршруту</button><p class="map-eyebrow">${section.grade} КЛАСС · ${n} ИЗ ${items.length} МОДУЛЕЙ</p><h1>${safe(section.name)}</h1><p>${locked?'Пройди предыдущий раздел, чтобы открыть эти уроки.':'Открой теорию, затем перейди к задачам, если они есть в загруженном сборнике.'}</p><div class="map-module-list">${items.map((item, index) => `<article class="map-module ${state.done.includes(item.key) ? 'done' : ''} ${locked?'locked':''}"><span class="map-module-number">${String(index + 1).padStart(2,'0')}</span><div><strong>${safe(item.title)}</strong><small>${item.hasTasks ? 'Теория · задачи из сборника' : 'Теория · задачи пока не добавлены'}</small></div><button type="button" data-lesson="${item.key}" ${locked?'disabled':''}>${locked?'Закрыто':'Открыть →'}</button><button type="button" class="map-check" data-toggle="${item.key}" ${locked?'disabled':''} aria-label="${state.done.includes(item.key) ? 'Снять отметку о прохождении' : 'Отметить модуль пройденным'}" title="${state.done.includes(item.key) ? 'Пройдено' : 'Отметить пройденным'}">${state.done.includes(item.key) ? '✓' : '○'}</button></article>`).join('')}</div></div>`; };
  const progressView = () => `<div class="map-detail"><p class="map-eyebrow">ЛИЧНАЯ СВОДКА</p><h1>Мой прогресс</h1>${gradePicker()}<p>Пройдено ${completed()} из ${total()} модулей ${state.grade} класса. Отмечай модуль после изучения теории и решения доступных задач.</p><div class="map-summary-grid">${gradeSections().map((s,i) => `<button type="button" data-section="${s.id}"><strong>${safe(s.name)}</strong><span>${doneCount(s)} / ${modules(s).length} · ${status(s,i)}</span><i class="map-wide-meter"><i style="width:${modules(s).length ? Math.round(doneCount(s)/modules(s).length*100) : 0}%"></i></i></button>`).join('')}</div></div>`;
  const favoritesView = () => `<div class="map-detail"><p class="map-eyebrow">ЛИЧНАЯ ПОДБОРКА</p><h1>Избранные задачи</h1><p>Сохрани номер задачи из сборника Замятнина, чтобы быстро вернуться к условию и рисунку.</p><form id="map-favorite-form"><label for="map-favorite-id">Номер задачи</label><div><input id="map-favorite-id" placeholder="Например, 2.45 или Ф.17.1" required><button type="submit" class="map-primary">Добавить</button></div><small id="map-favorite-message" role="status"></small></form><div id="map-favorite-list">${state.favorites.length ? state.favorites.map(id => `<div class="map-favorite"><strong>${safe(id)}</strong><span class="map-favorite-link" data-favorite-link="${safe(id)}">Загружаю условие…</span><button type="button" data-remove-favorite="${safe(id)}" aria-label="Удалить ${safe(id)} из избранного">×</button></div>`).join('') : '<p class="map-empty">Пока нет сохранённых задач.</p>'}</div></div>`;
  const searchView = () => `<div class="map-detail"><p class="map-eyebrow">СБОРНИК ЗАМЯТНИНА · 7 КЛАСС</p><h1>Поиск задач</h1><p>Ищи по номеру или тексту условия. Ответ раскрывается прямо здесь.</p><label class="map-search-label" for="map-search-input">Номер или тема</label><input id="map-search-input" class="map-search-input" type="search" placeholder="Например, 2.45 или скорость"><div id="map-search-results"><p class="map-empty">Загружаю задачи…</p></div></div>`;
  const ratingView = () => `<div class="map-detail"><p class="map-eyebrow">УЧЕБНЫЙ РЕЙТИНГ</p><h1>Рейтинг</h1><p>Здесь виден твой личный результат. Общий рейтинг появится, когда будет подключено сравнение учеников.</p><div class="map-rating"><span>01</span><strong>${safe(app().profile?.name || 'Ученик')}</strong><b>${Number(app().xp) || 0} XP</b></div></div>`;
  const settingsView = () => `<div class="map-detail"><p class="map-eyebrow">ЛИЧНЫЙ ПРОФИЛЬ</p><h1>Настройки</h1><p>Имя и класс сохраняются на этом устройстве.</p><form id="map-settings-form" class="map-settings"><label>Имя<input name="name" maxlength="40" value="${safe(app().profile?.name || 'Ученик')}" required></label><label>Класс<select name="grade">${['7','8'].map(g => `<option ${state.grade === g ? 'selected' : ''}>${g}</option>`).join('')}</select></label><button type="submit" class="map-primary">Сохранить</button><small id="map-settings-message" role="status"></small></form></div>`;
  const render = () => {
    const a = app();
    root.innerHTML = `<div class="map-shell"><aside class="map-sidebar"><div class="map-brand"><span>Φ</span><b>Физика<br>с Барсковым</b></div><p class="map-sidebar-label">НАВИГАЦИЯ</p><nav aria-label="Меню ученика">${nav()}</nav><div class="map-sidebar-foot"><span class="map-avatar">${safe((a.profile?.name || 'У')[0]).toUpperCase()}</span><div><strong>${safe(a.profile?.name || 'Ученик')}</strong><small>${state.grade} класс · ${Number(a.xp) || 0} XP</small></div></div></aside><div class="map-main"><div class="map-topbar"><span>ОЛИМПИАДНАЯ ПОДГОТОВКА <b> / ${state.grade} КЛАСС / ${activeSection ? safe(activeSection.name) : screen === 'home' ? 'ГЛАВНАЯ' : screen.toUpperCase()}</b></span><div><span>✦ ${completed()} модулей</span><span>⚡ ${Number(a.streak) || 0} дней</span><span class="map-top-avatar">${safe((a.profile?.name || 'У')[0]).toUpperCase()}</span></div></div>${activeSection ? sectionView(activeSection) : screen === 'home' ? home() : screen === 'search' ? searchView() : screen === 'progress' ? progressView() : screen === 'favorites' ? favoritesView() : screen === 'rating' ? ratingView() : settingsView()}</div></div>`;
    if (screen === 'favorites') hydrateFavorites();
    if (screen === 'search') hydrateSearch();
  };
  const hydrateFavorites = async () => {
    try { await window.__barskovEnsureTaskbook?.(); } catch { return; }
    root.querySelectorAll('[data-favorite-link]').forEach(el => { const task = window.__barskovTaskbook7?.find(t => t.id === el.dataset.favoriteLink); el.innerHTML = task ? `<a href="books/fizika-7-zamyatnin.pdf#page=${task.page}" target="_blank" rel="noopener">${safe(task.text.slice(0,95))}… ↗</a>` : 'Номер не найден в сборнике'; });
  };
  const searchResults = () => {
    const area = root.querySelector('#map-search-results'); if (!area) return;
    const query = root.querySelector('#map-search-input').value.trim().toLowerCase();
    const matches = (window.__barskovTaskbook7 || []).filter(task => !query || (task.id + ' ' + task.text + ' ' + task.topic).toLowerCase().includes(query)).slice(0,40);
    area.innerHTML = matches.length ? matches.map(task => `<article class="map-search-result"><div><strong>${safe(task.id)}</strong><span>${safe(task.topic)}</span></div><p>${safe(task.statementNeedsReview?'Текст условия требует сверки. Открой скан страницы сборника ниже.':task.text)}</p>${task.statementNeedsReview?'<p class="ocr-warning">Распознавание этой задачи требует проверки. Сверь условие и обозначения с оригиналом книги.</p>':''}${window.BarskovAnswerCheck.renderForm(task)}<details class="answer-reveal"><summary>Показать ответ и решение <span aria-hidden="true">⌄</span></summary><div class="answer-reveal-body"><p class="muted">Распознанный текст; формулы и числа можно сверить со сканом ниже.</p>${task.answerText ? `<p class="answer-text">${safe(task.answerText)}</p>` : '<p>Текст ответа не удалось надёжно распознать.</p>'}<details class="answer-scan"><summary>Сверить со страницей книги</summary><div class="answer-scan-scroll"><img src="answers/${task.answerImagePage}.webp" alt="Страница ${task.answerImagePage} с ответом к задаче ${safe(task.id)}" loading="lazy">${task.answerImagePageAlt ? '<img src="answers/' + task.answerImagePageAlt + '.webp" alt="Соседняя страница ключа" loading="lazy">' : ''}</div></details></div></details><a href="books/fizika-7-zamyatnin.pdf#page=${task.page}" target="_blank" rel="noopener">Условие и рисунок ↗</a></article>`).join('') : '<p class="map-empty">Ничего не найдено.</p>';
    matches.forEach((task,i)=>{if(!task.statementNeedsReview)return;const article=area.querySelectorAll('.map-search-result')[i];const preview=document.createElement('details');preview.className='problem-source';preview.innerHTML=`<summary>Читать условие на скане <span aria-hidden="true">⌄</span></summary><img src="problem-pages/${task.page}.webp" loading="lazy" alt="Страница ${task.originalPage} сборника с задачей ${safe(task.id)}">`;article.querySelector('form.answer-check')?.before(preview)});
  };
  const hydrateSearch = async () => { try { await window.__barskovEnsureTaskbook?.(); searchResults(); } catch { const area = root.querySelector('#map-search-results'); if (area) area.textContent = 'Не удалось загрузить задачи. Обнови страницу.'; } };
  root.addEventListener('input', event => { if (event.target.id === 'map-search-input') searchResults(); });
  const openLesson = item => {
    if (!item || typeof window.startLesson !== 'function') return;
    document.body.classList.add('map-studying');
    window.startLesson(item.unit, item.lesson);
    setTimeout(() => document.getElementById('study')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 350);
  };
  root.addEventListener('click', event => {
    const target = event.target.closest('button'); if (!target) return;
    if (target.dataset.grade) { state.grade=target.dataset.grade; activeSection=null; save(); const value=app();value.profile={...(value.profile||{}),grade:state.grade};localStorage.setItem(APP_KEY,JSON.stringify(value));render(); }
    else if (target.dataset.screen) { screen = target.dataset.screen; activeSection = null; render(); root.scrollIntoView({ behavior: 'smooth' }); }
    else if (target.dataset.section) { activeSection = sections.find(s => s.id === target.dataset.section); screen = 'home'; render(); root.scrollIntoView({ behavior: 'smooth' }); }
    else if (target.dataset.lesson) openLesson(sections.flatMap(modules).find(m => m.key === target.dataset.lesson));
    else if (target.dataset.toggle) { const i = state.done.indexOf(target.dataset.toggle); if (i < 0) state.done.push(target.dataset.toggle); else state.done.splice(i, 1); save(); render(); }
    else if (target.dataset.action === 'continue') openLesson(next().module);
    else if (target.dataset.removeFavorite) { state.favorites = state.favorites.filter(id => id !== target.dataset.removeFavorite); save(); render(); }
  });
  root.addEventListener('submit', async event => {
    event.preventDefault();
    if (event.target.id === 'map-settings-form') { const data = new FormData(event.target), value = app(); value.profile = { ...(value.profile || {}), name: String(data.get('name')).trim() || 'Ученик', grade: String(data.get('grade')) }; localStorage.setItem(APP_KEY, JSON.stringify(value)); if(['7','8'].includes(value.profile.grade)){state.grade=value.profile.grade;save()} render(); root.querySelector('#map-settings-message').textContent = 'Сохранено'; }
    if (event.target.id === 'map-favorite-form') { const input = root.querySelector('#map-favorite-id'), id = input.value.trim().toUpperCase().replace(/^F\./,'Ф.').replace(/^M\./,'М.').replace(/^R\./,'Р.'); const message = root.querySelector('#map-favorite-message'); try { await window.__barskovEnsureTaskbook?.(); } catch { message.textContent = 'Не удалось загрузить сборник'; return; } if (!window.__barskovTaskbook7?.some(task => task.id.toUpperCase() === id)) { message.textContent = 'Номер не найден в сборнике'; return; } if (!state.favorites.includes(id)) state.favorites.push(id); save(); render(); }
  });
  document.getElementById('exitBtn')?.addEventListener('click', () => { document.body.classList.remove('map-studying'); setTimeout(() => root.scrollIntoView({ behavior: 'smooth' }), 50); });
  render();
})();
