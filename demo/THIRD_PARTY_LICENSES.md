# Third-party licences — sp Hybridization in Ethyne, EPUB 1.1.0

*Last updated: 5 December 2026.*

The educational content is © Georgios Korakakis, **CC BY-NC 4.0** (see `LICENSE` and the OPF `dc:rights`; the same licence is declared as `CC-BY-NC-4.0` in `CITATION.cff`, `cc-by-nc-4.0` in `.zenodo.json`, and in `LEGAL_NOTE.md`; the automated release check compares them).

## Bundled runtime dependencies (inside the EPUB)

The following third-party components are included in the EPUB and keep their own licences. Versions were read from the files inside the EPUB, not from any `package-lock.json`.

| Component | Version | SPDX licence | Path inside the EPUB | Upstream | Licence text |
|---|---|---|---|---|---|
| Babylon.js engine | 9.6.2 (`Version` getter in the file) | Apache-2.0 | `OEBPS/scripts/babylon.js` | <https://github.com/BabylonJS/Babylon.js> | `OEBPS/licenses/BabylonJS-LICENSE.txt` and `OEBPS/licenses/BabylonJS-NOTICE.txt` (also in `licenses/` next to the EPUB) |
| Babylon.js loaders (glTF/GLB) | as shipped in version 1.0.2; exact package version not recorded in the file | Apache-2.0 | `OEBPS/scripts/babylonjs.loaders.min.js` | <https://github.com/BabylonJS/Babylon.js> | same files |

- Both licence files are byte-identical to those of version 1.0.2; this is checked by the automated tests. The Apache-2.0 NOTICE ("Copyright 2023 The Babylon.js team") must accompany any redistribution.
- The Babylon.js files were not modified or upgraded in this version.

## Created for this version (not third-party)

- `OEBPS/scripts/viewer-a11y.js`, `OEBPS/styles/viewer-a11y.css` — accessible model controls (author's work, CC BY-NC 4.0 as part of the book; the generating script `tools/sp-viewer-a11y.js` in the workspace is MIT).
- `OEBPS/images/ethyne-linear.svg`, `OEBPS/images/ethyne-pi.svg` — schematic diagrams created for this version (CC BY-NC 4.0). No stock images or external fonts are used.

## Not included

No web fonts, analytics, AI libraries or network resources are included. The 3D models and videos are unchanged from version 1.0.2, where they are credited to the author; the author confirms their provenance as part of the release review.

## Development and build dependencies (from `package-lock.json`; NOT redistributed)

The EPUB is built with Node.js and the `jszip` (MIT OR GPL-3.0-or-later) and `jsdom` (MIT) development packages from the workspace `package-lock.json`. They are not part of the EPUB.

`THIRD_PARTY_NOTICES.md` is kept as a pointer to this file.
