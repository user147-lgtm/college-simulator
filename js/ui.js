'use strict';

const DOM = {};

let _modalLocked = false;

function cacheDom() {
  DOM.app                = document.getElementById('app');
  DOM.splashScreen       = document.getElementById('splash-screen');
  DOM.btnSplashNew       = document.getElementById('btn-splash-new');
  DOM.btnSplashContinue  = document.getElementById('btn-splash-continue');

  DOM.dayDisplay         = document.getElementById('day-display');
  DOM.examChip           = document.getElementById('exam-chip');
  DOM.slotBadge          = document.getElementById('slot-badge');
  DOM.dayProgressBar     = document.getElementById('day-progress-bar');
  DOM.slotProgress       = document.getElementById('slot-progress');
  DOM.statsContainer     = document.getElementById('stats-container');
  DOM.npcContainer       = document.getElementById('npc-container');
  DOM.inventoryContainer = document.getElementById('inventory-container');
  DOM.currentSlotLabel   = document.getElementById('current-slot-label');
  DOM.slotHint           = document.getElementById('slot-hint');
  DOM.actionsContainer   = document.getElementById('actions-container');
  DOM.btnContinue        = document.getElementById('btn-continue');
  DOM.logList            = document.getElementById('log-list');
  DOM.modalOverlay       = document.getElementById('modal-overlay');
  DOM.modal              = DOM.modalOverlay.querySelector('.modal');
  DOM.modalTitle         = document.getElementById('modal-title');
  DOM.modalBody          = document.getElementById('modal-body');
  DOM.modalActions       = document.getElementById('modal-actions');
  DOM.btnNewGame         = document.getElementById('btn-new-game');
  DOM.btnHelp            = document.getElementById('btn-help');
  DOM.toastContainer     = document.getElementById('toast-container');
}

const TOAST_MAX_VISIBLE = 4;
const TOAST_LIFETIME_MS = 2400;

function showToast(text, type) {
  if (!DOM.toastContainer || !text) return;
  type = type || 'info';

  const live = DOM.toastContainer.querySelectorAll('.toast:not(.toast-leaving)');
  if (live.length >= TOAST_MAX_VISIBLE) {
    dismissToast(live[0]);
  }

  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = text;
  DOM.toastContainer.appendChild(el);

  el.offsetHeight;
  el.classList.add('toast-visible');

  setTimeout(() => dismissToast(el), TOAST_LIFETIME_MS);
}

function dismissToast(el) {
  if (!el || el.classList.contains('toast-leaving')) return;
  el.classList.add('toast-leaving');
  setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
}

function emitEffectsToasts(effects) {
  if (!effects) return;
  for (const [key, delta] of Object.entries(effects)) {
    if (typeof delta !== 'number' || delta === 0) continue;
    const cfg = CONFIG.STATS_CONFIG[key];
    if (!cfg) continue;
    const sign = delta > 0 ? '+' : '\u2212';
    const abs  = Math.abs(delta);
    let text;
    if (cfg.format === 'money')       text = `${sign}${abs} \u20BD`;
    else if (cfg.format === 'rating') text = `${sign}${abs.toFixed(2)} ${cfg.label}`;
    else                              text = `${sign}${abs} ${cfg.label}`;
    let type;
    if (cfg.format === 'money') type = delta > 0 ? 'money' : 'danger';
    else if (cfg.inverted)      type = delta > 0 ? 'danger' : 'good';
    else                        type = delta > 0 ? 'good'   : 'danger';
    showToast(text, type);
  }
}

function emitRelationshipToasts(deltas) {
  if (!deltas) return;
  for (const [npc, delta] of Object.entries(deltas)) {
    if (typeof delta !== 'number' || delta === 0) continue;
    const cfg = CONFIG.NPCS[npc];
    const name = cfg ? cfg.label : npc;
    const sign = delta > 0 ? '+' : '\u2212';
    const type = delta > 0 ? 'relation' : 'warning';
    showToast(`${sign}${Math.abs(delta)} ${name}`, type);
  }
}

function slotLabel(slotId) {
  return (CONFIG.SLOT_LABELS && CONFIG.SLOT_LABELS[slotId]) || slotId;
}

function pluralizeDays(n) {
  const mod10  = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'день';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'дня';
  return 'дней';
}

function pluralizeQuestions(n) {
  const mod10  = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'вопрос';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'вопроса';
  return 'вопросов';
}

function renderHeader() {
  const state     = getState();
  const slotId    = getCurrentSlot();
  const slotIndex = state.slotIndex;

  DOM.dayDisplay.textContent = `День ${state.day} / ${CONFIG.MAX_DAY}`;
  DOM.slotBadge.textContent  = slotLabel(slotId);

  const dayPct = ((state.day - 1) / (CONFIG.MAX_DAY - 1)) * 100;
  DOM.dayProgressBar.style.width = `${dayPct.toFixed(2)}%`;

  renderExamChip(state);

  DOM.slotProgress.innerHTML = CONFIG.SLOTS
    .map((s, i) => {
      const cls = i < slotIndex ? 'done' : i === slotIndex ? 'active' : '';
      return `<span class="slot-dot ${cls}">${slotLabel(s)}</span>`;
    })
    .join('');
}

function renderExamChip(state) {
  if (!DOM.examChip) return;
  const done = state.examsDone || {};
  const next = CONFIG.EXAM_DAYS.find((d) => d >= state.day && !done[d]);
  if (!next) {
    DOM.examChip.classList.add('hidden');
    return;
  }
  const diff = next - state.day;
  let text, tone = '';
  if (diff === 0)      { text = 'Экзамен сегодня';            tone = 'danger';  }
  else if (diff === 1) { text = 'Экзамен завтра';             tone = 'warning'; }
  else if (diff <= 3)  { text = `Экзамен через ${diff} ${pluralizeDays(diff)}`; tone = 'warning'; }
  else                 { text = `До экзамена ${diff} ${pluralizeDays(diff)}`; }

  DOM.examChip.textContent = text;
  DOM.examChip.classList.remove('hidden', 'exam-chip-warning', 'exam-chip-danger');
  if (tone === 'warning') DOM.examChip.classList.add('exam-chip-warning');
  if (tone === 'danger')  DOM.examChip.classList.add('exam-chip-danger');
}

function renderStats() {
  const state = getState();
  DOM.statsContainer.innerHTML = Object.entries(CONFIG.STATS_CONFIG)
    .map(([key, cfg]) => buildStatCardHtml(key, cfg, state[key]))
    .join('');
}

function buildStatCardHtml(key, cfg, value) {
  let displayValue, barPct, barClass, warningClass = '';

  if (cfg.format === 'money') {
    const abs  = Math.abs(value);
    const sign = value < 0 ? '\u2212' : '';
    displayValue = `${sign}${abs.toLocaleString()} \u20BD`;
    barClass     = value >= 0 ? 'money-bar' : 'money-debt-bar';
    barPct       = value >= 0
      ? Math.min(100, (value / 10000) * 100)
      : Math.min(100, (abs / 20000) * 100);
    if (value <= -15000) warningClass = 'danger';
    else if (value < -5000) warningClass = 'warning';

  } else if (cfg.format === 'rating') {
    displayValue = `${value.toFixed(2)}<span class="stat-sub"> / 5.0</span>`;
    barClass     = 'rating-bar';
    barPct       = (value / 5) * 100;
    if (value < 2.0) warningClass = 'danger';
    else if (value < 3.0) warningClass = 'warning';

  } else {
    displayValue = `${Math.round(value)}<span class="stat-sub">/${cfg.max}</span>`;
    barPct       = ((value - cfg.min) / (cfg.max - cfg.min)) * 100;
    barClass     = `${key}-bar`;
    if (cfg.inverted) {
      warningClass = value > 75 ? 'danger' : value > 50 ? 'warning' : '';
    } else {
      warningClass = value < 20 ? 'danger' : value < 35 ? 'warning' : '';
    }
  }

  const cardClass = `stat-card${warningClass ? ` ${warningClass}` : ''}`;
  const titleAttr = cfg.hint ? ` title="${cfg.hint.replace(/"/g, '&quot;')}"` : '';

  return `
    <div class="${cardClass}" data-stat="${key}"${titleAttr}>
      <div class="stat-header">
        <span class="stat-label">${cfg.label}</span>
        <span class="stat-value">${displayValue}</span>
      </div>
      <div class="stat-bar-track">
        <div class="stat-bar-fill ${barClass} ${warningClass}"
             style="width: ${barPct.toFixed(1)}%"></div>
      </div>
    </div>`;
}

function getDynamicSlotHint(state, slot, isDisabled) {
  if (isDisabled) return 'Действие совершено \u2014 продолжайте, когда будете готовы.';

  if (state.energy  <= 12) return 'Глаза закрываются сами. Срочно нужен отдых.';
  if (state.hunger  >= 88) return 'Нужно срочно поесть. Дальше будет хуже.';
  if (state.mood    <= 18) return 'Вы близки к эмоциональному выгоранию.';
  if (state.money   <= -15000) return 'Долги почти критические. Нужно заработать.';

  if (state.mood    < 30) return 'Вы морально вымотаны. Поберегите себя.';
  if (state.energy  < 25) return 'Глаза слипаются. Скоро нужен отдых.';
  if (state.hunger  > 75) return 'В животе урчит. Пора поесть.';
  if (state.money   < -8000) return 'Долги растут. Пора заработать.';

  const nextExam = CONFIG.EXAM_DAYS.find((d) => d >= state.day);
  if (nextExam) {
    const days = nextExam - state.day;
    if (days === 0 && slot === 'Classes') return 'День экзамена. Время показать себя.';
    if (days > 0  && days <= 2) {
      return `До ближайшего экзамена ${days} ${pluralizeDays(days)} \u2014 напряжение растёт.`;
    }
  }

  const flavor = {
    Morning: 'Ещё один день в колледже. Как вы его начнёте?',
    Classes: 'Аудитория постепенно заполняется.',
    Lunch:   'В столовой гудит дневная толпа.',
    Evening: 'Закат пробивается через окна общежития.',
    Night:   'Кампус погружается в тишину.',
  };
  return flavor[slot] || 'Выберите, как провести это время:';
}

function renderActions() {
  const state       = getState();
  const slot        = getCurrentSlot();
  const slotActions = CONFIG.ACTIONS[slot] || [];
  const isDisabled  = state.actionTaken || state.isGameOver || state.isWin;

  DOM.currentSlotLabel.textContent = slotLabel(slot);
  DOM.slotHint.textContent = getDynamicSlotHint(state, slot, isDisabled);

  let banner = '';
  if (state.actionTaken && !state.isGameOver && !state.isWin) {
    banner = slot === 'Night'
      ? '<div class="action-banner action-banner-info">Вы легли спать \u2014 переход на следующий день\u2026</div>'
      : '<div class="action-banner action-banner-info">Действие на этот слот уже сделано. Нажмите «Следующий слот».</div>';
  }

  DOM.actionsContainer.innerHTML = banner + slotActions
    .map((action) => buildActionBtnHtml(action, isDisabled))
    .join('');

  DOM.actionsContainer.querySelectorAll('.action-btn:not([disabled])').forEach((btn) => {
    btn.addEventListener('click', () => executeAction(btn.dataset.action));
  });

  const showContinue = state.actionTaken && slot !== 'Night' && !state.isGameOver && !state.isWin;
  DOM.btnContinue.classList.toggle('hidden', !showContinue);
}

function buildActionBtnHtml(action, isDisabled) {
  const effectsHtml       = buildEffectsHtml(action.effects);
  const relationshipsHtml = buildRelationshipsHtml(action.relationships);
  const disabledAttr      = isDisabled ? 'disabled' : '';
  const disabledClass     = isDisabled ? 'disabled'  : '';

  return `
    <button class="action-btn ${disabledClass}"
            data-action="${action.id}"
            ${disabledAttr}>
      <span class="action-label">${action.label}</span>
      <span class="action-desc">${action.description}</span>
      <span class="action-effects">${effectsHtml}${relationshipsHtml}</span>
    </button>`;
}

function buildEffectsHtml(effects) {
  return Object.entries(effects)
    .filter(([, delta]) => delta !== 0)
    .map(([key, delta]) => {
      const cfg = CONFIG.STATS_CONFIG[key];
      if (!cfg) return '';
      const sign     = delta > 0 ? '+' : '';
      const positive = cfg.inverted ? delta < 0 : delta > 0;
      const cls      = positive ? 'effect-pos' : 'effect-neg';
      let text;
      if (cfg.format === 'money')       text = `${sign}${delta}\u20BD`;
      else if (cfg.format === 'rating') text = `${sign}${delta.toFixed(2)} ${cfg.label}`;
      else                              text = `${sign}${delta} ${cfg.label}`;
      return `<span class="effect-tag ${cls}">${text}</span>`;
    })
    .join('');
}

function buildRelationshipsHtml(deltas) {
  if (!deltas) return '';
  return Object.entries(deltas)
    .filter(([, delta]) => delta !== 0)
    .map(([npc, delta]) => {
      const cfg  = CONFIG.NPCS[npc];
      const name = cfg ? cfg.label : npc;
      const sign = delta > 0 ? '+' : '';
      const cls  = delta > 0 ? 'effect-pos effect-rel' : 'effect-neg effect-rel';
      return `<span class="effect-tag ${cls}">${sign}${delta} ${name}</span>`;
    })
    .join('');
}

function renderLog() {
  const { activityLog } = getState();

  if (activityLog.length === 0) {
    DOM.logList.innerHTML = '<li class="log-empty">Пока ничего не произошло — начните играть.</li>';
    return;
  }

  DOM.logList.innerHTML = activityLog
    .map((entry) => `
      <li class="log-entry">
        <span class="log-meta">День ${entry.day} &middot; ${slotLabel(entry.slot)}</span>
        <span class="log-action">${entry.label}</span>
        <span class="log-desc">${entry.text}</span>
        ${entry.effects ? `<span class="log-effects">${entry.effects}</span>` : ''}
      </li>`)
    .join('');
}

function renderUI() {
  renderHeader();
  renderStats();
  renderRelationships();
  renderInventory();
  renderActions();
  renderLog();
  maybeShowCriticalHint();
}


function renderRelationships() {
  if (!DOM.npcContainer) return;
  const state = getState();
  const rels  = state.relationships || {};

  DOM.npcContainer.innerHTML = Object.entries(CONFIG.NPCS)
    .map(([id, cfg]) => {
      const value = typeof rels[id] === 'number' ? rels[id] : 0;
      const pct   = Math.min(100, Math.max(0, value));
      const tone  = value >= 70 ? 'good' : value >= 40 ? '' : value >= 20 ? 'warning' : 'danger';
      return `
        <div class="npc-card" title="${cfg.description}">
          <div class="npc-header">
            <span class="npc-name">${cfg.label}</span>
            <span class="npc-value">${value}</span>
          </div>
          <div class="stat-bar-track">
            <div class="stat-bar-fill npc-bar ${tone}" style="width: ${pct}%"></div>
          </div>
        </div>`;
    })
    .join('');
}

function renderInventory() {
  if (!DOM.inventoryContainer) return;
  const state = getState();
  const inv   = Array.isArray(state.inventory) ? state.inventory : [];

  const notesFlagHtml = state.notesPrepared
    ? '<div class="inventory-flag">Конспекты готовы к следующему экзамену</div>'
    : '';

  if (inv.length === 0) {
    DOM.inventoryContainer.innerHTML = notesFlagHtml +
      '<div class="inventory-empty">Предметов пока нет. Учитесь или работайте, чтобы что-то найти.</div>';
    return;
  }

  const counts = inv.reduce((acc, id) => { acc[id] = (acc[id] || 0) + 1; return acc; }, {});
  const disabled = state.isGameOver || state.isWin;

  const itemsHtml = Object.entries(counts).map(([id, count]) => {
    const item = CONFIG.ITEMS[id];
    if (!item) return '';
    return `
      <div class="inventory-item">
        <div class="inv-info">
          <span class="inv-name">${item.label}${count > 1 ? ` <span class="inv-count">x${count}</span>` : ''}</span>
          <span class="inv-desc">${item.description}</span>
        </div>
        <button class="inv-use-btn" data-item="${id}" ${disabled ? 'disabled' : ''}>Использовать</button>
      </div>`;
  }).join('');

  DOM.inventoryContainer.innerHTML = notesFlagHtml + itemsHtml;

  DOM.inventoryContainer.querySelectorAll('.inv-use-btn:not([disabled])').forEach((btn) => {
    btn.addEventListener('click', () => useItem(btn.dataset.item));
  });
}

function showModal({ title, body, buttons, locked, wide }) {
  DOM.modalTitle.textContent = title;
  DOM.modalBody.innerHTML    = body;
  DOM.modalActions.innerHTML = '';

  (buttons || []).forEach(({ label, className, onClick, disabled }) => {
    const btn       = document.createElement('button');
    btn.className   = `modal-btn ${className || ''}`.trim();
    btn.textContent = label;
    if (disabled) btn.disabled = true;
    btn.addEventListener('click', onClick);
    DOM.modalActions.appendChild(btn);
  });

  _modalLocked = !!locked;
  DOM.modal.classList.toggle('modal-wide', !!wide);
  DOM.modalOverlay.classList.add('visible');
  DOM.modalOverlay.setAttribute('aria-hidden', 'false');
}

function closeModal() {
  _modalLocked = false;
  if (_examTimerHandle != null) {
    clearInterval(_examTimerHandle);
    _examTimerHandle = null;
  }
  DOM.modal.classList.remove('modal-wide');
  DOM.modal.classList.remove('modal-game-over');
  DOM.modalOverlay.classList.remove('visible');
  DOM.modalOverlay.setAttribute('aria-hidden', 'true');
}

function closeAllModals() {
  closeModal();
}

function showGameOverModal(condition) {
  const state = getState();

  const narrative = condition.narrative
    || (state.gameOverReason && state.gameOverReason.narrative)
    || '';

  showModal({
    title: `\u2014 ${condition.title}`,
    locked: true,
    body: `
      <div class="game-over-screen">
        <div class="game-over-badge">Игра окончена</div>
        <p class="modal-message game-over-message">${condition.message}</p>
        ${narrative ? `<p class="modal-message game-over-narrative">${narrative}</p>` : ''}
        <div class="modal-summary game-over-summary">
          <div><span>Достигнут день</span><strong>${state.day} <em>/ ${CONFIG.MAX_DAY}</em></strong></div>
          <div><span>Итоговый рейтинг</span><strong>${state.rating.toFixed(2)}</strong></div>
          <div><span>Знания</span><strong>${Math.round(state.knowledge)}</strong></div>
          <div><span>Остаток денег</span><strong>${state.money.toLocaleString()} \u20BD</strong></div>
        </div>
      </div>`,
    buttons: [
      { label: 'Попробовать снова', className: 'btn-primary', onClick: startNewGame },
    ],
  });
  if (DOM.modal) DOM.modal.classList.add('modal-game-over');
}

function showEndingModal() {
  const state   = getState();
  const ending  = determineEnding(state);
  const avgRel  = Math.round(avgRelationship(state));
  const best    = bestRelationship(state);
  const bestStr = best && CONFIG.NPCS[best.npc]
    ? `${CONFIG.NPCS[best.npc].label} (${Math.round(best.value)})`
    : '—';

  showModal({
    title: ending.title,
    wide: true,
    locked: true,
    body: `
      <div class="ending-screen">
        <div class="ending-meta">
          <span class="ending-label">Выпуск \u2014 День ${state.day}</span>
        </div>
        <p class="modal-message ending-narrative">${ending.narrative}</p>
        <div class="modal-summary ending-summary">
          <div><span>Итоговый рейтинг</span><strong>${state.rating.toFixed(2)} <em>/ 5.0</em></strong></div>
          <div><span>Деньги</span><strong>${state.money.toLocaleString()} \u20BD</strong></div>
          <div><span>Знания</span><strong>${Math.round(state.knowledge)} <em>/ 100</em></strong></div>
          <div><span>Настроение</span><strong>${Math.round(state.mood)} <em>/ 100</em></strong></div>
          <div><span>Отношения</span><strong>${avgRel} <em>среднее</em></strong></div>
          <div><span>Ближайший человек</span><strong>${bestStr}</strong></div>
        </div>
      </div>`,
    buttons: [
      { label: 'Новая игра', className: 'btn-primary', onClick: startNewGame },
    ],
  });
}

function showWinModal() { showEndingModal(); }

function showSemesterModal(completedDay) {
  const state    = getState();
  const semester = Math.round(completedDay / 30);             // 1, 2 или 3
  const start    = state.semesterStart || { rating: 3.0, money: 12000, knowledge: 10 };

  const ratingDelta    = +(state.rating - start.rating).toFixed(2);
  const moneyDelta     = state.money - start.money;
  const knowledgeDelta = Math.round(state.knowledge - start.knowledge);

  const best      = bestRelationship(state);
  const bestLabel = best && CONFIG.NPCS[best.npc]
    ? `${CONFIG.NPCS[best.npc].label} <em>(${Math.round(best.value)})</em>`
    : '\u2014';

  const expelled  = state.rating < CONFIG.EXPULSION_THRESHOLD;
  const probation = !expelled && state.rating < CONFIG.PROBATION_THRESHOLD;

  setState({ pendingSemester: completedDay });
  saveGame(getState());

  if (expelled) {
    const reason = {
      title:   'Отчисление',
      message: `Вы были отчислены из колледжа из-за низкой успеваемости.`,
      narrative:
        `К концу семестра ${semester} рейтинг опустился ниже ${CONFIG.EXPULSION_THRESHOLD.toFixed(1)}. ` +
        'Слишком много прогулов и проваленных экзаменов. Стратегия «забить» работает только до первой проверки. ' +
        'В следующий раз — больше посещаемости и хотя бы средний результат на экзаменах.',
    };
    setState({ isGameOver: true, gameOverReason: reason, pendingSemester: null });
    saveGame(getState());
    showGameOverModal(reason);
    return;
  }

  const headerNote = probation
    ? `<div class="semester-warning">Академический испытательный срок \u2014 рейтинг ниже ${CONFIG.PROBATION_THRESHOLD.toFixed(1)}. Подтяните его в следующем семестре.</div>`
    : (state.rating >= 4.0
        ? '<div class="semester-praise">Сильный результат. Так держать.</div>'
        : '');

  const fmtDelta = (n, suffix = '') => {
    if (n === 0) return `&plusmn;0${suffix}`;
    const sign = n > 0 ? '+' : '';
    return `${sign}${n}${suffix}`;
  };

  showModal({
    title:  `Семестр ${semester} из ${CONFIG.SEMESTER_TOTAL} \u2014 завершён`,
    locked: true,
    body: `
      <p class="modal-message">
        Позади ${completedDay} ${pluralizeDays(completedDay)}, впереди ещё ${CONFIG.MAX_DAY - completedDay} ${pluralizeDays(CONFIG.MAX_DAY - completedDay)}. Вот итоги семестра.
      </p>
      ${headerNote}
      <div class="modal-summary semester-summary">
        <div><span>Текущий рейтинг</span><strong>${state.rating.toFixed(2)} <em>(${fmtDelta(ratingDelta)})</em></strong></div>
        <div><span>Деньги</span><strong>${state.money.toLocaleString()} \u20BD <em>(${fmtDelta(moneyDelta)})</em></strong></div>
        <div><span>Знания</span><strong>${Math.round(state.knowledge)} <em>(${fmtDelta(knowledgeDelta)})</em></strong></div>
        <div><span>Ближайший человек</span><strong>${bestLabel}</strong></div>
      </div>`,
    buttons: [
      { label: 'Начать следующий семестр', className: 'btn-primary',
        onClick: () => acknowledgeSemester(completedDay) },
    ],
  });
}

function acknowledgeSemester(completedDay) {
  const cur = getState();
  const seen = { ...(cur.semestersSeen || {}), [completedDay]: true };
  setState({
    semestersSeen:   seen,
    pendingSemester: null,
    semesterStart: {
      rating:    cur.rating,
      money:     cur.money,
      knowledge: cur.knowledge,
      day:       cur.day,
    },
  });
  saveGame(getState());
  closeModal();
  renderUI();

  const lose = checkLoseConditions();
  if (lose) {
    setState({
      isGameOver: true,
      gameOverReason: { title: lose.title, message: lose.message, narrative: lose.narrative || '' },
    });
    saveGame(getState());
    showGameOverModal(lose);
    return;
  }

  if (tryTriggerExam()) return;
  const ev = maybeFireEvent(getState());
  if (ev) showEventModal(ev);
}

function showEventModal(event) {
  showToast('Случайное событие', 'atmosphere');
  const choicesPreview = event.choices.map((c) =>
    `<li><strong>${c.label}</strong>${c.description ? ` \u2014 <span class="modal-soft">${c.description}</span>` : ''}</li>`
  ).join('');

  const body = `
    <p class="modal-message">${event.description}</p>
    <ul class="modal-choice-list">${choicesPreview}</ul>`;

  showModal({
    title: event.title,
    body,
    buttons: event.choices.map((choice) => ({
      label:     choice.label,
      className: 'btn-secondary',
      onClick:   () => applyEventChoice(event, choice),
    })),
  });
}

function applyEventChoice(event, choice) {
  const logParts = [];

  if (choice.effects && Object.keys(choice.effects).length) {
    applyEffects(choice.effects);
    emitEffectsToasts(choice.effects);
    logParts.push(formatEffectsText(choice.effects));
  }
  if (choice.relationships) {
    adjustRelationships(choice.relationships);
    emitRelationshipToasts(choice.relationships);
    logParts.push(formatRelationshipsText(choice.relationships));
  }
  if (choice.grantItem) {
    if (addItem(choice.grantItem)) {
      const it = CONFIG.ITEMS[choice.grantItem];
      logParts.push(`Получено: ${it.label}`);
      showToast(`Получен предмет: ${it.label}`, 'item');
    }
  }
  if (choice.removeItem) {
    if (removeItem(choice.removeItem)) {
      const it = CONFIG.ITEMS[choice.removeItem];
      logParts.push(`Потеряно: ${it.label}`);
      showToast(`Потерян предмет: ${it.label}`, 'warning');
    }
  }

  addLogEntry({
    day:     getState().day,
    slot:    getCurrentSlot(),
    label:   `Событие: ${event.title}`,
    text:    `Вы выбрали: ${choice.label}`,
    effects: combineEffectParts(logParts),
  });

  saveGame(getState());
  closeModal();
  renderUI();

  const lose = checkLoseConditions();
  if (lose) {
    setState({
      isGameOver: true,
      gameOverReason: { title: lose.title, message: lose.message, narrative: lose.narrative || '' },
    });
    saveGame(getState());
    showGameOverModal(lose);
  }
}

function pickExamQuestions(n) {
  const pool = CONFIG.EXAM_QUESTIONS.slice();
  const out = [];
  for (let i = 0; i < n && pool.length > 0; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

let _examTimerHandle = null;

function showExamModal(examDay) {
  const questions = pickExamQuestions(CONFIG.EXAM_QUESTIONS_PER_RUN);
  const answers   = new Array(questions.length).fill(null);

  const state           = getState();
  const usedNotes       = !!state.notesPrepared;
  const knowledgeBonus  = state.knowledge >= 80 ? 2 : state.knowledge >= 50 ? 1 : 0;

  let timeLeft = CONFIG.EXAM_DURATION;
  let finished = false;

  renderExamUI();
  _examTimerHandle = setInterval(() => {
    timeLeft -= 1;
    updateTimerDisplay();
    if (timeLeft <= 0) finishExam();
  }, 1000);

  function buildBodyHtml() {
    const bonusWord = pluralizeQuestions(knowledgeBonus || 1);
    const intro = `
      <div class="exam-intro">
        <span class="exam-day-label">Промежуточный экзамен \u2014 День ${examDay}</span>
        <span class="exam-timer" id="exam-timer">${formatTime(timeLeft)}</span>
      </div>
      <p class="modal-message exam-blurb">
        ${questions.length} ${pluralizeQuestions(questions.length)}. Отвечайте внимательно \u2014 идёт таймер.
        ${usedNotes        ? '<br><em>Подготовленные конспекты дадут бонус.</em>' : ''}
        ${knowledgeBonus   ? `<br><em>Ваши занятия дают +${knowledgeBonus} бонусный ${bonusWord}.</em>` : ''}
      </p>`;

    const qHtml = questions.map((q, qi) => `
      <div class="exam-question" data-q="${qi}">
        <div class="exam-q-text"><span class="exam-q-num">${qi + 1}.</span> ${q.q}</div>
        <div class="exam-choices">
          ${q.choices.map((c, ci) => `
            <label class="exam-choice">
              <input type="radio" name="eq-${qi}" value="${ci}" data-q="${qi}" />
              <span>${c}</span>
            </label>
          `).join('')}
        </div>
      </div>
    `).join('');

    return intro + `<div class="exam-questions">${qHtml}</div>`;
  }

  function renderExamUI() {
    showModal({
      title: 'Экзамен',
      body:  buildBodyHtml(),
      wide:  true,
      locked: true,
      buttons: [
        { label: 'Сдать', className: 'btn-primary', onClick: () => finishExam() },
      ],
    });

    DOM.modalBody.querySelectorAll('input[type="radio"]').forEach((radio) => {
      radio.addEventListener('change', (e) => {
        const qi = parseInt(e.target.dataset.q, 10);
        answers[qi] = parseInt(e.target.value, 10);
      });
    });
  }

  function updateTimerDisplay() {
    const el = document.getElementById('exam-timer');
    if (!el) return;
    el.textContent = formatTime(timeLeft);
    if (timeLeft <= 15) el.classList.add('exam-timer-warn');
    if (timeLeft <= 5)  el.classList.add('exam-timer-danger');
  }

  function formatTime(s) {
    const m  = Math.floor(s / 60);
    const ss = s % 60;
    return `${m}:${ss.toString().padStart(2, '0')}`;
  }

  function finishExam() {
    if (finished) return;
    finished = true;
    clearInterval(_examTimerHandle);
    _examTimerHandle = null;

    let correct = 0;
    questions.forEach((q, qi) => { if (answers[qi] === q.correct) correct++; });

    let finalScore = correct + knowledgeBonus + (usedNotes ? 1 : 0);
    if (finalScore > questions.length) finalScore = questions.length;

    const ratio       = finalScore / questions.length;
    const ratingDelta = Math.round(((ratio - 0.5) * 0.8) * 100) / 100;
    const moodDelta   = Math.round((ratio - 0.5) * 40);

    applyEffects({ rating: ratingDelta, mood: moodDelta });
    if (usedNotes) setState({ notesPrepared: false });

    const examsDone = Object.assign({}, getState().examsDone || {});
    examsDone[examDay] = true;
    setState({ examsDone, actionTaken: true });

    if (ratio >= 0.8)      adjustRelationships({ teacher: 4, headman: 2 });
    else if (ratio <= 0.4) adjustRelationships({ teacher: -3, headman: -1 });

    addLogEntry({
      day:     getState().day,
      slot:    getCurrentSlot(),
      label:   `Экзамен (День ${examDay})`,
      text:    `Результат: ${finalScore} из ${questions.length}` +
               (usedNotes ? ' (использованы конспекты)' : '') +
               (knowledgeBonus ? ` (+${knowledgeBonus} за подготовку)` : ''),
      effects: combineEffectParts([
        formatEffectsText({ rating: ratingDelta, mood: moodDelta }),
      ]),
    });

    saveGame(getState());

    const lose = checkLoseConditions();
    if (lose) {
      setState({
        isGameOver: true,
        gameOverReason: { title: lose.title, message: lose.message, narrative: lose.narrative || '' },
      });
      saveGame(getState());
      closeModal();
      renderUI();
      showGameOverModal(lose);
      return;
    }

    const grade = ratio >= 0.9 ? 'Отлично'
                : ratio >= 0.75 ? 'Хорошо'
                : ratio >= 0.5 ? 'Зачёт'
                : ratio >= 0.3 ? 'Едва сдан'
                : 'Провал';

    closeModal();
    showModal({
      title: `Результат экзамена \u2014 ${grade}`,
      locked: true,
      body: `
        <div class="exam-result">
          <div class="exam-score">${finalScore} <span>/ ${questions.length}</span></div>
          <p class="modal-message">
            ${ratio >= 0.7
              ? 'Вы вышли из аудитории уверенным в себе. Подготовка оправдалась.'
              : ratio >= 0.4
                ? 'Сдали, но в глубине понимаете, что могли бы лучше.'
                : 'Больно. Время собраться перед следующим экзаменом.'}
          </p>
          <div class="modal-summary">
            <div><span>Изменение рейтинга</span><strong>${ratingDelta >= 0 ? '+' : ''}${ratingDelta.toFixed(2)}</strong></div>
            <div><span>Изменение настроения</span><strong>${moodDelta >= 0 ? '+' : ''}${moodDelta}</strong></div>
          </div>
        </div>`,
      buttons: [
        { label: 'Продолжить', className: 'btn-primary', onClick: () => {
            closeModal();
            renderUI();
          }
        },
      ],
    });
  }
}

function showHelpModal() {
  const statRows = Object.entries(CONFIG.STATS_CONFIG).map(([key, cfg]) => `
    <div class="help-stat">
      <span class="help-stat-name">${cfg.label}</span>
      <span class="help-stat-text">${cfg.hint || ''}</span>
    </div>`).join('');

  const body = `
    <p class="modal-message">
      Вы проживёте 120 дней до выпуска. Каждый день делится на 5 слотов
      (утро, занятия, обед, вечер, ночь). В каждом слоте — одно действие.
      После него — переход к следующему.
    </p>
    <h3 class="help-subtitle">Параметры</h3>
    <div class="help-stats">${statRows}</div>
    <h3 class="help-subtitle">Принципы</h3>
    <ul class="help-list">
      <li>Каждое действие что-то даёт и что-то отнимает. Идеальной стратегии нет.</li>
      <li>Повтор одного действия подряд накапливает штраф — чередуйте.</li>
      <li>Раз в 30 дней — экзамен. Готовьтесь знаниями и конспектами.</li>
      <li>Отношения с людьми открывают события и влияют на концовку.</li>
      <li>Прогресс сохраняется автоматически после каждого шага.</li>
    </ul>
    <p class="modal-message help-footnote">Цель: дойти до 120-го дня и получить лучшую из восьми концовок.</p>`;

  showModal({
    title: 'Как играть',
    body,
    buttons: [
      { label: 'Понятно', className: 'btn-primary', onClick: closeModal },
    ],
  });
}

function pickFrom(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return null;
  return arr[Math.floor(Math.random() * arr.length)];
}

function showDayChangeAtmosphere() {
  const state = getState();
  const atm   = CONFIG.ATMOSPHERE || {};

  const nextExam = CONFIG.EXAM_DAYS.find((d) => d >= state.day);
  const examIn   = nextExam ? nextExam - state.day : Infinity;

  let pool;
  if (examIn >= 0 && examIn <= 3) pool = atm.examWeek;
  else if (state.mood < 30)       pool = atm.burnout;
  else if (state.mood >= 75 && state.energy >= 60) pool = atm.motivated;
  else pool = atm.morning;

  const msg = pickFrom(pool) || pickFrom(atm.morning);
  if (msg) showToast(msg, 'atmosphere');
}

const _criticalToastCooldown = {};
function maybeShowCriticalHint() {
  const state = getState();
  if (state.isGameOver || state.isWin) return;

  const now = Date.now();
  const fire = (key, text, type) => {
    if ((_criticalToastCooldown[key] || 0) > now) return;
    _criticalToastCooldown[key] = now + 12000;
    showToast(text, type || 'warning');
  };

  if (state.energy <= 15)   fire('energy', 'Вы очень устали — скоро нужен сон.', 'danger');
  if (state.hunger >= 85)   fire('hunger', 'Нужно срочно поесть.', 'danger');
  if (state.mood   <= 18)   fire('mood',   'Вы близки к эмоциональному выгоранию.', 'danger');
  if (state.money  <= -15000) fire('money', 'Долги почти критические.', 'danger');
}

function initUI() {
  cacheDom();
  bindGlobalListeners();
  showSplash();
}

function bindGlobalListeners() {
  DOM.btnContinue.addEventListener('click', advanceSlot);

  DOM.btnNewGame.addEventListener('click', () => {
    showModal({
      title: 'Новая игра',
      body:  '<p class="modal-message">Начать заново? Текущий прогресс будет потерян.</p>',
      buttons: [
        { label: 'Начать заново', className: 'btn-danger',     onClick: startNewGame },
        { label: 'Отмена',        className: 'btn-secondary',  onClick: closeModal   },
      ],
    });
  });

  if (DOM.btnHelp) DOM.btnHelp.addEventListener('click', showHelpModal);

  DOM.modalOverlay.addEventListener('click', (e) => {
    if (e.target !== DOM.modalOverlay) return;
    if (_modalLocked) return;
    const state = getState();
    if (!state.isGameOver && !state.isWin) closeModal();
  });

  DOM.btnSplashNew.addEventListener('click', () => {
    startNewGame();
    hideSplash();
  });
  DOM.btnSplashContinue.addEventListener('click', () => {
    hideSplash();
    restorePendingModals();
  });
}

function showSplash() {
  const hasSave = loadGame() !== null;
  DOM.btnSplashContinue.disabled = !hasSave;
  DOM.btnSplashContinue.classList.toggle('splash-btn-disabled', !hasSave);
  DOM.splashScreen.classList.remove('splash-hidden');
  DOM.app.classList.add('app-hidden');
}

function hideSplash() {
  DOM.splashScreen.classList.add('splash-hidden');
  DOM.app.classList.remove('app-hidden');
  renderUI();
}

function restorePendingModals() {
  const state = getState();
  if (state.isWin) {
    showEndingModal();
    return;
  }
  if (state.isGameOver && state.gameOverReason) {
    showGameOverModal(state.gameOverReason);
    return;
  }
  if (state.pendingSemester) {
    showSemesterModal(state.pendingSemester);
    return;
  }
  if (
    !state.actionTaken &&
    getCurrentSlot() === 'Classes' &&
    CONFIG.EXAM_DAYS.includes(state.day) &&
    !(state.examsDone && state.examsDone[state.day])
  ) {
    showExamModal(state.day);
  }
}
