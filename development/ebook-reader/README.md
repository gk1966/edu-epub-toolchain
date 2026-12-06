# Edu Ebook Reader 1.2.0

**Edu Ebook Reader** is a local-first reading app for DRM-free educational books, including EPUB 3 books with interactive 3D models. It runs in your web browser on your own computer: unzip it and double-click `index.html`. It needs no installation, no server and no account, and reading works without an internet connection. Optional AI reading help is available, but reading never needs it.

- **Formats:** EPUB 2/3, PDF, TXT, Markdown, HTML, DOCX, ODT, FB2 and CBZ comics.
- **Interface languages:** Greek and English. As in 1.1.2, the app starts in English and keeps the language you choose with the language selector; the browser language is not used.
- **Licence:** MIT ([LICENSE](LICENSE)). The demonstration books are CC BY-NC 4.0. Bundled libraries keep their own licences ([THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md)).
- **Related documents:** [INSTALL.md](INSTALL.md) · [ACCESSIBILITY.md](ACCESSIBILITY.md) · [PRIVACY.md](PRIVACY.md) · [AI_DISCLAIMER.md](AI_DISCLAIMER.md) · [LEGAL_NOTE.md](LEGAL_NOTE.md) · [CHANGELOG.md](CHANGELOG.md) · [MANUAL_TEST_CHECKLIST.md](MANUAL_TEST_CHECKLIST.md) · [CITATION.cff](CITATION.cff)

## What it does

- Opens books from your computer; nothing is uploaded.
- Table of contents, previous/next section or page, full-text search, bookmarks and notes (exportable as JSON).
- Shows interactive EPUB 3 content (for example WebGL 3D models) in a secure sandbox, with a **Text version (no 3D)** button when the book provides one.
- Shows the book's own accessibility information ("Accessibility of this book").
- Respects PDF permission flags and refuses DRM-protected files.
- New in 1.2.0: a four-step **Beginner guide**, **Keyboard shortcuts** help, shared **Accessibility settings**, complete **Read aloud** with sentence highlighting, optional **AI reading help** (explain, summarize, simplify) and controls to erase keys and local data.

## Quick start for beginners (Windows 10/11)

You do **not** need to install anything: no Node.js, no `npm`, no server.

1. **Unzip the ZIP and double-click `index.html`.** In File Explorer, right-click the downloaded ZIP → **Extract All…** → choose a folder, for example `Documents\edu-ebook-reader` → **Extract**. Open the extracted `ebook-reader` folder and double-click **`index.html`** (keyboard and screen-reader users: select `index.html` with the arrow keys and press **Enter**). Always start it from the extracted folder, not from the ZIP preview window, where the other files are missing. The Reader opens in your default browser (Microsoft Edge, Google Chrome or Mozilla Firefox).
2. The **Beginner guide** opens the first time:
   1. **Open a book** — press **Open file** and choose `demo-sp-hybridization-v1.1.0.epub` (included in this folder) or one of the `sample-*` files. The guide closes as soon as you choose a file, so the book is not hidden behind it.
   2. **Accessibility settings** — adjust theme, text size, spacing, font and motion.
   3. **Read aloud** — listen to the current section.
   4. **Set up optional AI** — or skip it.

   Pressing **Close** (or choosing a file) remembers that you have seen the guide, so it does not open again by itself. You can reopen it any time with **Beginner guide**.

All formats (EPUB, including both demonstration books with their 3D models, PDF, TXT, Markdown, HTML, DOCX, ODT, FB2 and CBZ), the settings, read aloud, bookmarks and notes work after a double-click.

### What works by double-click, and what needs the optional local server

| Feature | Double-click `index.html` (`file://`) | Optional local server (`start-windows.cmd`) |
|---|---|---|
| Open and read EPUB 2/3 (both demo books, including their 3D models), PDF, TXT, Markdown, HTML, DOCX, ODT, FB2, CBZ | Yes | Yes |
| Accessibility settings, OpenDyslexic, read aloud, bookmarks, notes | Yes | Yes |
| AI with **Google Gemini** or **OpenRouter** | Allowed: the request goes directly from the browser to the provider, so no server is needed. You need your own key and an internet connection. *Not covered by the automated tests, which use mocked providers and no real key* | Yes |
| AI with **Groq** or **Mistral** | No. *Why:* these providers do not accept requests sent directly from a web page (CORS), so the app needs its local proxy. The app says so in English and Greek and sends nothing | Yes |
| AI with local **Ollama** | No. *Why:* Ollama refuses requests from pages opened from disk (origin `null`); the app does not ask you to weaken that setting. The app says so and sends nothing | Yes |
| **Remember** an API key after the tab closes | No. *Why:* some browsers share permanent storage between all files opened from disk, so another local file could read a saved key. Keys are kept only for the tab session; see [PRIVACY.md](PRIVACY.md) | Yes |
| **Install** as an app (PWA) and offline cache | No. *Why:* browsers allow installation and service workers only for web addresses, not for files. The Install page explains how to start the server | Yes |

Automated `file://` checks open both applications in headless Chrome or Edge and in Firefox (WebDriver BiDi); see [Running the tests](#running-the-tests). Firefox's 3D rendering, real screen readers and real AI calls are checked by hand with [MANUAL_TEST_CHECKLIST.md](MANUAL_TEST_CHECKLIST.md).

If a PDF cannot be opened in double-click mode, or the browser blocks the protected reading area, the Reader shows a short message in English and Greek that tells you what to do (try `start-windows.cmd`, another current browser, or the browser's own PDF viewer).

In double-click mode, pdf.js parses PDFs on the main browser thread. Large or complex PDFs can temporarily freeze the interface. For these files, use the optional `start-windows.cmd` server (which runs PDF parsing in a separate Worker), or open the PDF in the browser's built-in viewer. Automated PDF checks use a synthetic one-page document; they do not establish large-document performance.

Note: when the Reader is opened by double-click, some browsers share stored data (settings, reading positions, notes) between all local files opened from disk. Do not use **Remember** on shared computers in any mode.

### Optional: the local server (`start-windows.cmd`)

You need it only to install the Reader as an app, to work offline from the app cache, or to use Groq, Mistral or Ollama.

1. Install **Node.js 22 LTS or newer** from <https://nodejs.org/> (LTS version, default options). Node.js only runs the small local web server on your own computer.
2. Double-click **`start-windows.cmd`**. A terminal window opens, prints `eBook Reader: http://127.0.0.1:4173/` (or another port, see below) and your browser opens that address. If the page does not load, press **F5** after two seconds.
   - **"Windows protected your PC" (SmartScreen):** this can appear because the launcher is a downloaded script. Check that you downloaded it from the official Zenodo record, then choose **More info → Run anyway**. You can open `start-windows.cmd` in Notepad first: it only checks for Node.js and runs `node server.js --open`.
   - **Windows Firewall** may ask about Node.js. The server listens only on your own computer (`127.0.0.1`), so you can choose the most restrictive option or cancel; the Reader still works.
   - **"Install Node.js LTS 22 or later"** in the window means Node.js is missing or Windows has not seen it yet; **"Node.js 22 or later is required"** means an older version is installed. Install or update it, then sign out and in again, or restart the computer.
   - **Port already in use:** if port 4173 is used by another program (perhaps a second Reader window), the Reader automatically tries 4174, 4175 … up to **4182**, prints `Port 4173 was busy, using 41xx instead.` and opens the address it uses. If all ten ports are busy, close the other programs and start again. To choose a port yourself, open Command Prompt in this folder and run `set PORT=4180` and then `start-windows.cmd`. Your settings, reading positions and notes are stored per address, so use the same port each time if you can.
3. **Keep the terminal window open** while reading. Close it when you finish.

Alternative for experienced users: in PowerShell in this folder run `npm start` (or `node server.js --open`).

After a start through the local server you can **Install** the app (PWA) from the Install link and read offline. The offline cache holds the app and the demonstration books, never your own files. Data stored under `http://127.0.0.1:…` and data stored by the double-click version are kept separately by the browser.

## Accessibility settings

**Accessibility settings** apply both to the app and inside the book:

- themes: Default (paper), High contrast and Dark (night); the sidebar keeps the sepia theme from 1.1.2;
- text size up to 200 %, line height, letter spacing, word spacing and **paragraph spacing** (0–3 em, original spacing by default; optional override);
- **Dyslexia reading font**: the bundled **OpenDyslexic** font (SIL OFL 1.1), which contains Greek and Latin letters, so Greek books are shown in the same font. This is a reading preference; no clinical benefit is claimed;
- the sidebar **Font** list also offers **Latin readability (Atkinson)**, the bundled Atkinson Hyperlegible font. It has no Greek letters, so Greek text falls back to a system font with that option;
- **Reduce motion**, which also pauses automatic 3D rotation in the demonstration book.

**Your place is kept.** When you change a setting, the Reader remembers the paragraph at the top of the screen and returns to it after the section is redrawn (with a scroll-percentage fallback). Keyboard focus stays on the setting you changed.

**Read aloud** reads the whole section, sentence by sentence, highlights the sentence in the book and shows it next to **Pause / Resume / Stop**. Choose voice and speed before starting. It reads the text version of a 3D page when that is shown. Some Windows/browser voices are online services; choose a local voice to keep text on your computer.

## Keyboard shortcuts

Press **?** (outside text fields) or the **Keyboard shortcuts** button for this list inside the app.

| Keys | Action |
|---|---|
| Tab / Shift+Tab | Next / previous control |
| Enter, Space | Activate a button or link |
| ? | Open the keyboard shortcuts dialog (can be turned off in that dialog) |
| Alt+O | Open a file |
| Alt+T | Go to the Contents |
| Alt+F | Go to Search |
| Alt+B | Add a bookmark |
| Alt+M | Go to bookmarks |
| Alt+← / Alt+→ | Previous / next section (EPUB, CBZ) or page (PDF) |
| ← / → | Previous / next section or page, when focus is not in the sidebar, a text field, a button or a 3D model |
| Esc | Close a dialog or the book panel; focus returns to where you were |
| Arrows, + / −, 1–4, R | Inside a focused 3D model of the demonstration book: rotate, zoom, change view, reset (Tab leaves the model) |

The only single-character shortcut is **?**, and it can be disabled (WCAG 2.2 success criterion 2.1.4). Shortcuts also work while focus is inside the book. Screen-reader and browser shortcuts may take priority.

## Optional AI reading help

AI is **off** until you set it up. Every request needs your approval, and AI answers never change the book.

### Set up a provider

Press **Set up optional AI**. The accessible guide has four steps: **Provider → Create your key → API key → Model**. Until you save another choice, **Ollama** is preselected: it runs locally on your computer and needs no key. Choose another provider only if you want a cloud service.

If you opened the Reader by double-clicking `index.html`, only **Google Gemini** and **OpenRouter** can be used. For Ollama, Groq and Mistral the guide shows a note in English and Greek that they need the optional local server (`start-windows.cmd`), and nothing is sent.

| Provider | Cost / account | Key | Age | Data notes | Best for |
|---|---|---|---|---|---|
| **Ollama** (local, default) | Free, runs on your PC | No | No account | Local execution when cloud features are disabled | Schools, minors, private reading |
| **OpenRouter** (free models) | Free models with daily limits; no card | Yes | 18+ | Upstream free hosts may log/train on prompts | Quick start; works directly from the browser |
| **Google Gemini** | Free tier, no card | Yes | 18+ | Free-tier prompts may be used to improve Google products; EEA/UK/CH terms restrict free-tier use in public apps | Long passages |
| **Groq** | Free tier, no card | Yes | 18+ | No training on API data by default | Very fast answers |
| **Mistral AI** | **API needs credits or a paid/education plan** (Free Mode gives error 402) | Yes | See terms | EU-based; training opt-out | EU-hosted processing |

Facts checked on 2026-12-05. They change often: follow the official link in the guide.

#### How to get a key — step by step

**Ollama (no key; recommended for classrooms)**
1. Install Ollama for Windows from <https://ollama.com/download>.
2. In PowerShell run `ollama pull llama3.2:3b` (smaller: `gemma3:1b`, `qwen3:1.7b`).
3. Keep Ollama running and start the Reader with `start-windows.cmd`.
4. In the guide choose **Ollama**, skip the key, press **Refresh available models**.
5. For local-only operation, set the user environment variable `OLLAMA_NO_CLOUD=1` in Windows Environment Variables and restart Ollama. Confirm its log says `Ollama cloud disabled: true`. See the [official configuration](https://docs.ollama.com/faq#how-do-i-disable-ollamas-cloud-features). This app filters remote models but cannot audit the local service or its aliases.

**OpenRouter**
1. Create an account at <https://openrouter.ai/> (adults only).
2. Open <https://openrouter.ai/settings/keys> → **Create API Key**; set a credit limit of 0 to stay on free models.
3. Check <https://openrouter.ai/settings/privacy> (free hosts may train on your text).
4. Paste the key (`sk-or-v1-…`). Default model `openrouter/free`.

**Google Gemini**
1. Open <https://aistudio.google.com/apikey>, sign in (18+).
2. **Create API key** in a project (no card for the free tier).
3. Read the regional terms (paid services are required when an app is made available to users in the EEA, Switzerland or the UK).
4. Paste the key. Default model `gemini-3.8-flash`; alternatives `gemini-3.5-flash-lite`, `gemini-4-hydrogen`, `gemini-3.1-flash-lite`.

**Groq**
1. Sign up at <https://console.groq.com/> (18+).
2. <https://console.groq.com/keys> → **Create API Key**.
3. Paste the key (`gsk_…`). Default model `openai/gpt-oss-120b`; alternatives `openai/gpt-oss-20b`, `llama-3.1-8b-instant`.

**Mistral AI**
1. Create a workspace at <https://console.mistral.ai/>; complete any verification.
2. Add credits or a plan with API access under **Billing**.
3. Review **Admin → Privacy**, then **API Keys → Create new key**.
4. Paste the key. Default model `mistral-small-latest`.

Use **Refresh available models** for the live list, or type any model ID. **Test connection** sends your key only, never book text.

### Using AI reading help

1. Select a passage in the book (or paste text into the field).
2. Press **AI reading help** and choose **Explain**, **Summarize** or **Simplify**.
3. Review the preview: provider, model, destination and the **exact text** to be sent, in a read-only box. To change the text, press **Cancel**, edit the passage field and ask again.
4. Press **Send**. The answer appears as plain text in the dialog, labelled as AI-generated. It is never inserted into the book or your notes.

No whole book is ever uploaded automatically. PDF text is offered to AI only if the PDF allows text extraction. Read [AI_DISCLAIMER.md](AI_DISCLAIMER.md).

### Where your key is kept

By default only for this browser tab session (`sessionStorage`). In double-click mode (`file://`) this is the only option: **Remember** is switched off. With the local server, if you tick **Remember**, it stays in this browser profile (`localStorage`) until you press **Erase API keys**. Keys never enter books, notes exports or source files, and are never sent to the authors. On shared computers, do not tick Remember.

### Troubleshooting

| Message | What to do |
|---|---|
| Key not accepted (401) | Create a new key and enter it again |
| Credits or paid plan required (402) | Mistral: add credits, or choose another provider |
| Model unavailable (404) | **Refresh available models** or type another ID |
| Usage limit reached (429) | Wait (often until the next day UTC) or switch provider |
| "… need the optional local server" (Groq, Mistral, Ollama) | You opened `index.html` by double-click. Choose Gemini or OpenRouter, or start the Reader with `start-windows.cmd` |
| Connection failed | Start the Reader with `start-windows.cmd`; try OpenRouter or Ollama |
| Ollama unavailable | Start Ollama and install a model (`ollama pull llama3.2:3b`) |

## Your data

Reading positions, bookmarks, notes and settings are stored only in this browser. **Delete local data** removes them together with AI keys and settings; **Erase API keys** removes keys only. See [PRIVACY.md](PRIVACY.md).

## Running the tests

In the root of the development workspace (the folder that contains `ebook-reader/`, `epub-creator/`, `shared/` and `tests/`):

```powershell
npm install
npm test
```

`npm test` runs all automated tests with one command: Reader unit and DOM tests, axe-core accessibility checks of the guide, dialogs and a loaded EPUB, keyboard and navigation regressions, AI consent and key-isolation tests (with mocked providers; no key needed), server/proxy tests and the sp-hybridization EPUB tests. Optional: `npm run lint:a11y` (DOM/axe only), `npm run check-shared` (shared-copy integrity) and `npm run pack:sp` (rebuild the demonstration EPUB).

`npm run test:file` opens `index.html` of both applications from `file://` in a real **headless Chrome or Edge**, then runs **Firefox WebDriver BiDi** checks of both applications when Firefox is installed (no server, no relaxed file-access flags). For the Reader the Chromium checks cover both file chooser buttons, both demonstration books with all nine WebGL viewers, TXT, Markdown, DOCX, PDF, HTML, ODT, FB2, CBZ, OpenDyslexic, guide persistence and bilingual notices. They also reject imported `file:` script elements and collect early opaque-frame diagnostics. Firefox checks startup, its native guide file chooser, both EPUBs' visible text and MessagePort readiness, every other format, OpenDyslexic and guide persistence; Firefox's 3D rendering and assistive-technology behaviour still need manual checks. Missing browsers report "skipped" individually; installed browsers that fail a check cause failure. Set `CHROME_PATH` and `FIREFOX_PATH` to choose executables. `node tools/test-file-mode.mjs --firefox` runs Firefox alone; `--reader-only` limits the Chromium checks to the Reader. `test:reader-file` is a compatibility alias for the Reader subset of this same runner. The package command runs the complete runner before writing archives.

The runner has a 240-second watchdog per browser and closes its processes and temporary profiles. Chromium uses `--no-sandbox` for this managed test environment. If Firefox cannot launch its content subprocesses here, set `$env:FILE_TEST_NO_SANDBOX='1'` in the test PowerShell session to disable only its OS content-process sandbox. Neither workaround changes CSP, file origins or the HTML iframe sandbox. They are test settings, not normal launch instructions.

Real browsers, screen readers, colour contrast and speech are checked by hand with [MANUAL_TEST_CHECKLIST.md](MANUAL_TEST_CHECKLIST.md).

## For developers

- `shared/` in this folder is a generated copy; edit the workspace `shared/` and run `npm run sync-shared`.
- **Double-click build.** The source stays in ES modules, but `index.html` loads `app.bundle.js`, one classic script (no `type="module"`) that the developer tool `tools/build-file-bundle.mjs` generates from the modules. Translations and provider settings are embedded in it; fonts are in `fonts.bundle.js`; PDF support uses classic copies of pdf.js (`vendor/pdf.classic.js`, `vendor/pdf.worker.classic.js`, worker on the main thread under `file://`). Under `file://` the book is shown in the generated `sandbox-file.html` (embedded runtime with an exact CSP hash) instead of `sandbox-frame.html`. After changing any module run `npm run build:bundle`; `npm run check:bundle` (also part of `npm run package`) and `tests/unit/file-mode-static.test.mjs` fail if a bundle is stale. End users never need this tool.
- New browser files must be added to the bounded `APP_SHELL` list in `service-worker.js`.
- The bundle generator and its tests live in the development repository's `tools/` and `tests/`, which are excluded from the standalone Zenodo ZIP. Rebuild `app.bundle.js` from that development repository, then distribute the generated artifacts with their module sources.
- `server.js` binds to `127.0.0.1:4173` (or the next free port up to 4182), serves a Content Security Policy and exposes the same allow-listed `POST /api/ai-proxy` as the Creator. Groq and Mistral always use the proxy; Google Gemini sends generation POST requests directly without automatic retries. Only read-only model-list GET requests can fall back to the proxy after a network/CORS failure. It never logs or stores keys or text.
- **Security model (1.2.0).** Over HTTP, the main page's response CSP has `script-src 'self'` and `script-src-attr 'none'` (no `'unsafe-inline'`, `blob:` or `data:` scripts). For double-click startup, the HTML meta CSP also allows `file:` for scripts, styles, images, fonts and frames. This is a deliberate compatibility tradeoff: local runtime assets must load, but an injected executable local script would also be permitted. Imported TXT and Markdown cannot create executable script elements; HTML is sanitized with bundled **DOMPurify 3.5.1** (`shared/sanitize.js`) and confined to `<iframe sandbox="allow-scripts">` **without** `allow-same-origin`. The file-mode frame is `sandbox-file.html`, whose CSP admits only the exact embedded runtime hash and publication `blob:` scripts; the HTTP frame is `sandbox-frame.html` (`script-src 'self' blob:`, without `file:`). Both keep `default-src 'none'` and allow connections only to `blob:` (`connect-src blob:`): the book's own in-memory files, such as its 3D models, as in Reader 1.1.2. Book scripts cannot read application keys or notes or use fetch/XHR to the network or to local files; the documented navigation limitation still applies. Messages require the expected source, nonce, load identifier and per-document MessagePort. An idle/reset Reader frame uses `about:blank` under `file://`.

## Demonstration books

| File | What it is | Which one to use |
|---|---|---|
| `demo-sp-hybridization-v1.1.0.epub` | The **current** book "sp Hybridization in Ethyne", version 1.1.0 (Babylon.js 3D viewers), published separately on Zenodo and modernised in this round: keyboard-operable models, text versions, accessibility metadata. Identical to `sp-hybridization/dist/` (checked automatically). | **Start with this one.** It is the edition described in the accompanying article. |
| `demo-sp-hybridization-v3.0.epub` | An **older, separate** edition built with three.js and shipped with Reader 1.1.x. Its "v3.0" is an internal edition label, **not** a newer version than 1.1.0. Unchanged in this release and not re-evaluated for accessibility. | Only for compatibility with earlier instructions or links. |

Both are © Georgios Korakakis, CC BY-NC 4.0.
- `sample-*` files — short samples of each supported format.

## How to cite

See [CITATION.cff](CITATION.cff). DOI of this version: [10.5281/zenodo.24889426](https://doi.org/10.5281/zenodo.24889426). All versions (concept DOI): [10.5281/zenodo.21322911](https://doi.org/10.5281/zenodo.21322911).

## Release archive

The Zenodo ZIP includes this application, runtime assets, licences, documentation and an `article-support/` copy. It excludes development dependencies and tests; use the development workspace for `npm test`. No build or dependency installation is needed for normal use. Extract the entire folder and double-click `index.html`; `start-windows.cmd` is optional. Unknown DOIs are omitted from machine-readable metadata; use New version on the existing Zenodo record and add verified DOIs after reserving them.
