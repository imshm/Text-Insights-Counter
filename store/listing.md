# Chrome Web Store: texts and pictures for version 2.1.1

Every grey block goes into one field. The names of the tabs and fields are the ones of the developer dashboard.
This folder is not part of the zip. The pictures are made with `pnpm pictures` from the real extension.

The store of Microsoft Edge gets the same zip, the same descriptions and the same pictures. So no text here names a browser, a test checks it. What is different there stands in `edge.md`.

## Tab "Package"

Upload `dist/text-insights-counter-2.1.1.zip` (made with `pnpm zip`).

Title and summary come out of the zip, in every language. There is no field for them:

- Title: **Text Insights Counter**
- Summary (125 of 132 characters): Count characters, words, sentences and paragraphs. In the popup, or right-click any selected text. Works offline, no account.

## Tab "Store listing"

**Description**

```text
Text Insights Counter shows how long a text is: characters, words, sentences, paragraphs and whitespace. Type or paste something into the popup. Or select a passage on a page, right-click it and choose "Count selected text".

ALWAYS THERE
• Six numbers that follow while you type. Click one to copy it, or copy all of them
• The right-click menu on web pages, also in tabs that were already open
• The number of words on the icon in your toolbar
• A simple look, and a new one with pixel letters. One button switches
• Light, dark, or the same as your computer
• In English, Hindi, Spanish, Portuguese, German and French. It starts in the language of your browser
• Your text is still there when you open the extension again, until you count another one

PRO TOOLS, ALL FREE
• Reading time for slow, average and fast readers
• Readability score and school grade (Flesch, made for English)
• What you use most: words, letters, signs
• Take out punctuation, digits, common words or HTML, and undo it
• Save up to five versions and compare two of them

LIKE A PERSON WOULD COUNT
An emoji is one character. "Dr. Smith" does not end a sentence. Hindi sentences that end with "।" are found, and Chinese, Japanese and Thai work too, although they have no spaces.

PRIVATE
Everything happens on your device. There is no server, no account, no tracking and no advertising. The extension does not read the pages you visit. It reads your selection only at the moment you click "Count selected text". What you save stays in your browser, and you can delete it at any time.

QUESTIONS AND IDEAS
https://textinsights.imshyam.in/support
contact@textinsights.imshyam.in
```

**Category:** Workflow & Planning

**Language:** English

At the top of this tab is a list of languages. The texts for Hindi, Spanish, Portuguese (Brazil), German and French are in
`languages.md`. Choose a language there, paste its description, save, and go on with the next one.

**Graphic assets**

| Field | File | Size |
| --- | --- | --- |
| Store icon | `icon-128.png` | 128 x 128 |
| Localized screenshots, every language | `screenshots/<language>/1.png` to `5.png`: counts while you type, right-click any text, PRO tools, two looks and six languages, your text stays on your device | 1280 x 800 |
| Global screenshots | none | |
| Small promo tile | `promo-440x280.png` | 440 x 280 |
| Marquee promo tile | `screenshots/en/tile-1400x560.png` | 1400 x 560 |

The store shows the pictures of a language first and the global ones behind them. So every language has five of its own, and the global ones go out. Leave the YouTube video empty.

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
Keeps data on the device of the user, in the storage of the extension: the text in the box, so that it is still there when the popup opens again, up to five texts that the user saved, and the settings (language, look, theme, PRO switch, reading speed). Nothing is synced and nothing is sent.
```

There is no field for host permissions, because the extension has none.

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
