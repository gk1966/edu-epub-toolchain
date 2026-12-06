# Privacy notice — Edu EPUB Creator 0.6.0

For local-only Ollama, disable cloud features with `OLLAMA_NO_CLOUD=1` and restart the service. Installed model names and the loopback destination alone cannot prove that the local service will never forward text. The application rejects cloud-named models and filters known remote models; the user or institution must verify the service configuration and model licences. See the [Ollama FAQ](https://docs.ollama.com/faq#how-do-i-disable-ollamas-cloud-features).

*Last updated: 5 December 2026.* This notice explains what happens to your data when you use Edu EPUB Creator. It is written to meet the transparency duties of the EU General Data Protection Regulation (GDPR, Regulation (EU) 2016/679, Articles 12–14). It is information, not legal advice.

## In short

- **There is no server operated by the authors.** The app runs in your browser on your computer; normally you simply double-click `index.html` and no server runs at all. The optional `start-windows.cmd` starts a small Node.js server, but it runs **on your own computer** (`127.0.0.1`, "localhost"), is not reachable from other computers, and the authors have no access to it. Its role is explained in section 4a.
- **The authors collect nothing.** No account, no analytics, no telemetry, no advertising, no tracking cookies, no external fonts or CDNs.
- **The app processes books locally and never sends them or API keys to the authors.** Your project is autosaved in this browser (section 2).
- **Exceptions where text can leave your computer — only by your choice:** (1) an AI request you approve with **Send** (the previewed text and your key go to the provider you chose; section 5); (2) **Read chapter aloud** with an online voice (the spoken text goes to that voice's speech service; section 7). Use local voices and local Ollama to keep everything on the device. Active third-party previews have the limits described in section 7.
- **AI is optional and off by default.** Text is sent to an AI provider **only** when you set up a provider and press **Send** after seeing the exact text. With local Ollama nothing leaves your computer.

## 1. Who is responsible

The authors of Edu EPUB Creator publish the software but **do not receive or process any of your personal data**, so they are not a data controller for your use of the app. If a school or university installs the app for its students, that institution decides how it is used and may have its own responsibilities. If you send text to a cloud AI provider, that provider processes it under its own privacy policy (see section 5).

## 2. Data stored on your device

The app stores the following in your browser's storage: for the double-click version under the browser's storage for local files (`file://`; some browsers share it between all local files on your disk), and for the optional local server under the address `http://127.0.0.1:4184` (or the port in use). The two are kept separately. Nothing here is transmitted anywhere by the app.

| Data | Storage | Purpose | How long |
|---|---|---|---|
| Your current project (text, metadata, images, assets) | `localStorage` (`eduEpubCreator:autosave`) | Autosave, so work is not lost | Until you start a new project, use **Delete my local data**, or clear browser data |
| Interface language, accessibility settings (theme, size, spacing, font, reduced motion) | `localStorage` | Remember your preferences | Until deleted |
| AI provider and model name (not the key) | `localStorage` (`edu-ai:settings`) | Remember your AI choice | Until deleted |
| AI API key(s) | `sessionStorage` by default; `localStorage` only if you tick **Remember the key on this device** (possible only with the local server; switched off on `file://`, because some browsers share permanent storage between all files opened from disk, so another local HTML file could read a remembered key) | Authenticate to the provider you chose | Session: until the tab/browser session ends. Remembered: until you delete it |
| Acknowledgement of the AI disclosure, per provider | `localStorage` (`edu-ai:disclosure:…`) | Not to show the same notice every time | Until deleted |
| App files for offline use | Service-worker cache (only with the local server) | Let the installed app start offline | Until the next version replaces them |

The offline cache never contains your books, your keys or AI requests and answers.

**Files you save** (project JSON, exported EPUB) are written to the folder you choose and are under your control. **API keys are never included** in project JSON, autosave data or EPUB files.

Under the ePrivacy rules (Directive 2002/58/EC, Art. 5(3)), storing this information on your device is strictly necessary to provide the function you request, so no cookie consent banner is needed. The app does not use cookies.

## 3. Deleting your data

- **Delete all API keys** removes every saved key (session and remembered).
- **Delete my local data** removes this app's saved project, settings, AI choices, keys and acknowledgements from this browser. Save a JSON copy first if you want to keep your book.
- You can also clear "site data" for `127.0.0.1` in your browser settings (local-server version). For the double-click version use **Delete my local data**.

Deleting local data does not delete files you exported, and it cannot delete data already held by an AI provider. Ask the provider directly for that (see section 5).

## 4. API keys

- You create the key in your own account with the provider ("bring your own key").
- The key is kept in your browser only. It is sent only to the provider you selected, or to the local proxy on your own computer, which forwards it in memory and never writes it to disk or to a log.
- Keys are not encrypted in browser storage. Anyone with access to your Windows account and browser profile could read a remembered key. **On shared or school computers, do not tick "Remember"** and press **Delete all API keys** when you finish.
- If you think a key has been exposed, revoke it on the provider's key page and create a new one.

## 4a. The local server and the AI proxy on your computer

The Node.js server started by `start-windows.cmd` is **optional**; the editor works without it after a double-click on `index.html`. It exists for two technical reasons: browsers do not allow installation as an app (PWA) and the offline cache from a `file://` address, and some AI providers (Groq, Mistral) block requests coming directly from a web page (CORS); for the other providers (Gemini, OpenRouter, Ollama) only read-only GET requests such as model lists can fall back to the proxy after a network/CORS error (see section 5). Without the server (double-click mode) Groq, Mistral and Ollama cannot be used, the app says so and sends nothing, and there is no proxy fallback. The server:

- uses port 4184, or the next free port up to 4193 if 4184 is busy (browser storage is kept per port);
- listens only on `127.0.0.1` (your own computer); other devices on your network cannot connect to it;
- serves the app's own files and, at `/api/ai-proxy`, forwards a request **only** when you ask for it (**Send**, **Refresh available models** or **Test connection**) and **only** to a fixed allow-list of provider addresses. It builds a new request containing just the key and the approved payload (your browser's cookies and `Referer` are not forwarded), with a 256 KB size limit and a 60-second time limit;
- keeps the request and your key **in memory only** for the duration of that request; it does **not** write keys, prompts or answers to disk or to a log file, and it has no analytics;
- stops when you close its window.

Because this server runs on your device, under your control, the authors do not receive anything through it and are **not a data controller** for data that passes through it.

## 5. Optional AI providers: what is sent, to whom, and when

Nothing is sent unless **all** of the following happen: you set up a provider, you choose an AI task, the app shows you the provider, model, destination and the **exact text** (in a read-only box; to change it, cancel and edit the prompt field), and you press **Send**. Pressing **Cancel** sends nothing.

| Action | What is sent | To whom |
|---|---|---|
| **Refresh available models** / **Test connection** | Your API key only (no book content) | The selected provider |
| **AI suggestions → Send** | The instruction and the text you approved in the preview (for example your image description, chapter text, or summary draft), plus your key | The selected provider |
| Ollama | The same, but only to Ollama on `127.0.0.1:11434` | Your own computer |

**Route of each request:**

| Provider | Route |
|---|---|
| OpenRouter | **First directly** from your browser to `https://openrouter.ai`. Generation (POST) is never retried through the proxy. Read-only **GET** requests (model list, key check) may fall back to the local proxy after a network/CORS error; they contain the key but no book text. |
| Google Gemini | **First directly** from your browser to `https://generativelanguage.googleapis.com/v1beta` (native API, key in `x-goog-api-key`). A failed **POST generateContent is never retried automatically**, because Google may already have processed it. Only read-only **GET model-list** requests may fall back to the local proxy after a network/CORS error; they contain the key but no passage or prompt. HTTP errors such as 401 or 429 never trigger fallback. |
| Groq, Mistral AI | Always through the local proxy on your computer, because these services block direct browser requests |
| Ollama | **First directly** to `http://127.0.0.1:11434` on your own computer. With the default address, a read-only **GET model-list** request may fall back to the local proxy, which also forwards only to `127.0.0.1:11434`. With an explicitly entered Ollama address (which the app accepts only as `localhost` or `127.0.0.1` on port 11434) there is no fallback. |

The same rule applies to every provider (`request()` in `shared/ai-providers.js`): the fallback is used only for GET requests, only after a network/CORS error (not after an HTTP error), only when the app runs from the bundled launcher, and never with a custom host.

The consent dialog shows the actual route used for generation. A Gemini generation POST uses the direct route and is not replayed through the proxy after an ambiguous failure. If it fails, check provider usage before deliberately sending a new request. The proxy forwards only to a fixed list of provider addresses and stores nothing.

**The provider is an independent organisation.** When you send text to it, it processes that text under its own terms and privacy policy, and you (or your institution) are the party that decided to send it. Typical facts, checked on 5 December 2026 — always read the current documents:

| Provider | Location | Training on your text | Minimum age | Privacy / terms |
|---|---|---|---|---|
| Google Gemini API | USA (Google) | Free tier: prompts and outputs may be reviewed by humans and used to improve Google products. Google's terms require **paid services** when an app is made available to users in the EEA, Switzerland or the UK — check whether the free tier is allowed for your use | 18 | <https://ai.google.dev/gemini-api/terms> · <https://policies.google.com/privacy> |
| OpenRouter | USA | OpenRouter itself does not train by default; upstream hosts of free models may log or train | 18 | <https://openrouter.ai/terms> · <https://openrouter.ai/privacy> · <https://openrouter.ai/docs/features/privacy-and-logging> |
| Groq | USA | No training on API data by default; up to 30 days of abuse logging | 18 | <https://groq.com/terms-of-use/> · <https://groq.com/privacy-policy/> |
| Mistral AI | France (EU) | Depends on plan and your privacy setting; opt-out available. Not free: new Free Mode accounts get HTTP 402 (code 2314) until credits or a paid/education plan are added | See terms (parental consent for minors) | <https://mistral.ai/terms> |
| Ollama (local) | Your computer | None — no data leaves your device | None (model licences apply) | <https://ollama.com/> · licence of the model you install |

**International transfers.** Google, OpenRouter and Groq are based in the United States. Sending text to them is a transfer of data outside the EU/EEA (GDPR Chapter V), which these providers cover with their own safeguards (for example Standard Contractual Clauses or the EU–US Data Privacy Framework). If this matters to you, use **Ollama** (no transfer) or **Mistral** (EU-based).

**Legal basis when you send personal data.** If the text you send contains personal data, you (or your institution) are responsible for having a legal basis (GDPR Art. 6) — for example consent or a legitimate interest — and for informing the people concerned. Purely personal use may fall under the household exemption (GDPR Art. 2(2)(c)). The simplest rule: **do not send personal data** (names, e-mail addresses, student information, health data) to cloud AI. The app warns you when it detects something that looks like an e-mail address or phone number.

## 6. Children and schools

Google Gemini, OpenRouter and Groq accept only users aged **18 or over**, and Google prohibits API clients directed at or likely to be accessed by people under 18. **Students under 18 must not use these providers.** For classrooms, use **local Ollama** (no account, no data leaves the computer) or disable AI entirely; the app is fully usable without AI.

## 7. Other network connections

- **Read aloud** uses your system's voices. Some voices (for example Microsoft "Online (Natural)" or Google voices in Chrome) send the text to an online speech service. Voices marked local do not.
- Opening a link to a provider's website, or to documentation, contacts that website.
- The app downloads nothing at start-up from third-party servers. All libraries and the font are bundled.


**Active publication content:** book chapters and previews retain local scripts so interactive publications work. The frame cannot read the application's storage or API keys. HTML links, image-map areas and SVG links are mediated; external book links do not open automatically. Replies use a fresh MessagePort per render, not just the reusable frame window. Unexpected document loads invalidate the channel and book payload, reset the frame and announce a warning. A normal render has two load events (the shell and its controlled document.write). This guard detects a replacement after it loads; it cannot promise to prevent every initial navigation request in every browser. A malicious book could put its own text in such a request. Use only trusted publications/previews, or disconnect networking for sensitive active content.

## 8. Your rights

Because the authors hold no data about you, there is nothing they can access, correct or delete. All data described in section 2 is under your control and can be deleted at any time (section 3). For data you sent to an AI provider, exercise your GDPR rights (access, erasure, objection, etc.) with that provider. You also have the right to lodge a complaint with your data-protection authority (in Greece: Hellenic Data Protection Authority, <https://www.dpa.gr/>).

## 9. Changes

Changes to this notice are listed in [CHANGELOG.md](CHANGELOG.md).

## 10. Contact

- **Private contact (recommended for privacy questions):** write to the author, Georgios Korakakis (University of West Attica), at <gkorakakis@uniwa.gr> (ORCID: <https://orcid.org/0009-0005-0042-6348>). You do not need a GitHub account. Never send API keys or other people's personal data.
- **Public channel (general questions, no personal data):** <https://github.com/gk1966/edu-epub-toolchain/issues>.
