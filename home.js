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
  place('#bp-launch', 'extras-entry', 'Открыть тренажёры →');
  place('.pro-launch', 'pro-entry', 'В лабораторию →');
  document.querySelector('#academy-entry #ba-launch')?.addEventListener('click', () => {
    document.querySelector('#ba-tabs button[data-t="lab"]')?.click();
  });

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
