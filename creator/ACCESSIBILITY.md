# Accessibility statement — Edu EPUB Creator 0.6.0

*Statement date: 5 December 2026. Applies to version 0.6.0 of the application and to the EPUB files it exports.*

## Our commitment

Edu EPUB Creator aims to be usable by everyone, including people who use only a keyboard, screen readers, screen magnification, speech output, high-contrast or dark themes, or who read with dyslexia. It also aims to help authors produce EPUB books that meet **EPUB Accessibility 1.1** and **WCAG 2.2 Level AA**.

## Conformance status

| Standard | Target | Status at release |
|---|---|---|
| WCAG 2.2, Level A and AA (application interface) | Full conformance | **Not yet confirmed.** Self-assessed by the developers; automated checks pass; the manual evaluation with assistive technologies listed below is pending. We therefore do **not** claim full conformance. |
| EN 301 549 v3.2.1, clause 9 (web content) | Follows WCAG 2.2 AA | Same as above. |
| EPUB Accessibility 1.1 + WCAG 2.2 AA (exported books) | Tool support for conformant books | The exporter writes the required discovery metadata. A conformance claim (`dcterms:conformsTo`) is written **only** after the author attests a manual review (see below). |

"Not yet confirmed" means that we designed and tested for the target, but no complete manual audit has been recorded. This statement will be updated when the checks in [MANUAL_TEST_CHECKLIST.md](MANUAL_TEST_CHECKLIST.md) are signed off.

## Accessibility features of the application

**Keyboard and focus**
- Every function is designed to work with the keyboard alone; automated DOM tests cover the main flows, and a complete manual keyboard pass is still pending. File-opening controls ("Open JSON", "Choose image", "Add assets") are real buttons (they were unreachable labels in 0.5.4).
- The editor tabs follow the ARIA tabs pattern: ← / →, Home, End.
- A skip link leads to the editor. Focus is always visible (3 px outline offset from the control; system highlight colour in Windows contrast themes) and is not hidden behind the sticky header (`scroll-padding-top`).
- Dialogs are native modal `<dialog>` elements. Escape closes them and focus returns to the button that opened them. Browser `prompt()`/`confirm()` were replaced.
- No single-character shortcuts. Ctrl+S saves JSON; Ctrl+E exports. Both are inactive while a dialog is open.
- Interactive targets are at least 24 × 24 CSS pixels (WCAG 2.2, 2.5.8).

**Screen readers**
- Landmarks (header, navigation, main editor regions) and headings structure the page.
- All form fields have visible labels; the visual editor, the source editor and the block search have accessible names.
- Status messages use a dedicated `role="status"` region; errors use `role="alert"`.
- The `lang` attribute of the page follows the interface language, so Greek text is read with a Greek voice.
- Guide steps announce "Step n of 6" and move focus to the step heading.

**Reading, vision and dyslexia settings** (Reading and accessibility settings)
- Default, High contrast and Dark themes; the app also follows Windows contrast themes (`forced-colors`) and `prefers-contrast`.
- Text size, line height, letter spacing, word spacing and **paragraph spacing** can be increased to the values of WCAG 1.4.12 (Text Spacing) and beyond. Paragraph spacing is a slider from 0 to 3 em (original spacing by default; optional override, 0.1 em steps) whose value is announced as text (`aria-valuetext`); 2 em meets the 1.4.12 value for spacing after paragraphs. These text settings (size, spacing), the dyslexia font, the High contrast/Dark theme and Reduce motion apply to the interface, the visual editor and the sandboxed preview (`applyPreferences()` in `shared/frame.js`). In the preview they change only the display; the exported EPUB keeps the book's own stylesheet.
- **Dyslexia reading font:** the bundled **OpenDyslexic** Regular 0.990 (SIL OFL 1.1). A `cmap` table check confirms that it contains all 70 assigned Greek characters in U+0386–U+03CE (including accented vowels and final sigma) and all 95 Basic Latin characters, so Greek and English text use the same font. It is offered as a reading preference; we make no claim of clinical effectiveness.
- Reduce motion: animations and transitions are removed; the Windows "Show animations" setting is respected.

**Read aloud**
- Read chapter aloud with Web Speech: choice of voice and speed, pause, resume, stop, and highlighting of the current sentence in a transcript panel. Long chapters are read completely in sentence chunks.

**Optional AI**
- The AI setup guide and the consent dialog are keyboard-operable and announced to screen readers. The consent dialog shows the exact text to be sent in a labelled, read-only text area. AI output is labelled in text ("AI-generated suggestion — please review"), not only by colour.

## Accessibility of the exported EPUB books

The Creator supports authors in meeting EPUB Accessibility 1.1:

- **Required**: a title, a language and an author; an alt text or an explicit decorative mark for every image (including the cover); an author-written equivalent text version for every interactive (scripted HTML) chapter. Export is blocked until these are present.
- **Package**: EPUB 3 with XHTML navigation document, landmarks, NCX for legacy readers, and `xml:lang`/`lang` on every document.
- **Discovery metadata (schema.org)**: `accessMode`, `accessModeSufficient`, `accessibilityFeature`, `accessibilityHazard` and `accessibilitySummary`, generated from the content and the author's answers.
- **Conformance claim**: `dcterms:conformsTo` ("EPUB Accessibility 1.1 – WCAG 2.2 Level AA") and `a11y:certifiedBy` (the author's name, i.e. a self-evaluation, not an independent certification) are added **only** when the author ticks the attestation after a manual review, sufficient alternatives are confirmed, hazards are assessed and a summary exists. Any later content change clears the attestation.

Authors remain responsible for the accessibility of their content. Run **EPUBCheck** and **Ace by DAISY** on every exported book and complete a manual review before attesting conformance.

During release preparation, EPUBCheck 5.4.0 reported zero errors and zero warnings for two generated text fixtures (with and without an author attestation). These fixture results do not validate arbitrary books or constitute an accessibility certification. The current validation results are recorded in `RELEASE_VALIDATION.md` of the release archive.

## How we tested

| Method | Scope | Result (5 Dec 2026) |
|---|---|---|
| axe-core 4.14 in jsdom (`npm run lint:a11y`) | Initial UI (English and Greek), all guide steps, provider setup, settings, consent and dialogs | 0 violations (colour contrast excluded, see limitations) |
| Unit and DOM tests (`npm test`) | Keyboard tabs, dialog focus return, labels, sanitizer, export metadata, key isolation, paragraph-spacing setting, font `cmap` coverage | See `RELEASE_VALIDATION.md` for the recorded run |
| Scripted check in headless Chrome (`node tools/test-frame-browser.mjs`, development workspace) | Sandboxed preview frame: repeated navigation, storage isolation, blocking of external requests | Passed with 0 runtime errors (software rendering; this is a security and rendering check, not a screen-reader test) |
| Manual keyboard, NVDA + Firefox, Narrator + Edge, 200 % / 400 % zoom, contrast measurement | Whole application | **Pending** — see [MANUAL_TEST_CHECKLIST.md](MANUAL_TEST_CHECKLIST.md) |
| User testing with beginners and assistive-technology users | Whole application | **Planned** — see the evaluation plan in the article support package |

## Known limitations

1. **Colour contrast** is designed to meet 4.5:1 (text) and 3:1 (non-text and focus) but has not yet been measured in a real browser for every theme and state, because jsdom has no layout engine.
2. **Rich-text editing** uses `contenteditable`. Screen-reader support for editing formatted text varies between browsers; the XHTML **Source** tab (a plain text area) is the more robust alternative for screen-reader users.
3. **Scripted chapters** (interactive HTML) cannot be edited in the visual editor; use Source mode. Their own accessibility depends on the author's code.
4. **The preview** shows author content inside a sandboxed frame (`sandbox-frame.html`); imported content can contain accessibility errors the app cannot detect. The preview receives text size, spacing, the dyslexia font, the High contrast/Dark theme and Reduce motion. In the preview, Reduce motion stops CSS animations and transitions; it does not control motion produced by scripts. Colours and motion in the exported EPUB remain as the author wrote them, so check them with the theme set to Default.
5. **Fonts:** OpenDyslexic covers Greek and Latin letters but only the Regular weight is bundled; bold and italic are synthesised by the browser. Some readers find OpenDyslexic harder to read; it is optional.
6. **Speech** depends on the voices installed on the device; quality and language coverage vary, and some voices are online.
7. **AI suggestions** (alt text, summaries, plain-language rewrites) can be wrong; they are drafts and are never applied without the author's approval.
8. The consent preview is read-only. To change what is sent, the author cancels and edits the prompt field.

## Compatibility

**Target environments:** current versions of Microsoft Edge, Google Chrome and Mozilla Firefox on Windows 10/11, with NVDA and Windows Narrator as the target screen readers.

**Actually tested for this release:** automated tests in Node.js 22 (jsdom) and a scripted check of the sandboxed preview in **headless Chrome** only. The start-up by double-click (`file://`, no server) was also checked automatically in headless Chrome or Edge and in headless Firefox (`npm run test:file`: file choosers, imports, preview with OpenDyslexic, EPUB export). The visible Edge, Chrome and Firefox, NVDA and Narrator have **not yet** been tested by hand; these checks are listed in [MANUAL_TEST_CHECKLIST.md](MANUAL_TEST_CHECKLIST.md). Requires JavaScript; Node.js 22+ is needed only for the optional local server.

## Feedback and contact

If you meet an accessibility barrier, please tell us. Open an issue at <https://github.com/gk1966/edu-epub-toolchain/issues> with the label **accessibility**, and describe the page or step, what you tried, your browser and assistive technology. We aim to reply within 10 working days.

**You do not need a GitHub account, and you do not have to report publicly.** You can also write privately to the author, Georgios Korakakis (University of West Attica), at <gkorakakis@uniwa.gr> (ORCID: <https://orcid.org/0009-0005-0042-6348>). Reports in Greek or English, in any format (plain e-mail, voice recording, screenshot with a description) are welcome. If you need the content of this application in another format, ask through the same channel.

## Standards referred to

- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, W3C Recommendation. <https://www.w3.org/TR/WCAG22/>
- W3C, *EPUB Accessibility 1.1*, W3C Recommendation. <https://www.w3.org/TR/epub-a11y-11/>
- W3C, *EPUB Accessibility Techniques 1.1*. <https://www.w3.org/TR/epub-a11y-tech-11/>
- ETSI, *EN 301 549 V3.2.1 (2021-03) Accessibility requirements for ICT products and services*.
- W3C, *WCAG-EM: Website Accessibility Conformance Evaluation Methodology 1.0*. <https://www.w3.org/TR/WCAG-EM/>

## Publication preservation and isolation limits

Core presentation MathML is preserved in the visual editor and publication frame, including superscripts and fractions; MathML support and spoken output still depend on the browser and assistive technology. Embedded video, audio, WebVTT tracks and SVG image resources are retained inside the isolated publication profile. Retaining a track does not create missing captions or establish their quality.

Book and preview links include image-map areas and SVG anchors. An unexpected document navigation stops the view, clears its channel and announces a role=alert warning; reopen the chapter/preview to continue. The app expects the shell load and the controlled document.write load. Its MessagePort is per render and is closed on replacement. The guard does not guarantee prevention of an initial outgoing navigation request; see PRIVACY.md section 7. Chrome is covered by the optional npm run test:browser command. Firefox CSP/document.write behaviour and NVDA/Firefox or Narrator/Edge operation remain manual evaluation work. Inline styles remain permitted by style-src; inline scripts remain forbidden by script-src.

## Paragraph-spacing scope

Original publisher spacing is preserved by default (`paragraphSpacing: null`). An explicit 0–3 em override applies to `p`, `li`, `dd` and `blockquote` in the content areas and sandboxed publication. Dialogs, guides and other application paragraphs retain their own spacing. Choose **Use original paragraph spacing** to remove the override. This preference does not prove WCAG 1.4.12 conformance of arbitrary imported content; test text-spacing overrides manually. Slider input previews settings immediately; changes are saved on commitment.
