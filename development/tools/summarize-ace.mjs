import fs from 'node:fs/promises';
import crypto from 'node:crypto';

const [reportFile, epubFile, output] = process.argv.slice(2);
if (!reportFile || !epubFile || !output) throw new Error('Usage: node tools/summarize-ace.mjs report.json book.epub summary.json');
const raw = await fs.readFile(reportFile);
const report = JSON.parse(raw);
const subjects = report.assertions;
if (!Array.isArray(subjects) || !subjects.length) throw new Error('Missing Ace subject assertions');
const issues = subjects.flatMap(subject => (subject.assertions || []).map(assertion => ({
  subject: subject['earl:testSubject']?.url,
  outcome: assertion['earl:result']?.['earl:outcome'],
  rule: assertion['earl:test']?.['dct:title'],
  impact: assertion['earl:test']?.['earl:impact'],
  description: assertion['earl:result']?.['dct:description']
})));
const count = outcome => subjects.filter(subject => subject['earl:result']?.['earl:outcome'] === outcome).length;
const summary = {
  tool: 'Ace by DAISY', version: report['earl:assertedBy']['doap:release']['doap:revision'],
  validationDate: '2026-12-05', outcome: report['earl:result']['earl:outcome'],
  epubSha256: crypto.createHash('sha256').update(await fs.readFile(epubFile)).digest('hex'),
  rawReportSha256: crypto.createHash('sha256').update(raw).digest('hex'),
  subjectAssertions: { total: subjects.length, passed: count('pass'), failed: count('fail') },
  xhtmlDocumentsChecked: subjects.filter(subject => subject['earl:testSubject']?.url?.endsWith('.xhtml') && subject['earl:result']?.['earl:outcome'] === 'pass').length,
  violations: issues.filter(issue => issue.outcome === 'fail'),
  limitation: 'Ace omits the four text/html viewer documents from its parsed reading order. The independent EPUB tests compare all primary spine targets with the TOC and NCX. This is a failing Ace run, not a conformance claim.'
};
await fs.writeFile(output, JSON.stringify(summary, null, 2) + '\n');
console.log(JSON.stringify(summary, null, 2));
