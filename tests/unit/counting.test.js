import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  characterFrequency, countSyllables, countText, findHtml, readability, readingSeconds, wordFrequency,
} from '../../extension/lib/counting.js';
import { topWords } from '../../extension/lib/words.js';
import { filterText } from '../../extension/lib/filters.js';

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
  ['Mt. Everest is high.', 1],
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

  // text that was broken into lines of the same width: emails, PDF files
  ['Hello Anna,\nThe meeting with the people from the\nLondon office is moved to Monday, because\nMr. Smith is ill and can not travel to\nBerlin this week. See you!', 3],
  ['The meeting about the new budget with the team of\nAnna is moved to next week, because the people from\nLondon can not come before that. Please tell the\nOthers about it.', 2],
  ['यह एक बहुत लंबा वाक्य है जो एक किताब से आया है और\nजिसमें हर पंक्ति लगभग उतनी ही लंबी है जितनी पहली\nपंक्ति थी।', 1],
  ['Der neue Plan wurde gestern in der Sitzung von der\nLeitung des Hauses vorgestellt und danach in einer\nRunde besprochen.', 1],
  ['Milk\nEggs\nBread', 3],
  ['Buy two bottles of milk\nCall the plumber about the kitchen sink\nWrite to Tom\nPay the bill for the water', 4],

  // short forms
  ['The office is on Main St. It opens at nine.', 2],
  ['We saw St. John there.', 1],
  ['The latency is 5 ms. The limit is 10 ms.', 2],
  ['Ms. Brown is here.', 1],
  ['Vitamin C. Good for you.', 2],
  ['She has a Ph.D. in biology.', 1],
  ['He got his B.Sc. in 2010 and his M.Sc. later.', 1],
  ['Smith et al. (2020) found it.', 1],
  ['We meet on Mon. at 5.', 1],
  ['I like the sun. It is warm.', 2],
  ['एम.एस. धोनी आए।', 1],
  ['डॉ. ए.पी.जे. अब्दुल कलाम यहाँ थे।', 1],
  ['वह 5 कि.मी. दूर है।', 1],
  ['यह रु. 500 है।', 1],
  ['Am 3. Oktober 1990 war es so.', 1],
  ['Das ist z. B. für uns gut, d. h. nicht schlecht.', 1],
  ['Hunde, Katzen usw. sind Tiere.', 1],
  ['El Sr. García llegó.', 1],
  ['La Sra. López vive en EE. UU. desde 2010.', 1],
  ['Mme. Curie est ici.', 1],
  ['Он родился в 1990 г. в Москве.', 1],

  // the languages share their lists, so one must not break another
  ['He is my ex. She left.', 2],
  ['Prenez un fruit, p. ex. une pomme.', 1],
  ['Compra fruta, p. ej. Manzanas de aquí.', 1],
  ['The wall is 2 m. It is white.', 2],
  ['The gap is 5 mm. We can close it.', 2],
  ['M. Dupont et MM. Martin et Petit sont ici.', 1],
  ['It is a gem. We keep it.', 2],
  ['Das kostet 5 Mio. Euro.', 1],
  ['Frau Dr. med. Weber kommt um 44 v. Chr. in Rom vor.', 1],
  ['La clase empieza a las 5 p. m. y termina tarde.', 1],
  ['La clase empieza a las 5 p. m. Trae tu libro.', 2],
  ['Vivió en EE.UU. durante años.', 1],
  ['Paul Smith et H. G. Wells sont là.', 1],
  ['Prof. Dr. h.c. mult. Meier kommt.', 1],
  ['Dr.-Ing. Weber und Dipl.-Ing. Braun kommen.', 1],

  // what can stand directly behind the end mark
  ['Paris is the capital of France.[1] It has two million people.[2][3] The city is old.', 3],
  ['I love it.😀 So good.', 2],
  ['他说：“你好。”然后走了。', 1],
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
    animal: 3, employee: 3, played: 1, eyes: 1, something: 2, every: 2, business: 2, changes: 2, reading: 2, sentence: 2, paragraph: 3, information: 4, university: 5,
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
  test('an address or a type in a program is not a tag', () => {
    assert.equal(findHtml('See <https://example.com/page> or <me@example.com>').tags, 0);
    assert.equal(findHtml('List<String> and Map<K, V>').tags, 0);
    assert.equal(findHtml('<my-button>Go</my-button>').tags, 2);
  });
  test('counts every kind of code block', () => {
    assert.equal(findHtml('<code>a</code> ```b``` <pre>c</pre>').codeBlocks, 3);
    assert.equal(findHtml('<code class="js">a</code>').codeBlocks, 1);
    assert.equal(findHtml('<pre><code>a</code></pre>').codeBlocks, 1);
  });
});

describe('top words', () => {
  const words = (text) => topWords(text).map(({ item, count }) => `${item} ${count}`);
  test('the most used first, big and small letters together', () => assert.deepEqual(words('Cat, dog. cat! "Dog" (cat) bird'), ['cat 3', 'dog 2', 'bird 1']));
  test('without the and and, and without their short forms', () => assert.deepEqual(words("The cat and the dog. It's a cat, isn't it? I don’t know."), ['cat 2', 'dog 1', 'know 1']));
  test('numbers alone are not words that say something', () => assert.deepEqual(words('2024 was 100 good'), ['good 1']));
  test('US, WHO and IT are not us, who and it', () => assert.deepEqual(words('The US and the WHO tell us about IT. It is who we are.').sort(), ['IT 1', 'US 1', 'WHO 1', 'tell 1']));
  test("can't and won't are common words, too", () => assert.deepEqual(words("I can't and I won't sing"), ['sing 1']));
  test('Hindi words stay whole', () => assert.deepEqual(words('किताब, किताब।'), ['किताब 2']));
});

test('reading time', () => {
  assert.equal(readingSeconds(300, 200), 90);
  assert.equal(readingSeconds(0, 200), 0);
  assert.equal(readingSeconds(1, 200), 1);
});

describe('the quick way and the exact way agree', () => {
  const exact = new Intl.Segmenter('en', { granularity: 'grapheme' });
  test('for characters of every kind next to each other', () => {
    const pool = ['a', 'é', ' ', '\n', '’', '“', '—', '…', '€', '™', '©', '\u00ad', '\u0301', '\u200d', '\ufe0f', '👍', '🇮', '🇳', 'क', 'ि', '한', '1', '\u20e3', '\t'];
    let seed = 7;
    const next = () => { seed = (seed * 16807) % 2147483647; return seed; };
    for (let round = 0; round < 3000; round += 1) {
      const text = Array.from({ length: 1 + (next() % 8) }, () => pool[next() % pool.length]).join('');
      assert.equal(countText(text).characters, [...exact.segment(text)].length, JSON.stringify(text));
    }
  });
});

describe('strange texts of 1 MB do not hang', () => {
  const size = 1024 * 1024;
  const fill = (piece) => piece.repeat(Math.ceil(size / piece.length)).slice(0, size);
  const texts = {
    'only dashes': fill('-'), 'only full stops': fill('.'), 'full stops with spaces': fill('. '), 'only line breaks': fill('\n'), 'only spaces': fill(' '),
    'one endless word': fill('a'), 'a letter, then marks': `a${fill('!')}b`, 'open tags': fill('<a '), 'open code': fill('<pre><code>'), 'fences': fill('``` '),
    'open quotes': fill('"a. '), 'apostrophes': fill("it'"), 'short forms': fill('e.g. '), 'emoji': fill('👩‍👩‍👧 '), 'Chinese': fill('今天天气很好。'), 'commas without words': fill(' , '),
  };
  for (const [name, text] of Object.entries(texts)) {
    test(name, () => {
      const start = performance.now();
      const counts = countText(text);
      const words = wordFrequency(text);
      readability(text, words, counts.sentences);
      topWords(text, words);
      characterFrequency(text);
      findHtml(text);
      filterText(text, { punctuation: true, numbers: true, commonWords: true });
      const ms = performance.now() - start;
      assert.ok(ms < 10_000, `took ${Math.round(ms)} ms`);
    });
  }
});
