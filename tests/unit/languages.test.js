// What has to be true for the texts of every language. A new language is covered as soon as it is in lib/languages.js.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { countText, wordFrequency } from '../../extension/lib/counting.js';
import { LANGUAGES, languageFor } from '../../extension/lib/languages.js';
import { asWritten, COMMON_WORDS, languageByWords, topWords } from '../../extension/lib/words.js';
import english from '../../extension/texts/en.js';

const dir = path.join(import.meta.dirname, '../../extension');
const read = (file) => readFileSync(path.join(dir, file), 'utf8');
/** Chrome wants a region for some languages in the folder _locales. */
const FOLDER = { pt: 'pt_BR' };
const signs = (text) => [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(text)].length;

/** The popup is only 380 pixels wide. These texts have little room. */
const ROOM = {
  characters: 13, words: 13, sentences: 13, whitespace: 13, paragraphs: 13, noSpaces: 13, punctuation: 13, letters: 12, symbols: 12,
  slow: 11, average: 11, fast: 11, newLook: 14, simpleLook: 14, rateIt: 14, privacy: 15, website: 14, allFree: 14, proTools: 16, readingTime: 17,
  copyStats: 20, clear: 18, saveText: 26, compareTwo: 24, applyFilters: 24, reset: 24, extractText: 34, readingEase: 22, gradeLevel: 22,
  proFeatures: 32, readability: 32, frequency: 32, htmlDetection: 32, textHistory: 32, textFiltering: 32, comparison: 32,
};

test('every language has its files, and there is no file without a language', () => {
  const codes = Object.keys(LANGUAGES).sort();
  assert.deepEqual(readdirSync(path.join(dir, 'texts')).map((file) => file.replace('.js', '')).sort(), codes);
  assert.deepEqual(readdirSync(path.join(dir, '_locales')).sort(), codes.map((code) => FOLDER[code] ?? code).sort());
  assert.deepEqual(Object.keys(COMMON_WORDS).sort(), codes);
});

for (const [code, { name, menu }] of Object.entries(LANGUAGES)) {
  const texts = (await import(`../../extension/texts/${code}.js`)).default;
  describe(`${code}, ${name}`, () => {
    test('has every text and no other', () => assert.deepEqual(Object.keys(texts).sort(), Object.keys(english).sort()));

    test('has the same places to fill in', () => {
      const places = (text) => (text.match(/\{\w+\}/g) ?? []).sort();
      for (const key of Object.keys(english)) {
        assert.ok(texts[key]?.trim(), `${key} is empty`);
        assert.deepEqual(places(texts[key]), places(english[key]), key);
      }
    });

    test('has no long dash and no space at the edge', () => {
      for (const [key, text] of Object.entries(texts)) {
        assert.doesNotMatch(text, /[—–]/, key);
        assert.equal(text, text.trim(), key);
      }
    });

    test('fits into the narrow places', () => {
      for (const [key, room] of Object.entries(ROOM)) assert.ok(signs(texts[key]) <= room, `${key} has ${signs(texts[key])} of ${room}: ${texts[key]}`);
    });

    test('is really translated', () => {
      if (code === 'en') return;
      const same = Object.keys(english).filter((key) => texts[key] === english[key]);
      assert.ok(same.length <= 12, `still English: ${same.join(', ')}`);
    });

    test('has a name, a summary and a menu entry for Chrome and the store', () => {
      const messages = JSON.parse(read(`_locales/${FOLDER[code] ?? code}/messages.json`));
      assert.equal(messages.name.message, 'Text Insights Counter');
      assert.ok(signs(messages.summary.message) <= 132, `the summary has ${signs(messages.summary.message)} of 132`);
      assert.ok(menu && signs(menu) <= 40);
    });

    test('knows its common words', () => {
      assert.ok(COMMON_WORDS[code].length >= 60);
      assert.equal(new Set(COMMON_WORDS[code]).size, COMMON_WORDS[code].length, 'a word is there twice');
      for (const word of COMMON_WORDS[code]) assert.match(word, /^[\p{L}\p{M}]+$/u, word);
    });
  });
}

describe('counts like a person in every language', () => {
  for (const [code, examples] of Object.entries(JSON.parse(readFileSync(path.join(import.meta.dirname, 'sentences.json'), 'utf8')))) {
    for (const { text, sentences, words } of examples) {
      test(`${code}: ${JSON.stringify(text)}`, () => {
        const counts = countText(text);
        assert.deepEqual({ sentences: counts.sentences, words: counts.words }, { sentences, words });
      });
    }
  }
});

describe('the language to use', () => {
  for (const [chosen, browser, expected] of [
    [undefined, 'en-US', 'en'], [undefined, 'en-IN', 'en'], [undefined, 'hi', 'hi'], [undefined, 'pt-BR', 'pt'], [undefined, 'pt-PT', 'pt'],
    [undefined, 'es-419', 'es'], [undefined, 'de_AT', 'de'], [undefined, 'ja', 'en'], [undefined, '', 'en'], [undefined, 'fil', 'en'],
    ['de', 'en-US', 'de'], ['en', 'hi', 'en'], [null, 'fr-CA', 'fr'], ['klingon', 'es', 'es'], [{}, 'hi', 'hi'], ['toString', 'en', 'en'],
  ]) test(`${JSON.stringify(chosen)} in a browser in ${JSON.stringify(browser)} is ${expected}`, () => assert.equal(languageFor(chosen, browser), expected));
});

describe('the language of a few words', () => {
  for (const [text, popup, expected] of [
    ['The dog and the cat are in the sun.', 'hi', 'en'], ['The dog and the cat are in the sun.', 'de', 'en'], ['Der Hund und die Katze', 'en', 'de'],
    ['La casa es muy grande', 'en', 'es'], ['यह किताब बहुत अच्छी है', 'en', 'hi'], ['hello world', 'de', 'de'], ['No me', 'en', 'en'], ['', 'fr', 'fr'],
    ['Las Vegas trip', 'en', 'en'], ['La La Land', 'en', 'en'], ['Die hard', 'en', 'en'], ['On y va', 'en', 'fr'],
    // "a" is a common word in French too, but it is one in English, Spanish and Portuguese as well
    ['Rent a car', 'en', 'en'], ['A plus', 'en', 'en'], ['Give me a break', 'fr', 'en'], ['Voy a la playa', 'fr', 'es'],
  ]) test(`${JSON.stringify(text)} in a popup in ${popup} is ${expected}`, () => assert.equal(languageByWords(wordFrequency(text), popup), expected));
});

describe('the most used words', () => {
  test('any sign can stand inside a word', () => {
    for (const sign of String.raw`\^$.*+?()[]{}|/-_#&@%=~"<>:;,!'’` + '`') {
      const text = `Look at Users${sign}Name now`;
      for (const { item } of topWords(text)) assert.ok(text.includes(asWritten(item, text)), `${sign} gives ${item}`);
    }
    const file = String.raw`Open C:\Users\me\notes.txt please`;
    assert.equal(asWritten(String.raw`c:\users\me\notes.txt`, file), String.raw`C:\Users\me\notes.txt`);
  });
  test('French: the article goes, fixed expressions are common words', () => {
    const words = topWords(...['L’école, c’est-à-dire l’école. Qu’est-ce que c’est ?'].flatMap((text) => [text, wordFrequency(text)]), 'fr');
    assert.deepEqual(words, [{ item: 'école', count: 2 }]);
  });
});

describe('small words that were missing in a list', () => {
  test('French: "a" (has) says as little as "ont" (have)', () => {
    const text = 'Il a planté un arbre. Elle a planté une fleur, et ils ont ri.';
    assert.deepEqual(topWords(text, wordFrequency(text), 'fr').map(({ item }) => item), ['planté', 'arbre', 'fleur', 'ri']);
  });
});

describe('the popup page', () => {
  const page = read('popup.html');
  const code = ['popup.js', 'pro.js', 'lib/texts.js'].map(read).join('\n');
  const inPage = [...page.matchAll(/data-t(?:-title|-label)?="(\w+)"/g)].map(([, key]) => key);

  test('names only texts that exist', () => {
    for (const key of inPage) assert.ok(key in english, key);
    for (const [, key] of code.matchAll(/\bt\('(\w+)'/g)) assert.ok(key in english, key);
  });

  test('already shows the English text', () => {
    const plain = (text) => text.replaceAll('&amp;', '&');
    for (const [, key, text] of page.matchAll(/data-t="(\w+)"[^>]*>([^<]*)</g)) assert.equal(plain(text), english[key], key);
    for (const [, text, key] of page.matchAll(/(?:title|aria-label)="([^"]*)" data-t-(?:title|label)="(\w+)"/g)) assert.equal(plain(text), english[key], key);
  });

  test('has no text that is not in the list', () => {
    const body = page.slice(page.indexOf('<header')).replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<(\w+)[^>]*data-t="[^"]*"[^>]*>[^<]*<\/\1>/g, '');
    const left = [...body.matchAll(/>([^<>]*\p{L}[^<>]*)</gu)].map(([, text]) => text.trim());
    assert.deepEqual(left, ['Text Insights', 'New look', 'PRO', '0 min 0 sec', '150 wpm', '200 wpm', '300 wpm']);
  });

  test('uses every text', () => {
    const quoted = new Set([...code.matchAll(/'(\w+)'/g)].map(([, word]) => word));
    assert.deepEqual(Object.keys(english).filter((key) => !inPage.includes(key) && !quoted.has(key)), []);
  });
});
