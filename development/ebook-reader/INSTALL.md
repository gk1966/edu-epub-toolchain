# Installing Edu Ebook Reader 1.2.0 (Windows 10/11)

This page lists only the installation steps. For reading, settings and optional AI, see [README.md](README.md).

## The short version

**Unzip the ZIP and double-click `index.html`.** That is all. You do not need Node.js to read books: no Node.js, no `npm install`, no server and no build step are needed, as in Reader 1.1.2.

## Requirements

- A current browser: Microsoft Edge, Google Chrome or Mozilla Firefox. JavaScript must be enabled. The 3D models of the demonstration books need WebGL.
- Optional, only for the local server (see below): **Node.js 22 LTS or newer** (<https://nodejs.org/>).

## Steps

1. In File Explorer, right-click the downloaded ZIP → **Extract All…** → choose a folder, for example `Documents\edu-ebook-reader` → **Extract**. Do not run the app from the ZIP preview window: the browser needs the other files next to `index.html`.
2. Open the extracted `ebook-reader` folder and double-click **`index.html`** (with the keyboard or a screen reader: select it with the arrow keys and press **Enter**). The Reader opens in your default browser and the Beginner guide appears the first time.
3. Press **Open file** and choose a book, for example `demo-sp-hybridization-v1.1.0.epub` in the same folder. The Beginner guide closes when you choose a file.

## What works by double-click, and what needs the optional local server

| Feature | Double-click `index.html` | Optional local server |
|---|---|---|
| Open and read EPUB (both demo books, 3D models), PDF, TXT, Markdown, HTML, DOCX, ODT, FB2, CBZ | Yes | Yes |
| Settings, OpenDyslexic, read aloud, bookmarks, notes | Yes | Yes |
| AI with Google Gemini or OpenRouter | Allowed (direct from the browser; needs your key and internet; not covered by the automated tests) | Yes |
| AI with Groq or Mistral | No. *Why:* they do not accept requests sent directly from a web page (CORS), so they need the local proxy. A note in English and Greek explains it; nothing is sent | Yes |
| AI with local Ollama | No. *Why:* Ollama refuses requests from pages opened from disk (origin `null`). A note explains it; nothing is sent | Yes |
| Remember an API key after the tab closes | No. *Why:* some browsers share permanent storage between all local files, so keys stay for the tab session only ([PRIVACY.md](PRIVACY.md)) | Yes |
| Install as an app (PWA), offline cache | No. *Why:* browsers install apps only from web addresses. The Install page explains what to do | Yes |

## Optional: start the local server

Use it only if you want to install the Reader as an app or use Groq, Mistral or Ollama.

1. Install **Node.js 22 LTS or newer** with the default options. Node.js only runs the small local web server on your own computer.
2. Double-click **`start-windows.cmd`**, which is in the same extracted `ebook-reader` folder as `index.html`. The launcher:
   - checks that Node.js is installed (otherwise: *"Install Node.js LTS 22 or later from https://nodejs.org/ and try again."*);
   - checks that its major version is at least 22 (otherwise: *"Node.js 22 or later is required."*);
   - runs `node server.js --open`. The server listens only on `127.0.0.1`.
3. The default address is <http://127.0.0.1:4173/>. **If port 4173 is busy, the server automatically tries 4174, 4175 … up to 4182**, prints `Port 4173 was busy, using 41xx instead.` and then `eBook Reader: http://127.0.0.1:41xx/`, and opens that address.
4. Keep the terminal window open while reading. Close it to stop the server.

If all ten ports (4173–4182) are busy, close other programs (for example a second Reader window) and start again.

### Choosing a port yourself

Open Command Prompt in the folder and run:

```bat
set PORT=4180
start-windows.cmd
```

Reading positions, bookmarks, notes, settings and remembered keys belong to one address, so use the same port each time if you can. The double-click version and the server version keep separate data.

### Offline use as an installed app

After a start through the local server you can install the Reader as an app (PWA) from the **Install** link. The offline cache holds the app, the demonstration books and the sandbox frame, never your own files. The double-click version needs no cache: all its files are already on your disk.

## Common problems

| What you see | What to do |
|---|---|
| Nothing happens, or the page shows only text | Make sure you extracted the **whole** ZIP and opened `index.html` from the extracted folder, not from inside the ZIP. Check that JavaScript is enabled. |
| A PDF does not open (message in English and Greek) | Try `start-windows.cmd`, or open the PDF in your browser's own PDF viewer. |
| "This browser blocked the protected reading area" | Use a current Edge, Chrome or Firefox, or start with `start-windows.cmd`. |
| AI note: Groq, Mistral or Ollama need the local server | Choose Gemini or OpenRouter, or start with `start-windows.cmd`. |
| "Windows protected your PC" (SmartScreen) for `start-windows.cmd` | Check that the file comes from the official Zenodo record, then **More info → Run anyway**. |
| Windows Firewall asks about Node.js | The server listens only on `127.0.0.1`; choose the most restrictive option or cancel. |
| Blank page with the local server | Wait two seconds and press **F5**. |

## Developers

In the development workspace root, with Node.js 22 or newer:

```powershell
npm install
npm test
npm run test:file
```

`npm run test:file` checks both applications from `file://` in headless Chrome or Edge and, when it is installed, in Firefox (WebDriver BiDi). After changing a source module run `npm run build:bundle` (generates `app.bundle.js`, `fonts.bundle.js` and `sandbox-file.html`). The workspace contains `.nvmrc` with `22` for version managers.
