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

  document.querySelectorAll('[data-pro-tab]').forEach(button => button.addEventListener('click', () => {
    document.querySelector('.pro-launch')?.click();
    document.querySelector(`.pro-tabs [data-t="${button.dataset.proTab}"]`)?.click();
  }));

  for (const [overlaySelector, panelSelector, closeSelector, title] of [
    ['#ba-shade', '#ba-panel', '#ba-close', 'Академия физики'],
    ['.pro-shade', '.pro-panel', '.pro-close', 'Практикум']
  ]) {
    const overlay = document.querySelector(overlaySelector);
    const panel = overlay?.querySelector(panelSelector);
    const close = panel?.querySelector(closeSelector);
    if (!close) continue;
    panel.setAttribute('role','dialog');
    panel.setAttribute('aria-modal','true');
    panel.setAttribute('aria-label',title);
    panel.tabIndex = -1;
    const tabs = panel.querySelector('#ba-tabs,.pro-tabs');
    const markTab = () => {
      const current = tabs?.querySelector('.active');
      tabs?.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed',String(button===current)));
      if (!current || !overlay.classList.contains('open')) return;
      const position = current.getBoundingClientRect();
      const bounds = tabs.getBoundingClientRect();
      if (position.left < bounds.left) tabs.scrollLeft -= bounds.left - position.left;
      if (position.right > bounds.right) tabs.scrollLeft += position.right - bounds.right;
    };
    if (tabs) new MutationObserver(markTab).observe(tabs,{childList:true});

    let lastFocus = null;
    new MutationObserver(() => {
      const open = overlay.classList.contains('open');
      document.body.classList.toggle('lab-dialog-open', Boolean(document.querySelector('#ba-shade.open,.pro-shade.open')));
      if (open) { lastFocus = document.activeElement; markTab(); close.focus({preventScroll:true}); }
      else if (lastFocus instanceof HTMLElement) lastFocus.focus({preventScroll:true});
    }).observe(overlay,{attributes:true,attributeFilter:['class']});
    document.addEventListener('keydown', event => {
      if (!overlay.classList.contains('open')) return;
      if (event.key === 'Escape') { event.preventDefault(); close.click(); return; }
      if (event.key !== 'Tab') return;
      const controls = [...panel.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex="0"]')]
        .filter(control => control.getClientRects().length && !control.closest('[hidden]'));
      const first = controls[0], last = controls.at(-1), active = document.activeElement;
      if (!first) { event.preventDefault(); panel.focus(); }
      else if (event.shiftKey && (active === first || !panel.contains(active))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (active === last || !panel.contains(active))) { event.preventDefault(); first.focus(); }
    });
  }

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
