// The real toolbar popup, opened by the real background script. Chrome's own menu can not be clicked from a test,
// so the click event is sent by hand. The permission that a real click gives (activeTab) comes from a real icon click.
import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { browserArgs, browserToTest, expect, extensionDir, test } from './fixtures.js';

const click = (worker, info) => worker.evaluate(async (details) => {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  chrome.contextMenus.onClicked.dispatch({ menuItemId: 'countSelectedText', editable: false, frameId: 0, ...details }, tab);
}, info);

/** A page of the extension in another tab can look into the open popup. */
async function lookInto(context, extensionId) {
  const inside = await context.newPage();
  await inside.goto(`chrome-extension://${extensionId}/privacy.html`);
  return () => inside.evaluate(() => {
    const [popup] = chrome.extension.getViews({ type: 'popup' });
    if (!popup?.document.querySelector('#text-input')) return null;
    const count = (name) => popup.document.querySelector(`#${name}-count .count-value`).textContent;
    return { text: popup.document.querySelector('#text-input').value, words: count('word'), paragraphs: count('para') };
  });
}

async function allowTab(context, extensionId, page) {
  const browser = await context.browser().newBrowserCDPSession();
  const { targetInfos } = await browser.send('Target.getTargets', { filter: [{ type: 'tab' }] });
  const { targetId } = targetInfos.find((target) => target.url === page.url());
  await browser.send('Extensions.triggerAction', { id: extensionId, targetId });
}

const selectAll = (page) => page.evaluate(() => getSelection().selectAllChildren(document.body));

test('shows the numbers of the selected text, not of the text saved before', async ({ context, worker, extensionId, site }) => {
  await worker.evaluate(() => chrome.storage.local.set({ savedText: 'an old text with exactly eight words inside' }));
  const page = await context.newPage();
  await page.goto(site.url);
  const popup = await lookInto(context, extensionId);
  await page.bringToFront();
  await selectAll(page);
  await click(worker, { selectionText: 'First line of the page. Second line, with more words.' });
  await expect.poll(popup).toMatchObject({ text: /First line/ });
  await page.waitForTimeout(1200);
  expect(await popup()).toMatchObject({ words: '10' });
});

test('keeps the line breaks of the page', async ({ context, worker, extensionId, site }) => {
  const page = await context.newPage();
  await page.goto(site.url);
  const popup = await lookInto(context, extensionId);
  await page.bringToFront();
  await selectAll(page);
  await allowTab(context, extensionId, page);
  await click(worker, { selectionText: 'First line of the page. Second line, with more words.' });
  await expect.poll(popup).toMatchObject({ text: /page\.\n+Second/, paragraphs: '2', words: '10' });
});

test('works on a page that lets no extension in', async ({ context, worker, extensionId }) => {
  const page = await context.newPage();
  await page.goto('chrome://version');
  const popup = await lookInto(context, extensionId);
  await page.bringToFront();
  await click(worker, { selectionText: 'Three words here' });
  await expect.poll(popup).toMatchObject({ text: 'Three words here', words: '3' });
});

test('works when the storage is full', async ({ context, worker, extensionId, site }) => {
  await worker.evaluate(() => chrome.storage.local.set({ savedText: 'old', filler: 'x'.repeat(chrome.storage.local.QUOTA_BYTES - 60) }));
  const page = await context.newPage();
  await page.goto(site.url);
  const popup = await lookInto(context, extensionId);
  await page.bringToFront();
  await click(worker, { selectionText: 'First line of the page. Second line, with more words.' });
  await expect.poll(popup).toMatchObject({ text: /First line/, words: '10' });
});

test('puts the words of the selected text on the icon', async ({ context, worker, site }) => {
  await worker.evaluate(() => chrome.storage.local.set({ savedText: 'old' }));
  const page = await context.newPage();
  await page.goto(site.url);
  await selectAll(page);
  await click(worker, { selectionText: 'First line of the page. Second line, with more words.' });
  await expect.poll(() => worker.evaluate(() => chrome.action.getBadgeText({}))).toBe('10');
});

test.describe('in a browser that has no right-click menu for extensions, like Edge on Android', () => {
  test.use({
    folder: async ({}, use, testInfo) => {
      const copy = testInfo.outputPath('without-menu');
      cpSync(extensionDir, copy, { recursive: true });
      const file = path.join(copy, 'manifest.json');
      const manifest = JSON.parse(readFileSync(file, 'utf8'));
      // Without the permission the extension does not get chrome.contextMenus, as in a browser that does not have it.
      writeFileSync(file, JSON.stringify({ ...manifest, permissions: manifest.permissions.filter((name) => name !== 'contextMenus') }));
      await use(copy);
    },
  });

  test('the background script starts all the same and puts the words of the saved text on the icon', async ({ worker }) => {
    expect(await worker.evaluate(() => typeof chrome.contextMenus)).toBe('undefined');
    await expect.poll(() => worker.evaluate(() => globalThis.serviceWorker.state)).toBe('activated');
    await worker.evaluate(() => chrome.storage.local.set({ savedText: 'one two three', language: 'de' }));
    await worker.evaluate(() => chrome.runtime.onInstalled.dispatch({ reason: 'install' }));
    await expect.poll(() => worker.evaluate(() => chrome.action.getBadgeText({}))).toBe('3');
  });
});

test('the menu entry is there after an update, also when the storage can not be read', async ({ worker }) => {
  // This fresh copy is just being installed. Its own entry has to be there first, or it would be counted too.
  await expect.poll(() => worker.evaluate(() => new Promise((done) => { chrome.contextMenus.update('countSelectedText', {}, () => done(!chrome.runtime.lastError)); }))).toBe(true);
  const made = await worker.evaluate(async () => {
    const titles = [];
    chrome.contextMenus.create = ({ title }) => titles.push(title);
    chrome.storage.local.get = () => Promise.reject(new Error('broken on purpose'));
    chrome.runtime.onInstalled.dispatch({ reason: 'update', previousVersion: '2.0.0' });
    await new Promise((resolve) => setTimeout(resolve, 200));
    return titles;
  });
  expect(made).toEqual(['Count selected text']);
});

test('works in a tab that was open before the install', async ({ site }) => {
  const context = await chromium.launchPersistentContext('', {
    ...browserToTest,
    ignoreDefaultArgs: ['--disable-extensions'],
    args: [...browserArgs, '--enable-unsafe-extension-debugging'],
  });
  try {
    const page = await context.newPage();
    await page.goto(site.url);
    await selectAll(page);
    const browser = await context.browser().newBrowserCDPSession();
    const started = context.waitForEvent('serviceworker');
    const { id } = await browser.send('Extensions.loadUnpacked', { path: extensionDir });
    const worker = await started;
    const popup = await lookInto(context, id);
    await page.bringToFront();
    await click(worker, { selectionText: 'First line of the page. Second line, with more words.' });
    await expect.poll(popup).toMatchObject({ words: '10' });
  } finally {
    await context.close();
  }
});
