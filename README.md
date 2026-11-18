# TypoGrammar Write

<div align="center">

[![Chrome Web Store](https://img.shields.io/badge/Chrome%20Web%20Store-Install-blue?logo=googlechrome)](https://chromewebstore.google.com/detail/typogrammar-write/efdcbgkkccmclmfifkhpkampenagicki)
![Version](https://img.shields.io/badge/version-1.5.0-blue)
![Manifest](https://img.shields.io/badge/manifest-v3-brightgreen)
![License](https://img.shields.io/badge/license-MIT-green)
![Privacy](https://img.shields.io/badge/privacy-100%25%20offline-success)
![Chrome](https://img.shields.io/badge/Chrome-100%2B-orange)

**A privacy-first, offline writing assistant for English learners — right in your browser.**

*Inspired by Grammarly, built for simplicity, speed, and complete privacy.*

</div>

---

## What is TypoGrammar Write?

TypoGrammar Write is a **Chrome browser extension** that checks your grammar, spelling, and writing style as you type — on any website, in any text field. It is designed especially for English learners (IELTS / TOEFL level) and anyone who wants instant, distraction-free writing feedback without creating an account or sending their text to a server.

> **Your text never leaves your device.** All checks run locally in your browser.

---

## Screenshots

<div align="center">

| Toolbar Popup | Settings Page |
|:---:|:---:|
| ![Popup](screenshots/popup.png) | ![Options](screenshots/options.png) |
| Quick stats, toggles & category controls | Full settings — mode, variety, engines & privacy |

</div>

---

## Features

### Core Checking Engine
- **150+ built-in offline grammar rules** covering the most common mistakes made by English learners
- **Smart spelling engine** with Damerau–Levenshtein distance (catches adjacent-letter typos like `yaer` → `year`) and frequency-ranked suggestions
- **Contraction-aware** — won't falsely flag `doesn't`, `wouldn't`, `you're`, etc.
- Real-time underlines on `<textarea>` and `<input>` fields across all websites
- Floating **T** pill badge pinned to the viewport corner with live issue count
- Side panel with suggestions, explanations, and one-click fixes
- **Add to dictionary** button for names, brands, and technical terms

### Rule Categories
| Category | Examples |
|----------|---------|
| **Grammar** | Subject–verb agreement (`we has` → `we have`, `he have` → `he has`) |
| **Verb Tense** | `I was study` → `I was studying`, `yesterday I go` → `yesterday I went`, `had buyed` → `had bought`, `if I will have` → `if I have`, `she has visit` → `she has visited` |
| **Modals** | `I will helps` → `I will help`, `could not went` → `could not go`, `I would brought` → `I would have brought` |
| **Articles** | `a apple` → `an apple`, `a hour` → `an hour` |
| **Learner Mistakes** | `capable to` → `capable of`, `discuss about` → `discuss`, `married with` → `married to`, `I use to play` → `I used to play` |
| **Uncountable Nouns** | `informations`, `advices`, `furnitures`, `knowledges` |
| **Spelling** | Offline dictionary with **530,000+ English words (US + British)** plus your own personal dictionary |
| **Capitalization** | First letter of every sentence, days/months, pronoun `i` → `I` |
| **Style** | `due to the fact that` → `because`, double spaces, `very very`, weak academic openers |

### Writing Statistics
- **Grammar score** — overall writing quality percentage
- **Readability level** — CEFR-mapped (A1 – C2)
- **Word count** — live tracking
- Lifetime stats: mistakes found, corrections accepted, words checked

### Settings & Modes
- **Basic / Advanced** mode toggle
- **US / UK** English variety
- Per-category toggles (Grammar, Spelling, Style, Learner)
- Optional IELTS / TOEFL tips
- Optional cloud check via [LanguageTool API](https://languagetool.org/) (opt-in, disabled by default)

---

## Installation

### From the Chrome Web Store (Recommended)

**[Install TypoGrammar Write on the Chrome Web Store](https://chromewebstore.google.com/detail/typogrammar-write/efdcbgkkccmclmfifkhpkampenagicki)**

1. Click the link above and hit **Add to Chrome**.
2. Confirm the permissions prompt.
3. The **T** icon appears in your toolbar — click the puzzle piece and pin it for easy access.

### Developer / Unpacked Install

1. [Download or clone](https://github.com/Elomami1976/Typogrammar-Write) this repository.
2. Open Chrome and navigate to `chrome://extensions`.
3. Toggle **Developer mode** on (top-right corner).
4. Click **Load unpacked**.
5. Select the folder containing `manifest.json` (`TypoGrammar Write`).
6. The **T** icon appears in your toolbar — click the puzzle piece and pin it for easy access.

---

## How to Use

1. Click into any text field on any website (Gmail, social media, forms, etc.).
2. A floating **T** pill appears at the bottom-right of the field showing issue count.
3. Click the pill to open the suggestion panel.
4. For each issue you can:
   - **Accept** — apply the suggested fix
   - **Ignore** — dismiss for this session
   - **Accept all safe fixes** — fix all high-confidence grammar and spelling errors at once
5. Click the **T toolbar icon** for quick settings or choose **All settings** for the full options page.

---

## Project Structure

```
TypoGrammar Write/
├── manifest.json       # Chrome MV3 manifest
├── background.js       # Service worker — defaults & lifetime stats
├── rules.js            # Offline grammar engine and all rule definitions
├── content.js          # In-page widget, suggestion panel, underline overlay
├── content.css         # Styles for the in-page UI
├── popup.html          # Toolbar popup markup
├── popup.js            # Toolbar popup logic
├── popup.css           # Toolbar popup styles
├── options.html        # Full settings page markup
├── options.js          # Full settings page logic
├── dictionary.js       # Offline spelling dictionary
└── mockup.html         # UI design reference (not loaded by extension)
```

---

## Privacy

| What | Status |
|------|--------|
| Text sent to external servers | **Never** (unless you opt-in to cloud check) |
| User accounts required | **No** |
| Tracking / analytics | **None** |
| Permissions | `storage` only |
| Network calls | **Zero** by default |

The manifest declares only the `storage` permission. No `host_permissions` for external domains are requested in offline mode. All rule evaluation, scoring, and corrections happen synchronously inside your browser.

**Optional cloud mode**: If you enable *Cloud Check* in settings, your text is sent to the [LanguageTool public API](https://languagetool.org/) for deeper analysis. This is clearly flagged in the UI with an amber "Cloud + Offline" badge and full disclosure in the settings page.

---

## Browser Compatibility

| Browser | Support |
|---------|---------|
| Chrome 100+ | ✅ Full support |
| Edge (Chromium) | ✅ Should work |
| Firefox | ❌ Not supported (MV3 differences) |
| Safari | ❌ Not supported |

---

## Roadmap

- [x] Publish to Chrome Web Store — [available now](https://chromewebstore.google.com/detail/typogrammar-write/efdcbgkkccmclmfifkhpkampenagicki)
- [x] 530k-word offline dictionary with smart suggestions
- [x] Custom personal word list (Add to dictionary button + options page)
- [x] Verb tense & modal rules (past continuous, present perfect, conditionals, irregular past participles)
- [ ] More grammar rules (passive voice, reported speech, gerund vs. infinitive)
- [ ] Rich-text editor support (Google Docs, Notion)
- [ ] Dark mode for the suggestion panel
- [ ] Firefox (MV3) port

---

## Changelog

### v1.4.0 — July 2026
- **Dark mode** (Auto / Light / Dark) across popup, options, and the on-page panel
- **Dictionary expanded to 530,000+ words** (SCOWL merge) — full British English support
- **+20 grammar rules** from live testing: irregular past tense (`gived` → `gave`), to/too, less/fewer, who/which for people, double-negative chains, `me and my friend goes`, and more
- Fixed sentence-capitalization swallowing grammar errors (`? we was` now fixes to `We were`)
- Fixed false positives: `Does he have…`, `Let it go`, `a useful`, `an MBA`, `let me know`
- ☕ Support link in popup; version numbers now read from the manifest

### v1.2.0 — May 2026
- **+16 verb-tense rules**: past continuous, present continuous, present perfect with `since`, first conditional, modal + base verb, irregular past participles, past-time markers, `used to`, third-person `-s`, and more
- **Damerau–Levenshtein** spelling distance — typos like `yaer` → `year`, `teh` → `the`, `recieve` → `receive` are now caught reliably
- **Scored suggester** with frequency hints — top suggestion for `schol` is now `school` (not `chol`)
- **Contraction whitelist** — `doesn't`, `wouldn't`, `you're`, `it's`, etc. are no longer false-flagged
- Fixed false-capitalization on soft-wrapped lines (`but I\ndont` no longer becomes `Dont`)
- Fixed "Accept all safe fixes" mashing words across newlines (`alreadyClose`, `IDont`, `carIs`)

### v1.1.0 — Earlier 2026
- 465,000-word offline dictionary (lazy-loaded on first use)
- Personal user dictionary with **+ Dictionary** button and options-page management
- Pinned panel/pill to viewport corner (no more jumping with each keystroke)

### v1.0.0 — Initial release
- ~40 offline grammar rules, real-time underlines, side-panel suggestions

See [CHANGELOG.md](CHANGELOG.md) for the full history.

---

## Contributing

Contributions are welcome! To add a grammar rule, edit `rules.js` — each rule is a plain JS object with `pattern`, `replacement`, `message`, and `explanation` fields. Open a pull request with a short description of the rule and a test case.

---

## License

MIT © 2026 TypoGrammar

---

<div align="center">
Made with care for English learners everywhere.
</div>
