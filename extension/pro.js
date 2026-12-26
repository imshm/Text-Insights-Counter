// Everything behind the PRO switch. The buttons are connected once, when the popup opens. The switch only shows and hides.
import { characterFrequency, countText, findHtml, readability, readingSeconds, wordFrequency } from './lib/counting.js';
import { filterText } from './lib/filters.js';
import { withoutHtml } from './lib/html.js';
import { dateAndTime, decimal, howManyWords, languageNow, number, percent, t } from './lib/texts.js';
import { asWritten, languageByWords, topWords } from './lib/words.js';

const HOW_MANY_TEXTS = 5;
const HOW_MANY_ROWS = 10;

const find = (selector) => document.querySelector(selector);
const write = (selector, text) => { find(selector).textContent = text; };

/** @param {string} tag @param {Record<string, unknown>} values @param {(Node | string)[]} children */
function make(tag, values = {}, ...children) {
  const element = Object.assign(document.createElement(tag), values);
  element.append(...children);
  return element;
}

function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  for (const [look, set] of [['only-simple', 's'], ['only-new', 'i']]) {
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('class', look);
    use.setAttribute('href', `#${set}-${name}`);
    svg.append(use);
  }
  return svg;
}

/**
 * The language a text is written in. The browser can tell it for a longer text, a few words are looked up in the lists of common words.
 * @param {string} text @param {Map<string, number>} words
 */
async function languageOf(text, words) {
  const sample = text.slice(0, 4000);
  if ((sample.match(/\p{L}/gu)?.length ?? 0) >= 40) {
    const { isReliable, languages: [first] = [] } = await chrome.i18n.detectLanguage(sample).catch(() => ({}));
    if (isReliable && first?.percentage >= 60) return first.language.split('-')[0];
  }
  return languageByWords(words, languageNow());
}

/** `getText` gives the text in the box right now. What is on the screen can be a moment older. */
export function createPro({ getText, replaceText, resetFilters, say, keep, recount }) {
  const toggle = find('#pro-toggle');
  const area = find('#pro');
  const leaveHtmlOut = find('#exclude-html');
  /** What is on the screen right now. */
  let now = { counted: '', counts: countText(''), frequency: { words: [], letters: [], punctuation: [], symbols: [] } };

  let showing = 0;

  const isOn = () => toggle.checked;
  const speed = () => Number(find('input[name="reading-speed"]:checked').value);

  // -------------------------------------------------------------- showing

  /** @param {string} text The text in the box. @param {string} counted The same text, or without its HTML. */
  async function show(text, counted, counts) {
    showing += 1;
    const mine = showing;
    const words = wordFrequency(counted);
    const language = await languageOf(counted, words);
    if (mine !== showing) return; // a newer text came in while the browser looked at this one
    now = { counted, counts, frequency: { words: topWords(counted, words, language), ...characterFrequency(counted) } };
    showReadingTime();
    // The formulas are made for English. For another language they would only give a wrong number.
    showReadability(language === 'en' ? readability(counted, words, counts.sentences) : null, counts.words);
    showFrequency();
    const { tags, codeBlocks } = findHtml(text);
    write('#html-tags-count', number(tags));
    write('#code-blocks-count', number(codeBlocks));
    find('#extract-text-btn').disabled = !tags;
    leaveHtmlOut.disabled = !tags && !leaveHtmlOut.checked;
    find('#numbers-note').hidden = !(leaveHtmlOut.checked && tags);
    find('#save-text-btn').disabled = !text.trim();
  }

  function showReadingTime() {
    const seconds = readingSeconds(now.counts.words, speed());
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    write('#reading-time', hours ? t('timeLong', { hours: number(hours), minutes }) : t('timeShort', { minutes, seconds: seconds % 60 }));
  }

  function showReadability(score, words) {
    find('#readability').hidden = !score;
    find('#readability-none').hidden = Boolean(score);
    if (!score) {
      write('#readability-none', t(words ? 'noScore' : 'noScoreYet'));
      write('#flesch-score', '');
      return;
    }
    const ease = [[90, 'veryEasy'], [80, 'easy'], [70, 'fairlyEasy'], [60, 'standard'], [50, 'fairlyDifficult'], [30, 'difficult'], [0, 'veryDifficult']];
    const grade = [[17, 'graduate'], [13, 'college'], [9, 'highSchool'], [7, 'middleSchool'], [1, 'elementarySchool']];
    const word = (table, value) => t(table.find(([from]) => value >= from)[1]);
    write('#flesch-score', score.ease);
    write('#flesch-desc', word(ease, score.ease));
    write('#grade-level', score.grade);
    write('#grade-desc', word(grade, score.grade));
    write('#avg-word-length', decimal(score.wordLength));
    write('#avg-sentence-length', decimal(score.sentenceLength));
    write('#complex-words', percent(score.longShare));
    fill('#flesch-gauge', score.ease / 100, score.ease < 50 ? 'is-hard' : score.ease < 70 ? 'is-middle' : '');
    fill('#grade-gauge', score.grade / 18, score.grade > 12 ? 'is-hard' : score.grade > 8 ? 'is-middle' : '');
  }

  function fill(selector, share, look) {
    const bar = find(selector);
    bar.className = look;
    bar.style.setProperty('--share', share);
  }

  function showFrequency() {
    const kind = find('input[name="frequency"]:checked').value;
    const all = now.frequency[kind];
    const about = {
      words: ['aboutWords', 'noWords'],
      letters: ['aboutLetters', 'noLetters'],
      punctuation: ['aboutPunctuation', 'noPunctuation'],
      symbols: ['aboutSymbols', 'noSymbols'],
    }[kind];
    write('#frequency-about', t(about[all.length ? 0 : 1]));
    const sum = kind === 'words' ? now.counts.words : all.reduce((total, { count }) => total + count, 0);
    const list = find('#frequency');
    list.classList.toggle('is-signs', kind !== 'words');
    list.replaceChildren(...all.slice(0, HOW_MANY_ROWS).map(({ item, count }) => {
      const name = kind === 'words' ? asWritten(item, now.counted) : item;
      const bar = make('i');
      bar.style.setProperty('--share', count / all[0].count);
      return make('li', { className: 'top-character' },
        make('span', { className: 'character', textContent: name, title: name }),
        make('span', { className: 'bar' }, bar),
        make('span', { className: 'character-count', textContent: number(count) }),
        make('span', { className: 'character-share', textContent: percent(count / sum) }));
    }));
  }

  // -------------------------------------------------------------- saved texts

  async function readHistory() {
    const { textHistory } = await chrome.storage.local.get('textHistory');
    return Array.isArray(textHistory) ? textHistory.filter((entry) => typeof entry?.text === 'string') : [];
  }

  /** Entries of version 1.1.0 have a finished date text and numbers that were counted in the old way. */
  const dateOf = (entry) => (entry.savedAt ? dateAndTime(entry.savedAt) : entry.date ?? '');
  const previewOf = (entry) => entry.text.slice(0, 200).replace(/\s+/g, ' ').trim();

  async function writeHistory(entries) {
    try {
      await chrome.storage.local.set({ textHistory: entries });
      showHistory(entries);
      return true;
    } catch {
      say(t('notSaved'), { bad: true });
      return false;
    }
  }

  function showHistory(entries) {
    const ticked = chosen();
    write('#history-about', entries.length ? t('lastTexts', { count: HOW_MANY_TEXTS }) : t('noTexts'));
    find('#history-list').replaceChildren(...entries.map((entry) => {
      const words = countText(entry.text).words;
      const tool = (name, label, action) => {
        const button = make('button', { type: 'button', className: 'tool', title: label, ariaLabel: `${label}: ${previewOf(entry).slice(0, 40)}` }, icon(name));
        button.addEventListener('click', action);
        return button;
      };
      return make('li', { className: 'history-item' },
        make('label', {},
          make('input', { type: 'checkbox', value: String(entry.id), checked: ticked.includes(String(entry.id)) }),
          make('span', { className: 'history-preview', textContent: previewOf(entry) }),
          make('span', { className: 'history-meta', textContent: `${howManyWords(words)}, ${dateOf(entry)}` })),
        tool('use', t('useText'), () => { if (!replaceText(entry.text, t('textInBox'))) say(t('alreadyInBox')); }),
        tool('close', t('delete'), () => deleteText(entry.id)));
    }));
    showCompare();
  }

  /** The next text moves under the mouse, so the second half of a double click must not delete it, too. */
  let deletedAt = -Infinity;

  async function deleteText(id) {
    if (performance.now() - deletedAt < 500) return;
    deletedAt = performance.now();
    const entries = await readHistory();
    const place = entries.findIndex((entry) => entry.id === id);
    if (place < 0 || !(await writeHistory(entries.toSpliced(place, 1)))) return;
    const buttons = document.querySelectorAll('.history-item .tool:last-child');
    (buttons[Math.min(place, buttons.length - 1)] ?? find('#save-text-btn')).focus();
    say(t('deleted'), { undo: async () => {
      const left = await readHistory();
      await writeHistory(left.toSpliced(place, 0, entries[place]).slice(0, HOW_MANY_TEXTS));
    } });
  }

  const chosen = () => [...document.querySelectorAll('#history-list :checked')].map((input) => input.value);
  function showCompare() {
    find('#compare-btn').disabled = chosen().length !== 2;
  }

  async function saveText() {
    const text = getText().trim();
    if (!text) return;
    const entry = { id: crypto.randomUUID(), text, savedAt: Date.now() };
    if (await writeHistory([entry, ...await readHistory()].slice(0, HOW_MANY_TEXTS))) say(t('textSaved'));
  }

  async function compare() {
    const ids = chosen();
    // The list begins with the newest text. In the table the older one comes first.
    const [newer, older] = (await readHistory()).filter(({ id }) => ids.includes(String(id)));
    if (!newer || !older) return;
    const names = { characters: 'characters', charactersNoSpaces: 'noSpaces', words: 'words', sentences: 'sentences', paragraphs: 'paragraphs', whitespace: 'whitespace' };
    const [first, second] = [older, newer].map((entry) => countText(entry.text));
    find('#comparison-first').replaceChildren(t('older'), make('span', { textContent: previewOf(older), title: previewOf(older) }));
    find('#comparison-second').replaceChildren(t('newer'), make('span', { textContent: previewOf(newer), title: previewOf(newer) }));
    find('#comparison tbody').replaceChildren(...Object.entries(names).map(([key, name]) => {
      const change = second[key] - first[key];
      return make('tr', {},
        make('th', { scope: 'row', textContent: t(name) }),
        make('td', { textContent: number(first[key]) }),
        make('td', { textContent: number(second[key]) }),
        make('td', { className: change > 0 ? 'is-more' : change < 0 ? 'is-less' : '', textContent: change > 0 ? `+${number(change)}` : number(change) }));
    }));
    find('#comparison').showModal();
  }

  // -------------------------------------------------------------- the buttons

  toggle.addEventListener('change', async () => {
    area.hidden = !isOn();
    keep({ proStatus: isOn() ? 'active' : 'inactive' });
    if (!isOn()) leaveHtmlOut.checked = false;
    find('#numbers-note').hidden = true;
    if (isOn()) showHistory(await readHistory());
    recount();
  });

  for (const input of document.getElementsByName('reading-speed')) {
    input.addEventListener('change', () => {
      keep({ readingSpeed: speed() });
      showReadingTime();
    });
  }
  for (const input of document.getElementsByName('frequency')) input.addEventListener('change', showFrequency);

  const chips = [...document.querySelectorAll('.chips input')];
  for (const chip of chips) chip.addEventListener('change', () => { find('#apply-filters-btn').disabled = !chips.some((each) => each.checked); });
  find('#apply-filters-btn').addEventListener('click', async () => {
    const [punctuation, numbers, commonWords] = chips.map((chip) => chip.checked);
    const text = getText();
    const language = await languageOf(text, wordFrequency(text));
    if (text !== getText()) return; // somebody typed on in the meantime
    if (!replaceText(filterText(text, { punctuation, numbers, commonWords }, language), t('filtersApplied'), 'filter')) say(t('nothingToFilter'));
  });
  find('#reset-filters-btn').addEventListener('click', () => {
    resetFilters();
    for (const chip of chips) chip.checked = false;
    find('#apply-filters-btn').disabled = true;
    chips[0].focus(); // the button is off now and would lose the focus
  });

  leaveHtmlOut.addEventListener('change', recount);
  find('#extract-text-btn').addEventListener('click', () => replaceText(withoutHtml(getText()), t('htmlRemoved'), 'filter'));

  find('#save-text-btn').addEventListener('click', saveText);
  find('#compare-btn').addEventListener('click', compare);
  find('#history-list').addEventListener('change', showCompare);
  find('#comparison').addEventListener('click', (event) => {
    if (event.target === event.currentTarget || event.target.closest('[data-close]')) event.currentTarget.close();
  });

  function writeSpeeds() {
    for (const place of document.querySelectorAll('[data-speed]')) place.textContent = t('wpm', { speed: place.dataset.speed });
  }

  return {
    isOn,
    show,
    /** After another language was chosen. The numbers follow with the next `show`. */
    async translate() {
      writeSpeeds();
      if (isOn()) showHistory(await readHistory().catch(() => []));
    },
    leavesHtmlOut: () => isOn() && leaveHtmlOut.checked,
    /** @param {Record<string, unknown>} saved */
    async start({ proStatus, readingSpeed }) {
      writeSpeeds();
      toggle.checked = proStatus === 'active';
      area.hidden = !toggle.checked;
      const known = find(`input[name="reading-speed"][value="${Number(readingSpeed) || 200}"]`);
      if (known) known.checked = true;
      if (toggle.checked) showHistory(await readHistory().catch(() => []));
    },
  };
}
