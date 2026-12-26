'use strict';

(function (globalScope) {
  const MIN_ITEMS = 2;
  const MAX_ITEMS = 6;
  const MAX_SNAPSHOTS = 50;
  const LETTERS = 'ABCDEF';

  const CURRENCIES = Object.freeze([
    '$', 'NT$', 'HK$', '¥', '₩', '€', '£', 'S$', 'A$', '₹', '฿', '₫', 'Rp', '₺', '₽', 'R$'
  ]);

  const MODES = Object.freeze({
    volume: {
      baseUnit: 'ml',
      defaultUnit: 'ml',
      defaultDisplay: '100ml',
      units: [
        { key: 'ml', factor: 1 },
        { key: 'l', factor: 1000 },
        { key: 'floz', factor: 29.5735295625 },
        { key: 'pt', factor: 473.176473 },
        { key: 'gal', factor: 3785.411784 }
      ],
      displayBases: [
        { key: 'ml', factor: 1 },
        { key: '100ml', factor: 100 },
        { key: 'l', factor: 1000 },
        { key: 'floz', factor: 29.5735295625 }
      ]
    },
    weight: {
      baseUnit: 'g',
      defaultUnit: 'g',
      defaultDisplay: '100g',
      units: [
        { key: 'g', factor: 1 },
        { key: 'kg', factor: 1000 },
        { key: 'mg', factor: 0.001 },
        { key: 'oz', factor: 28.349523125 },
        { key: 'lb', factor: 453.59237 },
        { key: 'jin', factor: 600 }
      ],
      displayBases: [
        { key: 'g', factor: 1 },
        { key: '100g', factor: 100 },
        { key: 'kg', factor: 1000 },
        { key: 'oz', factor: 28.349523125 },
        { key: 'lb', factor: 453.59237 },
        { key: 'jin', factor: 600 }
      ]
    },
    count: {
      baseUnit: 'pc',
      defaultUnit: 'pc',
      defaultDisplay: 'pc',
      units: [
        { key: 'pc', factor: 1 },
        { key: 'pk10', factor: 10 },
        { key: 'dz', factor: 12 },
        { key: 'pk100', factor: 100 }
      ],
      displayBases: [
        { key: 'pc', factor: 1 },
        { key: '10pc', factor: 10 },
        { key: '100pc', factor: 100 }
      ]
    }
  });

  const PROMO_KEYS = Object.freeze([
    'none', 'b1g1', 'b2g1', 'b3g1', 'second50', 'pctOff', 'amtOff'
  ]);

  const PRESETS = Object.freeze({
    drinks: {
      mode: 'volume',
      displayBase: '100ml',
      items: [
        { nameKey: 'sampleBottle', name: '', price: '96', size: '936', unit: 'ml', packs: '1', promo: 'none', promoValue: '' },
        { nameKey: 'sampleJug', name: '', price: '178', size: '1.85', unit: 'l', packs: '1', promo: 'none', promoValue: '' },
        { nameKey: 'sampleTwin', name: '', price: '135', size: '600', unit: 'ml', packs: '2', promo: 'second50', promoValue: '' }
      ]
    },
    pantry: {
      mode: 'weight',
      displayBase: '100g',
      items: [
        { nameKey: 'sampleBag', name: '', price: '165', size: '500', unit: 'g', packs: '1', promo: 'none', promoValue: '' },
        { nameKey: 'sampleFamily', name: '', price: '378', size: '1.2', unit: 'kg', packs: '1', promo: 'pctOff', promoValue: '10' },
        { nameKey: 'samplePound', name: '', price: '149', size: '1', unit: 'lb', packs: '1', promo: 'none', promoValue: '' }
      ]
    },
    tissue: {
      mode: 'count',
      displayBase: '100pc',
      items: [
        { nameKey: 'sampleTissueA', name: '', price: '199', size: '100', unit: 'pc', packs: '12', promo: 'none', promoValue: '' },
        { nameKey: 'sampleTissueB', name: '', price: '185', size: '120', unit: 'pc', packs: '10', promo: 'none', promoValue: '' },
        { nameKey: 'sampleTissueC', name: '', price: '219', size: '90', unit: 'pc', packs: '14', promo: 'amtOff', promoValue: '20' }
      ]
    }
  });

  function defaultCurrencyForLang(lang) {
    const map = {
      'zh-TW': 'NT$',
      'zh-CN': '¥',
      ja: '¥',
      ko: '₩',
      es: '€',
      pt: 'R$',
      fr: '€',
      de: '€',
      it: '€',
      ru: '₽',
      tr: '₺',
      ar: '$',
      hi: '₹',
      bn: '$',
      id: 'Rp',
      vi: '₫',
      th: '฿',
      en: '$'
    };
    return map[lang] || '$';
  }

  function parsePositiveOrZero(raw) {
    if (typeof raw === 'number') return Number.isFinite(raw) ? raw : NaN;
    if (typeof raw !== 'string') return NaN;
    const cleaned = raw.replace(/[,\s_]/g, '').replace(/[，]/g, '');
    if (!cleaned) return NaN;
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : NaN;
  }

  function getUnitFactor(mode, unitKey) {
    const cfg = MODES[mode];
    if (!cfg) return NaN;
    const hit = cfg.units.find(u => u.key === unitKey);
    return hit ? hit.factor : NaN;
  }

  function getDisplayFactor(mode, displayKey) {
    const cfg = MODES[mode];
    if (!cfg) return NaN;
    const hit = cfg.displayBases.find(d => d.key === displayKey);
    return hit ? hit.factor : cfg.displayBases[0].factor;
  }

  function computeItem(item, mode, displayBase) {
    const price = parsePositiveOrZero(item?.price);
    const size = parsePositiveOrZero(item?.size);
    const packsRaw = item?.packs === '' || item?.packs == null ? 1 : parsePositiveOrZero(item?.packs);
    const unitFactor = getUnitFactor(mode, item?.unit);
    const displayFactor = getDisplayFactor(mode, displayBase);

    if (!Number.isFinite(price) || price < 0 || !Number.isFinite(size) || size <= 0 ||
        !Number.isFinite(packsRaw) || packsRaw <= 0 || !Number.isFinite(unitFactor) ||
        !Number.isFinite(displayFactor)) {
      return { valid: false, reason: 'incomplete', effectivePrice: NaN, effectiveBaseQty: NaN, unitPrice: NaN };
    }

    const baseQtyOne = size * unitFactor * packsRaw;
    const promo = PROMO_KEYS.includes(item?.promo) ? item.promo : 'none';
    const param = parsePositiveOrZero(item?.promoValue);

    let effectivePrice = price;
    let effectiveBaseQty = baseQtyOne;

    if (promo === 'b1g1') {
      effectiveBaseQty = baseQtyOne * 2;
    } else if (promo === 'b2g1') {
      effectivePrice = price * 2;
      effectiveBaseQty = baseQtyOne * 3;
    } else if (promo === 'b3g1') {
      effectivePrice = price * 3;
      effectiveBaseQty = baseQtyOne * 4;
    } else if (promo === 'second50') {
      effectivePrice = price * 1.5;
      effectiveBaseQty = baseQtyOne * 2;
    } else if (promo === 'pctOff') {
      if (Number.isFinite(param)) {
        const clamped = Math.max(0, Math.min(100, param));
        effectivePrice = price * (1 - clamped / 100);
      }
    } else if (promo === 'amtOff') {
      if (Number.isFinite(param) && param > 0) {
        effectivePrice = Math.max(0, price - param);
      }
    }

    if (effectiveBaseQty <= 0 || !Number.isFinite(effectivePrice) || !Number.isFinite(effectiveBaseQty)) {
      return { valid: false, reason: 'invalid', effectivePrice: NaN, effectiveBaseQty: NaN, unitPrice: NaN };
    }

    const unitPrice = (effectivePrice / effectiveBaseQty) * displayFactor;
    return {
      valid: true,
      promo,
      effectivePrice,
      effectiveBaseQty,
      unitPrice
    };
  }

  function compareAll(items, mode, displayBase) {
    const results = items.map((item, index) => ({
      index,
      letter: LETTERS[index] || String(index + 1),
      ...computeItem(item, mode, displayBase)
    }));

    const valid = results.filter(r => r.valid && Number.isFinite(r.unitPrice));
    if (!valid.length) {
      return { results, validCount: 0, minUnitPrice: NaN, maxUnitPrice: NaN, runnerUpPrice: NaN, winnerIndices: [], decimals: 2 };
    }

    const sorted = [...valid].sort((a, b) => a.unitPrice - b.unitPrice);
    const minUnitPrice = sorted[0].unitPrice;
    const maxUnitPrice = sorted[sorted.length - 1].unitPrice;
    const tol = Math.max(1e-9, Math.abs(minUnitPrice) * 1e-7);

    const winnerIndices = sorted.filter(r => r.unitPrice <= minUnitPrice + tol).map(r => r.index);
    const nonWinners = sorted.filter(r => r.unitPrice > minUnitPrice + tol);
    const runnerUpPrice = nonWinners.length ? nonWinners[0].unitPrice : NaN;

    for (const r of results) {
      if (!r.valid) {
        r.isWinner = false;
        r.isTie = false;
        r.rank = 0;
        r.pctMore = NaN;
        r.absMore = NaN;
        r.barPct = 0;
        continue;
      }
      r.isWinner = winnerIndices.includes(r.index);
      r.isTie = r.isWinner && winnerIndices.length > 1;
      const rankPos = sorted.findIndex(s => s.unitPrice >= r.unitPrice - tol);
      r.rank = rankPos >= 0 ? rankPos + 1 : 1;
      r.absMore = Math.max(0, r.unitPrice - minUnitPrice);
      r.pctMore = minUnitPrice > 0 ? ((r.unitPrice - minUnitPrice) / minUnitPrice) * 100 : (r.unitPrice > 0 ? 100 : 0);
      r.barPct = maxUnitPrice > 0 ? Math.max(8, Math.min(100, (r.unitPrice / maxUnitPrice) * 100)) : 0;
    }

    const positiveRef = sorted.find(r => r.unitPrice > 0)?.unitPrice ?? 1;
    let decimals = 2;
    if (positiveRef < 0.01) decimals = 4;
    else if (positiveRef < 1) decimals = 3;
    else if (positiveRef < 10) decimals = 2;
    else if (positiveRef >= 1000) decimals = 0;
    else if (positiveRef >= 100) decimals = 1;

    return {
      results,
      validCount: valid.length,
      minUnitPrice,
      maxUnitPrice,
      runnerUpPrice,
      winnerIndices,
      decimals
    };
  }

  function sanitizeText(val, maxLen = 60) {
    return typeof val === 'string' ? val.replace(/[\x00-\x1f\x7f]/g, '').slice(0, maxLen) : '';
  }

  function sanitizeNumText(val, maxLen = 20) {
    return typeof val === 'number' && Number.isFinite(val)
      ? String(val).slice(0, maxLen)
      : sanitizeText(val, maxLen);
  }

  function blankItem(mode) {
    const cfg = MODES[mode] || MODES.volume;
    return {
      name: '',
      price: '',
      size: '',
      unit: cfg.defaultUnit,
      packs: '1',
      promo: 'none',
      promoValue: ''
    };
  }

  function sanitizeItem(raw, mode) {
    const cfg = MODES[mode] || MODES.volume;
    const unitKeys = cfg.units.map(u => u.key);
    const unit = unitKeys.includes(raw?.unit) ? raw.unit : cfg.defaultUnit;
    const promo = PROMO_KEYS.includes(raw?.promo) ? raw.promo : 'none';
    return {
      name: sanitizeText(raw?.name, 50),
      nameKey: typeof raw?.nameKey === 'string' ? sanitizeText(raw.nameKey, 32) : '',
      price: sanitizeNumText(raw?.price, 18),
      size: sanitizeNumText(raw?.size, 18),
      unit,
      packs: sanitizeNumText(raw?.packs, 12) || '1',
      promo,
      promoValue: sanitizeNumText(raw?.promoValue, 18)
    };
  }

  function sanitizeState(raw, fallbackCurrency = '$') {
    const mode = raw && Object.hasOwn(MODES, raw.mode) ? raw.mode : 'volume';
    const cfg = MODES[mode];
    const displayKeys = cfg.displayBases.map(d => d.key);
    const displayBase = displayKeys.includes(raw?.displayBase) ? raw.displayBase : cfg.defaultDisplay;
    const currency = CURRENCIES.includes(raw?.currency) ? raw.currency : (CURRENCIES.includes(fallbackCurrency) ? fallbackCurrency : '$');
    const arr = Array.isArray(raw?.items) ? raw.items.slice(0, MAX_ITEMS) : [];
    const items = arr.map(it => sanitizeItem(it, mode));
    while (items.length < MIN_ITEMS) items.push(blankItem(mode));
    return { mode, displayBase, currency, items };
  }

  function sanitizeSnapshot(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const state = sanitizeState(raw.state || raw, raw.currency);
    const id = sanitizeText(raw.id, 40) || ('snap-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
    const title = sanitizeText(raw.title, 60);
    const savedAt = typeof raw.savedAt === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(raw.savedAt)
      ? raw.savedAt.slice(0, 30)
      : new Date().toISOString();
    return { id, title, savedAt, state };
  }

  function sanitizeBackup(raw, fallbackCurrency = '$') {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('Invalid backup object');
    const state = raw.state ? sanitizeState(raw.state, fallbackCurrency) : null;
    const snaps = Array.isArray(raw.snapshots)
      ? raw.snapshots.map(sanitizeSnapshot).filter(Boolean).slice(0, MAX_SNAPSHOTS)
      : [];
    if (!state && !snaps.length) throw Error('Backup contains no usable data');
    return { state, snapshots: snaps };
  }

  function formatMoney(amount, currency, decimals) {
    if (!Number.isFinite(amount)) return '—';
    const formatted = amount.toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
    return currency + formatted;
  }

  function formatQty(num) {
    if (!Number.isFinite(num)) return '0';
    const rounded = Math.abs(num - Math.round(num)) < 1e-6 ? Math.round(num) : num;
    return rounded.toLocaleString(undefined, { maximumFractionDigits: 2 });
  }

  const api = {
    MIN_ITEMS,
    MAX_ITEMS,
    MAX_SNAPSHOTS,
    LETTERS,
    CURRENCIES,
    MODES,
    PROMO_KEYS,
    PRESETS,
    defaultCurrencyForLang,
    parsePositiveOrZero,
    getUnitFactor,
    getDisplayFactor,
    computeItem,
    compareAll,
    blankItem,
    sanitizeItem,
    sanitizeState,
    sanitizeSnapshot,
    sanitizeBackup,
    formatMoney,
    formatQty
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalScope.UnitPriceCalc = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
