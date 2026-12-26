import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { filterText } from '../../extension/lib/filters.js';

describe('punctuation', () => {
  const clean = (text) => filterText(text, { punctuation: true });
  test('goes away, question marks and quotes too', () => assert.equal(clean('What? "Yes", (no)!'), 'What Yes no'));
  test('goes away in Hindi', () => assert.equal(clean('यह सच है।'), 'यह सच है'));
  test('between two words becomes a space', () => assert.equal(clean('well-known and/or end.Start'), 'well known and or end Start'));
  test('the apostrophe inside a word stays', () => assert.equal(clean("'Don't' it’s"), 'Don\'t it’s'));
});

describe('numbers', () => {
  const clean = (text) => filterText(text, { numbers: true });
  test('go away with their dots and commas', () => assert.equal(clean('Pi is 3.14 and 1,000 more'), 'Pi is and more'));
  test('go away in Hindi digits', () => assert.equal(clean('कुल १२३ रुपये'), 'कुल रुपये'));
});

describe('common words', () => {
  const clean = (text) => filterText(text, { commonWords: true });
  test('go away', () => assert.equal(clean('The cat and the dog'), 'cat dog'));
  test('short forms go away as a whole', () => assert.equal(clean("I'm sure it's fine, don't worry"), 'sure fine, worry'));
  test('US, WHO and IT stay', () => assert.equal(clean('The US economy grew. WHO said IT is hard.'), 'US economy grew. WHO said IT hard.'));
  test('but not in a text that is all in capital letters', () => assert.equal(clean('IT IS THE END'), 'END'));
  test('a.m. and i.e. stay in one piece', () => assert.equal(clean('It is 5 a.m. now, i.e. early.'), '5 a.m. now, i.e. early.'));
  test('parts of other words stay', () => assert.equal(clean('Theory of islands'), 'Theory islands'));
  test('French names stay whole, fixed expressions go', () => {
    const french = (text) => filterText(text, { commonWords: true }, 'fr');
    assert.equal(french('J’ai vu D’Artagnan et L’Oréal près de l’école.'), 'vu D’Artagnan L’Oréal près école.');
    assert.equal(french('Un chat, c’est-à-dire un animal. Qu’est-ce que tu manges ?'), 'chat, animal. manges?');
  });
});

test('line breaks stay, so the paragraphs stay', () => {
  assert.equal(filterText('One 1.\n\nTwo 2.', { numbers: true }), 'One.\n\nTwo.');
});
test('no filter, no change', () => assert.equal(filterText('  a  b ', {}), '  a  b '));
test('marks that lost their word go with it', () => {
  assert.equal(filterText('It is. This is it. He left!', { commonWords: true }), 'left!');
  assert.equal(filterText('Wait... what is the plan? A to-do list.', { commonWords: true }), 'Wait... plan? to-do list.');
});
