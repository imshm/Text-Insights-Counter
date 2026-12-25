// Takes things out of a text: punctuation, numbers, common words. Line breaks stay where they are.
import { COMMON_WORDS, NAMES_IN_CAPITALS } from './counting.js';

/** A common word with its short forms: do, don't, it's, I'm. Never a part of another word, or of a.m. and i.e. */
const COMMON = new RegExp(
  String.raw`(?<![\p{L}\p{M}\p{N}]['’.-]?)(?:won['’]t|(?:${COMMON_WORDS.join('|')})(?:n['’]t|['’](?:s|m|d|t|re|ve|ll))?)(?!['’.-]?[\p{L}\p{M}\p{N}])`,
  'giu',
);
const NUMBER = /\p{N}+(?:[.,:]\p{N}+)*/gu;
const MARKS = /[\p{P}$^=`~+<>|]+/gu;

/**
 * @param {string} text
 * @param {{ punctuation?: boolean, numbers?: boolean, commonWords?: boolean }} what
 */
export function filterText(text, { punctuation = false, numbers = false, commonWords = false }) {
  if (!punctuation && !numbers && !commonWords) return text;
  let result = text;
  if (commonWords) {
    const mixed = /\p{Ll}/u.test(text);
    result = result.replace(COMMON, (word) => (mixed && NAMES_IN_CAPITALS.test(word) ? word : ''));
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
