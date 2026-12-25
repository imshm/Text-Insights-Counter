// The text box, the numbers, the two looks, the theme and the messages. Everything behind the PRO switch is in pro.js.
import { countText } from './lib/counting.js';
import { showWords } from './lib/badge.js';
import { withoutHtml } from './lib/html.js';
import { createPro } from './pro.js';

const find = (selector) => document.querySelector(selector);
const box = find('#text-input');
const toast = find('.toast-notification');
const undoButtons = [toast.querySelector('button'), find('#reset-filters-btn')];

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
    const text = counts[cell.dataset.count].toLocaleString('en-US');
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
  try {
    await chrome.storage.local.set({ savedText: text, savedAt: Date.now() });
    globalThis.startup.forgetLastWords();
  } catch {
    say('This text is too long to keep. It is gone when you close this window.', { bad: true });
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

/** The text before the last change by a button, as long as nobody typed anything after it. */
let before = null;

function replaceText(text, message) {
  if (text === box.value) return false;
  before ??= box.value;
  box.value = text;
  for (const button of undoButtons) button.disabled = false;
  count();
  showPro();
  saveLater();
  say(message, { undo: true });
  return true;
}

function undo() {
  if (before === null) return;
  box.value = before;
  forgetBefore();
  count();
  showPro();
  saveLater();
  hideToast();
}

function forgetBefore() {
  before = null;
  for (const button of undoButtons) button.disabled = true;
  if (!toast.lastElementChild.hidden) hideToast();
}

// ---------------------------------------------------------------- messages

function say(message, { undo: canUndo = false, bad = false } = {}) {
  toast.firstElementChild.textContent = message;
  toast.lastElementChild.hidden = !canUndo;
  toast.classList.toggle('is-bad', bad);
  toast.classList.add('is-shown');
  clearTimeout(say.timer);
  say.timer = setTimeout(hideToast, canUndo || bad ? 6000 : 1800);
}

function hideToast() {
  clearTimeout(say.timer);
  toast.classList.remove('is-shown');
}

async function copy(text, message) {
  try {
    await navigator.clipboard.writeText(text);
    say(message);
    return true;
  } catch {
    say('Copying did not work. Please try again.', { bad: true });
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
  lookButton.lastElementChild.textContent = look === 'new' ? 'Simple look' : 'New look';
  box.placeholder = look === 'new'
    ? 'Type or paste your text here.\n\nOr select text on any page, right-click it and choose “Count selected text”.'
    : 'Paste your text here...';
}

lookButton.addEventListener('click', () => {
  const look = document.documentElement.dataset.look === 'new' ? 'simple' : 'new';
  chrome.storage.local.set({ look });
  showLook(look);
  scrollTo(0, 0);
  lookButton.focus(); // moving the blocks takes the focus away
});

// ---------------------------------------------------------------- start

const pro = createPro({ getText: () => box.value, replaceText, undo, say, recount: () => { count(); showPro(); } });

box.addEventListener('input', () => { forgetBefore(); textChanged(); });

for (const cell of cells) {
  const name = cell.querySelector('.count-name');
  const label = name.textContent;
  cell.addEventListener('click', async () => {
    if (countLater.timer) count();
    if (!(await copy(String(counts[cell.dataset.count]), `${label}: ${cell.querySelector('.count-value').textContent} copied`))) return;
    name.textContent = 'Copied';
    cell.classList.add('is-copied');
    setTimeout(() => { name.textContent = label; cell.classList.remove('is-copied'); }, 1200);
  });
}

find('#copy-btn').addEventListener('click', () => {
  if (countLater.timer) count();
  const names = { characters: 'Characters', charactersNoSpaces: 'Characters without spaces', words: 'Words', paragraphs: 'Paragraphs', sentences: 'Sentences', whitespace: 'Whitespace' };
  copy(Object.entries(names).map(([key, name]) => `${name}: ${counts[key].toLocaleString('en-US')}`).join('\n'), 'Stats copied');
});

find('#clear-btn').addEventListener('click', () => {
  replaceText('', 'Text cleared');
  save(); // not later, it may be a private text
  box.focus();
});
undoButtons[0].addEventListener('click', undo);

for (const choice of document.getElementsByName('theme')) {
  choice.addEventListener('change', () => {
    globalThis.startup.setTheme(choice.value);
    chrome.storage.local.set({ theme: choice.value });
  });
}

const saved = await globalThis.startup.saved;

showLook(saved.look === 'new' ? 'new' : 'simple');

// Version 1.1.0 only knew dark or not dark, and wrote it down when somebody used the switch.
const known = ['light', 'dark', 'system'].includes(saved.theme) ? saved.theme : undefined;
const theme = known ?? { true: 'dark', false: 'light' }[saved.darkTheme] ?? 'system';
globalThis.startup.setTheme(theme);
find(`input[name="theme"][value="${theme}"]`).checked = true;

box.value = saved.savedText ?? '';
await pro.start(saved);
count();
if (pro.isOn()) pro.show(box.value, counted, counts);
document.documentElement.classList.remove('is-waiting');
if (saved.rescued) saveLater();
else globalThis.startup.forgetLastWords();
box.focus({ preventScroll: true });
box.scrollTop = 0;
