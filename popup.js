// TypoGrammar Write — popup script
const get = (id) => document.getElementById(id);

// theme: 'auto' follows the OS; 'light'/'dark' force it
function applyTheme(theme) {
  const dark = theme === 'dark' ||
    (theme !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}

async function load() {
  const data = await chrome.storage.local.get(null);
  const cats = data.categories || {};
  get('enabled').checked = data.enabled !== false;
  get('variety').value = data.variety || 'us';
  get('showExplanations').checked = data.showExplanations !== false;
  get('learnerMode').checked = data.learnerMode !== false;
  get('ieltsTips').checked = !!data.ieltsTips;

  document.querySelectorAll('.seg[data-key="mode"] span').forEach(s => {
    s.classList.toggle('on', s.dataset.v === (data.mode || 'basic'));
  });

  applyTheme(data.theme || 'auto');
  document.querySelectorAll('.seg[data-key="theme"] span').forEach(s => {
    s.classList.toggle('on', s.dataset.v === (data.theme || 'auto'));
  });

  document.querySelectorAll('input[data-cat]').forEach(cb => {
    cb.checked = cats[cb.dataset.cat] !== false;
  });

  const stats = data.stats || {};
  get('stat-mistakes').textContent = stats.mistakesFound || 0;
  get('stat-fixes').textContent = stats.correctionsAccepted || 0;
  get('stat-words').textContent = stats.wordsChecked || 0;

  // footer version — always matches the manifest, never goes stale
  const ver = document.getElementById('version');
  if (ver) ver.textContent = 'v' + chrome.runtime.getManifest().version;

  // mode badge: 100% offline vs cloud
  const badge = document.getElementById('mode-badge');
  if (badge) {
    if (data.cloudCheck) {
      badge.textContent = '● Cloud + Offline';
      badge.style.background = 'rgba(245,158,11,.18)';
      badge.style.color = '#B45309';
    } else {
      badge.textContent = '● 100% Offline';
    }
  }
}

async function save(patch) {
  const cur = await chrome.storage.local.get(null);
  await chrome.storage.local.set({ ...cur, ...patch });
}

function bind() {
  get('enabled').addEventListener('change', e => save({ enabled: e.target.checked }));
  get('variety').addEventListener('change', e => save({ variety: e.target.value }));
  get('showExplanations').addEventListener('change', e => save({ showExplanations: e.target.checked }));
  get('learnerMode').addEventListener('change', e => save({ learnerMode: e.target.checked }));
  get('ieltsTips').addEventListener('change', e => save({ ieltsTips: e.target.checked }));

  document.querySelectorAll('.seg[data-key="mode"] span').forEach(s => {
    s.addEventListener('click', () => {
      document.querySelectorAll('.seg[data-key="mode"] span').forEach(x => x.classList.remove('on'));
      s.classList.add('on');
      save({ mode: s.dataset.v });
    });
  });

  document.querySelectorAll('.seg[data-key="theme"] span').forEach(s => {
    s.addEventListener('click', () => {
      document.querySelectorAll('.seg[data-key="theme"] span').forEach(x => x.classList.remove('on'));
      s.classList.add('on');
      applyTheme(s.dataset.v);
      save({ theme: s.dataset.v });
    });
  });

  document.querySelectorAll('input[data-cat]').forEach(cb => {
    cb.addEventListener('change', async () => {
      const cur = await chrome.storage.local.get('categories');
      const cats = cur.categories || { grammar:true, spelling:true, style:true, learner:true };
      cats[cb.dataset.cat] = cb.checked;
      await save({ categories: cats });
    });
  });

  get('open-options').addEventListener('click', () => chrome.runtime.openOptionsPage());
  get('reset-stats').addEventListener('click', async () => {
    await save({ stats: { mistakesFound: 0, correctionsAccepted: 0, wordsChecked: 0 } });
    load();
  });
}

document.addEventListener('DOMContentLoaded', () => { load(); bind(); });
