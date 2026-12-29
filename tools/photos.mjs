// Takes photos of the popup of the real extension, and puts them on larger pictures in the look of the website.
// Used by pictures.mjs (the stores) and website-pictures.mjs. What stands in the pictures is in picture-texts.mjs.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { svg } from './icons.mjs';
import { PICTURE_TEXTS } from './picture-texts.mjs';

const extension = path.join(import.meta.dirname, '../extension');

const saved = ([second, first]) => [{ id: 'b', savedAt: Date.UTC(2026, 11, 26, 9, 30), text: second }, { id: 'a', savedAt: Date.UTC(2026, 11, 25, 17, 5), text: first }];

const context = await chromium.launchPersistentContext('', {
  channel: 'chromium', deviceScaleFactor: 2, viewport: { width: 400, height: 300 }, timezoneId: 'UTC', locale: 'en-US',
  // Drawn with the graphics card, now and then a letter came out half filled, and no two runs gave the same pictures.
  args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`, '--disable-gpu'],
});
const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
const popupUrl = `chrome-extension://${new URL(worker.url()).host}/popup.html`;
const shots = mkdtempSync(path.join(os.tmpdir(), 'pictures-'));
const photoFile = (name) => path.join(shots, `${name}.png`);

/** A photo of the popup. With `sections` it shows only these blocks of the PRO tools. */
async function photo(name, look, theme, savedText, { pro = false, sections = null, focus = false, language = 'en' } = {}) {
  await worker.evaluate((values) => chrome.storage.local.set(values), { language, look, theme, savedText, savedAt: Date.now(), proStatus: pro ? 'active' : 'inactive', textHistory: saved(PICTURE_TEXTS[language].saved) });
  const page = await context.newPage();
  await page.setViewportSize({ width: look === 'new' ? 400 : 380, height: 300 });
  await page.emulateMedia({ reducedMotion: 'reduce' }); // no bar that is still growing
  await page.goto(popupUrl);
  await page.evaluate(() => document.fonts.ready);
  if (!focus) await page.evaluate(() => document.activeElement.blur());
  if (sections) await page.evaluate((keep) => document.querySelectorAll('#pro > *').forEach((block, index) => { block.hidden = !keep.includes(index); }), sections);
  const file = photoFile(name);
  if (!sections && await page.locator('#text-input').evaluate((box) => box.scrollHeight - box.clientHeight > 10)) console.warn(`${name}, ${language}: the text is longer than the box`);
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

// ---------------------------------------------------------------- putting them on the cutting mat

const css = readFileSync(path.join(extension, 'look.css'), 'utf8').replace(/url\("fonts\/([^"]+)"\)/g, (_, file) => `url("data:font/woff2;base64,${readFileSync(path.join(extension, 'fonts', file)).toString('base64')}")`);
const image = (name) => `data:image/png;base64,${readFileSync(photoFile(name)).toString('base64')}`;
const icon = `data:image/svg+xml;base64,${Buffer.from(svg()).toString('base64')}`;

const STYLE = `
  body { width: 100vw; height: 100vh; overflow: hidden; display: grid; align-items: center; color: var(--on-mat); }
  h1 { font-size: 66px; line-height: 1.08; text-wrap: balance; text-shadow: 4px 4px 0 var(--shade); }
  p { font: 500 27px/1.42 var(--font-body); text-wrap: pretty; }
  h1 + p { margin-top: 22px; }
  h1:lang(hi) { font-family: var(--font-body); font-weight: 800; line-height: 1.25; } /* the pixel letters have no Hindi */
  .popup { display: block; border: 3px solid var(--line); box-shadow: 10px 10px 0 var(--shade); }
  .tag { width: fit-content; margin-bottom: 26px; padding: 7px 16px 9px; border: 3px solid var(--line); box-shadow: 4px 4px 0 var(--shade); background: var(--mustard); color: var(--ink); font: 400 21px/1.2 var(--font-px); transform: rotate(-1.5deg); }
  .tag:lang(hi) { font: 700 23px/1.35 var(--font-body); }
  .two { grid-template-columns: minmax(0, 1fr) auto; gap: 60px; padding: 0 84px 0 76px; }
  .row { display: flex; align-items: center; justify-content: center; gap: 34px; }
  .stack { align-content: center; justify-items: center; gap: 34px; text-align: center; }
  .icon { image-rendering: pixelated; display: block; }
  .points { display: grid; gap: 16px; margin-top: 28px; }
  .points li { position: relative; padding-left: 38px; font: 500 27px/1.35 var(--font-body); }
  .points li::before { content: ""; position: absolute; left: 0; top: 8px; width: 18px; height: 18px; border: 3px solid var(--line); background: var(--mustard); }
  .paper { border: 3px solid var(--line); box-shadow: 10px 10px 0 var(--shade); background: #fff; color: #1b2040; }
  .paper p { font: 400 23px/1.65 var(--font-body); }
  mark { background: #b4d5fe; color: inherit; }
  .menu { min-width: 296px; width: max-content; padding: 8px 0; border: 1px solid #c9ccd1; border-radius: 9px; box-shadow: 0 6px 22px #0000003d; background: #fff; }
  .menu p { display: flex; align-items: center; gap: 11px; padding: 6px 18px; font: 400 18px/1.35 system-ui, sans-serif; color: #202124; }
  .menu .is-ours { background: #e8f0fe; font-weight: 600; }
  .band { padding: 26px 44px 30px; border: 5px solid var(--line); background: var(--band); font: 800 108px/1 var(--font-mono); letter-spacing: -0.03em; text-shadow: 8px 8px 0 var(--coral); color: #f7ecd6; }
`;

/** Writes a picture. A headline with data-fit="300" gets smaller until it is at most 300 pixels high. An element with data-below="mark" goes under the end of the marked text. */
async function picture(file, width, height, bodyClass, html, language = 'en') {
  const page = await context.newPage();
  const session = await context.newCDPSession(page);
  // The store wants exactly this many pixels, so one pixel of the page has to be one pixel of the picture.
  await session.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await page.setContent(`<!doctype html><html lang="${language}" data-theme="light"><head><meta charset="utf-8"><style>${css}${STYLE}</style></head><body class="${bodyClass}">${html}</body></html>`);
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((one) => one.decode())]));
  await page.evaluate(() => document.querySelectorAll('[data-fit]').forEach((one) => {
    for (let size = parseFloat(getComputedStyle(one).fontSize); size > 20 && (one.scrollWidth > one.clientWidth || one.offsetHeight > Number(one.dataset.fit)); size -= 1) one.style.fontSize = `${size}px`;
  }));
  await page.evaluate(() => document.querySelectorAll('[data-below]').forEach((one) => {
    one.style.top = `${document.querySelector(one.dataset.below).getBoundingClientRect().bottom - one.offsetParent.getBoundingClientRect().top + 26}px`;
  }));
  const { data } = await session.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(file, Buffer.from(data, 'base64'));
  await page.close();
}

const popup = (name, width) => `<img class="popup" src="${image(name)}" width="${width}" alt="">`;

async function close() {
  await context.close();
  rmSync(shots, { recursive: true });
}

export { close, icon, photo, photoFile, picture, popup };
