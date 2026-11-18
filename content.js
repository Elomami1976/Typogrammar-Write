// TypoGrammar Write — content script
// Watches editable fields, runs offline grammar checks, shows underlines + popup.
// All logic runs locally. No network.

(function () {
  'use strict';
  if (window.__tgInjected) return;
  window.__tgInjected = true;

  const Engine = window.TGEngine;
  if (!Engine) { console.warn('[TypoGrammar] engine not loaded'); return; }

  let SETTINGS = null;
  const SESSION_IGNORED = new Set(); // ruleId::text (lowercase)

  // -------- settings load + live reload --------
  function loadSettings() {
    return new Promise((resolve) => {
      try {
        chrome.storage.local.get(null, (data) => resolve(data || {}));
      } catch (e) { resolve({}); }
    });
  }
  chrome.storage?.onChanged?.addListener((changes, area) => {
    if (area !== 'local') return;
    // clear cached cloud results if cloud-related settings changed
    if (changes.cloudCheck || changes.cloudEndpoint || changes.cloudLanguage || changes.variety) {
      cloudCacheText = '';
      cloudCacheResults = [];
    }
    loadSettings().then((s) => { SETTINGS = s; recheckActive(); });
  });

  // -------- field tracking --------
  let activeField = null;
  let lastResults = [];
  let widget = null;
  let panel = null;
  let popup = null;
  let overlay = null;
  let mirror = null;
  let recheckTimer = null;

  function isEditable(el) {
    if (!el) return false;
    if (el.disabled || el.readOnly) return false;
    const tag = el.tagName;
    if (tag === 'TEXTAREA') return true;
    if (tag === 'INPUT') {
      const t = (el.type || 'text').toLowerCase();
      return ['text','search','email','url','tel'].includes(t);
    }
    if (el.isContentEditable) return true;
    return false;
  }

  function getText(el) {
    if (!el) return '';
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') return el.value || '';
    if (el.isContentEditable) return el.innerText || '';
    return '';
  }

  function setText(el, text) {
    if (!el) return;
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      setter.call(el, text);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (el.isContentEditable) {
      el.innerText = text;
      el.dispatchEvent(new InputEvent('input', { bubbles: true }));
    }
  }

  // -------- main check pipeline --------
  let cloudInflight = 0;
  let cloudCacheText = '';
  let cloudCacheResults = [];
  let cloudTimer = null;

  function recheckActive() {
    if (!activeField || !SETTINGS || SETTINGS.enabled === false) {
      lastResults = [];
      renderUI();
      return;
    }
    const text = getText(activeField);
    const settingsForCheck = {
      ...SETTINGS,
      ignored: [...(SETTINGS.ignored || []), ...[...SESSION_IGNORED].map(k => {
        const [ruleId, ...rest] = k.split('::'); return { ruleId, text: rest.join('::') };
      })]
    };

    // 1) regex engine
    let results = Engine.check(text, settingsForCheck);

    // 2) offline dictionary spellcheck
    if (SETTINGS.offlineDictionary !== false && window.TGDict) {
      const ignored = new Set();
      for (const ig of (settingsForCheck.ignored || [])) if (ig.text) ignored.add(String(ig.text).toLowerCase());
      const dictHits = window.TGDict.check(text, { ignored });
      results = mergeResults(results, dictHits);
    }

    // 3) cached cloud results (if any)
    if (SETTINGS.cloudCheck && cloudCacheText === text && cloudCacheResults.length) {
      results = mergeResults(results, cloudCacheResults);
    }

    lastResults = results;
    renderUI();

    // 4) async cloud refresh (debounced separately)
    if (SETTINGS.cloudCheck && text && text.trim().length >= 5 && cloudCacheText !== text) {
      scheduleCloudCheck(text);
    }
  }

  function mergeResults(a, b) {
    if (!b || !b.length) return a;
    // Sort existing spans by start and precompute a running max of their end
    // offsets. An incoming span overlaps iff some existing span starts before
    // its end AND the largest end among those exceeds its start — an
    // O((n+m) log n) check instead of scanning all of `a` for every span.
    const sorted = a.slice().sort((x, y) => x.start - y.start);
    const maxEnd = new Array(sorted.length);
    let running = -Infinity;
    for (let i = 0; i < sorted.length; i++) {
      running = Math.max(running, sorted[i].end);
      maxEnd[i] = running;
    }
    const out = a.slice();
    for (const s of b) {
      if (!overlapsSorted(sorted, maxEnd, s)) out.push(s);
    }
    out.sort((x, y) => x.start - y.start);
    return out;
  }

  // Returns true if span `s` overlaps any interval in `sorted` (sorted by
  // start, with maxEnd[i] = max end offset over sorted[0..i]).
  function overlapsSorted(sorted, maxEnd, s) {
    // Binary search for the last interval whose start < s.end.
    let lo = 0, hi = sorted.length - 1, idx = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (sorted[mid].start < s.end) { idx = mid; lo = mid + 1; }
      else hi = mid - 1;
    }
    if (idx < 0) return false;
    // Among intervals [0..idx] (all starting before s.end), an overlap exists
    // iff the largest end offset among them is greater than s.start.
    return maxEnd[idx] > s.start;
  }

  function scheduleCloudCheck(text) {
    if (cloudTimer) clearTimeout(cloudTimer);
    cloudTimer = setTimeout(() => runCloudCheck(text), 800);
  }

  function runCloudCheck(text) {
    if (!chrome || !chrome.runtime || !chrome.runtime.sendMessage) return;
    cloudInflight++;
    updateWidgetCloudBadge();
    const lang = (SETTINGS.cloudLanguage && SETTINGS.cloudLanguage !== 'auto')
      ? SETTINGS.cloudLanguage
      : (SETTINGS.variety === 'uk' ? 'en-GB' : 'en-US');
    chrome.runtime.sendMessage(
      { type: 'tg:cloudCheck', text, language: lang, endpoint: SETTINGS.cloudEndpoint },
      (resp) => {
        cloudInflight = Math.max(0, cloudInflight - 1);
        updateWidgetCloudBadge();
        if (!resp || !resp.ok) return;
        cloudCacheText = text;
        cloudCacheResults = Array.isArray(resp.matches) ? resp.matches : [];
        // re-render with merged
        if (activeField && getText(activeField) === text) {
          recheckActive();
        }
      }
    );
  }

  function updateWidgetCloudBadge() {
    if (!widget) return;
    const dot = widget.querySelector('.tg-cloud-dot');
    if (dot) dot.classList.toggle('tg-cloud-active', cloudInflight > 0);
  }

  // -------- theme (light / dark / auto) --------
  function applyTheme() {
    const theme = (SETTINGS && SETTINGS.theme) || 'auto';
    const dark = theme === 'dark' ||
      (theme !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    for (const el of [widget, panel, overlay]) {
      if (el) el.classList.toggle('tg-dark', dark);
    }
  }
  // In Auto mode, follow OS theme changes live.
  try {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  } catch (e) {}

  function debounceRecheck() {
    if (recheckTimer) clearTimeout(recheckTimer);
    recheckTimer = setTimeout(recheckActive, 300);
  }

  // -------- floating widget (always pinned to active field) --------
  function ensureWidget() {
    if (widget) return widget;
    widget = document.createElement('div');
    widget.className = 'tg-widget';
    widget.setAttribute('data-tg-ignore', '1');
    widget.innerHTML = `
      <button class="tg-pill" type="button" aria-label="TypoGrammar Write suggestions">
        <span class="tg-pill-logo">T</span>
        <span class="tg-pill-count">0</span>
        <span class="tg-cloud-dot" title="Cloud check"></span>
      </button>`;
    document.documentElement.appendChild(widget);
    widget.querySelector('.tg-pill').addEventListener('mousedown', (e) => { e.preventDefault(); });
    widget.querySelector('.tg-pill').addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      togglePanel();
    });
    return widget;
  }

  function positionWidget() {
    // Pinned to a fixed viewport corner (bottom-right) so it does not jump
    // around as the user types, the textarea grows, or the page scrolls.
    if (!widget) return;
    if (!activeField) { widget.style.display = 'none'; return; }
    widget.style.display = 'block';
    widget.style.transform = '';
    widget.style.right = '20px';
    widget.style.bottom = '20px';
    widget.style.top = 'auto';
    widget.style.left = 'auto';
  }

  function renderUI() {
    ensureWidget();
    applyTheme();
    const errs = lastResults.filter(r => r.severity === 'error').length;
    const total = lastResults.length;
    const pill = widget.querySelector('.tg-pill');
    const count = widget.querySelector('.tg-pill-count');
    count.textContent = String(total);
    pill.classList.toggle('tg-has-errors', errs > 0);
    pill.classList.toggle('tg-clean', total === 0);
    positionWidget();
    renderOverlay();
    if (panel && panel.classList.contains('tg-open')) renderPanel();
  }

  // -------- suggestions panel (sidebar attached to widget) --------
  function ensurePanel() {
    if (panel) return panel;
    panel = document.createElement('div');
    panel.className = 'tg-panel';
    panel.setAttribute('data-tg-ignore', '1');
    panel.innerHTML = `
      <div class="tg-panel-head">
        <div class="tg-panel-brand">
          <span class="tg-pill-logo">T</span>
          <div>
            <div class="tg-panel-title">TypoGrammar Write</div>
            <div class="tg-panel-sub">Checked on your device</div>
          </div>
          <span class="tg-badge-offline" title="100% offline">● Offline</span>
        </div>
        <button class="tg-panel-close" aria-label="Close">×</button>
      </div>
      <div class="tg-panel-stats"></div>
      <div class="tg-panel-tabs">
        <button data-tab="suggestions" class="tg-active">Suggestions</button>
        <button data-tab="explanations">Explanations</button>
        <button data-tab="statistics">Statistics</button>
      </div>
      <div class="tg-panel-body"></div>
      <div class="tg-panel-foot">
        <button class="tg-btn tg-btn-primary tg-accept-all">Accept all safe fixes</button>
      </div>`;
    document.documentElement.appendChild(panel);
    panel.querySelector('.tg-panel-close').addEventListener('click', () => panel.classList.remove('tg-open'));
    panel.querySelectorAll('.tg-panel-tabs button').forEach(b => {
      b.addEventListener('click', () => {
        panel.querySelectorAll('.tg-panel-tabs button').forEach(x => x.classList.remove('tg-active'));
        b.classList.add('tg-active');
        renderPanel();
      });
    });
    panel.querySelector('.tg-accept-all').addEventListener('mousedown', (e) => {
      e.preventDefault(); e.stopPropagation(); acceptAllSafe();
    });

    return panel;
  }

  function togglePanel() {
    ensurePanel();
    applyTheme();
    const open = panel.classList.toggle('tg-open');
    if (open) { positionPanel(); renderPanel(); }
  }

  function positionPanel() {
    // Anchored above the pinned pill in the bottom-right corner.
    // Recomputed only on open / viewport resize, never on keystrokes.
    if (!panel) return;
    panel.style.transform = '';
    panel.style.right = '20px';
    panel.style.bottom = '70px';
    panel.style.top = 'auto';
    panel.style.left = 'auto';
  }

  function renderPanel() {
    if (!panel) return;
    const text = getText(activeField);
    const stats = panel.querySelector('.tg-panel-stats');
    const errs = lastResults.filter(r => r.severity === 'error').length;
    const sugg = lastResults.filter(r => r.severity === 'suggestion').length;
    const gscore = Engine.grammarScore(text, lastResults);
    const r = Engine.readabilityScore(text);
    const words = Engine.countWords(text);

    stats.innerHTML = `
      <div class="tg-stat"><div class="tg-stat-num">${lastResults.length}</div><div class="tg-stat-lbl">Mistakes</div></div>
      <div class="tg-stat tg-stat-good"><div class="tg-stat-num">${gscore}</div><div class="tg-stat-lbl">Grammar</div><div class="tg-bar"><span style="width:${gscore}%"></span></div></div>
      <div class="tg-stat"><div class="tg-stat-num">${r.level}</div><div class="tg-stat-lbl">${r.label}</div><div class="tg-bar tg-bar-cyan"><span style="width:${r.score}%"></span></div></div>
      <div class="tg-stat"><div class="tg-stat-num">${words}</div><div class="tg-stat-lbl">Words</div></div>`;

    const tab = panel.querySelector('.tg-panel-tabs .tg-active').dataset.tab;
    const body = panel.querySelector('.tg-panel-body');

    if (tab === 'statistics') {
      body.innerHTML = `
        <div class="tg-section-title">This document</div>
        <div class="tg-kv"><span>Words</span><b>${words}</b></div>
        <div class="tg-kv"><span>Errors</span><b>${errs}</b></div>
        <div class="tg-kv"><span>Style suggestions</span><b>${sugg}</b></div>
        <div class="tg-kv"><span>Grammar score</span><b style="color:var(--tg-success)">${gscore}/100</b></div>
        <div class="tg-kv"><span>Readability</span><b>${r.level} · ${r.label}</b></div>
        <div class="tg-section-title">Privacy</div>
        <div class="tg-privacy-card">
          <div class="tg-privacy-icon">🛡</div>
          <div>
            <b>100% Offline</b>
            <p>Your text never leaves this device. No servers, no tracking.</p>
          </div>
        </div>`;
      return;
    }

    if (lastResults.length === 0) {
      body.innerHTML = `<div class="tg-empty">
        <div class="tg-empty-icon">✓</div>
        <h4>No mistakes found</h4>
        <p>Nice work — your text looks clean. Keep writing!</p>
      </div>`;
      return;
    }

    if (tab === 'explanations') {
      body.innerHTML = lastResults.map((s, i) => `
        <div class="tg-card tg-card-${s.category} tg-conf-${s.confidence||'high'}${s.warnOnly?' tg-warn-only':''}" data-i="${i}">
          <div class="tg-card-tag">${labelFor(s.category)} · ${s.short}${(s.confidence==='low')?' · <span class="tg-tag-soft">Suggestion</span>':''}</div>
          <div class="tg-card-explain">${escapeHtml(s.explain)}</div>
          ${s.warnOnly
            ? `<div class="tg-card-row tg-card-warn">${escapeHtml(s.original)}</div>`
            : `<div class="tg-card-row">${s.original ? `<span class="tg-strike">${escapeHtml(s.original)}</span> → ` : ''}<b class="tg-fix">${escapeHtml(s.suggestion)}</b></div>`}
          <div class="tg-card-actions">
            ${s.warnOnly
              ? `<button class="tg-btn tg-btn-ghost tg-ignore">Got it</button>`
              : `<button class="tg-btn ${s.confidence==='low'?'tg-btn-soft':'tg-btn-success'} tg-accept">${s.confidence==='low'?'Apply':'Accept'}</button>
                 <button class="tg-btn tg-btn-ghost tg-ignore">Ignore</button>
                 ${s.canAddToDict ? `<button class="tg-btn tg-btn-ghost tg-add-dict" title="Always accept &quot;${escapeHtml(s.original)}&quot; as correctly spelled">+ Dictionary</button>` : ''}`}
          </div>
        </div>`).join('');
    } else {
      body.innerHTML = lastResults.map((s, i) => `
        <div class="tg-card tg-card-${s.category} tg-conf-${s.confidence||'high'}${s.warnOnly?' tg-warn-only':''}" data-i="${i}">
          <div class="tg-card-head">
            <span class="tg-dot tg-dot-${s.category}"></span>
            <b>${escapeHtml(s.message)}</b>
            ${(s.confidence==='low')?'<span class="tg-tag-soft">Suggestion</span>':''}
          </div>
          ${s.warnOnly
            ? `<div class="tg-card-row tg-card-warn">${escapeHtml(s.original)}</div>`
            : `<div class="tg-card-row">${s.original ? `<span class="tg-strike">${escapeHtml(s.original)}</span> → ` : ''}<b class="tg-fix">${escapeHtml(s.suggestion)}</b></div>`}
          ${SETTINGS && SETTINGS.showExplanations ? `<div class="tg-card-explain-mini">${escapeHtml(s.explain)}</div>` : ''}
          <div class="tg-card-actions">
            ${s.warnOnly
              ? `<button class="tg-btn tg-btn-ghost tg-ignore">Got it</button>`
              : `<button class="tg-btn ${s.confidence==='low'?'tg-btn-soft':'tg-btn-success'} tg-accept">${s.confidence==='low'?'✏️ Apply':'✓ Accept'}</button>
                 <button class="tg-btn tg-btn-ghost tg-ignore">Ignore</button>
                 ${s.canAddToDict ? `<button class="tg-btn tg-btn-ghost tg-add-dict" title="Always accept &quot;${escapeHtml(s.original)}&quot; as correctly spelled">+ Dictionary</button>` : ''}`}
          </div>
        </div>`).join('');
    }

    body.querySelectorAll('.tg-card').forEach((card) => {
      const i = +card.dataset.i;
      const acceptBtn = card.querySelector('.tg-accept');
      if (acceptBtn) acceptBtn.addEventListener('click', () => acceptOne(i));
      card.querySelector('.tg-ignore').addEventListener('click', () => ignoreOne(i));
      const addBtn = card.querySelector('.tg-add-dict');
      if (addBtn) addBtn.addEventListener('click', () => addToDictionary(i));
      card.addEventListener('mouseenter', () => highlightOverlay(i, true));
      card.addEventListener('mouseleave', () => highlightOverlay(i, false));
    });
  }

  function labelFor(c) {
    return ({grammar:'Grammar', spelling:'Spelling', style:'Style', learner:'Learner tip'})[c] || c;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  // -------- accept / ignore --------
  function acceptOne(i) {
    const sug = lastResults[i];
    if (!sug || !activeField) return;
    if (sug.warnOnly) return; // nothing to apply
    const text = getText(activeField);
    if (sug.original !== '' && text.slice(sug.start, sug.end) !== sug.original) {
      // Text shifted — find the occurrence nearest the original offset so we
      // don't fix the wrong instance when the same typo repeats.
      const idx = nearestOccurrence(text, sug.original, sug.start);
      if (idx < 0) { recheckActive(); return; }
      sug.start = idx; sug.end = idx + sug.original.length;
    }
    const updated = Engine.applyOne(text, sug);
    setText(activeField, updated);
    bumpStat('correctionsAccepted', 1);
    debounceRecheck();
  }

  // Find the occurrence of `needle` in `text` whose start offset is closest
  // to `hint`. Prevents accepting a fix on the wrong repetition of a typo.
  function nearestOccurrence(text, needle, hint) {
    if (!needle) return -1;
    let best = -1, bestDist = Infinity, from = 0;
    for (;;) {
      const idx = text.indexOf(needle, from);
      if (idx < 0) break;
      const dist = Math.abs(idx - hint);
      if (dist < bestDist) { bestDist = dist; best = idx; }
      from = idx + 1;
    }
    return best;
  }

  function ignoreOne(i) {
    const sug = lastResults[i];
    if (!sug) return;
    SESSION_IGNORED.add(sug.ruleId + '::' + sug.original.toLowerCase());
    recheckActive();
  }

  function addToDictionary(i) {
    const sug = lastResults[i];
    if (!sug || !sug.original) return;
    if (window.TGDict && typeof window.TGDict.addUserWord === 'function') {
      window.TGDict.addUserWord(sug.original.toLowerCase());
    }
    // Also session-ignore so re-check immediately drops this card without
    // waiting for storage round-trip.
    SESSION_IGNORED.add(sug.ruleId + '::' + sug.original.toLowerCase());
    recheckActive();
  }

  function acceptAllSafe() {
    if (!activeField) return;
    // Auto-fix only high-confidence, non-warn-only items.
    const safe = lastResults.filter(s => s.confidence === 'high' && !s.warnOnly && s.severity === 'error');
    if (!safe.length) return;
    const text = getText(activeField);
    const updated = Engine.applyAll(text, safe);
    setText(activeField, updated);
    bumpStat('correctionsAccepted', safe.length);
    debounceRecheck();
  }

  function bumpStat(key, amount) {
    try { chrome.runtime.sendMessage({ type:'tg:incrementStat', key, amount }); } catch(e){}
  }

  // -------- overlay underlines (for textarea/input) --------
  function ensureOverlay() {
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.className = 'tg-overlay';
    overlay.setAttribute('data-tg-ignore', '1');
    mirror = document.createElement('div');
    mirror.className = 'tg-mirror';
    overlay.appendChild(mirror);
    document.documentElement.appendChild(overlay);
    return overlay;
  }

  function renderOverlay() {
    ensureOverlay();
    if (!activeField || (activeField.tagName !== 'TEXTAREA' && activeField.tagName !== 'INPUT')) {
      overlay.style.display = 'none';
      return;
    }
    if (lastResults.length === 0) { overlay.style.display = 'none'; return; }

    const r = activeField.getBoundingClientRect();
    if (r.width < 80 || r.height < 18) { overlay.style.display = 'none'; return; }
    overlay.style.display = 'block';

    const cs = window.getComputedStyle(activeField);
    const styleProps = [
      'fontFamily','fontSize','fontWeight','fontStyle','letterSpacing',
      'lineHeight','textAlign','textTransform','wordSpacing','tabSize',
      'paddingTop','paddingRight','paddingBottom','paddingLeft',
      'borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth',
      'boxSizing','whiteSpace','wordWrap','overflowWrap','direction'
    ];
    overlay.style.position = 'fixed';
    overlay.style.top = r.top + 'px';
    overlay.style.left = r.left + 'px';
    overlay.style.width = r.width + 'px';
    overlay.style.height = r.height + 'px';
    overlay.style.pointerEvents = 'none';
    overlay.style.overflow = 'hidden';

    const m = mirror;
    for (const p of styleProps) m.style[p] = cs[p];
    if (activeField.tagName === 'INPUT') {
      m.style.whiteSpace = 'pre';
      m.style.overflow = 'hidden';
    } else {
      m.style.whiteSpace = 'pre-wrap';
      m.style.wordWrap = 'break-word';
    }
    m.style.color = 'transparent';
    m.style.background = 'transparent';
    m.style.width = r.width + 'px';
    m.style.height = r.height + 'px';
    m.style.boxSizing = cs.boxSizing;
    m.style.margin = '0';
    m.scrollTop = activeField.scrollTop;
    m.scrollLeft = activeField.scrollLeft;
    m.style.transform = `translate(${-activeField.scrollLeft}px, ${-activeField.scrollTop}px)`;

    // Build HTML with marked spans
    const text = getText(activeField);
    const parts = [];
    let cursor = 0;
    lastResults.forEach((s, i) => {
      if (s.start > cursor) parts.push(escapeHtml(text.slice(cursor, s.start)));
      const cls = `tg-mark tg-mark-${s.category}` + (s.severity === 'error' ? ' tg-mark-err' : ' tg-mark-sugg');
      parts.push(`<span class="${cls}" data-i="${i}">${escapeHtml(text.slice(s.start, s.end))}</span>`);
      cursor = s.end;
    });
    if (cursor < text.length) parts.push(escapeHtml(text.slice(cursor)));
    m.innerHTML = parts.join('');
  }

  // Lightweight overlay follow-on-scroll: updates position + scroll offset
  // only, without re-escaping the text or rebuilding marked spans.
  function repositionOverlay() {
    if (!overlay || overlay.style.display === 'none' || !activeField) return;
    if (activeField.tagName !== 'TEXTAREA' && activeField.tagName !== 'INPUT') return;
    const r = activeField.getBoundingClientRect();
    overlay.style.top = r.top + 'px';
    overlay.style.left = r.left + 'px';
    overlay.style.width = r.width + 'px';
    overlay.style.height = r.height + 'px';
    if (mirror) {
      mirror.scrollTop = activeField.scrollTop;
      mirror.scrollLeft = activeField.scrollLeft;
      mirror.style.transform = `translate(${-activeField.scrollLeft}px, ${-activeField.scrollTop}px)`;
    }
  }

  function highlightOverlay(i, on) {
    if (!mirror) return;
    const el = mirror.querySelector(`[data-i="${i}"]`);
    if (el) el.classList.toggle('tg-mark-active', on);
  }

  // -------- focus / events --------
  function onFocusIn(e) {
    const t = e.target;
    if (!isEditable(t)) return;
    if (t.closest && t.closest('[data-tg-ignore]')) return;
    activeField = t;
    debounceRecheck();
  }
  function onFocusOut(e) {
    // keep widget visible briefly so user can click pill
    setTimeout(() => {
      const ae = document.activeElement;
      if (ae && (ae === widget || (panel && panel.contains(ae)) || (widget && widget.contains(ae)))) return;
      if (panel && panel.classList.contains('tg-open')) return;
      // if a different editable was focused, ignore
      if (ae && isEditable(ae) && ae !== activeField) return;
      // Nothing relevant is focused any more — hide the overlay + widget.
      activeField = null;
      lastResults = [];
      renderUI();
    }, 80);
  }
  function onInput(e) {
    if (e.target !== activeField) return;
    debounceRecheck();
  }
  function onScrollOrResize() {
    // Widget and panel are pinned to viewport corner — no need to reposition
    // on scroll. Only the overlay (textarea underlines) needs to follow scroll.
    // Reposition cheaply instead of rebuilding the mirror HTML, so scrolling a
    // very long textarea stays smooth.
    repositionOverlay();
  }
  function onViewportResize() {
    positionWidget();
    if (panel && panel.classList.contains('tg-open')) positionPanel();
    renderOverlay();
  }
  function onClickOutside(e) {
    if (!panel || !panel.classList.contains('tg-open')) return;
    if (panel.contains(e.target)) return;
    if (widget && widget.contains(e.target)) return;
    panel.classList.remove('tg-open');
  }

  document.addEventListener('focusin', onFocusIn, true);
  document.addEventListener('focusout', onFocusOut, true);
  document.addEventListener('input', onInput, true);
  document.addEventListener('keyup', (e) => { if (e.target === activeField) debounceRecheck(); }, true);
  window.addEventListener('scroll', onScrollOrResize, true);
  window.addEventListener('resize', onViewportResize);
  document.addEventListener('mousedown', onClickOutside, true);

  // -------- bootstrap --------
  loadSettings().then((s) => { SETTINGS = s; recheckActive(); });

  // The offline dictionary loads its big wordlist lazily. As soon as it's ready,
  // re-check the active field so any spelling errors that were silently held back
  // during warmup get surfaced immediately (no extra keystroke needed).
  if (window.TGDict && typeof window.TGDict.onReady === 'function') {
    window.TGDict.onReady(() => { if (activeField) recheckActive(); });
  }
})();
