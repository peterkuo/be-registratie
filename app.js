'use strict';

(() => {
  const {
    LAW_META,
    REGIONS,
    DEFAULT_PRICE_CENTS,
    MAX_PRICE_CENTS,
    isLawReviewDue,
    parseEuroInputStrict,
    parseEuroInputToCents,
    sanitizeOptions,
    compareAllRegions,
    buildCurveSamples,
    encodeHashState,
    decodeHashState
  } = window.beCalc;

  const STORAGE_KEY = 'be-registratie.state.v1';
  const LANG_KEY = 'be-registratie.language';
  const el = id => document.getElementById(id);

  // Global error escape hatch
  const fatalBanner = el('fatalBanner');
  const showFatal = () => { if (fatalBanner) fatalBanner.hidden = false; };
  window.addEventListener('error', showFatal);
  window.addEventListener('unhandledrejection', showFatal);
  el('fatalRecoverBtn')?.addEventListener('click', () => {
    try { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem(LANG_KEY); } catch {}
    state = sanitizeOptions({ priceCents: DEFAULT_PRICE_CENTS, mode: 'sole', focusRegion: 'VL' });
    choice = undefined;
    syncInputs();
    translate();
    if (fatalBanner) fatalBanner.hidden = true;
  });

  function loadState() {
    const fromHash = decodeHashState(location.hash);
    if (fromHash) return fromHash;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return sanitizeOptions(JSON.parse(raw));
    } catch {}
    return sanitizeOptions({ priceCents: DEFAULT_PRICE_CENTS, mode: 'sole', focusRegion: 'VL' });
  }

  function saveState(st) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(st)); } catch {}
  }

  let state = loadState();
  let toastTimer = 0;
  let undoHandler = null;

  const toast = el('toast');
  const toastText = el('toastText');
  const toastUndo = el('toastUndo');

  function showToast(message, options = {}) {
    if (!toast || !toastText) return;
    clearTimeout(toastTimer);
    undoHandler = typeof options.onUndo === 'function' ? options.onUndo : null;
    toastText.textContent = String(message ?? '');
    if (toastUndo) toastUndo.hidden = !undoHandler;
    if (typeof toast.showPopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      try { toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    const ms = options.durationMs ?? (undoHandler ? 4200 : 1900);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      undoHandler = null;
      if (toastUndo) toastUndo.hidden = true;
      if (typeof toast.hidePopover === 'function') {
        try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      }
    }, ms);
  }

  toastUndo?.addEventListener('click', () => {
    if (!undoHandler) return;
    const fn = undoHandler;
    undoHandler = null;
    clearTimeout(toastTimer);
    toast.classList.remove('show');
    if (toastUndo) toastUndo.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
    fn();
  });

  // Language setup (R127: #language inside dialog)
  const language = el('language');
  const dialog = document.querySelector('dialog');
  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  try { choice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}
  el('version').textContent = RELEASE;
  const activeVersionEl = el('activeVersion');
  if (activeVersionEl) activeVersionEl.textContent = RELEASE;

  language.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

  function currentLang() {
    return choice || detectLanguage(navigator.languages, navigator.language);
  }

  function t() {
    return messages[currentLang()] || messages.en;
  }

  function formatEuro(cents, decimals = 2) {
    const code = currentLang();
    const num = Math.round(cents) / 100;
    try {
      return '€ ' + new Intl.NumberFormat(code === 'nl' ? 'nl-BE' : 'en-IE', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      }).format(num);
    } catch {
      return '€ ' + num.toFixed(decimals);
    }
  }

  function formatPctBps(bps) {
    const pct = bps / 100;
    return (Number.isInteger(pct) ? pct.toFixed(0) : pct.toFixed(2).replace(/0$/, '')) + '%';
  }

  function translate() {
    const code = currentLang();
    const dict = messages[code] || messages.en;
    document.documentElement.lang = code;
    document.documentElement.dir = 'ltr';
    language.options[0].textContent = dict.auto;
    language.value = choice || 'auto';
    el('language').setAttribute('aria-label', dict.language);
    el('help').setAttribute('aria-label', dict.help);
    el('close').setAttribute('aria-label', dict.close);
    for (const node of document.querySelectorAll('[data-text]')) {
      const key = node.dataset.text;
      if (Object.hasOwn(dict, key)) node.textContent = dict[key];
    }
    const moreApps = el('moreApps');
    if (moreApps) moreApps.setAttribute('aria-label', dict.moreAppsAria);
    const fb = el('feedback');
    if (fb) {
      const ver = typeof RELEASE === 'string' ? RELEASE : '';
      const params = new URLSearchParams({ app: 'be-registratie', v: ver, lang: code });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
    render();
  }

  language.addEventListener('change', () => {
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
  });
  window.addEventListener('languagechange', () => { if (!choice) translate(); });

  el('help').addEventListener('click', () => dialog.showModal());
  document.addEventListener('keydown', e => {
    if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const tag = document.activeElement?.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && !dialog.open) {
        e.preventDefault();
        dialog.showModal();
      }
    }
  });

  window.isSafeToReload = () => {
    const tag = document.activeElement?.tagName;
    return tag !== 'INPUT' && tag !== 'SELECT';
  };

  // Review due banner check (R130: Date.UTC vs LAW_META.reviewDue)
  const reviewWarning = el('reviewWarning');
  if (reviewWarning) {
    reviewWarning.hidden = !isLawReviewDue(new Date());
  }

  // Mobile Tabs
  const workspace = document.querySelector('.workspace');
  const tabCompare = el('tabCompare');
  const tabCurve = el('tabCurve');
  function setMobileTab(tabKey) {
    const isCurve = tabKey === 'curve';
    workspace?.setAttribute('data-mobile-tab', isCurve ? 'curve' : 'compare');
    tabCompare?.setAttribute('aria-selected', isCurve ? 'false' : 'true');
    tabCurve?.setAttribute('aria-selected', isCurve ? 'true' : 'false');
    if (isCurve) renderCurve(compareAllRegions(state));
  }
  tabCompare?.addEventListener('click', () => setMobileTab('compare'));
  tabCurve?.addEventListener('click', () => setMobileTab('curve'));

  // Controls wiring
  const priceInput = el('priceInput');
  const priceRange = el('priceRange');

  function syncInputs() {
    const euros = Math.round(state.priceCents / 100);
    if (priceInput) priceInput.value = euros > 0 ? String(euros) : '';
    if (priceRange) priceRange.value = String(Math.max(50000, Math.min(900000, euros || 50000)));
    el('flandersModest').checked = state.flandersModest;
    el('flandersCoreCity').checked = state.flandersCoreCity;
    el('flandersCoreCity').disabled = !state.flandersModest || state.mode !== 'sole';
    el('brusselsEpc').value = String(state.brusselsEpcClasses);
    el('brusselsEpc').disabled = state.mode !== 'sole';
    el('flandersModest').disabled = state.mode !== 'sole';
  }

  el('modeSole').addEventListener('click', () => {
    state.mode = 'sole';
    saveState(state);
    syncInputs();
    render();
  });
  el('modeOther').addEventListener('click', () => {
    state.mode = 'other';
    saveState(state);
    syncInputs();
    render();
  });

  priceInput.addEventListener('input', () => {
    if (!validPrice()) return;
    state.priceCents = parseEuroInputToCents(priceInput.value);
    const euros = Math.round(state.priceCents / 100);
    priceRange.value = String(Math.max(50000, Math.min(900000, euros || 50000)));
    saveState(state);
    render();
  });

  priceRange.addEventListener('input', () => {
    state.priceCents = Math.round(Number(priceRange.value) * 100);
    priceInput.value = String(Math.round(state.priceCents / 100));
    saveState(state);
    render();
  });

  function stepPrice(deltaCents) {
    state.priceCents = Math.max(0, Math.min(MAX_PRICE_CENTS, state.priceCents + deltaCents));
    saveState(state);
    syncInputs();
    render();
  }

  el('priceDown').addEventListener('click', () => stepPrice(-2500000));
  el('priceUp').addEventListener('click', () => stepPrice(2500000));

  for (const btn of document.querySelectorAll('.price-chip')) {
    btn.addEventListener('click', () => {
      state.priceCents = Number(btn.dataset.price) * 100;
      saveState(state);
      syncInputs();
      render();
    });
  }

  el('flandersModest').addEventListener('change', e => {
    state.flandersModest = Boolean(e.target.checked);
    saveState(state);
    syncInputs();
    render();
  });
  el('flandersCoreCity').addEventListener('change', e => {
    state.flandersCoreCity = Boolean(e.target.checked);
    saveState(state);
    render();
  });
  el('brusselsEpc').addEventListener('change', e => {
    state.brusselsEpcClasses = Number(e.target.value) || 0;
    saveState(state);
    render();
  });

  const CARD_IDS = { VL: 'cardVL', BRU: 'cardBRU', WAL: 'cardWAL' };
  for (const code of REGIONS) {
    el(CARD_IDS[code])?.addEventListener('click', () => {
      state.focusRegion = code;
      saveState(state);
      render();
    });
  }

  el('resetBtn').addEventListener('click', () => {
    const prev = sanitizeOptions(state);
    state = sanitizeOptions({
      priceCents: DEFAULT_PRICE_CENTS,
      mode: 'sole',
      focusRegion: 'VL',
      flandersModest: false,
      flandersCoreCity: false,
      brusselsEpcClasses: 0
    });
    saveState(state);
    syncInputs();
    render();
    showToast(t().resetDone, {
      onUndo: () => {
        state = prev;
        saveState(state);
        syncInputs();
        render();
        showToast(t().restored);
      }
    });
  });

  async function doShare() {
    const dict = t();
    const cmp = compareAllRegions(state);
    const baseUrl = /^https?:$/.test(location.protocol)
      ? location.origin + location.pathname
      : 'https://peterkuo.github.io/be-registratie/';
    const hash = encodeHashState(state);
    const shareUrl = baseUrl + hash;
    const summary = `${dict.appTitle} (${formatEuro(state.priceCents, 0)} · ${state.mode === 'sole' ? dict.modeSole : dict.modeOther}): ` +
      `${dict.vlName} ${formatEuro(cmp.regions.VL.taxCents, 0)} | ` +
      `${dict.bruName} ${formatEuro(cmp.regions.BRU.taxCents, 0)} | ` +
      `${dict.walName} ${formatEuro(cmp.regions.WAL.taxCents, 0)}`;
    if (location.protocol !== 'file:' && history.replaceState) {
      try { history.replaceState(null, '', hash); } catch {}
    }
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: dict.appTitle, text: summary, url: shareUrl });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(`${summary}\n${shareUrl}`);
        showToast(dict.shareCopied);
        return;
      } catch {}
    }
    try {
      const area = document.createElement('textarea');
      area.value = `${summary}\n${shareUrl}`;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      showToast(ok ? dict.shareCopied : dict.shareFailed);
    } catch {
      showToast(dict.shareFailed);
    }
  }

  el('shareBtn').addEventListener('click', doShare);

  function doPrint() {
    showToast(t().printToast);
    if (typeof window.print === 'function') {
      try { window.print(); } catch {}
    }
  }
  el('printBtn').addEventListener('click', doPrint);
  el('printBtnCurve').addEventListener('click', doPrint);

  function regionNote(res, dict) {
    if (res.code === 'VL') {
      if (state.mode === 'other') return dict.vlOtherNote;
      if (res.abattementStatus === 'applied') return dict.vlModestApplied;
      if (res.abattementStatus === 'overCap') return dict.vlModestOverCap;
      return dict.vlSoleNote;
    }
    if (res.code === 'BRU') {
      if (state.mode === 'other') return dict.bruOtherNote;
      if (res.abattementStatus === 'overCap') return dict.bruSoleOverCap;
      if (res.abattementStatus === 'epc') return dict.bruSoleEpc;
      return dict.bruSoleApplied;
    }
    return state.mode === 'sole' ? dict.walSoleNote : dict.walOtherNote;
  }

  function renderCurve(cmp) {
    const svg = el('curveSvg');
    const caption = document.querySelector('[data-text="curveSub"]');
    caption.textContent = state.mode === 'other' ? t().modeOther + ' · Vlaanderen / Brussel / Wallonie' : t().curveSub;
    if (!svg) return;
    const ns = 'http://www.w3.org/2000/svg';
    const W = 640;
    const H = 152;
    const padL = 62;
    const padR = 16;
    const padT = 14;
    const padB = 28;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const samples = buildCurveSamples(state);
    const maxPrice = 90000000;
    const minPrice = 5000000;
    const maxTax = Math.max(1000000, ...samples.map(s => Math.max(s.VL, s.BRU, s.WAL)));

    const xOf = priceCents => padL + ((priceCents - minPrice) / (maxPrice - minPrice)) * plotW;
    const yOf = taxCents => padT + plotH - (taxCents / maxTax) * plotH;

    const nodes = [];
    const makeEl = (tag, attrs) => {
      const node = document.createElementNS(ns, tag);
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
      return node;
    };

    // Grid lines
    for (let i = 0; i <= 4; i++) {
      const taxVal = (maxTax * i) / 4;
      const y = yOf(taxVal);
      nodes.push(makeEl('line', { x1: padL, y1: y.toFixed(1), x2: W - padR, y2: y.toFixed(1), stroke: '#e2dfd3', 'stroke-width': 1 }));
      const lbl = makeEl('text', { x: padL - 6, y: (y + 4).toFixed(1), 'text-anchor': 'end', fill: '#556359', 'font-size': 12.5 });
      lbl.textContent = '€' + Math.round(taxVal / 100000) + 'k';
      nodes.push(lbl);
    }
    for (const eurK of [100, 200, 400, 600, 800]) {
      const x = xOf(eurK * 100000);
      nodes.push(makeEl('line', { x1: x.toFixed(1), y1: padT, x2: x.toFixed(1), y2: H - padB, stroke: '#ece9de', 'stroke-width': 1 }));
      const lbl = makeEl('text', { x: x.toFixed(1), y: H - 8, 'text-anchor': 'middle', fill: '#556359', 'font-size': 12.5 });
      lbl.textContent = '€' + eurK + 'k';
      nodes.push(lbl);
    }

    // Series paths
    const series = [
      { key: 'BRU', color: '#9e3d35' },
      { key: 'WAL', color: '#8b6523' },
      { key: 'VL', color: '#2e6b52' }
    ];
    for (const s of series) {
      const d = samples.map((pt, idx) =>
        `${idx === 0 ? 'M' : 'L'}${xOf(pt.priceCents).toFixed(1)},${yOf(pt[s.key]).toFixed(1)}`
      ).join(' ');
      nodes.push(makeEl('path', { d, fill: 'none', stroke: s.color, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
    }

    // Current price marker
    const clampedPrice = Math.max(minPrice, Math.min(maxPrice, state.priceCents));
    const cx = xOf(clampedPrice);
    nodes.push(makeEl('line', { x1: cx.toFixed(1), y1: padT, x2: cx.toFixed(1), y2: H - padB, stroke: '#243028', 'stroke-width': 1.3, 'stroke-dasharray': '4 3' }));
    for (const s of series) {
      const cy = yOf(cmp.regions[s.key].taxCents);
      nodes.push(makeEl('circle', { cx: cx.toFixed(1), cy: cy.toFixed(1), r: 4.5, fill: s.color, stroke: '#fffef9', 'stroke-width': 1.6 }));
    }

    svg.replaceChildren(...nodes);
  }

// Validate the complete amount strictly via calculator-kit before parsing, saving or sharing it.
function validPrice() {
  const input = document.getElementById('priceInput');
  const parsed = parseEuroInputStrict(input.value);
  const valid = parsed.ok;
  let hint = document.getElementById('amountFormatHint');
  if (!hint) {
    hint = document.createElement('small');
    hint.id = 'amountFormatHint';
    hint.setAttribute('role', 'alert');
    input.parentElement.after(hint);
    input.setAttribute('aria-errormessage', hint.id);
  }
  const dict = t();
  hint.textContent = valid ? '' : ('⚠ ' + (parsed.reason === 'above-max' ? dict.maxAmountHint : dict.invalidAmountHint));
  hint.hidden = valid;
  if (input.getAttribute('aria-invalid') === String(!valid)) return valid;
  input.setAttribute('aria-invalid', String(!valid));
  input.style.outline = valid ? '' : '2px solid currentColor';
  for (const node of document.querySelectorAll('#panelCompare, #panelCurve, #priceDisplay')) {
    if (valid) node.style.removeProperty('display');
    else node.style.setProperty('display', 'none', 'important');
  }
  for (const button of document.querySelectorAll('#shareBtn, #printBtn, #printBtnCurve, #tabCurve')) button.disabled = !valid;
  return valid;
}

  function render() {
  if (!validPrice()) return;
    const dict = t();
    const cmp = compareAllRegions(state);

    el('modeSole').setAttribute('aria-pressed', state.mode === 'sole' ? 'true' : 'false');
    el('modeOther').setAttribute('aria-pressed', state.mode === 'other' ? 'true' : 'false');
    el('priceDisplay').textContent = formatEuro(state.priceCents, 0);

    const activeEuros = Math.round(state.priceCents / 100);
    for (const chip of document.querySelectorAll('.price-chip')) {
      chip.classList.toggle('is-active', Number(chip.dataset.price) === activeEuros);
    }

    for (const code of REGIONS) {
      const res = cmp.regions[code];
      const isLowest = cmp.lowestCodes.includes(code);
      const card = el('card' + code);
      card?.classList.toggle('is-focused', state.focusRegion === code);
      card?.classList.toggle('is-lowest-card', isLowest);
      el('badge' + code).hidden = !isLowest;
      el('tax' + code).textContent = formatEuro(res.taxCents);
      el('rate' + code).textContent = formatPctBps(res.nominalRateBps);
      el('eff' + code).textContent = `${dict.effRateLabel} ${formatPctBps(res.effectiveRateBps)}`;
      el('note' + code).textContent = regionNote(res, dict);
      el('total' + code).textContent = formatEuro(res.totalAcquisitionCents);
    }

    const cliffAlert = el('cliffAlert');
    if (cmp.brusselsCliff) {
      cliffAlert.hidden = false;
      cliffAlert.textContent = dict.cliffAlertOver;
    } else if (cmp.brusselsNearCliff) {
      cliffAlert.hidden = false;
      cliffAlert.textContent = dict.cliffAlertNear;
    } else {
      cliffAlert.hidden = true;
    }

    const focused = cmp.regions[state.focusRegion] || cmp.regions.VL;
    const regionLabel = state.focusRegion === 'BRU' ? dict.bruName : state.focusRegion === 'WAL' ? dict.walName : dict.vlName;
    el('spreadSummary').textContent = dict.spreadSummary
      .replace('{spread}', formatEuro(cmp.spreadCents))
      .replace('{region}', regionLabel)
      .replace('{total}', formatEuro(focused.totalAcquisitionCents));

    renderCurve(cmp);
  }

  syncInputs();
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

/* taione-share-result-v1 */
;(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  function getFields() {
    var form = document.querySelector('main form') || document.querySelector('form') || document.querySelector('main') || document.body;
    if (!form) return [];
    var out = [];
    var nodes = form.querySelectorAll('input, select');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el.id || el.id === 'langSelect' || el.id === 'manualCopyArea' || el.id === 'manualCopyInput') continue;
      if (el.type === 'hidden' || el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') continue;
      out.push(el);
    }
    return out;
  }
  function encodeState() {
    var fields = getFields();
    var obj = {};
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el.type === 'checkbox') obj[el.id] = el.checked ? 1 : 0;
      else if (el.type === 'radio') { if (el.checked) obj[el.id] = 1; }
      else if (el.value !== '') obj[el.id] = el.value;
    }
    try { return encodeURIComponent(JSON.stringify(obj)); } catch (_) { return ''; }
  }
  function applyHashState() {
    var h = location.hash || '';
    if (h.indexOf('#s=') !== 0) return;
    var raw = h.slice(3);
    if (!raw || raw.length > 4096) return;
    var data;
    try { data = JSON.parse(decodeURIComponent(raw)); } catch (_) { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var fields = getFields();
    var changed = false;
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!Object.prototype.hasOwnProperty.call(data, el.id)) continue;
      var val = data[el.id];
      if (el.type === 'checkbox') {
        el.checked = Boolean(val);
        el.dispatchEvent(new Event('change', { bubbles: true }));
        changed = true;
      } else if (el.type === 'radio') {
        if (val) { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); changed = true; }
      } else if (typeof val === 'string' || typeof val === 'number') {
        el.value = String(val);
        el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        changed = true;
      }
    }
    if (changed && typeof window.recalc === 'function') { try { window.recalc(); } catch (_) {} }
  }
  function buildSummary() {
    var lines = [document.title || 'TaiOne'];
    for (var i = 0; i < 4; i++) {
      var v = document.getElementById('kpi' + i + 'Val');
      if (!v) continue;
      var txt = (v.textContent || '').trim();
      if (!txt || txt === '—' || txt === '-') continue;
      var card = v.closest('.kpi, .kpi-card, .metric, div');
      var lblEl = card ? card.querySelector('.kpi-label, .label, dt, small, span') : null;
      var lbl = lblEl && lblEl !== v ? (lblEl.textContent || '').trim() : '';
      lines.push(lbl ? (lbl + ': ' + txt) : txt);
    }
    if (lines.length === 1) {
      var dts = document.querySelectorAll('main dt');
      for (var j = 0; j < Math.min(4, dts.length); j++) {
        var dd = dts[j].nextElementSibling;
        if (dd && dd.tagName === 'DD' && (dd.textContent || '').trim() && (dd.textContent || '').trim() !== '—') {
          lines.push((dts[j].textContent || '').trim() + ': ' + (dd.textContent || '').trim());
        }
      }
    }
    var isHttp = /^https?:$/.test(location.protocol);
    var url = '';
    if (isHttp) {
      var enc = encodeState();
      url = location.origin + location.pathname + (location.search || '') + (enc ? '#s=' + enc : '');
      lines.push(url);
    }
    return { title: document.title || 'TaiOne', text: lines.join('\n'), url: url };
  }
  function getMsg(key, fallback) {
    var lang = document.documentElement.lang || 'en';
    var M = (typeof messages === 'object' && messages) ? messages : (window.messages || null);
    if (M) {
      var d = M[lang] || M[lang.split('-')[0]] || M.en;
      if (d && d[key]) return d[key];
    }
    return fallback;
  }
  function initShareResult() {
    applyHashState();
    var btn = document.getElementById('shareResultBtn');
    if (!btn) return;
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn && typeof MutationObserver !== 'undefined') {
      btn.disabled = !!copyBtn.disabled;
      new MutationObserver(function () { btn.disabled = !!copyBtn.disabled; })
        .observe(copyBtn, { attributes: true, attributeFilter: ['disabled'] });
    }
    btn.addEventListener('click', function () {
      var payload = buildSummary();
      if (navigator.share) {
        var shareData = payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text };
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          fallbackCopy(payload.text, btn);
        });
        return;
      }
      fallbackCopy(payload.text, btn);
    });
  }
  function fallbackCopy(text, btn) {
    var orig = btn.textContent;
    var okMsg = getMsg('shareCopied', 'Copied');
    var showOk = function () {
      btn.textContent = okMsg;
      setTimeout(function () { btn.textContent = getMsg('shareResult', orig); }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showOk).catch(function () { showManual(text); });
    } else {
      showManual(text);
    }
  }
  function showManual(text) {
    var box = document.getElementById('manualCopyBox');
    var area = document.getElementById('manualCopyArea') || document.getElementById('manualCopyInput');
    if (box && area) {
      area.value = text;
      box.hidden = false;
      area.focus();
      area.select();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(initShareResult, 0); });
  else setTimeout(initShareResult, 0);
})();
