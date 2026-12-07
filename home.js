(() => {
  'use strict';
  const place = (selector, destination, title) => {
    const button = document.querySelector(selector);
    const container = document.getElementById(destination);
    if (!button || !container) return;
    button.textContent = title;
    container.append(button);
  };
  place('#ba-launch', 'academy-entry', 'Открыть практику →');
  place('.pro-launch', 'pro-entry', 'В лабораторию →');
  document.querySelector('#academy-entry #ba-launch')?.addEventListener('click', () => {
    document.querySelector('#ba-tabs button[data-t="lab"]')?.click();
  });

  document.querySelectorAll('[data-academy-tab]').forEach(button => button.addEventListener('click', () => {
    document.getElementById('ba-launch')?.click();
    document.querySelector(`#ba-tabs [data-t="${button.dataset.academyTab}"]`)?.click();
  }));
  document.querySelector('#pro-entry .pro-launch')?.addEventListener('click', () => {
    document.querySelector('.pro-tabs [data-t="labs"]')?.click();
  });

  const slider = document.getElementById('string-length');
  const instrument = document.querySelector('.instrument');
  const toggle = document.getElementById('swing-toggle');
  const format = number => number.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const updateModel = () => {
    const length = slider.valueAsNumber;
    const period = 2 * Math.PI * Math.sqrt(length / 9.81);
    instrument.style.setProperty('--period', period + 's');
    instrument.style.setProperty('--string', (length / 1.5 * 78) + '%');
    document.getElementById('period-label').textContent = format(period) + ' с';
    document.getElementById('length-label').textContent = format(length) + ' м';
    slider.setAttribute('aria-valuetext', format(length) + ' м');
  };
  const setPaused = paused => {
    instrument.classList.toggle('paused', paused);
    toggle.textContent = paused ? 'Запустить' : 'Пауза';
    toggle.setAttribute('aria-label', paused ? 'Запустить маятник' : 'Приостановить маятник');
  };
  slider.addEventListener('input', updateModel);
  toggle.onclick = () => setPaused(!instrument.classList.contains('paused'));
  setPaused(matchMedia('(prefers-reduced-motion: reduce)').matches);
  updateModel();

  // The legacy local-only password form predates the real cloud account.
  const account = document.getElementById('authOpen');
  if (account) {
    const notice = document.createElement('p');
    notice.className = 'muted small';
    notice.textContent = 'Прогресс основных уроков сохраняется только на этом устройстве. Облачный аккаунт хранит данные Академии, тренажёров и лабораторий.';
    account.before(notice);
    account.onclick = () => {
      document.querySelector('.pro-launch')?.click();
      document.querySelector('.pro-tabs button[data-t="account"]')?.click();
    };
  }
})();
