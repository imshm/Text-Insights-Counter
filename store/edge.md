# Microsoft Edge Add-ons: what is different there, for version 2.1.1

The zip is the same as for the Chrome Web Store. So are the descriptions (`listing.md` for English, `languages.md` for the others), the pictures, and the reasons for the permissions in `listing.md`. Microsoft wants no other browser named in an extension or in its texts, that is why none of them does.

Title and short description come out of the zip.

| Page in Partner Center | What |
| --- | --- |
| Availability | Public, all markets |
| Category | Productivity |
| Website | `https://textinsights.imshyam.in` |
| Support contact | `https://textinsights.imshyam.in/support` |
| Mature content | off |
| Logo, every language | `edge-logo-300.png` |
| Small tile, every language | `promo-440x280.png` |
| Large tile, every language | `screenshots/<language>/tile-1400x560.png` |
| Screenshots, every language | `screenshots/<language>/1.png` to `5.png` |
| Remote code | No |
| Data usage | no box. All statements below are ticked |
| Privacy policy | `https://textinsights.imshyam.in/privacy/edge` |

Why no box, when "Website content" is ticked in the Chrome Web Store: the same tick says something else here. Google writes that the extension "handles" website content, and wants that also for work on the device. The store of Microsoft would write "Personal data collected: Text Insights Counter disclosed it collects personal data" (looked at on 29 December 2026). That is not true, nothing leaves the device. Without a box it says "No personal data collected".

Microsoft opens every address in these texts. A new page has to be live before its address goes into the form.

## Notes for certification

They are asked for with every submission.

```text
No account is needed.

1. Open any page, select some text, right-click it and choose "Count selected text". The window of the extension opens and shows the number of characters, words, sentences, paragraphs and whitespace.
2. Or click the icon of the extension and type or paste a text. The numbers follow while you type. Click a number to copy it.
3. The switch "PRO" shows more tools for the same text: reading time, readability (for English texts), most used words, HTML, saved texts and filters. They are free, there is nothing to buy.
4. "New look" changes the design and the list at the bottom right changes the language: English, Hindi, Spanish, Portuguese, German and French.

Good to know:
- "Rate it" opens the page of this extension in the Microsoft Edge Add-ons store. That page exists as soon as the extension is published.
- The text stays on the device. The extension has no server, and its own rules in the manifest block every connection (connect-src 'none').
```

## English (en)

Search terms: word counter, character counter, word count, letter count, sentence counter, reading time, readability

## Hindi (hi)

Search terms: word counter, character counter, वर्ड काउंटर, word count, कैरेक्टर काउंटर, शब्द गिनें, letter counter

## Spanish (es)

Search terms: contador de palabras, contador de caracteres, contar palabras, contar letras, word counter, tiempo de lectura, legibilidad

## Portuguese (Brazil) (pt_BR)

Search terms: contador de palavras, contador de caracteres, contar palavras, contar caracteres, contador de letras, word counter, tempo de leitura

## German (de)

Search terms: wörter zählen, zeichen zählen, wortzähler, zeichenzähler, wörterzähler, word counter, lesezeit

## French (fr)

Search terms: compteur de mots, compteur de caractères, nombre de mots, nombre de caractères, compter les mots, temps de lecture, lisibilité
