---
name: add-language
description: Use when the popup, the store page or the website should get another language, or when somebody reports a wrong, clumsy or cut off text in one of the languages.
---

# Languages

The owner reads English and Hindi. **For every other language you are the last one who can find a mistake.** So a second agent, who did not translate, checks every text as a native editor: meaning, grammar, the same word for the same thing, length. Say in the end that no person has checked it.

For a single wrong text: correct it, look whether the same word stands in other texts, in `store/languages.md`, in `_locales` and in the website (`src/texts/<code>.ts`), then go to "Then".

## Files of a language

| File | What |
| --- | --- |
| `extension/lib/languages.js` | Its own name, and the entry of the right-click menu |
| `extension/texts/<code>.js` | All texts, same keys and same comments as `en.js`. The room for each is in `ROOM` in `tests/unit/languages.test.js` |
| `extension/_locales/<folder>/messages.json` | Name (always the same) and summary, at most 132 characters. Chrome wants `pt_BR` and not `pt`: then also `FOLDER` in the test |
| `extension/lib/words.js` | 80 to 130 common words without a meaning of their own. They also tell the language of a short text |
| `extension/lib/sentences.js` | Short forms after which a sentence goes on. **All languages share these lists**, so leave out what is a normal word somewhere else (`gem`, `out`, `art`), and add a sentence to `tests/unit/counting.test.js` that proves it |
| `tests/unit/sentences.json` | 14 real sentences with the right numbers, counted by hand before the code runs |
| `tests/unit/everyday/<code>.json` | About 70 everyday texts, written and counted by an agent that has not seen the code |
| `tests/unit/languages.test.js` | Its codes in the table "the language to use" (`it-IT`, `it-CH`) |

Four questions before you start:

- **Does it join words with an apostrophe** (l'acqua)? French does it with `FRENCH_START` in `words.js` **and** in `filters.js`, and both ask for `language === 'fr'`. A new pattern has to go into both, with tests in `languages.test.js` and `filters.test.js`. The sentences need nothing, `l'art. 3` works in every language.
- **Does it need more than two forms of a word behind a number** (Polish, Russian, Czech, Arabic)? `howManyWords` in `lib/texts.js` only knows one and many. Extend it first.
- **Has it letters beyond Western Europe** (ę, ł, ş, ğ, ř)? Add them to `latin` in `tools/fonts.sh` and run it, or single letters in a word come from another font. No test finds that.
- **Does it write from right to left?** The styles are not made for that yet, talk to the owner first.

## Then

1. `pnpm test`. One browser test per language finds texts that do not fit.
2. `pnpm look <code>` and open both pictures.
3. The languages are listed by name. Go through these places by hand, a search misses the translated ones: `store/listing.md`, **every** description in `store/languages.md`, the headline `looks` in **every** language of `tools/picture-texts.mjs`, and `start.alwaysList` and the terms in **every** file of `src/texts/` in the website.
4. `store/languages.md` gets the new description. It says the same as the English one, no fact more or less, and names no browser. `store/edge.md` gets the search terms.
5. `tools/picture-texts.mjs` gets the words for the pictures. `pnpm pictures <code>` makes them, and `pnpm pictures` once for all, because the number of languages stands in picture 4. `pnpm sync` in the website when `sentences.js` changed.
6. The website, see below.
7. `CLAUDE.local.md`: which languages there are, and that this one was not checked by a person.
8. Skill `release`, part 1. In both dashboards the language has to be chosen, and its description and pictures go in.

## The website

It has the same languages as the extension, a test compares them. In `../textinsights-website`:

1. `src/config/languages.ts`: one line. `region` writes the numbers, `also` is said to visitors whose browser speaks the language.
2. `src/texts/<code>.ts`: a translation of `en.ts`, whose comments have the rules (lengths, the two examples, where a long word may break). Two lines in `src/texts/index.ts`. TypeScript and `tests/texts.spec.ts` say what is missing.
3. `tree` in `tools/picture-texts.mjs` here is the text in the popup. `pnpm pictures:website <code>` makes its five pictures, and `src/pictures/index.ts` gets six lines.
4. The addresses, the menu, the sitemap and the browser tests come by themselves. `pnpm build && pnpm test` there.
5. Look at the pages on a phone and on a laptop. Other letters than ours need a rule like the one for Hindi in `src/app/globals.css`, the pixel font does not have them.
