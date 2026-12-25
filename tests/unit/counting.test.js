import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { characterFrequency, countSyllables, countText, findHtml, readability } from '../../extension/lib/counting.js';

/** One test per row: [text, expected number]. */
function table(name, rows) {
  describe(name, () => {
    for (const [text, expected] of rows) {
      test(`${JSON.stringify(text)} has ${expected}`, () => assert.equal(countText(text)[name], expected));
    }
  });
}

table('characters', [
  ['', 0],
  ['Hello', 5],
  ['a b', 3],
  ['a\nb', 3],
  ['a\r\nb', 3],
  ['👍', 1],
  ['👍🏽', 1],
  ['👩‍👩‍👧', 1],
  ['🇮🇳', 1],
  ['❤️', 1],
  ['e\u0301', 1],
  ['हिंदी', 2],
  ['“Hi” – it’s €5…', 15],
]);

table('charactersNoSpaces', [
  ['', 0],
  ['a b\nc', 3],
  ['  ', 0],
  ['👍 👍', 2],
]);

table('whitespace', [
  ['', 0],
  ['a b\n c\t', 4],
  ['a\u00a0b', 1],
]);

table('words', [
  ['', 0],
  ['   ', 0],
  ['Hello world', 2],
  ['  two   words  ', 2],
  ["don't", 1],
  ['a well-known fact', 3],
  ['3.14', 1],
  ['me@example.com', 1],
  ['C++', 1],
  ['tea - or coffee', 3],
  ['wait — what', 2],
  ['the dog—a big one—barked', 6],
  ['Great 🎉', 1],
  ['यह एक वाक्य है।', 4],
  ['これはペンです。', 4],
  ['สวัสดีครับ', 2],
]);

table('sentences', [
  ['', 0],
  ['...', 0],
  ['Hello world', 1],
  ['Hello. World.', 2],
  ['this is one. this is two.', 2],
  ['Really?! Yes!!!', 2],
  ['Dr. Smith came home.', 1],
  ['Mr. and Mrs. Brown met Prof. Lee.', 1],
  ['J. K. Rowling wrote it.', 1],
  ['George W. Bush spoke.', 1],
  ['So do I. Then we left.', 2],
  ['This is plan B. Then we left.', 2],
  ['Use it, e.g. at home.', 1],
  ['Use it on a weekday, i.e. Monday.', 1],
  ['We bought milk etc. and left.', 1],
  ['We bought milk etc. Then we left.', 2],
  ['The U.S. Army came.', 1],
  ['He lives in the U.S. The weather is fine.', 2],
  ['We meet at 5 p.m. on Monday.', 1],
  ['We meet at 5 p.m. Bring water.', 2],
  ['See No. 5 and Fig. 3.', 1],
  ['No. I do not.', 2],
  ['It costs 3.14 euros.', 1],
  ['Version 2.0 is out. Get it.', 2],
  ['See example.com for more.', 1],
  ['Open https://example.com/?q=1 now.', 1],
  ['Wait... what?', 1],
  ['Wait... What?', 2],
  ['So… yes.', 1],
  ['He said "Stop." Then he left.', 2],
  ['"Stop!" he said.', 1],
  ['Great! 🎉', 1],
  ['1. Buy milk\n2. Buy bread', 2],
  ['A title\nThen the text. It goes on.', 3],
  ['a line that goes\non in the next line.', 1],
  ['first part\n\nsecond part', 2],
  ['यह एक वाक्य है। यह दूसरा है।', 2],
  ['क्या यह सच है? हाँ।', 2],
  ['डॉ. शर्मा आए।', 1],
  ['你好。今天天气很好！是吗？', 3],
  ['مرحبا. كيف حالك؟', 2],
]);

table('paragraphs', [
  ['', 0],
  ['\n\n', 0],
  ['One', 1],
  ['One\n\nTwo', 2],
  ['One\nTwo\n', 2],
]);

describe('syllables', () => {
  const words = {
    the: 1, make: 1, whole: 1, smile: 1, queue: 1, jumped: 1, boxes: 2, table: 2, people: 2, wanted: 2, houses: 2,
    agree: 2, being: 2, quiet: 2, happy: 2, water: 2, idea: 3, area: 3, radio: 3, video: 3, beautiful: 3, created: 3,
    animal: 3, employee: 3, reading: 2, sentence: 2, paragraph: 3, information: 4, university: 5,
  };
  for (const [word, expected] of Object.entries(words)) {
    test(`${word} has ${expected}`, () => assert.equal(countSyllables(word), expected));
  }
});

describe('readability', () => {
  test('is empty without words', () => {
    assert.equal(readability(''), null);
    assert.equal(readability(' ... '), null);
  });
  test('gives easy text a high score and hard text a low one', () => {
    const easy = readability('The cat sat on the mat. The dog ran to the cat. They had fun.');
    const hard = readability('Institutional accountability necessitates comprehensive organisational transparency, notwithstanding considerable administrative complications.');
    assert.ok(easy.ease > 90, `easy text got ${easy.ease}`);
    assert.ok(hard.ease < 10, `hard text got ${hard.ease}`);
    assert.ok(easy.grade < hard.grade);
  });
  test('does not count commas and full stops as part of a word', () => {
    assert.equal(readability('Hello, world!').wordLength, 5);
  });
  test('gives no score to a text that is not in Latin letters, the formula is made for English', () => {
    assert.equal(readability('यह एक लंबा वाक्य है जो बहुत सारे शब्दों से बना है।'), null);
  });
});

describe('character frequency', () => {
  const found = characterFrequency('Aab, é 🎉🎉 12 “x”');
  const of = (group) => Object.fromEntries(found[group].map(({ item, count }) => [item, count]));
  test('letters, big and small together, with accents', () => assert.deepEqual(of('letters'), { a: 2, b: 1, é: 1, x: 1 }));
  test('every kind of punctuation', () => assert.deepEqual(of('punctuation'), { ',': 1, '“': 1, '”': 1 }));
  test('an emoji stays in one piece', () => assert.deepEqual(of('symbols'), { '🎉': 2, 1: 1, 2: 1 }));
  test('Hindi letters are letters', () => assert.deepEqual(characterFrequency('कक').letters, [{ item: 'क', count: 2 }]));
});

describe('finding HTML', () => {
  test('counts tags', () => assert.equal(findHtml('<p class="a">Hi <b>you</b></p><br/>').tags, 5));
  test('a comparison is not a tag', () => assert.equal(findHtml('if a < b and c > d').tags, 0));
  test('counts every kind of code block', () => {
    assert.equal(findHtml('<code>a</code> ```b``` <pre>c</pre>').codeBlocks, 3);
    assert.equal(findHtml('<code class="js">a</code>').codeBlocks, 1);
    assert.equal(findHtml('<pre><code>a</code></pre>').codeBlocks, 1);
  });
});
