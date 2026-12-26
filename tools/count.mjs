// Counts a text with every version people can have, to check a report about a wrong number.
//   pnpm count < file.txt
//   pnpm count 'Prof. Dr. h.c. Meier kommt.'     single quotes, or the shell changes $5 and `
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { countText } from '../extension/lib/counting.js';

const text = process.argv.slice(2).join(' ') || readFileSync(0, 'utf8').replace(/\n$/, '');
const git = (...args) => execFileSync('git', args, { cwd: path.join(import.meta.dirname, '..'), encoding: 'utf8' });

/** Version 1.1.0 had no file of its own for this. */
const first = (all) => ({
  characters: all.length,
  words: all.trim() ? all.trim().split(/\s+/).length : 0,
  sentences: all.trim() ? all.trim().split(/[.!?…]+(?=\s+|$)/).filter((one) => one.trim()).length : 0,
  paragraphs: all.trim() ? all.trim().split(/\n+/).filter((one) => one.trim()).length : 0,
  whitespace: all.length - all.replace(/\s/g, '').length,
});

const versions = { '1.1.0': first(text) };
const folder = mkdtempSync(path.join(os.tmpdir(), 'text-insights-count-'));
try {
  writeFileSync(path.join(folder, 'package.json'), '{ "type": "module" }');
  for (const tag of git('tag', '--list', 'v*', '--sort=version:refname').trim().split('\n').filter(Boolean)) {
    const lib = path.join(folder, tag);
    mkdirSync(lib);
    for (const file of git('ls-tree', '--name-only', tag, 'extension/lib/').trim().split('\n')) writeFileSync(path.join(lib, path.basename(file)), git('show', `${tag}:${file}`));
    versions[tag.slice(1)] = (await import(pathToFileURL(path.join(lib, 'counting.js')).href)).countText(text);
  }
} finally {
  rmSync(folder, { recursive: true });
}
versions['this folder'] = countText(text);
console.log(`The text as it came in: ${JSON.stringify(text)}`);
console.table(versions, ['characters', 'words', 'sentences', 'paragraphs', 'whitespace', 'charactersNoSpaces']);
