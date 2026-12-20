# Release validation - round 4 final checks

## Correction (20 December 2026): sp book in Thorium Reader

- **Problem:** in Thorium Reader 3.x the four 3D viewer pages of the sp book were broken (control panel over the model, page split into columns or cut off at the right), and in two-column view some boxes of the text chapters were split between columns. Thorium (Readium) applies its reflowable reading styles to every reflowable page; the viewer pages are full-screen pages.
- **Change:** the four viewer spine items are marked `rendition:layout-pre-paginated`; `styles/viewer-a11y.css` lets such a page scroll inside its own box in Thorium; `styles/ebook.css` keeps boxes in one column (`break-inside: avoid`). Edu Ebook Reader ignores the spine property and shows the book as before. The Reader's offline cache is renamed `edu-ebook-reader-v33-1.2.0`.
- **Checks after the change:** a copy of the book was opened in Thorium Reader 3.x on Windows, paginated and scrolled: all four viewers shown whole with their controls working, boxes not split, videos with subtitles, quiz working. `npm test` 179/179, `npm run lint:a11y` without failures, `check:release` without failures, `check-shared` and `check:bundle` passed, `scan:secrets` with no findings, EPUBCheck 5.1.0 0 errors / 0 warnings, and a headless Chrome run of all 12 chapters in Edu Ebook Reader (four WebGL scenes, both videos with subtitles, quiz) without errors. Not tested: Apple Books, Google Play Books, Kobo.

## Correction (18 December 2026): video subtitles, Creator preview and display fixes

- **Videos of the sp book:** both videos have no audio track (ffprobe). Each now has English and Greek WebVTT subtitles (`<track kind="subtitles">`, English by default) that describe what is shown on screen. The OPF metadata is `accessMode` textual, visual; `accessModeSufficient` textual,visual; hazards motionSimulation, unknownFlashingHazard, noSoundHazard. Statements below that the videos still need captions, transcripts or a sound review are superseded by this section. An automated frame-by-frame check found no flashing (at most about 3% of the frame changes by 10% luminance or more between frames; no saturated red), but a formal flash test has not been done, so WCAG 2.3.1 remains open.
- **Fixes:** the Creator preview no longer freezes after a large EPUB is imported, the Creator logo is shown correctly, the author credit in the 3D viewers no longer covers the first label, and on phones the Reader title no longer runs under the buttons.
- **Checks after the change:** `npm test` 179/179, `npm run lint:a11y` 37/37, `check:release` without failures, `scan:secrets` with no findings, EPUBCheck 5.1.0 0 errors / 0 warnings on the rebuilt EPUB, and a headless Chrome run of all 12 chapters (four WebGL scenes, both videos with subtitles, quiz) without errors.

## Correction after round 4 (6 December 2026): 3D models, install page, PDF message

This section supersedes the statements below wherever they differ. It was written after a user-side check of the round-4 ZIPs: unzip, double-click `index.html`, open the demonstration books and their 3D sections, and compare with the earlier Zenodo versions (Reader 1.1.2, Creator 0.5.4).

**What was wrong.** In Reader 1.2.0 the four 3D sections of `demo-sp-hybridization-v1.1.0.epub` showed a black area with "Unable to load from blob:…", both after a double-click and with `start-windows.cmd`. Reader 1.1.2 shows the same book's molecules. Cause: the book/preview frame policy had been tightened from `connect-src blob:` (Reader 1.1.2, Creator 0.5.4) to `connect-src 'none'`, which blocks the models that the book reads from its own in-memory `blob:` files. The browser check ignored exactly this error as "intentional", and it only required a Babylon scene to exist, which is also true when the model fails. The sentence in `sp-hybridization/CHANGELOG.md` that the four viewers "created real WebGL scenes" was correct only in that narrow sense; the `sp-hybridization/` folder itself was not changed.

**Changes (both applications keep their version numbers, which are not yet published):**

| Area | Change |
|---|---|
| Book and preview frame policy | `connect-src blob:` instead of `connect-src 'none'` in `sandbox-frame.html`, the generated `sandbox-file.html` (`tools/build-file-bundle.mjs`) and the server's frame header (`server-runtime.cjs`), in both applications. Books can read only their own in-memory files; network and local-file requests stay blocked. |
| Reader `install.html` by double-click | Install button disabled, text points to `start-windows.cmd` (as in the Creator). |
| Reader PDF by double-click | A PDF that cannot be opened shows the bilingual hint instead of a raw pdf.js message. A password-protected PDF is not opened (no password prompt, no bypass) and shows a clear message in the interface language. |
| DRM markers (Reader and Creator import) | Apple FairPlay `META-INF/sinf.xml` added to the refused markers (with Adobe `rights.xml`, Readium LCP `license.lcpl` and real encryption in `encryption.xml`; font obfuscation stays allowed). Checked with test files for each case. |
| Creator details | A new chapter gets its title and placeholder text in the interface language; the List button is translated; downloaded EPUB and project files keep a Greek (or any other script) title in their file name instead of `untitled` (file names inside the EPUB stay ASCII). |
| Offline caches | Renamed `edu-ebook-reader-v28-1.2.0` and `edu-epub-creator-v14-0.6.0`. |
| Tests | `tools/test-file-mode.mjs` no longer ignores blocked `blob:` connections, requires each 3D model to load (meshes > 0, no load error) and checks the Reader install page like the Creator's; its wait helper now tolerates the moment right after navigation when no document exists yet. `tools/test-frame-browser.mjs` also requires the models to load. Assertions that encoded `connect-src 'none'` now require `connect-src blob:` and still reject network and `file:` sources. Harmless SVG-label messages from the demo book's own 3D pages (coordinates computed before the canvas has a size; also present with Reader 1.1.2) are reported separately in the file-mode report and do not fail it; CSP violations always fail. |
| Documentation | Reader and Creator CHANGELOG, README, PRIVACY, MANUAL_TEST_CHECKLIST and two article-support tables describe `connect-src blob:`. |

**Checks run for this correction** (Linux x64 in a clean container, Node.js 22.23.5, Google Chrome headless; packaging an unchanged copy first reproduced the round-4 SHA-256 values exactly):

| Command | Result |
|---|---|
| `npm test` | **179 passed, 0 failed** |
| `npm run lint:a11y` | **37/37** |
| `npm run check-shared`, `npm run check:bundle`, `npm run check:release`, `npm run scan:secrets` | pass; no secret findings |
| `node tools/test-file-mode.mjs --require-browser --chromium-only` | **24 checks**, 0 runtime/console/CSP errors, 0 file fetches, 0 external requests; all 4 + 5 demo 3D viewers with their models loaded; 2 harmless book-content SVG messages reported |
| The same check with the strengthened tests against the unfixed round-4 files | fails at "3D model loaded (meshes > 0)", as intended |
| `node tools/test-frame-browser.mjs` (server mode) | passes, including the 4 models; in this environment its later reading-position step sometimes times out, also with the unchanged round-4 files |
| `npm run package` | see `dist/SHA256SUMS.txt` |

**DOIs (6 December 2026).** The version DOIs were reserved on Zenodo as new versions of the existing records: Edu EPUB Creator 0.6.0 `10.5281/zenodo.24889397` (concept `10.5281/zenodo.21322781`, previous 0.5.4 `10.5281/zenodo.21442687`), Edu Ebook Reader 1.2.0 `10.5281/zenodo.24889426` (concept `10.5281/zenodo.21322911`, previous 1.1.2 `10.5281/zenodo.24354140`), sp hybridization in ethyne 1.1.0 `10.5281/zenodo.24889427` (concept `10.5281/zenodo.21322984`, previous 1.0.2 `10.5281/zenodo.21442977`). They were written into `CITATION.cff` (validated with cffconvert against CFF schema 1.2.0), `.zenodo.json`, the README, CHANGELOG and LEGAL_NOTE files and the article-support texts; the release date is 2026-12-06. The privacy and accessibility texts give the author's institutional e-mail as the private contact.

Not repeated for this correction: Edge, Firefox, Windows, EPUBCheck and Ace (the EPUB files did not change).

## Current round-4 evidence (5 December 2026)

This section supersedes every earlier startup, test-count and archive-status statement below. Windows x64, Node.js 24.18.0, npm 11.16.0. npm's cache was explicitly set to `$env:TEMP/npm-cache` for every npm command. Release versions remain Creator 0.6.0 and Reader 1.2.0. No application source or test was changed during this final validation step. Eight generated classic runtime artifacts were refreshed from their final sources.

Unzip the release ZIP and double-click its application's `index.html`. Node.js and the loopback server are optional for end users; they are needed for development checks, PWA installation and proxy-dependent AI connections. Both applications' packaged index pages load classic JavaScript with embedded translations, provider settings and fonts.

| Command | Current round-4 result | Evidence in validation/round4/ |
|---|---|---|
| `npm run build:file` | 8 classic runtime artifacts generated | build-file.txt |
| `npm run check-shared` | Both shared copies match their source | check-shared.txt |
| `npm test` | **179 passed, 0 failed, 0 skipped** | npm-test-initial.txt; npm-test-final.txt |
| `npm run lint:a11y` | **37 passed, 0 failed, 0 skipped**; jsdom does not measure colour contrast | lint-a11y.txt |
| `npm run test:browser` | Chrome 158.0.8127.108: **11 reported checks**, four WebGL viewers, 2/2 video metadata loads, 173 visible non-space glyphs, reading position within 2 px and real HTTP PDF Worker; **0 runtime errors** | http-browser.txt |
| `npm run test:file` with `REQUIRE_BROWSER=1` | Chrome 158.0.8127.108 **24/24** and Firefox 155.0.1 **21/21**; zero recorded application errors | file-source-chrome-firefox.txt |
| `node tools/test-file-mode.mjs --chromium-only --require-browser` with Edge as `CHROME_PATH` | Edge 158.0.4370.61 **24/24**, zero recorded application errors | file-source-edge.json; file-source-edge.stderr.txt |
| `npm run check:release` | **3/3** metadata, version and licence checks pass | check-release-initial.txt |

The file-mode checks exercise the real file chooser, both Reader EPUB demos, TXT, Markdown, HTML, DOCX, ODT, FB2, CBZ and a synthetic one-page PDF. They check automatic guide dismissal on file selection, remembered Close, embedded OpenDyslexic and bilingual feature-limit notices. Creator checks cover JSON opening, Markdown, PNG and DOCX import, preview and EPUB export; Chromium also imports the exported EPUB again. Chrome and Edge instantiate all nine WebGL scenes across the two demos. Firefox verifies the EPUB text and isolated-frame handshake; the nine Firefox 3D scenes remain a manual check. Large PDFs remain unmeasured.

The Windows Firefox sandbox broker failed before application navigation. The existing runner retried once with the test-only content OS sandbox disabled (`contentOsSandboxDisabled: true`). Chromium uses the test-only `--no-sandbox` flag. No test enables `--allow-file-access-from-files` or disables web security; CSP, file-origin restrictions and HTML iframe sandboxing remain active. Firefox diagnostics and the retry reason are retained in the logs. These results do not replace testing ordinary browser sessions with their normal OS sandbox.

An intermediate full-suite repeat returned **178 passed, 1 failed** because Firefox still failed to create a tab subprocess during its automatic startup retry, before any application navigation (`npm-test-final-attempt1.txt` and its stderr log). The final full suite passed **179/179** with the existing `FILE_TEST_NO_SANDBOX=1` option selected explicitly. The final package and extracted-ZIP browser checks use the same explicit test-environment setting. No application assertion was disabled, retried inside a test, weakened or skipped.

The DOM guide-selection test logs a handled `file.text is not a function` diagnostic from its deliberately minimal jsdom file object. All 37 DOM tests pass; actual file objects and visible book content are separately verified by the real-browser tests.

### Packaging gates

| Command | Result | Evidence in validation/round4/ |
|---|---|---|
| `npm run package` | Three ZIPs produced after shared/bundle checks and the mandatory Chrome/Firefox file-mode gate; Creator **80 entries**, Reader **91**, sp **60** | package-initial.txt; package-final.txt and corresponding stderr logs |
| `node tools/audit-release-zips.mjs validation/round4/zip-contents-initial.json` | **3/3** ZIP CRC/SHA-256 and embedded current-report checks pass; **0 forbidden entries** | zip-audit-initial.txt; zip-contents-initial.json |
| `npm run scan:secrets` | **0 findings**, including nested release archives; initial scan: 1,143 files, 15 archives | scan-secrets-initial.txt; scan-secrets-final.txt |
| `node validation/round4/verify-packages.mjs validation/round4/extracted-initial.json` | All three ZIPs extracted to a unique system temporary directory; source bytes compared for 79 Creator, 90 Reader and 59 sp entries (package.json is intentionally rewritten); both applications have classic app/font bundles and **0 module scripts** in index.html | extracted-initial.json |
| `node tools/test-file-mode.mjs --root <extracted-root> --require-browser` | Extracted applications: Chrome **24/24**, Firefox **21/21**, zero recorded application errors | file-extracted-initial.json and corresponding stderr log |
| `node validation/round4/verify-sp.mjs` | **52/52 source-folder files unchanged** from the pre-validation SHA-256 inventory | sp-before.json; sp-integrity.json |

All test-count placeholders were replaced with **179 tests, 0 failures and 37 passing DOM tests** in this report and the four article-support files; the browser-check counts are separately **24 Chrome, 24 Edge and 21 Firefox**. The report and article text were finalized after the initial successful packaging/extraction checks. The final gate repeats the full suite, release checks, packaging and audit, then extracts the replacement ZIPs and tests them in Chrome/Firefox and Edge. The final evidence files are `npm-test-final.txt`, `check-release-final.txt`, `package-final.txt`, `zip-audit-final.txt`, `zip-contents.json`, `extracted-final.json`, `file-extracted-final.json`, `file-extracted-edge-final.json`, `scan-secrets-final.txt` and their stderr logs, all under `validation/round4/`. Post-freeze outcomes and final digests are recorded in the delivery report; no packaged input is edited after the last package command. ZIP hashes belong only in `dist/SHA256SUMS.txt` and the delivery report, because including them inside their own archives would be self-referential.

### Unchanged sp publication and remaining human checks

`pack:sp` was not run and `sp-hybridization/` was not edited. The full test suite's reproducibility check builds only into a temporary directory. The source-folder hash inventory is `validation/round4/sp-before.json`; `sp-integrity.json` confirms all 52 files are unchanged. Both the Reader demo and the standalone sp EPUB retain SHA-256:

```text
f55567506b05992fc089f73c025e32febc999bcee710367deef8699372bdebab
```

The earlier EPUBCheck 5.4.0 result (**0 errors, 0 warnings**) and Ace 1.4.6 result (**14 passing assertions, 1 failing `epub-toc-order`**) still identify those exact unchanged EPUB bytes. Neither validator was rerun for this startup-only round; their existing reports are retained without converting the Ace failure into a pass.

Manual work remains: an ordinary Windows Explorer double-click in Firefox and Edge with their normal OS sandboxes; native chooser and downloads; all Firefox 3D scenes; NVDA/Firefox and Narrator/Edge keyboard, focus, contrast and reflow checks; actual read-aloud voices; large PDFs; PWA installation and proxy connections; live AI requests with real account/model checks. Manual checklist rows F10-F12 remain NOT RUN. No live AI request, upload or full WCAG/EPUB Accessibility conformance claim is made. The separate sp package's older Reader launch instructions are deliberately unchanged in this scoped round.

## Historical validation records

The sections below are preserved history, not current startup instructions or test totals.

## Round 4, g4-s2 review revision — Reader file-mode evidence (5 December 2026)

This scoped revision supersedes the earlier Firefox/Reader startup verification gaps below. It is not the final round-4 packaging report. No `sp-hybridization/` input or `dist/` archive was changed and `pack:sp` was not run. Creator source changes remain owned by g4-s3; only synchronized shared copies and generated bundles were refreshed here.

| Command | Result | Evidence |
|---|---|---|
| `npm run sync-shared`, `npm run check-shared` | Shared source and both copies match | Repeated successfully before the final test run |
| `npm run build:bundle`, `npm run check:bundle` | 8 current classic artifacts | Repeated successfully before the final test run |
| `npm test` | **171 passed, 0 failed** | `validation/g4-s2-revision-tests.txt` |
| `npm run lint:a11y` | **37 passed, 0 failed** | `validation/g4-s2-revision-a11y.txt` |
| `node tools/test-file-mode.mjs --reader-only` | Chrome 158.0.8127.108: **15 checks**, 9 WebGL viewers, all supported formats, native chooser, font, guide persistence, imported local-script rejection; zero recorded runtime/console/CSP/local-fetch errors. Then Firefox: 14 checks | `validation/g4-s2-revision-file-chrome.txt` |
| Same command with `CHROME_PATH` pointing to Edge | Edge 158.0.4370.61: **15 checks** with the same coverage; then Firefox: 14 checks | `validation/g4-s2-revision-file-edge.txt` |
| `node tools/test-file-mode.mjs --firefox` | Firefox 155.0.1, native WebDriver BiDi: **14 checks**, both EPUBs' visible text and MessagePort readiness, TXT/MD/HTML/DOCX/ODT/FB2/CBZ/PDF, embedded OpenDyslexic and persisted guide dismissal; zero recorded errors | `validation/g4-s2-revision-file-firefox.txt` |
| `node tools/test-frame-browser.mjs` | Chrome: 11 reported checks including real HTTP PDF module Worker, four WebGL viewers, 2/2 video metadata loads, 173 visible glyphs and preserved reading position; zero runtime errors | `validation/g4-s2-revision-http-browser.txt` |
| Full `node tools/test-file-mode.mjs` | **Fails**, correctly: early opaque-frame logging detects the Creator's idle `sandbox-frame.html` loading `shared/frame.js` under `file://` | `validation/g4-s2-revision-file-full.txt` |
| Full runner with unavailable `CHROME_PATH` and `FIREFOX_PATH` | Clean individual skips, exit 0 | `validation/g4-s2-revision-file-skip.txt` |

The single browser entry point is now `tools/test-file-mode.mjs`; the former Reader smoke file is a compatibility wrapper. Its Firefox backend is `tools/test-file-firefox.mjs`, without geckodriver or additional npm packages. `npm run package` invokes the complete browser runner before writing release ZIPs, so the remaining Creator diagnostic prevents premature packaging. g4-s3/g4-s6 must change the Creator's initial preview iframe to `about:blank` and remove `file:` from its unused HTTP frame's script CSP, then repeat the full browser checks before packaging. The new tests were not weakened to hide that diagnostic.

All browser checks use fresh temporary profiles without `--allow-file-access-from-files` or disabled web security. Chromium uses the test-only `--no-sandbox` flag. Firefox's OS subprocess sandbox could not start in this managed Windows environment (`Failed to launch tab subprocess @SB::LA::SpawnTarget`); successful Firefox runs explicitly set `FILE_TEST_NO_SANDBOX=1`, which sets `MOZ_DISABLE_CONTENT_SANDBOX=1` for the child process only. CSP, file-origin checks and the HTML iframe sandbox remain active. Each file-test backend has a 240-second watchdog and cleans up its own browser tree and profile. Installed-browser launch failures are failures, not skips.

PDF evidence is limited to a synthetic one-page fixture. Large-document responsiveness is unmeasured; the Reader README recommends the optional server or the browser's PDF viewer for heavy PDFs. Firefox's nine interactive 3D scenes and real assistive-technology behaviour were not verified in this revision; its EPUB evidence covers visible text and the isolated frame handshake. Human accessibility, real AI requests and final packaging remain separate round-4 work. Earlier round-3 validation and archives below are historical.

## Final round-3 correction: Windows port fallback

The coordinator's subsequent test run stopped during the Creator port-fallback test. A real Windows bind reproduced `EADDRINUSE` on the occupied starting port followed by `EACCES` on the next port. Both application runtimes now continue to the next port for either error, within the original configured attempt limit and the maximum port 65535. Other errors still stop immediately. No tests were changed, skipped or weakened.

After this correction, `check-shared` and `pack:sp` succeeded; `npm test` passed **154/154**, `lint:a11y` passed **34/34**, and the real Chrome check passed all 10 reported checks with zero runtime errors. A separate deterministic diagnostic passed eight cases across both runtimes (recovery after busy/denied ports, exhausted attempts, port 65535 and unrelated fatal errors). A real-server stress diagnostic passed **200 occupied-port cycles**, including **3 EACCES retries**. Evidence is in `validation/round3/fix1-port-fallback.txt`, `fix1-port-stress.txt`, `fix1-tests-final.txt`, `fix1-lint-a11y.txt` and `fix1-browser.txt`.

EPUBCheck was repeated: **0 fatal/errors/warnings/infos**. Ace was repeated: **14 passing assertions and 1 failing `epub-toc-order` assertion**, exit **2**; no rule was disabled. The EPUB SHA-256 and article figures remain unchanged: **154 tests, 0 failures, 34 passing DOM tests**. Current validator summaries remain in `validation/round2/`; diagnostic logs are `validation/round3/fix1-epubcheck.txt` and `fix1-ace.txt`.

This correction and report update precede final release checking and replacement of all three ZIPs. Post-correction packaging, ZIP-audit and credential-scan outputs are recorded in `validation/round3/fix1-release-check.txt`, `fix1-package.txt`, `fix1-zip-audit.txt` and `fix1-secrets.txt`; the detailed audit is `validation/round2/zip-contents.json`. No packaged input is to be modified after replacement. npm's cache remains outside app/ at `$env:TEMP/npm-cache`.

## Final round-3 source and EPUB validation

Validation started on **5 December 2026 at 17:09 Europe/Athens (UTC+02:00)**, after g3-s1 and g3-s2 completed. This section supersedes all earlier counts, stale-archive notices and cleanup limitations below; earlier sections are historical records. Windows x64, **Node.js 24.18.0**, **npm 11.16.0**. Runtime code and tests were not changed during this step. No reciprocal review follows packaging.

The npm cache was explicitly set to `$env:TEMP/npm-cache` before every npm invocation. Java, EPUBCheck, Ace output and browser/package temporary directories are outside app/. The user-deleted .npm-cache, .release-check, IMPLEMENTATION_S3/S4.md and fix1-cmp.sh were not recreated. Historical round-1 validation is archived in validation/archive-round1/ and excluded from releases.

| Command | Final round-3 result | Evidence |
|---|---|---|
| `npm run check-shared` | Both standalone shared copies match source; exit 0 | validation/round3/check-shared.txt |
| `npm run pack:sp` | Rebuilt 1 EPUB; Reader sample is byte-identical; exit 0 | validation/round3/pack-sp.txt |
| `npm test` | **154 passed, 0 failed, 0 skipped**, both before and after the article/report updates; exit 0 | validation/round3/tests-initial.txt; validation/round3/tests-final.txt |
| `node --test tests/unit/docs-claims.test.mjs` | **20 passed, 0 failed, 0 skipped**; exit 0 | validation/round3/docs-claims.txt |
| `npm run lint:a11y` | **34 passed, 0 failed, 0 skipped**; exit 0; jsdom does not measure colour contrast | validation/round3/lint-a11y.txt |
| `npm run test:browser` | Chrome 158.0.8127.108: **10 reported checks**, **4 WebGL viewers**, **2/2 video metadata loads**, **173 visible non-space glyphs**, position within **2 px**, **0 runtime errors**; exit 0 | validation/round3/browser.txt |
| EPUBCheck: `& $validatorJava -jar $validatorJar sp-hybridization/dist/demo-sp-hybridization-v1.1.0.epub --json validation/round2/epubcheck.json` | EPUBCheck **5.4.0**: **0 fatal, 0 errors, 0 warnings, 0 infos**; exit 0 | validation/round2/epubcheck.json; validation/round3/epubcheck.txt |
| `npm exec --yes --package=@daisy/ace@1.4.6 --cache "$env:TEMP/npm-cache" -- ace-puppeteer -E -f -o $aceOutput sp-hybridization/dist/demo-sp-hybridization-v1.1.0.epub` | Ace **1.4.6**: **14 passing subject assertions, 1 failing**, serious `epub-toc-order`; **13 XHTML documents** without other reported violations; exit **2** | validation/round3/ace.txt; validation/round2/ace-summary.json |
| `node tools/summarize-ace.mjs "$env:TEMP/edu-epub-round3/ace-final/report.json" sp-hybridization/dist/demo-sp-hybridization-v1.1.0.epub validation/round2/ace-summary.json` | **15 assertions** retained, including the failure, with EPUB/raw-report SHA-256; exit 0 | validation/round2/ace-summary.json |
| `npm run check:release` | **3/3 releases** pass; exit 0 | validation/round3/release-check.txt |

EPUBCheck used the same external Java 21 JRE and EPUBCheck 5.4.0 JAR paths recorded in the round-2 reproduction commands below. Ace used the installed Chrome, PUPPETEER_SKIP_DOWNLOAD=true, ELECTRON_SKIP_BINARY_DOWNLOAD=1 and its official ace-puppeteer entry point; its output directory was $env:TEMP/edu-epub-round3/ace-final. No validator rule was disabled. The known reading-order limitation remains a **failing Ace result**, not an accessibility-conformance claim.

Both current EPUB files have SHA-256:

```text
f55567506b05992fc089f73c025e32febc999bcee710367deef8699372bdebab  sp-hybridization/dist/demo-sp-hybridization-v1.1.0.epub
f55567506b05992fc089f73c025e32febc999bcee710367deef8699372bdebab  ebook-reader/demo-sp-hybridization-v1.1.0.epub
```

Article-support counts are **154 tests, 0 failures, 34 passing DOM tests**. The documentation checks (**20/20**), full suite (**154/154**) and release checks (**3/3**) were repeated successfully after the count updates. The remaining final gates are `npm run package`, `node tools/audit-release-zips.mjs validation/round2/zip-contents.json` and `npm run scan:secrets`. Their actual outputs are recorded in validation/round3/ and the ZIP audit in validation/round2/zip-contents.json; final ZIP hashes are in dist/SHA256SUMS.txt. This report is frozen before packaging to avoid changing packaged inputs or creating self-referential ZIP hashes. The delivery report records the post-packaging outcomes.

The provider wizard initially selects **Ollama**, unless a different provider has been saved. The beginner guide has **no templates or cover selector**; those controls are in the main editor. Creator preview now receives theme and reduced motion (CSS animation/transition suppression); exported publication CSS is unchanged. Keyboard help in both languages describes the P/PNG restriction in download-blocking readers. Atkinson assets are no longer distributed with Creator.

Human tasks remain: keyboard/screen-reader/contrast/reflow checks, additional browsers and speech, real AI calls and account/model checks, verified video captions/transcripts/flashing assessment, chemistry/media-rights confirmation, public contact route, Zenodo DOI assignment and author approval, article references and research-ethics approval. No upload or live AI request was performed; full WCAG 2.2 AA or EPUB Accessibility 1.1 conformance is not claimed.

---

# Release validation - round 2

## Current source: accessibility and consistency review revision of g2-s2

This section supersedes earlier application-runtime/test counts below. The sp EPUB and its EPUBCheck/Ace evidence are unchanged. The ZIPs in `dist/` predate this revision and still require the coordinator's final packaging run after all team changes finish. No current-archive claim is made here.

The full suite ran on Windows with Node.js **22.23.5** (the cached Node 22 executable was placed first on PATH). Evidence is stored in `validation/g2-s2-revision-*`.

| Command | Current source result |
|---|---|
| `npm run sync-shared`; `npm run check-shared` | Shared source and both standalone copies match |
| `npm test` (Node 22.23.5) | **146 passed, 0 failed, 0 skipped**; `validation/g2-s2-revision-tests-node22.txt` |
| `npm run lint:a11y` | **33 passed, 0 failed**; `validation/g2-s2-revision-a11y.txt`; jsdom excludes contrast measurement |
| `node tools/check-font-greek.mjs` | **70/70 Greek, 95/95 Basic Latin, 9/9 Greek typography**, no missing mappings; `validation/g2-s2-revision-font.json` |
| `node tools/test-frame-browser.mjs` | Chrome 158: original `margin:0` preserved; 173 required non-space glyphs rasterise visibly; position within 2 px; keyboard focus preserved; four WebGL viewers, media and offline frame pass; **0 runtime errors**; `validation/g2-s2-revision-browser.txt` |
| `npm run check:release` | All three version, licence, metadata and language checks pass; `validation/g2-s2-revision-release.txt` |

Paragraph spacing is now `null` by default, preserving publisher CSS. Explicit 0–3 em overrides affect `p`, `li`, `dd` and `blockquote` only in reading/editing content, including opaque frames. Dialog and guide paragraphs keep their own styles. The original-spacing checkbox removes the override; input previews without storage writes, while change commits it. Existing numeric saved choices remain numeric. Settings messages transfer the dyslexia font only once per document; an opaque-origin font blob is created locally in the frame and reused.

The Reader publishes throttled scroll snapshots, waits up to 1.2 seconds for a fresh position and falls back to the last snapshot for that render/book/path. Tests exercise a response delayed by 500 ms, a non-responsive frame, stale navigation replies and book changes after `render:false`, with anchor/ratio restoration and no focus call.

Gemini uses the native `/v1beta` API and `x-goog-api-key`. **Generation POST requests are never automatically replayed** after a network/CORS failure; only read-only model-list GET requests may use loopback-proxy fallback. The consent preview therefore describes the actual generation route. Proxy key syntax/length is checked before forwarding. Gemini is marked `openaiCompatible: false`. All provider calls in these tests are mocked; no real key was used.

OpenDyslexic Regular **0.990**, **SIL OFL 1.1**, is unchanged from the official `antijingoist/opendyslexic` repository at commit `1824da5c0e41dc3e13ffc7f3a636dcaf695d61b7`. Provenance now includes Greek punctuation. Synthetic sfnt fixtures exercise cmap format 4 with nonzero `idRangeOffset` and format 12; real Chrome canvas rendering complements cmap checks by detecting invisible mapped non-space glyphs. This is a reading preference, without clinical-effectiveness claims.

Manual screen-reader/keyboard/contrast review and live AI tests remain pending. The final package step must regenerate ZIPs and SHA-256 files; this revision did not run EPUBCheck/Ace again because the publication EPUB did not change.

## Current source: security review revision of g2-s1

This section supersedes the earlier application-runtime/test counts below. The earlier EPUBCheck/Ace evidence still identifies the unchanged sp EPUB. The existing ZIPs in dist/ were produced before this source revision and must be regenerated in the coordinator's final packaging step, after all team revisions finish; no current-ZIP claim is made here.

Validated on Windows x64 with Node.js 22.23.5 and npm 11.16.0. Node 22 was placed first on PATH using the external cache path documented above.

| Command | Current revision result |
|---|---|
| npm run sync-shared; npm run check-shared | Both standalone shared copies match source |
| node --test tests/unit/security-round2.test.mjs | 14/14 security regressions pass (also included in the full suite) |
| npm test | 136 passed, 0 failed, 0 skipped; exit 0 |
| npm run lint:a11y | 29 passed, 0 failed; exit 0. DOM tests exclude colour-contrast measurement. |
| npm run check:release | 3/3 source releases pass metadata, version, licence and translation-binding checks; exit 0 |
| npm run test:browser | Chrome 158.0.8127.108: both embedded videos load metadata; four Babylon/WebGL viewers, TTS/highlighting, offline navigation and reading-position preservation pass; unexpected navigation is stopped and raw window reply spoofing is rejected. Zero runtime errors. |

DOMPurify remains 3.5.1. Publication sanitisation retains embedded image/audio/video data URLs, WebVTT tracks, SVG image resources, core MathML and reserved document IDs. The visual-editor round-trip preserves safe MathML while repeated mXSS fixtures still reject active elements and event attributes. Legacy x-javascript is retained; malformed inline handlers are separated into independent blob scripts. Both Apache-2.0 and MPL-2.0 licence texts are shipped, and DOMPurify-PROVENANCE.json records the vendored ESM SHA-256 for verification without node_modules.

The initial opaque-frame handshake checks origin, source, render ID and an unpredictable per-render nonce and is consumed once. Publication replies use a fresh MessagePort per render, closed on replacement/reset. HTML anchors, image-map areas and SVG anchors are mediated. The navigation guard allows the two observed normal loads (shell and controlled document.write); an additional document load invalidates the render, clears its payload, resets the shell and announces an accessible warning. Selection messages are debounced for 150 ms. Invalid PORT values produce a friendly error in both launchers; the port-fallback test chooses its own occupied ephemeral base and subscribes to child exit before terminating it.

**Limits and future work:** the load guard detects a replacement after it loads; it cannot guarantee that no initial navigation request can leave the computer. Opaque-origin isolation protects application storage/API keys, while malicious publication code may still include its own text in such a request. The privacy/accessibility notices explain this distinction. Firefox CSP/document.open/write behaviour and real NVDA/Firefox or Narrator/Edge testing remain unverified. Large media still travel as data URLs in the HTML payload; separate transferable Blob resources are future work. The browser test is an explicit optional npm run test:browser command, separate from npm test, and uses the managed environment's test-process --no-sandbox flag. No claim is made that every unsafe-inline was removed: parent and frame script-src exclude it, while style-src still permits inline styles.

## Earlier round-2 packaging and EPUB validation record

Validation date: **5 December 2026**. Windows x64, **Node.js 22.23.5**, npm **11.16.0**. Releases: EPUB Creator **0.6.0**, eBook Reader **1.2.0**, sp-hybridization **1.1.0**. This report records automated checks, not WCAG, EPUB Accessibility, legal certification or publication approval.

## Runtime and evidence

Node 22 was selected from the external npm cache and placed first on PATH for all npm scripts and child processes. npm's cache is `$env:TEMP/npm-cache`. Java, EPUBCheck, Ace and temporary package extractions are outside the workspace. The actual release checker, `tools/release-check.mjs`, creates no temporary directories. The ZIP regression now uses `os.tmpdir()`, cleans its unique directory in `finally`, and checks the resolved cleanup path.

The publication EPUB and Reader sample are byte-identical:

```text
af55e5a0c65cb89a4b8bcee1a9ec49bf69e0ff5f80d103b12e5ca7522df86810  sp-hybridization/dist/demo-sp-hybridization-v1.1.0.epub
af55e5a0c65cb89a4b8bcee1a9ec49bf69e0ff5f80d103b12e5ca7522df86810  ebook-reader/demo-sp-hybridization-v1.1.0.epub
```

## Commands and results

Commands ran from app/. Current logs and summaries are in `validation/round2/`. External-tool variables used below:

```powershell
$java = "$env:TEMP/edu-epub-round2/validators/java/jdk-21.0.13.1+2-jre/bin/java.exe"
$jar = "$env:TEMP/edu-epub-round2/validators/epubcheck/epubcheck-5.4.0/epubcheck.jar"
$epub = 'sp-hybridization/dist/demo-sp-hybridization-v1.1.0.epub'
$out = "$env:TEMP/edu-epub-round2/ace-final"
$env:npm_config_cache = "$env:TEMP/npm-cache"
$env:PUPPETEER_SKIP_DOWNLOAD = 'true'
$env:ELECTRON_SKIP_BINARY_DOWNLOAD = '1'
$env:PUPPETEER_EXECUTABLE_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
```

| Command | Result | Evidence in validation/round2/ |
|---|---|---|
| `node --version`; `npm --version` | 22.23.5; 11.16.0 | Runtime selected before all scripts |
| `npm ci --cache "$env:TEMP/npm-cache"` | 55 packages added, 56 audited, **0 reported vulnerabilities**; exit 0 | install.txt |
| `npm run check-shared` | Both application copies match source; exit 0 | check-shared.txt |
| `npm run pack:sp` | Rebuilt 1.1.0 from the checksum-verified legacy EPUB and synchronized the Reader sample; exit 0 | pack-sp.txt |
| `npm test` | **127 passed, 0 failed, 0 skipped**; exit 0 | tests.txt |
| `npm run lint:a11y` | **27 passed, 0 failed**; exit 0. This counts DOM tests, not all audited states; colour contrast is excluded in jsdom. | lint-a11y.txt |
| `node tools/check-font-greek.mjs` | OpenDyslexic cmap: **70/70 Greek, 95/95 Latin**, no missing required code points; exit 0 | font-greek.json |
| `node tools/test-frame-browser.mjs` | Chrome **158.0.8127.108**: frame isolation, all four WebGL viewers, offline navigation and font/reading-position checks; **0 runtime errors**, position within **2 px**; exit 0 | browser.txt |
| `& $java -jar $jar $epub --json validation/round2/epubcheck.json` | EPUBCheck **5.4.0**: **0 fatal, 0 errors, 0 warnings, 0 infos**; exit 0 | epubcheck.json, epubcheck.txt |
| `npm exec --yes --package=@daisy/ace@1.4.6 --cache "$env:TEMP/npm-cache" -- ace-puppeteer -E -f -o $out $epub` | Ace **1.4.6**: **14 passing subject assertions, 1 failing**, one serious `epub-toc-order` violation; **13 XHTML documents with no other reported violations**; exit **2** | ace.txt, ace-summary.json |
| `node tools/summarize-ace.mjs "$out/report.json" $epub validation/round2/ace-summary.json` | Retains the failure, input EPUB SHA-256 and raw-report SHA-256 without machine-specific extraction paths | ace-summary.json |
| `npm run check:release` | **3/3 releases** pass version, licence, required-document, metadata and translation-binding checks; Reader EPUB equals publication EPUB; exit 0 | release-check.txt |
| `npm run package` | **3 new ZIPs** and SHA256SUMS.txt; archives scanned before writing; exit 0 | package.txt; dist/SHA256SUMS.txt |
| `node tools/audit-release-zips.mjs validation/round2/zip-contents.json` | CRC and SHA-256 verified for **3/3 ZIPs**, current report/summaries match source bytes, **0 forbidden entries**, current nested EPUBs; exit 0 | zip-contents.json |
| `npm run scan:secrets` | **0 credential-pattern findings**, including nested release ZIPs/EPUBs; exit 0 | secrets.txt |

EPUBCheck 5.4.0 was verified as the current production release using its [official release page](https://github.com/w3c/epubcheck/releases). Ace 1.4.6 was verified with `npm view @daisy/ace version --cache "$env:TEMP/npm-cache"`. Ace used its official Puppeteer entry point and installed Chrome; no validator rule was disabled. The browser test and Ace runner use a test-process `--no-sandbox` flag in this managed environment; the application's iframe sandbox, CSP and origin checks remain active. This does not constitute a normal-user browser or assistive-technology audit.

## Corrections during this step

EPUBCheck initially reported one RSC-011 error: the landmarks list linked to `nav.xhtml#toc`, while the navigation document is not a spine item. The builder now omits that invalid self-reference and retains the bodymatter landmark. The regression checks every landmark target against the manifest/spine. A new build and EPUBCheck confirmed zero errors and warnings. TOC, NCX and all 12 primary spine targets, including four foreign HTML viewers, remain aligned. The four XHTML text alternatives remain non-linear spine items.

At that earlier packaging run, article templates gave 127 tests, 27 DOM tests and the EPUBCheck/Ace results. The current source counts are in the revision section above. Unimplemented AI quizzes, AI term definitions, reader self-check questions, guide templates or cover selection in the beginner guide and editable consent previews remain future work.

## Ace limitation and human work

Ace's parser omits the four `text/html` viewer documents. Its reading-order check cannot resolve the first viewer TOC target and reports `epub-toc-order`. The independent regression compares every primary spine target with the TOC and NCX, and EPUBCheck accepts their fallback chains. The Ace result is **fail**, not a clean pass. Ace does not validate the four viewers' runtime WebGL behaviour.

No complete keyboard-only/screen-reader assessment with NVDA/Firefox or Narrator/Edge, human contrast/reflow review, actual speech assessment, or live AI request with real credentials was performed in this step. AI requests and Gemini routing are tested with mocks. Models, quotas and provider terms require an account check before use. The older three.js demo is retained for compatibility and was not independently revalidated here.

Videos still require author-verified captions/transcripts, sound and flashing review; WCAG 1.2.1, 1.2.2 and 2.3.1 remain open. Chemistry values, media rights and incomplete third-party bundle provenance require the author's review. New-version DOI assignment, author approval, article literature verification and ethics approval for participant research are external publication tasks. No upload or DOI assignment was attempted. Browser storage is not encrypted. Creator and Reader require localhost and Node.js 22 or newer rather than direct `file://` use. Script CSP no longer permits inline execution; style CSP still permits inline styles.

## Packaging and cleanup limitation

Each ZIP contains one standalone application folder, runtime assets/licences/English documentation, article templates, this report and only `validation/round2/epubcheck.json` plus `validation/round2/ace-summary.json`. Dependencies, caches, intermediate implementation notes and historical validation reports are excluded. Regression tests compare deterministic ZIPs across two runs, extract all three archives, and start both packaged servers without parent folders or installed dependencies. Fixed ZIP-entry timestamps are intentional for reproducibility; filesystem output timestamps identify the new packaging run.

Physical removal of pre-existing caches and intermediate implementation notes was blocked by the automatic command-approval policy (`blocked by policy`). Those files and historical validation reports remain in the workspace and are not represented as deleted. The comparison helper in the parent project folder is outside this step's writable workspace and remains. Packager exclusions, ignore rules and the ZIP audit prevent these files entering the runtime archives. No historical validation report is linked as current evidence. Physical cleanup remains outstanding.

The credential scan excludes dependencies, caches and Git metadata; it recursively checks the remaining workspace and ZIP/EPUB contents, reporting locations/rule names without values. Pattern scanning cannot prove absence of all secrets; no Git-history scan is claimed.

## Reproduction

Use Node.js 22 or newer, then `npm ci --cache "$env:TEMP/npm-cache"`, `npm run check-shared`, `npm run pack:sp`, `npm test` and `npm run lint:a11y`. Run the external validators on that exact EPUB, update this report/article counts, then run `npm run check:release`, `npm run package`, `node tools/audit-release-zips.mjs validation/round2/zip-contents.json` and `npm run scan:secrets`. Do not modify packaged inputs while reproducibility tests run. ZIP checksums are in `dist/SHA256SUMS.txt`; embedding them here would create self-referential archive hashes.
