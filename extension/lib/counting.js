// Counts text. There is nothing of a browser page in here, so the popup, the background script, the tests
// and the counter on textinsights.imshyam.in all use this same file.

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

// ---------------------------------------------------------------- sentences

/** @param {string} words */
const list = (words) => new Set(words.split(' '));

/** A full stop after one of these does not end the sentence. */
const NEVER_LAST = list('mr mrs ms mx dr prof rev hon st mt gen col capt lt sgt gov sen rep vs cf viz e.g i.e डॉ प्रो');
/** After one of these it does, when the next word begins with a capital letter. */
const SOMETIMES_LAST = list('etc jr sr inc ltd co corp al dept est approx a.m p.m');
/** Short forms only in front of a number: No. 5, Fig. 3, Jan. 1 */
const BEFORE_NUMBER = list('no nos nr vol ch fig figs p pp pg sec art ed ca approx jan feb mar apr jun jul aug sep sept oct nov dec');
/** Words that often begin a sentence. They decide after "U.S." and "plan B.", where a capital letter alone says nothing. */
const STARTERS = list('the a an it he she we they you i this that these those there then in on at for from but and so if when while after before what who why how yes no my our your his her their its');

/** One or more end marks with the quotes and brackets that close after them, or a line break. */
const STOP = /([.!?…\p{Sentence_Terminal}]+)([\p{Pe}\p{Pf}"'’*_]*)(\s*)|\n\s*/gu;
const NEXT_WORD = /[\p{Ps}\p{Pi}"'*_¿¡]*([\p{L}\p{M}]*)/uy;
const BLANK_LINE = /\n[^\S\n]*\n/;

/** @param {string} text */
function countSentences(text) {
  const letter = /[\p{L}\p{N}]/gu;
  let letterAt = letter.exec(text)?.index ?? Infinity;
  let count = 0;
  let from = 0;
  /** Everything up to `to` is one sentence, if there is a letter or a number in it. @param {number} to */
  const close = (to) => {
    if (letterAt < to) {
      count += 1;
      letter.lastIndex = to;
      letterAt = letter.exec(text)?.index ?? Infinity;
    }
    from = to;
  };
  STOP.lastIndex = 0;
  for (let stop = STOP.exec(text); stop; stop = STOP.exec(text)) {
    if (endsSentence(text, from, stop, STOP.lastIndex)) close(STOP.lastIndex);
  }
  close(text.length + 1);
  return count;
}

/**
 * @param {string} text
 * @param {number} from Where this sentence began.
 * @param {RegExpExecArray} stop
 * @param {number} after The place behind the stop.
 */
function endsSentence(text, from, stop, after) {
  const [all, marks, closers, gap] = stop;
  if (after >= text.length) return true;
  NEXT_WORD.lastIndex = after;
  const next = NEXT_WORD.exec(text)?.[1] ?? '';
  const small = /^\p{Ll}/u.test(next);

  if (marks === undefined) return !small || BLANK_LINE.test(all); // a line that ends without an end mark
  if (gap === '' && /^[.!?…]+$/.test(marks)) return false; // 3.14, example.com, ?q=1
  if (BLANK_LINE.test(gap)) return true;

  if (marks === '.') {
    const word = text.slice(Math.max(from, stop.index - 20), stop.index).match(/[^\s([{"'“‘„*_]*$/)?.[0] ?? '';
    const key = word.toLowerCase();
    const number = /^\p{N}/u.test(text.slice(after, after + 2));
    if (NEVER_LAST.has(key)) return false;
    if (number && BEFORE_NUMBER.has(key)) return false;
    if (isListNumber(text, stop.index - word.length, key)) return false;
    if (SOMETIMES_LAST.has(key)) return !small && !number;
    const initial = /^\p{Lu}$/u.test(word) && word !== 'I';
    if (initial || /^(?:\p{L}\.)+\p{L}$/u.test(word)) return !small && STARTERS.has(next.toLowerCase());
  } else if (/^[.…]+$/.test(marks)) {
    return !small; // Wait... what?
  }
  return !(small && closers); // "Stop!" he said.
}

/** The 1. or a. or iv. in front of a line in a list. @param {string} text @param {number} at @param {string} word */
function isListNumber(text, at, word) {
  return /^(?:\p{N}{1,3}|\p{L}|[ivx]{1,5})$/u.test(word) && /(?:^|\n)[^\S\n]*$/.test(text.slice(Math.max(0, at - 20), at));
}

// ---------------------------------------------------------------- how often is what in the text

/** Words that say little about a text. */
export const COMMON_WORDS = (
  'a an the and but or nor so if as than then because while on at to by in of for from with without into onto over under about after before between through during up down out off '
  + 'is are was were be been being am have has had having do does did doing will would shall should may might must can could '
  + 'i you he she it we they me him her us them my your his its our their mine yours hers ours theirs this that these those there here '
  + 'what which who whom whose when where why how not no yes too very just also only own same such both each all any some more most other'
).split(' ');

const COMMON = new Set(COMMON_WORDS);
/** The word itself, without the quotes, brackets and commas around it. */
const CORE = /[\p{L}\p{M}\p{N}]+(?:[^\s\p{L}\p{M}\p{N}]+[\p{L}\p{M}\p{N}]+)*/u;

/**
 * Every different word in small letters, and how often it is there.
 * @param {string} text
 * @returns {Map<string, number>}
 */
export function wordFrequency(text) {
  const found = new Map();
  eachWord(text, (word) => {
    const core = CORE.exec(word)?.[0].toLowerCase().replaceAll('’', "'");
    if (core) found.set(core, (found.get(core) ?? 0) + 1);
  });
  return found;
}

/** @param {Map<string, number>} found @returns {Ranked[]} */
const ranked = (found) => [...found].map(([item, count]) => ({ item, count })).sort((a, b) => b.count - a.count);

/**
 * The words that say something about the text: no "the" and "and", no numbers alone, no web addresses.
 * @param {string} text
 * @param {Map<string, number>} words
 */
export function topWords(text, words = wordFrequency(text)) {
  return ranked(words).filter(({ item }) => item.length <= 40 && /\p{L}/u.test(item) && !COMMON.has(item.replace(/(?:n't|'\p{L}{1,2})$/u, '')));
}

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
    latin += (word.match(/[a-z0-9]/g)?.length ?? 0) * count;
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

const TAG = /<\/?[a-z][a-z0-9:-]*(?=[\s/>])[^<>]*>|<!--|<!doctype\b/gi;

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
