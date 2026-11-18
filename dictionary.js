// TypoGrammar Write — offline dictionary spellcheck
//
// Strategy:
//  - Ship a comprehensive ~530k English word list (dwyl/english-words + SCOWL size-95, US + GB) as a separate text file
//    (dictionary-words.txt). Loaded lazily on first use via chrome.runtime.getURL,
//    so it never blocks page load and never loads on pages without editable fields.
//  - Until the big list is loaded, has() returns true for every word, so we never
//    flag real English as misspelled while we're warming up.
//  - A small frequency-curated "always-known" list is embedded so even before the
//    big list arrives, common words are recognized for morphology fallbacks.
//  - User-added words (from "Add to dictionary") are merged in and persist via
//    chrome.storage.local.userDictionary.
//
// Exposed as window.TGDict with .has(word), .check(text, opts), .suggest(word),
// .addUserWord(word), .removeUserWord(word), .ready (Promise).

(function (root) {
  'use strict';

  // Tiny baseline list — always available synchronously even before the big
  // wordlist is fetched. Kept short on purpose; the big list is the source of truth.
  const BASELINE = [
    "a","an","the","and","or","but","nor","so","yet","for","because","if","when","while",
    "as","of","to","in","on","at","by","with","from","into","onto","over","under","about",
    "is","am","are","was","were","be","been","being","do","does","did","done","doing",
    "have","has","had","having","will","would","shall","should","can","could","may","might",
    "must","i","me","my","mine","you","your","yours","he","him","his","she","her","hers",
    "it","its","we","us","our","ours","they","them","their","theirs","this","that","these",
    "those","there","here","then","than","not","no","yes","ok","okay","very","just","also",
    "too","still","again","ever","never","always","often","sometimes","one","two","three",
    "four","five","six","seven","eight","nine","ten","first","last","next","other","some",
    "any","all","most","more","less","many","much","few","several","each","every","both",
    "either","neither","good","bad","new","old","big","small","long","short","high","low",
    "right","wrong","true","false","real","same","different","easy","hard","fast","slow"
  ];

  const SET = new Set();        // big dictionary, lazily filled
  const USER_SET = new Set();   // user-added words
  const COMMON = new Set();     // BASELINE + common words for ranking suggestions
  for (const w of BASELINE) { SET.add(w); COMMON.add(w); }
  // Extra "very common" words used purely as tiebreakers when ranking suggestions
  // so we prefer "school" over "chol", "people" over "peole", etc.
  const COMMON_EXTRA = [
    "school","schools","people","person","place","places","time","times","year","years",
    "day","days","week","weeks","month","months","life","world","house","home","family",
    "friend","friends","child","children","man","men","woman","women","boy","girl",
    "thing","things","work","works","word","words","name","names","number","numbers",
    "book","books","story","stories","car","cars","city","cities","country","countries",
    "water","food","money","love","help","make","made","take","took","taken","give",
    "gave","given","know","knew","known","think","thought","find","found","want","wanted",
    "need","needed","like","liked","look","looked","come","came","go","goes","went","gone",
    "say","said","tell","told","ask","asked","feel","felt","try","tried","leave","left",
    "call","called","use","used","walk","walked","run","ran","read","write","wrote","write",
    "hear","heard","see","saw","seen","play","played","start","started","stop","stopped",
    "school","teacher","teachers","student","students","class","classes","learn","learned",
    "english","language","languages","computer","computers","phone","phones","internet",
    "today","tomorrow","yesterday","morning","evening","night","please","thanks","thank",
    "hello","because","before","after","again","always","never","sometimes","really",
    "every","everyone","everything","something","someone","anything","anyone","nothing",
    "nobody","another","together","without","through","around","between","behind",
    "important","beautiful","different","interesting","wonderful","possible","probably",
    "believe","believed","believes","belief","receive","received","receives","because",
    "definitely","experience","experiences","experienced","university","universities",
    "information","regardless","excited","exciting","excellent","government","business",
    "question","questions","problem","problems","answer","answers","example","examples",
    "though","through","thought","enough","should","would","could","about","which","there",
    "their","where","were","when","what","been","being","have","has","had","this","that",
    "with","from","they","them","then","than","some","come","came","very","much","many"
  ];
  for (const w of COMMON_EXTRA) COMMON.add(w);

  let bigLoaded = false;
  let bigLoadStarted = false;
  let readyResolve;
  const ready = new Promise((res) => { readyResolve = res; });
  const onReadyCbs = [];

  function onReady(cb) {
    if (typeof cb !== 'function') return;
    if (bigLoaded) { try { cb(); } catch (e) {} return; }
    onReadyCbs.push(cb);
  }

  // ---- big wordlist loader ----
  function startLoad() {
    if (bigLoadStarted) return;
    bigLoadStarted = true;

    // Try to fetch the bundled wordlist from the extension URL.
    let url = '';
    try { url = chrome.runtime.getURL('dictionary-words.txt'); } catch (e) {}
    if (!url) { readyResolve(); return; }

    fetch(url).then((r) => r.ok ? r.text() : '').then((txt) => {
      if (txt) {
        let i = 0, n = txt.length;
        while (i < n) {
          let j = i;
          while (j < n && txt.charCodeAt(j) !== 10 && txt.charCodeAt(j) !== 13) j++;
          if (j > i) SET.add(txt.slice(i, j));
          while (j < n && (txt.charCodeAt(j) === 10 || txt.charCodeAt(j) === 13)) j++;
          i = j;
        }
        bigLoaded = true;
      }
      readyResolve();
      // Notify any listeners (e.g. content script) so they can re-check now
      // that the full dictionary is available.
      for (const cb of onReadyCbs.splice(0)) { try { cb(); } catch (e) {} }
    }).catch(() => { readyResolve(); });
  }

  // ---- user dictionary loader (from chrome.storage.local) ----
  function loadUserDict() {
    try {
      chrome.storage.local.get('userDictionary', (data) => {
        const list = (data && data.userDictionary) || [];
        for (const w of list) if (typeof w === 'string') USER_SET.add(w.toLowerCase());
      });
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== 'local' || !changes.userDictionary) return;
        USER_SET.clear();
        const list = (changes.userDictionary.newValue) || [];
        for (const w of list) if (typeof w === 'string') USER_SET.add(w.toLowerCase());
      });
    } catch (e) {
      console.warn('[TypoGrammar] Failed to load user dictionary:', e);
    }
  }
  loadUserDict();

  function addUserWord(word) {
    if (!word) return;
    const w = String(word).toLowerCase();
    USER_SET.add(w);
    SUG_CACHE.clear();
    try {
      chrome.storage.local.get('userDictionary', (data) => {
        const arr = (data && Array.isArray(data.userDictionary)) ? data.userDictionary.slice() : [];
        if (!arr.includes(w)) arr.push(w);
        chrome.storage.local.set({ userDictionary: arr });
      });
    } catch (e) {}
  }
  function removeUserWord(word) {
    const w = String(word || '').toLowerCase();
    USER_SET.delete(w);
    SUG_CACHE.clear();
    try {
      chrome.storage.local.get('userDictionary', (data) => {
        const arr = ((data && Array.isArray(data.userDictionary)) ? data.userDictionary : []).filter(x => x !== w);
        chrome.storage.local.set({ userDictionary: arr });
      });
    } catch (e) {}
  }

  // ---- core dictionary logic ----
  function has(word) {
    if (!word) return true;
    const w = word.toLowerCase();
    if (USER_SET.has(w)) return true;
    if (SET.has(w)) return true;
    // While the big list is still loading, never flag anything.
    if (!bigLoaded) return true;
    return hasMorph(w);
  }

  // Morphology fallback (covers rare forms not in the list).
  function hasMorph(w) {
    if (w.length < 4) return false;
    const tries = new Set();
    const add = (s) => { if (s && s.length >= 2) tries.add(s); };
    if (w.endsWith("'s")) add(w.slice(0, -2));
    if (w.endsWith('s')) {
      add(w.slice(0, -1));
      if (w.endsWith('es')) {
        add(w.slice(0, -2));
        if (w.endsWith('ies')) add(w.slice(0, -3) + 'y');
      }
    }
    if (w.endsWith('ed')) {
      add(w.slice(0, -2));
      add(w.slice(0, -1));
      if (w.endsWith('ied')) add(w.slice(0, -3) + 'y');
      if (w.length >= 5 && w[w.length - 3] === w[w.length - 4]) add(w.slice(0, -3));
    }
    if (w.endsWith('ing')) {
      add(w.slice(0, -3));
      add(w.slice(0, -3) + 'e');
      if (w.length >= 6 && w[w.length - 4] === w[w.length - 5]) add(w.slice(0, -4));
    }
    if (w.endsWith('ly')) { add(w.slice(0, -2)); add(w.slice(0, -2) + 'e'); }
    if (w.endsWith('ily')) add(w.slice(0, -3) + 'y');
    if (w.endsWith('ness')) add(w.slice(0, -4));
    if (w.endsWith('less')) add(w.slice(0, -4));
    if (w.endsWith('ful')) add(w.slice(0, -3));
    for (const t of tries) if (USER_SET.has(t) || SET.has(t)) return true;
    return false;
  }

  // Damerau-Levenshtein distance, capped at maxDist.
  // Counts adjacent transpositions (e.g. "yaer" <-> "year") as a single edit,
  // which matches how people actually mistype.
  function lev(a, b, maxDist) {
    if (a === b) return 0;
    const al = a.length, bl = b.length;
    if (Math.abs(al - bl) > maxDist) return maxDist + 1;
    if (!al) return bl; if (!bl) return al;
    // Need rows i-2, i-1, i for transposition check.
    let prev2 = null;
    let prev = new Array(bl + 1);
    let curr = new Array(bl + 1);
    for (let j = 0; j <= bl; j++) prev[j] = j;
    for (let i = 1; i <= al; i++) {
      curr[0] = i;
      let rowMin = curr[0];
      for (let j = 1; j <= bl; j++) {
        const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
        let v = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
        if (
          i > 1 && j > 1 && prev2 &&
          a.charCodeAt(i - 1) === b.charCodeAt(j - 2) &&
          a.charCodeAt(i - 2) === b.charCodeAt(j - 1)
        ) {
          v = Math.min(v, prev2[j - 2] + 1);
        }
        curr[j] = v;
        if (v < rowMin) rowMin = v;
      }
      if (rowMin > maxDist) return maxDist + 1;
      prev2 = prev;
      prev = curr;
      curr = new Array(bl + 1);
    }
    return prev[bl];
  }

  // Suggest closest word. Uses prefix-letter pre-filter for speed on the big set,
  // then ranks candidates by a composite score so common words and same-first-letter
  // matches are preferred over odd 1-edit deletions of leading letters
  // (e.g. "schol" -> "school", not "chol").
  // Memoize suggestions: while typing, the same unknown words get re-checked on
  // every keystroke pause — scanning the 530k-word set again for each would cost
  // tens of ms per word. Cleared when the user dictionary changes.
  const SUG_CACHE = new Map();
  const SUG_CACHE_MAX = 500;

  function suggest(word, maxDist) {
    maxDist = maxDist || 2;
    word = word.toLowerCase();
    if (USER_SET.has(word) || SET.has(word)) return null;
    if (SUG_CACHE.has(word)) return SUG_CACHE.get(word);
    const wL = word.length;
    const firstA = word.charCodeAt(0);
    const firstB = wL > 1 ? word.charCodeAt(1) : -1;

    // Score: lower is better.
    //   distance * 100  (primary)
    //   + 30 if first letter doesn't match (penalize beheaded words)
    //   + 15 if length is shorter than the typo (people add letters, rarely delete one whole)
    //   + |lenDiff| * 4
    //   - 8 if candidate is in COMMON (frequency hint)
    let best = null, bestScore = Infinity, bestD = maxDist + 1;

    const visit = (cand) => {
      if (Math.abs(cand.length - wL) > maxDist) return;
      const c0 = cand.charCodeAt(0);
      // Prefilter: same first letter, OR transposition (cand[1] === firstA),
      // OR same second letter (cand[0] === firstB) for single missing-first-char typos.
      if (c0 !== firstA && cand.charCodeAt(1) !== firstA && c0 !== firstB) return;
      const d = lev(word, cand, maxDist);
      if (d > maxDist) return;
      let score = d * 100;
      if (c0 !== firstA) score += 30;
      if (cand.length < wL) score += 15;
      score += Math.abs(cand.length - wL) * 4;
      if (COMMON.has(cand)) score -= 8;
      if (USER_SET.has(cand)) score -= 12;
      if (score < bestScore) { bestScore = score; best = cand; bestD = d; }
    };

    for (const cand of USER_SET) visit(cand);
    for (const cand of SET) visit(cand);
    const result = best && bestD <= maxDist ? best : null;
    if (SUG_CACHE.size >= SUG_CACHE_MAX) SUG_CACHE.clear();
    SUG_CACHE.set(word, result);
    return result;
  }

  // Skip patterns: URLs, emails, hashtags, mentions, anything containing a digit.
  const SKIP_RE = /(https?:\/\/\S+|www\.\S+|\S+@\S+\.\S+|#\w+|@\w+|\b\w*\d\w*\b)/gi;

  // English contractions are correctly-spelled words; never flag them.
  const CONTRACTIONS = new Set([
    "don't","doesn't","didn't","isn't","aren't","wasn't","weren't",
    "haven't","hasn't","hadn't","won't","wouldn't","shouldn't","couldn't",
    "can't","cannot","mustn't","mightn't","shan't","needn't","daren't",
    "i'm","i've","i'd","i'll",
    "you're","you've","you'd","you'll",
    "he's","he'd","he'll",
    "she's","she'd","she'll",
    "it's","it'd","it'll",
    "we're","we've","we'd","we'll",
    "they're","they've","they'd","they'll",
    "that's","that'd","that'll",
    "there's","there'd","there'll","there're",
    "here's",
    "what's","what'd","what'll","what're","what've",
    "where's","where'd","where'll",
    "when's","when'd",
    "who's","who'd","who'll","who've",
    "why's","why'd",
    "how's","how'd","how'll",
    "let's","o'clock","y'all","ma'am",
    "ain't","gonna","wanna","gotta","kinda","sorta"
  ]);

  function check(text, opts) {
    if (!text) return [];
    // Kick off lazy load on first real use.
    if (!bigLoadStarted) startLoad();
    // Don't produce spelling errors until the big dictionary is loaded.
    // This is the most important behavior: no false positives during warm-up.
    if (!bigLoaded) return [];

    opts = opts || {};
    const ignored = opts.ignored || new Set();
    const masked = text.replace(SKIP_RE, (m) => ' '.repeat(m.length));
    const re = /\b([A-Za-z][a-zA-Z']{2,})\b/g;
    const out = [];
    let m, safety = 0;
    while ((m = re.exec(masked)) !== null && safety++ < 2000) {
      const word = m[1];
      const start = m.index;

      // Stricter proper-noun / acronym filter: never flag anything with any
      // uppercase letter that isn't at the start of a sentence. This eliminates
      // the bulk of false-positives on names, products, brands, code, etc.
      const isStartOfSentence = start === 0 || /[.!?]\s+$/.test(text.slice(0, start));
      const hasUpper = /[A-Z]/.test(word);
      const hasInnerUpper = /[A-Z]/.test(word.slice(1));
      if (hasInnerUpper) continue;                 // CamelCase, ALLCAPS, iPhone, etc.
      if (hasUpper && !isStartOfSentence) continue; // mid-sentence Capitalized -> proper noun
      if (word.length < 4) continue;               // skip very short words

      // Skip obvious code-ish tokens: contains apostrophe + something weird, or repeated chars
      if (/(.)\1{3,}/.test(word)) continue;        // "yessssss"

      const lower = word.toLowerCase();
      // Standard English contractions are valid words — never flag them.
      if (CONTRACTIONS.has(lower)) continue;
      // Also accept any apostrophe word whose base (before the apostrophe) is in the
      // dictionary, e.g. possessives like "sara's", "teacher's", "john's".
      if (word.indexOf("'") !== -1) {
        const base = lower.split("'")[0];
        if (base.length >= 2 && (USER_SET.has(base) || SET.has(base) || hasMorph(base))) continue;
      }
      if (USER_SET.has(lower)) continue;
      if (SET.has(lower)) continue;
      if (hasMorph(lower)) continue;
      if (ignored.has(lower)) continue;

      // Need a real suggestion to be confident; otherwise stay silent.
      const sug = suggest(lower, 2);
      if (!sug || sug === lower) continue;

      let suggestion = sug;
      if (/^[A-Z]/.test(word)) suggestion = sug[0].toUpperCase() + sug.slice(1);

      out.push({
        ruleId: 'dict-spell',
        category: 'spelling',
        severity: 'error',
        confidence: 'medium',         // downgraded from 'high' to be more humble
        start,
        end: start + word.length,
        original: word,
        suggestion,
        short: 'Spelling',
        message: `"${word}" → "${suggestion}"`,
        explain: `"${word}" doesn't look right. Did you mean "${suggestion}"? You can ignore it or add the word to your personal dictionary.`,
        canAddToDict: true,
        source: 'dict'
      });
    }
    return out;
  }

  root.TGDict = {
    has, check, suggest,
    addUserWord, removeUserWord,
    ready, onReady,
    get loaded() { return bigLoaded; },
    _size: SET.size
  };

})(typeof window !== 'undefined' ? window : globalThis);
