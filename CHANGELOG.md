# Changelog

All notable changes to **TypoGrammar Write** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.2.0] — 2026-05-21

### Added
- **Verb-tense rule pack (16 new rules)** in `rules.js`:
  - Past continuous: `was/were + base` → `was/were + -ing` (e.g. `I was study` → `I was studying`)
  - Present continuous: `am/is/are + base` → `am/is/are + -ing` (e.g. `I am go` → `I am going`)
  - Drop redundant `will going to` → `will + base`
  - Modal + `-s` and modal + `-ing` → base form (e.g. `I will helps` → `I will help`)
  - First conditional: drop `will` from the `if` clause
  - `use to` → `used to`
  - `has/have/had + base` → `+ past participle` (regular + irregular)
  - Irregular past participles: `had buyed` → `had bought`, `would have know` → `would have known`
  - Counterfactual `would + PP` → `would have + PP`
  - Modal + past tense → modal + base (e.g. `could not went` → `could not go`)
  - Present perfect with `since`: `is live since 2019` → `has lived since 2019`
  - Past-time markers force past simple (`yesterday I go` → `yesterday I went`)
  - Narrative past-simple suggestion for bare-base verbs (e.g. `it start to rain` → `it started to rain`)
  - Third-person `-s` after `after/before/when + the + noun` (e.g. `after the school finish` → `after the school finishes`)
- **Contraction whitelist** in `dictionary.js` — common contractions and apostrophe-form words are recognized as valid.
- **+ Dictionary** action on each spelling suggestion to add a word to the personal dictionary.

### Changed
- **Spelling engine upgraded to Damerau–Levenshtein distance** — adjacent-letter transpositions now count as a single edit, so `yaer → year`, `teh → the`, and `recieve → receive` are correctly suggested.
- **Composite-scored suggester** with frequency hints from a `COMMON` word set — top suggestion for `schol` is now `school` (no longer `chol`).
- `punct-lowercase-start` now only fires at the very start of the document; sentence-start capitalization mid-text is handled by `punct-lowercase-after-period`, which already covers `.\n`.

### Fixed
- Soft-wrap false capitalization (`but I⏎dont` no longer suggests `Dont`).
- "Accept all safe fixes" no longer mashes words across newlines (`alreadyClose`, `IDont`, `carIs`).
- Common contractions (`doesn't`, `wouldn't`, `you're`, `it's`, …) are no longer flagged as misspellings.
- Options page: missing `}` after `reflectCloudUI`.

---

## [1.1.0] — 2026

### Added
- **370,000-word offline dictionary** (`dictionary-words.txt`, dwyl/english-words, MIT) — lazy-fetched via `chrome.runtime.getURL` on the first text check.
- **Personal user dictionary** stored in `chrome.storage.local.userDictionary`, manageable from the options page (add / remove chips).
- `onReady(cb)` hook on `window.TGDict` so the first check no longer runs against an empty dictionary.

### Changed
- Suggestion panel and **T** pill are now **pinned to the viewport corner** instead of following the caret on every keystroke.

---

## [1.0.0] — Initial release

### Added
- ~40 offline grammar / style / learner rules in `rules.js`.
- Real-time underlines on `<textarea>` and `<input>` fields across all websites.
- Floating **T** pill with live issue count.
- Side panel with per-issue Accept / Ignore, plus **Accept all safe fixes**.
- Toolbar popup with stats and category toggles.
- Full options page (mode, English variety, engines, privacy).
- Optional opt-in **LanguageTool** cloud check.
