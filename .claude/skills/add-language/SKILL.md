---
name: add-language
description: Use when the popup or the store page should get another language, or when somebody reports a wrong, clumsy or cut off text in one of the languages.
---

# Languages

The owner reads English and Hindi. **For every other language you are the last one who can find a mistake.** So a second agent, who did not translate, checks every text as a native editor: meaning, grammar, the same word for the same thing, length. Say in the end that no person has checked it.

## Files of a language

| File | What |
| --- | --- |
| `extension/lib/languages.js` | Its own name, and the entry of the right-click menu |
| `extension/texts/<code>.js` | All texts, same keys and same comments as `en.js`. The room for each is in `ROOM` in `tests/unit/languages.test.js` |
| `extension/_locales/<folder>/messages.json` | Name (always the same) and summary, at most 132 characters. Chrome wants `pt_BR` and not `pt` |
| `extension/lib/words.js` | 80 to 130 common words without a meaning of their own |
| `extension/lib/counting.js` | Short forms after which a sentence goes on. **All languages share these lists**, so leave out what is a normal word somewhere else (`gem`, `out`, `art`) |
| `tests/unit/sentences.json` | 14 real sentences with the right numbers, counted by hand before the code runs |

Does the language join words with an apostrophe (l'acqua)? See `FRENCH_START` in `words.js` and `filters.js`. Does it write from right to left? The styles are not made for that yet, talk to the owner first.

## Then

1. `pnpm test`. One browser test per language finds texts that do not fit.
2. `pnpm look <code>` and open both pictures. Pixel fonts have Latin letters only, others use the normal font.
3. The languages are listed by name in `store/listing.md`, in every description in `store/languages.md`, and in the website: start page, support, terms. Search for "six languages" and "German and French".
4. `store/languages.md` gets the new description. It says the same as the English one, no fact more or less.
5. `pnpm sync` in the website when `counting.js` changed.
6. It is a new version: skill `release`. In the dashboard the owner has to choose the language and paste its description.
