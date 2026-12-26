// Photographs the popup, to look at it after a change: both looks, light and dark, without and with the PRO tools.
//   pnpm look          in English
//   pnpm look de hi    in these languages
// It prints the pictures it made, one for every language.
import { mkdirSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { LANGUAGES } from '../extension/lib/languages.js';

const root = path.join(import.meta.dirname, '..');
const extension = path.join(root, 'extension');
const wanted = process.argv.slice(2);
const unknown = wanted.filter((code) => !(code in LANGUAGES));
if (unknown.length) throw new Error(`No such language: ${unknown.join(', ')}. There are ${Object.keys(LANGUAGES).join(', ')}.`);

const examples = JSON.parse(readFileSync(path.join(root, 'tests/unit/sentences.json'), 'utf8'));
const textIn = (code) => (examples[code]?.slice(0, 3).map(({ text }) => text).join('\n\n')
  ?? 'The best time to plant a tree was twenty years ago. The second best time is now! 🌳\n\nDr. Smith planted 3 trees. Will you plant one, too?');

const out = path.join(os.tmpdir(), 'text-insights-look');
mkdirSync(out, { recursive: true });
const context = await chromium.launchPersistentContext('', { channel: 'chromium', deviceScaleFactor: 1.5, args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`] });
const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
const popup = `chrome-extension://${new URL(worker.url()).host}/popup.html`;

for (const language of wanted.length ? wanted : ['en']) {
  const text = textIn(language);
  const pictures = [];
  for (const proStatus of ['inactive', 'active']) {
    for (const look of ['simple', 'new']) {
      for (const theme of ['light', 'dark']) {
        await worker.evaluate((values) => chrome.storage.local.set(values), {
          language, look, theme, proStatus, savedText: text, savedAt: Date.now(),
          textHistory: [{ id: 'b', text: `${text} ${text}`, savedAt: Date.now() }, { id: 'a', text, savedAt: Date.now() - 1e8 }],
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.setViewportSize({ width: look === 'new' ? 400 : 380, height: 300 });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(popup);
        await page.evaluate(() => document.fonts.ready);
        pictures.push({ data: (await page.screenshot({ fullPage: true })).toString('base64'), pro: proStatus === 'active' });
        if (errors.length) console.log(`${language}, ${look}, ${theme}: ${errors.join(', ')}`);
        await page.close();
      }
    }
  }
  for (const pro of [false, true]) {
    const sheet = await context.newPage();
    await sheet.setViewportSize({ width: 1640, height: 300 });
    await sheet.setContent(`<body style="margin:0;display:flex;align-items:start;gap:16px;padding:16px;background:#c8c8c8">${pictures.filter((one) => one.pro === pro).map(({ data }) => `<img src="data:image/png;base64,${data}" style="width:390px">`).join('')}</body>`);
    const file = path.join(out, `${language}${pro ? '-pro' : ''}.png`);
    await sheet.screenshot({ path: file, fullPage: true });
    console.log(file);
    await sheet.close();
  }
}
await context.close();
