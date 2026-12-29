// The text box, the numbers, the two looks, the theme, the language and the messages. Everything behind the PRO switch is in pro.js.
import { countText } from './lib/counting.js';
import { showWords } from './lib/badge.js';
import { withoutHtml } from './lib/html.js';
import { LANGUAGES, languageFor } from './lib/languages.js';
import { languageNow, number, t, translatePage, useLanguage } from './lib/texts.js';
import { createPro } from './pro.js';

const find = (selector) => document.querySelector(selector);
const box = find('#text-input');
const toast = find('.toast-notification');
const undoButton = toast.querySelector('button');
const resetButton = find('#reset-filters-btn');

/** Longer texts are counted and saved when the typing pauses, so that typing stays quick. */
const LONG = 100_000;

// ---------------------------------------------------------------- the numbers

const cells = [...document.querySelectorAll('.count')];
/** What is counted: the text in the box, or the same text without its HTML. */
let counted = '';
let counts = countText('');

function count() {
  clearTimeout(countLater.timer);
  countLater.timer = 0;
  counted = pro.leavesHtmlOut() ? withoutHtml(box.value) : box.value;
  counts = countText(counted);
  for (const cell of cells) {
    const text = number(counts[cell.dataset.count]);
    cell.querySelector('.count-value').textContent = text;
    cell.style.setProperty('--digits', text.length * 0.57); // the width of the number, in font sizes
  }
  find('#welcome').hidden = box.value !== '';
  showWords(counts.words);
}

function countLater() {
  clearTimeout(countLater.timer);
  countLater.timer = setTimeout(() => { count(); showPro(); }, 160);
}

/** The PRO part has more to do, so it follows when the typing pauses for a moment. */
function showPro(wait = 0) {
  clearTimeout(showPro.timer);
  if (pro.isOn()) showPro.timer = setTimeout(() => pro.show(box.value, counted, counts), wait);
}

/** Has to be called after every change of the text, whoever changed it. */
function textChanged() {
  if (box.value.length > LONG) {
    countLater();
  } else {
    count();
    showPro(120);
  }
  saveLater();
}

// ---------------------------------------------------------------- keeping the text

let unsaved = null;
/** Given to chrome.storage, but it did not say yet that it has it. */
let onItsWay = null;

function saveLater() {
  unsaved = box.value;
  saveLater.timer ||= setTimeout(save, unsaved.length > LONG ? 1200 : 350);
}

async function save() {
  clearTimeout(saveLater.timer);
  saveLater.timer = 0;
  if (unsaved === null) return;
  const text = unsaved;
  unsaved = null;
  onItsWay = text;
  const savedAt = Date.now();
  try {
    await chrome.storage.local.set({ savedText: text, savedAt });
    globalThis.startup.forgetLastWords(savedAt);
  } catch {
    say(t('tooLong'), { bad: true });
  }
  if (onItsWay === text) onItsWay = null;
}

/** The popup is closed by a click anywhere else, and Chrome does not wait for chrome.storage. */
function saveNow() {
  const text = unsaved ?? onItsWay;
  if (text === null) return;
  globalThis.startup.keepLastWords(text);
  save();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
window.addEventListener('pagehide', saveNow);

// ---------------------------------------------------------------- changing the text for the user

/** The texts before the changes by buttons, the latest at the end. Typing forgets them, so undo never goes over new words. */
let steps = [];

/** @param {string} text @param {string} message @param {'filter' | 'other'} kind Reset goes back over all filters. */
function replaceText(text, message, kind = 'other') {
  if (text === box.value) return false;
  steps = [...steps.slice(-9), { text: box.value, kind }];
  putText(text);
  say(message, { undo: () => { putText(steps.pop().text); box.focus(); } });
  return true;
}

function putText(text) {
  box.value = text;
  resetButton.disabled = steps.at(-1)?.kind !== 'filter';
  count();
  showPro();
  saveLater();
}

/** Back to the text before the filters. */
function resetFilters() {
  let text = null;
  while (steps.at(-1)?.kind === 'filter') text = steps.pop().text;
  if (text === null) return;
  putText(text);
  hideToast();
}

// ---------------------------------------------------------------- messages

/** What the undo button in the message does. @type {(() => void) | null} */
let takeBack = null;

/** @param {string} message @param {{ undo?: (() => void) | null, bad?: boolean }} options */
function say(message, { undo = null, bad = false } = {}) {
  takeBack = undo;
  toast.firstElementChild.textContent = message;
  undoButton.hidden = !undo;
  toast.classList.toggle('is-bad', bad);
  toast.classList.add('is-shown');
  clearTimeout(say.timer);
  say.timer = setTimeout(hideToast, undo || bad ? 6000 : 1800);
}

function hideToast() {
  clearTimeout(say.timer);
  takeBack = null;
  toast.classList.remove('is-shown');
}

/** Keeps a setting. The change itself works also when the storage is full. */
function keep(values) {
  chrome.storage.local.set(values).catch(() => say(t('storageFull'), { bad: true }));
}

async function copy(text, message) {
  try {
    await navigator.clipboard.writeText(text);
    say(message);
    return true;
  } catch {
    say(t('copyFailed'), { bad: true });
    return false;
  }
}

// ---------------------------------------------------------------- the two looks

/** Where every block stands: first the parent, then its children in order. The keyboard follows the same order as the eye. */
const PLACES = {
  simple: [
    ['.top', '.name', '#look-btn'],
    ['.controls', '.pro-head', '.theme'],
    ['main', '.controls', '#welcome', '.write', '.numbers', '#pro', '.actions'],
  ],
  new: [
    ['.top', '.name', '#look-btn', '.theme'],
    ['main', '.numbers', '.write', '.actions', '.pro-head', '#pro', '.controls', '#welcome'],
  ],
};
const lookButton = find('#look-btn');

function showLook(look) {
  globalThis.startup.setLook(look);
  for (const [parent, ...children] of PLACES[look]) find(parent).append(...children.map(find));
  translateLook();
}

/** The two texts that are not the same in both looks. */
function translateLook() {
  const isNew = document.documentElement.dataset.look === 'new';
  lookButton.lastElementChild.textContent = t(isNew ? 'simpleLook' : 'newLook');
  box.placeholder = isNew ? t('placeholderLong', { menu: LANGUAGES[languageNow()].menu }) : t('placeholder');
}

lookButton.addEventListener('click', () => {
  const look = document.documentElement.dataset.look === 'new' ? 'simple' : 'new';
  keep({ look });
  showLook(look);
  scrollTo(0, 0);
  lookButton.focus(); // moving the blocks takes the focus away
});

// ---------------------------------------------------------------- the language

const chooser = find('#language');
for (const [code, { name }] of Object.entries(LANGUAGES)) {
  const option = new Option(name, code);
  option.lang = code;
  chooser.append(option);
}

const website = find('#website-link');
const startPage = website.href;

/** @param {unknown} chosen Nothing means the language of the browser. */
async function speak(chosen) {
  await useLanguage(chosen);
  translatePage();
  chooser.value = languageNow();
  website.href = languageNow() === 'en' ? startPage : startPage + languageNow();
}

chooser.addEventListener('change', async () => {
  const choice = chooser.value;
  if (!takeBack) hideToast(); // it is in the old language, but nobody should lose an undo
  await speak(choice);
  if (chooser.value !== choice) return; // another one was chosen in the meantime
  // Whoever chooses the language of the browser wants no special choice, so the popup follows the browser again.
  keep({ language: choice === languageFor(null, chrome.i18n.getUILanguage()) ? null : choice });
  translateLook();
  count();
  await pro.translate();
  showPro();
});

// ---------------------------------------------------------------- the links

// A review belongs into the store this copy came from. The page has the address of the other one.
if (document.documentElement.dataset.store === 'edge') find('#rate-link').href = `https://microsoftedge.microsoft.com/addons/detail/${chrome.runtime.id}`;

// ---------------------------------------------------------------- start

const pro = createPro({ getText: () => box.value, replaceText, resetFilters, say, keep, recount: () => { count(); showPro(); } });

/** For the buttons that take the numbers, while a long text still waits to be counted. */
function countNow() {
  if (!countLater.timer) return;
  count();
  showPro();
}

box.addEventListener('input', () => {
  if (steps.length) {
    steps = [];
    resetButton.disabled = true;
    hideToast();
  }
  textChanged();
});

for (const cell of cells) {
  const name = cell.querySelector('.count-name');
  cell.addEventListener('click', async () => {
    countNow();
    if (!(await copy(String(counts[cell.dataset.count]), t('numberCopied', { name: t(name.dataset.t), number: number(counts[cell.dataset.count]) })))) return;
    name.textContent = t('copied');
    cell.classList.add('is-copied');
    setTimeout(() => { name.textContent = t(name.dataset.t); cell.classList.remove('is-copied'); }, 1200);
  });
}

find('#copy-btn').addEventListener('click', () => {
  countNow();
  const keys = ['characters', 'charactersNoSpaces', 'words', 'paragraphs', 'sentences', 'whitespace'];
  copy(keys.map((key) => t('copyLine', { name: t(key), number: number(counts[key]) })).join('\n'), t('statsCopied'));
});

find('#clear-btn').addEventListener('click', () => {
  replaceText('', t('cleared'));
  save(); // not later, it may be a private text
  box.focus();
});
undoButton.addEventListener('click', () => {
  const action = takeBack;
  hideToast();
  action?.();
});

for (const choice of document.getElementsByName('theme')) {
  choice.addEventListener('change', () => {
    globalThis.startup.setTheme(choice.value);
    keep({ theme: choice.value });
  });
}

const saved = await globalThis.startup.saved;

await speak(saved.language);
showLook(saved.look === 'new' ? 'new' : 'simple');

// Version 1.1.0 only knew dark or not dark, and wrote it down when somebody used the switch.
const known = ['light', 'dark', 'system'].includes(saved.theme) ? saved.theme : undefined;
const theme = known ?? { true: 'dark', false: 'light' }[saved.darkTheme] ?? 'system';
globalThis.startup.setTheme(theme);
find(`input[name="theme"][value="${theme}"]`).checked = true;

box.value = saved.savedText ?? '';
// When something in the PRO part fails, the rest of the popup still works.
await pro.start(saved).catch(reportError);
count();
if (pro.isOn()) await pro.show(box.value, counted, counts).catch(reportError);
document.documentElement.classList.remove('is-waiting');
if (saved.rescued) saveLater();
else globalThis.startup.forgetLastWords(Date.now());
box.focus({ preventScroll: true });
box.scrollTop = 0;
