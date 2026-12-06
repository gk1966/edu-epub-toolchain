# How to cite the software and the learning module

*Updated 2026-12-06.* The version DOIs of the new releases were reserved on Zenodo before publication; the DOIs of the previous versions and the concept DOIs were taken from the existing Zenodo records.

| Work | Version DOI | Previous version | Concept DOI (all versions) |
|---|---|---|---|
| Edu EPUB Creator 0.6.0 | 10.5281/zenodo.24889397 | 0.5.4: 10.5281/zenodo.21442687 | 10.5281/zenodo.21322781 |
| Edu Ebook Reader 1.2.0 | 10.5281/zenodo.24889426 | 1.1.2: 10.5281/zenodo.24354140 | 10.5281/zenodo.21322911 |
| sp hybridization in ethyne 1.1.0 | 10.5281/zenodo.24889427 | 1.0.2: 10.5281/zenodo.21442977 | 10.5281/zenodo.21322984 |

## 1. Version DOI or concept DOI?

Zenodo gives each record two kinds of DOI:

| DOI type | Points to | Use it when |
|---|---|---|
| **Version DOI** | One exact version (e.g. Creator 0.6.0). Never changes content. | You describe, evaluate or reproduce results with that exact version — **the normal case in an article**. |
| **Concept DOI** | All versions; always resolves to the latest one. | You refer to the project in general (e.g. "the toolchain is maintained at …"), on a website or in a CV. |

Rule of thumb for the article: cite the **version DOI** in the reference list for every artefact you used, and optionally mention the concept DOI in the Data/Software availability statement.

## 2. Getting the DOIs from Zenodo

1. Open the existing Zenodo record of the previous version (e.g. Edu EPUB Creator 0.5.4) while logged in, and press **New version**. This keeps all versions under the same concept DOI and creates the `isNewVersionOf` relation automatically.
2. Upload the new archive; copy the metadata from the application's `.zenodo.json` (title, description, keywords, licence, creators with ORCID).
3. Press **Reserve DOI** before publishing if you want to write the DOI into `CITATION.cff`, `.zenodo.json`, the README files and the article first.
4. Replace every `TO BE ASSIGNED BY ZENODO` (see the checklist in section 6), then publish. For these three releases this was done on 2026-12-06: the reserved DOIs are already in `CITATION.cff`, `.zenodo.json`, the README files and the article-support texts.
5. Do the same for the Reader (from the 1.1.2 record) and for sp-hybridization (from the 1.0.2 record).

If you upload through the GitHub–Zenodo integration instead, `.zenodo.json` is read automatically. The release metadata contains only DOIs that were reserved on Zenodo or read from the existing Zenodo records. Placeholder strings in the draft article examples below are editing instructions, never valid identifiers for an upload. Zenodo's [deposit documentation](https://developers.zenodo.org/#representation) describes related identifiers and new-version metadata.

## 3. APA 7th edition

**Reference list** (2026a/b/c distinguish works by the same author in the same year; order them alphabetically by title):

> Korakakis, G. (2026a). *Edu EPUB Creator* (Version 0.6.0) [Computer software]. Zenodo. https://doi.org/10.5281/zenodo.24889397

> Korakakis, G. (2026b). *Edu Ebook Reader* (Version 1.2.0) [Computer software]. Zenodo. https://doi.org/10.5281/zenodo.24889426

> Korakakis, G. (2026c). *sp hybridization in ethyne: Interactive chemistry EPUB 3 demonstration* (Version 1.1.0) [Educational resource; EPUB]. Zenodo. https://doi.org/10.5281/zenodo.24889427

**Previous versions** (only if you compare with them):

> Korakakis, G. (2026). *Edu EPUB Creator* (Version 0.5.4) [Computer software]. Zenodo. https://doi.org/10.5281/zenodo.21442687

> Korakakis, G. (2026). *Edu Ebook Reader* (Version 1.1.2) [Computer software]. Zenodo. https://doi.org/10.5281/zenodo.24354140

> Korakakis, G. (2026). *sp hybridization in ethyne: Interactive chemistry EPUB 3 demonstration* (Version 1.0.2) [Educational resource; EPUB]. Zenodo. https://doi.org/10.5281/zenodo.21442977

(If you cite both a previous and a new version of the same title, they still share author and year; add the letter suffixes consistently across the whole reference list.)

**In-text:** (Korakakis, 2026a) or "Edu EPUB Creator 0.6.0 (Korakakis, 2026a)".

## 4. BibTeX

Zenodo also offers a BibTeX export on each record. Entries for the three new versions:

```bibtex
@software{korakakis_2026_edu_epub_creator_0_6_0,
  author    = {Korakakis, Georgios},
  title     = {Edu {EPUB} Creator},
  version   = {0.6.0},
  year      = {2026},
  month     = dec,
  publisher = {Zenodo},
  doi       = {10.5281/zenodo.24889397},
  url       = {https://doi.org/10.5281/zenodo.24889397},
  license   = {MIT},
  note      = {Local-first authoring tool for accessible, interactive educational EPUB 3}
}

@software{korakakis_2026_edu_ebook_reader_1_2_0,
  author    = {Korakakis, Georgios},
  title     = {Edu Ebook Reader},
  version   = {1.2.0},
  year      = {2026},
  month     = dec,
  publisher = {Zenodo},
  doi       = {10.5281/zenodo.24889426},
  url       = {https://doi.org/10.5281/zenodo.24889426},
  license   = {MIT},
  note      = {DRM-free, accessible progressive web app for interactive educational EPUB content}
}

@misc{korakakis_2026_sp_hybridization_1_1_0,
  author       = {Korakakis, Georgios},
  title        = {sp Hybridization in Ethyne: Interactive Chemistry {EPUB} 3 Demonstration},
  version      = {1.1.0},
  year         = {2026},
  month        = dec,
  publisher    = {Zenodo},
  howpublished = {EPUB 3 learning module},
  doi          = {10.5281/zenodo.24889427},
  url          = {https://doi.org/10.5281/zenodo.24889427},
  note         = {Licensed under CC BY-NC 4.0}
}
```

`@software` is supported by biblatex. If your journal uses classic BibTeX styles without `@software`, change the entry type to `@misc` and add `howpublished = {Computer software}`.

## 5. Citation File Format

Each application folder contains a `CITATION.cff` (CFF 1.2.0). GitHub shows a "Cite this repository" button based on it, and Zenodo reads it when `.zenodo.json` is absent. The shipped `CITATION.cff` and `.zenodo.json` files contain **no DOI and no DOI placeholder**, so they validate as they are; unknown identifiers are simply omitted. An automated test (`tests/unit/docs-claims.test.mjs`) and `npm run check:release` fail if a placeholder is ever put back.

When the real DOIs are known, add them as follows (replace `NNNNNNN`/`MMMMMMM`/`PPPPPPP` with the real numbers; the snippets live here, not in the shipped files, because the checks reject these markers):

`.zenodo.json` — link to the previous version (`isNewVersionOf`):

```json
"related_identifiers": [
  { "identifier": "10.5281/zenodo.PPPPPPP", "relation": "isNewVersionOf", "resource_type": "software", "scheme": "doi" },
  { "identifier": "https://github.com/gk1966/edu-epub-toolchain", "relation": "isSupplementTo", "resource_type": "software", "scheme": "url" }
]
```

(If you use **New version** on the existing Zenodo record, Zenodo links the versions itself; the explicit `isNewVersionOf` entry is optional.)

`CITATION.cff`:

```yaml
identifiers:
  - type: doi
    value: "10.5281/zenodo.NNNNNNN"
    description: "Version DOI of Edu EPUB Creator 0.6.0"
  - type: doi
    value: "10.5281/zenodo.MMMMMMM"
    description: "Concept DOI (all versions)"
doi: "10.5281/zenodo.NNNNNNN"
```

and replace the placeholder in the `notes` of the previous-version reference with its real DOI (you may then add `doi: …` to that reference).

## 6. Placeholder checklist before publishing

| File | Placeholders to replace |
|---|---|
| `epub-creator/CITATION.cff` | add verified version DOI, concept DOI and reference DOIs; unknown identifiers were omitted |
| `epub-creator/.zenodo.json` | add verified related DOIs if available; use New version on the 0.5.4 record |
| `epub-creator/README.md`, `CHANGELOG.md` | version DOI, DOI of 0.5.4 |
| `ebook-reader/CITATION.cff` | add verified version DOI, concept DOI and reference DOIs; unknown identifiers were omitted |
| `ebook-reader/.zenodo.json` | add verified related DOIs if available; use New version on the 1.1.2 record |
| `ebook-reader/README.md`, `CHANGELOG.md` | version DOI, DOI of 1.1.2 |
| `sp-hybridization/CITATION.cff` | add verified version DOI, concept DOI and reference DOIs; unknown identifiers were omitted |
| `sp-hybridization/.zenodo.json` | add verified related DOIs if available; use New version on the 1.0.2 record |
| `sp-hybridization/README.md`, `CHANGELOG.md`, `LEGAL_NOTE.md` | version DOI, DOI of 1.0.2 |
| `article-support/ready-paragraphs.md`, this file | all DOIs |

Other items to check before publishing:

| Item | Where | Action |
|---|---|---|
| Release date `2026-12-05` | `date-released` in every `CITATION.cff`, `publication_date` in every `.zenodo.json`, the `## [x.y.z] - 2026-12-05` heading in every `CHANGELOG.md`, "Last updated" lines in PRIVACY/ACCESSIBILITY/AI_DISCLAIMER | If the records are published on another day, change **all** of them to the same date (CFF requires a full `YYYY-MM-DD` date) |
| Private contact route | `ACCESSIBILITY.md` and `PRIVACY.md` of each artefact give the author's institutional e-mail (gkorakakis@uniwa.gr) | Keep it in the Zenodo records too (contact information or description) |
| Test count and validation figures | Final round-4 results: **179 passing tests, 0 failures, 37 passing DOM tests** (copied from the logged final run; unresolved count placeholders block packaging) in `ready-paragraphs.md` and `changes-summary.md` §5; EPUBCheck and Ace results of the final sp build | These numbers match the final round-4 run in `RELEASE_VALIDATION.md`; update them together if tests are added. `tests/unit/docs-claims.test.mjs` fails if a numeric test count in `ready-paragraphs.md` differs from `RELEASE_VALIDATION.md` |
| Feature claims | `ready-paragraphs.md` (claim–evidence table), `changes-summary.md` §6 | Describe only implemented features; keep the "Not implemented / future work" items out of the feature description. `tests/unit/docs-claims.test.mjs` fails if an unimplemented feature is claimed outside such a section |
| Node.js requirement | READMEs, INSTALL files, article | Users need no Node.js: unzip and double-click `index.html`. "Node.js 22 LTS or newer" is stated everywhere only for the optional local server and the development tools (enforced by `tests/unit/node-version-consistency.test.mjs`) |
| Provider facts and model IDs | READMEs, PRIVACY, `shared/providers.config.json` | Re-check if the release is published long after 5 December 2026 |

Search the article drafts for `TO BE ASSIGNED BY ZENODO` and `TO-BE-ASSIGNED-BY-ZENODO` before submitting the manuscript. These markers may remain in the explicitly labelled article-support templates in the runtime ZIPs. They must never be used as machine-readable DOI identifiers. `npm run check:release` enforces this for CFF and Zenodo metadata.

Circular references between the three new records are resolved by reserving all three DOIs first (step 3 above), then filling them in, then publishing.

## 7. Citing the article

Once the article is published, add it to each record on Zenodo as a related identifier with relation **isDocumentedBy** (from the software to the article) and, in `CITATION.cff`, as `preferred-citation` if you want users to cite the article rather than the software. Many software-citation guidelines recommend citing **both** the article and the exact software version used.
