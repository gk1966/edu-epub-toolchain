# Manual test checklist — sp Hybridization in Ethyne, EPUB 1.1.0

The automated EPUB tests in `npm test` check structure, metadata and scripted behaviour in jsdom. They cannot check WebGL rendering, video content, colour contrast or screen-reader output, and they do not replace EPUBCheck or Ace. Complete this checklist before publishing and before adding any `dcterms:conformsTo` claim.

**Record:** tester, date, reading system + version, browser, assistive technology + version, result (Pass / Fail / N/A), notes. Status at the time of writing (5 Dec 2026): **all items pending.**

| Field | Value |
|---|---|
| Tester | |
| Date | |
| Reading systems | Edu Ebook Reader 1.2.0 / Thorium Reader / other |
| Assistive technology | |

## A. Validation

| ID | Scenario | Expected result | Result |
|---|---|---|---|
| A0 | Node.js 22 or newer (`node --version`) | v22.x or later | |
| A1 | `npm run pack:sp` twice | Byte-identical `dist/demo-sp-hybridization-v1.1.0.epub`; Reader copy identical | |
| A2 | EPUBCheck (current release): `java -jar epubcheck.jar dist\demo-sp-hybridization-v1.1.0.epub` | No errors; warnings reviewed and recorded | |
| A3 | Ace by DAISY: `npx @daisy/ace -o ace-report dist\demo-sp-hybridization-v1.1.0.epub` | No violations, or each one documented and justified; metadata report matches `ACCESSIBILITY.md` | |

## B. Navigation and structure

| ID | Scenario | Expected result | Result |
|---|---|---|---|
| B1 | Table of contents and landmarks in Edu Ebook Reader and Thorium | All entries work; landmarks reachable | |
| B2 | "How to use this book" | Instructions match actual controls | |
| B3 | Headings and language with NVDA and Narrator | Heading levels in order; English voice for content, Greek voice for Greek introductions | |

## C. 3D models (repeat for all four)

| ID | Scenario | Expected result | Result |
|---|---|---|---|
| C1 | Tab to canvas; name and description announced | Correct and meaningful | |
| C2 | Arrows, +/−, 1–4, R with canvas focus; same keys with focus elsewhere | Act only with canvas focus | |
| C3 | Turn model shortcuts off | Keys no longer act; buttons still work | |
| C4 | Tab out of canvas | No keyboard trap | |
| C5 | Pause motion; system reduced motion; Reader "Reduce motion" | Rotation/animations stop; state announced (`aria-pressed`) | |
| C6 | All original 1.0.2 controls (menus, toggles, full screen) by keyboard and screen reader | Operable, named, state exposed | |
| C6b | Press P (save image) with canvas focus, in Edu Ebook Reader 1.2.0 and, separately, in Thorium Reader | Reader: **no download** (expected, sandbox without `allow-downloads`); record whether a console message appears. Thorium: record whether a PNG is saved. Update README and ACCESSIBILITY with the result | |
| C7 | Language switch to Greek | Controls translated; `lang` updated | |
| C8 | WebGL disabled (or unsupported reader) | Text version link works and conveys the same information | |
| C9 | Zoom 200 %/400 %; high-contrast and dark themes of the Reader | Controls usable and visible; contrast ≥ 3:1 for controls | |
| C10 | In Edu Ebook Reader 1.2.0: each viewer runs in the sandbox frame (`sandbox-frame.html`, no `allow-same-origin`) | Scene renders; buttons and checkboxes work; no CSP errors in the console other than intentionally blocked network requests | |

## C2. Reading settings in Edu Ebook Reader 1.2.0

| ID | Scenario | Expected result | Result |
|---|---|---|---|
| R1 | Paragraph spacing 0 → 3 em in a text chapter and in a text version | Spacing changes; no clipped text at 2 em | |
| R2 | Dyslexia reading font in the Greek introductions of the text versions and in the Greek quiz feedback | Greek letters (with accents and final ς) shown in OpenDyslexic | |
| R3 | Scroll to the middle of "Foundations", change text size, then paragraph spacing | The same paragraph stays at the top; focus stays on the setting | |

## D. Text versions

| ID | Scenario | Expected result | Result |
|---|---|---|---|
| D1 | Each fallback: description, table caption and headers, two diagrams with alt | Read correctly with screen readers; table navigable | |
| D2 | Content author checks values (bond lengths, angles) and diagrams | Approved or corrected | |

## E. Videos (with the content author)

| ID | Scenario | Expected result | Result |
|---|---|---|---|
| E1 | Do the videos contain audio? speech? (WCAG 1.2.1, 1.2.2) | Recorded; if speech, captions (`<track kind="captions">`) and a transcript are added | |
| E2 | Flash test (e.g. PEAT) for both videos (WCAG 2.3.1) | Result recorded; `unknownFlashingHazard` replaced by `flashing` or `noFlashingHazard` | |
| E3 | Sound hazard | `unknownSoundHazard` replaced by `sound` or `noSoundHazard` | |
| E4 | Video controls by keyboard and screen reader | Operable; names announced | |

## F. Quiz

| ID | Scenario | Expected result | Result |
|---|---|---|---|
| F1 | Answer all 8 questions by keyboard | Legends read; feedback and score announced | |
| F2 | Reset | Reset announced; answers cleared | |
| F3 | Greek feedback | Correct Greek text | |

## G. Privacy

| ID | Scenario | Expected result | Result |
|---|---|---|---|
| G1 | Network tab while reading every chapter | No network requests | |

## H. Before adding a conformance claim

All items above pass; captions/transcripts present where needed; hazards assessed; `accessModeSufficient` updated (e.g. add `textual`); then add `dcterms:conformsTo` "EPUB Accessibility 1.1 - WCAG 2.2 Level AA" with `a11y:certifiedBy`, and update `ACCESSIBILITY.md` and `CHANGELOG.md`.

## Sign-off

| Role | Name | Date | Decision |
|---|---|---|---|
| Tester | | | |
| Content author | | | |
| Release owner | | | |
