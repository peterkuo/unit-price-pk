'use strict';

(() => {
  const C = UnitPriceCalc;
  const el = id => document.getElementById(id);

  const LANG_KEY = 'unit-price-pk.language';
  const STATE_KEY = 'unit-price-pk.state';
  const SNAPS_KEY = 'unit-price-pk.snapshots';

  const language = el('language');
  const dialog = document.querySelector('dialog');
  const toast = el('toast');
  const itemsGrid = el('itemsGrid');
  const displayBaseSelect = el('displayBase');
  const currencySelect = el('currency');
  const presetSelect = el('presetSelect');
  const savedList = el('savedList');
  const savedCount = el('savedCount');
  const savedEmpty = el('savedEmpty');
  const undoBtn = el('undoBtn');

  let toastTimer = 0;
  let undoState = null;
  let undoModes = null;
  let undoSnaps = null;
  let cardRefs = [];
  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  try { choice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}

  function currentLang() {
    return choice || detectLanguage(navigator.languages, navigator.language);
  }

  function t() {
    return messages[currentLang()] || messages.en;
  }

  function showToast(message, durationMs = 1800) {
    if (!toast) return;
    clearTimeout(toastTimer);
    toast.textContent = String(message ?? '');
    if (typeof toast.showPopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      try { toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      if (typeof toast.hidePopover === 'function') {
        try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      }
    }, durationMs);
  }

  function safeReadJson(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function safeWriteJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }

  function makePresetState(presetKey, currency) {
    const preset = C.PRESETS[presetKey] || C.PRESETS.drinks;
    return {
      mode: preset.mode,
      displayBase: preset.displayBase,
      currency: C.CURRENCIES.includes(currency) ? currency : C.defaultCurrencyForLang(currentLang()),
      items: preset.items.map(it => ({ ...it }))
    };
  }

  let otherModes = {};

  function restoreModes(raw, active) {
    const drafts = {};
    for (const mode of Object.keys(C.MODES)) {
      const saved = raw?.[mode];
      if (mode === active.mode || saved?.mode !== mode || !Array.isArray(saved.items)) continue;
      drafts[mode] = C.sanitizeState(saved, active.currency);
    }
    return drafts;
  }

  function selectDraft(next) {
    if (state.mode !== next.mode) otherModes[state.mode] = state;
    delete otherModes[next.mode];
    state = next;
  }

  function loadInitialState() {
    const saved = safeReadJson(STATE_KEY);
    if (saved && typeof saved === 'object') {
      const active = C.sanitizeState(saved, C.defaultCurrencyForLang(currentLang()));
      otherModes = restoreModes(saved.otherModes, active);
      return active;
    }
    return makePresetState('drinks', C.defaultCurrencyForLang(currentLang()));
  }

  function loadSnapshots() {
    const raw = safeReadJson(SNAPS_KEY);
    if (!Array.isArray(raw)) return [];
    return raw.map(C.sanitizeSnapshot).filter(Boolean).slice(0, C.MAX_SNAPSHOTS);
  }

  let state = loadInitialState();
  let snapshots = loadSnapshots();

  // Expose safe read-only hook for site.js manual update guard.
  window.hasUnsavedEdit = () => false;

  // Populate static version badge with Beta marker.
  el('version').textContent = RELEASE + ' · Beta';

  // Build language picker.
  language.add(new Option('', 'auto'));
  for (const [code, pack] of Object.entries(messages)) {
    language.add(new Option(pack.name, code));
  }

  function unitLabel(key) {
    const labels = t();
    return labels['u_' + key] || key;
  }

  function displayBaseLabel(key) {
    const labels = t();
    return labels['d_' + key] || key;
  }

  function promoLabel(key) {
    const labels = t();
    return labels['p_' + key] || key;
  }

  function itemDisplayName(item, index) {
    const letter = C.LETTERS[index] || String(index + 1);
    const trimmed = (item.name || '').trim();
    if (trimmed) return trimmed;
    if (item.nameKey && t()[item.nameKey]) return t()[item.nameKey];
    return t().itemDefault.replace('{id}', letter);
  }

  function itemPlaceholder(item, index) {
    const letter = C.LETTERS[index] || String(index + 1);
    if (item.nameKey && t()[item.nameKey]) return t()[item.nameKey];
    return t().itemDefault.replace('{id}', letter);
  }

  function persistState() {
    safeWriteJson(STATE_KEY, { ...state, otherModes });
  }

  function persistSnapshots() {
    safeWriteJson(SNAPS_KEY, snapshots);
  }

  function saveUndo(prevState, prevSnaps = null) {
    undoState = JSON.parse(JSON.stringify(prevState));
    undoModes = JSON.parse(JSON.stringify(otherModes));
    undoSnaps = prevSnaps ? JSON.parse(JSON.stringify(prevSnaps)) : null;
    undoBtn.hidden = false;
  }

  function syncToolbarOptions() {
    const labels = t();
    const cfg = C.MODES[state.mode];

    // Display base select
    displayBaseSelect.replaceChildren();
    for (const d of cfg.displayBases) {
      displayBaseSelect.add(new Option(displayBaseLabel(d.key), d.key));
    }
    displayBaseSelect.value = state.displayBase;
    displayBaseSelect.setAttribute('aria-label', labels.showPer);

    // Currency select
    currencySelect.value = state.currency;
    currencySelect.setAttribute('aria-label', labels.currency);

    // Preset select
    presetSelect.replaceChildren();
    presetSelect.add(new Option(labels.presetPlaceholder, ''));
    presetSelect.add(new Option(labels.presetDrinks, 'drinks'));
    presetSelect.add(new Option(labels.presetPantry, 'pantry'));
    presetSelect.add(new Option(labels.presetTissue, 'tissue'));
    presetSelect.value = '';
    presetSelect.setAttribute('aria-label', labels.preset);

    // Segmented buttons
    for (const btn of el('modeGroup').querySelectorAll('button[data-mode]')) {
      btn.setAttribute('aria-pressed', btn.dataset.mode === state.mode ? 'true' : 'false');
    }

    // Add item button label & disabled state
    el('addItemLabel').textContent = labels.addItemCount
      .replace('{n}', String(state.items.length))
      .replace('{max}', String(C.MAX_ITEMS));
    el('addItem').disabled = state.items.length >= C.MAX_ITEMS;
  }

  function buildCard(item, index) {
    const labels = t();
    const cfg = C.MODES[state.mode];
    const letter = C.LETTERS[index] || String(index + 1);

    const card = document.createElement('article');
    card.className = 'item-card';
    card.dataset.index = String(index);

    // Head row
    const head = document.createElement('div');
    head.className = 'card-head';
    const badge = document.createElement('span');
    badge.className = 'letter-badge';
    badge.textContent = letter;
    badge.setAttribute('aria-hidden', 'true');

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'item-name-input';
    nameInput.maxLength = 50;
    nameInput.value = item.name || '';
    nameInput.placeholder = itemPlaceholder(item, index);
    nameInput.setAttribute('aria-label', labels.itemNameLabel.replace('{id}', letter));

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'remove-btn';
    removeBtn.textContent = '×';
    removeBtn.setAttribute('aria-label', labels.removeItem.replace('{id}', letter));
    removeBtn.hidden = state.items.length <= C.MIN_ITEMS;

    head.append(badge, nameInput, removeBtn);

    // Readout box
    const readout = document.createElement('div');
    readout.className = 'readout-box';
    const readoutTop = document.createElement('div');
    readoutTop.className = 'readout-top';
    const unitPriceOut = document.createElement('span');
    unitPriceOut.className = 'unit-price-out';
    unitPriceOut.dir = 'ltr';
    const rankBadge = document.createElement('span');
    rankBadge.className = 'rank-badge';
    readoutTop.append(unitPriceOut, rankBadge);

    const barTrack = document.createElement('div');
    barTrack.className = 'cost-bar-track';
    barTrack.setAttribute('aria-hidden', 'true');
    const barFill = document.createElement('div');
    barFill.className = 'cost-bar-fill';
    barTrack.append(barFill);

    const formulaOut = document.createElement('div');
    formulaOut.className = 'formula-text';

    readout.append(readoutTop, barTrack, formulaOut);

    // Price + Packs row
    const priceGrid = document.createElement('div');
    priceGrid.className = 'field-grid';

    const priceField = document.createElement('div');
    priceField.className = 'field';
    const priceLabel = document.createElement('label');
    const priceId = 'item-price-' + index;
    priceLabel.htmlFor = priceId;
    priceLabel.textContent = labels.priceLabel;
    const priceInput = document.createElement('input');
    priceInput.id = priceId;
    priceInput.type = 'text';
    priceInput.inputMode = 'decimal';
    priceInput.autocomplete = 'off';
    priceInput.placeholder = '0';
    priceInput.dir = 'ltr';
    priceInput.value = item.price || '';
    priceField.append(priceLabel, priceInput);

    const packsField = document.createElement('div');
    packsField.className = 'field';
    const packsLabel = document.createElement('label');
    const packsId = 'item-packs-' + index;
    packsLabel.htmlFor = packsId;
    packsLabel.textContent = labels.packsLabel;
    const packsInput = document.createElement('input');
    packsInput.id = packsId;
    packsInput.type = 'text';
    packsInput.inputMode = 'decimal';
    packsInput.autocomplete = 'off';
    packsInput.placeholder = '1';
    packsInput.dir = 'ltr';
    packsInput.value = item.packs ?? '1';
    packsField.append(packsLabel, packsInput);

    priceGrid.append(priceField, packsField);

    // Size + Unit row
    const sizeRow = document.createElement('div');
    sizeRow.className = 'size-row';

    const sizeField = document.createElement('div');
    sizeField.className = 'field';
    const sizeLabel = document.createElement('label');
    const sizeId = 'item-size-' + index;
    sizeLabel.htmlFor = sizeId;
    sizeLabel.textContent = labels.sizeLabel;
    const sizeInput = document.createElement('input');
    sizeInput.id = sizeId;
    sizeInput.type = 'text';
    sizeInput.inputMode = 'decimal';
    sizeInput.autocomplete = 'off';
    sizeInput.placeholder = '100';
    sizeInput.dir = 'ltr';
    sizeInput.value = item.size || '';
    sizeField.append(sizeLabel, sizeInput);

    const unitField = document.createElement('div');
    unitField.className = 'field';
    const unitLbl = document.createElement('label');
    const unitId = 'item-unit-' + index;
    unitLbl.htmlFor = unitId;
    unitLbl.textContent = labels.unitLabel;
    const unitSelect = document.createElement('select');
    unitSelect.id = unitId;
    for (const u of cfg.units) {
      unitSelect.add(new Option(unitLabel(u.key), u.key));
    }
    unitSelect.value = item.unit;
    unitField.append(unitLbl, unitSelect);

    sizeRow.append(sizeField, unitField);

    // Promo row
    const promoRow = document.createElement('div');
    promoRow.className = 'promo-row';

    const promoField = document.createElement('div');
    promoField.className = 'field';
    const promoLbl = document.createElement('label');
    const promoId = 'item-promo-' + index;
    promoLbl.htmlFor = promoId;
    promoLbl.textContent = labels.promoLabel;
    const promoSelect = document.createElement('select');
    promoSelect.id = promoId;
    for (const pk of C.PROMO_KEYS) {
      promoSelect.add(new Option(promoLabel(pk), pk));
    }
    promoSelect.value = item.promo || 'none';
    promoField.append(promoLbl, promoSelect);

    const promoParamField = document.createElement('div');
    promoParamField.className = 'field promo-param-field';
    const promoParamLbl = document.createElement('label');
    const promoParamId = 'item-promoval-' + index;
    promoParamLbl.htmlFor = promoParamId;
    const promoParamInput = document.createElement('input');
    promoParamInput.id = promoParamId;
    promoParamInput.type = 'text';
    promoParamInput.inputMode = 'decimal';
    promoParamInput.autocomplete = 'off';
    promoParamInput.dir = 'ltr';
    promoParamInput.value = item.promoValue || '';
    promoParamField.append(promoParamLbl, promoParamInput);

    promoRow.append(promoField, promoParamField);

    const syncPromoUi = () => {
      const pk = state.items[index].promo;
      const needsParam = pk === 'pctOff' || pk === 'amtOff';
      promoRow.classList.toggle('has-param', needsParam);
      promoParamField.hidden = !needsParam;
      if (pk === 'pctOff') {
        promoParamLbl.textContent = t().pctOffInput;
        promoParamInput.placeholder = '10';
      } else if (pk === 'amtOff') {
        promoParamLbl.textContent = t().amtOffInput;
        promoParamInput.placeholder = '20';
      }
    };
    syncPromoUi();

    // Wire events directly to state updates (no DOM rebuild while typing!)
    nameInput.addEventListener('input', () => {
      state.items[index].name = nameInput.value;
      if (nameInput.value.trim()) state.items[index].nameKey = '';
      persistState();
      updateComputedView();
    });
    priceInput.addEventListener('input', () => {
      state.items[index].price = priceInput.value;
      persistState();
      updateComputedView();
    });
    packsInput.addEventListener('input', () => {
      state.items[index].packs = packsInput.value;
      persistState();
      updateComputedView();
    });
    sizeInput.addEventListener('input', () => {
      state.items[index].size = sizeInput.value;
      persistState();
      updateComputedView();
    });
    unitSelect.addEventListener('change', () => {
      state.items[index].unit = unitSelect.value;
      persistState();
      updateComputedView();
    });
    promoSelect.addEventListener('change', () => {
      state.items[index].promo = promoSelect.value;
      syncPromoUi();
      persistState();
      updateComputedView();
    });
    promoParamInput.addEventListener('input', () => {
      state.items[index].promoValue = promoParamInput.value;
      persistState();
      updateComputedView();
    });
    removeBtn.addEventListener('click', () => {
      if (state.items.length <= C.MIN_ITEMS) return;
      saveUndo(state);
      state.items.splice(index, 1);
      persistState();
      rebuildCards();
    });

    card.append(head, readout, priceGrid, sizeRow, promoRow);
    return {
      card,
      nameInput,
      removeBtn,
      unitPriceOut,
      rankBadge,
      barFill,
      formulaOut,
      priceLabel,
      packsLabel,
      sizeLabel,
      unitLbl,
      unitSelect,
      promoLbl,
      promoSelect,
      promoParamLbl,
      promoParamField,
      syncPromoUi
    };
  }

  function rebuildCards() {
    syncToolbarOptions();
    cardRefs = [];
    itemsGrid.replaceChildren();
    state.items.forEach((item, index) => {
      const ref = buildCard(item, index);
      cardRefs.push(ref);
      itemsGrid.append(ref.card);
    });
    updateComputedView();
  }

  function updateCardLabelsOnly() {
    const labels = t();
    cardRefs.forEach((ref, index) => {
      const item = state.items[index];
      const letter = C.LETTERS[index] || String(index + 1);
      ref.nameInput.placeholder = itemPlaceholder(item, index);
      ref.nameInput.setAttribute('aria-label', labels.itemNameLabel.replace('{id}', letter));
      ref.removeBtn.setAttribute('aria-label', labels.removeItem.replace('{id}', letter));
      ref.priceLabel.textContent = labels.priceLabel;
      ref.packsLabel.textContent = labels.packsLabel;
      ref.sizeLabel.textContent = labels.sizeLabel;
      ref.unitLbl.textContent = labels.unitLabel;
      ref.promoLbl.textContent = labels.promoLabel;
      for (const opt of ref.unitSelect.options) opt.textContent = unitLabel(opt.value);
      for (const opt of ref.promoSelect.options) opt.textContent = promoLabel(opt.value);
      ref.syncPromoUi();
    });
  }

  function updateComputedView() {
    const labels = t();
    const cmp = C.compareAll(state.items, state.mode, state.displayBase);
    const baseText = displayBaseLabel(state.displayBase);
    const rawBaseUnit = unitLabel(C.MODES[state.mode].baseUnit);
    const verdict = el('verdict');

    // Update each card in place without touching focus or input values.
    cmp.results.forEach((r, index) => {
      const ref = cardRefs[index];
      if (!ref) return;
      ref.card.classList.toggle('is-winner', r.valid && r.isWinner === true);
      ref.rankBadge.classList.remove('is-win', 'is-high');

      if (!r.valid) {
        ref.unitPriceOut.textContent = '—';
        ref.rankBadge.textContent = labels.needInput;
        ref.barFill.style.width = '0%';
        ref.formulaOut.textContent = labels.enterHint;
        return;
      }

      const money = C.formatMoney(r.unitPrice, state.currency, cmp.decimals);
      ref.unitPriceOut.textContent = money + ' / ' + baseText;
      ref.barFill.style.width = r.barPct.toFixed(1) + '%';

      if (r.isWinner) {
        ref.rankBadge.classList.add('is-win');
        ref.rankBadge.textContent = r.isTie ? labels.tieBadge : labels.winBadge;
      } else {
        ref.rankBadge.classList.add('is-high');
        ref.rankBadge.textContent = '+' + r.pctMore.toFixed(r.pctMore < 10 ? 1 : 0) + '%';
      }

      const effPay = C.formatMoney(r.effectivePrice, state.currency, Number.isInteger(r.effectivePrice) ? 0 : 2);
      const effQty = C.formatQty(r.effectiveBaseQty) + ' ' + rawBaseUnit;
      ref.formulaOut.textContent = labels.formulaReadout
        .replace('{pay}', effPay)
        .replace('{qty}', effQty);
    });

    // Update Champion Verdict Banner
    if (!cmp.validCount) {
      verdict.classList.add('is-empty');
      el('verdictLabel').textContent = labels.bestDeal;
      el('verdictName').textContent = labels.emptyVerdict;
      el('verdictPrice').textContent = '—';
      el('verdictSub').textContent = labels.emptySub;
      return;
    }

    verdict.classList.remove('is-empty');
    const winNames = cmp.winnerIndices.map(i => {
      const letter = C.LETTERS[i] || String(i + 1);
      return letter + ' · ' + itemDisplayName(state.items[i], i);
    });
    const isTie = cmp.winnerIndices.length > 1;
    el('verdictLabel').textContent = isTie ? labels.tieVerdict : labels.bestDeal;
    el('verdictName').textContent = winNames.join(' / ');
    el('verdictPrice').textContent = C.formatMoney(cmp.minUnitPrice, state.currency, cmp.decimals) + ' / ' + baseText;

    if (cmp.validCount === 1) {
      el('verdictSub').textContent = labels.needOneMore;
    } else if (isTie && cmp.maxUnitPrice <= cmp.minUnitPrice + 1e-7) {
      el('verdictSub').textContent = labels.allSamePrice;
    } else {
      const parts = [];
      if (Number.isFinite(cmp.runnerUpPrice) && cmp.runnerUpPrice > cmp.minUnitPrice) {
        const save2 = ((cmp.runnerUpPrice - cmp.minUnitPrice) / cmp.runnerUpPrice) * 100;
        parts.push(labels.saveVsSecond.replace('{pct}', save2.toFixed(save2 < 10 ? 1 : 0)));
      }
      if (cmp.maxUnitPrice > cmp.minUnitPrice) {
        const saveMax = ((cmp.maxUnitPrice - cmp.minUnitPrice) / cmp.maxUnitPrice) * 100;
        if (cmp.validCount > 2 || !parts.length) {
          parts.push(labels.saveVsHighest.replace('{pct}', saveMax.toFixed(saveMax < 10 ? 1 : 0)));
        }
      }
      el('verdictSub').textContent = parts.join(' · ');
    }
  }

  function renderSnapshots() {
    const labels = t();
    savedCount.textContent = String(snapshots.length);
    savedEmpty.hidden = snapshots.length > 0;
    savedList.replaceChildren();

    snapshots.forEach((snap, idx) => {
      const li = document.createElement('li');
      li.className = 'saved-item';
      const meta = document.createElement('div');
      meta.className = 'saved-meta';
      const titleLine = document.createElement('div');
      titleLine.className = 'saved-title-line';
      titleLine.textContent = snap.title || labels.savedUntitled;

      const cmp = C.compareAll(snap.state.items, snap.state.mode, snap.state.displayBase);
      const subParts = [snap.savedAt.slice(0, 10)];
      subParts.push(labels.itemCountWord.replace('{n}', String(snap.state.items.length)));
      if (cmp.validCount) {
        subParts.push(
          C.formatMoney(cmp.minUnitPrice, snap.state.currency, cmp.decimals) +
          ' / ' + displayBaseLabel(snap.state.displayBase)
        );
      }
      const subLine = document.createElement('div');
      subLine.className = 'saved-sub-line';
      subLine.textContent = subParts.join(' · ');
      meta.append(titleLine, subLine);

      const actions = document.createElement('div');
      actions.className = 'saved-actions';
      const loadBtn = document.createElement('button');
      loadBtn.type = 'button';
      loadBtn.className = 'btn btn-secondary';
      loadBtn.textContent = labels.loadBtn;
      loadBtn.addEventListener('click', () => {
        saveUndo(state);
        selectDraft(C.sanitizeState(snap.state, state.currency));
        persistState();
        rebuildCards();
        showToast(labels.loadedToast);
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-danger-quiet';
      delBtn.textContent = labels.deleteBtn;
      delBtn.addEventListener('click', () => {
        saveUndo(state, snapshots);
        snapshots.splice(idx, 1);
        persistSnapshots();
        renderSnapshots();
        showToast(labels.deletedToast);
      });

      actions.append(loadBtn, delBtn);
      li.append(meta, actions);
      savedList.append(li);
    });
  }

  function translate() {
    const code = currentLang();
    const labels = messages[code];
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    document.title = labels.appTitle;
    language.options[0].textContent = labels.auto;
    language.value = choice || 'auto';
    for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', labels[id]);
    for (const node of document.querySelectorAll('[data-text]')) {
      const key = node.dataset.text;
      if (labels[key] != null) node.textContent = labels[key];
    }
    const fb = el('feedback');
    if (fb) {
      const ver = typeof RELEASE === 'string' ? RELEASE : '';
      const params = new URLSearchParams({ app: 'unit-price-pk', v: ver, lang: code });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
    syncToolbarOptions();
    updateCardLabelsOnly();
    updateComputedView();
    renderSnapshots();
  }

  // Events
  language.onchange = () => {
    choice = matchLanguage(language.value);
    try {
      if (choice) localStorage.setItem(LANG_KEY, choice);
      else localStorage.removeItem(LANG_KEY);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  };
  window.addEventListener('languagechange', () => { if (!choice) translate(); });

  el('help').onclick = () => dialog.showModal();

  displayBaseSelect.addEventListener('change', () => {
    state.displayBase = displayBaseSelect.value;
    persistState();
    updateComputedView();
  });

  currencySelect.addEventListener('change', () => {
    state.currency = currencySelect.value;
    persistState();
    updateComputedView();
  });

  el('modeGroup').addEventListener('click', event => {
    const btn = event.target.closest('button[data-mode]');
    if (!btn) return;
    const nextMode = btn.dataset.mode;
    if (!C.MODES[nextMode] || nextMode === state.mode) return;
    saveUndo(state);
    // Weight, volume and count are independent dimensions. Only the
    // display currency follows the active comparison across modes.
    const draft = otherModes[nextMode] || C.sanitizeState({ mode: nextMode }, state.currency);
    selectDraft({ ...draft, currency: state.currency });
    persistState();
    rebuildCards();
  });

  presetSelect.addEventListener('change', () => {
    const key = presetSelect.value;
    if (!key || !C.PRESETS[key]) return;
    saveUndo(state);
    selectDraft(makePresetState(key, state.currency));
    persistState();
    rebuildCards();
    showToast(t().presetLoadedToast);
  });

  el('addItem').addEventListener('click', () => {
    if (state.items.length >= C.MAX_ITEMS) return;
    state.items.push(C.blankItem(state.mode));
    persistState();
    rebuildCards();
    cardRefs.at(-1)?.nameInput.focus({ preventScroll: false });
  });

  el('clearBtn').addEventListener('click', () => {
    saveUndo(state);
    const cfg = C.MODES[state.mode];
    state.items = [C.blankItem(state.mode), C.blankItem(state.mode)];
    state.displayBase = cfg.defaultDisplay;
    persistState();
    rebuildCards();
    showToast(t().clearedToast);
  });

  undoBtn.addEventListener('click', () => {
    if (!undoState) return;
    state = undoState;
    otherModes = undoModes;
    undoModes = null;
    persistState();
    if (undoSnaps) {
      snapshots = undoSnaps;
      persistSnapshots();
      renderSnapshots();
    }
    undoState = null;
    undoSnaps = null;
    undoBtn.hidden = true;
    rebuildCards();
    showToast(t().undoneToast);
  });

  el('saveSnapshot').addEventListener('click', () => {
    const cmp = C.compareAll(state.items, state.mode, state.displayBase);
    const labels = t();
    let title = labels.savedUntitled;
    if (cmp.validCount) {
      const winner = cmp.winnerIndices[0];
      title = itemDisplayName(state.items[winner], winner) + ' · ' + labels['mode' + state.mode[0].toUpperCase() + state.mode.slice(1)];
    }
    const snap = C.sanitizeSnapshot({
      id: 'snap-' + Date.now().toString(36),
      title,
      savedAt: new Date().toISOString(),
      state: JSON.parse(JSON.stringify(state))
    });
    if (!snap) return;
    snapshots.unshift(snap);
    if (snapshots.length > C.MAX_SNAPSHOTS) snapshots = snapshots.slice(0, C.MAX_SNAPSHOTS);
    persistSnapshots();
    renderSnapshots();
    el('savedPanel').open = true;
    showToast(labels.savedToast);
  });

  el('exportJson').addEventListener('click', () => {
    const payload = {
      app: 'unit-price-pk',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      state: { ...state, otherModes },
      snapshots
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.download = 'unit-price-pk-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(t().exportedToast);
  });

  el('importJsonBtn').addEventListener('click', () => {
    el('importJsonFile').click();
  });

  el('importJsonFile').addEventListener('change', async event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      if (text.length > 2 * 1024 * 1024) throw Error('File too large');
      const parsed = JSON.parse(text);
      const clean = C.sanitizeBackup(parsed, state.currency);
      saveUndo(state, snapshots);
      if (clean.state) {
        if (parsed.state.otherModes) {
          state = clean.state;
          otherModes = restoreModes(parsed.state.otherModes, state);
        } else {
          selectDraft(clean.state);
        }
        persistState();
      }
      if (clean.snapshots.length) {
        snapshots = clean.snapshots;
        persistSnapshots();
      }
      rebuildCards();
      renderSnapshots();
      showToast(t().importedToast);
    } catch {
      showToast(t().importFailedToast, 2600);
    }
  });

  el('shareBtn').addEventListener('click', async () => {
    const labels = t();
    const cmp = C.compareAll(state.items, state.mode, state.displayBase);
    if (!cmp.validCount) {
      showToast(labels.emptyVerdict);
      return;
    }
    const baseText = displayBaseLabel(state.displayBase);
    const lines = [labels.appTitle];
    const sorted = [...cmp.results].filter(r => r.valid).sort((a, b) => a.unitPrice - b.unitPrice);
    for (const r of sorted) {
      const name = r.letter + ' ' + itemDisplayName(state.items[r.index], r.index);
      const price = C.formatMoney(r.unitPrice, state.currency, cmp.decimals) + ' / ' + baseText;
      const tag = r.isWinner ? (r.isTie ? labels.tieBadge : labels.winBadge) : ('+' + r.pctMore.toFixed(r.pctMore < 10 ? 1 : 0) + '%');
      lines.push((r.isWinner ? '★ ' : '· ') + name + ': ' + price + ' (' + tag + ')');
    }
    const summary = lines.join('\n');
    try {
      if (navigator.share) {
        await navigator.share({ title: labels.appTitle, text: summary });
        return;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
    try {
      await navigator.clipboard.writeText(summary);
      showToast(labels.copiedToast);
    } catch {
      // Fallback textarea copy
      const ta = document.createElement('textarea');
      ta.value = summary;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.append(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast(labels.copiedToast);
      } catch {
        showToast(labels.copyFailedToast);
      }
      ta.remove();
    }
  });

  // Initial render
  rebuildCards();
  translate();
})();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
