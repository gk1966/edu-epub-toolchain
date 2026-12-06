# Third-party licences — Edu EPUB Creator 0.6.0

*Last updated: 5 December 2026.*

Edu EPUB Creator's own code (including the shared modules in `shared/`) is released under the **MIT License** (`LICENSE`, `shared/LICENSE`). The application redistributes the third-party components below. Each keeps its own licence; the full texts are shipped in the paths shown. Application libraries and fonts are bundled. Optional cloud AI calls and some system speech voices use the network.

This file has two separate lists: **bundled runtime dependencies** (section 1), which are inside the release ZIP and whose licences must travel with it, and **development and test dependencies** (section 4), which come from the workspace `package-lock.json` and are **not** distributed. The two lists must not be mixed: a version in `package-lock.json` says nothing about the vendored copy in `vendor/`.

## 1. Bundled runtime dependencies (shipped in the release ZIP)

Versions were read from the vendored files themselves (licence banner or version constant), not from `package-lock.json`.

| Component | Version (how verified) | Copyright holder(s) | SPDX licence | Path in this package | Upstream | Licence text |
|---|---|---|---|---|---|---|
| JSZip | 3.10.1 (banner `JSZip v3.10.1` in the file) | © 2009–2016 Stuart Knightley, David Duponchel, Franz Buchinger, António Afonso | MIT (dual-licensed `MIT OR GPL-3.0-or-later`; used under MIT) | `vendor/jszip.min.js` | <https://github.com/Stuk/jszip> | `licenses/MIT-JSZip.txt` |
| pako (inside JSZip and inside Mammoth) | 1.0.x line (JSZip 3.10 declares `pako ~1.0.2`); exact patch not recorded in the minified bundles | © 2014–2017 Vitaly Puzrin, Andrei Tuputcyn; zlib © Jean-loup Gailly, Mark Adler | MIT AND Zlib | inside `vendor/jszip.min.js` and `vendor/mammoth.browser.min.js` | <https://github.com/nodeca/pako> | `licenses/MIT-pako.txt` |
| Mammoth (DOCX import) | 1.12.0 (SHA-256 `5d4c0e7c…a3b9`, identical to the official browser build; the file has no banner) | © 2013 Michael Williamson | BSD-2-Clause | `vendor/mammoth.browser.min.js` | <https://github.com/mwilliamson/mammoth.js> | `licenses/BSD-2-Clause-mammoth.txt` |
| Modules bundled inside Mammoth: underscore, buffer, base64-js, isarray, xmlbuilder, @xmldom/xmldom, bluebird (MIT); ieee754 (BSD-3-Clause); lop, option, dingbat-to-unicode (BSD-2-Clause); pako (MIT AND Zlib) | As bundled by Mammoth 1.12.0 | as listed in the licence file | as listed | inside `vendor/mammoth.browser.min.js` | see the licence file | `licenses/MAMMOTH-BUNDLED-LICENSES.txt` |
| Marked (Markdown import) | 18.0.5 (banner `marked v18.0.5` in the file) | © 2018–2026 MarkedJS; © 2011–2018 Christopher Jeffrey; Markdown © 2004 John Gruber | MIT (Markdown syntax notice: BSD-3-Clause-style, included in the same file) | `vendor/marked.umd.js` | <https://github.com/markedjs/marked> | `licenses/MIT-marked.txt` |
| DOMPurify (HTML sanitiser, new in 0.6.0) | 3.5.1 (banner `DOMPurify 3.5.1` in the file and `shared/vendor/DOMPurify-PROVENANCE.json`) | © Cure53 and other contributors | Apache-2.0 OR MPL-2.0 (dual licence; the recipient may choose either) | `shared/vendor/purify.es.mjs` (unmodified ESM build from the npm package) | <https://github.com/cure53/DOMPurify> | `shared/vendor/DOMPurify-LICENSE.txt` (contains both licence texts) |
| OpenDyslexic Regular (dyslexia reading preference) | 0.990 (font name table; SHA-256 and pinned commit in `shared/fonts/PROVENANCE.json`) | Abbie Gonzalez | OFL-1.1 | `shared/fonts/OpenDyslexic-Regular.otf` | <https://github.com/antijingoist/opendyslexic> | `shared/fonts/OFL.txt` |

### Notes on the font

- The font is redistributed unmodified, together with its SIL Open Font License 1.1 text, and is not sold on its own.
- **OpenDyslexic** is the font used by the **Dyslexia reading font** setting (interface, editor and sandboxed preview).
- OpenDyslexic: the cmap check (`tools/check-font-greek.mjs`, development workspace) covers all 70 assigned characters in U+0386–U+03CE (including accents and final sigma) and 95 Basic Latin characters. The dyslexia option is a reading preference, without a claim of clinical effectiveness. Lexend and Atkinson Hyperlegible Next are not bundled.

For double-click (`file://`) use, `tools/build-file-bundle.mjs` also generates `app.bundle.js` (the application and shared modules, including the unmodified DOMPurify code, wrapped in one classic script) and `fonts.bundle.js` (the OpenDyslexic font file, base64-encoded and otherwise unmodified). These generated files contain the same components under the same licences as listed above.

## 2. Platform features (not redistributed)

File API, Web Storage (`localStorage`, `sessionStorage`), Service Workers, Web App Manifest, `<dialog>` and Web Speech (`speechSynthesis`) are provided by the browser. Speech voices are provided by Windows or the browser vendor under their own terms. Node.js (MIT) is installed separately by the user to run the local server.

## 3. External services (optional, not redistributed)

The optional AI providers (Google Gemini API, OpenRouter, Groq, Mistral AI) are online services used under the user's own account and terms. Ollama (MIT) and any model the user installs with it (for example Llama 3.2 under the Llama 3.2 Community License, Gemma under the Gemma Terms of Use, Qwen under its licence) are installed separately by the user. None of their code or model weights is included in this package.

## 4. Development and test dependencies (from `package-lock.json`; NOT redistributed)

The automated tests in the development workspace use the packages below. They are installed with `npm install` from the workspace `package-lock.json` and are **not** part of the application package.

| Package | Resolved version | SPDX licence |
|---|---|---|
| jsdom | 26.1.0 | MIT |
| axe-core | 4.14.1 | MPL-2.0 |
| jszip (for reading exported EPUBs in tests) | 3.10.2 | MIT OR GPL-3.0-or-later |
| dompurify (source of the vendored `shared/vendor/purify.es.mjs`; copied by the maintainer, not installed by users) | 3.5.1 | Apache-2.0 OR MPL-2.0 |
| Transitive dependencies (about 50 packages in total, including the above) | see `package-lock.json` | MIT, ISC, BSD-2-Clause, BSD-3-Clause, Apache-2.0, MIT AND Zlib |

axe-core is used unmodified as a test tool only; MPL-2.0 file-level copyleft therefore creates no obligation for this application's code.

## 5. Open items for a complete software bill of materials

- The exact patch version of pako inside the two minified bundles is not recorded in the supplied files. All 1.0.x versions are licensed MIT AND Zlib, so the licence statement is not affected.
- `THIRD-PARTY-NOTICES.md` and `THIRD_PARTY_NOTICES.md` are kept as short pointers to this file for existing links.
