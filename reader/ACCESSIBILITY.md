# Accessibility statement — Edu Ebook Reader 1.2.0

*Statement date: 5 December 2026. Applies to version 1.2.0 of the application.*

## Our commitment

Edu Ebook Reader aims to let everyone read educational books, including people who use only a keyboard, screen readers, magnification, speech output, high-contrast or dark themes, and readers with dyslexia or attention difficulties.

## Conformance status

| Standard | Target | Status at release |
|---|---|---|
| WCAG 2.2, Level A and AA (application interface) | Full conformance | **Not yet confirmed.** Self-assessed by the developers; automated checks pass; the manual evaluation with assistive technologies is pending. Full conformance is therefore **not** claimed. |
| EN 301 549 v3.2.1, clause 9 | Follows WCAG 2.2 AA | Same as above. |
| EPUB Accessibility 1.1 (reading-system support) | Display a book's accessibility metadata; honour fallbacks; pass reading settings to content | Implemented; see below. The accessibility of each **book** depends on its publisher. |

## Accessibility features

**Opening books and keyboard operation**
- **Open file** is a real button (Alt+O). In 1.1.2 it was a label for a hidden input and could not be reached by keyboard.
- All functions are designed to be keyboard-operable (automated DOM tests cover the main flows; a complete manual keyboard pass is pending). Shortcuts use Alt plus a letter; the only single-character shortcut (`?` for help) can be switched off (WCAG 2.2, 2.1.4). The **Keyboard shortcuts** dialog lists them all; see [README.md](README.md#keyboard-shortcuts).
- Shortcuts also work while focus is inside the book frame, through a secure message bridge.
- Skip link to the reading area; visible 3 px focus outline (system highlight in Windows contrast themes); focus moves to the start of a new section after navigation and returns to the opener when a dialog closes.

**Screen readers**
- Landmarks (banner, navigation for the contents, main reading area), visually hidden `h1` with the book title, current contents entry marked `aria-current="page"`.
- Live announcements: "Section n of N: title" (EPUB) and "Page n of N" (PDF, CBZ).
- The book frame's title is the section title (plus "text version" when shown); the language of each section is passed on so the screen reader uses the right voice.
- Range sliders announce their value with units (`aria-valuetext`).
- PDF pages have `role="img"` with a page label and, when the PDF permits text extraction, an expandable "Text of this page".
- Book accessibility metadata (schema.org, `dcterms:conformsTo`, `a11y:certifiedBy`, hazards) is shown in an "Accessibility of this book" panel, following the W3C Accessibility Metadata Display Guide. The panel shows the publisher's claims without endorsing them.

**Reading, vision and dyslexia settings**
- Default (paper), High contrast and Dark (night) themes, plus sepia in the sidebar; Windows contrast themes (`forced-colors`) and `prefers-contrast` are respected.
- Text size up to 200 %, line height, letter spacing, word spacing and **paragraph spacing**, applied inside the book. Paragraph spacing is a slider from 0 to 3 em (original spacing by default; optional override) in the shared **Accessibility settings** dialog, with its value announced as text (`aria-valuetext`); 2 em meets the WCAG 1.4.12 value for spacing after paragraphs. Settings reach the sandboxed book frame by message, so they apply without giving the book access to the app.
- **Your reading position is kept when settings change.** Before the section is redrawn, the Reader records the first visible paragraph and its offset; afterwards it scrolls back to that paragraph (falling back to the same scroll percentage). Keyboard focus stays on the control you changed, and a late reply from a section you have already left is ignored. This also applies to plain-text formats shown outside the frame.
- **Dyslexia reading font:** the bundled **OpenDyslexic** Regular 0.990 (SIL OFL 1.1). A `cmap` table check confirms all 70 assigned Greek characters in U+0386–U+03CE (accented vowels and final sigma included) and all 95 Basic Latin characters, so Greek books are displayed in the same font. It is a reading preference, without a claim of clinical effectiveness.
- The sidebar **Font** list also offers **Latin readability (Atkinson)**, the bundled Atkinson Hyperlegible font (OFL-1.1). It has no Greek glyphs; Greek text falls back to a system font with that option, as the option name says.
- Reduce motion, passed to the book (`data-reduced-motion`); the demonstration book pauses its 3D animation.

**Interactive and multimedia content**
- When a book provides an XHTML fallback for an interactive page, the **Text version (no 3D)** button switches to it, and the choice persists.
- Arrow keys inside a focused 3D model rotate it; Tab leaves it.

**Read aloud**
- Reads the whole section (no length limit), sentence by sentence, with the current sentence highlighted in the book and displayed next to the controls; voice, speed, pause, resume and stop. Reading stops when you change section.

**Optional AI**
- The AI setup guide, the disclosure and the request preview are keyboard-operable dialogs announced to screen readers. The preview shows the exact text in a labelled, read-only text area. Answers appear as plain text with a visible "AI-generated suggestion — please review" label.

## How we tested

| Method | Scope | Result (5 Dec 2026) |
|---|---|---|
| axe-core 4.14 in jsdom (`npm run lint:a11y`) | Initial UI in English and Greek, all guide steps, shortcuts/settings/AI dialogs, a loaded EPUB with navigation, search and learning panels | 0 violations (colour contrast excluded) |
| DOM and unit tests (`npm test`) | Keyboard shortcuts and their opt-out, file buttons, navigation, read-aloud queue and highlighting, all sample formats, PDF permissions, AI consent and cancellation, paragraph spacing, scroll-position preservation, font `cmap` coverage | See `RELEASE_VALIDATION.md` for the recorded run |
| Scripted check in headless Chrome (`node tools/test-frame-browser.mjs`, development workspace) | Sandboxed book frame, the four 3D viewers of the demonstration book, offline loading, paragraph spacing and OpenDyslexic Greek glyphs inside the frame, position and focus after two re-renders | Passed: visible paragraph kept within 2 px, focus kept, 0 runtime errors (software rendering; not a screen-reader test) |
| Manual: keyboard only, NVDA + Firefox, Narrator + Edge, 200 %/400 % zoom, 320 px width, contrast, real voices, WebGL | Whole application | **Pending** — see [MANUAL_TEST_CHECKLIST.md](MANUAL_TEST_CHECKLIST.md) |
| User study with beginners and assistive-technology users | Whole application | **Planned** (article support package, evaluation plan) |

## Known limitations

1. **Colour contrast** has not yet been measured in real browsers for every theme and state.
2. **Publisher content** is shown as the publisher made it. Its scripts and styles may override reading settings or be inaccessible. Use the text version where available.
3. **Scanned PDFs** have no text layer; the app does not perform OCR, so such pages cannot be searched or read aloud. PDF text is not extracted when the PDF forbids it.
4. **CBZ comics** are images; they have no text alternative unless the publisher provides one.
5. **3D models** need WebGL; behaviour differs between browsers and graphics drivers. Screen-reader access to 3D content relies on the book's descriptions and text versions.
6. **Fonts:** only the Regular weight of OpenDyslexic is bundled (bold and italic are synthesised by the browser). The "Latin readability (Atkinson)" option has no Greek glyphs. Publisher styles with `!important` may still override the reading font.
7. **Speech** depends on installed voices; some voices are online services.
8. **AI answers** can be wrong; see [AI_DISCLAIMER.md](AI_DISCLAIMER.md).
9. The bundled earlier demonstration book (`demo-sp-hybridization-v3.0.epub`) is kept unchanged for compatibility and was not re-evaluated in this release.

## Compatibility

**Target environments:** current Microsoft Edge, Google Chrome and Mozilla Firefox on Windows 10/11; NVDA and Windows Narrator are the target screen readers.

**Actually tested for this release:** automated tests in Node.js 22 (jsdom) and a scripted accessibility-relevant check in **headless Chrome** only. The start-up by double-click (`file://`, no server) was also checked automatically in headless Chrome or Edge and in headless Firefox (`npm run test:file`: file choosers, formats, guide, OpenDyslexic). The visible Edge, Chrome and Firefox, Firefox's WebGL rendering, NVDA and Narrator have **not yet** been tested by hand (see [MANUAL_TEST_CHECKLIST.md](MANUAL_TEST_CHECKLIST.md)). JavaScript is required; Node.js 22+ is needed only for the optional local server.

**Downloads from book content are blocked.** The book frame is sandboxed without `allow-downloads`, so a "save image" or download button inside a book (for example **P** in the 3D models of the demonstration book) does nothing in the Reader.

## Feedback and contact

Report accessibility barriers at <https://github.com/gk1966/edu-epub-toolchain/issues> with the label **accessibility**: describe what you tried, the book (if shareable), your browser and assistive technology. We aim to reply within 10 working days.

**You do not need a GitHub account, and you do not have to report publicly.** You can also write privately to the author, Georgios Korakakis (University of West Attica), at <gkorakakis@uniwa.gr> (ORCID: <https://orcid.org/0009-0005-0042-6348>). Reports in Greek or English, in any format (plain e-mail, voice recording, screenshot with a description) are welcome. If you need a book or this documentation in another format, ask through the same channel.

## Standards referred to

- W3C, *WCAG 2.2*. <https://www.w3.org/TR/WCAG22/>
- W3C, *EPUB Accessibility 1.1*. <https://www.w3.org/TR/epub-a11y-11/>
- W3C, *Accessibility Metadata Display Guide for Digital Publications*. <https://www.w3.org/publishing/a11y/display-guide/>
- ETSI, *EN 301 549 V3.2.1 (2021-03)*.

## Publication preservation and isolation limits

Core presentation MathML is preserved in the visual editor and publication frame, including superscripts and fractions; MathML support and spoken output still depend on the browser and assistive technology. Embedded video, audio, WebVTT tracks and SVG image resources are retained inside the isolated publication profile. Retaining a track does not create missing captions or establish their quality.

Book and preview links include image-map areas and SVG anchors. An unexpected document navigation stops the view, clears its channel and announces a role=alert warning; reopen the chapter/preview to continue. The app expects the shell load and the controlled document.write load. Its MessagePort is per render and is closed on replacement. The guard does not guarantee prevention of an initial outgoing navigation request; see PRIVACY.md section 7. Chrome is covered by the optional npm run test:browser command. Firefox CSP/document.write behaviour and NVDA/Firefox or Narrator/Edge operation remain manual evaluation work. Inline styles remain permitted by style-src; inline scripts remain forbidden by script-src.

## Paragraph-spacing scope

Original publisher spacing is preserved by default (`paragraphSpacing: null`). An explicit 0–3 em override applies to `p`, `li`, `dd` and `blockquote` in the content areas and sandboxed publication. Dialogs, guides and other application paragraphs retain their own spacing. Choose **Use original paragraph spacing** to remove the override. This preference does not prove WCAG 1.4.12 conformance of arbitrary imported content; test text-spacing overrides manually. Slider input previews settings immediately; changes are saved on commitment.
