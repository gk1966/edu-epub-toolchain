import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

// WCAG 2.x relative luminance and contrast ratio.
function luminance(hex) {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? [...value].map(c => c + c).join('') : value;
  const [r, g, b] = [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16) / 255).map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }
const css = await fs.readFile('shared/a11y-settings.css', 'utf8');
// `declaration` is the literal text before the colour, e.g. 'color:' or 'outline:3px solid '.
// The look-behind stops 'color:' from matching inside 'background-color:' or 'outline-color:'.
function colorIn(selectorPattern, declaration) {
  const escaped = declaration.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp('(?<![-\\w])' + escaped + '\\s*(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3})(?![0-9a-fA-F])');
  const rule = css.split('\n').find(line => selectorPattern.test(line) && pattern.test(line));
  assert.ok(rule, `rule for ${selectorPattern} with ${declaration}`);
  return rule.match(pattern)[1];
}
const LIGHT_BG = '#ffffff'; const DARK_BG = '#17211f'; const CONTRAST_BG = '#000000';

test('contrast formula sanity check', () => {
  assert.equal(Math.round(contrast('#000000', '#ffffff')), 21);
  assert.ok(Math.abs(contrast('#767676', '#ffffff') - 4.54) < 0.01);
});
test('light theme: focus ring ≥ 3:1 (1.4.11) and dialog errors ≥ 4.5:1 (1.4.3)', () => {
  assert.ok(contrast(colorIn(/^:focus-visible\{outline:3px solid/, 'outline:3px solid '), LIGHT_BG) >= 3);
  assert.ok(contrast(colorIn(/^\.edu-dialog \[role=alert\]/, 'color:'), LIGHT_BG) >= 4.5);
});
test('dark theme: explicit focus and error colours meet WCAG 2.2 AA on the dark background', () => {
  assert.match(css, new RegExp(`\\[data-theme=dark\\][^\\n]*background:${DARK_BG}`));
  const focus = colorIn(/^\[data-theme=dark\] :focus-visible/, 'outline-color:');
  const error = colorIn(/^\[data-theme=dark\] \.edu-dialog \[role=alert\]/, 'color:');
  assert.ok(contrast(focus, DARK_BG) >= 3, `focus ${focus}: ${contrast(focus, DARK_BG).toFixed(2)}`);
  assert.ok(contrast(error, DARK_BG) >= 4.5, `error ${error}: ${contrast(error, DARK_BG).toFixed(2)}`);
  // Regression: the old light-theme colours fail on the dark background.
  assert.ok(contrast('#005fcc', DARK_BG) < 3); assert.ok(contrast('#a11616', DARK_BG) < 4.5);
});
test('high contrast: TTS highlight stays visible and readable; errors readable', () => {
  const highlightBg = colorIn(/^\[data-theme=contrast\] \.edu-highlight/, 'background-color:');
  const highlightFg = colorIn(/^\[data-theme=contrast\] \.edu-highlight/, 'color:');
  assert.notEqual(highlightBg.toLowerCase(), CONTRAST_BG, 'highlight differs from the black page background');
  assert.ok(contrast(highlightBg, highlightFg) >= 7);
  assert.ok(contrast(colorIn(/^\[data-theme=contrast\] \.edu-dialog \[role=alert\]/, 'color:'), CONTRAST_BG) >= 4.5);
  assert.ok(contrast('#fff28a', '#111111') >= 7, 'default highlight');
});
test('reduced motion stops animation without breaking transform-based layout', () => {
  const rule = css.split('\n').find(line => line.startsWith('[data-reduced-motion=true]'));
  assert.match(rule, /animation:none!important/); assert.match(rule, /transition:none!important/);
  assert.doesNotMatch(rule, /transform:none/);
});
