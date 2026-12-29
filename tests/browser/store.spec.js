// The same zip is in two stores. What people see has to fit the one their copy came from, and Microsoft wants no other browser named.
import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { expect, extensionDir, test } from './fixtures.js';

const IN_CHROME_STORE = 'dbpnejmepldfddchgegioimjphpiipho';
/** The public key of the Chrome Web Store for this extension, as it stands in every package from there. With it a folder gets the id of the store. */
const KEY = 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEApQ6IGYA/23yq9FO9jcknnXlHWZpJccukUAvTrCZAocndstdXZO2d+3tdJCneFE0BJqC7sLO0G0VznFpcmx91j6os4dX0oYAQ7B/E4Zd3GGIjUfV++3spx2MqFpQm6F6zU1Z0ZtGLsfZSf8SBPq3pGPHll/ud5SEFnRbBp6UFy8cqgSfhlaAATXMQhVXohDkH6ZLCy0OLtw45h2oQBtPCdwjP2gqg9ju+rpQbQ/q7lmK1BPU7v8OHRHorq2O8lI4N0dgBHMwEMBNdINGbuUW6oMzgIij2OY8mDQ5lRdDaz1geEqMSkt+SopIBUzO3UtBDluxDxS8rmDewqPCJpKQN2QIDAQAB';

const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
const EDGE = `${CHROME} Edg/159.0.0.0`;

/** The folder of the extension, or a copy that has the id of the Chrome Web Store. */
const folderOf = (isFromChromeStore) => async ({}, use, testInfo) => {
  if (!isFromChromeStore) return use(extensionDir);
  const copy = testInfo.outputPath('from-the-chrome-store');
  cpSync(extensionDir, copy, { recursive: true });
  const manifest = path.join(copy, 'manifest.json');
  writeFileSync(manifest, JSON.stringify({ ...JSON.parse(readFileSync(manifest, 'utf8')), key: KEY }));
  return use(copy);
};

for (const { name, userAgent, isFromChromeStore, isEdge } of [
  { name: 'Chrome', userAgent: CHROME, isFromChromeStore: true, isEdge: false },
  { name: 'Chrome, loaded from a folder', userAgent: CHROME, isFromChromeStore: false, isEdge: false },
  { name: 'Edge, from the store of Microsoft', userAgent: EDGE, isFromChromeStore: false, isEdge: true },
  // Edge can install from the Chrome Web Store too. Then a review belongs there.
  { name: 'Edge, from the Chrome Web Store', userAgent: EDGE, isFromChromeStore: true, isEdge: false },
]) {
  test.describe(name, () => {
    test.use({ contextOptions: { userAgent }, folder: folderOf(isFromChromeStore) });

    test('"Rate it" leads to the store the copy came from', async ({ openPopup, extensionId }) => {
      expect(extensionId === IN_CHROME_STORE).toBe(isFromChromeStore);
      const page = await openPopup();
      await expect(page.locator('#rate-link')).toHaveAttribute('href', isEdge
        ? `https://microsoftedge.microsoft.com/addons/detail/${extensionId}`
        : `https://chromewebstore.google.com/detail/text-insights-counter/${IN_CHROME_STORE}/reviews`);
    });

    test('the privacy page names no browser and leads to the policy for this store', async ({ context, extensionId }) => {
      const page = await context.newPage();
      await page.goto(`chrome-extension://${extensionId}/privacy.html`);
      expect(await page.locator('body').innerText()).not.toMatch(/chrome|google|edge/i);
      // only one of the two links is there, also for a screen reader
      await expect(page.getByRole('link', { name: 'the same policy' })).toHaveAttribute('href', `https://textinsights.imshyam.in/privacy${isEdge ? '/edge' : ''}`);
    });
  });
}
