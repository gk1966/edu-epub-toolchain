import fs from 'node:fs/promises';
import path from 'node:path';
async function load(dir) {
  for(const entry of await fs.readdir(dir,{withFileTypes:true})) {
    const file=path.join(dir,entry.name);
    if(entry.isDirectory())await load(file);
    else if(entry.name.endsWith('.test.mjs'))await import(new URL('../'+file.replaceAll('\\','/'),import.meta.url));
  }
}
await load('tests');
