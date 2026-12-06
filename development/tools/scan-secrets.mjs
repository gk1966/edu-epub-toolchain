import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import JSZip from 'jszip';

// Print locations and rule names only. Never include a matched credential in a report.
const rules = [
  ['Google API key', /\bAIza[0-9A-Za-z_-]{35}\b/g],
  ['Groq API key', /\bgsk_[0-9A-Za-z_-]{20,}\b/g],
  ['OpenRouter API key', /\bsk-or-v1-[0-9A-Za-z_-]{32,}\b/g],
  ['Secret API token', /\bsk-(?:proj-|svcacct-)?[0-9A-Za-z_-]{20,}\b/g],
  ['GitHub token', /\b(?:gh[pousr]_[0-9A-Za-z]{30,}|github_pat_[0-9A-Za-z_]{40,})\b/g],
  ['AWS access key', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g],
  ['Private key', /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/g],
  ['Assigned credential', /\b(?:api[_-]?key|access[_-]?token|client[_-]?secret)\s*[=:]\s*["'][A-Za-z0-9_+\/-]{24,}["']/gi]
];
const excluded = new Set(['node_modules', '.git', '.npm-cache', '.release-check']);
export function scanText(text, file = '<text>') {
  const findings = [];
  for (const [rule, expression] of rules) {
    expression.lastIndex = 0;
    for (const match of text.matchAll(expression)) {
      findings.push({ file, rule, line: text.slice(0, match.index).split('\n').length });
    }
  }
  return findings;
}
export async function scanBuffer(bytes, name, result = { files: 0, archives: 0, findings: [] }, depth = 0) {
  if (/\.(?:zip|epub)$/i.test(name)) {
    if (depth >= 4) throw new Error('Archive nesting limit exceeded: ' + name);
    result.archives++;
    const zip = await JSZip.loadAsync(bytes, { checkCRC32: true });
    let expanded = 0;
    for (const entry of Object.values(zip.files).filter(f => !f.dir)) {
      const buffer = await entry.async('nodebuffer');
      expanded += buffer.length;
      if (expanded > 512 * 1024 * 1024) throw new Error('Archive expansion limit exceeded: ' + name);
      await scanBuffer(buffer, name + '!' + entry.name, result, depth + 1);
    }
  } else {
    result.files++;
    result.findings.push(...scanText(bytes.toString('utf8'), name));
  }
  return result;
}
export async function scanWorkspace(root = '.') {
  const result = { files: 0, archives: 0, findings: [] };
  async function visit(dir) {
    for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
      if (excluded.has(entry.name)) continue;
      const file = path.join(dir, entry.name);
      if (entry.isSymbolicLink()) throw new Error('Symlink excluded from release scan: ' + file);
      if (entry.isDirectory()) await visit(file);
      else if (entry.isFile()) await scanBuffer(await fs.readFile(file), path.relative(root, file).replaceAll('\\', '/'), result);
    }
  }
  await visit(root);
  return result;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await scanWorkspace();
  console.log(JSON.stringify(result, null, 2));
  if (result.findings.length) process.exitCode = 1;
}
