// The simple look of version 1.1.0 stays the default. One button switches to the new look and back.
import { expect, number, PRO, proReady, test } from './fixtures.js';

const lookOf = (page) => page.evaluate(() => document.documentElement.dataset.look);
const order = (page, ...selectors) => page.evaluate((list) => list.map((selector) => Math.round(document.querySelector(selector).getBoundingClientRect().top)), selectors);

test('everybody starts with the simple look: the text first, then the numbers', async ({ openPopup }) => {
  const page = await openPopup({ savedText: 'one two three', darkTheme: true });
  expect(await lookOf(page)).toBe('simple');
  const [text, numbers, buttons] = await order(page, '#text-input', '#char-count', '#copy-btn');
  expect(text).toBeLessThan(numbers);
  expect(numbers).toBeLessThan(buttons);
});

test('one button switches to the new look and back, and the popup remembers it', async ({ openPopup }) => {
  const page = await openPopup({ ...PRO, savedText: 'one two three' });
  await page.getByRole('button', { name: 'New look' }).click();
  expect(await lookOf(page)).toBe('new');
  const [numbers, text] = await order(page, '#char-count', '#text-input');
  expect(numbers).toBeLessThan(text);
  await expect(number(page, 'word')).toHaveText('3');
  await expect(page.locator('#text-input')).toHaveValue('one two three');

  const again = await openPopup();
  expect(await lookOf(again)).toBe('new');
  await again.getByRole('button', { name: 'Simple look' }).click();
  expect(await lookOf(again)).toBe('simple');
  expect(await lookOf(await openPopup())).toBe('simple');
});

test('both looks have the same buttons, and they still work after switching', async ({ openPopup }) => {
  const page = await openPopup({ ...PRO, savedText: 'one 2 three' });
  await proReady(page);
  const names = () => page.getByRole('main').getByRole('button').or(page.getByRole('main').getByRole('checkbox')).evaluateAll((all) => all.map((one) => one.id).filter(Boolean).sort());
  const before = await names();
  await page.locator('#look-btn').click();
  expect(await names()).toEqual(before);
  await page.locator('#filter-numbers').check({ force: true });
  await page.locator('#apply-filters-btn').click();
  await expect(page.locator('#text-input')).toHaveValue('one three');
});

test('the chosen look is there from the first frame', async ({ openPopup }) => {
  const page = await openPopup({ look: 'new', savedText: 'one two three' }, (tab) => tab.addInitScript(() => {
    window.looks = [];
    const look = () => {
      const text = document.querySelector('#text-input');
      if (text && getComputedStyle(text).visibility === 'visible') window.looks.push(document.documentElement.dataset.look);
      if (window.looks.length < 20) requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }));
  await expect.poll(() => page.evaluate(() => window.looks.length)).toBe(20);
  expect(new Set(await page.evaluate(() => window.looks))).toEqual(new Set(['new']));
});

for (const [before, after] of [['simple', 'new'], ['new', 'simple'], ['new', 'new']]) {
  test(`no frame without a style, opened as ${before} and saved as ${after}`, async ({ openPopup, worker }) => {
    const first = await openPopup({ look: before });
    await first.close();
    await worker.evaluate((look) => chrome.storage.local.set({ look }), after);
    // Without a style the message box is visible. If that ever was so, it fades out now.
    const page = await openPopup({}, (tab) => tab.addInitScript(() => {
      window.frames = [];
      const look = () => {
        const box = document.querySelector('.toast-notification');
        if (box) window.frames.push(getComputedStyle(box).opacity);
        if (window.frames.length < 25) requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    }));
    await expect.poll(() => page.evaluate(() => window.frames.length)).toBe(25);
    expect([...new Set(await page.evaluate(() => window.frames))]).toEqual(['0']);
  });
}
