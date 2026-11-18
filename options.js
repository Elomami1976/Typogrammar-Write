// TypoGrammar Write — options page
const DEFAULTS = {
  enabled: true,
  mode: 'basic',
  theme: 'auto',
  variety: 'us',
  showExplanations: true,
  learnerMode: true,
  ieltsTips: false,
  categories: { grammar: true, spelling: true, style: true, learner: true },
  ignored: [],
  stats: { mistakesFound: 0, correctionsAccepted: 0, wordsChecked: 0 },
  offlineDictionary: true,
  cloudCheck: false,
  cloudEndpoint: 'https://api.languagetool.org/v2/check',
  cloudLanguage: 'en-US'
};
const $ = (s) => document.querySelector(s);

// theme: 'auto' follows the OS; 'light'/'dark' force it
function applyTheme(theme) {
  const dark = theme === 'dark' ||
    (theme !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}

function flash() {
  const t = $('#saved'); t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 1100);
}

async function load() {
  const d = { ...DEFAULTS, ...(await chrome.storage.local.get(null)) };
  const cats = { ...DEFAULTS.categories, ...(d.categories || {}) };
  $('#enabled').checked = d.enabled !== false;
  $('#variety').value = d.variety;
  $('#showExplanations').checked = !!d.showExplanations;
  $('#learnerMode').checked = !!d.learnerMode;
  $('#ieltsTips').checked = !!d.ieltsTips;
  document.querySelectorAll('#mode span').forEach(s => s.classList.toggle('on', s.dataset.v === d.mode));
  applyTheme(d.theme || 'auto');
  document.querySelectorAll('#theme span').forEach(s => s.classList.toggle('on', s.dataset.v === (d.theme || 'auto')));

  // version — always matches the manifest
  const v = 'v' + chrome.runtime.getManifest().version;
  for (const id of ['version', 'version2']) {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  }
  document.querySelectorAll('input[data-cat]').forEach(cb => { cb.checked = cats[cb.dataset.cat] !== false; });

  // engines
  $('#offlineDictionary').checked = d.offlineDictionary !== false;
  $('#cloudCheck').checked = !!d.cloudCheck;
  $('#cloudEndpoint').value = d.cloudEndpoint || DEFAULTS.cloudEndpoint;
  $('#cloudLanguage').value = d.cloudLanguage || DEFAULTS.cloudLanguage;
  reflectCloudUI(!!d.cloudCheck);

  renderUserDict(d.userDictionary || []);
}

function reflectCloudUI(on) {
  $('#cloud-settings').style.display = on ? 'flex' : 'none';
  const badge = document.getElementById('mode-badge');
  if (badge) {
    if (on) {
      badge.textContent = '● Cloud + Offline';
      badge.style.background = 'rgba(245,158,11,.14)';
      badge.style.color = '#B45309';
    } else {
      badge.textContent = '● 100% Offline';
      badge.style.background = 'rgba(16,185,129,.12)';
      badge.style.color = 'var(--success)';
    }
  }
  const lead = document.getElementById('privacy-lead');
  const list = document.getElementById('privacy-list');
  if (on && lead && list) {
    lead.innerHTML = '<b style="color:var(--danger)">Cloud check is enabled.</b> Your text is sent to a remote LanguageTool server every time you stop typing.';
    list.innerHTML = `
      <li>Regex grammar &amp; offline dictionary still run locally.</li>
      <li>Your typed text is sent over HTTPS to the configured endpoint.</li>
      <li>No accounts, no tracking, no analytics from this extension.</li>
      <li>Disable Cloud grammar above to return to 100% offline mode.</li>`;
  } else if (lead && list) {
    lead.textContent = 'TypoGrammar Write is built privacy-first.';
    list.innerHTML = `
      <li>All checks run <b>locally</b> on your device.</li>
      <li>No text is ever sent to any server.</li>
      <li>No accounts, no tracking, no analytics.</li>
      <li>Your settings are stored only on this browser.</li>`;
  }
}

async function patch(p) {
  const cur = await chrome.storage.local.get(null);
  await chrome.storage.local.set({ ...cur, ...p });
  flash();
}

function bind() {
  $('#enabled').addEventListener('change', e => patch({ enabled: e.target.checked }));
  $('#variety').addEventListener('change', e => patch({ variety: e.target.value }));
  $('#showExplanations').addEventListener('change', e => patch({ showExplanations: e.target.checked }));
  $('#learnerMode').addEventListener('change', e => patch({ learnerMode: e.target.checked }));
  $('#ieltsTips').addEventListener('change', e => patch({ ieltsTips: e.target.checked }));

  document.querySelectorAll('#mode span').forEach(s => {
    s.addEventListener('click', () => {
      document.querySelectorAll('#mode span').forEach(x => x.classList.remove('on'));
      s.classList.add('on');
      patch({ mode: s.dataset.v });
    });
  });

  document.querySelectorAll('#theme span').forEach(s => {
    s.addEventListener('click', () => {
      document.querySelectorAll('#theme span').forEach(x => x.classList.remove('on'));
      s.classList.add('on');
      applyTheme(s.dataset.v);
      patch({ theme: s.dataset.v });
    });
  });

  document.querySelectorAll('input[data-cat]').forEach(cb => {
    cb.addEventListener('change', async () => {
      const cur = await chrome.storage.local.get('categories');
      const cats = { ...DEFAULTS.categories, ...(cur.categories || {}) };
      cats[cb.dataset.cat] = cb.checked;
      patch({ categories: cats });
    });
  });

  $('#reset-stats').addEventListener('click', async () => {
    await patch({ stats: { mistakesFound: 0, correctionsAccepted: 0, wordsChecked: 0 } });
  });
  $('#reset-all').addEventListener('click', async () => {
    if (!confirm('Restore all settings to defaults?')) return;
    await chrome.storage.local.clear();
    await chrome.storage.local.set(DEFAULTS);
    load();
    flash();
  });

  // engines
  $('#offlineDictionary').addEventListener('change', e => patch({ offlineDictionary: e.target.checked }));

  $('#cloudCheck').addEventListener('change', async (e) => {
    const wantOn = e.target.checked;
    if (wantOn) {
      // request the host permission so fetch works without breaking the offline manifest
      const granted = await new Promise((resolve) => {
        try {
          chrome.permissions.request(
            { origins: ['https://api.languagetool.org/*'] },
            (g) => resolve(!!g)
          );
        } catch (err) { resolve(false); }
      });
      if (!granted) {
        e.target.checked = false;
        const status = $('#cloud-status');
        if (status) status.textContent = 'Permission denied. Cloud check stays off.';
        return;
      }
    }
    reflectCloudUI(wantOn);
    await patch({ cloudCheck: wantOn });
    if (wantOn) testCloudConnection();
  });

  $('#cloudEndpoint').addEventListener('change', e => {
    patch({ cloudEndpoint: e.target.value.trim() || DEFAULTS.cloudEndpoint });
    testCloudConnection();
  });
  $('#cloudLanguage').addEventListener('change', e => patch({ cloudLanguage: e.target.value }));

  // user dictionary
  $('#dict-add').addEventListener('click', () => addDictWord());
  $('#dict-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); addDictWord(); }
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.userDictionary) {
      renderUserDict(changes.userDictionary.newValue || []);
    }
  });
}

function renderUserDict(list) {
  const wrap = document.getElementById('dict-list');
  const count = document.getElementById('dict-count');
  if (!wrap || !count) return;
  const safe = (Array.isArray(list) ? list : []).filter(Boolean).map(String);
  if (!safe.length) {
    wrap.innerHTML = '<small style="color:var(--muted)">No words yet. Words you add via the “+ Dictionary” button while writing will appear here.</small>';
    count.textContent = '';
    return;
  }
  wrap.innerHTML = safe.map(w => `<span class="chip">${escapeHtml(w)}<button data-w="${escapeAttr(w)}" title="Remove">×</button></span>`).join('');
  count.textContent = `${safe.length} word${safe.length === 1 ? '' : 's'} in your personal dictionary.`;
  wrap.querySelectorAll('.chip button').forEach(b => {
    b.addEventListener('click', async () => {
      const w = b.dataset.w;
      const cur = await chrome.storage.local.get('userDictionary');
      const arr = (Array.isArray(cur.userDictionary) ? cur.userDictionary : []).filter(x => x !== w);
      await chrome.storage.local.set({ userDictionary: arr });
      flash();
    });
  });
}

async function addDictWord() {
  const input = document.getElementById('dict-input');
  if (!input) return;
  const raw = (input.value || '').trim().toLowerCase();
  if (!raw) return;
  // Only allow real word characters; reject obvious junk.
  if (!/^[a-z][a-z'\-]{0,30}$/.test(raw)) {
    input.style.borderColor = 'var(--danger)';
    setTimeout(() => { input.style.borderColor = ''; }, 800);
    return;
  }
  const cur = await chrome.storage.local.get('userDictionary');
  const arr = Array.isArray(cur.userDictionary) ? cur.userDictionary.slice() : [];
  if (!arr.includes(raw)) arr.push(raw);
  arr.sort();
  await chrome.storage.local.set({ userDictionary: arr });
  input.value = '';
  flash();
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function escapeAttr(s) { return escapeHtml(s); }

async function testCloudConnection() {
  const status = $('#cloud-status');
  if (!status) return;
  status.textContent = 'Testing connection…';
  try {
    const ep = $('#cloudEndpoint').value.trim() || DEFAULTS.cloudEndpoint;
    const body = new URLSearchParams();
    body.set('text', 'This are a test.');
    body.set('language', 'en-US');
    const res = await fetch(ep, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString()
    });
    if (!res.ok) { status.textContent = `✗ HTTP ${res.status} — check the endpoint URL.`; return; }
    const data = await res.json();
    status.style.color = 'var(--success)';
    status.textContent = `✓ Connected. ${(data.matches || []).length} match(es) on the test sentence.`;
    setTimeout(() => { status.style.color = 'var(--muted)'; }, 3000);
  } catch (err) {
    status.style.color = 'var(--danger)';
    status.textContent = `✗ ${err.message || err}`;
  }
}

document.addEventListener('DOMContentLoaded', () => { load(); bind(); });
