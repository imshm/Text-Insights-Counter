---
name: fix-counting
description: Use when somebody says that characters, words, sentences, paragraphs, reading time or the most used words are counted wrong for a text, or that a filter takes out too much or too little, in any language.
---

# A wrong number

1. **Run the reported text first**, before you believe it or change anything. Put it into a file and run `pnpm count < file.txt`, it shows what every version makes of it. Not between double quotes, the shell changes `$5` and `` ` ``. The website counts like the version it was built with.
   - Already right in this folder: do not invent a fix. Tell the owner in which version it is solved, whether people have that version yet (`pnpm live`), and give him one sentence he can answer with.
   - No version gives the reported number: the text was probably shortened. Try near spellings (with a space, without a full stop, another title), say which ones are wrong, and ask before you fix those.
2. Say what a careful person would count, and why. If two answers are possible, ask the owner.
3. Add the text to the table in `tests/unit/counting.test.js`, or to its language in `tests/unit/sentences.json`. See it fail.
4. Characters, words and paragraphs are in `extension/lib/counting.js`, sentences in `extension/lib/sentences.js`. **Fix the pattern, not the one text:** write down five near texts where the same thing goes wrong, and three where it must not change.
   - A short form goes into the list that fits, the comment above each one says when. The way it is written counts: `dr` is also "Dr.", but `Hr` is only "Hr." and never "HR." or "1 hr.".
   - **All languages share the lists.** Add a sentence that proves that the word still ends a sentence where it is a normal word ("He is my ex. She left.").
5. `pnpm test:unit`, all of it. 800 everyday texts show whether another language got worse. There are also texts of 1 MB that must not hang: a pattern that begins again at every sign of a long row gets slow with its square. A new pattern with `*` or `+` gets a text there, too.
6. `pnpm sync` in `../textinsights-website`, on the branch with the same name.
7. People get it with the next version only: skill `release`, part 1. A zip that is already waiting has to be made again.

A bigger change of the rules needs texts that nobody has seen while writing them: let other agents write everyday texts and count them, before they see the code. The first time this found more than all tests before.

The most used words and the filters are in `extension/lib/words.js` and `filters.js`, their tests in `tests/unit/counting.test.js`, `languages.test.js` and `filters.test.js`. They use the language of the text (`languageOf` in `pro.js`): Chrome tells it for 40 letters or more, for fewer the common words decide, and only without any it is the language of the popup. The website does not have them, so no sync.
