# Text Insights Counter

An extension for Chrome and Microsoft Edge (Manifest V3) that counts text: in its popup, and with a right-click on selected text. Plain JavaScript, no build step, no packages inside the extension. The website https://textinsights.imshyam.in is a second repository in the folder next to this one, `../textinsights-website`.

**This repository is public.** No private data, no client names, no phone numbers, no keys, not in code, tests, commits or this file. What the store has right now, open decisions and private links are in `CLAUDE.local.md` (not in git). Read it at the start and keep it up to date.

## Where things are

| Place | What |
| --- | --- |
| `extension/` | The extension. Load it unpacked from here, and only this folder goes into the zip |
| `extension/startup.js` | Runs before the first frame: look, theme, the saved text, and which store this copy came from |
| `extension/popup.js`, `pro.js` | The text box and the numbers, and everything behind the PRO switch |
| `extension/lib/counting.js`, `sentences.js` | Count. No browser code in them, the website uses copies of both |
| `extension/texts/<language>.js`, `lib/languages.js`, `_locales/` | All texts, the list of languages, name and summary for Chrome |
| `store/` | For both stores: `listing.md` (English) and `languages.md` have the texts, `edge.md` says what is different for Microsoft, `screenshots/<language>/` has the pictures. Never part of the zip |
| `tools/picture-texts.mjs` | What stands in the pictures, in every language |
| `tests/unit`, `tests/browser` | Node's own test runner, and Playwright with the real extension. `tests/unit/everyday/` has more than 1,000 texts in six languages with the right numbers |

## Commands

- `pnpm install` once in a new copy of the folder. The packages are only for the tests and tools
- `pnpm test:unit` (2 seconds) and `pnpm test:browser` (the popup in both looks, about a minute), `pnpm test` runs both
- `pnpm look` photographs the popup in both looks, light and dark, with and without PRO. `pnpm look de hi` for languages. **Open the pictures after every visible change**
- `BROWSER_PATH="/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge" pnpm test:browser` runs them in Microsoft Edge. **Run it before every release too**, the website says that we test in both
- `pnpm zip` makes `dist/text-insights-counter-<version>.zip`, `EXTENSION_DIR=dist/unpacked pnpm test:browser` tests what is really in it
- `pnpm pictures` makes the pictures for both stores from the real popup, `pnpm pictures:website` those of the website, both in every language (`pnpm pictures de` for one). Nothing changed means exactly the same files
- `pnpm live` says which version people get from the stores right now, `pnpm count < file.txt` counts a text with every version, `pnpm count 'one' 'two'` several. Never between double quotes, the shell changes `$5` and `` ` ``

## Rules

- **A bug gets a failing test first**, then the fix. Is the fix already there without a test, then write the test now and show that it fails with the old code (`git show <commit or tag>:<file>`).
- **The simple look is the default for everybody.** People know it from version 1.1.0. One button switches to the new look. Both are the same page and the same code: `simple.css` or `look.css` with `new.css`, and the list `PLACES` in `popup.js` for the order of the blocks. Every change has to work in both.
- **No text in the code.** Every text of the popup is in `extension/texts/`, in all languages. Tests check that none is missing and that it fits.
- **User text never goes into the page as HTML** and nothing may contact the internet. The rules in the manifest (`connect-src 'none'`) stay as they are.
- **No new permission without the owner's yes.** One that shows a warning switches the extension off for everybody until they agree.
- **What people saved has to survive an update**, also from 1.1.0: `darkTheme`, `proStatus`, `savedText`, `textHistory` with numbers as ids.
- **The same zip goes to the Chrome store and to the one of Microsoft Edge.** Microsoft wants that an extension, its store texts and its privacy policy name no other browser. So nothing that people read in the extension or in `store/` names one, a test checks it. Where the stores differ, `data-store` on `<html>` decides (`startup.js`): the link "Rate it", and the link to the policy on the website. It goes by `update_url`, which each store writes into the manifest of the copies it gives out, because Edge can install from both stores. A copy from a folder has none, there the name of the browser decides.
- **Only true claims** in the store, on the website and in the privacy text. The privacy text exists twice: `extension/privacy.html` and the pages `/privacy` and `/privacy/edge` of the website, there in every language. Change all of them, a test on the website compares the English ones. The part about the rules of Google is only on `/privacy`.
- Simple English in all texts, no long dashes.
- The fonts of the new look only have the letters of Western Europe (`latin` in `tools/fonts.sh`), other letters come from the computer's own font.

## Good to know

- Google Chrome ignores `--load-extension`, the tests need Playwright's Chromium (`pnpm exec playwright install chromium`) or Microsoft Edge.
- Playwright does not list the real toolbar popup as a page. `tests/browser/right-click.spec.js` shows how to open it and look into it.
- Chrome closes the popup without waiting for `chrome.storage`. That is why the last words also go into `localStorage` (`keepLastWords`).
- `chrome.i18n` only knows the language of the browser, so the popup has its own small text module (`lib/texts.js`).
- `Intl.Segmenter` counts characters, and words in scripts without spaces. It is not used for sentences: it knows neither "Dr. Smith" nor a list, and after a full stop it wants a capital letter.
- `chrome.i18n.detectLanguage` needs about 40 letters. For fewer the common words in `lib/words.js` decide.

## Git and releases

- Work on a branch with the name of the next version (`v2.1`). `main` is the version that was submitted last. **Never push to `main` without the owner's yes.**
- A tag `vX.Y.Z` means: this was submitted to a store. A number with a tag is used up. Has the number in `manifest.json` no tag, then it was not submitted yet, and every change still goes into it.
- The skills `release`, `add-language` and `fix-counting` have the steps for the usual jobs.
