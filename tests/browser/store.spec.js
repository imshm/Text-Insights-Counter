// The same zip is in two stores. What people see has to fit the one their copy came from, and Microsoft wants no other browser named.
import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { LANGUAGES } from '../../extension/lib/languages.js';
import { expect, extensionDir, test } from './fixtures.js';

/** Every store writes its own address for updates into the packages it gives out. That is how a copy knows where it came from. */
const FROM = { chrome: 'https://clients2.google.com/service/update2/crx', edge: 'https://edge.microsoft.com/extensionwebstorebase/v1/crx' };
const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
const EDGE = `${CHROME} Edg/159.0.0.0`;
const EDGE_ON_ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36 EdgA/159.0.0.0';

/** The folder of the extension, or a copy as this store gives it out. */
const folderFrom = (store) => async ({}, use, testInfo) => {
  if (!store) return use(extensionDir);
  const copy = testInfo.outputPath('from-the-store');
  cpSync(extensionDir, copy, { recursive: true });
  const manifest = path.join(copy, 'manifest.json');
  writeFileSync(manifest, JSON.stringify({ ...JSON.parse(readFileSync(manifest, 'utf8')), update_url: FROM[store] }));
  return use(copy);
};

for (const { name, userAgent, from, store } of [
  { name: 'Chrome', userAgent: CHROME, from: 'chrome', store: 'chrome' },
  { name: 'Edge', userAgent: EDGE, from: 'edge', store: 'edge' },
  // Edge can install from the Chrome Web Store too. Then a review belongs there.
  { name: 'Edge with a copy from the Chrome Web Store', userAgent: EDGE, from: 'chrome', store: 'chrome' },
  { name: 'Edge that says it is Chrome', userAgent: CHROME, from: 'edge', store: 'edge' },
  // Whoever checks the extension for a store may load it from a folder. Then the browser decides.
  { name: 'Chrome with a folder', userAgent: CHROME, from: null, store: 'chrome' },
  { name: 'Edge with a folder', userAgent: EDGE, from: null, store: 'edge' },
  { name: 'Edge on Android with a folder', userAgent: EDGE_ON_ANDROID, from: null, store: 'edge' },
  { name: 'the browser that runs this test, with a folder', userAgent: undefined, from: null, store: process.env.BROWSER_PATH?.includes('Edge') ? 'edge' : 'chrome' },
]) {
  test.describe(name, () => {
    test.use({ contextOptions: { userAgent }, folder: folderFrom(from) });

    test('"Rate it" leads to the store the copy came from', async ({ openPopup, extensionId }) => {
      const page = await openPopup();
      await expect(page.locator('#rate-link')).toHaveAttribute('href', store === 'edge'
        ? `https://microsoftedge.microsoft.com/addons/detail/${extensionId}`
        : 'https://chromewebstore.google.com/detail/text-insights-counter/dbpnejmepldfddchgegioimjphpiipho/reviews');
    });

    test('the privacy page names no browser and leads to the policy for this store', async ({ context, extensionId }) => {
      const page = await context.newPage();
      await page.goto(`chrome-extension://${extensionId}/privacy.html`);
      expect(await page.locator('body').innerText()).not.toMatch(/chrome|google|edge/i);
      // only one of the two links is there, also for a screen reader
      await expect(page.getByRole('link', { name: 'the same policy' })).toHaveAttribute('href', `https://textinsights.imshyam.in/privacy${store === 'edge' ? '/edge' : ''}`);
    });
  });
}

test('somebody who does not read English finds the policy in the own language', async ({ context, worker, extensionId }) => {
  for (const code of ['de', 'hi', 'en']) {
    await worker.evaluate((language) => chrome.storage.local.set({ language }), code);
    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/privacy.html`);
    const own = page.getByRole('link', { name: LANGUAGES[code].name, exact: true });
    if (code === 'en') {
      await expect(page.getByRole('link', { name: 'the same policy' })).toBeVisible();
      await expect(own).toHaveCount(0);
    } else {
      await expect(own).toHaveAttribute('href', new RegExp(`^https://textinsights\\.imshyam\\.in/${code}/privacy(/edge)?$`));
      await expect(own).toHaveAttribute('lang', code);
    }
    await page.close();
  }
});
