# TypoGrammar Write

<div align="center">

[![Chrome Web Store](https://img.shields.io/badge/Chrome%20Web%20Store-Install-blue?logo=googlechrome)](https://chromewebstore.google.com/detail/typogrammar-write/efdcbgkkccmclmfifkhpkampenagicki)
![Version](https://img.shields.io/badge/version-1.0.1-blue)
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
- **~40 built-in offline grammar rules** covering the most common mistakes made by English learners
- Real-time underlines on `<textarea>` and `<input>` fields across all websites
- Floating **T** pill badge showing live issue count on every active text field
- Side panel with suggestions, explanations, and one-click fixes

### Rule Categories
| Category | Examples |
|----------|---------|
| **Grammar** | Subject–verb agreement (`we has` → `we have`, `he have` → `he has`) |
| **Articles** | `a apple` → `an apple`, `a hour` → `an hour` |
| **Learner Mistakes** | `capable to` → `capable of`, `discuss about` → `discuss`, `married with` → `married to` |
| **Uncountable Nouns** | `informations`, `advices`, `furnitures`, `knowledges` |
| **Spelling** | `recieve`, `seperate`, `definately`, `alot`, `occured` |
| **Style** | `due to the fact that` → `because`, double spaces, `very very` |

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
- [ ] More grammar rules (passive voice, tense consistency)
- [ ] Rich-text editor support (Google Docs, Notion)
- [ ] Custom personal word list
- [ ] Dark mode for the suggestion panel
- [ ] Firefox (MV3) port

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
