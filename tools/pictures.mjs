// Makes all pictures from the real extension: for the store, for the website and for imshyam.in.
//   node tools/pictures.mjs            writes store/*.png
//   node tools/pictures.mjs --website  also writes the pictures of the website in the folder next to this one
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { svg } from './icons.mjs';

const root = path.join(import.meta.dirname, '..');
const extension = path.join(root, 'extension');
const store = path.join(root, 'store');
const website = path.join(root, '../textinsights-website');

const TREE = 'The best time to plant a tree was twenty years ago. The second best time is now! 🌳\n\nDr. Smith planted 3 trees. Will you plant one, too?';
const PARAGRAPH = 'In spring the numbers grow quickly. In autumn they become smaller again, and he writes that down too. Nobody asked him to do it. He simply believes that careful counting is a quiet way of paying attention.';
const STORY = `Every morning the old gardener walks through the park with a small notebook. He counts the trees, the birds and the people on the benches. ${PARAGRAPH} Last year he planted 14 young trees near the river. This year he wants to plant 20 more trees.`;
const SAVED = [
  { id: 'b', savedAt: Date.UTC(2026, 11, 26, 9, 30), text: 'Dear neighbours, our park needs more trees. We want to plant twenty of them this spring. Who has an hour on Saturday to help us?' },
  { id: 'a', savedAt: Date.UTC(2026, 11, 25, 17, 5), text: 'Dear neighbours, our park needs more trees. Who wants to help?' },
];

const context = await chromium.launchPersistentContext('', {
  channel: 'chromium', deviceScaleFactor: 2, viewport: { width: 400, height: 300 }, timezoneId: 'UTC', locale: 'en-US',
  args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
});
const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
const popupUrl = `chrome-extension://${new URL(worker.url()).host}/popup.html`;
const shots = mkdtempSync(path.join(os.tmpdir(), 'pictures-'));

/** A photo of the popup. `from` and `to` cut out the part between two blocks. */
async function photo(name, look, theme, savedText, { pro = false, sections = null, focus = false, language = 'en' } = {}) {
  await worker.evaluate((values) => chrome.storage.local.set(values), { language, look, theme, savedText, savedAt: Date.now(), proStatus: pro ? 'active' : 'inactive', textHistory: SAVED });
  const page = await context.newPage();
  await page.setViewportSize({ width: look === 'new' ? 400 : 380, height: 300 });
  await page.emulateMedia({ reducedMotion: 'reduce' }); // no bar that is still growing
  await page.goto(popupUrl);
  await page.evaluate(() => document.fonts.ready);
  if (!focus) await page.evaluate(() => document.activeElement.blur());
  if (sections) await page.evaluate((keep) => document.querySelectorAll('#pro > *').forEach((block, index) => { block.hidden = !keep.includes(index); }), sections);
  const file = path.join(shots, `${name}.png`);
  if (sections) {
    // only the tools, with the space of the popup around them
    const box = await page.evaluate((keep) => {
      const all = [...document.querySelectorAll('#pro > *')];
      const first = all[keep[0]].getBoundingClientRect();
      const last = all[keep.at(-1)].getBoundingClientRect();
      return { y: first.top + scrollY - 13, height: last.bottom - first.top + 26 };
    }, sections);
    await page.screenshot({ path: file, fullPage: true, clip: { x: 0, width: look === 'new' ? 400 : 380, ...box } });
  } else {
    await page.screenshot({ path: file, fullPage: true });
  }
  await page.close();
}

await photo('simple-light', 'simple', 'light', TREE);
await photo('simple-dark', 'simple', 'dark', TREE);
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

// ---------------------------------------------------------------- putting them on the cutting mat

const css = readFileSync(path.join(extension, 'look.css'), 'utf8').replace(/url\("fonts\/([^"]+)"\)/g, (_, file) => `url("data:font/woff2;base64,${readFileSync(path.join(extension, 'fonts', file)).toString('base64')}")`);
const image = (name) => `data:image/png;base64,${readFileSync(path.join(shots, `${name}.png`)).toString('base64')}`;
const icon = `data:image/svg+xml;base64,${Buffer.from(svg()).toString('base64')}`;

const STYLE = `
  body { width: 100vw; height: 100vh; overflow: hidden; display: grid; align-items: center; color: var(--on-mat); }
  h1 { font-size: 66px; line-height: 1.08; text-shadow: 4px 4px 0 var(--shade); }
  p { font: 500 27px/1.42 var(--font-body); }
  h1 + p { margin-top: 22px; }
  .popup { display: block; border: 3px solid var(--line); box-shadow: 10px 10px 0 var(--shade); }
  .tag { width: fit-content; margin-bottom: 26px; padding: 7px 16px 9px; border: 3px solid var(--line); box-shadow: 4px 4px 0 var(--shade); background: var(--mustard); color: var(--ink); font: 400 21px/1.2 var(--font-px); transform: rotate(-1.5deg); }
  .two { grid-template-columns: 1fr auto; gap: 60px; padding: 0 84px 0 76px; }
  .row { display: flex; align-items: center; justify-content: center; gap: 34px; }
  .stack { align-content: center; justify-items: center; gap: 34px; text-align: center; }
  .icon { image-rendering: pixelated; display: block; }
  .points { display: grid; gap: 16px; margin-top: 28px; }
  .points li { position: relative; padding-left: 38px; font: 500 27px/1.35 var(--font-body); }
  .points li::before { content: ""; position: absolute; left: 0; top: 8px; width: 18px; height: 18px; border: 3px solid var(--line); background: var(--mustard); }
  .paper { border: 3px solid var(--line); box-shadow: 10px 10px 0 var(--shade); background: #fff; color: #1b2040; }
  .paper p { font: 400 23px/1.65 var(--font-body); }
  mark { background: #b4d5fe; color: inherit; }
  .menu { width: 296px; padding: 8px 0; border: 1px solid #c9ccd1; border-radius: 9px; box-shadow: 0 6px 22px #0000003d; background: #fff; }
  .menu p { display: flex; align-items: center; gap: 11px; padding: 6px 18px; font: 400 18px/1.35 system-ui, sans-serif; color: #202124; }
  .menu .is-ours { background: #e8f0fe; font-weight: 600; }
  .band { padding: 26px 44px 30px; border: 5px solid var(--line); background: var(--band); font: 800 108px/1 var(--font-mono); letter-spacing: -0.03em; text-shadow: 8px 8px 0 var(--coral); color: #f7ecd6; }
`;

async function picture(file, width, height, bodyClass, html) {
  const page = await context.newPage();
  const session = await context.newCDPSession(page);
  // The store wants exactly this many pixels, so one pixel of the page has to be one pixel of the picture.
  await session.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await page.setContent(`<!doctype html><html data-theme="light"><head><meta charset="utf-8"><style>${css}${STYLE}</style></head><body class="${bodyClass}">${html}</body></html>`);
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((one) => one.decode())]));
  const { data } = await session.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(file, Buffer.from(data, 'base64'));
  await page.close();
}

const popup = (name, width) => `<img class="popup" src="${image(name)}" width="${width}" alt="">`;
const out = (name) => path.join(store, name);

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

writeFileSync(out('popup-for-portfolio.png'), readFileSync(path.join(shots, 'new-light.png')));

if (process.argv.includes('--website')) {
  await picture(path.join(website, 'src/app/opengraph-image.png'), 1200, 630, 'two', `
    <div><div class="row" style="justify-content:start;gap:20px;margin-bottom:34px"><img class="icon" src="${icon}" width="80" height="80" alt=""><b style="font:700 34px/1.1 var(--font-pix)">Text Insights Counter</b></div><h1 style="font-size:88px">Count<br>your text</h1><p style="font-size:29px">Right here, or on any page with the free Chrome extension.</p></div>
    <div style="align-self:start;margin-top:56px">${popup('new-light', 440)}</div>`);
  const { execFileSync } = await import('node:child_process');
  for (const name of ['simple-light', 'simple-dark', 'new-light', 'new-dark']) execFileSync('cwebp', ['-quiet', '-q', '86', path.join(shots, `${name}.png`), '-o', path.join(website, `src/pictures/popup-${name}.webp`)]);
}

await context.close();
rmSync(shots, { recursive: true });
