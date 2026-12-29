// Every test gets its own Chromium with the real extension in it. Google Chrome ignores --load-extension, Playwright's Chromium and Microsoft Edge do not.
import http from 'node:http';
import path from 'node:path';
import { test as base, chromium, expect } from '@playwright/test';

export { expect };
/** `EXTENSION_DIR=dist/unpacked pnpm test:browser` tests what is really in the zip. */
export const extensionDir = path.resolve(process.env.EXTENSION_DIR ?? path.join(import.meta.dirname, '../../extension'));

/** `BROWSER_PATH=<the program>` runs the tests in Microsoft Edge instead. */
const other = process.env.BROWSER_PATH;
export const browserToTest = other ? { executablePath: other, headless: false } : { channel: 'chromium' };
export const browserArgs = other ? ['--headless=new', '--no-first-run'] : [];

const PAGE = `<!doctype html><meta charset="utf-8"><title>A page</title>
<p>First line of the page.</p><p>Second line, with more words.</p>
<iframe srcdoc="<p>Text in a frame.</p>"></iframe>`;

export const test = base.extend({
  /** The look of the popup, set for the whole run in playwright.config.js. */
  look: ['simple', { option: true }],

  /** Where the extension is loaded from. */
  folder: [extensionDir, { option: true }],

  context: async ({ colorScheme, contextOptions, folder }, use) => {
    const context = await chromium.launchPersistentContext('', {
      ...browserToTest,
      viewport: { width: 400, height: 600 },
      colorScheme,
      ...contextOptions,
      args: [...browserArgs, `--disable-extensions-except=${folder}`, `--load-extension=${folder}`, '--enable-unsafe-extension-debugging'],
    });
    // The tests must not touch the real clipboard of the computer they run on.
    await context.addInitScript(() => {
      navigator.clipboard.writeText = async (text) => { window.copied = text; };
    });
    await use(context);
    await context.close();
  },

  worker: async ({ context }, use) => {
    await use(context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker')));
  },

  extensionId: async ({ worker }, use) => {
    await use(new URL(worker.url()).host);
  },

  /** Opens the popup as a page. `saved` is what the storage of the extension already holds. */
  openPopup: async ({ context, worker, extensionId, look }, use) => {
    await use(async (saved = {}, prepare = () => {}) => {
      // The real background script also writes down when a text came in.
      const values = { ...(look === 'new' && { look }), ...('savedText' in saved && { savedAt: Date.now() }), ...saved };
      await worker.evaluate((all) => chrome.storage.local.set(all), values);
      const page = await context.newPage();
      await prepare(page);
      await page.goto(`chrome-extension://${extensionId}/popup.html`);
      return page;
    });
  },

  /** A small website that remembers what was asked of it. */
  site: async ({}, use) => {
    const requests = [];
    const server = http.createServer((request, response) => {
      requests.push(request.url);
      response.setHeader('content-type', 'text/html; charset=utf-8');
      response.end(PAGE);
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    await use({ url: `http://127.0.0.1:${server.address().port}/`, requests });
    server.closeAllConnections();
    server.close();
  },
});

export const number = (page, name) => page.locator(`#${name}-count .count-value`);

/**
 * Clicks on the words of a box or a choice, like a person. The box itself is drawn by its label. Playwright waits until the label
 * stands still. A forced click on the box does not, and misses it when a block above is still growing.
 */
export const clickLabelOf = (page, box) => page.locator('label').filter({ has: page.locator(box) }).click();

/** The PRO switch, however it is drawn. */
export async function switchPro(page, on) {
  const toggle = page.locator('#pro-toggle');
  await expect(toggle).toBeEnabled();
  if ((await toggle.isChecked()) !== on) await toggle.evaluate((input) => input.click());
}

/** 1.1.0 shows a loading screen before the PRO part works. */
export async function proReady(page) {
  await expect(page.locator('#flesch-score')).not.toHaveText('-');
  await expect(page.locator('.loading-overlay')).toHaveCount(0);
}

export const PRO = { proStatus: 'active' };
