# Changelog

All notable changes to **TypoGrammar Write** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.5.1] — 2026-10-19

### Changed
- **New brand icon.** The pen-nib mark is replaced by the TypoGrammar `tg` monogram across all extension icon sizes (16, 32, 48, 128), the toolbar popup, and the options page.

### Removed
- Old pen-nib assets: `128×128.png` (duplicate), `128x128.svg`, `48x48.svg`, `512x512.svg`.

---

## [1.4.0] — 2026-07-17

### Fixed
- **Sentence-capitalization no longer swallows grammar errors.** `"? we was"` used to show only the capital-letter fix and silently drop `we was → we were`. Overlapping capitalization matches are now folded into the grammar fix (one combined card: `we was → We were`).
- **False positive on correct questions**: `Does he have the key?` was wrongly "corrected" to `has` by the subject–verb rule, which also fought the do/does/did rule in an endless loop. The rule now skips subjects preceded by an auxiliary or modal.
- Overlap resolution now prefers errors over style suggestions and longer matches over shorter ones at the same position.
- Removed non-words (`irregardless`, `informations`, `advices`) from the bundled wordlist.
- Better spelling suggestions: `beleive` now suggests `believe` (not `beleave`) via an expanded frequency list.

### Added
- **Gap-fix rule pack (17 new rules)** from live testing:
  - Bare irregular past tense: `gived` → `gave`, `goed` → `went`, `teached` → `taught`
  - Subject pronoun order/case: `me and my friend goes` → `my friend and I go`; `me think` → `I think`
  - `to many` → `too many` (to/too confusable)
  - `less minutes` → `fewer minutes` (less/fewer with countables)
  - `the teacher, which is` → `who is` (who for people)
  - Relative `what`: `mistakes what I made` → `mistakes that I made`
  - `irregardless` → `regardless`; `everythings` → `everything's`
  - `the reason is because` → `the reason is that`
  - `was exited` → `was excited` (real-word confusable)
  - do/does/did + past-tense verb → base form (`didn't went` → `didn't go`)
  - `for receive` → `to receive` (purpose infinitive)
  - `the university don't` → `doesn't`; `students that arrives` → `arrive`
- Informal-word suggestions (`gonna`, `wanna`, `tho`, `thru`, `cuz`, `gotta`) now show in basic mode, not only Advanced.

### Performance
- Spelling suggestions are memoized — re-checking unchanged typos while typing costs ~0 ms instead of ~40 ms per word.

### Added (UI)
- **Dark mode** across the popup, options page, and the on-page suggestions panel. New Theme setting (Auto / Light / Dark) in both the popup quick settings and the options page — Auto follows the system theme and updates live when the OS switches.
- **☕ Support link** (buymeacoffee.com/typogrammar) in the popup header.
- Footer version in the popup and options page is now read from the manifest, so it can never go stale.

### Changed
- **Dictionary expanded from 465k to 530,480 words** by merging SCOWL size-95 (US + GB spellings) into the dwyl base list. British spellings (`organisation`, `colour`, `prioritised`, `analysing`, …) and modern/technical vocabulary are now recognized offline. Known non-words (`irregardless`, `informations`, `advices`) are excluded so the grammar rules keep catching them. Attribution added in `DICTIONARY-LICENSES.txt`.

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
- **465,000-word offline dictionary** (`dictionary-words.txt`, dwyl/english-words, MIT) — lazy-fetched via `chrome.runtime.getURL` on the first text check.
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
