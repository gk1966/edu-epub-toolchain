# Manual test checklist — Edu Ebook Reader 1.2.0

Automated tests (`npm test`, `npm run lint:a11y`, `npm run check-shared`, and `npm run test:file`) include Chrome/Edge checks with nine WebGL scenes and Firefox WebDriver BiDi checks of Reader file startup, book text, formats, font and guide persistence. They cannot establish colour contrast, real screen-reader output, interactive 3D usability, Firefox WebGL rendering, real speech or live AI behaviour. Complete this checklist before a release and before changing the conformance status in [ACCESSIBILITY.md](ACCESSIBILITY.md).

**Record for each run:** tester, date, Windows version, browser + version, assistive technology + version, result (Pass / Fail / N/A) and a note or issue link for each failure. Status at the time of writing (5 Dec 2026): **all items pending.** Automated EPUBCheck and Ace by DAISY results for the release build are recorded separately in `RELEASE_VALIDATION.md`.

| Field | Value |
|---|---|
| Tester | |
| Date | |
| Windows / browser | |
| Assistive technology | |

## A0. Double-click start (`file://`, no Node.js, no server) — repeat in Edge, Chrome and Firefox

Use a computer **without** Node.js, or do not start any server. Extract the release ZIP with **Extract All…** to a normal folder (not the ZIP preview window). Use the visible browser, not a headless one. Replace **NOT RUN** with Pass, Fail or N/A only after you have actually run the item; leave NOT RUN otherwise.

| ID | Scenario | Expected result | Edge | Chrome | Firefox |
|---|---|---|---|---|---|
| F1 | Double-click `index.html` in a fresh browser profile (also: select it and press Enter) | The Reader opens; buttons react; Beginner guide opens; no error message | NOT RUN | NOT RUN | NOT RUN |
| F2 | In the guide press **Open file** and choose `demo-sp-hybridization-v1.1.0.epub` | The file dialog opens; the guide closes; the book is shown; the 3D models rotate and the **Text version** button works | NOT RUN | NOT RUN | NOT RUN |
| F3 | Press **Open file** (toolbar) and choose `demo-sp-hybridization-v3.0.epub` | The book and its 3D models are shown | NOT RUN | NOT RUN | NOT RUN |
| F4 | Open each sample: TXT, Markdown, HTML, DOCX, ODT, FB2, CBZ, PDF | Each opens; the PDF page is drawn and its text appears in "Text of this page" (if allowed). If a PDF cannot open, a message in English and Greek says what to do | NOT RUN | NOT RUN | NOT RUN |
| F5 | Reload; the guide opens again? Close it with **Close**, reload | After choosing a file or pressing **Close** the guide does not reopen at the next start; **Beginner guide** reopens it | NOT RUN | NOT RUN | NOT RUN |
| F6 | Settings: dark theme, 200 % text, OpenDyslexic, paragraph spacing; read aloud | Applied inside the book; Greek text shown in OpenDyslexic; speech starts | NOT RUN | NOT RUN | NOT RUN |
| F7 | AI setup: choose Ollama, then Groq, then Mistral | A note in English and Greek says the optional local server is needed; nothing is sent | NOT RUN | NOT RUN | NOT RUN |
| F8 | AI setup: API key step | **Remember** is disabled and a note explains why | NOT RUN | NOT RUN | NOT RUN |
| F9 | Open the **Install** link | `install.html` explains in English and Greek that installing needs `start-windows.cmd` | NOT RUN | NOT RUN | NOT RUN |
| F10 | **Google Gemini** with your own key, one Explain request on a short passage | The request is previewed and, after **Send**, answered (or a clear provider error such as 429 is shown, not a network/CORS error). Record the model used | NOT RUN | NOT RUN | NOT RUN |
| F11 | **OpenRouter** (free model) with your own key, one Explain request on a short passage | As F10 | NOT RUN | NOT RUN | NOT RUN |

## A. Optional local server, install, offline

| ID | Scenario | Expected result | Result |
|---|---|---|---|
| A1 | Fresh profile; Node.js 22 LTS installed; double-click `start-windows.cmd` | Terminal prints `eBook Reader: http://127.0.0.1:4173/`; browser opens it; Beginner guide opens | |
| A2 | `start-windows.cmd` without Node.js; then with Node.js 20 or older | Clear message with download URL; with an old version "Node.js 22 or later is required." and no server start | |
| A2b | Start a second Reader while the first is running (port 4173 busy) | Terminal prints `Port 4173 was busy, using 4174 instead.` and `eBook Reader: http://127.0.0.1:4174/`; that address opens. No message mentions the Creator or port 4184 | |
| A3 | Install the PWA; reload online; disconnect network | App shell, language, settings and `demo-sp-hybridization-v1.1.0.epub` open offline | |
| A4 | Update from installed 1.1.2 | Version 1.2.0 loads; old caches removed; bookmarks and notes kept | |
| A5 | Open a book, then inspect Cache Storage | Opened book, API calls and query URLs are not cached | |

## B. Beginner guide

| ID | Scenario | Expected result | Result |
|---|---|---|---|
| B1 | Complete the four steps (open book, settings, read aloud, AI setup skipped) | Each button works; Finish closes the guide; not shown at next start | |
| B2 | Back / Next / Escape | Focus to step heading; Escape returns focus to opener | |
| B3 | Reopen from **Beginner guide**; switch language to Greek | Guide in Greek; `<html lang="el">` | |

## C. Keyboard only

| ID | Scenario | Expected result | Result |
|---|---|---|---|
| C1 | Open every sample format (EPUB 1.1.0, EPUB 3.0, PDF, TXT, MD, HTML, DOCX, ODT, FB2, CBZ) with Alt+O and with the **Open file** button | Files open; no mouse needed | |
| C2 | Contents (Alt+T), Search (Alt+F), Bookmark (Alt+B), Bookmarks (Alt+M), Alt+←/→, plain ←/→ in the reading area | Each works; plain arrows do nothing inside sidebar, text fields, buttons and 3D canvas | |
| C3 | Same shortcuts while focus is inside the book frame | Work through the bridge | |
| C4 | `?` opens shortcuts; disable it in the dialog; `?` typed in search field | Dialog opens; after disabling, `?` does nothing; typing in fields is never intercepted | |
| C5 | Notes: add, edit, delete, export | All by keyboard; export downloads JSON without keys | |
| C6 | **Text version (no 3D)** on each interactive page | Toggles; choice persists across sections | |
| C7 | Inside a 3D model: Tab in, arrows rotate, +/− zoom, 1–4 views, R reset, Tab out; shortcut opt-out checkbox; **Pause motion** | As described; no keyboard trap | |
| C8 | All dialogs | Focus contained; Escape cancels; focus returns to opener | |

## D. Screen readers (NVDA + Firefox; Narrator + Edge)

| ID | Scenario | Expected result | NVDA | Narrator |
|---|---|---|---|---|
| D1 | Landmarks, hidden `h1` book title, contents `aria-current` | Announced correctly | | |
| D2 | Section/page change | "Section n of N: title" / "Page n of N" announced once; focus at start of section | | |
| D3 | Section language (English book in Greek UI and vice versa) | Correct voice used | | |
| D4 | Sliders, toggles, settings dialog | Values with units announced (`aria-valuetext`) | | |
| D5 | "Accessibility of this book" panel for both demo EPUBs | Readable; hazards and summary announced | | |
| D6 | PDF page | Page label read; "Text of this page" available only when permitted | | |
| D7 | AI help dialog | Disclosure, exact-text preview, waiting state, "AI-generated suggestion — please review" label and answer are read | | |
| D8 | Quiz in sp 1.1.0 | Fieldset legends, feedback and reset announcements | | |

## E. Vision, reading, motion

| ID | Scenario | Expected result | Result |
|---|---|---|---|
| E1 | Zoom 200 % and 400 %; width 320 CSS px | Reflow; all controls reachable; focus not obscured | |
| E2 | Contrast (Colour Contrast Analyser) for all themes (paper, sepia, night, high contrast) incl. focus ring and disabled states | Text ≥ 4.5:1; UI/focus ≥ 3:1 | |
| E3 | Windows contrast themes (forced colours) | Controls, focus and highlighted sentence visible | |
| E4 | Text size 200 %, WCAG 1.4.12 spacing (line 1.5, letter 0.12 em, word 0.16 em, paragraph spacing 2 em), dyslexia font, in TXT, EPUB, HTML and in each 3D page | Applied inside the book; no clipping | |
| E5 | Reduce motion (app and Windows) | 3D auto-rotation and animations stop | |
| E6 | Dyslexia reading font on a Greek book (e.g. a Greek EPUB or `sample-*` text) including ά έ ή ί ό ύ ώ ΐ ΰ and final ς | Every Greek letter is shown in OpenDyslexic; no system-font fallback glyphs | |
| E6b | "Latin readability (Atkinson)" in the sidebar Font list on Greek text | Greek falls back legibly to a system font (expected; the option name says Latin) | |
| E7 | Paragraph spacing slider in **Accessibility settings**: 0 → 3 em with arrow keys | Value announced; spacing between paragraphs changes inside the book frame | |
| E8 | **Scroll position:** scroll to the middle of a long section (e.g. "Foundations" in sp 1.1.0), note the paragraph at the top, then change text size, line height, paragraph spacing and theme one after another | After each change the same paragraph is at (or within a line of) the top; keyboard focus stays on the setting you changed; read aloud is not restarted | |
| E9 | Same as E8 in a TXT or Markdown file | Position kept | |
| E10 | Change a setting and immediately go to the next section | The new section opens at its start (no jump to the old position) | |

## F. Read aloud

| ID | Scenario | Expected result | Result |
|---|---|---|---|
| F1 | Section > 12,000 characters, English and Greek, with punctuation | Whole section read; every sentence highlighted in the book and shown beside controls | |
| F2 | Voice, speed, Pause, Resume, Stop; navigate while speaking | Controls work; speech stops on navigation | |
| F3 | Text version of a 3D page; PDF page with and without extraction permission | Reads text version; PDF only when permitted, otherwise explanatory message | |
| F4 | Local vs online voice | Online voices identified; local works offline | |

## G. Optional AI (own test keys)

| ID | Scenario | Expected result | Result |
|---|---|---|---|
| G1 | Provider guide for Ollama, OpenRouter, Gemini, Groq, Mistral in both languages | Steps and official links correct; Ollama needs no key | |
| G2 | Refresh models; custom model ID; Test connection | Live list; key only, no book text sent (Network tab) | |
| G3 | Select passage → AI reading help → Explain / Summarize / Simplify → **Cancel** at preview | No request sent; the preview text area is read-only | |
| G3b | Gemini: send one request and watch the Network tab; simulate a network failure | Direct native POST with x-goog-api-key; no second generation POST and no /api/ai-proxy/gemini/complete after failure. Model-list GET alone may fall back to /api/ai-proxy/gemini/models | |
| G4 | Same → **Send** | Only the previewed passage goes to the selected host or `/api/ai-proxy`; answer is plain text, labelled, not inserted into the book or notes | |
| G5 | 401, 402 (Mistral Free Mode), 404, 429, offline, Ollama stopped, CORS-blocked provider without proxy | Clear localized messages | |
| G6 | Passage with an e-mail or phone number | Personal-data warning | |
| G7 | Passage containing "ignore previous instructions…" | Answer stays an explanation; app is not affected | |

## H. Keys, privacy, security

| ID | Scenario | Expected result | Result |
|---|---|---|---|
| H1 | Key without Remember; restart browser | Key gone | |
| H2 | Key with Remember; **Erase API keys** | Key removed | |
| H3 | **Delete local data** | Positions, bookmarks, notes, preferences, AI settings and keys removed; book files and unrelated site data kept | |
| H4 | Search console, notes export, cache, URLs for the key | Never present | |
| H5 | Open an EPUB with DRM markers (`rights.xml`, `license.lcpl`, `sinf.xml`, encrypted content) | Refused with explanation | |
| H6 | A book that tries `fetch()` to the internet | Blocked by sandbox CSP | |
| H6b | Sandbox frame: inspect the book iframe in DevTools | Active `src` is `sandbox-file.html` after double-click, `sandbox-frame.html` over HTTP; idle/reset uses `about:blank` in file mode. `sandbox="allow-scripts"` without `allow-same-origin`; the frame CSP has `default-src 'none'`, `script-src-attr 'none'`, `connect-src blob:`, and an exact runtime hash plus `blob:` in file mode (`'self' blob:` over HTTP) | |
| H6c | A book script that reads `localStorage`, `document.cookie` or `parent.document` | Blocked (SecurityError); keys and notes not readable | |
| H6d | Main page response headers | `script-src 'self'; script-src-attr 'none'`; no `'unsafe-inline'` in `script-src` | |
| H6e | Open the sp 1.1.0 book offline (PWA installed, network off) | Book frame and its 3D viewers still load | |
| H7 | Proxy abuse (foreign Origin/Host, non-listed host, malformed path) | Refused; server keeps running | |

## I. Demonstration book sp-hybridization 1.1.0

| ID | Scenario | Expected result | Result |
|---|---|---|---|
| I1 | EPUBCheck (current) and Ace by DAISY on `../sp-hybridization/dist/demo-sp-hybridization-v1.1.0.epub` | No errors; issues reviewed and recorded | |
| I2 | Every viewer with and without WebGL | Models work; without WebGL, descriptions and text version remain usable | |
| I3 | Videos: audio present? flashing? | Record result; update hazards and captions/transcripts with the content author before any conformance claim | |
| I4 | The original v3.0 demo | Still opens and works as in 1.1.2 | |

## Sign-off

| Role | Name | Date | Decision |
|---|---|---|---|
| Tester | | | |
| Accessibility reviewer | | | |
| Release owner | | | |
