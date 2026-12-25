import { expect, number, PRO, proReady, test } from './fixtures.js';

const TEXT = 'Hello world. How are you?\n\nFine, thanks.';

test('the numbers follow the text', async ({ openPopup }) => {
  const page = await openPopup();
  await page.locator('#text-input').fill(TEXT);
  await expect(number(page, 'char')).toHaveText('40');
  await expect(number(page, 'word')).toHaveText('7');
  await expect(number(page, 'sentence')).toHaveText('3');
  await expect(number(page, 'para')).toHaveText('2');
  await expect(number(page, 'whitespace')).toHaveText('7');
});

test('characters without spaces have their own number', async ({ openPopup }) => {
  const page = await openPopup();
  await page.locator('#text-input').fill(TEXT);
  await expect(number(page, 'char-nospace')).toHaveText('33');
});

test('the page is read as UTF-8, so emoji are not broken', async ({ openPopup }) => {
  const page = await openPopup();
  expect(await page.evaluate(() => document.characterSet)).toBe('UTF-8');
});

test('quick typing never leaves an old number behind', async ({ openPopup }) => {
  const page = await openPopup();
  await page.evaluate(async () => {
    const box = document.querySelector('#text-input');
    const type = (value) => { box.value = value; box.dispatchEvent(new Event('input', { bubbles: true })); };
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    type('aaaa');
    await wait(300);
    type('aa');
    await wait(260);
    type('aaaa');
    await wait(900);
  });
  expect(await number(page, 'char').textContent()).toBe('4');
});

test('copying right after typing copies the new numbers', async ({ openPopup }) => {
  const page = await openPopup();
  await page.evaluate(() => {
    const box = document.querySelector('#text-input');
    box.value = 'one two three';
    box.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('#copy-btn').click();
  });
  await expect.poll(() => page.evaluate(() => window.copied)).toContain('Words: 3');
});

test('a click on one number copies that number', async ({ openPopup }) => {
  const page = await openPopup({ savedText: 'one two three' });
  await expect(number(page, 'word')).toHaveText('3');
  await page.locator('#word-count').click();
  expect(await page.evaluate(() => window.copied)).toBe('3');
});

test('clear empties the text, the numbers, the icon and the storage', async ({ openPopup, worker }) => {
  const page = await openPopup({ savedText: TEXT });
  await expect(number(page, 'word')).toHaveText('7');
  await page.locator('#clear-btn').click();
  await expect(page.locator('#text-input')).toHaveValue('');
  await expect(number(page, 'word')).toHaveText('0');
  await expect.poll(() => worker.evaluate(() => chrome.action.getBadgeText({}))).toBe('');
  await expect.poll(() => worker.evaluate(async () => (await chrome.storage.local.get('savedText')).savedText)).toBe('');
});

test('the icon shows the words, also for long texts', async ({ openPopup, worker }) => {
  const badge = () => worker.evaluate(() => chrome.action.getBadgeText({}));
  const page = await openPopup();
  await page.locator('#text-input').fill('one two three');
  await expect.poll(badge).toBe('3');
  await page.locator('#text-input').fill('a '.repeat(1234));
  await expect.poll(badge).toBe('1k');
  await page.locator('#text-input').fill('a '.repeat(1_200_000));
  await expect.poll(badge).toBe('1M');
});

test('opening the popup puts the words of the saved text on the icon', async ({ openPopup, worker }) => {
  await openPopup({ savedText: 'one two three' });
  await expect.poll(() => worker.evaluate(() => chrome.action.getBadgeText({}))).toBe('3');
});

test('typing does not save the whole text on every key', async ({ openPopup, worker }) => {
  const page = await openPopup();
  await worker.evaluate(() => {
    globalThis.saves = 0;
    chrome.storage.local.onChanged.addListener((changes) => { if (changes.savedText) globalThis.saves += 1; });
  });
  await page.locator('#text-input').pressSequentially('twenty letters here.', { delay: 20 });
  await expect.poll(() => worker.evaluate(async () => (await chrome.storage.local.get('savedText')).savedText)).toBe('twenty letters here.');
  expect(await worker.evaluate(() => globalThis.saves)).toBeLessThanOrEqual(4);
});

test('a text typed just before the popup closes is still there', async ({ openPopup, worker }) => {
  const page = await openPopup();
  await page.locator('#text-input').pressSequentially('last words');
  await page.close();
  await expect.poll(() => worker.evaluate(async () => (await chrome.storage.local.get('savedText')).savedText)).toBe('last words');
});

test.describe('the first frame', () => {
  /** Writes down what every frame shows, from the very first one. */
  const watch = (page) => page.addInitScript(() => {
    window.frames = [];
    const look = () => {
      if (document.body) {
        const [r, g, b] = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).map(Number);
        const words = document.querySelector('#word-count .count-value');
        const seen = words && getComputedStyle(words).visibility === 'visible';
        window.frames.push({ dark: r + g + b < 200, words: seen ? words.textContent : null });
      }
      if (window.frames.length < 60) requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  const frames = async (page) => {
    await expect.poll(() => page.evaluate(() => window.frames.length)).toBe(60);
    return page.evaluate(() => window.frames);
  };

  test('is already dark when 1.1.0 saved the dark theme', async ({ openPopup }) => {
    const page = await openPopup({ darkTheme: true }, watch);
    expect((await frames(page)).filter((frame) => !frame.dark)).toEqual([]);
  });

  test('never shows a wrong number', async ({ openPopup }) => {
    const page = await openPopup({ savedText: TEXT }, watch);
    expect((await frames(page)).filter((frame) => frame.words !== null && frame.words !== '7')).toEqual([]);
  });
});

test.describe('on a dark system', () => {
  test.use({ colorScheme: 'dark' });
  test('the popup is dark on its own', async ({ openPopup }) => {
    const page = await openPopup();
    const [r, g, b] = await page.evaluate(() => getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).map(Number));
    expect(r + g + b).toBeLessThan(200);
  });
});

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('nothing moves', async ({ openPopup }) => {
    const page = await openPopup({ ...PRO, savedText: TEXT });
    await proReady(page);
    await page.locator('#text-input').fill('new text');
    const moving = await page.evaluate(() => document.getAnimations().filter((a) => a.effect.getComputedTiming().duration > 0).length);
    expect(moving).toBe(0);
  });
});

test('opening shows no message', async ({ openPopup }) => {
  const page = await openPopup({ ...PRO, savedText: TEXT });
  const seen = await page.evaluate(async () => {
    const texts = new Set();
    const until = performance.now() + 2600;
    while (performance.now() < until) {
      for (const box of document.querySelectorAll('.toast-notification, .loading-overlay, .welcome-message')) texts.add(box.textContent.trim().slice(0, 40));
      await new Promise(requestAnimationFrame);
    }
    return [...texts];
  });
  expect(seen).toEqual([]);
});
