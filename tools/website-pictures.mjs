// Makes the pictures of the website in every language: the popup in both looks, light and dark, and the picture for link previews.
//   node tools/website-pictures.mjs          all languages
//   node tools/website-pictures.mjs de fr    only these
// They go to src/pictures/<language>/ in the folder textinsights-website next to this one, or in the one that WEBSITE names.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { LANGUAGES } from '../extension/lib/languages.js';
import { close, icon, photo, photoFile, picture, popup } from './photos.mjs';

const website = process.env.WEBSITE ?? path.join(import.meta.dirname, '../../textinsights-website');

/** The same saying in every language, with an emoji and a short form that does not end a sentence. Short enough for the text box. */
const TREES = {
  en: 'The best time to plant a tree was twenty years ago. The second best time is now! 🌳\n\nDr. Smith planted 3 trees. Will you plant one, too?',
  hi: 'पेड़ लगाने का सबसे अच्छा समय बीस साल पहले था। दूसरा सबसे अच्छा समय अभी है! 🌳\n\nडॉ. शर्मा ने 3 पेड़ लगाए। क्या आप भी एक लगाएँगे?',
  es: 'El mejor momento para plantar un árbol fue hace 20 años. ¡El segundo mejor es ahora! 🌳\n\nLa Dra. García plantó 3 árboles. ¿Y tú?',
  pt: 'O melhor momento para plantar uma árvore foi há 20 anos. O segundo melhor é agora! 🌳\n\nO Dr. Lima plantou 3 árvores. E você?',
  de: 'Die beste Zeit, einen Baum zu pflanzen, war vor 20 Jahren. Die zweitbeste ist jetzt! 🌳\n\nDr. Schmidt hat 3 Bäume gepflanzt. Und du?',
  fr: 'Le meilleur moment pour planter un arbre\u00A0? Il y a 20 ans. Sinon, maintenant\u00A0! 🌳\n\nM. Dupont en a planté 3. Et vous\u00A0?',
};

const chosen = process.argv.slice(2);
for (const language of chosen.length ? chosen : Object.keys(LANGUAGES)) {
  const { [language]: texts } = await import(path.join(website, `src/texts/${language}.ts`));
  const folder = path.join(website, 'src/pictures', language);
  mkdirSync(folder, { recursive: true });
  for (const look of ['simple', 'new']) {
    for (const theme of ['light', 'dark']) {
      await photo(`${look}-${theme}`, look, theme, TREES[language], { language });
      execFileSync('cwebp', ['-quiet', '-q', '86', photoFile(`${look}-${theme}`), '-o', path.join(folder, `${look}-${theme}.webp`)]);
    }
  }
  await picture(path.join(folder, 'preview.png'), 1200, 630, 'two', `
    <div style="min-width:0"><div class="row" style="justify-content:start;gap:20px;margin-bottom:34px"><img class="icon" src="${icon}" width="80" height="80" alt=""><b style="font:700 34px/1.1 var(--font-pix)">Text Insights Counter</b></div><h1 style="font-size:88px" data-fit="290">${texts.start.title}</h1><p style="font-size:29px">${texts.previewLine}</p></div>
    <div style="align-self:start;margin-top:56px">${popup('new-light', 440)}</div>`, language);
  console.log(folder);
}
await close();
