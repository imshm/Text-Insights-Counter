// Makes the pictures for the Chrome Web Store from the real extension, and the one for imshyam.in:
//   node tools/pictures.mjs    writes store/*.png
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { close, icon, photo, photoFile, picture, popup } from './photos.mjs';

const TREE = 'The best time to plant a tree was twenty years ago. The second best time is now! 🌳\n\nDr. Smith planted 3 trees. Will you plant one, too?';
const PARAGRAPH = 'In spring the numbers grow quickly. In autumn they become smaller again, and he writes that down too. Nobody asked him to do it. He simply believes that careful counting is a quiet way of paying attention.';
const STORY = `Every morning the old gardener walks through the park with a small notebook. He counts the trees, the birds and the people on the benches. ${PARAGRAPH} Last year he planted 14 young trees near the river. This year he wants to plant 20 more trees.`;

await photo('simple-light', 'simple', 'light', TREE);
await photo('new-light', 'new', 'light', TREE);
await photo('new-dark', 'new', 'dark', TREE);
// The same saying in other languages, for the picture that shows them.
await photo('hindi', 'simple', 'dark', 'पेड़ लगाने का सबसे अच्छा समय बीस साल पहले था। दूसरा सबसे अच्छा समय अभी है! 🌳\n\nडॉ. शर्मा ने 3 पेड़ लगाए। क्या आप भी एक लगाएँगे?', { language: 'hi' });
await photo('spanish', 'new', 'light', 'El mejor momento para plantar un árbol fue hace veinte años. ¡El segundo mejor momento es ahora! 🌳\n\n¿Quieres plantar uno?', { language: 'es' });
await photo('german', 'new', 'dark', 'Die beste Zeit, einen Baum zu pflanzen, war vor zwanzig Jahren. Die zweitbeste Zeit ist jetzt! 🌳\n\nPflanzt du auch einen?', { language: 'de' });
await photo('selected', 'simple', 'light', PARAGRAPH);
await photo('tools-1', 'simple', 'light', STORY, { pro: true, sections: [1, 2] });
await photo('tools-2', 'simple', 'light', STORY, { pro: true, sections: [3] });
await photo('tools-3', 'simple', 'light', STORY, { pro: true, sections: [5, 6] });

const out = (name) => path.join(import.meta.dirname, '../store', name);

await picture(out('screenshot-1.png'), 1280, 800, 'two', `
  <div><p class="tag">Free, no account</p><h1>Counts while<br>you type</h1><p>Characters, words, sentences and paragraphs. Click a number to copy it.</p></div>
  ${popup('simple-light', 474)}`);

await picture(out('screenshot-2.png'), 1280, 800, '', `
  <div style="position:relative;height:100%;padding:52px 0 0 64px">
    <h1 style="font-size:54px">Right-click any text</h1>
    <div class="paper" style="position:absolute;left:64px;right:64px;top:148px;bottom:-20px;padding:34px 470px 0 44px">
      <h2 style="margin-bottom:12px;font:700 33px/1.2 var(--font-body)">The man who counts trees</h2>
      <p>Every morning the old gardener walks through the park with a small notebook. He counts the trees, the birds and the people on the benches. <mark>${PARAGRAPH}</mark></p>
      <div class="menu" style="position:absolute;left:404px;top:338px"><p>Copy</p><p>Print…</p><p class="is-ours"><img class="icon" src="${icon}" width="20" height="20" alt="">Count selected text</p><p>Inspect</p></div>
    </div>
    <div style="position:absolute;right:84px;top:112px">${popup('selected', 424)}</div>
  </div>`);

await picture(out('screenshot-3.png'), 1280, 800, 'stack', `
  <h1 style="font-size:56px">PRO tools, all free</h1>
  <div class="row" style="align-items:start;gap:28px">${popup('tools-1', 372)}${popup('tools-2', 372)}${popup('tools-3', 372)}</div>`);

await picture(out('screenshot-4.png'), 1280, 800, 'stack', `
  <h1 style="font-size:56px">Two looks, six languages</h1>
  <div class="row" style="align-items:start;gap:20px">${popup('simple-light', 288)}${popup('hindi', 288)}${popup('spanish', 288)}${popup('german', 288)}</div>`);

await picture(out('screenshot-5.png'), 1280, 800, 'two', `
  <div><h1>Your text stays on your device</h1><ul class="points"><li>No server, it works offline</li><li>No access to the pages you visit</li><li>Reads a selection only when you ask</li><li>No tracking, no advertising</li></ul></div>
  ${popup('new-dark', 470)}`);

await picture(out('promo-440x280.png'), 440, 280, '', `
  <div class="row" style="gap:0"><img class="icon" src="${icon}" width="176" height="176" alt="" style="position:relative;z-index:1"><div class="band" style="margin-left:-14px;padding:16px 26px 20px 38px;border-width:4px;font-size:76px;text-shadow:5px 5px 0 var(--coral)">123</div></div>`);

await picture(out('promo-1400x560.png'), 1400, 560, '', `
  <div style="position:relative;height:100%">
    <div style="position:absolute;left:92px;top:118px"><div class="row" style="justify-content:start;gap:0"><img class="icon" src="${icon}" width="176" height="176" alt="" style="position:relative;z-index:1"><div class="band" style="margin-left:-14px;padding:20px 40px 24px 50px;font-size:88px">123</div></div><h1 style="margin-top:42px;font-size:62px">Text Insights Counter</h1></div>
    <div style="position:absolute;left:838px;top:64px">${popup('simple-light', 340)}</div>
    <div style="position:absolute;left:986px;top:128px">${popup('new-light', 380)}</div>
  </div>`);

// imshyam.in tells the story of the project, with its own sentence in the box
await photo('portfolio', 'new', 'light', 'Everything I build starts with one line. Then it becomes a screen, an app, and one day something people use on a Monday morning without thinking about it. That is the part I like most.');
writeFileSync(out('popup-for-portfolio.png'), readFileSync(photoFile('portfolio')));

await close();
