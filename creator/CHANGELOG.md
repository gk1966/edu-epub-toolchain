# Changelog

All notable changes to Edu EPUB Creator are documented in this file.

The format is based on [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.6.0] - 2026-12-06

Accessibility, beginner usability, legal safety and optional AI. Previous version: 0.5.4 (Zenodo DOI: 10.5281/zenodo.21442687).

### Corrected (18 December 2026)
- Preview no longer freezes after importing an EPUB with many script, style or SVG assets, such as the demonstration book. The preview built a data URL for every asset, decoding each text asset and, recursively, every other one, even when the chapter did not refer to it. It now builds an asset's URL only when the page refers to it; the preview output is unchanged. (`app.js`, regenerated `app.bundle.js`)
- Header logo: the subtitle rule `.brand span` also matched the logo mark, which showed a small grey "E" in the corner; the mark is white and centred again. (`styles.css`)
- Offline cache renamed `edu-epub-creator-v15-0.6.0`, so installed copies fetch the corrected files. No other application file changed.
- The files of the 0.6.0 Zenodo record were replaced within Zenodo's 30-day correction period; the DOI is unchanged. Checksums quoted in `RELEASE_VALIDATION.md` and `validation/` refer to the build before this correction.

### Added
- Six-step **Beginner guide** (metadata, chapters, images and alternatives, accessibility review, check, export), bilingual (English/Greek), keyboard- and screen-reader-operable, reopenable at any time.
- **Reading and accessibility settings**: Default / High contrast / Dark themes, text size, line height, letter, word and paragraph spacing, a dyslexia reading font (OpenDyslexic, OFL-1.1, with Greek), reduced motion; support for Windows contrast themes (`forced-colors`) and `prefers-contrast`.
- **Read chapter aloud** (Web Speech): full-length sentence queue, voice and rate selection, pause/resume/stop, sentence highlighting in a transcript panel, local/online voice notice.
- Optional **AI suggestions** with five providers (Google Gemini, OpenRouter free models, Groq, Mistral AI, local Ollama): alt-text drafts from the author's description, accessibility-summary drafts and plain-language rewrites.
- Four-step **AI setup** guide (provider → how to get a key → key → model) with official key links, live model listing, custom model IDs and connection test.
- AI safeguards: one-time disclosure per provider, preview of the exact text, destination and model before every request, personal-data warning, "AI-generated suggestion — please review" label, explicit **Approve and apply**.
- API key storage in `sessionStorage` by default, `localStorage` only on explicit opt-in; **Delete all API keys** and **Delete my local data**.
- Optional local server: allow-listed same-origin AI proxy (`POST /api/ai-proxy`) for providers that block browser CORS; no logging or storage of keys or text.
- Mandatory alt text or explicit decorative mark for every image and the cover; mandatory author-written text equivalent for interactive chapters.
- EPUB Accessibility 1.1 discovery metadata (`accessMode`, `accessModeSufficient`, `accessibilityFeature`, `accessibilityHazard`, `accessibilitySummary`); `dcterms:conformsTo` and `a11y:certifiedBy` only after manual author attestation; landmarks in the navigation document.
- New licence choices: CC BY-SA 4.0, CC BY-NC 4.0, CC0 1.0, Public domain.
- Interface translations in `i18n/en.json` and `i18n/el.json`; `start-windows.cmd`.
- Documentation: `ACCESSIBILITY.md`, `PRIVACY.md`, `AI_DISCLAIMER.md`, `LEGAL_NOTE.md`, `THIRD_PARTY_LICENSES.md`, updated `MANUAL_TEST_CHECKLIST.md`.
- Automated test suite (`npm test` in the workspace): unit, DOM/axe-core, server/proxy, sanitizer, EPUB export and shared-copy tests, plus the retained 0.5.4 regression suites.

### Changed
- Code split into ES modules; shared modules (`shared/`) are reused by Edu Ebook Reader.
- Browser `prompt()`/`confirm()` replaced by accessible native `<dialog>` dialogs with focus return.
- Editor tabs follow the ARIA tabs pattern (←/→, Home, End); toolbar buttons and editors have accessible names; status messages use `role="status"`.
- The page `lang` follows the interface language.
- Hazards are taken from the author's review instead of always `unknown`.
- Offline cache: explicit, bounded list of app files (including modules, translations and font); provider and `/api/` traffic is never cached.
- Content Security Policy sent by the local server; no inline scripts in the page.

### Fixed
- Text-only exports no longer contain an empty assets directory (EPUBCheck PKG-014).
- Navigation uses the matching `doc-toc` role and malformed proxy payloads return HTTP 400.
- File-opening controls (Open JSON, Choose image, Add assets) were not reachable by keyboard.
- Chapter list items had no role or current-state information.
- Possible script injection: imported HTML/XHTML/EPUB content was inserted without sanitising; an allow-list sanitizer now removes event handlers and active content, and link schemes are validated (`javascript:` links are rejected).
- The default author was the developer's name; it is now empty and required.
- Autosave failures (storage quota) were silent; the user is now told to save JSON.
- The local server could crash on malformed URLs and served ES modules, the manifest and fonts with wrong MIME types.
- Hard-coded English strings in the Greek interface; generic "Cover" alt text.

### Security
- XHTML chapter content is sanitised **when it enters the project** (EPUB, HTML, DOCX, Markdown and project-JSON import, autosave restore, source-editor sync), not only when it is shown.
- Markup is parsed only in inert `<template>` elements; the editor, asset hydration and XHTML export no longer parse untrusted markup in a live `<div>` (where `<img onerror>` could run before sanitising). Interactive `html` chapters are kept verbatim but are only rendered in the sandboxed preview.
- Content Security Policy: `script-src-attr 'none'` blocks inline event handlers; `connect-src` allows only the five provider origins and the default local Ollama port (`11434`) instead of every local port.
- API keys are excluded from project JSON, autosave and EPUB export (covered by tests).
- Local server binds to `127.0.0.1`, validates Host and Origin for proxy requests, refuses redirects and path traversal.

### Fixed during review (before release)
- Dark theme: focus ring and error messages did not meet WCAG 2.2 AA contrast (now about 7.9:1 and 8.4:1); the reading highlight was invisible in the high-contrast theme.
- Reduced motion no longer removes CSS transforms (it only stops animations and transitions).
- AI setup: **Test connection** now checks the key itself (OpenRouter's model list is public) and reads every page of the Gemini model list.
- Providers that block browser requests (Groq, Mistral) go straight through the local proxy instead of failing first; the send preview says when the proxy is used. (Gemini routing was changed again before release; see "Fixed — final review" below.)
- The one-time AI notice now explains, per provider, where the text goes, training/retention and age limits (it previously repeated the key instructions).
- Model ID rules are the same in the app and the local proxy (Gemini IDs may contain `/`).
- EPUB metadata: `tableOfContents` and `readingOrder` are declared; `structuralNavigation` only when every XHTML chapter has headings; each `accessModeSufficient` set is a separate entry; reviewed hazards that are absent are declared (`noFlashingHazard`, etc.); the reserved `schema:` prefix is no longer redeclared.
- Asset list: each file has a real **Insert** button and a **Delete** button with the file name, instead of a focusable list item containing a button.
- The tools navigation has its own label in both languages; pressing **Enter** in a guide field goes to the next step; the AI alt-text button keeps the guide open on the Images step.
- `start-windows.cmd`: if port 4184 is busy the launcher uses the next free port (up to 4193).

### Security — final review (before release)
- **DOMPurify 3.5.1** is bundled locally (`shared/vendor/purify.es.mjs`, Apache-2.0 OR MPL-2.0) and replaces the hand-written sanitiser. `sanitizeHTML` keeps its API and uses an allow-list; it removes event-handler attributes, active embeddings, MathML and dangerous URL schemes, and adds `rel="noopener noreferrer"` to links.
- The chapter preview moved to **`sandbox-frame.html`**, loaded in `<iframe sandbox="allow-scripts">` **without** `allow-same-origin`, with its own CSP, which includes `default-src 'none'; script-src 'self' blob:; script-src-attr 'none'; connect-src blob:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`. Scripts of interactive chapters run only in this opaque frame, as local `blob:` scripts.
- The main page CSP no longer contains `'unsafe-inline'`, `blob:` or `data:` in `script-src`: it is now `script-src 'self'; script-src-attr 'none'`, with `frame-src 'self'`.
- Messages between the page and the frame are accepted only from origin `null`, from the expected window and with the current load identifier.

### Accessibility — final review (before release)
- **Paragraph spacing** setting (0–3 em, original spacing by default; optional override, `aria-valuetext`), stored with the other settings and applied to the interface, the visual editor and the sandboxed preview (by message).
- The **dyslexia reading font** is now **OpenDyslexic Regular 0.990** (SIL OFL 1.1, pinned upstream commit and SHA-256 in `shared/fonts/PROVENANCE.json`). A `cmap` check (`tools/check-font-greek.mjs`) confirms all 70 assigned Greek characters U+0386–U+03CE and 95 Basic Latin characters. Atkinson Hyperlegible, which has no Greek glyphs, is no longer used for this setting.

### Fixed — final review (before release)
- **Google Gemini** now works as documented: the app calls the native `/v1beta` API directly from the browser (`x-goog-api-key`, no SDK headers) without automatically replaying generation POST requests; only read-only model-list GET may fall back to the local proxy after a network/CORS failure (`browserCors: "conditional"`). Model listing follows every result page in both routes.
- **Node.js 22** is the documented and enforced minimum everywhere: `engines` `>=22` in all `package.json` files, `.nvmrc` in the workspace, and `start-windows.cmd` checks the real Node.js major version.
- Mistral provider documentation links to the official usage-limits page.
- Documentation and Zenodo/CFF metadata now describe exactly what the code does: OpenDyslexic (not Atkinson) is the dyslexia font; privacy statements name the two user-initiated exceptions (approved AI request, online read-aloud voice); OpenRouter and Ollama read-only GET requests may fall back to the local proxy; only headless Chrome has been tested so far.
- The sandboxed chapter preview now also applies the **High contrast/Dark theme** and **Reduce motion** (`applyPreferences()` in `shared/frame.js`), in addition to text size, spacing and the dyslexia font; the exported EPUB keeps the book's own stylesheet.
- The unused Atkinson Hyperlegible font files are no longer shipped with the Creator (no Creator setting uses them); they remain in Edu Ebook Reader for its "Latin readability" option.

### Fixed — start-up by double-click (before release)
- **Works again by double-clicking `index.html` (`file://`)**, without Node.js and without a server, as version 0.5.4 did. The pre-release builds of 0.6.0 loaded ES modules (`type="module"`) and top-level `await`, which browsers block on `file://`; the app only showed a notice to use `start-windows.cmd`.
- `index.html` now loads **one classic script**, `app.bundle.js`, generated from the unchanged ES-module source by the developer tool `tools/build-file-bundle.mjs` (no new dependencies; end users never run it). Interface translations and provider settings are embedded in the bundle and the fonts in `fonts.bundle.js`; nothing local is loaded with `fetch` under `file://`.
- Under `file://` the chapter preview uses the generated **`sandbox-file.html`** (embedded frame runtime, exact CSP hash, `connect-src blob:`), still in `<iframe sandbox="allow-scripts">` without `allow-same-origin`.
- Features that cannot work on `file://` show a short **message in English and Greek** instead of failing silently: installing as an app (PWA), Groq and Mistral (need the local proxy), Ollama (refuses pages opened from disk), a blocked preview frame. **Remember** for API keys is switched off on `file://`, because other local files could read permanently stored keys. Nothing is sent in these cases. Google Gemini and OpenRouter are not blocked on `file://`: their requests go directly from the browser to the provider (a real key and internet access are needed; real calls are not part of the automated tests).
- `start-windows.cmd` and the local server remain, as an **optional** way to install the Creator as an app and to use Groq, Mistral or Ollama through the local proxy.
- Offline cache renamed `edu-epub-creator-v14-0.6.0`; it lists `app.bundle.js`, `fonts.bundle.js` and `shared/file-mode.js`.
- New automated checks: `npm run test:file` opens `index.html` from `file://` in a real headless Chrome or Edge (no server, no relaxed file-access flags) and checks start-up, the English/Greek switch, the **Open JSON** file chooser, the Beginner guide, the bilingual notices, adding a chapter, Markdown, PNG and DOCX import through the real buttons, the preview with OpenDyslexic, the export of an EPUB with `mimetype` first and its re-import; it fails on script, CSP or local-`fetch` errors and stops by itself (watchdog 240 s). When Firefox is installed, the same command also checks the Creator from `file://` in Firefox through WebDriver BiDi (start-up, language switch, Open JSON, Markdown/PNG/DOCX import, preview with OpenDyslexic, EPUB export). `npm run package` runs these checks with `--require-browser` before it writes the archives. `tests/unit/file-mode-static.test.mjs` (in `npm test`) checks that no page uses `type="module"`, that every script parses as a classic script and that the bundles are up to date.
- The version number stays **0.6.0**, because 0.6.0 had not been published yet.

### Fixed — 3D models in the preview (before release, 6 December 2026)
- The chapter preview frame had been tightened to `connect-src 'none'`, which blocks interactive chapters that load a 3D model from their own in-memory `blob:` files. It now uses `connect-src blob:`, as EPUB Creator 0.5.4 did: previews can read only their own in-memory files, never the network or local files.
- A new chapter gets its title and placeholder text in the interface language, and the List button is translated.
- A downloaded EPUB or project file keeps a Greek (or any other script) title in its file name, instead of `untitled.epub`; file names inside the EPUB stay ASCII.
- EPUB import also refuses Apple FairPlay books marked only by `META-INF/sinf.xml`.
- Offline cache renamed `edu-epub-creator-v14-0.6.0`.

### Known limitations
- The automated `file://` checks run in headless browsers; a check with the visible Edge, Chrome and Firefox and with assistive technology is in `MANUAL_TEST_CHECKLIST.md`.
- On `file://` some browsers share stored data (autosave, settings) between all local files; data stored by the double-click version and by the local server are separate. Save JSON copies of your project.
- Manual accessibility evaluation (NVDA, Narrator, contrast, zoom) and live provider tests, including real Gemini and OpenRouter calls from a page opened by double-click, are pending; see `MANUAL_TEST_CHECKLIST.md`.
- Previewed interactive HTML that relies on `onclick=`-style attributes does not react in the preview, because inline event handlers are blocked (`script-src-attr 'none'`); the exported EPUB is not affected.
- Browser storage is per port: if the launcher had to use another port, a remembered key or autosave from port 4184 is not visible there.
- The consent preview is read-only; to change the text, cancel and edit the prompt field.

## [0.5.4] - 2026-07-19

Previous Zenodo release. XHTML fallbacks for foreign HTML spine items and conservative, content-dependent accessibility metadata. See the archived 0.5.4 record for its full history.

### Review corrections before publication

- Preserve original paragraph spacing by default; offer an explicit 0–3 em content-only override and a control to restore the original. Include lists, definitions and block quotations. Save slider preferences on change rather than on every input event.
- Preserve reading position using throttled frame snapshots and a 1.2 s request deadline with a cached fallback; discard snapshots across navigation and book changes.
- Transfer dyslexia font bytes once per sandbox document and create the font blob inside the opaque frame. Check Greek typography in addition to Greek letters and Basic Latin; exercise cmap formats 4 and 12 and visible glyph rendering in Chrome.
- Never replay generation POST requests automatically after an ambiguous failure. Only read-only model-list GET requests may use proxy fallback. Validate Gemini key syntax and length in the local proxy.
