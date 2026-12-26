---
name: fix-counting
description: Use when somebody says that characters, words, sentences, paragraphs, reading time or the most used words are counted wrong for a text, or that a filter takes out too much or too little, in any language.
---

# A wrong number

1. **Run the reported text first**, before you believe it or change anything: `pnpm count "the text"` shows what every version makes of it. The website counts like the version it was built with.
   - Already right in this folder: do not invent a fix. Tell the owner in which version it is solved, whether people have that version yet (`pnpm live`), and give him one sentence he can answer with.
   - No version gives the reported number: the text was probably shortened. Try near spellings (with a space, without a full stop, another title), say which ones are wrong, and ask before you fix those.
2. Say what a careful person would count, and why. If two answers are possible, ask the owner.
3. Add the text to the table in `tests/unit/counting.test.js`, or to its language in `tests/unit/sentences.json`. See it fail.
4. Fix it in `extension/lib/counting.js`. A short form goes into the list that fits: `NEVER_LAST`, `SOMETIMES_LAST`, `BEFORE_NUMBER` or `BEFORE_NAMES`, the comment above each one says when. **All languages share the lists:** add a sentence that proves that the word still ends a sentence where it is a normal word ("He is my ex. She left.").
5. `pnpm test:unit`, all of it. It also has texts of 1 MB that must not hang. A pattern like `[^x]*x` over the whole text gets slow with its square, so no such pattern.
6. `pnpm sync` in `../textinsights-website`, on the branch with the same name. Its tests compare both files.
7. People get it with the next version only: skill `release`, part 1. A zip that is already waiting has to be made again.

The most used words and the filters are in `extension/lib/words.js` and `filters.js`, their tests in `tests/unit/counting.test.js`, `filters.test.js` and `tests/browser/language.spec.js`. They use the language the text is written in, not the language of the popup. The website does not have them, so no sync.
