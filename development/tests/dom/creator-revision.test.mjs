import test from 'node:test';
import assert from 'node:assert/strict';
import axe from 'axe-core';
import { creatorEnvironment, tick } from '../helpers/environment.mjs';

async function check(w) {
  w.eval(axe.source);
  const result = await w.axe.run(w.document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, rules: { 'color-contrast': { enabled: false } } });
  assert.equal(result.violations.length, 0, JSON.stringify(result.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }))));
}
const metaValues = (opf, property) => [...opf.matchAll(new RegExp(`<meta property="schema:${property}">([^<]*)</meta>`, 'g'))].map(m => m[1]);

test('EPUB a11y metadata: TOC/reading order, honest structuralNavigation, separate sufficient sets, explicit absent hazards, no reserved prefix', async () => {
  const ctx = await creatorEnvironment(); const { api } = ctx;
  try {
    api.state.meta.creator = 'Author';
    let opf = api.packageOpf([], 'test');
    assert.doesNotMatch(opf, /prefix="schema:/, 'schema: is a reserved prefix in EPUB 3.3');
    assert.deepEqual(metaValues(opf, 'accessibilityFeature').filter(f => f !== 'alternativeText').sort(), ['readingOrder', 'structuralNavigation', 'tableOfContents']);
    assert.deepEqual(metaValues(opf, 'accessibilityHazard'), ['unknown']);

    api.state.chapters[1].content = '<p>No heading here</p>';
    opf = api.packageOpf([], 'test');
    assert.ok(!metaValues(opf, 'accessibilityFeature').includes('structuralNavigation'), 'no headings → no structuralNavigation claim');
    assert.ok(metaValues(opf, 'accessibilityFeature').includes('tableOfContents'));

    api.state.chapters[0].content = '<h1>Pictures</h1><img src="data:image/png;base64,AAAA" alt="A labelled diagram">';
    api.state.meta.a11y = { summary: 'Summary', hazard: 'flashing', sufficient: true, attested: false };
    opf = api.packageOpf([], 'test');
    assert.deepEqual(metaValues(opf, 'accessModeSufficient'), ['textual', 'textual,visual'], 'each sufficient set is its own entry');
    assert.deepEqual(metaValues(opf, 'accessibilityHazard'), ['flashing', 'noMotionSimulationHazard', 'noSoundHazard']);

    api.state.meta.a11y.sufficient = false; api.state.meta.a11y.hazard = 'motion-sound';
    opf = api.packageOpf([], 'test');
    assert.deepEqual(metaValues(opf, 'accessModeSufficient'), ['textual,visual']);
    assert.deepEqual(metaValues(opf, 'accessibilityHazard'), ['noFlashingHazard', 'motionSimulation', 'sound']);

    api.state.meta.a11y.hazard = 'none';
    assert.deepEqual(metaValues(api.packageOpf([], 'test'), 'accessibilityHazard'), ['none']);
  } finally { ctx.close(); }
});

test('asset list: two real, named buttons per file and no focusable container (4.1.2)', async () => {
  const ctx = await creatorEnvironment(); const { api, w } = ctx;
  try {
    api.state.assets.push({ id: 'a1', name: 'diagram.png', safeName: 'diagram.png', path: 'images/diagram.png', type: 'image/png', dataUrl: 'data:image/png;base64,AAAA' });
    api.renderAssets();
    const item = api.els.assetList.querySelector('.asset-item');
    assert.equal(item.hasAttribute('tabindex'), false);
    const buttons = [...item.querySelectorAll('button')];
    assert.equal(buttons.length, 2);
    // Insert button: name from content (hidden action prefix + visible file name).
    assert.match(buttons[0].textContent, /^Insert asset: diagram\.png/);
    assert.equal(buttons[0].hasAttribute('aria-label'), false);
    assert.match(buttons[1].getAttribute('aria-label'), /^Delete asset: diagram\.png$/);
    await check(w);
  } finally { ctx.close(); }
});

test('tools navigation has its own translated label', async () => {
  const ctx = await creatorEnvironment(); const { api } = ctx;
  try {
    const nav = document.querySelector('nav.edu-actions');
    assert.equal(nav.getAttribute('aria-label'), 'Creator tools');
    api.state.uiLanguage = 'el'; api.applyLanguage();
    assert.equal(nav.getAttribute('aria-label'), 'Εργαλεία δημιουργού');
    assert.notEqual(nav.getAttribute('aria-label'), document.querySelector('nav.edu-actions button').textContent);
  } finally { ctx.close(); }
});

test('beginner guide: Enter in a text field moves to the next step', async () => {
  const ctx = await creatorEnvironment(); const { api, w } = ctx;
  try {
    api.state.meta.creator = 'Author'; api.els.bookCreator.value = 'Author';
    document.querySelector('nav.edu-actions button').click();
    const dialog = document.querySelector('.edu-dialog');
    const firstHeading = dialog.querySelector('h3').textContent;
    const input = dialog.querySelector('input[type=text]');
    input.focus();
    input.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await tick(); await tick();
    assert.notEqual(dialog.querySelector('h3').textContent, firstHeading, 'advanced to step 2');
    assert.match(dialog.querySelector('[role=status]').textContent, /2/);
  } finally { ctx.close(); }
});

test('beginner guide: the AI alt-text button keeps the guide open on the Images step', async () => {
  const ctx = await creatorEnvironment(); const { api } = ctx;
  try {
    api.state.meta.creator = 'Author'; api.els.bookCreator.value = 'Author';
    api.state.chapters[0].content = '<h1>T</h1><img src="data:image/png;base64,AAAA" alt="">';
    document.querySelector('nav.edu-actions button').click();
    const guide = document.querySelector('.edu-dialog');
    for (let i = 0; i < 2; i++) { guide.querySelector('.edu-actions button:last-child').click(); await tick(); await tick(); }
    const imagesHeading = guide.querySelector('h3').textContent;
    assert.ok(guide.querySelector('fieldset'), 'on the Images step');
    guide.querySelector('fieldset button').click(); await tick();
    const dialogs = document.querySelectorAll('.edu-dialog');
    assert.equal(dialogs.length, 2, 'AI (or AI setup) dialog opens on top of the guide');
    assert.ok(guide.isConnected, 'guide was not closed');
    dialogs[1].querySelector('.edu-actions button').click(); await tick(); await tick();
    assert.equal(document.querySelectorAll('.edu-dialog').length, 1);
    assert.equal(guide.querySelector('h3').textContent, imagesHeading, 'still on the Images step');
    assert.equal(document.activeElement, guide.querySelector('h3'));
  } finally { ctx.close(); }
});

test('autosave shows saveFailed status when browser storage quota is exceeded', async () => {
  const ctx = await creatorEnvironment(); const { api, w } = ctx;
  try {
    const proto = Object.getPrototypeOf(w.localStorage);
    const originalSetItem = proto.setItem;
    proto.setItem = function () { throw new w.DOMException('Storage quota exceeded', 'QuotaExceededError'); };
    try {
      api.saveLocal();
      assert.equal(api.els.statusMessage.textContent, 'Automatic saving failed. Save JSON now to avoid losing work.');
    } finally {
      proto.setItem = originalSetItem;
    }
  } finally { ctx.close(); }
});
