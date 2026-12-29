// Makes the pictures for both stores from the real extension, in every language, and the one for imshyam.in.
//   node tools/pictures.mjs          all languages
//   node tools/pictures.mjs de fr    only these
// They go to store/screenshots/<language>/. The small tile has no words, so there is one for all.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { LANGUAGES } from '../extension/lib/languages.js';
import { close, icon, photo, photoFile, picture, popup } from './photos.mjs';
import { PICTURE_TEXTS } from './picture-texts.mjs';

const chosen = process.argv.slice(2);
const store = path.join(import.meta.dirname, '../store');
const taken = new Set();

/** The popup with the saying, in one of the looks. Several pictures show the same one. */
async function saying(language, look, theme) {
  const name = `${language}-${look}-${theme}`;
  if (!taken.has(name)) await photo(name, look, theme, PICTURE_TEXTS[language].tree, { language });
  taken.add(name);
  return name;
}

for (const language of chosen.length ? chosen : Object.keys(LANGUAGES)) {
  const t = PICTURE_TEXTS[language];
  const folder = path.join(store, 'screenshots', language);
  mkdirSync(folder, { recursive: true });
  const write = (name, width, height, style, html) => picture(path.join(folder, `${name}.png`), width, height, style, html, language);
  const storyOf = ({ before, selected, after }) => [before, selected, after].join(' ');

  await write(1, 1280, 800, 'two', `
    <div><p class="tag">${t.free}</p><h1 data-fit="290">${t.typing}</h1><p>${t.typingAbout}</p></div>
    ${popup(await saying(language, 'simple', 'light'), 474)}`);

  await photo('selected', 'simple', 'light', t.story.selected, { language });
  await write(2, 1280, 800, '', `
    <div style="position:relative;height:100%;padding:52px 0 0 64px">
      <h1 style="font-size:54px;width:690px;white-space:nowrap" data-fit="80">${t.rightClick}</h1>
      <div class="paper" style="position:absolute;left:64px;right:64px;top:148px;bottom:-20px;padding:34px 470px 0 44px">
        <h2 style="margin-bottom:12px;font:700 33px/1.2 var(--font-body)">${t.story.title}</h2>
        <p>${t.story.before} <mark>${t.story.selected}</mark></p>
        <div class="menu" data-below="mark" style="position:absolute;right:452px"><p>${t.menu[0]}</p><p>${t.menu[1]}</p><p class="is-ours"><img class="icon" src="${icon}" width="20" height="20" alt="">${LANGUAGES[language].menu}</p><p>${t.menu[2]}</p></div>
      </div>
      <div style="position:absolute;right:84px;top:112px">${popup('selected', 424)}</div>
    </div>`);

  // The score for readability only exists for English, so in every language the text behind it is the English one.
  await photo('tools-1', 'simple', 'light', storyOf(PICTURE_TEXTS.en.story), { language, pro: true, sections: [1, 2] });
  await photo('tools-2', 'simple', 'light', storyOf(t.story), { language, pro: true, sections: [3] });
  await photo('tools-3', 'simple', 'light', storyOf(t.story), { language, pro: true, sections: [5, 6] });
  await write(3, 1280, 800, 'stack', `
    <h1 style="font-size:56px">${t.tools}</h1>
    <div class="row" style="align-items:start;gap:28px">${popup('tools-1', 372)}${popup('tools-2', 372)}${popup('tools-3', 372)}</div>`);

  // The own language first, then three others.
  const others = [['hi', 'simple', 'dark'], ['es', 'new', 'light'], ['de', 'new', 'dark']].map(([code, ...look]) => [code === language ? 'en' : code, ...look]);
  const popups = [];
  for (const one of [[language, 'simple', 'light'], ...others]) popups.push(popup(await saying(...one), 288));
  await write(4, 1280, 800, 'stack', `
    <h1 style="font-size:56px">${t.looks}</h1>
    <div class="row" style="align-items:start;gap:20px">${popups.join('')}</div>`);

  await write(5, 1280, 800, 'two', `
    <div><h1 data-fit="230">${t.stays}</h1><ul class="points">${t.staysList.map((point) => `<li>${point}</li>`).join('')}</ul></div>
    ${popup(await saying(language, 'new', 'dark'), 470)}`);

  await write('tile-1400x560', 1400, 560, '', `
    <div style="position:relative;height:100%">
      <div style="position:absolute;left:92px;top:118px"><div class="row" style="justify-content:start;gap:0"><img class="icon" src="${icon}" width="176" height="176" alt="" style="position:relative;z-index:1"><div class="band" style="margin-left:-14px;padding:20px 40px 24px 50px;font-size:88px">123</div></div><h1 lang="en" style="margin-top:42px;font-size:62px">Text Insights Counter</h1></div>
      <div style="position:absolute;left:838px;top:64px">${popup(await saying(language, 'simple', 'light'), 340)}</div>
      <div style="position:absolute;left:986px;top:128px">${popup(await saying(language, 'new', 'light'), 380)}</div>
    </div>`);
  console.log(folder);
}

if (!chosen.length) {
  await picture(path.join(store, 'promo-440x280.png'), 440, 280, '', `
    <div class="row" style="gap:0"><img class="icon" src="${icon}" width="176" height="176" alt="" style="position:relative;z-index:1"><div class="band" style="margin-left:-14px;padding:16px 26px 20px 38px;border-width:4px;font-size:76px;text-shadow:5px 5px 0 var(--coral)">123</div></div>`);

  // imshyam.in tells the story of the project, with its own sentence in the box
  await photo('portfolio', 'new', 'light', 'Everything I build starts with one line. Then it becomes a screen, an app, and one day something people use on a Monday morning without thinking about it. That is the part I like most.');
  writeFileSync(path.join(store, 'popup-for-portfolio.png'), readFileSync(photoFile('portfolio')));
}

await close();
