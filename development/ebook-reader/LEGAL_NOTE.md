# Legal note — Edu Ebook Reader 1.2.0

*Last updated: 5 December 2026. This note is informational and is not legal advice.*

Edu Ebook Reader is an open-source reading application for educational and research purposes.

## 1. Licences

- **Software:** MIT License (see [LICENSE](LICENSE)), provided "as is", without warranty.
- **Demonstration books** (`demo-sp-hybridization-v1.1.0.epub`, `demo-sp-hybridization-v3.0.epub`) and sample files: original educational content by Georgios Korakakis under **CC BY-NC 4.0**. Third-party code inside the demonstration books (Babylon.js, Apache-2.0; three.js, MIT) keeps its own licence, shipped inside each EPUB.
- **Third-party libraries and font:** listed with versions in [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md); full texts in `licenses/` and `shared/fonts/OFL.txt`.

## 2. Technological protection measures (DRM)

The Reader does **not** circumvent, remove or bypass any technological protection measure. EPUB files that carry DRM or encryption markers — for example `META-INF/rights.xml` (Adobe ADEPT), a Readium LCP `license.lcpl`, Apple FairPlay `META-INF/sinf.xml`, or a `META-INF/encryption.xml` indicating encrypted content (as opposed to font obfuscation) — are detected and **refused**. The software contains no decryption capability.

For PDF files, the Reader respects the document's permission flags: it extracts page text (for display, search, read-aloud or AI help) only when the PDF allows copying or extraction for accessibility. It does not open password-protected PDFs and does not remove any restriction.

This scope is consistent with the principle that technological protection measures must not be circumvented (Directive 2001/29/EC, Art. 6; Greek Law 2121/1993, Art. 66A).

## 3. Your content

The Reader is intended for original, openly licensed, public-domain or otherwise permitted DRM-free material. You remain responsible for having the right to open, annotate, read aloud and — if you use AI help — send passages of the books you use to a third-party service. Some licences forbid sharing content with third parties; check before using cloud AI.

## 4. Privacy

The authors operate no server and collect no data. Details: [PRIVACY.md](PRIVACY.md).

## 5. Artificial intelligence and API keys

AI help is optional; output may be wrong and is not professional advice. You use AI providers under their own terms, age limits and prices, with your own key, which stays on your device and is never sent to the authors. Details: [AI_DISCLAIMER.md](AI_DISCLAIMER.md). You are responsible for charges incurred with your keys.

## 6. Accessibility

The interface targets WCAG 2.2 Level AA. Automated axe-core checks report no violations for the tested states, but automated tools find only part of the problems. The application has not been independently audited or certified for WCAG, EN 301 549 or European Accessibility Act conformance, and has not yet been tested with users of assistive technologies. The Reader displays a publication's own accessibility claims as written by its publisher; it does not verify them. See [ACCESSIBILITY.md](ACCESSIBILITY.md).

## 7. Trademarks

EPUB is a trademark of the W3C/IDPF. PDF, Google, Gemini, OpenRouter, Groq, Mistral AI, Ollama, Windows and other names are trademarks of their owners; their use here is descriptive.

## 8. Contact

<https://github.com/gk1966/edu-epub-toolchain/issues>
