# sp Hybridization in Ethyne — interactive EPUB 3 learning module, version 1.1.0

An interactive EPUB 3 book that explains **sp hybridization and bonding in ethyne (C₂H₂)** with four 3D molecular and orbital models (Babylon.js), two short videos, data tables, schematic diagrams and an eight-question self-check quiz. It is written for upper-secondary and first-year university chemistry students and their teachers.

- **File to open:** `dist/demo-sp-hybridization-v1.1.0.epub` (an identical copy is also shipped with Edu Ebook Reader 1.2.0).
- **Not to be confused with** `demo-sp-hybridization-v3.0.epub`, which Edu Ebook Reader also ships: that is an older, separate three.js edition whose "v3.0" is an internal edition label, not a newer version of this book. This README, the accessibility statement and the article describe **only** version 1.1.0.
- **Book language:** English. The new 3D-model controls and the quiz controls can be switched to Greek.
- **Content licence:** **CC BY-NC 4.0** ([LICENSE](LICENSE)). Babylon.js inside the book is Apache-2.0 with its NOTICE ([THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md)).
- **Related documents:** [INSTALL.md](INSTALL.md) · [ACCESSIBILITY.md](ACCESSIBILITY.md) · [PRIVACY.md](PRIVACY.md) · [AI_DISCLAIMER.md](AI_DISCLAIMER.md) · [LEGAL_NOTE.md](LEGAL_NOTE.md) · [CHANGELOG.md](CHANGELOG.md) · [MANUAL_TEST_CHECKLIST.md](MANUAL_TEST_CHECKLIST.md) · [CITATION.cff](CITATION.cff)

## What is in the book

| # | Section | Type |
|---|---|---|
| 0 | Title page | Text |
| — | **How to use this book** (new) | Text: navigation, keyboard use of the 3D models, text versions, motion pause |
| 1 | Foundations | Text |
| 2 | Ethyne structure in 3D | 3D model + text version with geometry table and two diagrams |
| 3 | sp orbitals | Text |
| 4 | sp orbital viewer | 3D model + text version |
| 5 | Videos | Two short videos with names and instructional descriptions |
| 6 | Bonding in ethyne | Text |
| 7 | Axes and π symmetry | 3D model + text version |
| 8 | Complete σ/π explorer | 3D model + text version |
| 9 | Self-check quiz | 8 questions, with feedback in English or Greek |
| 10 | Accessibility notes and references | Text |

## Read the book on Windows (beginners)

For standalone HTML access, double-click `index.html` in this folder. It links to the local guide, contents, four models, text alternatives and downloadable EPUB. No build or server is needed for this entry page. A reading system provides read-aloud, reading preferences and saved progress.

**Option 1 — with Edu Ebook Reader (recommended, supports the 3D models and all accessibility settings)**

1. Install Node.js 22 LTS or newer from <https://nodejs.org/> with the default options.
2. Start Edu Ebook Reader: double-click `start-windows.cmd` in its folder. (In the development workspace: `..\ebook-reader\start-windows.cmd`.) The Reader opens on <http://127.0.0.1:4173/>, or on the next free port up to 4182 if 4173 is busy.
3. Press **Open file** (or Alt+O) and choose `demo-sp-hybridization-v1.1.0.epub`.
4. Read **How to use this book** first.

**Option 2 — any EPUB 3 reading system.** The book opens in other EPUB 3 readers (for example Thorium Reader). Scripted 3D content depends on the reader's support for JavaScript and WebGL. If the 3D models do not appear, use the text versions, which contain all the information as tables, descriptions and diagrams.

## Using the 3D models with a keyboard

Each model is a focusable canvas with a name and a description nearby.

| Keys (when the model has focus) | Action |
|---|---|
| Tab | Move focus to the model, and out of it again (no keyboard trap) |
| ← / → | Rotate around the vertical axis |
| ↑ / ↓ | Tilt up / down |
| + / − | Zoom in / out |
| 1 – 4 | Switch between the preset views |
| R | Reset the view |
| A | Show or hide the bond angle |
| C / S | Compare hybridizations / show or hide all symmetry planes (only in the models that have them) |
| F | Full screen on or off |
| P | Save a PNG image of the model — **does not work in Edu Ebook Reader 1.2.0** (see the note below) |
| Escape | Close the help or the information card, or show/hide the control panel (works anywhere in the model page) |

- **Saving a PNG image (P key or the save-image control) is blocked in Edu Ebook Reader 1.2.0.** The Reader shows book pages in a security sandbox (`sandbox="allow-scripts"` on the frame and `sandbox allow-scripts` in the frame's Content-Security-Policy header) without `allow-downloads`, and browsers do not start downloads from such a frame ([HTML Standard, sandboxing](https://html.spec.whatwg.org/multipage/browsers.html#sandboxing)). Nothing is saved and no error is shown; the keyboard help text inside the book also warns that P may not work in reading systems that block downloads. Other reading systems may or may not allow the download; this was not tested. A controlled image export from the Reader is future work. To keep a picture of a model, use the Windows screenshot tool (Windows+Shift+S).
- Keys work **only when the model has focus** and never together with Ctrl, Alt or Meta, so browser shortcuts such as Ctrl+R are not captured. They are on by default; a checkbox in each viewer turns the model shortcuts off completely (WCAG 2.2, 2.1.4).
- **Screen readers:** the model is exposed as an application region named "3D model". If NVDA or JAWS keeps the arrow keys in browse mode, switch to focus/forms mode (NVDA: Insert+Space; JAWS: Enter) while the model has focus.
- **Orbital groups and symmetry planes** in the control panel are checkboxes: Tab to one and press Space or Enter to show or hide it. Their state is announced as checked or not checked. Colour-only background buttons have names (for example "Dark navy"), and the ☰ button reports whether the panel is expanded.
- **Pause motion** stops automatic rotation and animations. Motion is paused automatically if your system or the Reader asks for reduced motion.
- **Text version** links lead to an equivalent description with a data table and two labelled diagrams. The diagrams are explanatory schematics, not to scale.
- A language selector switches the model controls between English and Greek.

## AI and privacy

The book itself contains **no AI features, no API keys, no tracking and no network access**. If you read it in Edu Ebook Reader, you may use that app's optional AI reading help, which is governed by the Reader's own [privacy notice](https://github.com/gk1966/edu-epub-toolchain/blob/main/ebook-reader/PRIVACY.md) and [AI disclaimer](https://github.com/gk1966/edu-epub-toolchain/blob/main/ebook-reader/AI_DISCLAIMER.md). See [PRIVACY.md](PRIVACY.md) and [AI_DISCLAIMER.md](AI_DISCLAIMER.md).

## Rebuild the EPUB and run the tests (developers)

The EPUB is generated reproducibly from the original 1.0.2 source. In the root of the development workspace, in PowerShell:

```powershell
npm install
npm run pack:sp
npm test
```

- `npm run pack:sp` runs `tools/build-sp-epub.mjs`. Its only input is the published 1.0.2 EPUB kept unchanged in `legacy/demo-sp-hybridization-v1.0.2.epub` (its SHA-256 is checked; `SP_LEGACY_SOURCE` can point to another copy or an extracted folder). It rewrites `src/` from scratch, packs `dist/demo-sp-hybridization-v1.1.0.epub` (first, uncompressed `mimetype`; fixed timestamps, so the file is byte-identical on every build) and copies it into the Reader. Every text patch must match the expected number of times, otherwise the build stops with an error instead of silently shipping a book without a fix.
- `SP_OUT_DIR=<folder>` (PowerShell: `$env:SP_OUT_DIR='C:\temp\sp'; npm run pack:sp`) writes `src/` and `dist/` below that folder only and leaves the repository untouched. The tests use this.
- Edit the migration in `tools/build-sp-epub.mjs` or `tools/sp-viewer-a11y.js`, not in `src/` (which is overwritten).
- `npm test` rebuilds the EPUB into a temporary folder and checks: container, manifest and spine; accessibility metadata; well-formed XHTML; `alt` on every image; text versions with tables and diagrams; quiz semantics and answer keys; axe-core (WCAG 2.0–2.2 A/AA) on the four 3D viewers; keyboard operation of the orbital/symmetry checkboxes; keyboard, opt-out, pause and reduced-motion behaviour of the viewers; Babylon.js licence files identical to `licenses/`; byte-identical rebuilds; and that `dist/` and the Reader copy match the fresh build (if not, run `npm run pack:sp`).

Also validate the EPUB with **EPUBCheck** and **Ace by DAISY** before publishing (see [MANUAL_TEST_CHECKLIST.md](MANUAL_TEST_CHECKLIST.md)):

```powershell
java -jar epubcheck.jar dist\demo-sp-hybridization-v1.1.0.epub
npx @daisy/ace -o ace-report dist\demo-sp-hybridization-v1.1.0.epub
```

## Scientific content

Bond lengths (C≡C ≈ 120 pm, C–H ≈ 106 pm) and angles (H–C–C 180°) follow the original educational text. The content author reviews them for each release.

## How to cite

See [CITATION.cff](CITATION.cff). DOI of this version: [10.5281/zenodo.24889427](https://doi.org/10.5281/zenodo.24889427). All versions (concept DOI): [10.5281/zenodo.21322984](https://doi.org/10.5281/zenodo.21322984).
