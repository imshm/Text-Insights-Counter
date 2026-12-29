// The popup speaks the language of the browser, or the one that was chosen.
import { LANGUAGES } from '../../extension/lib/languages.js';
import { expect, number, PRO, test } from './fixtures.js';

const textsOf = async (code) => (await import(`../../extension/texts/${code}.js`)).default;
/** Playwright can not change the language of the browser itself, so its answer is changed. */
const browserIn = (language) => (page) => page.addInitScript((code) => { chrome.i18n.getUILanguage = () => code; }, language);
const copyButton = (page) => page.locator('#copy-btn');
const chooser = (page) => page.locator('#language');

test('starts in the language of the browser', async ({ openPopup }) => {
  const german = await textsOf('de');
  const page = await openPopup({ ...PRO, savedText: 'eins zwei' }, browserIn('de-AT'));
  await expect(copyButton(page)).toHaveText(german.copyStats);
  await expect(page.locator('#word-count .count-name')).toHaveText(german.words);
  await expect(page.locator('#pro h2').nth(1)).toContainText(german.readingTime);
  await expect(chooser(page)).toHaveValue('de');
  expect(await page.evaluate(() => document.documentElement.lang)).toBe('de');
});

test('is English in a browser whose language is missing', async ({ openPopup }) => {
  const page = await openPopup({}, browserIn('ja'));
  await expect(copyButton(page)).toHaveText('Copy Stats');
  await expect(chooser(page)).toHaveValue('en');
});

test('another language can be chosen, changes everything at once and is remembered', async ({ openPopup, worker }) => {
  const [hindi, french] = [await textsOf('hi'), await textsOf('fr')];
  const page = await openPopup({ ...PRO, savedText: 'The quick brown fox jumps over the lazy dog. The dog sleeps all day long.', textHistory: [{ id: 'a', text: 'one two', savedAt: 1 }] }, browserIn('en-US'));
  await chooser(page).selectOption('hi');
  await expect(copyButton(page)).toHaveText(hindi.copyStats);
  await expect(page.locator('#history-about')).toHaveText(hindi.lastTexts.replace('{count}', '5'));
  await expect(page.locator('#frequency-about')).toHaveText(hindi.aboutWords);
  await expect(page.locator('#word-count')).toHaveAttribute('title', hindi.copyNumber);
  await expect(number(page, 'word')).toHaveText('15');
  await expect(page.locator('#text-input')).toHaveValue(/quick brown fox/);

  const again = await openPopup({}, browserIn('en-US'));
  await expect(copyButton(again)).toHaveText(hindi.copyStats);
  await chooser(again).selectOption('fr');
  await expect(copyButton(again)).toHaveText(french.copyStats);

  // The language of the browser again means: follow the browser, also when that changes later.
  await chooser(again).selectOption('en');
  await expect.poll(() => worker.evaluate(async () => (await chrome.storage.local.get('language')).language ?? null)).toBe(null);
  await expect(copyButton(await openPopup({}, browserIn('de')))).toHaveText((await textsOf('de')).copyStats);
});

test('never shows another language first', async ({ openPopup }) => {
  const page = await openPopup({ language: 'es', savedText: 'uno dos' }, async (tab) => {
    await browserIn('en-US')(tab);
    await tab.addInitScript(() => {
      window.seen = [];
      const look = () => {
        const name = document.querySelector('#word-count .count-name');
        if (name && getComputedStyle(name).visibility === 'visible') window.seen.push(name.textContent);
        if (window.seen.length < 20) requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
  });
  await expect.poll(() => page.evaluate(() => window.seen.length)).toBe(20);
  expect(new Set(await page.evaluate(() => window.seen))).toEqual(new Set([(await textsOf('es')).words]));
});

test('numbers are written the way of the language', async ({ openPopup }) => {
  const page = await openPopup({ ...PRO, savedText: 'word '.repeat(1234) }, browserIn('en-US'));
  await expect(number(page, 'word')).toHaveText('1,234');
  await chooser(page).selectOption('de');
  await expect(number(page, 'word')).toHaveText('1.234');
  await page.locator('#word-count').click();
  expect(await page.evaluate(() => window.copied)).toBe('1234');
});

test('copied numbers are written the way of the language', async ({ openPopup }) => {
  const page = await openPopup({ language: 'fr', savedText: 'un deux' });
  await copyButton(page).click();
  // French wants a space before the colon, one at which no line breaks.
  expect(await page.evaluate(() => window.copied)).toContain('Mots\u00A0: 2\n');
  await chooser(page).selectOption('en');
  await expect(copyButton(page)).toHaveText('Copy Stats');
  await copyButton(page).click();
  expect(await page.evaluate(() => window.copied)).toContain('Words: 2\n');
});

test('the link to the website leads to the page in the language of the popup', async ({ openPopup }) => {
  const page = await openPopup({}, browserIn('de-AT'));
  const website = page.locator('.foot').getByRole('link', { name: 'Website' });
  await expect(website).toHaveAttribute('href', 'https://textinsights.imshyam.in/de');
  await chooser(page).selectOption('en');
  await expect(website).toHaveAttribute('href', 'https://textinsights.imshyam.in/');
});

test('the right-click menu follows', async ({ openPopup, worker }) => {
  await worker.evaluate(() => {
    globalThis.titles = [];
    const { update } = chrome.contextMenus;
    chrome.contextMenus.update = (id, values, done) => { globalThis.titles.push(values.title); return update.call(chrome.contextMenus, id, values, done); };
  });
  const page = await openPopup({}, browserIn('en-US'));
  await chooser(page).selectOption('de');
  await expect.poll(() => worker.evaluate(() => globalThis.titles.at(-1))).toBe(LANGUAGES.de.menu);
});

test('a text gets the common words of its own language, and only English gets a readability score', async ({ openPopup }) => {
  const german = 'Der Hund und die Katze liegen in der Sonne. Der Hund schläft und die Katze schaut den Vögeln zu, die in dem Garten sitzen.';
  const page = await openPopup({ ...PRO, savedText: german }, browserIn('en-US'));
  const words = page.locator('.top-character .character');
  await expect(words.first()).toHaveText('Hund');
  await expect(words.nth(1)).toHaveText('Katze');
  for (const common of ['der', 'die', 'und']) expect((await words.allTextContents()).map((word) => word.toLowerCase())).not.toContain(common);
  await expect(page.locator('#readability-none')).toBeVisible();
  await page.locator('#text-input').fill('The dog and the cat lie in the sun. The dog sleeps, and the cat watches the birds that sit in the garden.');
  await expect(page.locator('#flesch-score')).toHaveText(/^\d+$/);
  await expect(words.first()).toHaveText('dog');
});

test('filters take the common words of the language of the text', async ({ openPopup }) => {
  const page = await openPopup({ ...PRO, savedText: 'La maison de mon père est dans la rue de l’école, et c’est une belle maison avec un grand jardin.' }, browserIn('en-US'));
  await page.locator('#filter-stopwords').check({ force: true });
  await page.locator('#apply-filters-btn').click();
  await expect(page.locator('#text-input')).toHaveValue('maison père rue école, belle maison grand jardin.');
});

test('a few English words are English in every popup', async ({ openPopup }) => {
  const page = await openPopup({ ...PRO, language: 'hi', savedText: 'The dog and the cat are in the sun.' });
  await expect(page.locator('#flesch-score')).toHaveText(/^\d+$/);
  await expect(page.locator('.top-character .character')).toHaveText(['dog', 'cat', 'sun']);
  await page.locator('#filter-stopwords').check({ force: true });
  await page.locator('#apply-filters-btn').click();
  await expect(page.locator('#text-input')).toHaveValue('dog cat sun.');
});

test('choosing a language says so when it can not be kept', async ({ openPopup, worker }) => {
  const page = await openPopup({}, browserIn('ja'));
  // The key and the quotes of the filler take 8 bytes, so 5 are left.
  await worker.evaluate(async () => chrome.storage.local.set({ filler: 'x'.repeat(chrome.storage.local.QUOTA_BYTES - 13 - (await chrome.storage.local.getBytesInUse())) }));
  await chooser(page).selectOption('de');
  await expect(copyButton(page)).toHaveText((await textsOf('de')).copyStats);
  await page.waitForTimeout(300);
  await expect(page.locator('.toast-notification')).toHaveClass(/is-shown is-bad|is-bad is-shown/);
  await expect(page.locator('.toast-notification')).toContainText((await textsOf('de')).storageFull);
});

test('choosing a language takes nothing away: the undo and the place in a long text stay', async ({ openPopup }) => {
  const long = Array.from({ length: 200 }, (_, i) => `line ${i}`).join('\n');
  const page = await openPopup({ savedText: long }, browserIn('en-US'));
  const box = page.locator('#text-input');
  await box.evaluate((area) => { area.scrollTop = 900; });
  await chooser(page).selectOption('es');
  await expect(copyButton(page)).toHaveText((await textsOf('es')).copyStats);
  expect(await box.evaluate((area) => area.scrollTop)).toBe(900);
  await page.locator('#clear-btn').click();
  await chooser(page).selectOption('fr');
  await expect(copyButton(page)).toHaveText((await textsOf('fr')).copyStats);
  await page.locator('.toast-notification button').click();
  await expect(box).toHaveValue(long);
});

test('two languages chosen quickly: the last one is shown and kept', async ({ openPopup, worker }) => {
  const page = await openPopup({}, browserIn('en-US'));
  await chooser(page).evaluate((menu) => { for (const code of ['de', 'fr', 'hi']) { menu.value = code; menu.dispatchEvent(new Event('change', { bubbles: true })); } });
  await expect(copyButton(page)).toHaveText((await textsOf('hi')).copyStats);
  await expect.poll(() => worker.evaluate(async () => (await chrome.storage.local.get('language')).language ?? null)).toBe('hi');
  await page.waitForTimeout(200);
  expect(await worker.evaluate(async () => (await chrome.storage.local.get('language')).language)).toBe('hi');
});

test('dates in English follow the region of the browser', async ({ openPopup }) => {
  const textHistory = [{ id: 'a', text: 'one two', savedAt: Date.UTC(2026, 2, 9, 12) }];
  await expect((await openPopup({ ...PRO, textHistory }, browserIn('en-US'))).locator('.history-meta')).toContainText('Mar 9, 2026');
  await expect((await openPopup({ ...PRO, textHistory }, browserIn('en-GB'))).locator('.history-meta')).toContainText('9 Mar 2026');
});

for (const code of Object.keys(LANGUAGES)) {
  test(`${code}: every text has enough room`, async ({ openPopup, look }) => {
    const page = await openPopup({
      ...PRO, language: code, savedText: 'The quick brown fox jumps over the lazy dog. <b>The dog</b> sleeps all day long, every day.',
      textHistory: [{ id: 'b', text: 'a second text that is very long '.repeat(2000), savedAt: Date.UTC(2026, 11, 26, 9, 45) }, { id: 'a', text: 'a first text', savedAt: 1 }],
    });
    for (const tick of await page.locator('.history-item input').all()) await tick.check({ force: true });
    const outside = () => page.evaluate(() => {
      const found = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const parent = node.parentElement;
        if (!node.data.trim() || !parent.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || parent.closest('.unseen, .history-item, thead span, select, textarea')) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        const text = range.getBoundingClientRect();
        const box = parent.closest('button, a, label, th, td, dl > div, .gauge, .top, .foot, section, dialog, .toast-notification, main, body').getBoundingClientRect();
        if (text.right > box.right + 1 || text.left < box.left - 1) found.push(`${node.data.trim()} (${Math.round(text.right - box.right)} too wide in ${parent.className || parent.localName})`);
      }
      for (const row of document.querySelectorAll('.choices, .chips, .buttons, .facts, .gauges')) {
        const { right } = row.getBoundingClientRect();
        for (const child of row.children) if (child.getBoundingClientRect().right > right + 1) found.push(`${child.textContent.trim()} is outside of .${row.className}`);
      }
      if (document.documentElement.scrollWidth > innerWidth) found.push(`the page is ${document.documentElement.scrollWidth} wide`);
      return found;
    });
    expect(await outside()).toEqual([]);
    const textBox = (selector) => page.locator(selector).evaluateAll((all) => all.map((one) => {
      const range = document.createRange();
      range.selectNodeContents(one);
      return { text: one.textContent, lines: range.getClientRects().length, room: one.closest('button, li').getBoundingClientRect().right - range.getBoundingClientRect().right };
    }));
    for (const place of ['.history-meta', '.count-name', '.button > span']) for (const { text, lines } of await textBox(place)) expect(lines, `lines of ${text}`).toBe(1);
    for (const { text, room } of await textBox('.count-name')) expect(room, `room behind ${text}`).toBeGreaterThanOrEqual(3);
    const rows = await page.locator('.buttons').evaluateAll((all) => all.map((row) => [row.textContent.trim().replace(/\s+/g, ' '), new Set([...row.children].map((one) => one.offsetTop)).size]));
    for (const [names, lines] of rows) expect(lines, `rows of the buttons ${names}`).toBe(1);
    // Neighbours in one line must not touch each other.
    for (const row of ['.top', '.foot']) {
      const edges = await page.locator(`${row} > :visible`).evaluateAll((all) => all.map((one) => one.getBoundingClientRect()).map(({ left, right }) => [left, right]).sort((a, b) => a[0] - b[0]));
      for (let i = 1; i < edges.length; i += 1) expect(edges[i][0] - edges[i - 1][1], `${row}, place ${i}`).toBeGreaterThanOrEqual(5);
    }
    if (look === 'simple') {
      // This look has no font of its own, and the ones of Linux and ChromeOS are wider.
      await page.evaluate(() => { document.body.style.fontFamily = 'Verdana, "DejaVu Sans"'; });
      expect(await outside()).toEqual([]);
    }
    await page.locator('#compare-btn').click();
    await expect(page.locator('#comparison')).toBeVisible();
    expect(await outside()).toEqual([]);
  });
}
