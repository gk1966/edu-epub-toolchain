// Documentation and transparency checks: the AI-output label is set by the
// applications themselves (EU AI Act Art. 50), the documents describe it
// exactly, and the shipped documentation does not over-claim conformance or
// contain machine-readable DOI placeholders.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const read = file => fs.readFile(file, 'utf8');
const LABEL = { en: 'AI-generated suggestion — please review', el: 'Πρόταση από AI — ελέγξτε την' };

test('AI output label exists in both languages in the shared catalog and every synced copy', async () => {
  for (const base of ['shared/i18n', 'epub-creator/shared/i18n', 'ebook-reader/shared/i18n']) {
    for (const lang of ['en', 'el']) {
      const catalog = JSON.parse(await read(`${base}/${lang}.json`));
      assert.equal(catalog.aiLabel, LABEL[lang], `${base}/${lang}.json aiLabel`);
    }
  }
});

test('both applications render the AI label from the app (not from the model)', async () => {
  const creator = await read('epub-creator/creator-ui.js');
  const reader = await read('ebook-reader/reader-ui.js');
  assert.match(creator, /t\(['"]aiLabel['"]\)/, 'Creator uses t("aiLabel")');
  assert.match(reader, /t\(['"]aiLabel['"]\)/, 'Reader uses t("aiLabel")');
  // The Reader label is a visible paragraph, rendered before the model answer is inserted.
  assert.match(reader, /paragraph\(root,\s*t\(['"]aiLabel['"]\)\)/);
});

test('AI disclaimers quote the exact label that the code shows', async () => {
  for (const app of ['epub-creator', 'ebook-reader']) {
    const text = await read(`${app}/AI_DISCLAIMER.md`);
    assert.ok(text.includes(LABEL.en), `${app}: English label quoted`);
    assert.ok(text.includes(LABEL.el), `${app}: Greek label quoted`);
    assert.match(text, /not\*\* a certification/i, `${app}: limits of the Art. 50 label stated`);
  }
});

test('accessibility statements do not claim conformance before the manual audit', async () => {
  for (const app of ['epub-creator', 'ebook-reader', 'sp-hybridization']) {
    const text = await read(`${app}/ACCESSIBILITY.md`);
    assert.match(text, /Not yet confirmed|Not claimed/, `${app}: honest status`);
    assert.match(text, /orcid\.org\/0009-0005-0042-6348/, `${app}: private (non-GitHub) contact route`);
  }
});

test('shipped documentation and article texts avoid over-claims', async () => {
  const files = [];
  for (const app of ['epub-creator', 'ebook-reader', 'sp-hybridization']) {
    for (const name of ['README.md', 'ACCESSIBILITY.md', 'CHANGELOG.md', 'PRIVACY.md', 'AI_DISCLAIMER.md']) files.push(`${app}/${name}`);
  }
  for (const name of ['changes-summary.md', 'ready-paragraphs.md', 'evaluation-plan.md', 'how-to-cite.md', 'README.md']) files.push(`article-support/${name}`);
  const forbidden = [
    /\bfully (?:conforms?|conformant|compliant|accessible)\b/i,
    /\bfull (?:WCAG|EPUB Accessibility)[^.\n]{0,40}(?:compliance|conformance) (?:is|was) (?:achieved|met)\b/i,
    /\bzero Ace (?:issues|violations)\b/i,
    /\blive[- ]tested (?:with|across|on) all\b/i,
    /\bGDPR[- ]certified\b/i,
    /\bAI Act[- ](?:certified|compliant software)\b/i
  ];
  for (const file of files) {
    const text = await read(file);
    for (const pattern of forbidden) assert.doesNotMatch(text, pattern, `${file}: ${pattern}`);
  }
});

test('privacy notices explain the local server and proxy, Gemini region terms and Mistral 402', async () => {
  for (const app of ['epub-creator', 'ebook-reader']) {
    const text = await read(`${app}/PRIVACY.md`);
    assert.match(text, /4a\. The local server and the AI proxy/, `${app}: local proxy section`);
    assert.match(text, /not a data controller/i, `${app}: controller role`);
    assert.match(text, /EEA, Switzerland or the UK/, `${app}: Gemini regional terms`);
    assert.match(text, /HTTP 402/, `${app}: Mistral Free Mode`);
  }
});

// ---------------------------------------------------------------------------
// Documentation must describe only what the code implements.
// A feature that is not in the code may be named only inside a section whose
// heading (or an ancestor heading) says "Not implemented", "Future work" or
// "Corrections". Everywhere else the claim makes the test fail.

/** AI task ids offered by an application's AI panel (`selectField(..., t('aiTask'), [[id, …], …])`). */
function aiTasks(source, file) {
  const match = source.match(/aiTask['"]\)\s*,\s*\[((?:\[[^\]]*\]\s*,?\s*)+)\]/);
  assert.ok(match, `${file}: AI task list not found`);
  return [...match[1].matchAll(/\[\s*['"]([\w-]+)['"]/g)].map(m => m[1]);
}

/** Splits Markdown into lines tagged with "is this line inside an allowed section?". */
function linesWithScope(markdown) {
  const allowed = /not implemented|future work|correction/i;
  const stack = []; // [{ level, ok }]
  const out = [];
  let fence = false;
  for (const line of markdown.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) fence = !fence;
    const heading = !fence && line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      while (stack.length && stack.at(-1).level >= level) stack.pop();
      stack.push({ level, ok: allowed.test(heading[2]) });
    }
    out.push({ line, inAllowedSection: stack.some(h => h.ok) });
  }
  return out;
}

async function shippedDocs() {
  const files = [];
  for (const app of ['epub-creator', 'ebook-reader', 'sp-hybridization']) {
    for (const name of ['README.md', 'INSTALL.md', 'ACCESSIBILITY.md', 'CHANGELOG.md', 'PRIVACY.md', 'AI_DISCLAIMER.md', 'MANUAL_TEST_CHECKLIST.md']) {
      try { await fs.access(`${app}/${name}`); files.push(`${app}/${name}`); } catch { /* optional file */ }
    }
  }
  for (const name of await fs.readdir('article-support')) if (name.endsWith('.md')) files.push(`article-support/${name}`);
  return files;
}

test('AI task lists in the code are exactly the documented ones', async () => {
  const creator = aiTasks(await read('epub-creator/creator-ui.js'), 'creator-ui.js');
  const reader = aiTasks(await read('ebook-reader/reader-ui.js'), 'reader-ui.js');
  // If a task is added, update AI_DISCLAIMER.md, README.md, the article-support files and these lists.
  assert.deepEqual(creator, ['alt', 'summary', 'simplify'], 'Creator AI tasks changed: update the documentation');
  assert.deepEqual(reader, ['explain', 'summarize', 'simplify'], 'Reader AI tasks changed: update the documentation');
  const creatorDisclaimer = await read('epub-creator/AI_DISCLAIMER.md');
  for (const label of ['Suggest alt text from my description', 'Draft accessibility summary', 'Simplify text']) assert.ok(creatorDisclaimer.includes(label), `Creator AI_DISCLAIMER lists "${label}"`);
  const readerDisclaimer = await read('ebook-reader/AI_DISCLAIMER.md');
  for (const label of ['Explain', 'Summarize', 'Simplify']) assert.ok(readerDisclaimer.includes(`**${label}**`), `Reader AI_DISCLAIMER lists "${label}"`);
});

test('documentation does not claim an editable preview, an AI quiz or AI definitions that the code does not have', async () => {
  const creator = await read('epub-creator/creator-ui.js');
  const reader = await read('ebook-reader/reader-ui.js');
  const consent = await read('shared/consent.js');
  const creatorTasks = aiTasks(creator, 'creator-ui.js');
  const readerTasks = aiTasks(reader, 'reader-ui.js');
  const features = [
    {
      name: 'editable preview',
      implemented: !/textarea\.readOnly\s*=\s*true/.test(consent),
      pattern: /\beditable\s+(?:consent\s+|request\s+|exact[- ]text\s+)?preview\b|\bpreview\b[^.\n|]{0,40}\b(?:is|are)\s+editable\b|\bedit\b[^.\n|]{0,30}\bin the (?:consent |request )?preview\b/i
    },
    {
      name: 'AI quiz',
      implemented: [...creatorTasks, ...readerTasks].some(id => /quiz|question/i.test(id)),
      pattern: /\bAI[- ](?:generated\s+|drafted\s+)?(?:quiz(?:zes)?|self-check questions?)\b|\b(?:quiz(?:zes)?|self-check questions?)\s+(?:generated\s+|drafted\s+)?(?:by|with|from)\s+(?:the\s+)?AI\b/i
    },
    {
      name: 'AI definition',
      implemented: [...creatorTasks, ...readerTasks].some(id => /defin/i.test(id)),
      pattern: /\bAI[- ](?:generated\s+)?definitions?\b|\bdefinitions?\s+(?:generated\s+)?(?:by|with|from)\s+(?:the\s+)?AI\b|\bdefine\b[^.\n|]{0,20}\bwith AI\b/i
    }
  ];
  const problems = [];
  for (const file of await shippedDocs()) {
    const lines = linesWithScope(await read(file));
    lines.forEach(({ line, inAllowedSection }, index) => {
      if (inAllowedSection) return;
      for (const feature of features) if (!feature.implemented && feature.pattern.test(line)) problems.push(`${file}:${index + 1}: claims "${feature.name}"`);
    });
  }
  assert.deepEqual(problems, [], 'Move these claims to a "Not implemented / future work" section or implement the feature');
});

test('the scope helper only exempts future-work and correction sections', () => {
  const sample = '# Features\nAI quiz for authors\n## Not implemented / future work\nAI quiz for authors\n### Detail\nAI definitions\n## Limits\nAI definitions';
  const flagged = linesWithScope(sample).filter(l => !l.inAllowedSection && /AI (?:quiz|definitions)/.test(l.line)).map(l => l.line);
  assert.deepEqual(flagged, ['AI quiz for authors', 'AI definitions']);
});

test('article support keeps an explicit not-implemented section and a code column in the claim table', async () => {
  for (const name of ['changes-summary.md', 'ready-paragraphs.md', 'evaluation-plan.md']) {
    assert.match(await read(`article-support/${name}`), /^#{2,3} .*(?:Not implemented|future work)/im, `${name}: not-implemented / future-work section`);
  }
  const paragraphs = await read('article-support/ready-paragraphs.md');
  assert.match(paragraphs, /\| Claim in the paragraphs \| Code that implements it \| Evidence \| Status/, 'claim table has a code column');
  // The count is either the placeholder [N] or exactly the npm test count recorded in RELEASE_VALIDATION.md.
  const counts = [...paragraphs.matchAll(/\b(?:suite of|suite contains) (\[N\]|\d+) tests\b/g)].map(m => m[1]);
  assert.ok(counts.length >= 1, 'article states the test count (or [N])');
  const numeric = counts.filter(value => value !== '[N]');
  if (numeric.length) {
    const validation = await read('RELEASE_VALIDATION.md');
    const recorded = validation.match(/`npm test`[^\n]*?\*\*(\d+) passed/);
    assert.ok(recorded, 'RELEASE_VALIDATION.md must record the npm test count when the article gives a number');
    for (const value of numeric) assert.equal(value, recorded[1], 'article test count must equal RELEASE_VALIDATION.md');
  }
});

/** Body of applyPreferences() in shared/frame.js: the settings that really reach the sandboxed frame. */
async function frameAppliedSettings() {
  const frame = await read('shared/frame.js');
  const start = frame.indexOf('const applyPreferences');
  const end = frame.indexOf('applyPreferences(window.__eduSettings');
  assert.ok(start >= 0 && end > start, 'applyPreferences() not found in shared/frame.js');
  return frame.slice(start, end);
}

test('Creator documentation claims only the settings that reach the sandboxed preview', async () => {
  const body = await frameAppliedSettings();
  const creatorApp = await read('epub-creator/app.js');
  const previewHasTheme = /\btheme\b/.test(body) || /makePreviewHtml[\s\S]{0,400}a11y-settings\.css/.test(creatorApp);
  const previewHasMotion = /reduceMotion|reduced-motion/.test(body);
  if (previewHasTheme && previewHasMotion) {
    // Implemented: the old limitation must not survive outside correction / future-work sections.
    const stale = /not (?:applied inside the preview|the High contrast\/Dark theme or Reduce motion)|theme and Reduce motion are not applied|\bpreview\b[^.\n]{0,120}\bnot (?:the )?theme or reduced motion\b/i;
    const problems = [];
    for (const file of [...await shippedDocs(), 'epub-creator/.zenodo.json', 'epub-creator/CITATION.cff']) {
      if (!file.startsWith('epub-creator/') && !file.startsWith('article-support/')) continue;
      linesWithScope(await read(file)).forEach(({ line, inAllowedSection }, index) => {
        if (!inAllowedSection && stale.test(line)) problems.push(`${file}:${index + 1}`);
      });
    }
    assert.deepEqual(problems, [], 'Theme and Reduce motion now reach the preview: remove the old limitation text');
    return;
  }
  // "The settings apply to … the sandboxed preview" (all settings) is false while theme/motion are not transferred.
  const generic = /\b(?:the|all) settings apply to the interface, the visual editor and the sandboxed preview/i;
  const problems = [];
  for (const file of [...await shippedDocs(), 'epub-creator/.zenodo.json', 'epub-creator/CITATION.cff']) {
    if (!file.startsWith('epub-creator/') && !file.startsWith('article-support/')) continue;
    linesWithScope(await read(file)).forEach(({ line, inAllowedSection }, index) => {
      if (!inAllowedSection && generic.test(line)) problems.push(`${file}:${index + 1}`);
    });
  }
  assert.deepEqual(problems, [], 'Theme/reduced motion do not reach the preview: name the settings that do');
  for (const file of ['epub-creator/README.md', 'epub-creator/ACCESSIBILITY.md']) {
    assert.match(await read(file), /not (?:applied inside the preview|the High contrast\/Dark theme or Reduce motion)|theme and Reduce motion are not applied/i, `${file}: preview limitation stated`);
  }
});

test('Zenodo and CFF descriptions name the fonts and settings that the code offers', async () => {
  const creator = JSON.parse(await read('epub-creator/.zenodo.json')).description;
  const reader = JSON.parse(await read('ebook-reader/.zenodo.json')).description;
  const creatorUi = (await read('epub-creator/creator-ui.js')) + (await read('epub-creator/app.js')) + (await read('shared/settings-panel.js'));
  for (const [name, text] of [['epub-creator/.zenodo.json', creator], ['ebook-reader/.zenodo.json', reader], ['epub-creator/CITATION.cff', await read('epub-creator/CITATION.cff')], ['ebook-reader/CITATION.cff', await read('ebook-reader/CITATION.cff')]]) {
    assert.match(text, /OpenDyslexic/, `${name}: dyslexia font is OpenDyslexic`);
    assert.match(text, /paragraph spacing/i, `${name}: paragraph spacing`);
  }
  if (!/Atkinson/.test(creatorUi)) assert.doesNotMatch(creator, /Atkinson/, 'Creator offers no Atkinson setting');
  assert.match(reader, /reading position/i, 'Reader description: reading position kept');
});

test('privacy statements do not promise that text never leaves the device', async () => {
  const absolute = [
    /\bbooks,? notes(?:,| and)\s+(?:preferences\s+and\s+)?(?:API\s+)?keys\s+(?:stay|remain)\b/i,
    /\bbooks? (?:never|do not|don't) leave\b/i,
    /\bremain in the browser storage\b/i
  ];
  const files = [...await shippedDocs()];
  for (const app of ['epub-creator', 'ebook-reader', 'sp-hybridization']) files.push(`${app}/.zenodo.json`, `${app}/CITATION.cff`);
  const problems = [];
  for (const file of files) {
    linesWithScope(await read(file)).forEach(({ line, inAllowedSection }, index) => {
      if (!inAllowedSection && absolute.some(pattern => pattern.test(line))) problems.push(`${file}:${index + 1}`);
    });
  }
  assert.deepEqual(problems, [], 'State the AI and online-voice exceptions instead of an absolute promise');
  for (const app of ['epub-creator', 'ebook-reader']) {
    const shortSection = (await read(`${app}/PRIVACY.md`)).split('## 1.')[0];
    assert.match(shortSection, /online voice/i, `${app}/PRIVACY.md "In short": online read-aloud exception`);
    assert.match(shortSection, /\*\*Send\*\*/, `${app}/PRIVACY.md "In short": AI exception`);
  }
});

test('proxy fallback for OpenRouter and Ollama is documented as the code implements it', async () => {
  const code = await read('shared/ai-providers.js');
  // The GET-only network/CORS fallback is generic in request(), not Gemini-specific.
  assert.match(code, /init\.method !== 'GET' \|\| !\(error instanceof TypeError\)/, 'generic GET fallback in request()');
  for (const app of ['epub-creator', 'ebook-reader']) {
    const privacy = await read(`${app}/PRIVACY.md`);
    assert.match(privacy, /\| OpenRouter \| \*\*First directly\*\*[^\n]*GET[^\n]*fall back/, `${app}/PRIVACY.md: OpenRouter fallback`);
    assert.match(privacy, /\| Ollama \| \*\*First directly\*\*[^\n]*GET model-list[^\n]*fall back/, `${app}/PRIVACY.md: Ollama fallback`);
  }
});

test('downloads from book content are documented as blocked while the Reader sandbox lacks allow-downloads', async () => {
  const html = await read('ebook-reader/index.html');
  const server = await read('ebook-reader/server-runtime.cjs');
  const allowed = /allow-downloads/.test(html) && /allow-downloads/.test(server);
  const readme = await read('sp-hybridization/README.md');
  if (allowed) return;
  assert.doesNotMatch(readme, /\(downloads a file\)/, 'sp README must not promise a PNG download');
  assert.match(readme, /does not work in Edu Ebook Reader/, 'sp README states the Reader limitation');
  assert.match(await read('sp-hybridization/ACCESSIBILITY.md'), /allow-downloads/, 'sp ACCESSIBILITY states the limitation');
  assert.match(await read('ebook-reader/ACCESSIBILITY.md'), /Downloads from book content are blocked/, 'Reader ACCESSIBILITY states the limitation');
});

test('browser coverage and Greek font coverage are stated precisely', async () => {
  const problems = [];
  for (const file of await shippedDocs()) {
    linesWithScope(await read(file)).forEach(({ line, inAllowedSection }, index) => {
      if (inAllowedSection) return;
      if (/\bTested to work with\b/i.test(line)) problems.push(`${file}:${index + 1}: untested browsers claimed as tested`);
      if (/\ball (?:the )?(?:assigned )?Greek (?:letters|characters)\b/i.test(line)) problems.push(`${file}:${index + 1}: give the checked range (U+0386–U+03CE)`);
    });
  }
  assert.deepEqual(problems, []);
  for (const app of ['epub-creator', 'ebook-reader']) assert.match(await read(`${app}/ACCESSIBILITY.md`), /headless Chrome/, `${app}: tested browser named`);
});

test('the shipped DOMPurify licence file really contains both licence texts', async () => {
  for (const base of ['shared', 'epub-creator/shared', 'ebook-reader/shared']) {
    const text = await read(`${base}/vendor/DOMPurify-LICENSE.txt`);
    assert.match(text, /Apache License\s+Version 2\.0/, `${base}: Apache-2.0 text`);
    assert.match(text, /Mozilla Public License Version 2\.0/, `${base}: MPL-2.0 text`);
  }
});

test('documentation states the real Gemini route and the Reader port range', async () => {
  for (const app of ['epub-creator', 'ebook-reader']) {
    const privacy = await read(`${app}/PRIVACY.md`);
    assert.match(privacy, /Google Gemini \| \*\*First directly\*\*/, `${app}/PRIVACY.md: Gemini direct first`);
    assert.match(privacy, /network\/CORS error/, `${app}/PRIVACY.md: proxy only as fallback`);
    assert.match(privacy, /POST generateContent is never retried automatically/, `${app}/PRIVACY.md: no ambiguous POST replay`);
    assert.match(privacy, /GET model-list/, `${app}/PRIVACY.md: fallback is read-only`);
    assert.doesNotMatch(privacy,/same request is repeated|cannot know in advance whether the fallback/,`${app}/PRIVACY.md: no misleading consent route`);
    assert.doesNotMatch(privacy, /some AI providers \(Gemini, Groq, Mistral\) block/, `${app}/PRIVACY.md: outdated Gemini statement`);
  }
  const config = JSON.parse(await read('shared/providers.config.json'));
  assert.equal(config.providers.gemini.browserCors, 'conditional', 'code: Gemini is conditional, as documented');
  assert.equal(config.providers.gemini.openaiCompatible,false,'Gemini uses the native adapter');
  for (const file of ['ebook-reader/README.md', 'ebook-reader/INSTALL.md']) assert.match(await read(file), /4182/, `${file}: Reader port range`);
  for (const file of ['epub-creator/INSTALL.md', 'ebook-reader/INSTALL.md', 'sp-hybridization/INSTALL.md']) assert.match(await read(file), /Node\.js 22 LTS or newer/, `${file}: Node.js 22`);
});

test('third-party licences list DOMPurify (dual licence) and the OFL fonts actually shipped', async () => {
  const provenance = JSON.parse(await read('shared/vendor/DOMPurify-PROVENANCE.json'));
  for (const app of ['epub-creator', 'ebook-reader']) {
    const text = await read(`${app}/THIRD_PARTY_LICENSES.md`);
    assert.ok(text.includes(`DOMPurify`) && text.includes(provenance.version), `${app}: DOMPurify ${provenance.version}`);
    assert.match(text, /Apache-2\.0 OR MPL-2\.0/, `${app}: DOMPurify dual licence`);
    assert.match(text, /OpenDyslexic[^|\n]*\|[^\n]*OFL-1\.1/, `${app}: OpenDyslexic OFL-1.1`);
    const atkinsonShipped = await fs.access(`${app}/shared/fonts/AtkinsonHyperlegible-Regular.ttf`).then(() => true, () => false);
    assert.equal(/Atkinson Hyperlegible Regular/.test(text), atkinsonShipped, `${app}: Atkinson listed if and only if shipped`);
  }
});

// ---------------------------------------------------------------------------
// Round 4: both applications open again by double-clicking index.html (file://).
// The documentation must not say that file:// does not work, must give the
// double-click as the first instruction, and must present Node.js / the local
// server as optional. Old statements may survive only inside "Corrections" or
// "Not implemented / future work" sections.

const FILE_MODE_DENIALS = [
  /\bDo not open `?index\.html`?/i,
  /\bblocks? (?:the app's |JavaScript |ES )?modules (?:on|there)\b/i,
  /\b(?:ES modules|JSON requests|module-based UI)(?: and JSON requests)? needs? (?:the )?(?:local server|localhost)\b/i,
  /\bNothing works after double-clicking\b/i,
  /\bmust be started with `?start-windows/i,
  /file:\/\/`?[^\n]{0,60}\b(?:not supported|shows launch instructions)\b/i,
  /\bwith a loopback Node\.js server, no build step\b/i,
  /\bNode\.js 22\+? \(local server\) (?:is|are) required\b|\bRequires JavaScript and Node\.js\b/i,
  /\bthe local server is required\b/i
];

async function fileModeDocs() {
  const files = (await shippedDocs()).filter(file => !file.startsWith('sp-hybridization/'));
  for (const app of ['epub-creator', 'ebook-reader']) files.push(`${app}/.zenodo.json`, `${app}/CITATION.cff`);
  files.push('README.md');
  return files;
}

test('file-mode denial patterns match the old wording and not the new wording', () => {
  for (const old of [
    'Do not open `index.html` by double-clicking. Browsers block the app\'s modules on `file://` pages.',
    'Do not open `index.html` directly through `file://`: ES modules and JSON requests need the local server.',
    '| Nothing works after double-clicking `index.html` | Browsers block the app\'s modules on `file://`. |',
    'HTML/JavaScript PWA with a loopback Node.js server, no build step',
    'Finally, the local server is required because browsers block ES modules on `file://` pages.'
  ]) assert.ok(FILE_MODE_DENIALS.some(pattern => pattern.test(old)), old);
  for (const current of [
    '1. **Unzip the ZIP and double-click `index.html`.**',
    '| AI note: Groq, Mistral or Ollama need the local server | Choose Gemini or OpenRouter |',
    'The pre-release builds of 1.2.0 loaded ES modules (`type="module"`), which browsers block on `file://`, so no button reacted.',
    'JavaScript is required; Node.js 22+ is needed only for the optional local server.'
  ]) assert.ok(!FILE_MODE_DENIALS.some(pattern => pattern.test(current)), current);
});

test('documentation does not say that the applications fail to open from file://', async () => {
  const problems = [];
  for (const file of await fileModeDocs()) {
    linesWithScope(await read(file)).forEach(({ line, inAllowedSection }, index) => {
      if (inAllowedSection) return;
      for (const pattern of FILE_MODE_DENIALS) if (pattern.test(line)) problems.push(`${file}:${index + 1}: ${pattern}`);
    });
  }
  assert.deepEqual(problems, [], 'Both applications run by double-click (file://); the local server is optional');
});

test('README and INSTALL give the double-click as the first instruction and Node.js as optional', async () => {
  const first = /Unzip the ZIP and double-click `index\.html`/;
  for (const app of ['epub-creator', 'ebook-reader']) {
    for (const name of ['README.md', 'INSTALL.md']) {
      const file = `${app}/${name}`;
      const text = await read(file);
      const at = text.search(first);
      assert.ok(at >= 0, `${file}: "Unzip the ZIP and double-click \`index.html\`"`);
      // No instruction to start the launcher or to install Node.js may come before the double-click.
      for (const later of [/start-windows\.cmd/, /\bInstall \*\*Node\.js/]) {
        const other = text.search(later);
        assert.ok(other === -1 || other > at, `${file}: double-click instruction must come before ${later}`);
      }
      assert.match(text, /\boptional\b[^\n]{0,120}\b(?:local server|start-windows\.cmd)/i, `${file}: local server described as optional`);
      assert.match(text, /\| Feature \| Double-click `index\.html`/, `${file}: table of what works by double-click`);
    }
    const zenodo = JSON.parse(await read(`${app}/.zenodo.json`)).description;
    assert.match(zenodo, /double-clicking index\.html \(file:\/\/\)/, `${app}/.zenodo.json: double-click start`);
    assert.match(zenodo, /optional loopback Node\.js server/, `${app}/.zenodo.json: server optional`);
    assert.match(await read(`${app}/CITATION.cff`), /double-clicking index\.html/, `${app}/CITATION.cff: double-click start`);
  }
});

test('the documented file:// limits match the code', async () => {
  const fileMode = await read('shared/file-mode.js');
  const wizard = await read('shared/provider-wizard.js');
  const keys = await read('shared/key-storage.js');
  const providers = await read('shared/ai-providers.js');
  assert.match(fileMode, /protocol === 'file:'/, 'FILE_MODE detection');
  for (const id of ['install', 'proxy', 'ollama', 'keys']) assert.match(fileMode, new RegExp(`\\b${id}: \\{\\s*en:[^}]+el:`), `bilingual ${id} message`);
  assert.match(providers, /FILE_MODE && \(provider === 'ollama' \|\| providerConfig\(provider\)\.browserCors === 'no'\)/, 'Ollama and no-CORS providers refused on file://');
  assert.match(wizard, /FILE_MODE\) \{ remember\.disabled = true/, 'Remember disabled on file://');
  assert.match(keys, /if \(FILE_MODE\) remember = false/, 'keys never persisted on file://');
  const config = JSON.parse(await read('shared/providers.config.json'));
  const blocked = Object.entries(config.providers).filter(([, p]) => p.browserCors === 'no').map(([id]) => id).sort();
  assert.deepEqual(blocked, ['groq', 'mistral'], 'docs name Groq and Mistral as the proxy-only providers');
  for (const app of ['epub-creator', 'ebook-reader']) {
    const readme = await read(`${app}/README.md`);
    assert.match(readme, /only \*\*Google Gemini\*\* and \*\*OpenRouter\*\* can be used/, `${app}/README.md: providers usable on file://`);
    assert.match(readme, /\*\*Remember\*\* is switched off/, `${app}/README.md: Remember disabled on file://`);
  }
});

test('Reader documentation describes the Beginner guide fix that the code implements', async () => {
  const ui = await read('ebook-reader/reader-ui.js');
  assert.match(ui, /els\.input\.files\?\.length\)\{markGuideSeen\(\);[^}]*guideModal\.close/, 'guide closes and is marked seen when a file is chosen');
  assert.match(ui, /guideModal\.result\.then\(markGuideSeen\)/, 'every close of the guide marks it seen');
  assert.match(await read('ebook-reader/README.md'), /guide closes as soon as you choose a file/i);
  assert.match(await read('ebook-reader/CHANGELOG.md'), /Beginner guide\*\* closes as soon as a file is chosen/);
});

test('Gemini and OpenRouter on file:// are documented as allowed but not verified with live calls', async () => {
  for (const app of ['epub-creator', 'ebook-reader']) {
    for (const name of ['README.md', 'INSTALL.md']) {
      const file = `${app}/${name}`;
      const row = (await read(file)).split(/\r?\n/).find(line => /^\| AI with \*{0,2}Google Gemini/.test(line));
      assert.ok(row, `${file}: Gemini/OpenRouter row in the double-click table`);
      assert.match(row, /not covered by the automated tests/i, `${file}: live calls not claimed as tested`);
      const doubleClickCell = row.split('|')[2].trim();
      assert.doesNotMatch(doubleClickCell, /^Yes\b/, `${file}: no unqualified "Yes" for live AI calls in double-click mode`);
    }
    for (const name of ['README.md', 'INSTALL.md']) {
      const text = await read(`${app}/${name}`);
      for (const row of text.split(/\r?\n/).filter(line => /^\| (?:AI with \*{0,2}(?:Groq|local)|\*{0,2}Remember|\*{0,2}Install)/i.test(line))) {
        assert.match(row, /\*Why:\*/, `${app}/${name}: reason given for "${row.slice(0, 40)}"`);
      }
    }
    const zenodo = JSON.parse(await read(`${app}/.zenodo.json`)).description;
    assert.match(zenodo, /tested with mocked responses only/, `${app}/.zenodo.json: live AI calls not claimed`);
    assert.match(await read(`${app}/MANUAL_TEST_CHECKLIST.md`), /\*\*Google Gemini\*\* with your own key/, `${app}: manual live Gemini check`);
  }
});

test('browser coverage of the file:// checks matches the test runners', async () => {
  const firefoxRunner = await read('tools/test-file-firefox.mjs');
  assert.match(firefoxRunner, /--headless/, 'Firefox runner is headless');
  assert.match(firefoxRunner, /EPUB Creator in Firefox/, 'Firefox runner covers the Creator');
  for (const app of ['epub-creator', 'ebook-reader']) {
    for (const name of ['CHANGELOG.md', 'README.md', 'INSTALL.md', 'MANUAL_TEST_CHECKLIST.md']) {
      const text = await read(`${app}/${name}`);
      assert.doesNotMatch(text, /Firefox has not yet been checked automatically|test:file` in headless Chrome\/Edge only\)/, `${app}/${name}: outdated Firefox statement`);
    }
    assert.match(await read(`${app}/INSTALL.md`), /in Firefox \(WebDriver BiDi\)/, `${app}/INSTALL.md: Firefox checks named`);
  }
});

test('double-click checklist rows are marked NOT RUN instead of being left empty', async () => {
  for (const app of ['epub-creator', 'ebook-reader']) {
    const text = await read(`${app}/MANUAL_TEST_CHECKLIST.md`);
    const section = text.slice(text.indexOf('## A0.'), text.indexOf('## A.'));
    const rows = section.split(/\r?\n/).filter(line => /^\| F\d+ \|/.test(line));
    assert.ok(rows.length >= 10, `${app}: A0 rows`);
    for (const row of rows) {
      const browsers = row.split('|').slice(-4, -1).map(cell => cell.trim());
      assert.ok(browsers.every(cell => cell.length > 0), `${app}: empty browser cell in ${row.slice(0, 12)}`);
    }
  }
});

test('generated file:// bundles keep the licence notices of the bundled code', async () => {
  for (const app of ['epub-creator', 'ebook-reader']) {
    assert.match(await read(`${app}/app.bundle.js`), /\/\*! @license DOMPurify 3\.5\.1 \| \(c\) Cure53/, `${app}/app.bundle.js: DOMPurify licence banner`);
    assert.match(await read(`${app}/THIRD_PARTY_LICENSES.md`), /app\.bundle\.js/, `${app}: generated bundle listed`);
  }
  for (const file of ['ebook-reader/vendor/pdf.classic.js', 'ebook-reader/vendor/pdf.worker.classic.js']) {
    const head = (await read(file)).slice(0, 2000);
    assert.match(head, /Apache License/, `${file}: PDF.js Apache-2.0 header`);
  }
});

test('npm run package refuses to ship test-count placeholders', async () => {
  const { COUNT_PLACEHOLDER, findCountPlaceholders } = await import('../../tools/package-release.mjs');
  for (const text of ['**[N]** passing', '[F] failures', '[M] passing DOM tests']) assert.match(text, COUNT_PLACEHOLDER, text);
  for (const text of ['[n] beginners', '[51] issues', '**[square brackets]**', '154 passed']) assert.doesNotMatch(text, COUNT_PLACEHOLDER, text);
  const os = await import('node:os');
  const path = await import('node:path');
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'edu-placeholders-'));
  try {
    await fs.mkdir(path.join(root, 'article-support'));
    await fs.writeFile(path.join(root, 'RELEASE_VALIDATION.md'), '154 passed, 0 failed\n');
    await fs.writeFile(path.join(root, 'article-support', 'a.md'), 'ok\n**[N]** tests\n');
    assert.deepEqual(await findCountPlaceholders(root), ['article-support/a.md:2']);
    await fs.writeFile(path.join(root, 'article-support', 'a.md'), 'ok\n171 tests\n');
    assert.deepEqual(await findCountPlaceholders(root), []);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('machine-readable release metadata contains no DOI placeholders', async () => {
  for (const app of ['epub-creator', 'ebook-reader', 'sp-hybridization']) {
    const metadata = (await read(`${app}/.zenodo.json`)) + (await read(`${app}/CITATION.cff`));
    assert.doesNotMatch(metadata, /TO BE ASSIGNED|TO-BE-ASSIGNED|10\.5281\/zenodo\.X|XXXXXXX/i, app);
    const zenodo = JSON.parse(await read(`${app}/.zenodo.json`));
    for (const item of zenodo.related_identifiers || []) {
      if (item.scheme === 'doi') assert.match(item.identifier, /^10\.\d{4,9}\/\S+$/, `${app}: real DOI only`);
    }
  }
});
