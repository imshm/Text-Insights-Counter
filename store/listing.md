# Chrome Web Store: texts and pictures for version 2.1.0

Every grey block goes into one field. The names of the tabs and fields are the ones of the developer dashboard.
This folder is not part of the zip. The pictures are made with `node tools/pictures.mjs` from the real extension.

## Tab "Package"

Upload `dist/text-insights-counter-2.1.0.zip` (made with `pnpm zip`).

Title and summary come out of the zip, in every language. There is no field for them:

- Title: **Text Insights Counter**
- Summary (125 of 132 characters): Count characters, words, sentences and paragraphs. In the popup, or right-click any selected text. Works offline, no account.

## Tab "Store listing"

**Description**

```text
Text Insights Counter shows how long a text is: characters, words, sentences, paragraphs and whitespace. Type or paste something into the popup. Or select a passage on a page, right-click it and choose "Count selected text".

ALWAYS THERE
• Six numbers that follow while you type. Click one to copy it, or copy all of them
• The right-click menu on any page, also in tabs that were already open
• The number of words on the icon in your toolbar
• A simple look, and a new one with pixel letters. One button switches
• Light, dark, or the same as your computer
• In English, Hindi, Spanish, Portuguese, German and French. It starts in the language of your browser
• Whatever you typed is still there when you open the popup again

PRO TOOLS, ALL FREE
• Reading time for slow, average and fast readers
• Readability score and school grade (Flesch, made for English)
• What you use most: words, letters, signs
• Take out punctuation, digits, filler words or HTML, and undo it
• Save up to five versions and compare two of them

LIKE A PERSON WOULD COUNT
An emoji is one character. "Dr. Smith" does not end a sentence. Hindi sentences that end with "।" are found, and Chinese, Japanese and Thai work too, although they have no spaces.

PRIVATE
Everything happens on your device. There is no server, no account, no tracking and no advertising. The extension has no access to the pages you visit. It reads your selection only at the moment you click "Count selected text". What you save stays in your browser, and you can delete it at any time.

QUESTIONS AND IDEAS
https://textinsights.imshyam.in/support
contact@textinsights.imshyam.in
```

**Category:** Workflow & Planning (now it is Developer Tools)

**Language:** English

At the top of this tab is a list of languages. The texts for Hindi, Spanish, Portuguese (Brazil), German and French are in
`languages.md`. Choose a language there, paste its description, save, and go on with the next one. The pictures count for all languages.

**Graphic assets**

| Field | File | Size |
| --- | --- | --- |
| Store icon | `icon-128.png` | 128 x 128 |
| Screenshot 1 | `screenshot-1.png` (counts while you type) | 1280 x 800 |
| Screenshot 2 | `screenshot-2.png` (right-click any text) | 1280 x 800 |
| Screenshot 3 | `screenshot-3.png` (PRO tools, all free) | 1280 x 800 |
| Screenshot 4 | `screenshot-4.png` (two looks, six languages) | 1280 x 800 |
| Screenshot 5 | `screenshot-5.png` (your text stays on your device) | 1280 x 800 |
| Small promo tile | `promo-440x280.png` | 440 x 280 |
| Marquee promo tile | `promo-1400x560.png` | 1400 x 560 |

Delete the old screenshots first, five is the maximum. Leave the YouTube video empty.

**Additional fields**

- Official URL: leave it as it is. It only offers websites that are confirmed in Google Search Console.
- Homepage URL: `https://textinsights.imshyam.in`
- Support URL: `https://textinsights.imshyam.in/support`
- Mature content: off

## Tab "Privacy"

**Single purpose description**

```text
Text Insights Counter has one purpose: it counts and analyses a text that the user gives it. The user types or pastes the text into the popup, or selects it on a page and chooses "Count selected text" in the right-click menu. The popup then shows the number of characters, words, sentences, paragraphs and whitespace, and optional details about the same text: reading time, readability, most used words, and filters.
```

**activeTab justification**

```text
When the user chooses "Count selected text" in the right-click menu, the extension has to read the selection in that tab, with its line breaks. activeTab gives access to this one tab only, and only after the click of the user. The extension reads nothing but the selected text.
```

**contextMenus justification**

```text
Adds one entry, "Count selected text", to the right-click menu. It is only shown when text is selected. This is how the user starts counting a text on a page.
```

**scripting justification**

```text
Used together with activeTab to run one function that is part of the package: it returns window.getSelection().toString(). It runs once, in the tab where the user has just chosen "Count selected text". No script stays on the page, and no code is loaded from outside.
```

**storage justification**

```text
Keeps data on the device of the user with chrome.storage.local: the text in the box, so that it is still there when the popup opens again, up to five texts that the user saved, and the settings (language, look, theme, PRO switch, reading speed). Nothing is synced and nothing is sent.
```

The field for host permissions should be gone, version 2.0.0 has none.

**Are you using remote code?** No, I am not using remote code.

**Data usage, what user data do you plan to collect:** tick only **Website content**.

Why, although nothing leaves the device: Google asks for it. Its FAQ says that extensions must disclose how they handle user data
"even when data is processed or stored locally on a user's device". The extension reads the selected text of a page and keeps it in the browser.
Source: https://developer.chrome.com/docs/webstore/program-policies/user-data-faq (question 3)

**The three statements below it:** tick all three. They are true: no data is sold or given to anybody, none is used for another purpose, none is used for credit.

**Privacy policy URL:** `https://textinsights.imshyam.in/privacy`

## Tab "Distribution"

Nothing to change: public, free, all regions.

## Tab "Test instructions"

```text
No account is needed. Open any page, select some text, right-click it and choose "Count selected text". The popup opens with the numbers. Or click the icon and type.
```

## Not for the store

`popup-for-portfolio.png` is the new picture of the popup for imshyam.in.
