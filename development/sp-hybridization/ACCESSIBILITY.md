# Accessibility statement — sp Hybridization in Ethyne, EPUB 1.1.0

*Statement date: 5 December 2026; updated 18 December 2026 (video subtitles and sound metadata). Applies to `dist/demo-sp-hybridization-v1.1.0.epub`.*

## Conformance status

| Standard | Target | Status at release |
|---|---|---|
| EPUB Accessibility 1.1 | Conformance at WCAG 2.2 Level AA | **Not claimed.** Discovery metadata is complete; `dcterms:conformsTo` and `a11y:certifiedBy` are deliberately absent until the manual review below is finished. |
| WCAG 2.2 Level A/AA (content documents) | Full conformance | **Not yet confirmed.** Known gaps: a formal flash test of the videos and the manual review (see limitations). |

The book is honest about what is and is not verified: its own accessibility summary says so, and reading systems such as Edu Ebook Reader display it.

## Accessibility metadata in the package (OPF)

| Property | Value |
|---|---|
| `schema:accessMode` | textual, visual |
| `schema:accessModeSufficient` | textual,visual |
| `schema:accessibilityFeature` | structuralNavigation, tableOfContents, readingOrder, alternativeText, longDescription, displayTransformability |
| `schema:accessibilityHazard` | motionSimulation, unknownFlashingHazard, noSoundHazard |
| `schema:accessibilitySummary` | States the new features, that the videos have no sound and have English and Greek subtitles and text descriptions, that a formal flash test has not been done, and that full textual sufficiency and conformance have not been attested |
| `dcterms:conformsTo`, `a11y:certifiedBy` | Absent (no claim) |

`accessModeSufficient` is intentionally conservative: `textual,visual`. The two videos have no audio track, so `auditory` is not an access mode; their content is also given as text (nearby descriptions and subtitles), but the 3D models and diagrams are still primarily visual.

## Accessibility features

**Structure and navigation**
- Navigation document with table of contents and **landmarks**; NCX for older readers; logical reading order; headings in order; `lang` on every document.
- New chapter **How to use this book** explains navigation, the keyboard controls of the models, text versions and motion pause.

**3D models (four Babylon.js viewers)**
- Each canvas is focusable (`tabindex="0"`), has an accessible name and a nearby description (`#model-description`).
- Keyboard: arrows rotate, +/− zoom, 1–4 change view, R resets — **only while the canvas has focus**. Tab leaves the canvas. A checkbox turns the model shortcuts off (WCAG 2.1.4). In 1.0.2 these keys were global single-character shortcuts.
- **Pause motion** (`aria-pressed`) stops automatic rotation and scene animations; `prefers-reduced-motion` and the Reader's reduced-motion setting pause motion automatically (WCAG 2.2.2).
- Toggle buttons expose their state (`aria-pressed`); icon-only buttons have names.
- Control language can be switched between English and Greek.
- Inline event-handler attributes were replaced by event listeners, so the viewers work under a strict reading-system CSP.

**Text versions (XHTML fallbacks)**
- Every interactive page has a manifest fallback with a long description, a geometry/bonding **data table with caption**, and two labelled SVG schematics with `alt` text. The diagrams are explanatory, not to scale, and not WebGL screenshots.
- A short Greek introduction is included in each text version.

**Reading settings (in Edu Ebook Reader 1.2.0)**
- When the book is read in Edu Ebook Reader, the Reader's text size, line, letter, word and **paragraph spacing**, themes, reduced motion and the **OpenDyslexic** dyslexia font (which contains Greek letters) are applied to the chapters, and the reading position is kept when a setting changes. These are features of the Reader, not of the EPUB file; other reading systems offer their own settings.

**Media**
- Both videos have accessible names and are linked (`aria-describedby`) to instructional text descriptions.

**Quiz**
- Each question is a `fieldset` with a `legend`; feedback and score are announced; reset is announced; controls and feedback can be switched to Greek. Answer keys are unchanged from 1.0.2.

## How it was tested

| Method | Result (5 Dec 2026) |
|---|---|
| Automated EPUB tests in `npm test` (structure, metadata, XHTML well-formedness, `alt`, fallbacks with table and two images, video names and descriptions, quiz semantics, viewer keyboard/opt-out/pause/reduced-motion with a scene stub, script compilation, reproducible build) | Recorded for the final build in `RELEASE_VALIDATION.md` |
| Headless Chrome, inside Edu Ebook Reader 1.2.0 (`node tools/test-frame-browser.mjs`) | All four Babylon.js viewers created real WebGL scenes inside the sandboxed book frame; 0 runtime errors (software rendering; not a screen-reader test) |
| EPUBCheck and Ace by DAISY | Run on the final `dist/demo-sp-hybridization-v1.1.0.epub`; the exact versions and results are recorded in `RELEASE_VALIDATION.md` in the release ZIP. An earlier build gave EPUBCheck 0 errors / 0 warnings and Ace 1 `epub-toc-order` failure (Ace's parser excludes the four foreign HTML viewers; TOC/NCX/primary-spine equality is tested independently). That earlier result is **not** a clean Ace result. |
| Manual: NVDA + Firefox and Narrator + Edge in Edu Ebook Reader, Thorium Reader, keyboard only, zoom, contrast, WebGL on/off | **Pending** — see [MANUAL_TEST_CHECKLIST.md](MANUAL_TEST_CHECKLIST.md) |

## Known limitations

1. **Videos:** the two videos have no audio track (checked with ffprobe, 18 December 2026), so they contain no speech or sound (`noSoundHazard`). Each has English and Greek WebVTT subtitles (`<track kind="subtitles">`, English by default) that describe what is shown on screen, and a nearby text description of the learning point. WCAG 1.2.2 (captions) therefore has no audio to caption; WCAG 1.2.1 (video-only alternative) is addressed by the descriptions and subtitles but has not been confirmed in a manual review. An automated frame-by-frame check found no flashing, but a formal flash test has not been done, so WCAG 2.3.1 (three flashes or below threshold) remains **open** (hence `unknownFlashingHazard`).
2. **3D content** requires JavaScript and WebGL in the reading system. The keyboard controls of the four Babylon.js scenes are implemented but not yet verified with NVDA/Narrator; screen-reader users should use the text versions (XHTML fallbacks), which carry the same information.
3. **Pre-existing viewer panels** from 1.0.2 (control menus, full screen, save image) have not all been re-tested with screen readers.
3a. **Save image (PNG)** does not work in Edu Ebook Reader 1.2.0: the Reader's sandboxed book frame does not allow downloads (`sandbox allow-scripts` without `allow-downloads`), so the P key and the save-image control do nothing there and give no feedback. The keyboard help text inside the book (English and Greek) states that P may not work in reading systems that block downloads. Behaviour in other reading systems was not tested. A screenshot (Windows+Shift+S) is the workaround; a controlled export is future work.
4. **Scientific chapters** are in English only; Greek is limited to controls, quiz feedback and introductions to the text versions.
5. **Approximate values** (C≡C ≈ 120 pm, C–H ≈ 106 pm) come from the original text and await the content author's review for this release.
6. **Two demonstration files, two editions.** This statement covers only `demo-sp-hybridization-v1.1.0.epub` (Babylon.js edition, this release). The file `demo-sp-hybridization-v3.0.epub` bundled with Edu Ebook Reader is an older, separate three.js edition (its "v3.0" is an internal edition label, not a later version of this book); it was not re-evaluated.

## Feedback and contact

Report barriers at <https://github.com/gk1966/edu-epub-toolchain/issues> with the label **accessibility** (state the reading system, browser and assistive technology). We aim to reply within 10 working days.

**You do not need a GitHub account, and you do not have to report publicly.** You can also write privately to the author, Georgios Korakakis (University of West Attica), at <gkorakakis@uniwa.gr> (ORCID: <https://orcid.org/0009-0005-0042-6348>). Reports in Greek or English, in any format, are welcome; ask through the same channel if you need the content in another format.
