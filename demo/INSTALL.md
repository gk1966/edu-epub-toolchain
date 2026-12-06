# Opening sp Hybridization in Ethyne 1.1.0 (Windows 10/11)

The book is a single EPUB 3 file: `dist/demo-sp-hybridization-v1.1.0.epub`. Nothing has to be installed to read it in an EPUB reader; for the 3D models we recommend Edu Ebook Reader.

## Option 1 — Edu Ebook Reader (recommended)

1. Install **Node.js 22 LTS or newer** from <https://nodejs.org/> (needed only to run the Reader's local server).
2. Extract the Edu Ebook Reader ZIP and double-click its `start-windows.cmd`.
3. The Reader opens on <http://127.0.0.1:4173/>. If that port is busy it automatically uses the next free port up to **4182** and opens that address.
4. Press **Open file** (Alt+O) and choose `demo-sp-hybridization-v1.1.0.epub` (a copy is included with the Reader).

## Option 2 — another EPUB 3 reading system

Open the EPUB in any EPUB 3 reader (for example Thorium Reader). The 3D models need a reader that runs JavaScript and WebGL. If they do not appear, use the **text versions**, which contain the same information as tables, descriptions and diagrams.

## Option 3 — the HTML entry page

Double-click `index.html` in this folder. It links to the guide, contents, models, text alternatives and the EPUB. No server is needed for this page.

## Developers (rebuild and test)

In the development workspace root, with Node.js 22 or newer:

```powershell
npm install
npm run pack:sp
npm test
```

See [README.md](README.md) for details of the reproducible build and for EPUBCheck / Ace by DAISY validation.
