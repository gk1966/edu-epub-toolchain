# Changelog

All notable changes to Edu Ebook Reader are documented in this file.

The format is based on [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.2.0] - 2026-12-06

Beginner usability, accessibility, legal safety and optional AI. Previous version: 1.1.2 (Zenodo DOI: 10.5281/zenodo.24354140).

### Corrected (20 December 2026)
- The bundled book is the 20 December correction of version 1.1.0, which displays correctly in Thorium Reader (its 3D viewer pages are marked as whole pages, and boxes are not split between columns). The Reader shows the book as before.
- Offline cache renamed `edu-ebook-reader-v33-1.2.0`, so installed copies fetch the corrected book. No other application file changed.

### Corrected (18 December 2026)
- Phones (480 px wide or less): the top-bar title is cut with an ellipsis instead of running under the toolbar buttons, and the logo keeps its size. Only `reader-ui.css` changed.
- The bundled book is the 18 December correction of version 1.1.0: its two videos have English and Greek subtitles (the Reader already supported `<track>`), and in its 3D viewers the author credit no longer covers the first label of the bottom bar.
- Offline cache renamed `edu-ebook-reader-v32-1.2.0`, so installed copies fetch the corrected files. No other application file changed.

### Corrected (11 December 2026)
- The bundled `demo-sp-hybridization-v1.1.0.epub` is replaced by the corrected build of the same version: its title page now shows the author's department, school and university instead of bracketed placeholders left over from the anonymous review copy, and the placeholder line is removed from its cover. No other content of the book changed.
- The bundled book's quiz works again: **Check answer** and **Reset quiz** did nothing because the quiz script in the 1.1.0 build contained `&gt;` in place of `>`, which the Reader, reading chapters as HTML, does not decode. Only the quiz page of the book changed.
- Layout: the action bar (Beginner guide, Accessibility settings, Keyboard shortcuts, Set up optional AI, AI reading help, Erase API keys, Delete local data) was hidden behind the book on wide screens, and on screens up to 860 px wide an open book was squeezed into a 150 px strip under a large progress bar. The bar now has its own row; on narrow screens it is one row that scrolls sideways and the book fills the remaining height. Only `reader-ui.css` changed.
- Offline cache renamed `edu-ebook-reader-v31-1.2.0` (was v28 at release, v29 after the title-page correction, v30 after the quiz correction), so installed copies fetch the corrected files. No other application file changed.
- The files of the 1.2.0 Zenodo record were replaced within Zenodo's 30-day correction period; the DOI is unchanged. Checksums quoted in `RELEASE_VALIDATION.md` and in `validation/` refer to the build before this correction.

### Added
- Four-step first-run **Beginner guide** (open a book, accessibility settings, read aloud, optional AI), bilingual, reopenable.
- **Keyboard shortcuts** dialog (`?` or button): Alt+O open, Alt+T contents, Alt+F search, Alt+B bookmark, Alt+M bookmarks, Alt+←/→ previous/next; option to disable the single-character `?` shortcut; shortcuts work while focus is inside the book.
- Shared **Accessibility settings** applied inside the book: contrast and dark themes, text size up to 200 %, numeric letter spacing, word spacing, paragraph spacing, line height, a dyslexia reading font (OpenDyslexic, OFL-1.1, with Greek), reduced motion. The sidebar font list keeps a "Latin readability (Atkinson)" option (Atkinson Hyperlegible, OFL-1.1).
- **Read aloud** rebuilt on a shared sentence queue: whole section (the 12,000-character limit is removed), sentence highlighting in the book, current sentence shown beside the controls, voice and speed selection, pause/resume/stop; stops on navigation.
- Optional **AI reading help** — Explain, Summarize, Simplify — for a selected or pasted passage, with Google Gemini, OpenRouter free models, Groq, Mistral AI or local Ollama; four-step provider guide with key instructions; disclosure per provider; preview of the exact text before each request; answers as plain text with a visible "AI-generated suggestion — please review" label; never written into the book.
- **Erase API keys** and **Delete local data** (positions, bookmarks, notes, preferences, AI settings and keys).
- Optional local server with Content Security Policy and allow-listed same-origin AI proxy; `start-windows.cmd` (not needed for reading; see "start-up by double-click" below).
- New demonstration book `demo-sp-hybridization-v1.1.0.epub` (Babylon.js edition, CC BY-NC 4.0).
- Interface translations in `i18n/en.json` and `i18n/el.json`.
- Documentation: `PRIVACY.md`, `AI_DISCLAIMER.md`, `ACCESSIBILITY.md`, `THIRD_PARTY_LICENSES.md`; updated `LEGAL_NOTE.md` and `MANUAL_TEST_CHECKLIST.md`.
- Automated tests run with `npm test` in the workspace: axe-core/jsdom checks, keyboard and navigation regressions, all sample formats, PDF permission handling, read-aloud, AI consent and cancellation, key isolation, server/proxy.

### Changed
- Code split into ES modules (`reader-ui.js`, `navigation.js`, `reader-dom.js`) and shared modules reused from Edu EPUB Creator.
- Offline cache: explicit bounded list of app files; provider/API traffic, query URLs and opened books are never cached. Cache renamed `edu-ebook-reader-v28-1.2.0`.
- Third-party notices now record exact versions (JSZip 3.10.1, PDF.js 5.6.205, DOMPurify 3.5.1, Atkinson Hyperlegible 1.006, OpenDyslexic 0.990, Babylon.js 9.6.2, three.js r160).

### Fixed
- Non-linear EPUB spine items remain reachable through links without becoming extra chapters during sequential reading.
- Malformed proxy payloads return HTTP 400 without contacting a provider.
- Search submission now has the descriptive bilingual label Search / Αναζήτηση.
- **Open file** could not be reached with the keyboard (it was a label for a hidden input).
- `aria-label` on a generic `div` (the features list is now a labelled `role="group"`).
- Range sliders did not announce their value (`aria-valuetext` added).
- Colour-only security status dots are hidden from assistive technology; the text carries the meaning.
- "Readable" font stack named a font that was not bundled.
- Blob URLs of previous books were not revoked (memory leak).
- First offline start could miss `app.js`/`styles.css` because of query-string URLs.
- Reading settings from 1.1.2 were lost after a restart: the Sepia theme became Paper and text sizes of 78–98 % became 100 %. The Reader's own settings now take precedence over the shared profile, and the shared settings panel no longer overwrites Sepia or a smaller size.
- The interface opened in Greek in a Greek browser; as in 1.1.2 it now starts in English unless the user chose another language.
- Alt+O/F/T/B/M did not work with a Greek keyboard layout; shortcuts now use the physical key (`event.code`). The shortcuts dialog explains the Alt+←/→ and Alt+F conflicts with browser keys on Windows.
- Escape moved focus to the menu button even when the sidebar was closed.
- Changing text size or line height stopped read-aloud on every slider step; the book is now re-rendered after a short pause and speech continues while the same chapter stays open.
- A speech-synthesis error left Pause/Resume/Stop enabled (shared TTS module now reports the end).
- Book content can no longer trigger the file picker through the message bridge; Alt+O inside a book moves focus to the Open button.

### Security
- Book content stays in an opaque-origin sandbox; a source-checked message bridge provides readable text, selection and shortcuts without giving the book access to the app origin or keys.
- API keys are excluded from notes exports and books (covered by tests).

### Security — final review (before release)
- Book chapters and previews are rendered in **`sandbox-frame.html`**, loaded in `<iframe sandbox="allow-scripts">` **without** `allow-same-origin`, with its own CSP, which includes `default-src 'none'; script-src 'self' blob:; script-src-attr 'none'; img-src blob: data:; connect-src blob:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'` (plus `sandbox allow-scripts; frame-ancestors 'self'` as HTTP headers). Scripts of interactive books run only there, as local `blob:` scripts.
- The main page CSP no longer allows `'unsafe-inline'`, `blob:` or `data:` scripts: it is now `script-src 'self'; script-src-attr 'none'`, with `frame-src 'self'`. Until this release the Reader's server sent no `script-src-attr 'none'` at all.
- **DOMPurify 3.5.1** is bundled locally (`shared/vendor/purify.es.mjs`, Apache-2.0 OR MPL-2.0) and replaces the hand-written sanitiser.
- Frame messages are accepted only from origin `null`, from the expected window and with the current load identifier.

### Accessibility — final review (before release)
- **Paragraph spacing** setting (0–3 em, original spacing by default; optional override, `aria-valuetext`) in the shared Accessibility settings, applied inside the book through the frame message bridge.
- **Reading position is kept when settings change.** The Reader records the first visible paragraph and its offset before re-rendering and restores it afterwards (scroll-ratio fallback), without moving keyboard focus; late replies from a previous navigation are ignored. Text shown outside the frame keeps its position too.
- The **dyslexia reading font** is now **OpenDyslexic Regular 0.990** (SIL OFL 1.1). A `cmap` check confirms all 70 assigned Greek characters U+0386–U+03CE and 95 Basic Latin characters; the font is embedded into the opaque frame from the local file.

### Fixed — final review (before release)
- The local server tries ports **4173–4182** automatically when 4173 is busy (as the Creator does) and prints `eBook Reader:` with the real address. Previously it stopped with a "port in use" error, and one message still named the Creator and its port 4184.
- **Google Gemini** works as documented: direct native `/v1beta` call from the browser, no automatic generation POST replay; only read-only model-list GET may fall back to the local proxy after a network/CORS failure.
- **Node.js 22** minimum documented and enforced (`engines` `>=22`, `.nvmrc`, version check in `start-windows.cmd`).
- Documentation and Zenodo/CFF metadata now describe exactly what the code does: OpenDyslexic dyslexia font and paragraph spacing named; Atkinson described only as the optional "Latin readability" font; book files are not stored in the browser, and text leaves the device only with an approved AI request or an online read-aloud voice; OpenRouter and Ollama read-only GET requests may fall back to the local proxy; downloads from book content are blocked by the sandbox; browser coverage is stated precisely (at that stage only headless Chrome had been tested; see the double-click entry below for the later Edge and Firefox checks).

### Fixed — start-up by double-click (before release)
- **Works again by double-clicking `index.html` (`file://`)**, without Node.js and without a server, as version 1.1.2 did. The pre-release builds of 1.2.0 loaded ES modules (`type="module"`), which browsers block on `file://`, so no button reacted.
- `index.html` now loads **one classic script**, `app.bundle.js`, generated from the unchanged ES-module source by the developer tool `tools/build-file-bundle.mjs` (no new dependencies; end users never run it). Interface translations and provider settings are embedded in the bundle; the fonts are embedded in `fonts.bundle.js`; nothing local is loaded with `fetch` under `file://`.
- PDF under `file://` uses classic builds of PDF.js (`vendor/pdf.classic.js`, `vendor/pdf.worker.classic.js`) with the worker on the main thread. EPUB (both demonstration books, including their 3D viewers), TXT, Markdown, HTML, DOCX, ODT, FB2, CBZ and PDF open after a double-click.
- Under `file://` books are shown in the generated **`sandbox-file.html`** (embedded frame runtime, exact CSP hash, `connect-src blob:`), still in `<iframe sandbox="allow-scripts">` without `allow-same-origin`.
- Features that cannot work on `file://` show a short **message in English and Greek** instead of failing silently: installing as an app (PWA), Groq and Mistral (need the local proxy), Ollama (refuses pages opened from disk), a PDF that cannot be opened, a blocked reading frame. **Remember** for API keys is switched off on `file://`, because other local files could read permanently stored keys. Nothing is sent in these cases. Google Gemini and OpenRouter are not blocked on `file://`: their requests go directly from the browser to the provider (a real key and internet access are needed; real calls are not part of the automated tests).
- `start-windows.cmd` and the local server remain, as an **optional** way to install the Reader as an app and to use Groq, Mistral or Ollama through the local proxy.
- The **Beginner guide** closes as soon as a file is chosen (it used to stay in front of the book), and choosing a file or pressing **Close** records that the guide was seen, so it does not reopen at the next start.
- New automated checks: `npm run test:file` opens `index.html` from `file://` in a real headless Chrome or Edge (no server, no relaxed file-access flags), uses the real file chooser, opens both demonstration books and the TXT, Markdown, DOCX, PDF, HTML, ODT, FB2 and CBZ samples, checks the guide behaviour, the OpenDyslexic font and the bilingual notices, fails on script, CSP or local-`fetch` errors, and stops by itself (watchdog 240 s). When Firefox is installed, the same command also opens both applications from `file://` in Firefox through WebDriver BiDi (start-up, the guide's file chooser, the visible text of both demonstration books, the other formats, OpenDyslexic and the guide behaviour). `npm run package` runs these checks with `--require-browser` before it writes the archives. `tests/unit/file-mode-static.test.mjs` (in `npm test`) checks that no page uses `type="module"`, that every script parses as a classic script and that the bundles are up to date.
- The version number stays **1.2.0**, because 1.2.0 had not been published yet.

### Fixed — 3D models and double-click details (before release, 6 December 2026)
- **3D models of the demonstration book did not load.** The book frame's policy had been tightened to `connect-src 'none'`, which blocked the molecule models that the book reads from its own in-memory `blob:` files; all four 3D sections of `demo-sp-hybridization-v1.1.0.epub` showed a black area with "Unable to load from blob:…", both after a double-click and with `start-windows.cmd`. The frame now uses `connect-src blob:`, as Reader 1.1.2 did: books can read only their own in-memory files, never the network or local files. The browser check no longer ignores this error and now requires the models to load.
- `install.html` opened by double-click now disables the install button and points to `start-windows.cmd`, like Edu EPUB Creator (it suggested an "online link" before).
- A PDF that cannot be opened after a double-click now shows the same bilingual hint (English/Greek) as when the PDF component itself cannot load, instead of a raw technical message. A password-protected PDF is not opened (no password prompt, no bypass) and shows a clear message in the interface language.
- Apple FairPlay books marked only by `META-INF/sinf.xml` are also refused (with Adobe `rights.xml`, Readium LCP and real encryption, as before).
- Offline cache renamed `edu-ebook-reader-v28-1.2.0`.

### Known limitations
- The automated Firefox checks do not cover its 3D (WebGL) rendering or assistive technology; these, and a check with the visible (not headless) browsers, are in `MANUAL_TEST_CHECKLIST.md`.
- On `file://` some browsers share stored data (settings, positions, notes) between all local files; data stored by the double-click version and by the local server are separate.
- On `file://` PDF parsing runs on the main thread, so large PDFs can freeze the interface for a while; the optional server uses a separate Worker.
- Manual evaluation (NVDA, Narrator, contrast, zoom, WebGL, real voices) and live provider tests, including real Gemini and OpenRouter calls from a page opened by double-click, are pending; see `MANUAL_TEST_CHECKLIST.md`.
- The documentation of the separate sp-hybridization 1.1.0 package still tells readers to start Edu Ebook Reader with Node.js and `start-windows.cmd`. That package was not changed in this round; with Reader 1.2.0 the double-click start also works.
- The "Latin readability (Atkinson)" font option has no Greek glyphs (use the dyslexia font or the system font for Greek). No OCR for scanned PDFs.
- The consent preview is read-only; to change the text, cancel and edit the passage field.
- Downloads started by book content (for example "save PNG" in the 3D viewers of the demonstration book) are blocked by the sandbox (`allow-scripts` without `allow-downloads`).

## [1.1.2] - 2026-11-18

### Fixed
- Chapter documents keep the attributes of their `body` element (`id`, `class`, `lang`, `dir`, `epub:type`, `data-*`, `style` and others). Until now only the contents of `body` were carried into the displayed document, so publication scripts and style rules that depended on an attribute of `body` did not work.

### Changed
- Service-worker cache renamed to `edu-ebook-reader-v19-1.1.2`.

## [1.1.1] - 2026-11-05

### Changed
- PDF permission flags are respected. The page text (the "Text of this page" box, search and read-aloud) is extracted only when the PDF allows copying or text extraction for accessibility; otherwise a message explains why it is not shown. No restriction is removed and no password handling was added.
- Zenodo archive: the bundled demonstration is `demo-sp-hybridization-v3.0.epub` (English, CC BY-NC 4.0), with a keyboard correction of its 3D viewer (arrow keys used to rotate a model are no longer passed on to the reading system).
- Copyright and author fields name Georgios Korakakis, and the About dialog again shows the developer, affiliation and ORCID (they had been removed for an anonymous review).
- Service-worker cache renamed to `edu-ebook-reader-v18-1.1.1`.

## [1.1.0] - 2026-11-01

### Added
- Skip link to the reading area; visually hidden `h1` with the book title while a book is open.
- Polite live announcements: "Section n of N: title" for EPUB, "Page n of N" for PDF and CBZ.
- "Accessibility of this book" panel generated from schema.org accessibility metadata, the conformance claim (`dcterms:conformsTo`, `a11y:certifiedBy`) and hazards, after the structure of the W3C Accessibility Metadata Display Guide.
- Manifest fallback chains: a "Text version" button switches between an interactive document and its XHTML fallback; the choice persists across sections.
- PDF: the canvas has `role="img"` and a page label; the page's own text layer is shown in an expandable "Text of this page" box.
- `demo-sp-hybridization-el-v3.0-accessible.epub` (Greek, CC BY-NC 4.0; not included in the 1.1.1 Zenodo archive).

### Changed
- Chapter documents keep the `lang`, `xml:lang`, `dir` and `class` of their root element; the publication language is used when a chapter has none.
- The reader theme and reduced-motion preference are passed to the content (`data-theme`, `data-reader-theme`, `color-scheme`, `data-reduced-motion`).
- Documents with a `canvas`, `role="application"` or `.stage` use the full width of the reading area.
- On screens wider than 860 px the previous/next arrows sit in their own margin.
- Links to a fragment of the same document scroll to the target and move focus to it without reloading the section.
- Read aloud uses the language of the section on screen and reads the text version when it is shown.
- The iframe title is the section title; after navigation focus moves to the start of the new section.
- The contents are a `nav` landmark with `aria-current="page"`; the book-panel button has `aria-controls`/`aria-expanded`; Esc closes the panel on small screens.
- Interface language defaults to the browser language (Greek or English).
- Service-worker cache renamed to `edu-ebook-reader-v17-1.1.0`.

### Fixed
- Global visible focus outline; contrast fixes in the night and high-contrast themes.
- XML files starting with a UTF-8 byte-order mark are parsed; error messages no longer say "EPUB" for non-EPUB files.

### Removed
- Redundant `allowfullscreen` attribute (the `allow` attribute already grants fullscreen).

### Review corrections before publication

- Preserve original paragraph spacing by default; offer an explicit 0–3 em content-only override and a control to restore the original. Include lists, definitions and block quotations. Save slider preferences on change rather than on every input event.
- Preserve reading position using throttled frame snapshots and a 1.2 s request deadline with a cached fallback; discard snapshots across navigation and book changes.
- Transfer dyslexia font bytes once per sandbox document and create the font blob inside the opaque frame. Check Greek typography in addition to Greek letters and Basic Latin; exercise cmap formats 4 and 12 and visible glyph rendering in Chrome.
- Never replay generation POST requests automatically after an ambiguous failure. Only read-only model-list GET requests may use proxy fallback. Validate Gemini key syntax and length in the local proxy.
