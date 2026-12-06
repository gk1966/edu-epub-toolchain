# Edu EPUB toolchain — implementation workspace

This workspace contains **Edu EPUB Creator 0.6.0**, **Edu Ebook Reader 1.2.0**, **sp-hybridization 1.1.0** and their shared browser modules. Source material outside this directory is not modified.

## Run on Windows

1. **Unzip the ZIP and double-click `index.html`** in `epub-creator\` or `ebook-reader\`. Both applications run from `file://` in Edge, Chrome or Firefox with no Node.js, no server and no build step, as the 0.5.4 / 1.1.2 releases did.
2. Choose **Beginner guide**. AI is optional.
3. In the Reader choose **Open file** and select `demo-sp-hybridization-v1.1.0.epub` (in `ebook-reader\`, or `sp-hybridization\dist\` in this workspace) for the modernised Babylon.js sample.

`index.html` loads `app.bundle.js`, a classic script generated from the ES-module source by `tools/build-file-bundle.mjs` (translations and provider settings embedded; fonts in `fonts.bundle.js`; book or preview content in the generated `sandbox-file.html` under `file://`). In double-click mode installing as an app (PWA), the offline cache, Groq, Mistral, Ollama and **Remember** for API keys are not available; each shows a short English and Greek message instead. Gemini and OpenRouter work directly.

**Optional local server** (for installation as an app and for the AI proxy): install **Node.js 22 LTS or newer** from <https://nodejs.org/> (the launchers refuse older versions; `.nvmrc` contains `22`), then double-click `epub-creator\start-windows.cmd` or `ebook-reader\start-windows.cmd`. Keep the terminal open while using it. The Creator uses port 4184 (or the next free port up to 4193); the Reader uses port 4173 (or the next free port up to 4182). The terminal prints the address in use; if the browser opened before the server was ready, refresh it. Alternatively, open PowerShell in this directory and run:

```powershell
npm run start:creator
# Or:
npm run start:reader
```

No production dependency installation is needed to use either application. Browser libraries, fonts and shared modules are bundled.

## Development and tests

```powershell
npm install
npm run sync-shared
npm run build:bundle      # regenerate app.bundle.js, fonts.bundle.js, sandbox-file.html
npm run pack:sp
npm test
npm run lint:a11y
npm run test:file         # file:// checks of both apps in headless Chrome/Edge
node tools/check-font-greek.mjs
node tools/test-frame-browser.mjs
```

After any change to a module in `shared/`, `ebook-reader/` or `epub-creator/`, run `npm run sync-shared` and then `npm run build:bundle`. `npm run check:bundle` and `tests/unit/file-mode-static.test.mjs` fail on a stale bundle. `npm run test:file` stops by itself (watchdog 240 s), closes the browser, and reports "skipped" when no Chrome or Edge is installed; `CHROME_PATH` selects the browser.

If Firefox's Windows sandbox broker cannot create its first tab process (`SpawnTarget`, error `-2147024809`), the test runner closes that browser and retries once with `MOZ_DISABLE_CONTENT_SANDBOX=1` in the test child process only. The JSON result records `contentOsSandboxDisabled` and `startupRetry`. All file-origin, CSP and iframe sandbox checks still run; application failures are never retried. Set `FILE_TEST_NO_SANDBOX=0` to require the OS sandbox, or `1` to select the existing test-only workaround explicitly. This does not change installed browsers or either application.

If the default npm cache is restricted, use a cache outside the workspace, for example `npm install --cache "$env:TEMP\npm-cache"`. `npm test` invokes `node --test tests/` through a directory entry point compatible with Windows. Development dependencies are axe-core, DOMPurify (source of the vendored `shared/vendor/purify.es.mjs`), jsdom and JSZip. Tests use mock AI responses and need no keys or paid account. `tools/check-font-greek.mjs` checks the Greek coverage of the dyslexia font in its `cmap` table; `tools/test-frame-browser.mjs` runs the sandbox-frame checks in a locally installed Chrome or Edge.

Edit `shared/`, then run `npm run sync-shared`. Standalone applications carry generated copies; `npm run check-shared` fails on drift. After adding a browser module, update the corresponding bounded offline cache. `node tools/generate-offline.mjs` updates the Creator cache; the Reader cache is in `ebook-reader/service-worker.js`. `npm run pack:sp` rebuilds the EPUB from the unchanged published 1.0.2 package in `sp-hybridization/legacy/` and copies it into the Reader; run it before `npm test`. No shared module is embedded in an EPUB.

## Documentation and release metadata

Each of `epub-creator/`, `ebook-reader/` and `sp-hybridization/` contains `README.md`, `INSTALL.md`, `ACCESSIBILITY.md`, `PRIVACY.md`, `AI_DISCLAIMER.md`, `LEGAL_NOTE.md`, `THIRD_PARTY_LICENSES.md`, `CHANGELOG.md` (Keep a Changelog), `CITATION.cff`, `.zenodo.json` and `MANUAL_TEST_CHECKLIST.md`. The article support package (change summary, evaluation plan, ready paragraphs, citation guide) is in [article-support/](article-support/README.md). Unverified DOIs are omitted from machine-readable metadata. Draft article text contains clearly marked placeholders; see [article-support/how-to-cite.md](article-support/how-to-cite.md#6-placeholder-checklist-before-publishing) before publication.

## Package the three releases

From this directory in PowerShell, in this order (each step must succeed before the next):

```powershell
npm install
npm run check-shared      # if it fails: npm run sync-shared, then check-shared again
npm run check:bundle      # if it fails: npm run build:bundle, then check:bundle again
npm run pack:sp           # rebuild the sp EPUB (and the Reader's copy) before the tests
npm test
npm run lint:a11y
npm run test:file         # double-click (file://) checks, needs Chrome or Edge
npm run test:browser      # optional, needs Chrome or Edge
# External validators on sp-hybridization/dist/demo-sp-hybridization-v1.1.0.epub:
#   EPUBCheck 5.4.0 (Java) and Ace by DAISY 1.4.6 — exact commands in RELEASE_VALIDATION.md
npm run check:release
npm run scan:secrets
npm run package
```

Record the results of every step (test counts, EPUBCheck and Ace output) in [RELEASE_VALIDATION.md](RELEASE_VALIDATION.md), which lists the exact EPUBCheck and Ace command lines used. Re-run `npm run package` after any change to a packaged file, because the SHA-256 sums change.

`dist/` receives `epub-creator-v0.6.0.zip`, `ebook-reader-v1.2.0.zip`, `sp-hybridization-v1.1.0.zip` and `SHA256SUMS.txt`. Each ZIP has one application folder, its runtime assets, source, licences, documentation and an `article-support/` copy. Development dependencies, caches, tests and test tools are excluded. Creator's development-only `test` script is omitted from its packaged `package.json`; use this workspace for tests. Packaging checks metadata and recursively scans all EPUB/ZIP contents for common credential patterns before writing any ZIP. Fixed timestamps and sorted paths make repeated packaging byte-identical for unchanged input.

The ZIPs need no build or `npm install` to run. Extract the entire folder and double-click `index.html` of the Creator or the Reader; `start-windows.cmd` is optional (installation as an app, AI proxy for Groq/Mistral/Ollama). The chemistry package has a standalone `index.html` with links to its local guide, contents, models and EPUB; its EPUB can also be opened in an EPUB 3 reading system. See [final validation](RELEASE_VALIDATION.md) for publication limits and the finding register. No upload or publication is performed by `npm run package`.

See [Creator instructions](epub-creator/README.md), [Reader instructions](ebook-reader/README.md) and [EPUB instructions](sp-hybridization/README.md). Automated results do not certify WCAG or EPUB accessibility conformance.

### Optional real-browser regression

Run `npm run test:browser` separately from `npm test`. It uses an installed Chrome or Edge (or `CHROME_PATH`) with CDP and software WebGL. It tests the opaque frame, MessagePort replies, TTS highlighting, navigation guard, both demo videos, four WebGL viewers, offline navigation and reading-position preservation. In this managed environment the test browser uses `--no-sandbox`; iframe sandbox and CSP remain enabled. Firefox and real assistive-technology checks are still pending.
