# Privacy notice — Edu Ebook Reader 1.2.0

For local-only Ollama, disable cloud features with `OLLAMA_NO_CLOUD=1` and restart the service. Installed model names and the loopback destination alone cannot prove that the local service will never forward text. The application rejects cloud-named models and filters known remote models; the user or institution must verify the service configuration and model licences. See the [Ollama FAQ](https://docs.ollama.com/faq#how-do-i-disable-ollamas-cloud-features).

*Last updated: 5 December 2026.* This notice explains what happens to your data when you use Edu Ebook Reader. It is written to meet the transparency duties of the EU General Data Protection Regulation (GDPR, Regulation (EU) 2016/679, Articles 12–14). It is information, not legal advice.

## In short

- **There is no server operated by the authors.** The Reader runs in your browser on your computer; normally you simply double-click `index.html` and no server runs at all. The optional `start-windows.cmd` starts a small Node.js server, but it runs **on your own computer** (`127.0.0.1`, "localhost"), is not reachable from other computers, and the authors have no access to it. Its role is explained in section 4a.
- **The authors collect nothing.** No account, analytics, telemetry, advertising, tracking cookies or external fonts/CDNs.
- **Books are opened and rendered locally.** Book files are read from your disk for the current session only; they are not copied into browser storage. What is kept persistently is your reading position, bookmarks, notes and settings (section 2). Never sent to the authors.
- **Exceptions where text can leave your computer — only by your choice:** (1) an AI request you approve with **Send** (the previewed passage and your key go to the provider you chose; section 5); (2) **Read aloud** with an online voice (the spoken text goes to that voice's speech service; section 7). Use local voices and local Ollama to keep everything on the device. Active third-party publication content has the limits described in section 7.
- **AI is optional and off by default.** A passage is sent to an AI provider only when you set up a provider, see the exact text and press **Send**. With local Ollama nothing leaves your computer.

## 1. Who is responsible

The authors publish the software but **do not receive or process any of your personal data**, so they are not a data controller for your use of the Reader. A school or university that deploys the Reader decides how it is used. A cloud AI provider you choose processes the text you send under its own privacy policy (section 5).

## 2. Data stored on your device

Stored in your browser's storage: for the double-click version under the browser's storage for local files (`file://`; some browsers share it between all local files on your disk), and for the optional local server under `http://127.0.0.1:4173` (or the port in use). The two are kept separately. Nothing here is transmitted by the app.

| Data | Storage | Purpose | How long |
|---|---|---|---|
| Reading position per book | `localStorage` (`edu-ebook:…`) | Reopen a book where you left it | Until deleted |
| Bookmarks, notes and visited sections per book | `localStorage` (`edu-ebook-reader:learning:…`) | "My learning" | Until deleted |
| Book identifiers (file name and size), used as the key of the two items above | inside the keys above | Recognise the same book again | Until deleted |
| Language, reading and accessibility settings, shortcut and guide preferences | `localStorage` (`edu-ebook-reader:…`, `edu-a11y:v1`) | Remember your preferences | Until deleted |
| AI provider and model name (not the key) | `localStorage` (`edu-ai:settings`) | Remember your AI choice | Until deleted |
| AI API key(s) | `sessionStorage` by default; `localStorage` only if you tick **Remember** (possible only with the local server; switched off on `file://`, because some browsers share permanent storage between all files opened from disk, so another local HTML file could read a remembered key) | Authenticate to the provider you chose | Session, or until erased |
| AI disclosure acknowledgement per provider | `localStorage` (`edu-ai:disclosure:…`) | Show the notice once per provider | Until deleted |
| App files and demonstration books | Service-worker cache (only with the local server) | Offline use as an installed app | Until the next version |

File names can reveal personal information (for example "Maria_thesis_draft.pdf"). They stay on your device.

**Your book files are not copied** into browser storage or the offline cache. **Export notes** writes a JSON file to a folder you choose; it never contains API keys.

Storing this information on your device is strictly necessary for the functions you request (ePrivacy Directive 2002/58/EC, Art. 5(3)). The Reader uses no cookies.

## 3. Deleting your data

- **Erase API keys** removes all stored AI keys.
- **Delete local data** removes reading positions, bookmarks, notes, preferences, AI settings, keys and acknowledgements of this Reader, and closes the open book. It does not delete your book files, exported notes, unrelated browser data, or anything held by an AI provider.
- Browser settings → clear site data for `127.0.0.1` also removes everything stored through the local server. For the double-click version use **Delete local data** in each place where you used the Reader.

## 4. API keys

- You create the key in your own provider account ("bring your own key").
- It is kept only in your browser, sent only to the provider you selected or to the local proxy on your own computer (which forwards it in memory, without logging or storing it), and never sent to the authors.
- Keys are never placed in books, notes exports or source files.
- Browser storage is not encrypted. **On shared or school computers, do not tick Remember**, and erase keys after use. Revoke a key on the provider's website if it may have been exposed.

## 4a. The local server and the AI proxy on your computer

The Node.js server started by `start-windows.cmd` is **optional**; reading works without it after a double-click on `index.html`. It exists for two technical reasons: browsers do not allow installation as an app (PWA) and the offline cache from a `file://` address, and some AI providers (Groq, Mistral) block requests coming directly from a web page (CORS); for the other providers (Gemini, OpenRouter, Ollama) only read-only GET requests such as model lists can fall back to the proxy after a network/CORS error (see section 5). Without the server (double-click mode) Groq, Mistral and Ollama cannot be used, the app says so and sends nothing, and there is no proxy fallback. The server:

- uses port 4173, or the next free port up to 4182 if 4173 is busy (browser storage is kept per port);

- listens only on `127.0.0.1` (your own computer); other devices on your network cannot connect to it;
- serves the Reader's own files and, at `/api/ai-proxy`, forwards a request **only** when you ask for it (**Send**, **Refresh available models** or **Test connection**) and **only** to a fixed allow-list of provider addresses. It builds a new request containing just the key and the approved payload (your browser's cookies and `Referer` are not forwarded), with a 256 KB size limit and a 60-second time limit;
- keeps the request and your key **in memory only** for the duration of that request; it does **not** write keys, passages or answers to disk or to a log file, and it has no analytics;
- never receives your book files: books are opened by the browser directly from your disk;
- stops when you close its window.

Because this server runs on your device, under your control, the authors do not receive anything through it and are **not a data controller** for data that passes through it.

## 5. Optional AI: what is sent, to whom, and when

| Action | What is sent | To whom |
|---|---|---|
| **Refresh available models** / **Test connection** | Your key only | Selected provider |
| **AI reading help → Send** | The instruction (Explain / Summarize / Simplify) and the passage shown in the preview, plus your key | Selected provider |
| Ollama | The same, only to `127.0.0.1:11434` | Your own computer |

No whole book is uploaded. You can edit the passage in the AI panel before you ask; the preview that follows is read-only and shows exactly what will be sent. **Cancel** sends nothing. If the passage looks like it contains an e-mail address or phone number, you are warned. PDF text is available for AI only when the PDF allows text extraction.

**Route of each request:**

| Provider | Route |
|---|---|
| OpenRouter | **First directly** from your browser to `https://openrouter.ai`. Generation (POST) is never retried through the proxy. Read-only **GET** requests (model list, key check) may fall back to the local proxy after a network/CORS error; they contain the key but no passage. |
| Google Gemini | **First directly** from your browser to `https://generativelanguage.googleapis.com/v1beta` (native API, key in `x-goog-api-key`). A failed **POST generateContent is never retried automatically**, because Google may already have processed it. Only read-only **GET model-list** requests may fall back to the local proxy after a network/CORS error; they contain the key but no passage or prompt. HTTP errors such as 401 or 429 never trigger fallback. |
| Groq, Mistral AI | Always through the local proxy on your computer, because these services block direct browser requests |
| Ollama | **First directly** to `http://127.0.0.1:11434` on your own computer. With the default address, a read-only **GET model-list** request may fall back to the local proxy, which also forwards only to `127.0.0.1:11434`. With an explicitly entered Ollama address (which the Reader accepts only as `localhost` or `127.0.0.1` on port 11434) there is no fallback. |

The same rule applies to every provider (`request()` in `shared/ai-providers.js`): the fallback is used only for GET requests, only after a network/CORS error (not after an HTTP error), only when the Reader runs from the bundled launcher, and never with a custom host.

The consent dialog shows the actual route used for generation. A Gemini generation POST uses the direct route and is not replayed through the proxy after an ambiguous failure. If it fails, check provider usage before deliberately sending a new request. The proxy forwards only to a fixed list of provider addresses and stores nothing.

The sandboxed book frame has `connect-src blob:`: a book can read only its own in-memory `blob:` files (for example a 3D model); fetch/XHR/WebSocket requests to the network or to local files are blocked. It has no access to the parent application's storage, notes or API keys. This is not a guarantee against every possible network request; see section 7.

The provider is an independent organisation and processes the text under its own terms. Facts checked on 5 December 2026 — always read the current documents:

| Provider | Location | Training on your text | Minimum age | Privacy / terms |
|---|---|---|---|---|
| Google Gemini API | USA | Free tier: may be reviewed by humans and used to improve Google products. Google's terms require **paid services** when an app is made available to users in the EEA, Switzerland or the UK — check whether the free tier is allowed for your use | 18 | <https://ai.google.dev/gemini-api/terms> · <https://policies.google.com/privacy> |
| OpenRouter | USA | Not by OpenRouter by default; upstream free-model hosts may log or train | 18 | <https://openrouter.ai/terms> · <https://openrouter.ai/privacy> |
| Groq | USA | Not by default; up to 30 days abuse logging | 18 | <https://groq.com/terms-of-use/> · <https://groq.com/privacy-policy/> |
| Mistral AI | France (EU) | Depends on plan and privacy setting; opt-out available. Not free: new Free Mode accounts get HTTP 402 (code 2314) until credits or a paid/education plan are added | See terms (parental consent for minors) | <https://mistral.ai/terms> |
| Ollama | Your computer | None | None (model licence applies) | <https://ollama.com/> |

**International transfers.** Google, OpenRouter and Groq are US-based; sending text to them transfers data outside the EU/EEA (GDPR Chapter V), covered by the providers' own safeguards. Prefer Ollama (no transfer) or Mistral (EU) if this matters.

**Legal basis.** If you send personal data (your own or other people's), you or your institution need a legal basis (GDPR Art. 6) and must inform the people concerned; purely personal use may fall under the household exemption (Art. 2(2)(c)). Best practice: **do not send personal data or confidential or unlicensed text to cloud AI.**

## 6. Children and schools

Gemini, OpenRouter and Groq require users aged **18 or over**; Google prohibits API clients directed at or likely to be accessed by people under 18. **Students under 18 must not use these providers.** Use **local Ollama**, or do not set up AI; reading works fully without it.

## 7. Other network connections

- **Read aloud** uses system voices; some (for example Edge "Online (Natural)" voices or Google voices in Chrome) send text to an online speech service.
- Opening external links or provider pages contacts those websites. Links inside books are not opened automatically.
- Book content runs in an opaque sandbox with `connect-src blob:` (only the book's own in-memory files). This blocks fetch/XHR/WebSocket requests to the network, but is not a browser-wide network firewall.


**Active publication content:** book chapters and previews retain local scripts so interactive publications work. The frame cannot read the application's storage or API keys. HTML links, image-map areas and SVG links are mediated; external book links do not open automatically. Replies use a fresh MessagePort per render, not just the reusable frame window. Unexpected document loads invalidate the channel and book payload, reset the frame and announce a warning. A normal render has two load events (the shell and its controlled document.write). This guard detects a replacement after it loads; it cannot promise to prevent every initial navigation request in every browser. A malicious book could put its own text in such a request. Use only trusted publications/previews, or disconnect networking for sensitive active content.

## 8. Your rights

The authors hold no data about you. All data in section 2 is under your control and can be deleted at any time. Exercise your GDPR rights for text sent to an AI provider with that provider. You may lodge a complaint with your data-protection authority (Greece: Hellenic Data Protection Authority, <https://www.dpa.gr/>).

## 9. Changes and contact

Changes are recorded in [CHANGELOG.md](CHANGELOG.md).

- **Private contact (recommended for privacy questions):** write to the author, Georgios Korakakis (University of West Attica), at <gkorakakis@uniwa.gr> (ORCID: <https://orcid.org/0009-0005-0042-6348>). You do not need a GitHub account. Never send API keys or other people's personal data.
- **Public channel (general questions, no personal data):** <https://github.com/gk1966/edu-epub-toolchain/issues>.
