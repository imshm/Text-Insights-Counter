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

/** A full stop after one of these does not end the sentence: titles and short forms with more text behind them. */
const NEVER_LAST = list([
  'mr mrs ms mx dr prof rev hon mt gen col capt lt sgt gov sen rep vs cf viz e.g i.e', // English
  'डॉ डा प्रो पं कु स्व मि इंजी उदा प्रा लि रु रू', // Hindi
  'sra srta sres sras dra dres profa dña lic ing arq gral cnel tte sgto mons excmo excma sto sta av avda pza ctra dpto depto p.ej ee cfr', // Spanish
  'sras srs drs dras enga exmo exma ilmo ilma exa pça maj p.ex séc sécs obs', // Portuguese
  'hr fa dipl med rer nat jur phil mult habil hc hl z.b d.h u.a z.t bsp bzw bzgl vgl ggf ggü evtl sog inkl exkl zzgl abzgl einschl insb insbes ehem geb gez betr resp tel anm tsd mio mrd ca', // German
  'mm mme mmes mlle mlles mgr pr càd c.-à-d tél réf', // French
].join(' '));
/** After one of these it does, when the next word begins with a capital letter. */
const SOMETIMES_LAST = list('etc inc ltd co corp dept est approx min max a.m p.m uu ud uds aprox a.c d.c s.a s.l ltda cía cia usw usf u.ä o.ä n.chr v.chr jh jhdt chr e.v str ee.uu c.v cie j.-c');
/** The same for days and months, but only with a capital letter: Mon. and not the sun. */
const DAYS = list('mon tue tues wed thu thur thurs fri sat sun jan feb mar apr jun jul aug sep sept oct nov dec mär okt dez');
/** A name can follow here, so a capital letter says nothing: St. John, Sr. García. Only a typical first word ends the sentence. */
const BEFORE_NAMES = list('st ave rd blvd jr sr al');
/** Short forms only in front of a number: No. 5, Fig. 3, Jan. 1 */
const BEFORE_NUMBER = list([
  'no nos vol ch fig figs p pp pg sec art arts ed approx jan feb mar apr jun jul aug sep sept oct nov dec', // English
  'सं नं क्र पृ दि अनु', // Hindi
  'núm núms num nro nros pág págs pag cap secc tít teléf máx mín ene abr dic fev dez', // Spanish, Portuguese
  'nr nrn mind mrz abb tab kap abs bd ziff aufl mär okt', // German
  'chap tabl éd janv févr avr juill juil déc', // French
].join(' '));
/** In German a full stop makes a date: 3. Oktober */
const GERMAN_MONTHS = list('januar februar märz april mai juni juli august september oktober november dezember');
/** Behind one of these a single letter is a name, not a short form: vitamin C, plan B. */
const BEFORE_LETTER = list('vitamin plan grade type class option hepatitis appendix part section group team level size point phase category table figure letter');
/** Words that often begin a sentence. */
const STARTERS = list('the a an it he she we they you i this that these those there then in on at for from but and so if when while after before what who why how yes no my our your his her their its');

/** End marks with everything that closes behind them (quotes, brackets, emoji, footnotes like [1]), or a line break. */
const STOP = /([.!?…\p{Sentence_Terminal}]+)((?:[\p{Pe}\p{Pf}"'’“‘*_]|[ \u00a0\u202f]»|\[[\p{N}a-z]{1,4}\]|[⁰¹²³⁴-⁹]|[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f])*)(\s*)|\n\s*/gu;
const NEXT_WORD = /[\p{Ps}\p{Pi}"'*_¿¡]*([\p{L}\p{M}]*)/uy;
const BLANK_LINE = /\n[^\S\n]*\n/;

/** @param {string} text */
function countSentences(text) {
  const wrapped = wrappedBreaks(text);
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
    if (endsSentence(text, from, stop, STOP.lastIndex, wrapped)) close(STOP.lastIndex);
  }
  close(text.length + 1);
  return count;
}

/**
 * @param {string} text
 * @param {number} from Where this sentence began.
 * @param {RegExpExecArray} stop
 * @param {number} after The place behind the stop.
 * @param {Set<number>} wrapped
 */
function endsSentence(text, from, stop, after, wrapped) {
  const [all, marks, closers, gap] = stop;
  if (after >= text.length) return true;
  NEXT_WORD.lastIndex = after;
  const next = NEXT_WORD.exec(text)?.[1] ?? '';
  const small = /^\p{Ll}/u.test(next);

  if (marks === undefined) return BLANK_LINE.test(all) || !(small || wrapped.has(stop.index)); // a line that ends without an end mark
  const quoted = /^[ \u00a0\u202f]?[\p{Pe}\p{Pf}"'’“‘*_]/u.test(closers);
  if (gap === '' && (/^[.!?…]+$/.test(marks) || (quoted && next))) return false; // 3.14, example.com, ?q=1, “你好。”然后
  if (BLANK_LINE.test(gap)) return true;
  if (!gap.includes('\n') && /^[—–] ?\p{Ll}/u.test(text.slice(after, after + 4))) return false; // —¡Vámonos! —dijo Ana.

  if (marks === '.') {
    const line = text.slice(Math.max(from, stop.index - 40), stop.index);
    const word = line.match(/[^\s([{"'“‘„*_]*$/)?.[0] ?? '';
    const ahead = line.slice(0, line.length - word.length);
    const key = word.toLowerCase();
    const number = /^\p{N}/u.test(text.slice(after, after + 2));
    if (number && BEFORE_NUMBER.has(key)) return false;
    if (isListNumber(text, stop.index - word.length, key)) return false;
    if (/^\p{N}+$/u.test(word) && GERMAN_MONTHS.has(next.toLowerCase())) return false;
    if (/^e[xj]$/.test(key) && /(?:^|\s)p\.\s?$/i.test(ahead)) return false; // p. ex., p. ej.
    // 5 ms, 3 mm and 10:30 h are units and not a title or the beginning of a name. 5 p. m. is one of the hours.
    const unit = /^(?:ms|mm|[hmsglt])$/.test(word) && (/\p{N}\s?$/u.test(ahead) || (key === 'm' && /\s[ap]\.\s?$/i.test(ahead)));
    if ((NEVER_LAST.has(key) || /\.-ing$/.test(key)) && !unit) return false; // also Dr.-Ing.
    if (unit || SOMETIMES_LAST.has(key) || (DAYS.has(key) && /^\p{Lu}/u.test(word))) return !small && !number;
    if (BEFORE_NAMES.has(key) || isShortForm(word, ahead)) return !small && STARTERS.has(next.toLowerCase());
  } else if (/^[.…]+$/.test(marks)) {
    return !small; // Wait... what?
  }
  // "Stop!" he said. Hindi has no small letters, there the story goes on when the sentence began with the quote.
  const noCase = /^(?![\p{Lu}\p{Ll}])\p{L}/u.test(next);
  return !(quoted && (small || (noCase && /^\s*["'“‘«„]/.test(text.slice(from, from + 4)))));
}

/** J. K. Rowling, the U.S. Army, a Ph.D., एम.एस. धोनी, z. B. @param {string} word @param {string} ahead The text before it. */
function isShortForm(word, ahead) {
  if (/^(?:(?:\p{L}\p{M}*){1,3}\.)+(?:\p{L}\p{M}*){1,3}$/u.test(word)) return true;
  if (!/^\p{L}$/u.test(word) || word === 'I') return false;
  return !BEFORE_LETTER.has(ahead.match(/(\p{L}+)\s$/u)?.[1].toLowerCase() ?? '');
}

/** The 1. or a. or iv. in front of a line in a list. @param {string} text @param {number} at @param {string} word */
function isListNumber(text, at, word) {
  return /^(?:\p{N}{1,3}|\p{L}|[ivx]{1,5})$/u.test(word) && /(?:^|\n)[^\S\n]*$/.test(text.slice(Math.max(0, at - 20), at));
}

/**
 * Line breaks that are only there because the line was full, as in emails and in text from a PDF file:
 * the first word of the next line had no room any more. In a list or a poem that is true for a few lines only.
 * @param {string} text
 */
function wrappedBreaks(text) {
  /** @type {Set<number>} */
  const found = new Set();
  /** Of every line in this block: where it ends, how long it is, and how long its first word is. @type {number[]} */
  let block = [];
  let longest = 0;
  const close = () => {
    const breaks = block.length / 3 - 1;
    if (longest >= 30 && breaks > 0) {
      const full = [];
      for (let i = 0; i < breaks * 3; i += 3) if (block[i + 1] + 1 + block[i + 5] > longest) full.push(block[i]);
      if (full.length >= breaks * 0.6) for (const end of full) found.add(end);
    }
    block = [];
    longest = 0;
  };
  if (!text.includes('\n')) return found;
  for (let start = 0; start <= text.length;) {
    const at = text.indexOf('\n', start);
    const end = at < 0 ? text.length : at;
    const line = text.slice(start, end).trim();
    if (line) {
      const space = line.search(/\s/);
      block.push(end, line.length, space < 0 ? line.length : space);
      longest = Math.max(longest, line.length);
    } else if (block.length) {
      close();
    }
    start = end + 1;
  }
  close();
  return found;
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
