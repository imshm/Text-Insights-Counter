// Everyday texts in six languages: chats, emails, lists, recipes, news, addresses. All of them are invented, and their sentences
// and words were counted before the counter saw them. All languages share the lists of short forms, so a change for one easily breaks
// another one. Here it shows.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { countText } from '../../extension/lib/counting.js';

const dir = path.join(import.meta.dirname, 'everyday');

for (const file of readdirSync(dir)) {
  describe(file.replace('.json', ''), () => {
    for (const { text, sentences, words, known } of JSON.parse(readFileSync(path.join(dir, file), 'utf8'))) {
      const start = JSON.stringify(text.length > 90 ? `${text.slice(0, 90)}…` : text);
      if (known) {
        // Here people would disagree, or only the meaning of the text can tell.
        test(`${start} is still wrong: ${known}`, () => assert.notEqual(countText(text).sentences, sentences, 'It is right now, so take "known" out of the file.'));
      } else {
        test(`${start} has ${sentences}`, () => {
          const counts = countText(text);
          assert.equal(counts.sentences, sentences, 'sentences');
          if (words !== undefined) assert.equal(counts.words, words, 'words');
        });
      }
    }
  });
}
