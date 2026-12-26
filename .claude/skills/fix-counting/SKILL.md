---
name: fix-counting
description: Use when somebody says that characters, words, sentences, paragraphs, reading time or the most used words are counted wrong for a text, in any language.
---

# A wrong number

1. **Run the reported text first**, before you believe it or change anything:
   `node --input-type=module -e "import { countText } from './extension/lib/counting.js'; console.log(countText('…'))"`
   Already right? Then ask which version the person has (`git show v2.0.0:extension/lib/counting.js` for older ones) and for the exact text. Do not invent a fix.
2. Say what a careful person would count, and why. If two answers are possible, ask the owner.
3. Add the text to the table in `tests/unit/counting.test.js`, or to its language in `tests/unit/sentences.json`. See it fail.
4. Fix it in `extension/lib/counting.js`. A short form goes into the list that fits: `NEVER_LAST`, `SOMETIMES_LAST`, `BEFORE_NUMBER` or `BEFORE_NAMES`, the comment above each one says when. **All languages share the lists:** add a sentence that proves that the word still ends a sentence where it is a normal word ("He is my ex. She left.").
5. `pnpm test:unit`, all of it. It also has texts of 1 MB that must not hang. A pattern like `[^x]*x` over the whole text gets slow with its square, so no such pattern.
6. `pnpm sync` in `../textinsights-website`, the counter there uses the same file. Its tests compare both.
7. People get it with the next version only: skill `release`. The website has it after its next push.
