# Manual test checklist — Edu EPUB Creator 0.6.0

Automated tests (`npm test`, `npm run lint:a11y`, and `npm run test:file` in headless Chrome/Edge and, through WebDriver BiDi, headless Firefox) check start-up from `file://`, the file choosers, imports, the preview and the EPUB export. They cannot check the visible browsers, colour contrast, real screen-reader output, real speech, or live AI providers. Complete this checklist before publishing a release or changing the conformance status in [ACCESSIBILITY.md](ACCESSIBILITY.md).

**Record for each run:** tester, date, Windows version, browser + version, assistive technology + version, result (Pass / Fail / N/A) and a note or issue link for every failure. Status at the time of writing (5 Dec 2026): **all items pending.**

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
| F1 | Double-click `index.html` in a fresh browser profile (also: select it and press Enter) | The app opens in English; buttons react; no error message | NOT RUN | NOT RUN | NOT RUN |
| F2 | Switch the language to Greek and back | The whole interface changes language | NOT RUN | NOT RUN | NOT RUN |
| F3 | **Open JSON** with a saved project; **Beginner guide** | The file dialog opens and the project loads; the guide opens and closes | NOT RUN | NOT RUN | NOT RUN |
| F4 | Add a chapter; import a DOCX, a Markdown file, an HTML file and an EPUB; insert an image | Content appears in the editor; images keep their alt-text prompt | NOT RUN | NOT RUN | NOT RUN |
| F5 | **Preview** tab with dark theme and OpenDyslexic | The chapter is shown in the preview with the settings applied | NOT RUN | NOT RUN | NOT RUN |
| F6 | Export EPUB; open it in Edu Ebook Reader (double-click mode) | The EPUB is downloaded and opens | NOT RUN | NOT RUN | NOT RUN |
| F7 | AI setup: choose Ollama, then Groq, then Mistral | A note in English and Greek says the optional local server is needed; nothing is sent | NOT RUN | NOT RUN | NOT RUN |
| F8 | AI setup: API key step | **Remember** is disabled and a note explains why | NOT RUN | NOT RUN | NOT RUN |
| F9 | Open the **Install** link | `install.html` explains in English and Greek that installing needs `start-windows.cmd` | NOT RUN | NOT RUN | NOT RUN |
| F10 | Reload the page | The autosaved project is restored (or the app asks you to save JSON) | NOT RUN | NOT RUN | NOT RUN |
| F11 | **Google Gemini** with your own key, one AI request on a short passage | The request is previewed and, after **Send**, answered (or a clear provider error such as 429 is shown, not a network/CORS error). Record the model used | NOT RUN | NOT RUN | NOT RUN |
| F12 | **OpenRouter** (free model) with your own key, one AI request on a short passage | As F11 | NOT RUN | NOT RUN | NOT RUN |

## A. Optional local server (installation as an app, AI proxy)

| ID | Scenario | Expected result | Result |
|---|---|---|---|
| A1 | Fresh Windows 11 user account, Node.js 22 LTS installed with defaults, double-click `start-windows.cmd` | Browser opens `http://127.0.0.1:4184/`; app loads | |
| A2 | Run `start-windows.cmd` without Node.js installed; then with Node.js 20 or older | Clear message with the Node.js download URL; with an old version "Node.js 22 or later is required." and the server does not start | |
| A2b | Occupy port 4184 (e.g. start a second copy), then start the app | The second copy uses 4185 (up to 4193) and opens that address | |
| A3 | With the server running, open the same project at `http://127.0.0.1:4184/` | Data from the double-click version is not shown there (separate storage); **Open JSON** moves the project | |
| A4 | Load once, stop the server, reload | Offline app shell, translations, settings and font work; AI shows an understandable error | |
| A5 | Upgrade from a 0.5.4 installed PWA | New version loads; old cache removed; autosaved project still opens | |

## B. Beginner guide

| ID | Scenario | Expected result | Result |
|---|---|---|---|
| B1 | Complete all six steps with a new book (title, own author name, language, licence, two chapters, one image, summary, hazards) | Export succeeds; EPUB opens in Edu Ebook Reader | |
| B2 | Try to export with empty author / an image without alt / an interactive chapter without text version | Export is blocked with a clear, focusable error list | |
| B3 | Mark an image as decorative | Exported `<img alt="">`; no error | |
| B4 | Back / Next / Escape in every step | Focus moves to the step heading; Escape closes and focus returns to **Beginner guide** | |
| B5 | Switch interface to Greek during the guide | All texts change; `<html lang="el">`; screen reader uses a Greek voice | |

## C. Keyboard only (no mouse)

| ID | Scenario | Expected result | Result |
|---|---|---|---|
| C1 | Tab through the whole page | Logical order; every control reachable; focus always visible and not hidden behind the header | |
| C2 | Open JSON, Choose image, Add assets via Enter/Space | File dialogs open | |
| C3 | Editor tabs with ←/→/Home/End | Tabs change; selected state announced | |
| C4 | Chapter list: select, reorder, rename | Current chapter announced; no keyboard trap | |
| C5 | Asset list: Enter/Space inserts asset; Enter on an image in the editor edits alt | Works; dialog returns focus | |
| C6 | Ctrl+S and Ctrl+E (no dialog open); same keys with a dialog open | Save / export; no action while a dialog is open | |
| C7 | All dialogs (guide, settings, AI setup, consent, confirm) | Focus trapped inside the modal; Escape cancels; focus returns to opener | |

## D. Screen readers

Run D1–D4 with **NVDA + Firefox** and with **Narrator + Edge** (optionally JAWS + Chrome).

| ID | Scenario | Expected result | Result NVDA | Result Narrator |
|---|---|---|---|---|
| D1 | Navigate by landmarks and headings | Header, tools navigation, editor regions announced with names | | |
| D2 | Every form field and button | Meaningful name, role, state (pressed/expanded/selected) | | |
| D3 | Status after save, export, errors, AI answer | Announced once via status/alert, without moving focus unexpectedly | | |
| D4 | AI setup and consent dialogs | Step "n of 4" and the exact-text preview are readable; AI label is read | | |

## E. Vision, reading and motion

| ID | Scenario | Expected result | Result |
|---|---|---|---|
| E1 | Browser zoom 200 % and 400 %; window 320 CSS px wide | Content reflows; no loss of function; no two-dimensional scrolling except the source editor | |
| E2 | Measure contrast (e.g. Colour Contrast Analyser) for text, borders, focus ring, disabled and hover states in Default, High contrast and Dark | Text ≥ 4.5:1 (large ≥ 3:1); UI components and focus ≥ 3:1 | |
| E3 | Windows contrast themes (forced colours) | All controls and focus visible; no meaning lost | |
| E4 | Text spacing to WCAG 1.4.12 values (line height 1.5, letter 0.12 em, word 0.16 em) and size 200 % | No clipped or overlapping text | |
| E5 | Dyslexia reading font on English and Greek text (interface, visual editor and Preview tab), including accented vowels (ά έ ή ί ό ύ ώ ΐ ΰ) and final ς | All letters, Greek included, are shown in OpenDyslexic; no fallback glyphs | |
| E6 | Reduce motion in app and in Windows ("Show animations" off) | No animations or transitions | |
| E7 | Paragraph spacing: move the slider from 0 to 3 em with the arrow keys; set 2 em | Screen reader announces the value; space between paragraphs changes in the interface, the visual editor and the Preview tab; with 2 em and the other E4 values no text is clipped or overlapping | |
| E8 | Change paragraph spacing, close and reopen the app | The value is kept; **Delete my local data** restores original spacing | |
| E9 | Switch to High contrast and to Dark, and turn on Reduce motion; open the Preview tab of a chapter with an animation | Interface, visual editor **and Preview** change: the Preview shows the chosen theme and its CSS animations/transitions stop. Switch back to Default: the Preview shows the book's own colours again. The exported EPUB is unchanged | |
| E10 | Repeat A1, E5, E7 and H8 in Microsoft Edge and in Mozilla Firefox | Same results as in Chrome; record browser versions (automated checks so far: headless Chrome and Edge, and headless Firefox for the `file://` start-up only) | |

## F. Read aloud

| ID | Scenario | Expected result | Result |
|---|---|---|---|
| F1 | Chapter longer than 12,000 characters, English and Greek | Entire chapter is read; current sentence highlighted | |
| F2 | Voice, rate, Pause, Resume, Stop; change chapter while speaking | Controls work; speech stops on chapter change | |
| F3 | Local vs online voices | Online voices are identified; local voice works offline | |

## G. Optional AI (use your own test keys)

| ID | Scenario | Expected result | Result |
|---|---|---|---|
| G1 | AI setup for each provider: Ollama, OpenRouter, Gemini, Groq, Mistral | With no saved AI choice, **Ollama** is preselected; key steps and official links shown in the chosen language; Ollama needs no key | |
| G2 | Refresh available models; type a custom model ID; Test connection | Live model list loads; no book content sent (check Network tab) | |
| G3 | AI suggestions → Cancel in the preview | No network request is made; the preview text area is read-only | |
| G4 | AI suggestions → Send | Only the previewed text goes to the selected host (or `/api/ai-proxy`); answer labelled "AI-generated suggestion — please review" | |
| G5 | Approve and apply / do not approve | Book changes only after approval; simplification keeps the original paragraph | |
| G6 | Error handling: wrong key (401), Mistral Free Mode (402), unknown model (404), quota (429), offline, Ollama stopped | Clear localized message; no automatic retry loop | |
| G7 | Personal data in the prompt (e-mail, phone number) | Warning shown in the preview | |
| G8 | Gemini: send one request and watch the Network tab; simulate a network failure | Direct native POST with x-goog-api-key; no second generation POST and no /api/ai-proxy/gemini/complete after failure. Model-list GET alone may fall back to /api/ai-proxy/gemini/models | |
| G9 | Screen reader during waiting and answer | "Waiting for AI…" and the answer are announced | |

## H. Keys, privacy and security

| ID | Scenario | Expected result | Result |
|---|---|---|---|
| H1 | Save key without "Remember"; close the browser; reopen | Key is gone | |
| H2 | Save key with "Remember"; reopen | Key present; **Delete all API keys** removes it | |
| H3 | Search project JSON, exported EPUB, autosave, console, service-worker cache and URLs for the key | Key never appears | |
| H4 | **Delete my local data** | Project, settings, keys, acknowledgements removed; exported files untouched | |
| H5 | Proxy abuse: POST to `/api/ai-proxy` with another Origin/Host or a non-listed destination; malformed URL `/%E0%A4%A` | Request refused; server keeps running | |
| H6 | Import HTML/EPUB containing `<img src=x onerror=alert(1)>` and a `javascript:` link | No script runs; link removed or rejected | |
| H7 | Network tab during normal editing (no AI) | No request leaves `127.0.0.1` | |
| H8 | Sandbox frame: in the Preview tab, inspect the iframe (DevTools → Elements) | `src` is `sandbox-frame.html`; `sandbox="allow-scripts"` without `allow-same-origin`; response headers of `sandbox-frame.html` contain its own CSP with `default-src 'none'` and `connect-src blob:` | |
| H9 | Preview a chapter containing `<script>fetch('https://example.org')</script>` and `<script>localStorage.getItem('x')</script>` | Both are blocked (CSP violation / SecurityError in the console); nothing reaches the network; the app keeps working | |
| H10 | Preview an interactive chapter with an inline `<script>` that changes the page | The script runs inside the preview only; inline `onclick=` attributes do not run (expected) | |
| H11 | Main page response headers | `script-src 'self'; script-src-attr 'none'`; no `'unsafe-inline'` in `script-src` | |

## I. Exported EPUB

| ID | Scenario | Expected result | Result |
|---|---|---|---|
| I1 | Export a text-only book, a book with images, and a book with a scripted chapter + text equivalent | All three open in Edu Ebook Reader and in another EPUB 3 reader (e.g. Thorium) | |
| I2 | EPUBCheck (current release) on all three | No errors; review warnings | |
| I3 | Ace by DAISY on all three | No violations, or each documented and justified | |
| I4 | Metadata: `accessMode`, `accessModeSufficient`, features, hazards, summary present; `conformsTo` absent until attestation, present after; cleared after an edit | As described | |
| I5 | Legacy imports (HTML, HTML package, DOCX, Markdown, TXT, EPUB) | Content preserved; compare before/after switching Source ↔ Visual | |

## Sign-off

| Role | Name | Date | Decision |
|---|---|---|---|
| Tester | | | |
| Accessibility reviewer | | | |
| Release owner | | | |
