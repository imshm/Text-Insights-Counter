// Takes things out of a text: punctuation, numbers, common words. Line breaks stay where they are.
import { NAMES_IN_CAPITALS } from './counting.js';
import { COMMON_WORDS } from './words.js';

/** Never a part of another word, or of a.m. and i.e. */
const BEFORE = String.raw`(?<![\p{L}\p{M}\p{N}]['’.-]?)`;
const AFTER = String.raw`(?!['’.-]?[\p{L}\p{M}\p{N}])`;
/** The English words also go with their short forms: do, don't, it's, I'm. */
const common = new Map(Object.entries(COMMON_WORDS).map(([language, words]) => [language, new RegExp(
  BEFORE + ({
    en: String.raw`(?:won['’]t|(?:${words.join('|')})(?:n['’]t|['’](?:s|m|d|t|re|ve|ll))?)`,
    fr: `(?:c['’]est-à-dire|qu['’]est-ce|${words.join('|')})`,
  }[language] ?? `(?:${words.join('|')})`) + AFTER,
  'giu',
)]));
/** The French l'eau becomes eau. L'Oréal and D'Artagnan are names, and c'est-à-dire is one of the common words. */
const FRENCH_START = new RegExp(String.raw`${BEFORE}(?:[ldjmtscn]|qu|jusqu|lorsqu|puisqu|quoiqu)['’](?=\p{L})(?!est-)`, 'giu');
const NAME = /^\p{Lu}[^]*\p{Lu}$/u;
const NUMBER = /\p{N}+(?:[.,:]\p{N}+)*/gu;
const MARKS = /[\p{P}$^=`~+<>|]+/gu;

/**
 * @param {string} text
 * @param {{ punctuation?: boolean, numbers?: boolean, commonWords?: boolean }} what
 * @param {string} language The language of the text, for the common words.
 */
export function filterText(text, { punctuation = false, numbers = false, commonWords = false }, language = 'en') {
  if (!punctuation && !numbers && !commonWords) return text;
  let result = text;
  if (commonWords) {
    const mixed = /\p{Ll}/u.test(text);
    if (language === 'fr') result = result.replace(FRENCH_START, (start, at, whole) => (mixed && NAME.test(start + whole[at + start.length]) ? start : ''));
    result = result.replace(common.get(language) ?? common.get('en'), (word) => (mixed && NAMES_IN_CAPITALS.test(word) ? word : ''));
  }
  if (numbers) result = result.replace(NUMBER, '');
  if (punctuation) result = result.replace(MARKS, withoutMarks);
  return tidy(result);
}

/** Between two words a mark becomes a space. Only don't and 3.14 keep theirs, there it is part of the word. */
function withoutMarks(/** @type {string} */ marks, /** @type {number} */ at, /** @type {string} */ whole) {
  const before = whole.slice(Math.max(0, at - 2), at);
  const after = whole.slice(at + marks.length, at + marks.length + 2);
  if (/^['’]$/.test(marks) && /\p{L}$/u.test(before) && /^\p{L}/u.test(after)) return marks;
  if (/^[.,:]$/.test(marks) && /\p{N}$/u.test(before) && /^\p{N}/u.test(after)) return marks;
  return /[\p{L}\p{M}\p{N}]$/u.test(before) && /^[\p{L}\p{N}]/u.test(after) ? ' ' : '';
}

/** Closes the holes: double spaces, and commas and full stops that lost their word. */
function tidy(/** @type {string} */ text) {
  return text
    .replace(/[^\S\n]+/g, ' ')
    .replace(/(?<=[.,!?;:…।]) [.,!?;:…।]+(?=\s|$)/g, '')
    .replace(/ (?=[.,!?;:…।]+(?:\s|$))/g, '')
    .replace(/^ ?[.,!?;:…।]+(?: |$)/gm, '')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
