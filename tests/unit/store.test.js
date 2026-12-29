// The texts and pictures for the two stores. Both get the same description, so nothing in it may name a browser: Microsoft does not allow another one than its own.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { LANGUAGES } from '../../extension/lib/languages.js';

const root = path.join(import.meta.dirname, '../..');
const read = (file) => readFileSync(path.join(root, file), 'utf8');
const [listing, languages, edge] = ['listing', 'languages', 'edge'].map((name) => read(`store/${name}.md`));
/** The stores want a region for Portuguese. */
const CODE = { pt: 'pt_BR' };

/** The part of a file for one language. Its title ends with the code: ## German (de) */
const partOf = (file, language) => file.split(/^## /m).find((part) => part.split('\n')[0].endsWith(`(${CODE[language] ?? language})`)) ?? '';
/** The first grey block behind these words. */
const block = (file, words = '') => file.slice(file.indexOf(words)).match(/```text\n([\s\S]*?)\n```/)?.[1];
const descriptionOf = (language) => (language === 'en' ? block(listing, '**Description**') : block(partOf(languages, language)));
/** Width and height stand at the beginning of a PNG file. */
const sizeOf = (file) => { const data = readFileSync(path.join(root, 'store', file)); return [data.readUInt32BE(16), data.readUInt32BE(20)].join(' x '); };
/** What a text looks like without its words: empty lines, points and headlines. */
const shape = (text) => text.split('\n').map((line) => (line === '' ? '' : line.startsWith('• ') ? 'point' : /^https?:|@/.test(line) ? line : 'text'));

for (const language of Object.keys(LANGUAGES)) {
  describe(`the stores in ${language}`, () => {
    test('the description names no browser, is long enough for Microsoft and built like the English one', () => {
      const text = descriptionOf(language);
      assert.doesNotMatch(text, /chrome|google|edge|firefox|safari/i);
      assert.doesNotMatch(text, /[—–]/);
      assert.ok(text.length >= 250 && text.length <= 10_000, `${text.length} letters`);
      assert.deepEqual(shape(text), shape(descriptionOf('en')));
    });

    test('it names the entry of the right-click menu like the extension', () => {
      assert.equal(descriptionOf(language).split(LANGUAGES[language].menu).length - 1, 2);
    });

    test('the search terms are not too many and not too long for Microsoft', () => {
      const terms = partOf(edge, language).match(/^Search terms: (.+)$/m)?.[1].split(', ') ?? [];
      assert.ok(terms.length > 3 && terms.length <= 7, `${terms.length} terms`);
      assert.equal(new Set(terms).size, terms.length);
      for (const term of terms) assert.ok([...term].length <= 30, term);
      assert.ok(terms.join(' ').split(' ').length <= 21, 'more than 21 words');
      assert.doesNotMatch(terms.join(' '), /chrome|google|edge/i);
    });

    test('five pictures and the large tile are there in the right size', () => {
      const folder = `screenshots/${language}`;
      assert.deepEqual(readdirSync(path.join(root, 'store', folder)).filter((file) => file.endsWith('.png')).sort(), ['1.png', '2.png', '3.png', '4.png', '5.png', 'tile-1400x560.png']);
      for (const name of [1, 2, 3, 4, 5]) assert.equal(sizeOf(`${folder}/${name}.png`), '1280 x 800');
      assert.equal(sizeOf(`${folder}/tile-1400x560.png`), '1400 x 560');
    });
  });
}

test('the reasons for the permissions can go to both stores', () => {
  const { permissions } = JSON.parse(read('extension/manifest.json'));
  for (const title of ['Single purpose description', ...permissions.map((name) => `${name} justification`)]) {
    const text = block(listing, `**${title}**`);
    assert.ok(text?.length > 60, title);
    assert.doesNotMatch(text, /chrome|google|edge/i, title);
  }
});

test('the other pictures have the size that the stores want', () => {
  assert.equal(sizeOf('icon-128.png'), '128 x 128');
  assert.equal(sizeOf('edge-logo-300.png'), '300 x 300');
  assert.equal(sizeOf('promo-440x280.png'), '440 x 280');
});

test('the texts belong to the version in the manifest', () => {
  const { version } = JSON.parse(read('extension/manifest.json'));
  assert.match(listing, new RegExp(`^# .* version ${version.replaceAll('.', '\\.')}\\n`));
  assert.ok(listing.includes(`text-insights-counter-${version}.zip`));
  assert.match(edge, new RegExp(`^# .* version ${version.replaceAll('.', '\\.')}\\n`));
});

test('nothing that people read in the extension names a browser', () => {
  for (const language of Object.keys(LANGUAGES)) assert.doesNotMatch(read(`extension/texts/${language}.js`) + read(`extension/_locales/${CODE[language] ?? language}/messages.json`), /chrome|google|edge\b/i, language);
  // the address of the review is changed by the script, see tests/browser/store.spec.js
  const words = (file) => read(file).replace(/(?:href|id|src)="[^"]*"/g, '');
  for (const page of ['extension/popup.html', 'extension/privacy.html']) assert.doesNotMatch(words(page), /chrome|google|edge\b(?!["-])/i, page);
});
