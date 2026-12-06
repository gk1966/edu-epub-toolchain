# Edu EPUB Toolchain

**Creator** [![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.21322781.svg)](https://doi.org/10.5281/zenodo.21322781) · **Reader** [![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.21322911.svg)](https://doi.org/10.5281/zenodo.21322911) · **Demo** [![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.21322984.svg)](https://doi.org/10.5281/zenodo.21322984) · **GLB Lab** [![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.24002734.svg)](https://doi.org/10.5281/zenodo.24002734)

A local-first, DRM-free EPUB 3 toolchain for authoring and reading interactive,
accessible educational publications with embedded WebGL/Babylon.js 3D content.

The badges above are **concept DOIs**: each one always leads to the latest version on Zenodo.

| Component | Folder | Version | Version DOI | License | What it is |
|---|---|---|---|---|---|
| Edu EPUB Creator | [`creator/`](creator/) | 0.6.0 | [10.5281/zenodo.24889397](https://doi.org/10.5281/zenodo.24889397) | MIT | Browser-based authoring tool for accessible, interactive EPUB 3: beginner guide, visual/XHTML/preview editing, reusable learning blocks, Word/Markdown/EPUB/HTML import, accessibility settings and metadata, pre-export check, optional AI suggestions with the user's own key |
| Edu Ebook Reader | [`reader/`](reader/) | 1.2.0 | [10.5281/zenodo.24889426](https://doi.org/10.5281/zenodo.24889426) | MIT | Reader for EPUB 3 with scripting/WebGL support, plus PDF, DOCX, ODT, FB2, CBZ, Markdown, HTML and TXT; beginner guide, full keyboard operation, accessibility settings, read-aloud, optional AI reading help with the user's own key; refuses DRM-protected files and respects PDF permission flags |
| Demo module | [`demo/`](demo/) | 1.1.0 | [10.5281/zenodo.24889427](https://doi.org/10.5281/zenodo.24889427) | CC BY-NC 4.0 | Interactive chemistry EPUB 3 on sp hybridization in ethyne: four 3D molecular/orbital viewers, videos, self-check quiz and text alternatives |
| GLB Lab | [`glb-lab/`](glb-lab/) | 0.2.0 | [10.5281/zenodo.24002735](https://doi.org/10.5281/zenodo.24002735) | MIT | Offline browser check of 3D glTF/GLB models: software-generated part names, text modelled as geometry, part descriptions, contrast of role colours, and colour differences under simulated colour vision deficiency, with a self-test against published reference data |

## Using the applications

- **Online, no installation:** [Reader](https://gk1966.github.io/edu-epub-toolchain/reader/) · [Creator](https://gk1966.github.io/edu-epub-toolchain/creator/). From these HTTPS pages the applications can also be installed as apps.
- **On your own computer:** download the ZIP from Zenodo (version DOIs above), extract the whole folder and double-click `index.html`. No Node.js, server or build step is needed. Node.js 22 or newer is needed only for the optional local server (`start-windows.cmd`) and for development.
- **Updates of the online pages:** when a new version is published here, the apps reload an open window once, so a returning visitor never runs an old page with new files. This is the only difference from the release archives: `creator/service-worker.js` and `reader/service-worker.js` contain this reload; all other files in `creator/`, `reader/` and `demo/` are exactly the archived release contents.

Books and documents are opened locally in the browser; the applications have no accounts, analytics or book-upload service. Text leaves the device only if the user approves an optional AI request (the previewed passage and the user's own key go to the chosen provider) or chooses an online read-aloud voice. The hosting provider of the online pages may retain ordinary server logs. The Reader does not remove or bypass DRM: EPUB files with DRM markers (Adobe ADEPT, Readium LCP, Apple FairPlay, encrypted content) and password-protected PDFs are refused, and PDF permission flags are respected. It is intended for original, open or otherwise permitted educational materials.

## Development and tests

[`development/`](development/) is the development workspace from which the three releases were built: the application sources, the shared modules, the automated tests, the build and packaging tools, the article-support texts and the validation records ([`development/RELEASE_VALIDATION.md`](development/RELEASE_VALIDATION.md)). See [`development/README.md`](development/README.md) for the commands. Local file paths in the validation records were replaced with `<workspace>` and `%USERPROFILE%`.

## Supplementary material of the accessibility article

[`online-resource-1/`](online-resource-1/) holds Online Resource 1 of the manuscript *Accessibility auditing and remediation for interactive 3D publications* (G. Korakakis, K. Dalacosta, M. Vlassi): the interactive 3D pages, the English EPUB, models, tools, AI outputs and verification records, with a page for downloading everything, one section or single files: https://gk1966.github.io/edu-epub-toolchain/online-resource-1/. The archived copy, which should be cited, is at https://doi.org/10.5281/zenodo.24003166.

## Verification and conformance

The release workspace runs 179 automated tests (0 failures) and 37 DOM accessibility tests, double-click (`file://`) checks of both applications in a headless browser, and a secret scan of the archives; the results are recorded in [`development/RELEASE_VALIDATION.md`](development/RELEASE_VALIDATION.md). These checks support technical verification; they are not evidence of learning effectiveness and do not certify WCAG or EPUB accessibility conformance. Run exported books through the official EPUBCheck tool before claiming formal EPUB conformance.

## Author

**Georgios Korakakis** — Assistant Professor, Department of Graphic Design and
Visual Communication, School of Applied Arts and Culture, University of West Attica.
ORCID: [0009-0005-0042-6348](https://orcid.org/0009-0005-0042-6348)

## Citation

Each component carries its own `CITATION.cff` and an archived release with DOI on
Zenodo. Please cite the exact version you use (version DOI in the table above).

## License

Application code is released under the MIT License (see each component's LICENSE).
The demo module's educational content is CC BY-NC 4.0 (see `demo/LICENSE`).
Third-party components keep their own licences (see each component's `THIRD_PARTY_LICENSES.md`).
