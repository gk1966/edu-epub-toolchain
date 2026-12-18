# Summary of changes for the article

*Release round of 5 December 2026: Edu EPUB Creator 0.5.4 → 0.6.0, Edu Ebook Reader 1.1.2 → 1.2.0, sp-hybridization 1.0.2 → 1.1.0.*

This file summarises what changed, why, and where the evidence is. It is written for the Methods and Results sections of the article. It describes **only what exists in the released code**; features that were planned but not implemented are listed in section 6. Detailed lists are in each application's `CHANGELOG.md`.

## 1. Overview

| Dimension | Edu EPUB Creator 0.6.0 | Edu Ebook Reader 1.2.0 | sp-hybridization 1.1.0 (EPUB) |
|---|---|---|---|
| Role in the toolchain | Authoring tool (produces EPUB 3) | Reading system (PWA) | Example learning module |
| Technology | HTML/JS; runs by double-clicking `index.html` (`file://`) with no Node.js and no server, as 0.5.4 did, through one generated classic script (`app.bundle.js`, built from the ES-module source by `tools/build-file-bundle.mjs`; no build step for users); optional loopback Node.js server (Node.js 22 LTS or newer) for PWA installation and the AI proxy | Same (as 1.1.2 did) | EPUB 3 package with Babylon.js viewers |
| Start-up by double-click (`file://`) | Translations, provider settings and fonts embedded; preview in generated `sandbox-file.html`; bilingual messages for features that need the server (install, Groq, Mistral, Ollama); Remember disabled for keys | Same; all formats incl. PDF (classic PDF.js, worker on the main thread) and both demo books; Beginner guide closes when a file is chosen and remembers **Close** | — |
| Beginner guidance | Six-step guide: metadata → chapters (with text equivalents for interactive chapters) → images and alternatives → accessibility review → check → export; no book templates and no cover selection in the guide (the cover is chosen in the main window) | Four-step first-run guide: open → settings → read aloud → optional AI | New chapter "How to use this book" |
| Keyboard access | File buttons (previously unreachable), ARIA tabs, dialogs with focus return, Ctrl+S/Ctrl+E, no single-key shortcuts | File button (previously unreachable), Alt-key shortcuts using the physical key, `?` help with opt-out, shortcuts through the book frame | Model keys act only while the canvas has focus (previously global), ignore Ctrl/Alt/Meta chords, can be switched off by a checkbox; no keyboard trap |
| Screen-reader support | Names for editors, toolbar, search; `role="status"`; page `lang` follows UI | Slider `aria-valuetext`, labelled groups, AI answers in a status region | Named canvases (`role="application"`), checkboxes for orbital groups, `aria-pressed`, quiz `fieldset`/`legend`, announcements |
| Reading/vision settings | Contrast/dark themes, text size, line, letter, word and **paragraph spacing**, **OpenDyslexic** dyslexia font (with Greek), reduced motion, forced colours — for the interface, the visual editor and the sandboxed preview (`shared/frame.js`, `applyPreferences`: size, spacing, dyslexia font, theme and reduced motion); the exported EPUB keeps the book's own stylesheet | Same, applied inside the sandboxed book frame; reading position kept when a setting changes; extra "Latin readability (Atkinson)" font option | Honours reduced motion; motion pause; receives the Reader's settings |
| Read aloud | New: Web Speech queue, voice/rate, pause/resume, sentence highlighting | Rebuilt: no 12,000-character truncation, in-book highlighting | (via the Reader) |
| EPUB Accessibility 1.1 | Generates schema.org discovery metadata; `conformsTo` only after author attestation; mandatory alt/decorative marks and text equivalents | Displays book metadata (W3C Display Guide); honours fallbacks | Complete discovery metadata; equivalent text versions with tables and diagrams; no premature conformance claim |
| Optional AI | Exactly three tasks: alt-text draft from the author's description, accessibility-summary draft, plain-language rewrite; approve-to-apply | Exactly three tasks: Explain / Summarize / Simplify a selected or pasted passage; plain-text answer, never inserted | None in the book |
| AI providers | Google Gemini, OpenRouter (free models), Groq, Mistral AI, local Ollama — shared module, bring your own key; the setup guide preselects local Ollama (no key) | Same shared module | — |
| Consent | One-time disclosure per provider; before each request a **read-only** preview of provider, model, destination, character count and exact text; personal-data warning; Cancel sends nothing | Same | — |
| Key handling | `sessionStorage` default; `localStorage` only with explicit opt-in; excluded from JSON/EPUB; delete-all | Same; excluded from notes exports | — |
| Privacy | No authors' server, no telemetry; project autosaved in the browser; text leaves the device only with an approved AI request or an online read-aloud voice; "Delete my local data" | Book files rendered locally and not copied into browser storage; positions, notes, bookmarks, settings kept locally; same two user-initiated exceptions; "Delete local data" | No network access, no data |
| Security | DOMPurify 3.5.1 (local); preview in `sandbox-frame.html` (opaque origin, own CSP); main page `script-src 'self'; script-src-attr 'none'`; allow-listed proxy | Same; server now also sends `script-src-attr 'none'` and falls back over ports 4173–4182 | Inline handlers removed; runs under the Reader's strict frame CSP |
| Legal | Blank default author (was the developer's name); more licence choices; notices with versions | Notices with versions incl. DOMPurify, fonts, three.js and Babylon.js | Licence metadata corrected (CC BY → CC BY-NC 4.0) |
| Documentation | README, INSTALL, ACCESSIBILITY, PRIVACY, AI_DISCLAIMER, LEGAL_NOTE, THIRD_PARTY_LICENSES, CHANGELOG, CITATION.cff, .zenodo.json, manual checklist (English) | Same | Same |
| Interface languages | English (default) + Greek via `i18n/*.json` | English (default) + Greek via `i18n/*.json`; a saved choice is kept | Content English; controls EN/EL |
| Automated tests | Part of a single `npm test` suite (Node test runner, jsdom, axe-core) plus a scripted headless-Chrome check and a `file://` check in headless Chrome or Edge and headless Firefox (`npm run test:file`) | Same | Same (no `file://` check needed) |

## 2. Accessibility defects found in the audit and their resolution

Audit identifiers refer to the s1 specification (internal project record).

| ID | Application | Defect (version before) | WCAG 2.2 SC | Resolution in this release | Code |
|---|---|---|---|---|---|
| C-A1 | Creator | "Open JSON", "Choose image", "Add assets" not keyboard-reachable | 2.1.1 | Real buttons | `epub-creator/index.html`, `app.js` |
| C-A2 | Creator | Tabs without `tabpanel`/arrow keys | 4.1.2, 2.1.1 | ARIA tabs pattern | `epub-creator/creator-ui.js` |
| C-A4/A5 | Creator | Editors and search without accessible names | 4.1.2, 3.3.2 | Labels/names | `epub-creator/creator-ui.js` |
| C-A7 | Creator | Page `lang` not updated with UI language | 3.1.1 | Updated by shared i18n | `shared/i18n.js` |
| C-A8 | Creator | Native `prompt()`/`confirm()` | 3.3.1–3.3.3 | Accessible `<dialog>` | `shared/dialog.js` |
| C-A9/A10 | Creator | Weak focus ring; no reduced-motion/forced-colours | 1.4.11, 2.4.7, 2.3.3 | 3 px focus, media queries | `shared/a11y-settings.css` |
| R-A1 | Reader | "Open file" not keyboard-reachable (critical) | 2.1.1 | Real button + Alt+O | `ebook-reader/index.html`, `reader-ui.js` |
| R-A4 | Reader | "Readable" font not bundled; boolean letter spacing | 1.4.12 | Bundled font; numeric letter and word spacing | `ebook-reader/app.js` |
| R-A5 | Reader | Read-aloud truncated at 12,000 characters, no pause/rate/voice | — | Shared TTS queue with highlighting | `shared/tts.js`, `ebook-reader/reader-ui.js` |
| R-A7 | Reader | Sliders without value text | 4.1.2 | `aria-valuetext` | `ebook-reader/app.js`, `shared/settings-panel.js` |
| R-A8 | Reader | Reading position lost when a setting re-rendered the section | usability (1.4.4, 1.4.12 in practice) | First visible block and offset recorded and restored (ratio fallback); focus not moved; stale replies ignored | `ebook-reader/app.js`, `shared/frame.js`, `shared/frame-client.js` |
| X-A1 | Both | No paragraph-spacing setting | 1.4.12 | Slider 0–3 em (original spacing by default) with `aria-valuetext`, applied to content areas and frames (p, li, dd, blockquote) | `shared/a11y-settings.js`, `shared/settings-panel.js`, `shared/a11y-settings.css`, `shared/frame.js` |
| X-A2 | Both | Dyslexia/readability font had no Greek glyphs | usability for Greek readers | OpenDyslexic 0.990 (OFL-1.1); `cmap` check: 70/70 Greek, 95/95 Basic Latin | `shared/fonts/`, `tools/check-font-greek.mjs`, `tests/unit/font-greek.test.mjs` |
| S-A1 | sp | Global single-character shortcuts | 2.1.4 | Canvas-scoped + opt-out | `tools/sp-viewer-a11y.js` |
| S-A2/A3 | sp | Toggles without state; unnamed canvases | 4.1.2, 1.1.1 | `aria-pressed`; names | `tools/sp-viewer-a11y.js`, `tools/build-sp-epub.mjs` |
| S-A4 | sp | Non-equivalent text fallbacks | 1.1.1 | Long descriptions, tables, diagrams | `tools/build-sp-epub.mjs` |
| S-A6 | sp | Quiz without grouping; English-only feedback | 1.3.1, 4.1.3 | `fieldset`/`legend`; announcements; EN/EL | `tools/build-sp-epub.mjs` |
| S-A7 | sp | Incomplete accessibility metadata | EPUB A11y 1.1 | Complete discovery metadata | `tools/build-sp-epub.mjs` |
| S-A9 | sp | Auto-rotation without pause | 2.2.2 | Pause motion; reduced motion | `tools/sp-viewer-a11y.js` |

Remaining open items are listed in section 6.

## 3. Security, privacy and legal defects resolved

| Application | Before | After | Code |
|---|---|---|---|
| Creator | Imported HTML/EPUB inserted with `innerHTML` without sanitising (possible script execution in the app origin) | Parsing in inert `<template>`; sanitising with the bundled **DOMPurify 3.5.1** on every entry path; tests with attack fixtures | `shared/sanitize.js`, `shared/vendor/purify.es.mjs`, `epub-creator/app.js` |
| Both | Previews/book content shared a page whose CSP needed `script-src 'unsafe-inline'` (Creator) or `'unsafe-inline' blob: data:` (Reader) | Content in `sandbox-frame.html` inside `sandbox="allow-scripts"` without `allow-same-origin`, with its own CSP (`default-src 'none'`, `script-src 'self' blob:`, `script-src-attr 'none'`, `connect-src blob:`); main page `script-src 'self'; script-src-attr 'none'` | `*/sandbox-frame.html`, `shared/frame.js`, `shared/frame-client.js`, `*/server-runtime.cjs`, `*/index.html` |
| Both | Frame messages trusted by type only | Accepted only from origin `null`, the expected window and the current load identifier | `shared/frame-client.js`, `ebook-reader/reader-ui.js` |
| Reader | Server sent no `script-src-attr 'none'`; stopped when port 4173 was busy; one message named the Creator and port 4184 | `script-src-attr 'none'`; automatic fallback 4173–4182; correct `eBook Reader:` message | `ebook-reader/server-runtime.cjs`, `ebook-reader/server.js` |
| Creator | `javascript:` links accepted | Scheme validation | `shared/sanitize.js` |
| Creator | Default author = developer's name | Empty and required | `epub-creator/app.js` |
| Creator | Autosave quota errors silent (data loss) | Visible error, "save JSON now" | `epub-creator/app.js` |
| Creator | Local server crashed on malformed URLs; wrong MIME types | Guarded decoding, correct MIME, CSP, `nosniff` | `epub-creator/server-runtime.cjs` |
| Reader | Blob URLs never revoked | Revoked when a book closes | `ebook-reader/app.js` |
| Both | No privacy notice; no way to delete stored data | `PRIVACY.md`; delete-data controls | `epub-creator/creator-ui.js`, `ebook-reader/reader-ui.js` |
| Both | Documentation said Gemini was called from the browser while the code always used the proxy | Code calls native Gemini generation directly without automatic replay; only read-only model-list GET requests may fall back to the proxy after a network/CORS failure (`browserCors: "conditional"`) | `shared/ai-providers.js`, `shared/providers.config.json` |
| All | Node.js minimum stated inconsistently | `engines` `>=22`, `.nvmrc`, version check in both launchers; tested | `package.json` files, `*/start-windows.cmd`, `tests/unit/node-version-consistency.test.mjs` |
| Creator, Reader | Pre-release 0.6.0/1.2.0 builds used `type="module"`, top-level `await`, a JSON module and `fetch` of local files, so nothing worked after a double-click on `index.html` (a regression against 0.5.4/1.1.2) | Classic bundle with embedded data; `file://` works again; the local server became optional | `tools/build-file-bundle.mjs`, `shared/file-mode.js`, `*/index.html`, `*/app.bundle.js`, `tests/unit/file-mode-static.test.mjs`, `tools/test-file-mode.mjs` |
| Reader | Beginner guide stayed in front of the book after a file was chosen | Closes on file choice; choosing a file or **Close** records that it was seen | `ebook-reader/reader-ui.js` |
| sp | Zenodo licence `cc-by-4.0` contradicted CC BY-NC 4.0 everywhere else | Corrected to `cc-by-nc-4.0` | `sp-hybridization/.zenodo.json` |
| All | Dependency versions not recorded | `THIRD_PARTY_LICENSES.md` with versions, SPDX, paths | `*/THIRD_PARTY_LICENSES.md` |

## 4. AI provider facts used in this release (verified 2026-12-05)

| Provider | Default model | API style | Route from the app | Free use | Age | Notable term |
|---|---|---|---|---|---|---|
| Google Gemini | `gemini-3.8-flash` | Native `generateContent`, key in `x-goog-api-key` header | Generation POST direct without automatic replay; only read-only model-list GET may fall back to the local proxy | Free tier, no card; dynamic limits | 18+ | Paid services required for apps offered to EEA/UK/CH users; free-tier data may be used for improvement |
| OpenRouter | `openrouter/free` | OpenAI-compatible | Direct; read-only GET (model list, key check) may fall back to the local proxy after a network/CORS failure | 20 RPM; 50 requests/day (1,000 with ≥ US$10 credit) | 18+ | Upstream free hosts may train |
| Groq | `openai/gpt-oss-120b` | OpenAI-compatible | Always via local proxy | e.g. 30 RPM, 1,000 RPD, 8,000 TPM for gpt-oss | 18+ | No training by default |
| Mistral AI | `mistral-small-latest` | OpenAI-compatible | Always via local proxy | **No API on Free Mode** (HTTP 402) | see terms | EU-based |
| Ollama | `llama3.2:3b` (preselected in the setup guide) | OpenAI-compatible, `127.0.0.1:11434` | Direct to loopback; with the default address a model-list GET may fall back to the local proxy (which forwards only to `127.0.0.1:11434`) | Local hardware limits | none | Disable cloud features and verify local service configuration |

These facts change frequently; the apps therefore list models live from each provider and accept any model ID. **For the article:** describe the mechanism (one configuration file `shared/providers.config.json`, live model listing with the user's key, free entry of a model ID, errors translated per provider). If example model names are given at all, present them as a snapshot "as of 5 December 2026", not as properties of the software. The model IDs in this table come from the team's provider review of that date and should be re-checked on the providers' model pages before submission. No live call with a real key was made during development; only mocked responses are tested.

## 5. Quantitative indicators (final round-4 validation)

| Indicator | Value | Source |
|---|---|---|
| Automated tests in `npm test` | **179** passing, **0** failing (final round-4 run) | `RELEASE_VALIDATION.md` |
| Start-up from `file://` (`npm run test:file`) | **24/24** checks in Chrome 158.0.8127.108 and Edge 158.0.4370.61; **21/21** in Firefox 155.0.1 (WebDriver BiDi), 0 recorded application errors. Firefox needed the logged test-only OS content-sandbox fallback | `RELEASE_VALIDATION.md` |
| DOM/axe checks in `npm run lint:a11y` | **37** passing DOM tests, 0 failed (colour contrast excluded in jsdom) | `RELEASE_VALIDATION.md` |
| Scripted headless-Chrome check (`node tools/test-frame-browser.mjs`) | Frame isolation, CSP, four WebGL viewers, offline frame, paragraph spacing, Greek OpenDyslexic glyphs, position kept within 2 px | `validation/` of the final run |
| Greek coverage of the dyslexia font | 70/70 assigned characters U+0386–U+03CE; 95/95 Basic Latin | `tools/check-font-greek.mjs`, `shared/fonts/PROVENANCE.json` |
| Interface strings | Identical key sets for `en` and `el` (enforced by tests) | `tests/unit/shared.test.mjs` |
| Development dependencies | 4 direct (axe-core, dompurify, jsdom, jszip); none installed by users | `package.json` |
| Runtime components added | 1 library (DOMPurify 3.5.1, Apache-2.0 OR MPL-2.0) and 2 fonts, both OFL-1.1: OpenDyslexic 0.990 (Creator and Reader) and Atkinson Hyperlegible 1.006 (Reader only) | `THIRD_PARTY_LICENSES.md` |
| EPUBCheck / Ace results on the final sp build | **EPUBCheck 5.4.0: 0 errors, 0 warnings**; **Ace 1.4.6: 14 passing subject assertions, 1 failing (epub-toc-order)** | `RELEASE_VALIDATION.md` |
| Manual AT evaluation | **Pending** | `MANUAL_TEST_CHECKLIST.md` |

## 6. Not implemented / future work

The following were mentioned in earlier drafts or are natural next steps, but **do not exist in the released code**. Do not describe them as features of these versions.

| Item | Status | Where it would go |
|---|---|---|
| AI-generated quiz or questions in the Creator | Not implemented. The Creator's AI tasks are only `alt`, `summary` and `simplify` (`epub-creator/creator-ui.js`, `aiPanel`) | Future work |
| AI definitions of terms and AI self-check questions in the Reader | Not implemented. The Reader's AI tasks are only `explain`, `summarize` and `simplify` (`ebook-reader/reader-ui.js`, `aiPanel`) | Future work |
| Book templates and cover selection in the Creator's Beginner guide | Not implemented. The guide has six steps without templates or cover selection; it only asks for the alt text of a cover that was already added. The cover is chosen in the book metadata area of the main window, and the ready-made blocks of the Code library (from 0.5.4), including static HTML quiz and self-check blocks, are in the main editor | Future work |
| Editable consent preview | Not implemented. The preview is a read-only text area (`shared/consent.js`); the user edits the prompt/passage field before asking and can cancel | Future work (optional) |
| Image upload to AI for alt text | Not implemented; only the author's verbal description is sent | Future work |
| Formal flash test for the two sp videos (WCAG 2.3.1) and manual confirmation of their text alternative (WCAG 1.2.1). The videos have no sound; English and Greek subtitles were added on 18 December 2026 | Open | Content author |
| Colour-contrast measurement in real browsers (1.4.3, 1.4.11) | Open | Manual evaluation |
| Complete manual evaluation with NVDA/Narrator, keyboard only, zoom/reflow and forced colours | Open | `evaluation-plan.md` S2 |
| Live end-to-end AI calls with real keys | Not performed; only mocked responses | Before submission |
| Review of the scientific values of the sp module by its author | Open | Content author |
| Re-evaluation of the older `demo-sp-hybridization-v3.0.epub` shipped with the Reader | Not done | Future work |
| Bold/italic weights of OpenDyslexic | Only Regular is bundled; the browser synthesises bold/italic | Future work |
| Automated real-browser accessibility checks (e.g. axe in Playwright) | Only a scripted headless-Chrome security/rendering check exists | Future work |
| Real-browser check of theme and reduced motion inside the Creator's chapter preview | Implemented in `applyPreferences()` (`shared/frame.js`) and covered by a jsdom unit test; not yet checked in a real browser | Manual evaluation (item E9 of the Creator checklist) |
| Saving PNG images of the sp 3D models inside the Reader | Blocked: the Reader's frame is `sandbox allow-scripts` (attribute and CSP header) without `allow-downloads`. The keyboard help text inside the EPUB now warns that P may not work in reading systems that block downloads | Future work: controlled export through the parent page, with a browser test of the actual download |
| Manual testing in the visible Edge, Chrome and Firefox; Firefox WebGL rendering | Not done. Scripted checks: headless Chrome (sandbox frame, `test:browser`); headless Chrome/Edge and headless Firefox through WebDriver BiDi (start-up from `file://`, file choosers, formats, preview, export) | Manual evaluation (checklist section A0) |
| Real Gemini and OpenRouter calls from a page opened by double-click (origin `null`) | Not performed: the code does not block these providers on `file://`, but only mocked responses are tested | Manual evaluation (checklist items A0 F10–F12) before submission |
| Documentation of the separate sp-hybridization 1.1.0 package | Still tells readers to start Edu Ebook Reader with Node.js and `start-windows.cmd`; the package was deliberately not changed in round 4 | A later sp-hybridization release |
| Unused interface string `localBanner` (the old pre-release start-up notice) in the translation files | Present in the i18n files but not shown by any code | Clean-up in a later release |
| Groq, Mistral, Ollama, PWA installation and remembered keys when opened by double-click | Not available on `file://` by design (proxy, Ollama origin check, storage shared between local files); the app shows a bilingual message | Use the optional local server |

## 7. Corrections to earlier drafts of the release report

The following statements appeared in an earlier internal report and were removed or corrected because the code does not support them:

| Earlier statement | Correction |
|---|---|
| "The user can edit the exact text in the consent preview" | The preview is read-only; editing happens in the prompt/passage field before the request |
| "No AI provider is preselected" | The setup guide preselects local Ollama (the option that sends nothing off the computer) |
| "Single-key shortcuts in the 3D viewers are disabled by default" | They are on by default but act only while the model has focus, and a checkbox turns them off |
| "Gemini is called directly from the browser" (while the code always used the proxy) | Now true in the code: generation POST direct without automatic replay; only model-list GET may fall back after network/CORS failure |
| An older Node.js minimum version (from the previous report) | Node.js 22 LTS or newer, as the launchers enforce — needed only for the optional local server and the development tools |
| "Do not open `index.html` by double-clicking; the applications need the local server" (round-3 report and documentation) | Corrected in round 4: both applications run from `file://` again; the server is optional |
| AI quiz (Creator), AI definitions and self-check questions (Reader), templates and cover selection in the guide | Moved to section 6 (not implemented) |
| "The Creator's settings apply to the interface, the visual editor and the sandboxed preview" | At first only size, spacing and the dyslexia font reached the preview; in the final round `applyPreferences()` also applies theme and reduced motion, so the statement is now accurate for the display (the exported EPUB keeps its own stylesheet) |
| "Books, notes, preferences and keys remain in browser storage" / "books never leave the device" | The Reader does not store book files in the browser at all; text leaves the device with an approved AI request or an online read-aloud voice |
| Zenodo description of the Creator named the Atkinson Hyperlegible font as a setting | The dyslexia setting uses OpenDyslexic; Atkinson is only an optional "Latin readability" font in the Reader |
| "P saves a PNG image" of the sp models (in the Reader) | Blocked by the Reader's sandbox; documented as a limitation, and the keyboard help text inside the EPUB now says so |
| "Tested to work with Edge, Chrome and Firefox" | These are target browsers. Automated checks run in headless Chrome and Edge and, for the `file://` start-up, in headless Firefox; the visible browsers have not been tested by hand |
| OpenRouter and Ollama "always direct" | Direct first; read-only GET requests may fall back to the local proxy after a network/CORS failure |
| "all Greek letters" in the dyslexia font | Precisely: all 70 assigned characters U+0386–U+03CE |
