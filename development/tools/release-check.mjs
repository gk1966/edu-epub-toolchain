import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';

export const releases = [
  { dir: 'epub-creator', version: '0.6.0', license: 'MIT' },
  { dir: 'ebook-reader', version: '1.2.0', license: 'MIT' },
  { dir: 'sp-hybridization', version: '1.1.0', license: 'CC-BY-NC-4.0' }
];
export async function checkRelease(root = '.') {
  const checked = [];
  for (const { dir, version, license } of releases) {
    const read = file => fs.readFile(`${root}/${dir}/${file}`, 'utf8');
    const pkg = JSON.parse(await read('package.json'));
    const zenodo = JSON.parse(await read('.zenodo.json'));
    const cff = await read('CITATION.cff');
    const log = await read('CHANGELOG.md');
    const html = await read('index.html');
    const fail = text => { throw new Error(`${dir}: ${text}`); };
    if (pkg.version !== version || zenodo.version !== version || !cff.includes(`version: "${version}"`) || !log.includes(`## [${version}]`) || !html.includes(version)) fail('Version mismatch');
    if (pkg.license?.toLowerCase() !== license.toLowerCase() || zenodo.license?.toLowerCase() !== license.toLowerCase() || !new RegExp(`^license: ${license}$`, 'mi').test(cff)) fail('Licence mismatch');
    if (/TO BE ASSIGNED|TO-BE-ASSIGNED|<S\d|NNNNNN/i.test(cff + JSON.stringify(zenodo))) fail('Placeholder in release metadata');
    for (const item of zenodo.related_identifiers || []) {
      if (item.scheme === 'doi' && !/^10\.\d{4,9}\/\S+$/.test(item.identifier)) fail('Invalid related DOI');
      if (item.scheme === 'url' && !/^https:\/\//.test(item.identifier)) fail('Invalid related URL');
    }
    for (const file of ['README.md', 'ACCESSIBILITY.md', 'PRIVACY.md', 'AI_DISCLAIMER.md', 'LEGAL_NOTE.md', 'THIRD_PARTY_LICENSES.md', 'LICENSE']) await read(file);
    if (dir !== 'sp-hybridization') {
      const manifest = JSON.parse(await read('manifest.webmanifest'));
      if (manifest.version !== version) fail('Manifest version mismatch');
      const en = JSON.parse(await read('i18n/en.json'));
      const el = JSON.parse(await read('i18n/el.json'));
      const dom = new JSDOM(html);
      for (const node of dom.window.document.querySelectorAll('[data-i18n],[data-i18n-aria],[data-i18n-title],[data-i18n-placeholder]')) {
        for (const attribute of node.attributes) if (attribute.name.startsWith('data-i18n') && (!en[attribute.value] || !el[attribute.value])) fail('Untranslated HTML binding: ' + attribute.value);
      }
      dom.window.close();
      for (const base of ['i18n', 'shared/i18n']) {
        const english = JSON.parse(await read(`${base}/en.json`));
        const greek = JSON.parse(await read(`${base}/el.json`));
        if (JSON.stringify(Object.keys(english).sort()) !== JSON.stringify(Object.keys(greek).sort())) fail('Translation key mismatch: ' + base);
        for (const key of Object.keys(english)) {
          if (typeof english[key] !== 'string' || typeof greek[key] !== 'string' || !english[key].trim() || !greek[key].trim()) fail('Empty translation: ' + key);
          const tokens = value => JSON.stringify((value.match(/\{\w+\}/g) || []).sort());
          if (tokens(english[key]) !== tokens(greek[key])) fail('Interpolation mismatch: ' + key);
        }
      }
    }
    checked.push({ dir, version, license, metadata: 'passed', i18n: dir === 'sp-hybridization' ? 'viewer/quiz checked by EPUB tests' : 'passed' });
  }
  const publication = await fs.readFile(`${root}/sp-hybridization/dist/demo-sp-hybridization-v1.1.0.epub`);
  const readerSample = await fs.readFile(`${root}/ebook-reader/demo-sp-hybridization-v1.1.0.epub`);
  if (!publication.equals(readerSample)) throw new Error('Reader sample differs from the publication EPUB');
  return checked;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(await checkRelease(), null, 2));
