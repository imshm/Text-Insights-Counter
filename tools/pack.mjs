// Makes the file for the Chrome Web Store: everything in the folder extension, and nothing else.
//   pnpm zip   →   dist/text-insights-counter-<version>.zip
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const { version } = JSON.parse(readFileSync(path.join(root, 'extension/manifest.json'), 'utf8'));
const dist = path.join(root, 'dist');
const zip = path.join(dist, `text-insights-counter-${version}.zip`);

// The files of older versions stay, in case one of them has to be uploaded again.
mkdirSync(dist, { recursive: true });
rmSync(path.join(dist, 'unpacked'), { recursive: true, force: true });
rmSync(zip, { force: true });
cpSync(path.join(root, 'extension'), path.join(dist, 'unpacked'), { recursive: true, filter: (file) => path.basename(file) !== '.DS_Store' });
// -X leaves out what only a Mac wants to know about the files
execFileSync('zip', ['-r', '-X', '-9', '-q', zip, '.'], { cwd: path.join(dist, 'unpacked') });
console.log(execFileSync('unzip', ['-l', zip], { encoding: 'utf8' }));
console.log(zip);
