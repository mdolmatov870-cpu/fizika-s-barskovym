(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const figures = {
    velocity: ['Скорость растёт от 0 до 6 м/с за 4 секунды, затем остаётся постоянной до 6 секунд.',
      '<path d="M40 118V15M40 118H255" class="task-axes"/><path d="M40 118L168 34H232V118Z" class="task-area"/><path d="M40 118L168 34H232" class="task-curve"/><path d="M40 34H168V118M232 34V118" class="task-guide"/><text x="6" y="18">v, м/с</text><text x="23" y="38">6</text><text x="29" y="133">0</text><text x="164" y="133">4</text><text x="229" y="133">6</text><text x="249" y="147">t, с</text>'],
    lens: ['Схема: лучи от верхней точки предмета пересекаются за собирающей линзой и образуют перевёрнутое изображение.',
      '<path d="M25 72H255M137 16V130" class="task-axes"/><path d="M39 72V30M184 72V93" class="task-secondary"/><path d="M39 30H137L184 93M39 30L137 72L184 93" class="task-curve"/><text x="20" y="108">предмет</text><text x="117" y="145">линза</text><text x="172" y="113">изображение</text>'],
    decay: ['График среднего числа оставшихся ядер A и B. Обе кривые убывают; кривая A убывает быстрее.',
      '<path d="M40 118V15M40 118H255" class="task-axes"/><path d="M40 21C79 83 126 108 245 116" class="task-curve"/><path d="M40 94C86 100 133 106 245 115" class="task-secondary"/><text x="10" y="18">N</text><text x="66" y="49">A</text><text x="69" y="91">B</text><text x="248" y="140">t</text>']
  };
  const render = (task, extra='') => {
    const figure = figures[task.figure];
    const visual = figure ? `<figure class="grade9-task-figure"><svg viewBox="0 0 280 150" role="img" aria-label="${esc(figure[0])}">${figure[1]}</svg></figure>` : '';
    return `<article class="map-search-result grade9-task" data-problem="${esc(task.id)}">
      <header class="grade9-task-head"><span>${esc(task.level)}</span><small>${esc(task.topic)} · ${esc(task.id)}</small></header>
      <h3>${esc(task.title)}</h3><p>${esc(task.text)}</p>${visual}
      <details class="grade9-hint"><summary>Подсказка Барскова</summary><p>${esc(task.hint)}</p></details>
      ${window.BarskovAnswerCheck.renderForm(task)}
      <details class="answer-reveal"><summary>Ответ и решение <span aria-hidden="true">⌄</span></summary><div class="answer-reveal-body"><p><strong>Ответ:</strong> ${esc(Number(task.correctAnswer.toPrecision(8)).toLocaleString('ru-RU',{useGrouping:false,maximumSignificantDigits:8}))} ${esc(task.answerUnit)}</p><p>${esc(task.solution)}</p></div></details>
      ${extra}</article>`;
  };
  window.BarskovGrade9Practice = { render };
})();
