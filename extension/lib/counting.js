// Counts text. There is nothing of a browser page in here, so the popup, the background script, the tests
// and the counter on textinsights.imshyam.in all use this same file.

import { countSentences } from './sentences.js';

/**
 * @typedef {object} Counts
 * @property {number} characters One character is what a person sees as one, so an emoji is one.
 * @property {number} charactersNoSpaces
 * @property {number} words
 * @property {number} sentences
 * @property {number} paragraphs Every line that is not empty.
 * @property {number} whitespace Spaces, tabs and line breaks.
 */

/** @typedef {{ item: string, count: number }} Ranked */

const byCharacter = new Intl.Segmenter('en', { granularity: 'grapheme' });
const byWord = new Intl.Segmenter('en', { granularity: 'word' });

/** @param {string} text @returns {Counts} */
export function countText(text) {
  const clean = text.includes('\r') ? text.replace(/\r\n?/g, '\n') : text;
  const characters = countCharacters(clean);
  const whitespace = clean.length - clean.replace(/\s+/g, '').length;
  let words = 0;
  eachWord(clean, () => { words += 1; });
  return {
    characters,
    charactersNoSpaces: characters - whitespace,
    words,
    sentences: countSentences(clean),
    paragraphs: countParagraphs(clean),
    whitespace,
  };
}

// ---------------------------------------------------------------- characters

/** Without one of these every character stands alone, and the length is the answer. */
const CAN_JOIN = /[^\0-\x0c\x0e-\u02ff\u2010-\u2027\u2030-\u205e\u20a0-\u20c0\u2122]/;

/** @param {string} text */
function countCharacters(text) {
  if (!CAN_JOIN.test(text)) return text.length;
  let count = 0;
  for (const _ of byCharacter.segment(text)) count += 1;
  return count;
}

// ---------------------------------------------------------------- words

const TOKEN = /[^\s—]+/g;
const LETTER = /[\p{L}\p{N}]/u;
/** Scripts that put no space between two words. The browser finds their words with its own word lists. */
const NO_SPACES = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;

/**
 * A word stands between spaces, line breaks or long dashes, and has a letter or a number in it.
 * @param {string} text
 * @param {(word: string) => void} use
 */
function eachWord(text, use) {
  const mixed = NO_SPACES.test(text);
  TOKEN.lastIndex = 0;
  for (let match = TOKEN.exec(text); match; match = TOKEN.exec(text)) {
    const token = match[0];
    if (mixed && NO_SPACES.test(token)) {
      for (const part of byWord.segment(token)) if (part.isWordLike) use(part.segment);
    } else if (LETTER.test(token)) {
      use(token);
    }
  }
}

// ---------------------------------------------------------------- paragraphs

/** @param {string} text */
function countParagraphs(text) {
  const line = /\S.*/g;
  let count = 0;
  while (line.test(text)) count += 1;
  return count;
}

// ---------------------------------------------------------------- how often is what in the text

/** Written like this they are names, in a text that also has small letters. */
export const NAMES_IN_CAPITALS = /^(?:US|WHO|IT)$/;
/** The word itself, without the quotes, brackets and commas around it. */
const CORE = /[\p{L}\p{M}\p{N}]+(?:[^\s\p{L}\p{M}\p{N}]+[\p{L}\p{M}\p{N}]+)*/u;

/**
 * Every different word in small letters, and how often it is there. Only US, WHO and IT keep their capital letters.
 * @param {string} text
 * @returns {Map<string, number>}
 */
export function wordFrequency(text) {
  const found = new Map();
  const mixed = /\p{Ll}/u.test(text);
  eachWord(text, (word) => {
    const own = CORE.exec(word)?.[0] ?? '';
    const core = mixed && NAMES_IN_CAPITALS.test(own) ? own : own.toLowerCase().replaceAll('’', "'");
    if (core) found.set(core, (found.get(core) ?? 0) + 1);
  });
  return found;
}

/** The most frequent first. @param {Map<string, number>} found @returns {Ranked[]} */
export const ranked = (found) => [...found].map(([item, count]) => ({ item, count })).sort((a, b) => b.count - a.count);

/**
 * @param {string} text
 * @returns {{ letters: Ranked[], punctuation: Ranked[], symbols: Ranked[] }} Numbers and emoji are with the symbols.
 */
export function characterFrequency(text) {
  /** @type {Map<string, number>} */
  const found = new Map();
  const add = (/** @type {string} */ item, /** @type {number} */ count) => found.set(item, (found.get(item) ?? 0) + count);
  if (CAN_JOIN.test(text)) {
    for (const { segment } of byCharacter.segment(text)) add(segment.toLowerCase(), 1);
  } else {
    const counts = new Uint32Array(0x2200);
    for (let i = 0; i < text.length; i += 1) counts[text.charCodeAt(i)] += 1;
    counts.forEach((count, code) => { if (count) add(String.fromCharCode(code).toLowerCase(), count); });
  }
  /** @type {{ letters: Ranked[], punctuation: Ranked[], symbols: Ranked[] }} */
  const groups = { letters: [], punctuation: [], symbols: [] };
  for (const entry of ranked(found)) {
    if (/^[\s\p{C}]/u.test(entry.item)) continue;
    if (/^[\p{L}\p{M}]/u.test(entry.item)) groups.letters.push(entry);
    else if (/^\p{P}/u.test(entry.item)) groups.punctuation.push(entry);
    else groups.symbols.push(entry);
  }
  return groups;
}

// ---------------------------------------------------------------- reading

/** @param {number} words @param {number} wordsPerMinute */
export function readingSeconds(words, wordsPerMinute) {
  return Math.ceil((words / wordsPerMinute) * 60);
}

/**
 * The Flesch Reading Ease and the Flesch-Kincaid grade. Both are made for English, so another alphabet gets no score.
 * @param {string} text
 * @param {Map<string, number>} words
 * @param {number} sentences
 */
export function readability(text, words = wordFrequency(text), sentences = countSentences(text)) {
  let total = 0;
  let letters = 0;
  let latin = 0;
  let syllables = 0;
  let long = 0;
  for (const [word, count] of words) {
    const own = word.match(/[\p{L}\p{N}]/gu)?.length ?? 0;
    const spoken = countSyllables(word) || 1;
    total += count;
    letters += own * count;
    latin += (word.match(/[a-z0-9]/gi)?.length ?? 0) * count;
    syllables += spoken * count;
    if (spoken >= 3) long += count;
  }
  if (!total || !sentences || latin < letters * 0.8) return null;
  const perSentence = total / sentences;
  const perWord = syllables / total;
  const within = (/** @type {number} */ value, /** @type {number} */ low, /** @type {number} */ high) => Math.min(Math.max(Math.round(value), low), high);
  return {
    ease: within(206.835 - 1.015 * perSentence - 84.6 * perWord, 0, 100),
    grade: within(0.39 * perSentence + 11.8 * perWord - 15.59, 1, 18),
    wordLength: letters / total,
    sentenceLength: perSentence,
    longShare: long / total,
  };
}

/** Two vowels next to each other that are spoken one after the other: i-dea, cre-ate, vi-deo, sci-ence, li-on, po-em, us-u-al, qui-et, do-ing. */
const SPLIT_VOWELS = /[aeiouy]\w*ea$|creat|\w[ie]o$|scien|^[^aeiouy]*i[ao]|oe[mt]|ual|iet|[aeiou]ing$/g;

/** A good guess for English words. @param {string} word */
export function countSyllables(word) {
  const letters = word.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '').slice(0, 60);
  if (!letters) return 0;
  const spoken = letters
    .replace(/qu/g, 'q')
    .replace(/^some(?=[bhtw])|^busi(?=ness)|^ever(?=y)/, (start) => ({ some: 'som', busi: 'bis', ever: 'evr' })[start] ?? start)
    .replace(/(?<=[aeiouy].*[^aeioudt])ed$/, '') // jumped, but want-ed
    .replace(/(?<=[aeiouy].*[^aeiousxzcgh])es$/, '') // makes, but box-es
    .replace(/(?<=[aeiouy].*[^aeioul])e$|(?<=[aeiouy]l)e$|(?<=^[^aeiou]*e?y)e$/, ''); // make and whole, but ta-ble
  const groups = spoken.replace(/y(?=[aeiou])/g, '-').match(/[aeiouy]+/g)?.length ?? 0;
  return Math.max(1, groups + (spoken.match(SPLIT_VOWELS)?.length ?? 0));
}

// ---------------------------------------------------------------- HTML

/** Only real names, so that List<String> and an address between < and > stay text. A name with a hyphen is always allowed in HTML. */
const NAMES = 'a|abbr|address|area|article|aside|audio|b|base|bdi|bdo|big|blockquote|body|br|button|canvas|caption|center|circle|cite|code|col|colgroup|data|datalist|dd|defs|del|details|dfn|dialog|div|dl|dt|ellipse|em|embed|fieldset|figcaption|figure|font|footer|form|frame|frameset|g|h[1-6]|head|header|hgroup|hr|html|i|iframe|img|input|ins|kbd|label|legend|li|link|main|map|mark|math|menu|meta|meter|nav|noscript|object|ol|optgroup|option|output|p|param|path|picture|polygon|polyline|pre|progress|q|rect|rp|rt|ruby|s|samp|script|search|section|select|slot|small|source|span|strike|strong|style|sub|summary|sup|svg|table|tbody|td|template|textarea|tfoot|th|thead|time|title|tr|track|tt|u|ul|var|video|wbr|[a-z][a-z0-9]*-[a-z0-9-]*';
const TAG = new RegExp(`<\\/?(?:${NAMES})(?=[\\s/>])[^<>]*>|<!--|<!doctype\\b`, 'gi');
/** Every < that does not begin a tag. */
export const NOT_A_TAG = new RegExp(`<(?!\\/?(?:${NAMES})(?=[\\s/>])|!--|!doctype\\b)`, 'gi');

/** @param {string} text */
export function findHtml(text) {
  let tags = 0;
  TAG.lastIndex = 0;
  while (TAG.test(text)) tags += 1;
  return { tags, codeBlocks: countCodeBlocks(text) };
}

/** Blocks between ``` and ```, and what stands in <pre> or <code>. A <code> inside a <pre> belongs to it. @param {string} text */
function countCodeBlocks(text) {
  const small = text.toLowerCase();
  const opening = /```|<(pre|code)(?=[\s>])[^<>]*>/g;
  /** Ends that do not come any more, so nobody has to look for them again. */
  const missing = new Set();
  let count = 0;
  for (let open = opening.exec(small); open; open = opening.exec(small)) {
    const end = open[1] ? `</${open[1]}` : '```';
    if (missing.has(end)) continue;
    const at = small.indexOf(end, opening.lastIndex);
    if (at < 0) {
      missing.add(end);
    } else {
      count += 1;
      opening.lastIndex = at + end.length;
    }
  }
  return count;
}
