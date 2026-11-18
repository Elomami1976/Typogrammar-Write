// TypoGrammar Write — background service worker
// Default settings + optional cloud grammar check via LanguageTool API.

const DEFAULTS = {
  enabled: true,
  mode: 'basic',
  variety: 'us',
  showExplanations: true,
  learnerMode: true,
  ieltsTips: false,
  categories: { grammar: true, spelling: true, style: true, learner: true },
  ignored: [],
  stats: { mistakesFound: 0, correctionsAccepted: 0, wordsChecked: 0 },

  // Offline dictionary spellcheck (in-browser word list)
  offlineDictionary: true,

  // Optional cloud grammar check via LanguageTool — OFF by default
  // When enabled, your text is sent over HTTPS to the chosen endpoint.
  cloudCheck: false,
  cloudEndpoint: 'https://api.languagetool.org/v2/check',
  cloudLanguage: 'en-US'
};

chrome.runtime.onInstalled.addListener(async () => {
  const cur = await chrome.storage.local.get(null);
  const merged = { ...DEFAULTS, ...cur };
  for (const k of Object.keys(DEFAULTS)) {
    if (!(k in cur)) merged[k] = DEFAULTS[k];
  }
  await chrome.storage.local.set(merged);
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || !msg.type) return;
  // Only accept messages originating from this extension's own contexts.
  if (sender && sender.id && sender.id !== chrome.runtime.id) return;

  if (msg.type === 'tg:openOptions') {
    chrome.runtime.openOptionsPage();
    return;
  }

  if (msg.type === 'tg:incrementStat') {
    chrome.storage.local.get('stats').then(({ stats }) => {
      const s = stats || { mistakesFound: 0, correctionsAccepted: 0, wordsChecked: 0 };
      s[msg.key] = (s[msg.key] || 0) + (msg.amount || 1);
      chrome.storage.local.set({ stats: s });
      sendResponse({ ok: true, stats: s });
    });
    return true;
  }

  if (msg.type === 'tg:cloudCheck') {
    cloudCheck(msg.text, msg.endpoint, msg.language)
      .then((matches) => sendResponse({ ok: true, matches }))
      .catch((err) => sendResponse({ ok: false, error: String(err && err.message || err) }));
    return true;
  }
});

// Simple client-side rate limiter for the LanguageTool free tier (~5 req/min).
// Serializes calls and spaces them so continuous typing can't exceed the quota.
const LT_MIN_INTERVAL_MS = 13000; // ~4.6 requests/min, safely under the 5/min cap
let ltLastRun = 0;
let ltChain = Promise.resolve();
function ltRateLimiter() {
  ltChain = ltChain.then(() => {
    const wait = Math.max(0, ltLastRun + LT_MIN_INTERVAL_MS - Date.now());
    return new Promise((resolve) => setTimeout(() => {
      ltLastRun = Date.now();
      resolve();
    }, wait));
  });
  return ltChain;
}

async function cloudCheck(text, endpoint, language) {
  if (!text || !text.trim()) return [];
  if (text.length > 500000) text = text.slice(0, 500000);
  endpoint = endpoint || 'https://api.languagetool.org/v2/check';
  language = language || 'en-US';

  // Rate limit to respect the LanguageTool free tier (~5 requests/min).
  await ltRateLimiter();

  const body = new URLSearchParams();
  body.set('text', text);
  body.set('language', language);
  body.set('enabledOnly', 'false');

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString()
  });
  if (!res.ok) throw new Error(`Cloud check failed: HTTP ${res.status}`);
  const data = await res.json();
  return (data.matches || []).map(toSuggestion).filter(Boolean);
}

function toSuggestion(m) {
  const ctx = m.context || {};
  const original = ctx.text ? ctx.text.substr(ctx.offset, ctx.length) : '';
  if (!original) return null;
  const replacement = (m.replacements && m.replacements[0] && m.replacements[0].value) || '';
  const cat = mapCategory(m.rule && m.rule.category && m.rule.category.id);
  return {
    ruleId: 'lt:' + (m.rule && m.rule.id || 'unknown'),
    category: cat,
    severity: cat === 'style' ? 'suggestion' : 'error',
    start: m.offset,
    end: m.offset + m.length,
    original,
    suggestion: replacement || original,
    short: (m.shortMessage || m.message || 'LanguageTool').slice(0, 60),
    message: m.shortMessage || m.message || 'LanguageTool suggestion',
    explain: (m.message || '') + (m.replacements && m.replacements.length > 1
      ? '  Other options: ' + m.replacements.slice(1, 4).map(r => r.value).join(', ')
      : ''),
    source: 'cloud'
  };
}

function mapCategory(id) {
  if (!id) return 'grammar';
  const s = String(id).toLowerCase();
  if (s.includes('typo') || s.includes('spell')) return 'spelling';
  if (s.includes('style') || s.includes('redundancy') || s.includes('plain')) return 'style';
  if (s.includes('grammar') || s.includes('agreement') || s.includes('punct') || s.includes('case')) return 'grammar';
  return 'learner';
}
