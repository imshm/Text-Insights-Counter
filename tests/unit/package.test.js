// What the Chrome Web Store and the promise "your text stays on your device" ask of the files.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const dir = path.join(import.meta.dirname, '../../extension');
const read = (file) => readFileSync(path.join(dir, file), 'utf8');
const manifest = JSON.parse(read('manifest.json'));
const files = readdirSync(dir, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)));
const code = files.filter((file) => /\.(js|html|css)$/.test(file));

test('the version is newer than 1.1.0 and the same everywhere', () => {
  assert.equal(manifest.version, JSON.parse(read('../package.json')).version);
  assert.ok(Number(manifest.version.split('.')[0]) >= 2);
});

test('name and summary come in every language, English is the fallback', () => {
  assert.equal(manifest.default_locale, 'en');
  const messages = JSON.parse(read('_locales/en/messages.json'));
  for (const [, key] of JSON.stringify(manifest).matchAll(/__MSG_(\w+)__/g)) assert.ok(messages[key]?.message, key);
});

test('only the permissions that are explained on the privacy page', () => {
  assert.deepEqual(manifest.permissions, ['activeTab', 'contextMenus', 'scripting', 'storage']);
  for (const permission of manifest.permissions) assert.match(read('privacy.html'), new RegExp(permission));
  for (const key of ['host_permissions', 'optional_permissions', 'optional_host_permissions', 'content_scripts', 'web_accessible_resources', 'externally_connectable']) assert.equal(manifest[key], undefined, key);
});

test('the pages may not contact anything', () => {
  const rules = manifest.content_security_policy.extension_pages;
  assert.match(rules, /default-src 'none'/);
  assert.match(rules, /connect-src 'none'/);
  assert.doesNotMatch(rules, /https?:|\*|unsafe/);
});

test('the only addresses in the code are links for people', () => {
  const allowed = ['https://chromewebstore.google.com/detail/text-insights-counter/dbpnejmepldfddchgegioimjphpiipho/reviews', 'https://microsoftedge.microsoft.com/addons/detail/${chrome.runtime.id}', 'https://textinsights.imshyam.in', 'https://textinsights.imshyam.in/privacy', 'https://textinsights.imshyam.in/privacy/edge', 'http://www.w3.org/2000/svg', 'https://fontawesome.com,', 'https://fontawesome.com/license/free'];
  for (const file of code) for (const [address] of read(file).matchAll(/https?:\/\/[^\s"'`)]+/g)) assert.ok(allowed.includes(address), `${file}: ${address}`);
});

test('text never goes into a page as HTML', () => {
  for (const file of code) assert.doesNotMatch(read(file), /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function/, file);
});

test('every file that is named exists, and every file is used', () => {
  const all = code.concat('manifest.json').map(read).join('\n');
  const byLanguage = (file) => /^(?:texts|_locales)\//.test(file); // loaded by their language, tests/unit/languages.test.js looks at them
  const named = new Set([...all.matchAll(/["'(]\.?\/?([\w./-]+\.(?:js|css|html|png|woff2))["')]/g)].map(([, file]) => file));
  for (const file of named) assert.ok([file, `lib/${file}`, file.replace(/^\.\.\//, '')].some((place) => existsSync(path.join(dir, place))), `${file} is missing`);
  for (const file of files) if (!['manifest.json', 'fonts/LICENSE.txt'].includes(file) && !byLanguage(file)) assert.ok([...named].some((name) => file.endsWith(name)), `${file} is not used`);
});

test('the private notes stay out of the public repository', () => {
  const ignored = read('../.gitignore').split('\n');
  for (const file of ['CLAUDE.local.md', '.claude/settings.local.json']) assert.ok(ignored.includes(file), file);
});
