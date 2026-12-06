# Edu EPUB Creator 0.6.0

**Edu EPUB Creator** is a local-first authoring tool for accessible, interactive EPUB 3 learning books. It runs in your web browser on your own computer: unzip it and double-click `index.html`. There is no installation, no server, no cloud account, no sign-up and no build step. Optional AI help is available, but the editor works fully without it.

- **Interface languages:** English (default, as in v0.5.4) and Greek. Switch with the language selector at the top.
- **Licence:** MIT ([LICENSE](LICENSE)). Bundled libraries and the font keep their own licences ([THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md)).
- **Related documents:** [INSTALL.md](INSTALL.md) · [ACCESSIBILITY.md](ACCESSIBILITY.md) · [PRIVACY.md](PRIVACY.md) · [AI_DISCLAIMER.md](AI_DISCLAIMER.md) · [LEGAL_NOTE.md](LEGAL_NOTE.md) · [CHANGELOG.md](CHANGELOG.md) · [MANUAL_TEST_CHECKLIST.md](MANUAL_TEST_CHECKLIST.md) · [CITATION.cff](CITATION.cff)

## What it does

- Write chapters in a visual editor or in XHTML source view, with a sandboxed preview.
- Import HTML (single file or package), DOCX, Markdown/plain text and unencrypted EPUB.
- Insert ready-made learning blocks from the block library (columns, cards, galleries, buttons and more), images and other assets, and a cover.
- Check the book before export: missing title or author, images without alternative text and interactive chapters without a text equivalent block the export.
- Export a valid-structured EPUB 3 package (first uncompressed `mimetype`, OPF, XHTML navigation with landmarks, NCX for older readers) with schema.org accessibility metadata (EPUB Accessibility 1.1).
- Save and reopen the whole project as a JSON file.
- New in 0.6.0: a six-step **Beginner guide**, **Reading and accessibility settings**, **Read chapter aloud**, optional **AI suggestions** (alt text drafts, accessibility summary drafts, plain-language rewrites) and controls to delete your keys and local data.

## Quick start for beginners (Windows 10/11)

You need about two minutes. You do **not** need to install anything: no Node.js, no `npm`, no server.

1. **Unzip the ZIP and double-click `index.html`.** In File Explorer, right-click the downloaded ZIP → **Extract All…** → choose a folder you can find again, for example `Documents\edu-epub-creator` → **Extract**. Open the extracted `epub-creator` folder and double-click **`index.html`** (keyboard and screen-reader users: select `index.html` with the arrow keys and press **Enter**). Always start it from the extracted folder, not from the ZIP preview window, where the other files are missing. The app opens in your default browser (Microsoft Edge, Google Chrome or Mozilla Firefox).
2. Press **Beginner guide** and follow the six steps.

Writing, importing, the preview, the check, the EPUB export, project JSON files, the settings and read aloud work after a double-click, as in v0.5.4. Automated `file://` checks open the app in headless Chrome or Edge and in Firefox (WebDriver BiDi). Through the real buttons and file chooser they open a project JSON file, import Markdown, a PNG image and a DOCX file, show the preview with OpenDyslexic and export an EPUB; Chrome/Edge also re-import the exported EPUB. Other import formats and real AI calls are in the manual checklist.

### What works by double-click, and what needs the optional local server

| Feature | Double-click `index.html` (`file://`) | Optional local server (`start-windows.cmd`) |
|---|---|---|
| Write, import, preview, check and export EPUB; save/open project JSON | Yes | Yes |
| Settings, OpenDyslexic, read aloud, both interface languages | Yes | Yes |
| AI with **Google Gemini** or **OpenRouter** | Allowed: the request goes directly from the browser to the provider, so no server is needed. You need your own key and an internet connection. *Not covered by the automated tests, which use mocked providers and no real key* | Yes |
| AI with **Groq** or **Mistral** | No. *Why:* these providers do not accept requests sent directly from a web page (CORS), so the app needs its local proxy. The app says so in English and Greek and sends nothing | Yes |
| AI with local **Ollama** | No. *Why:* Ollama refuses requests from pages opened from disk (origin `null`); the app does not ask you to weaken that setting. The app says so and sends nothing | Yes |
| **Remember** an API key after the tab closes | No. *Why:* some browsers share permanent storage between all files opened from disk, so another local file could read a saved key. Keys are kept only for the tab session; see [PRIVACY.md](PRIVACY.md) | Yes |
| **Install** as an app (PWA) and offline cache | No. *Why:* browsers allow installation and service workers only for web addresses, not for files. The Install page explains how to start the server | Yes |

If the browser blocks the protected preview area, the app shows a short message in English and Greek that suggests a current Edge, Chrome or Firefox, or `start-windows.cmd`.

Note: when the app is opened by double-click, some browsers share stored data (autosave, settings) between all local files opened from disk. Save JSON copies of your project regularly.

### Optional: the local server (`start-windows.cmd`)

You need it only to install the app, to work from the offline app cache, or to use Groq, Mistral or Ollama.

1. Install **Node.js 22 LTS or newer** from <https://nodejs.org/> (LTS version, default options). Node.js only runs the small local web server on your own computer.
2. Double-click **`start-windows.cmd`**. A black terminal window opens and your browser opens <http://127.0.0.1:4184/>.
   - The server listens only on your own computer (`127.0.0.1`). It is not reachable from other computers. If Windows Firewall asks about Node.js, you can choose the most restrictive option.
   - If the page is blank or says it cannot connect, wait two seconds and press **F5** to refresh.
   - **"Windows protected your PC" (SmartScreen):** this can appear because the launcher is a downloaded script. Check that you downloaded it from the official Zenodo record, then choose **More info → Run anyway**. You can open `start-windows.cmd` in Notepad first to see that it only checks for Node.js and starts `server.js`.
   - **"Install Node.js LTS 22 or later"** in the window means Node.js is missing or Windows has not seen it yet; **"Node.js 22 or later is required"** means an older version is installed. Install or update it, then sign out and in again, or restart the computer.
   - If port 4184 is already used by another program, the launcher automatically tries 4185, 4186 … up to 4193 and prints the address it uses. To choose a port yourself, open Command Prompt in the folder and run `set PORT=5000` and then `start-windows.cmd`. Saved keys and autosave are stored per address, so use the same port each time if you can. The double-click version keeps its data separately.
3. **Keep the terminal window open** while you work. Close it when you are finished.

Alternative for experienced users: open PowerShell in this folder and run `npm start` (or `node server.js --open`).

### The six steps of the Beginner guide

| Step | What you do | Why it matters |
|---|---|---|
| 1. Book metadata | Enter the title, **your own** author name (the field starts empty), book language and licence. | Readers and libraries need correct metadata; the language makes screen readers use the right voice. |
| 2. Chapters | Add chapters in reading order, give each a descriptive title, use headings in order (H1 → H2 → H3). Interactive (scripted HTML) chapters need an equivalent text version, which you write here. | Structure is what screen-reader users navigate by. |
| 3. Images and alternatives | Write meaningful alt text for every image, or mark it as decorative. If you have already added a cover, describe it here too. | Required by WCAG 2.2 (1.1.1) and EPUB Accessibility 1.1. |
| 4. Accessibility review | Write a short accessibility summary, review hazards (flashing, motion simulation, sound). Attest conformance **only** after a manual review. | Discovery metadata tells readers what to expect before they open the book. |
| 5. Check the book | Fix all errors. Review warnings. | Errors block the export. |
| 6. Export | Save a JSON copy, then export the EPUB. Validate it with EPUBCheck and Ace by DAISY before publishing. | The JSON file is your editable backup. |

You can close the guide at any time, edit the book, and reopen it with **Beginner guide**.

The guide offers **no book templates and no cover selection**. Choose a cover with **Choose image** in the book metadata area of the main window. Ready-made content blocks, including the static HTML quiz and self-check blocks (the **Quiz** button and the **Code library**), are in the main editor, not in the guide. They are fixed HTML and are not generated by AI.

## Reading and accessibility settings

Open **Reading and accessibility settings** to change, for the app interface:

- theme: Default, **High contrast** or **Dark**;
- text size (%), line height, letter spacing, word spacing and **paragraph spacing** (0–3 em, original spacing by default; optional override);
- **Dyslexia reading font**: the bundled **OpenDyslexic** font (SIL OFL 1.1), which contains both Greek and Latin letters. This is a reading preference; no clinical benefit is claimed;
- **Reduce motion** (the app also follows the Windows "Show animations" setting).

All settings apply to the interface and the visual editor. In the sandboxed **Preview** tab, `applyPreferences()` in `shared/frame.js` applies text size, line/letter/word/paragraph spacing, the dyslexia font, the **High contrast/Dark theme** and **Reduce motion** (which stops CSS animations and transitions in the preview). These settings change only what you see: the exported EPUB keeps the book's own stylesheet (`book.css`).

**Read chapter aloud** uses the voices installed in Windows or the browser. You can choose the voice and speed, pause, resume and stop. The sentence being spoken is highlighted in a separate transcript panel. Some voices (for example "Online (Natural)" voices in Edge) send text to an online speech service; choose a voice marked local if the text must stay on your computer.

## Keyboard shortcuts

Everything can be done with the keyboard alone. Use **Tab** and **Shift+Tab** to move between controls, **Enter** or **Space** to activate them.

| Keys | Where | Action |
|---|---|---|
| Tab / Shift+Tab | Everywhere | Next / previous control |
| Enter, Space | Buttons, checkboxes | Activate |
| Skip link (first Tab on the page) | Page start | Jump to the editor |
| Ctrl+S | Anywhere (no dialog open) | Save the project as JSON |
| Ctrl+E | Anywhere (no dialog open) | Export EPUB (after the check) |
| ← / → | Editor tabs (Visual / Source / Preview) | Previous / next tab |
| Home / End | Editor tabs | First / last tab |
| Enter or Space | An asset in the Assets list | Insert the asset into the chapter |
| Enter | An image focused in the visual editor | Edit its alternative text |
| Escape | Any dialog or guide | Close without saving; focus returns to the button that opened it |

There are no single-letter shortcuts, so typing never triggers a command by accident (WCAG 2.2 success criterion 2.1.4).

## Optional AI help

AI is **off** until you set it up, and every single request needs your approval. The editor, the check and the export never need AI.

### Set up a provider (4 steps)

Press **AI setup (optional)**. The accessible guide has four steps: **Provider → Create your key → API key → Model**. Until you save another choice, **Ollama** is preselected: it runs locally on your computer and needs no key. Choose another provider only if you want a cloud service.

If you opened the app by double-clicking `index.html`, only **Google Gemini** and **OpenRouter** can be used. For Ollama, Groq and Mistral the guide shows a note in English and Greek that they need the optional local server (`start-windows.cmd`), and nothing is sent.

| Provider | Cost / account | Key needed | Age | Data notes | Best for |
|---|---|---|---|---|---|
| **Ollama** (local, default choice) | Free, runs on your PC | No | No account | Local execution when cloud features are disabled | Schools, minors, sensitive text |
| **OpenRouter** (free models) | Free models with daily limits; no card | Yes | 18+ | Upstream free hosts may log/train on prompts | Trying AI quickly; works directly from the browser |
| **Google Gemini** | Free tier, no card | Yes | 18+ | Free-tier prompts may be used to improve Google products; EEA/UK/CH terms restrict free-tier use in public apps | Good quality, large context |
| **Groq** | Free tier, no card | Yes | 18+ | No training on API data by default; up to 30 days abuse logging | Very fast answers |
| **Mistral AI** | **API needs credits or a paid/education plan** (new Free Mode accounts receive HTTP 402) | Yes | See terms | EU-based provider; training opt-out in admin settings | EU-hosted processing |

Facts above were checked on 2026-12-05 and **change often**. Always read the provider's own page, which the guide links to.

#### How to get a key — step by step

**Ollama (no key, recommended for classrooms)**
1. Download and install Ollama for Windows from <https://ollama.com/download>.
2. Open PowerShell and run `ollama pull llama3.2:3b` (about 2 GB; smaller alternatives: `gemma3:1b`, `qwen3:1.7b`).
3. Keep Ollama running (icon in the system tray) and start this app with `start-windows.cmd`.
4. In **AI setup**, choose **Ollama**, skip the key and press **Refresh available models**. Only models installed on your computer are used. Do not set `OLLAMA_ORIGINS="*"`; it is not needed when the app runs on localhost.
5. For local-only operation, set the user environment variable `OLLAMA_NO_CLOUD=1` in Windows Environment Variables and restart Ollama. Confirm its log says `Ollama cloud disabled: true`. See the [official configuration](https://docs.ollama.com/faq#how-do-i-disable-ollamas-cloud-features). This app filters remote models but cannot audit the local service or its aliases.

**OpenRouter**
1. Create an account at <https://openrouter.ai/> (you must be an adult).
2. Open <https://openrouter.ai/settings/keys> → **Create API Key**. Set a credit limit of 0 if you only want free models.
3. Check <https://openrouter.ai/settings/privacy>: free hosts may train on your text unless you restrict them.
4. Copy the key (`sk-or-v1-…`) into the guide. Default model: `openrouter/free` (OpenRouter picks an available free model).

**Google Gemini**
1. Open <https://aistudio.google.com/apikey> and sign in with a Google account (18+).
2. Press **Create API key** and choose or create a project. No credit card is required for the free tier.
3. Read the regional terms: Google requires its paid services when an app is made available to users in the EEA, Switzerland or the UK.
4. Copy the key into the guide. Default model: `gemini-3.8-flash`; alternatives: `gemini-3.5-flash-lite`, `gemini-4-hydrogen`, `gemini-3.1-flash-lite`.

**Groq**
1. Create an account at <https://console.groq.com/> (18+).
2. Open <https://console.groq.com/keys> → **Create API Key**.
3. Copy the key (`gsk_…`) into the guide. Default model: `openai/gpt-oss-120b`; alternatives: `openai/gpt-oss-20b`, `llama-3.1-8b-instant`.

**Mistral AI**
1. Create a workspace at <https://console.mistral.ai/> and complete any verification.
2. Under **Billing**, add credits or a plan that includes API use. Free Mode alone returns error 402.
3. Review **Admin → Privacy** (training opt-out), then **API Keys → Create new key**.
4. Copy the key into the guide. Default model: `mistral-small-latest`.

In the **Model** step, press **Refresh available models** to load the current list from the provider, or type any model ID. **Test connection** lists models only; it never sends book content.

### Where your key is kept

- By default the key is kept only for the current **browser tab session** (`sessionStorage`).
- In double-click mode (`file://`) **Remember** is switched off, so the key is always kept only for the tab session.
- With the local server, if you tick **Remember the key on this device**, it is stored in `localStorage` of this browser profile until you delete it. Anyone using the same browser profile could read it. Do not do this on shared or school computers.
- The key is **never** written into project JSON files, autosave data, EPUB files or the app's source code, and it is never sent to the authors of this software.
- It is sent only to the provider you chose (or to the bundled local proxy on your own computer, which forwards it in memory and does not log or store it).
- **Delete all API keys** removes every saved key at once.

### Using AI suggestions

Press **AI suggestions** and choose one of:

- **Suggest alt text from my description** — you describe the image in words; this release does not send image pixels;
- **Draft accessibility summary**;
- **Simplify text** — the simplified version is added as a new paragraph so the original stays.

Before anything is sent, the app shows the provider, the model, the destination and the **exact text** to be sent, in a read-only box. Possible e-mail addresses or phone numbers trigger a warning. To change the text, cancel, edit the prompt field in the AI panel and press **Generate** again. Nothing is sent unless you press **Send**. The answer is labelled **"AI-generated suggestion — please review"** and changes your book only after you press **Approve and apply**. Read [AI_DISCLAIMER.md](AI_DISCLAIMER.md).

### Troubleshooting

| Message | Meaning | What to do |
|---|---|---|
| The key was not accepted (401) | Wrong or revoked key | Create a new key and enter it again |
| API credits or a paid plan are required (402) | Typical for new Mistral accounts | Add credits or choose another provider |
| This model is unavailable (404) | Model renamed or retired | Press **Refresh available models** or type another ID |
| Usage limit reached (429) | Free quota used up | Wait (often until the next day UTC) or switch provider |
| "… need the optional local server" (Groq, Mistral, Ollama) | The app was opened by double-click | Choose Gemini or OpenRouter, or start the app with `start-windows.cmd` |
| Connection failed | Server not running, offline, or browser blocked the request | Start the app with `start-windows.cmd`; try OpenRouter or Ollama |
| Ollama is unavailable | Ollama not running or no model installed | Start Ollama; run `ollama pull llama3.2:3b` |

## Your data

Your project autosaves in this browser (localStorage). Large images or videos can exceed the browser's storage limit; the app then tells you to **save JSON now**. Save JSON copies regularly and keep your own backups. **Delete my local data** removes this app's saved project, settings, AI keys and acknowledgements from this browser. See [PRIVACY.md](PRIVACY.md).

The double-click version works offline because all its files are on your disk. With the local server, after the first load the app can also be installed and used offline (PWA). The offline cache contains only the app's own files, not your books and not AI traffic.

## Running the tests

Automated tests need Node.js 22+ and run on Windows, macOS and Linux.

**Full test suite (development workspace, recommended).** In the root of the workspace that contains `epub-creator/`, `ebook-reader/`, `shared/` and `tests/`:

```powershell
npm install
npm test
```

`npm test` runs every unit, DOM/accessibility (axe-core in jsdom), server/proxy, EPUB export and shared-copy test with one command. Optional extra commands: `npm run lint:a11y` (DOM and axe checks only) and `npm run check-shared` (verifies that `epub-creator/shared/` matches the source in `shared/`). Tests use mocked AI responses and never need a key.

`npm run test:file` opens `index.html` of both applications from `file://` in a real **headless Chrome or Edge** (no server, no relaxed file-access flags). For the Creator it checks start-up, the English/Greek switch with embedded translations, the file chooser of **Open project**, the Beginner guide, the bilingual `file://` notices, adding a chapter, DOCX import, the sandboxed preview and the export of an EPUB with `mimetype` first. It fails on any script error, CSP error or local `fetch`, stops by itself (watchdog 240 s) and closes the browser; without Chrome or Edge it reports "skipped". Firefox is not covered by this automated test (see the manual checklist).

**Standalone development folder.** In the development workspace, `npm test` inside this folder runs the two retained static regression suites from v0.5.4 (`tools/static-smoke-test.cjs`, `tools/preview-security-test.cjs`). The Zenodo runtime ZIP excludes tests, test tools and this script; run the full suite from the development workspace.

Automated tests cannot prove accessibility. Colour contrast, screen-reader output and real speech are checked by hand with [MANUAL_TEST_CHECKLIST.md](MANUAL_TEST_CHECKLIST.md).

## For developers

- Do not edit `shared/` inside this folder. It is a generated copy of the workspace `shared/` folder; edit the source and run `npm run sync-shared`.
- **Double-click build.** The source stays in ES modules, but `index.html` loads `app.bundle.js`, one classic script (no `type="module"`) generated by the developer tool `tools/build-file-bundle.mjs`. Translations and provider settings are embedded in it, and fonts are in `fonts.bundle.js`. Under `file://` the preview uses the generated `sandbox-file.html` (embedded runtime with an exact CSP hash) instead of `sandbox-frame.html`. After changing any module run `npm run build:bundle`; `npm run check:bundle` (also part of `npm run package`) and `tests/unit/file-mode-static.test.mjs` fail if a bundle is stale. End users never need this tool.
- After adding a browser file, regenerate the offline shell with `node tools/generate-offline.mjs` (workspace root).
- `server.js` binds to `127.0.0.1:4184` (or the next free port up to 4193), serves files with correct MIME types and a Content Security Policy, and exposes an allow-listed `POST /api/ai-proxy` (see below).
- **Security model (0.6.0).** The main page CSP has `script-src 'self'` and `script-src-attr 'none'` (no `'unsafe-inline'` scripts). Imported and edited content is cleaned with the bundled **DOMPurify 3.5.1** (`shared/sanitize.js`). The chapter preview runs in `sandbox-frame.html`, inside `<iframe sandbox="allow-scripts">` **without** `allow-same-origin`, with its own CSP (`default-src 'none'`, `connect-src blob:`, which allows only the chapter's own in-memory files such as a 3D model). The preview therefore cannot read your saved keys or project data, and cannot contact the network. Messages between the page and the frame are checked for origin, source window and load identifier.
- The proxy `POST /api/ai-proxy` forwards only to the fixed provider allow-list. Groq and Mistral always use it (they block browser requests). Google Gemini sends generation POST requests directly from the browser without automatic retries. Only read-only model-list GET requests can fall back to the proxy after a network/CORS error. It never logs or stores request bodies or keys.

## How to cite

See [CITATION.cff](CITATION.cff). DOI of this version: [10.5281/zenodo.24889397](https://doi.org/10.5281/zenodo.24889397). All versions (concept DOI): [10.5281/zenodo.21322781](https://doi.org/10.5281/zenodo.21322781).

## Release archive

The Zenodo ZIP includes this application, runtime assets, licences, documentation and an `article-support/` copy. It excludes development dependencies and tests; use the development workspace for `npm test`. No build or dependency installation is needed for normal use. Extract the entire folder and double-click `index.html`; `start-windows.cmd` is optional. Unknown DOIs are omitted from machine-readable metadata; use New version on the existing Zenodo record and add verified DOIs after reserving them.
