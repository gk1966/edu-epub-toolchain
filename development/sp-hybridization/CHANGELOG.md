# Changelog

All notable changes to the EPUB "sp Hybridization in Ethyne" are documented in this file.

The format is based on [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html) (a minor version adds content and accessibility features without removing existing content).

## [Unreleased]

## [1.1.0] - 2026-12-06

Accessibility modernisation of the Babylon.js edition. Previous version: 1.0.2 (Zenodo DOI: 10.5281/zenodo.21442977).

### Corrected (20 December 2026)
- Thorium Reader: the four 3D viewer pages were broken (the control panel covered the model and the page was split into columns or cut off at the right), and in two-column view some boxes of the text chapters were split between columns. Thorium applies its reflowable reading styles to every reflowable page, and the viewer pages are full-screen pages. The four viewer pages (`item02`, `item04`, `item07`, `item08`) are now marked `rendition:layout-pre-paginated` in the spine, so Thorium shows each one as a whole page that scrolls inside itself (one rule added to `styles/viewer-a11y.css` for this), and `styles/ebook.css` keeps each box in one column (`break-inside: avoid`). Readers that ignore the spine property, such as Edu Ebook Reader, show the book as before. No text, model, video or quiz content changed; `tools/build-sp-epub.mjs` applies the change.

### Corrected (18 December 2026)
- 3D viewers: the author credit badge covered the first bottom-bar label ("sp · D∞h"). The EPUB reset style made it absolutely positioned with no offsets; it is now left out of that rule, so it stays at the right end of the bottom bar, as in the original viewers. Only the four `interactive/*.html` pages changed; `tools/build-sp-epub.mjs` applies the change.
- Videos: English and Greek WebVTT subtitles (`media/sp-overview.{en,el}.vtt`, `media/sp-energy.{en,el}.vtt`; `<track kind="subtitles">`, English by default). The two videos have no audio track, so the subtitles describe what is shown on screen. The note under each video, the "How to use this book" chapter, the accessibility chapter, `ACCESSIBILITY.md`, `index.html` and the `article-support/` notes say so; an automated frame-by-frame check found no flashing (at most 3% of the frame changes brightness between frames, no saturated red), but a formal flash test has not been done.
- Accessibility metadata: `auditory` is no longer an access mode (no content has sound), `accessModeSufficient` is `textual,visual`, and the sound hazard is `noSoundHazard`. The flashing hazard stays `unknownFlashingHazard` and the summary is updated.
- The files of the 1.1.0 Zenodo record were replaced again within Zenodo's 30-day correction period; the DOI is unchanged.

### Corrected (11 December 2026)
- Title page: the author's department, school and university (Department of Graphic Design and Visual Communication, School of Applied Arts and Culture, University of West Attica) replace bracketed placeholders left over from the anonymous review copy. Cover: the placeholder line is removed, so the cover shows the title and the author's name only (the module is not a university publication). The build script `tools/build-sp-epub.mjs` now applies this correction. No other content changed.
- The files of the 1.1.0 Zenodo record were replaced within Zenodo's 30-day correction period; the DOI is unchanged. Checksums quoted in `RELEASE_VALIDATION.md` and in `validation/` refer to the build before this correction. The archived `legacy/demo-sp-hybridization-v1.0.2.epub` is kept byte-identical to the 1.0.2 release and still contains the placeholders.
- Quiz: **Check answer** and **Reset quiz** did nothing in reading systems that read the chapter as HTML, including Edu Ebook Reader. When the 1.1.0 build rewrote the quiz page it wrote `>` in the quiz script as `&gt;`, which such reading systems do not decode, so the script stopped with a syntax error. The script now contains a plain `>` (valid XML); `tools/build-sp-epub.mjs` writes it this way. Questions, answers and all other pages are unchanged.

### Added
- Chapter **How to use this book** after the title page.
- Landmarks navigation (`epub:type="landmarks"`) and links to the text versions.
- For each of the four 3D models: an XHTML text version with a long description, a captioned geometry/bonding data table and two labelled SVG schematic diagrams (not to scale); a short Greek introduction.
- Model controls: focusable named canvas, model description, keyboard rotation/zoom/views/reset only while the canvas has focus, a checkbox to turn model shortcuts off, **Pause motion** button, automatic pause under reduced motion (system or reading-system setting), English/Greek control language.
- Videos: accessible names and linked instructional descriptions (explicitly not transcripts).
- Quiz: `fieldset`/`legend` per question, announced feedback, score and reset; English/Greek controls and feedback.
- schema.org accessibility discovery metadata: `accessMode`, `accessModeSufficient`, `accessibilityFeature`, `accessibilityHazard`, `accessibilitySummary`.
- Documentation: `ACCESSIBILITY.md`, `PRIVACY.md`, `AI_DISCLAIMER.md`, `LEGAL_NOTE.md`, `THIRD_PARTY_LICENSES.md`, `MANUAL_TEST_CHECKLIST.md`.
- Reproducible build (`npm run pack:sp`) from the unchanged published 1.0.2 EPUB kept in `legacy/` (checksum-verified), and automated EPUB tests in `npm test`, including axe-core on the four viewers.

### Changed
- Inline event-handler attributes in the viewers were replaced by event listeners (compatible with strict reading-system CSP).
- `dcterms:modified` updated; package prefixes for `schema:` and `a11y:` declared.
- Accessibility summary now states exactly what is and is not verified.

### Fixed
- Removed the navigation document's self-referencing landmark: all landmarks now target spine items (EPUBCheck RSC-011).
- EPUBCheck findings: removed the invalid `scripted` property from foreign `text/html` resources, corrected navigation attributes, and declared the four linked text alternatives as non-linear spine items. Added OPF `xml:lang` and the matching `doc-toc` role; synchronized NCX with the beginner guide.
- Global single-character keyboard shortcuts in the viewers (WCAG 2.1.4); toggle buttons without `aria-pressed`; canvases without accessible names in two viewers.
- Text fallbacks of the interactive pages were not equivalent (two short paragraphs only).
- Error messages in the viewers (start-up and model loading) were written with `innerHTML`; they are now plain text.
- Orbital-group switches (models 04 and 07) could not be reached or operated with the keyboard; orbital-group and symmetry rows are now checkboxes (`role="checkbox"`, `aria-checked`, named by their visible label) operated with Space or Enter (WCAG 2.1.1, 4.1.2).
- Colour-only background buttons had no accessible name in three viewers (WCAG 4.1.2); the ☰ panel button now exposes `aria-controls`/`aria-expanded`; unassociated slider labels are now associated.
- Legacy model shortcuts captured browser chords such as Ctrl+R, and the A/C/S/F/P/Escape keys were undocumented; chords are ignored and all keys are documented in each model and in "How to use this book".
- The 3D canvas is exposed as an application region ("3D model") with guidance for screen-reader focus mode; the viewer no longer makes a status announcement on page load.
- Landmarks now include the table of contents; `accessibilityFeature` declares `ARIA`.
- **Licence metadata:** `.zenodo.json` of 1.0.2 said `cc-by-4.0`; corrected to `cc-by-nc-4.0`, matching `LICENSE`, `CITATION.cff` and the OPF `dc:rights` (CC BY-NC 4.0).
- `README.md` linked to `../reader/` and `../creator/` folders that do not exist in the Zenodo archive.

### Security — final review (before release)
- No inline event-handler attributes and no network access are needed by the book. Its four Babylon.js viewers were checked in headless Chrome inside Edu Ebook Reader 1.2.0's new opaque sandbox frame (`sandbox="allow-scripts"` without `allow-same-origin`, `script-src-attr 'none'`, `connect-src 'none'`): all four created real WebGL scenes with no runtime errors.

### Accessibility — final review (before release)
- Read in Edu Ebook Reader 1.2.0, the book now receives the Reader's paragraph-spacing setting and the OpenDyslexic dyslexia font (which covers Greek), and the reading position is kept when a setting changes. These are Reader features; apart from the keyboard help text (see "Fixed — final review"), the EPUB content itself was not changed in this review.

### Fixed — final review (before release)
- `dist/demo-sp-hybridization-v1.1.0.epub` and the Reader copy are rebuilt with `npm run pack:sp` from the current builder, so that they match the reproducible build checked by `npm test`.
- Documentation: Node.js 22 LTS or newer is stated everywhere; the README states that model shortcuts are on by default (only while a model has focus) and can be switched off; new `INSTALL.md`.
- The keyboard help text inside the EPUB (English and Greek, `KEYS_EN`/`KEYS_EL` in `tools/build-sp-epub.mjs` and the viewer strings in `tools/sp-viewer-a11y.js`) now says that P (save PNG image) may not work inside reading systems that block downloads, such as Edu Ebook Reader.

### Known limitations
- Saving a PNG image of a model (P key / save-image control) does not work inside Edu Ebook Reader 1.2.0, because its sandboxed book frame does not allow downloads; documented in `README.md`, `ACCESSIBILITY.md` and in the keyboard help text inside the EPUB. Behaviour in other reading systems was not tested.
- Video audio, captions/transcripts and flashing are not yet verified; hazards are declared as `unknownFlashingHazard` and `unknownSoundHazard`. No `dcterms:conformsTo` claim.
- EPUBCheck and Ace by DAISY results for the final build are recorded in `RELEASE_VALIDATION.md`. An earlier build gave EPUBCheck 5.4.0 0 errors / 0 warnings, and Ace 1.4.6 one reading-order finding caused by its omission of the foreign HTML viewers; manual assistive-technology testing is pending.

## [1.0.2] - 2026-07-19

Original Zenodo edition: 11 spine items (7 XHTML chapters and 4 Babylon.js 3D viewers with XHTML fallbacks), two MP4 videos, an 8-question quiz and NCX. See the archived 1.0.2 record.
