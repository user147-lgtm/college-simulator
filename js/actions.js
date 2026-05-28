'use strict';

function formatEffectsText(effects) {
  if (!effects) return '';
  return Object.entries(effects)
    .filter(([, delta]) => delta !== 0)
    .map(([key, delta]) => {
      const cfg = CONFIG.STATS_CONFIG[key];
      if (!cfg) return null;
      const sign = delta > 0 ? '+' : '';
      if (cfg.format === 'money')  return `${sign}${delta}\u20BD`;
      if (cfg.format === 'rating') return `${sign}${(+delta).toFixed(2)} ${cfg.label}`;
      return `${sign}${delta} ${cfg.label}`;
    })
    .filter(Boolean)
    .join(' \u00B7 ');
}

function formatRelationshipsText(deltas) {
  if (!deltas) return '';
  return Object.entries(deltas)
    .filter(([, delta]) => delta !== 0)
    .map(([npc, delta]) => {
      const cfg  = CONFIG.NPCS[npc];
      const name = cfg ? cfg.label : npc;
      const sign = delta > 0 ? '+' : '';
      return `${sign}${delta} ${name}`;
    })
    .join(' \u00B7 ');
}

function combineEffectParts(parts) {
  return parts.filter(Boolean).join(' \u00B7 ');
}

function executeAction(actionId) {
  const state = getState();

  if (state.actionTaken || state.isGameOver || state.isWin) return;

  const slot   = getCurrentSlot();
  const action = (CONFIG.ACTIONS[slot] || []).find((a) => a.id === actionId);
  if (!action) return;

  const streak           = recordActionStreak(actionId, slot);
  const adjustedEffects  = applyStreakPenalty(action.effects, streak);

  applyEffects(adjustedEffects);
  adjustRelationships(action.relationships);
  setState({ actionTaken: true });

  if (typeof emitEffectsToasts === 'function')      emitEffectsToasts(adjustedEffects);
  if (typeof emitRelationshipToasts === 'function') emitRelationshipToasts(action.relationships);

  let gainedItem = null;
  if (action.itemRoll && Math.random() < action.itemRoll.chance) {
    if (addItem(action.itemRoll.item)) {
      gainedItem = action.itemRoll.item;
      if (typeof showToast === 'function') {
        const it = CONFIG.ITEMS[gainedItem];
        showToast(`Получен предмет: ${it ? it.label : gainedItem}`, 'item');
      }
    }
  }

  const logParts = [
    formatEffectsText(adjustedEffects),
    formatRelationshipsText(action.relationships),
  ];
  if (gainedItem) {
    const item = CONFIG.ITEMS[gainedItem];
    logParts.push(`Получено: ${item.label}`);
  }
  if (streak >= CONFIG.STREAK_THRESHOLD) {
    logParts.push('Штраф за переутомление');
    if (typeof showToast === 'function') {
      showToast('Слишком часто одно и то же — штраф к эффекту', 'warning');
    }
  }

  addLogEntry({
    day:     getState().day,
    slot,
    label:   action.label,
    text:    action.description,
    effects: combineEffectParts(logParts),
  });

  saveGame(getState());
  renderUI();

  const loseCondition = checkLoseConditions();
  if (loseCondition) {
    setState({
      isGameOver: true,
      gameOverReason: {
        title:     loseCondition.title,
        message:   loseCondition.message,
        narrative: loseCondition.narrative || '',
      },
    });
    saveGame(getState());
    showGameOverModal(loseCondition);
    return;
  }

  if (slot === 'Night') {
    setTimeout(advanceSlot, 750);
  }
}

function useItem(itemId) {
  const state = getState();
  if (state.isGameOver || state.isWin) return;
  if (!hasItem(itemId)) return;

  const item = CONFIG.ITEMS[itemId];
  if (!item || typeof item.use !== 'function') return;

  if (itemId === 'notes' && state.notesPrepared) {
    if (typeof showToast === 'function') {
      showToast('Конспекты уже подготовлены к следующему экзамену', 'warning');
    }
    return;
  }

  const result = item.use(state) || {};

  if (result.effects) applyEffects(result.effects);
  if (result.flag)    setState({ [result.flag]: true });
  if (result.consume !== false) removeItem(itemId);

  if (typeof showToast === 'function') {
    showToast(`Использовано: ${item.label}`, 'item');
  }
  if (typeof emitEffectsToasts === 'function' && result.effects) {
    emitEffectsToasts(result.effects);
  }

  addLogEntry({
    day:     getState().day,
    slot:    getCurrentSlot(),
    label:   `Использовано: ${item.label}`,
    text:    result.message || item.description,
    effects: result.effects ? formatEffectsText(result.effects) : '',
  });

  saveGame(getState());
  renderUI();

  const loseCondition = checkLoseConditions();
  if (loseCondition) {
    setState({
      isGameOver: true,
      gameOverReason: {
        title:     loseCondition.title,
        message:   loseCondition.message,
        narrative: loseCondition.narrative || '',
      },
    });
    saveGame(getState());
    showGameOverModal(loseCondition);
  }
}
