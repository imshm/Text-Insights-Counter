import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, extensionDir, test } from './fixtures.js';

const manifest = readFileSync(path.join(extensionDir, 'manifest.json'), 'utf8');

/** The parts of the 1.1.0 manifest that Chrome looks at when it decides what to ask the user. */
const VERSION_1_1_0 = JSON.stringify({
  manifest_version: 3, name: 'Text Insights Counter', version: '1.1.0',
  permissions: ['activeTab', 'contextMenus', 'storage'],
  host_permissions: ['<all_urls>'],
  background: { service_worker: 'background.js' },
  content_scripts: [{ matches: ['<all_urls>'], js: ['content.js'] }],
});

const warnings = (worker, text) => worker.evaluate((json) => chrome.management.getPermissionWarningsByManifest(json), text);

test('installing shows no warning', async ({ worker }) => {
  expect(await warnings(worker, manifest)).toEqual([]);
});

test('updating from 1.1.0 asks for nothing new', async ({ worker }) => {
  const before = await warnings(worker, VERSION_1_1_0);
  expect(before).toEqual(['Read and change all your data on all websites']);
  expect((await warnings(worker, manifest)).filter((warning) => !before.includes(warning))).toEqual([]);
});

test('no script of the extension runs on websites', async () => {
  expect(JSON.parse(manifest).content_scripts ?? []).toEqual([]);
  expect(JSON.parse(manifest).host_permissions ?? []).toEqual([]);
});

test('a website can not open files of the extension', async ({ context, extensionId, site }) => {
  const page = await context.newPage();
  await page.goto(site.url);
  const opened = await page.evaluate((url) => fetch(url).then(() => true, () => false), `chrome-extension://${extensionId}/privacy.html`);
  expect(opened).toBe(false);
});
