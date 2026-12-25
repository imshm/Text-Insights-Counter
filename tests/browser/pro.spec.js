import { expect, number, PRO, proReady, switchPro, test } from './fixtures.js';

const TEXT = 'The first text is short. It has two sentences.';
const history = (worker) => worker.evaluate(async () => (await chrome.storage.local.get('textHistory')).textHistory ?? []);

/** An entry as version 1.1.0 wrote it. */
const oldEntry = (id, text) => ({
  id, text, preview: text.slice(0, 50) + (text.length > 50 ? '...' : ''), date: '3/4/2026, 10:20:30 AM',
  stats: { chars: text.length, words: text.split(/\s+/).length, sentences: 1, paragraphs: 1 },
});

test('the PRO numbers are there at once', async ({ openPopup }) => {
  const page = await openPopup({ ...PRO, savedText: TEXT });
  await expect(page.locator('#flesch-score')).toHaveText(/^\d+$/, { timeout: 400 });
});

test('off and on again, one click on save saves one text', async ({ openPopup, worker }) => {
  const page = await openPopup({ ...PRO, savedText: TEXT });
  await proReady(page);
  await switchPro(page, false);
  await switchPro(page, true);
  await proReady(page);
  await page.evaluate(() => {
    window.toasts = 0;
    new MutationObserver((list) => { for (const change of list) for (const node of change.addedNodes) if (/saved/i.test(node.textContent)) window.toasts += 1; })
      .observe(document.body, { childList: true });
    window.sets = 0;
    chrome.storage.onChanged.addListener((changes) => { if (changes.textHistory) window.sets += 1; });
    const { set } = chrome.storage.local;
    window.calls = 0;
    chrome.storage.local.set = (...args) => { if (args[0].textHistory) window.calls += 1; return set.apply(chrome.storage.local, args); };
  });
  await page.locator('#save-text-btn').click();
  await expect.poll(async () => (await history(worker)).length).toBe(1);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.calls)).toBe(1);
});

test('the buttons take the text that is in the box now, also right after typing', async ({ openPopup, worker }) => {
  const page = await openPopup({ ...PRO, savedText: TEXT });
  await proReady(page);
  await page.evaluate(() => {
    const box = document.querySelector('#text-input');
    box.value = 'a brand new text 1';
    box.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('#save-text-btn').click();
  });
  await expect.poll(async () => (await history(worker))[0]?.text).toBe('a brand new text 1');
});

test.describe('a saved text', () => {
  test('can not load a picture from the internet', async ({ openPopup, site }) => {
    const page = await openPopup(PRO);
    await page.locator('#text-input').fill(`<img src="${site.url}spy.png">`);
    await proReady(page);
    await page.locator('#save-text-btn').click();
    await expect(page.locator('.history-item')).toHaveCount(1);
    await page.waitForTimeout(400);
    expect(site.requests).toEqual([]);
  });

  test('is shown as text, also one that 1.1.0 saved', async ({ openPopup }) => {
    const page = await openPopup({ ...PRO, savedText: 'x y', textHistory: [oldEntry(1, '<b class="spy">bold</b> & <i>more</i>')] });
    await expect(page.locator('.history-item')).toHaveCount(1);
    await expect(page.locator('#history-list .spy')).toHaveCount(0);
    await expect(page.locator('.history-item')).toContainText('<b class="spy">bold</b>');
  });

  test('can be reached with the keyboard', async ({ openPopup }) => {
    const page = await openPopup({ ...PRO, savedText: 'x y', textHistory: [oldEntry(1, 'one'), oldEntry(2, 'two')] });
    await expect(page.locator('.history-item')).toHaveCount(2);
    const reachable = await page.locator('.history-item').first().evaluate((item) => item.matches('button, [tabindex="0"]') || Boolean(item.querySelector('button, input, a[href]')));
    expect(reachable).toBe(true);
  });

  test('that does not fit is not called saved', async ({ openPopup, worker }) => {
    const page = await openPopup({ ...PRO, savedText: TEXT, filler: 'x'.repeat(10 * 1024 * 1024 - 1500) });
    await proReady(page);
    await page.locator('#text-input').evaluate((box) => { box.value = 'word '.repeat(2000); box.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.locator('#save-text-btn').click();
    await expect(page.locator('.toast-notification').last()).toContainText(/not saved|too (long|big)/i);
    expect(await history(worker)).toEqual([]);
  });
});

test('the comparison says which text is which, the older one first', async ({ openPopup }) => {
  const page = await openPopup({ ...PRO, savedText: 'x y', textHistory: [oldEntry(2, 'the new one with six words'), oldEntry(1, 'the old one')] });
  await expect(page.locator('.history-item')).toHaveCount(2);
  await proReady(page);
  for (const item of await page.locator('.history-item').all()) await (await item.locator('input').count() ? item.locator('input') : item).click();
  await page.locator('#compare-btn').click();
  const box = page.locator('.comparison-overlay, dialog[open]');
  await expect(box).toContainText('the old one');
  await expect(box).toContainText('+3');
});

test.describe('removing HTML', () => {
  const HTML = '<p>One <b>two</b></p><p>Three</p><script>let four = 5;</script>';

  test('keeps paragraphs apart and leaves scripts out', async ({ openPopup }) => {
    const page = await openPopup({ ...PRO, savedText: HTML });
    await proReady(page);
    await page.locator('#extract-text-btn').click();
    await expect(page.locator('#text-input')).toHaveValue(/^One two\n+Three$/);
    await expect(number(page, 'word')).toHaveText('3');
    await expect(number(page, 'para')).toHaveText('2');
  });

  test('updates the PRO numbers, the icon and the saved text', async ({ openPopup, worker }) => {
    const page = await openPopup({ ...PRO, savedText: HTML });
    await proReady(page);
    await expect(page.locator('#html-tags-count')).not.toHaveText('0');
    await page.locator('#extract-text-btn').click();
    await expect(page.locator('#html-tags-count')).toHaveText('0');
    await expect.poll(() => worker.evaluate(() => chrome.action.getBadgeText({}))).toBe('3');
    await expect.poll(() => worker.evaluate(async () => (await chrome.storage.local.get('savedText')).savedText)).not.toContain('<');
  });

  test('leaving it out of the numbers does not touch the text', async ({ openPopup }) => {
    const page = await openPopup({ ...PRO, savedText: HTML });
    await proReady(page);
    await page.locator('#exclude-html').check({ force: true });
    await expect(number(page, 'word')).toHaveText('3');
    await expect(page.locator('#text-input')).toHaveValue(HTML);
    await page.locator('#text-input').fill('<i>something</i> else now');
    await expect(number(page, 'char')).toHaveText('18');
    await page.locator('#exclude-html').uncheck({ force: true });
    await expect(page.locator('#text-input')).toHaveValue('<i>something</i> else now');
  });
});

test.describe('filters', () => {
  test('update the PRO numbers, the icon and the saved text', async ({ openPopup, worker }) => {
    const page = await openPopup({ ...PRO, savedText: 'one 2 three 4 five 6' });
    await proReady(page);
    await expect(page.locator('#avg-sentence-length')).toContainText('6');
    await page.locator('#filter-numbers').check({ force: true });
    await page.locator('#apply-filters-btn').click();
    await expect(number(page, 'word')).toHaveText('3');
    await expect(page.locator('#avg-sentence-length')).toContainText('3');
    await expect.poll(() => worker.evaluate(() => chrome.action.getBadgeText({}))).toBe('3');
    await expect.poll(() => worker.evaluate(async () => (await chrome.storage.local.get('savedText')).savedText)).toBe('one three five');
  });

  test('can be undone, but never over a text typed later', async ({ openPopup }) => {
    const page = await openPopup({ ...PRO, savedText: 'one 2 three' });
    await proReady(page);
    await page.locator('#filter-numbers').check({ force: true });
    await page.locator('#apply-filters-btn').click();
    await expect(page.locator('#text-input')).toHaveValue('one three');
    await page.locator('#reset-filters-btn').click();
    await expect(page.locator('#text-input')).toHaveValue('one 2 three');

    await page.locator('#filter-numbers').check({ force: true });
    await page.locator('#apply-filters-btn').click();
    await page.locator('#text-input').fill('a completely new text');
    await page.locator('#reset-filters-btn').click({ force: true });
    await expect(page.locator('#text-input')).toHaveValue('a completely new text');
  });
});

test('Hindi gets no English readability score', async ({ openPopup }) => {
  const page = await openPopup({ ...PRO, savedText: TEXT });
  await proReady(page);
  await page.locator('#text-input').fill('यह एक लंबा वाक्य है जो बहुत सारे शब्दों से बना है।');
  await page.waitForTimeout(500);
  await expect(page.locator('#flesch-score')).not.toHaveText(/\d/);
});

test('an emoji in the character list stays in one piece', async ({ openPopup }) => {
  const page = await openPopup({ ...PRO, savedText: 'party 🎉🎉🎉' });
  await proReady(page);
  await page.locator('.frequency-tab[data-tab="symbols"]').click();
  await expect(page.locator('.top-character .character').first()).toHaveText('🎉');
});

test('the most used words are listed, without "the" and "and"', async ({ openPopup }) => {
  const page = await openPopup({ ...PRO, savedText: 'The cat and the dog. The cat and the bird. A cat!' });
  await page.locator('.frequency-tab[data-tab="words"]').click();
  await expect(page.locator('.top-character').first()).toContainText(/cat\s*3/);
  await expect(page.locator('.top-characters')).not.toContainText('the');
});

test('the reading speed is remembered', async ({ openPopup }) => {
  const saved = { ...PRO, savedText: 'word '.repeat(300) };
  const page = await openPopup(saved);
  await proReady(page);
  await expect(page.locator('.reading-time-value')).toHaveText('1 min 30 sec');
  await page.locator('#fast-reader').evaluate((input) => input.click());
  await expect(page.locator('.reading-time-value')).toHaveText('1 min 0 sec');
  await page.waitForTimeout(200);
  const again = await openPopup(saved);
  await proReady(again);
  await expect(again.locator('.reading-time-value')).toHaveText('1 min 0 sec');
});
