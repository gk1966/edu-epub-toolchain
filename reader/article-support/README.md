# Article support package

Material for the article that accompanies the December 2026 releases of Edu EPUB Creator 0.6.0, Edu Ebook Reader 1.2.0 and the EPUB module sp-hybridization 1.1.0.

| File | Contents |
|---|---|
| [changes-summary.md](changes-summary.md) | What changed in each application (with the code file for each change), the audit defects and their resolution, provider facts, quantitative indicators, not implemented / future work, corrections to earlier drafts |
| [evaluation-plan.md](evaluation-plan.md) | Automated checks (axe-core, Ace, EPUBCheck), expert manual evaluation (WCAG-EM, NVDA, Narrator, keyboard only), usability study with beginners (tasks, SUS, time on task, success rate, sample size), AI output rating, ethics and GDPR |
| [ready-paragraphs.md](ready-paragraphs.md) | Draft paragraphs: Abstract, Methods/Implementation, Accessibility, Privacy & Legal, AI integration, Limitations, Data/Software availability, AI-use declaration |
| [how-to-cite.md](how-to-cite.md) | Version vs concept DOI, Zenodo steps, APA 7 and BibTeX entries, placeholder checklist |

Rules used throughout: no DOI is invented (the DOIs are the ones reserved on Zenodo, listed in how-to-cite.md); final round-4 test counts (**179 passing tests, 0 failures and 37 passing DOM tests**, copied from the logged final run; `npm run package` rejects unresolved count placeholders) must match `RELEASE_VALIDATION.md`, together with the EPUBCheck/Ace results; human evaluation results remain in square brackets until measured; provider facts are dated 5 December 2026; only features present in the released code are described, and everything else is listed under **Not implemented / future work** (`changes-summary.md` §6, `ready-paragraphs.md`).
