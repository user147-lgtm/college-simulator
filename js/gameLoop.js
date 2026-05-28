'use strict';

function checkLoseConditions() {
  const state = getState();
  for (const cond of CONFIG.GAME_OVER_CONDITIONS) {
    if (cond.check(state[cond.stat])) return cond;
  }
  return null;
}

function advanceSlot() {
  const state = getState();
  if (state.isGameOver || state.isWin) return;

  if (!state.actionTaken) return;

  if (isLastSlot()) {
    const completedDay = state.day;
    const nextDay     = completedDay + 1;

    if (nextDay > CONFIG.MAX_DAY) {
      setState({ isWin: true });
      saveGame(getState());
      renderUI();
      showEndingModal();
      return;
    }

    setState({ day: nextDay, slotIndex: 0, actionTaken: false });
    saveGame(getState());
    renderUI();

    if (typeof showDayChangeAtmosphere === 'function') showDayChangeAtmosphere();

    if (CONFIG.SEMESTER_DAYS.includes(completedDay) &&
        !(getState().semestersSeen && getState().semestersSeen[completedDay])) {
      showSemesterModal(completedDay);
      return;
    }
  } else {
    setState({ slotIndex: state.slotIndex + 1, actionTaken: false });
    saveGame(getState());
    renderUI();
  }

  if (tryTriggerExam()) return;

  const event = maybeFireEvent(getState());
  if (event) showEventModal(event);
}

function determineEnding(state) {
  const helpers = { avgRel: avgRelationship(state) };
  for (const ending of CONFIG.ENDINGS) {
    try {
      if (ending.condition(state, helpers)) return ending;
    } catch (_) {  }
  }
  return CONFIG.ENDINGS[CONFIG.ENDINGS.length - 1];
}

function tryTriggerExam() {
  const state = getState();
  if (state.isGameOver || state.isWin) return false;
  if (getCurrentSlot() !== 'Classes') return false;
  if (!CONFIG.EXAM_DAYS.includes(state.day)) return false;
  if (state.examsDone && state.examsDone[state.day]) return false;
  showExamModal(state.day);
  return true;
}

function startNewGame() {
  clearSave();
  resetState();
  saveGame(getState());
  closeAllModals();
  if (typeof hideSplash === 'function' &&
      document.getElementById('splash-screen') &&
      !document.getElementById('splash-screen').classList.contains('splash-hidden')) {
    hideSplash();
  } else {
    renderUI();
  }
}
