# Legal note — Edu EPUB Creator 0.6.0

*Last updated: 5 December 2026. This note is informational and is not legal advice.*

## 1. Software licence

Edu EPUB Creator is open-source software released under the **MIT License** (see [LICENSE](LICENSE)). It is provided "as is", without warranty of any kind. Bundled third-party components keep their own licences, listed with versions in [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md); the full licence texts are in `licenses/` and `shared/fonts/OFL.txt`.

## 2. Your content and its licence

- **You own and are responsible for the books you create.** The author field starts empty; enter your own name. (Up to version 0.5.4 it defaulted to the developer's name.)
- Include only material that you created, that is in the public domain, or that you have permission to use. Check the licence of every image, video, 3D model, font and code snippet you import, and give the attribution the licence requires.
- Choose a licence for your book in the metadata step (for example CC BY 4.0, CC BY-SA 4.0, CC BY-NC 4.0, CC BY-NC-SA 4.0, CC0 1.0, "Public domain" or "All rights reserved"). The choice is written to `dc:rights` in the EPUB.
- Exported books contain no code or content owned by the authors of this tool, except for blocks you choose to insert from the block library, which you may use without restriction under the MIT License.
- The tool does not add, remove or circumvent DRM or other technological protection measures. Encrypted EPUB files cannot be imported.

## 3. Privacy and data protection

The authors operate no server and collect no data. Everything stays on your device unless you choose to send text to an AI provider. Details: [PRIVACY.md](PRIVACY.md).

## 4. Artificial intelligence

The optional AI features are drafting aids. Output can be wrong and must be reviewed by you before use. You use AI providers under their own terms, age limits and prices. Details, including the EU AI Act position: [AI_DISCLAIMER.md](AI_DISCLAIMER.md).

## 5. API keys

API keys belong to you and to your provider account. They are stored only in your browser on your device, never in project files or EPUB files, and never sent to the authors. Keep them secret, do not publish them inside books or repositories, and revoke them if they are exposed. You are responsible for charges incurred with your keys.

## 6. Accessibility

The application targets WCAG 2.2 Level AA and supports EPUB Accessibility 1.1 in exported books. No independent audit or certification has been carried out, and conformance has not been fully confirmed; see [ACCESSIBILITY.md](ACCESSIBILITY.md). An accessibility conformance claim in an exported book is the **author's own** claim, made after the author's manual review. If you publish books commercially in the EU, the European Accessibility Act (Directive (EU) 2019/882) may impose duties on you as publisher.

## 7. Trademarks

EPUB is a trademark of the W3C/IDPF. Google, Gemini, OpenRouter, Groq, Mistral AI, Ollama, Windows, Edge, Chrome, Firefox, NVDA and other names are trademarks of their respective owners. Their use here is descriptive and does not imply endorsement.

## 8. Contact

Issues and questions: <https://github.com/gk1966/edu-epub-toolchain/issues>.
