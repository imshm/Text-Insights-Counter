// Where does a sentence end? At . ! ? … and the Hindi ।, at the end of a line, and at an emoji before a capital letter.
// But not in Dr. Smith, 3.14, Wait... what?, "Stop!" he said, and not where an email program has broken a long line.
// The first half are the words, the second half the rules.

/** @param {string[]} lines */
const list = (...lines) => new Set(lines.join(' ').split(' '));

// ---------------------------------------------------------------- short forms
// All languages together, because nobody says in which language a text is.
// How a word is written here counts: dr is also Dr, but Hr is only Hr. So "Please ask HR." and "It takes 1 hr." stay whole sentences.

/** A full stop after one of these does not end the sentence: titles and short forms with more text behind them. */
const NEVER_LAST = list(
  'mr mrs ms mx dr prof rev hon mt gen col capt lt sgt gov sen Rep univ vs cf viz eg ie e.g i.e', // English
  'pvt smt shri asst addl Adv Dist Dy Mohd Md M/s Ref Std Ans INT EXT', // English in India, and film scripts
  'डॉ डा प्रो पं कु स्व श्री मि इंजी उदा प्रा लि रु रू', // Hindi
  'ए बी सी डी ई एफ एच जे के एल एम एन ओ आर एस टी यू वी डब्ल्यू एक्स वाई जेड', // Hindi initials: के. एल. राहुल
  'sra srta sres sras dra dres profa dña lic arq gral cnel tte sgto mons excmo excma sto sta av avda pza ctra dpto depto p.ej ee cfr Ing Fco', // Spanish
  'srs drs dras exmo exma ilmo pça p.ex séc sécs Eng Maj Exa Obs Jd', // Portuguese
  'dipl hl z.b d.h z.t z.zt bsp bzw bzgl vgl ggf ggü evtl sog inkl exkl zzgl abzgl einschl insb insbes ehem geb gebr gez betr resp anm ca Hd', // German
  'mme mmes mlle mlles càd c.-à-d réf bd MM Mgr Pr Ste', // French
);
/** Hindi initials that are also words. They need another initial next to them: पी. वी. सिंधु */
const ALSO_INITIALS = list('जी पी आई');
/** They belong to the title in front of them: Dr. med. Weber, Prof. Dr. h.c. mult. Meier */
const AFTER_TITLE = list('med rer nat jur phil pol theol dent vet mult habil hc');
/** After one of these it does, when the next word begins with a capital letter. */
const SOMETIMES_LAST = list(
  'etc inc ltd co corp dept regd est approx a.m p.m',
  'uu ud uds aprox a.c d.c s.a s.l ltda cía Cia ee.uu c.v cie j.-c',
  'usw usf u.ä o.ä n.chr v.chr chr jh jhdt e.v mwst',
);
/** The same for days and months, but only with a capital letter: Mon. and not the sun. */
const DAYS = list('mon tue tues wed thu thur thurs fri sat sun jan feb mar apr jun jul aug sep sept oct nov dec mär okt dez mo di mi sa');
/** Two German days are English words: So. geschlossen, but "I think so. Do it." */
const SO_AND_DO = list('So Do');
const OPEN_OR_NOT = list('zu geschlossen frei bis und ab von nur nach');
/** A name can follow here, so a capital letter says nothing: St. John, Sr. García, Fr. Müller. Only a typical first word ends the sentence. */
const BEFORE_NAMES = list('st ave rd blvd jr sr al govt u.a Hr Fr Fa Bros');
/** Short forms only in front of a number: No. 5, Fig. 3, Jan. 1 */
const BEFORE_NUMBER = list(
  'no nos vol ch fig figs p pp pg sec art ed approx rs jan feb apr jun jul aug sep sept oct nov dec apt bldg ext', // English
  'सं नं क्र पृ दि अनु', // Hindi
  'núm núms num nro nros pág págs pag cap secc tít tel teléf máx mín ene abr dic fev apto ap bl cj sl', // Spanish, Portuguese
  'nrn mind mrz mär okt Abb Tab Kap Abs Ziff Aufl Bj Kl So Do', // German, and every word that ends with nr
  'chap tabl éd tél env janv févr avr juill juil déc th dim larg', // French
);
/** These months are also words: 3 dez. 2026 and dez. 2026, but "Tenho dez. 3 são azuis." */
const MONTHS_AND_WORDS = list('mar ago set out dez');
/** And these are words when one of the small English words stands in front of them: never mind, a sec, your new cap. */
const ALSO_WORDS = list('mind sec cap');
const OWN = /(?:^|\s)(?:an?|the|this|that|my|your|his|her|our|their|never)\s(?:\p{L}+\s)?$/iu;
/** At 10 a.m. Monday, 5 p.m. EST, but "We close at 6 p.m. Sunday is our day off." */
const BEHIND_THE_TIME = /^(?:(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day(?! (?:is|was|will|has|we|I|you|he|she|they|it|the|my|our) )|(?!IT)[A-Z]{1,4}T|UTC)(?!\p{L})/u;
/** Behind one of these a single letter is a name, not a short form: vitamin C, plan B. */
const BEFORE_LETTER = list(
  'vitamin plan grade type class option hepatitis appendix part section group team level size point phase category table figure letter',
  'vitamina vitamine plano bloco bloque categoria turma classe clase tipo grupo opção opción klasse gruppe typ kategorie groupe catégorie',
);

// ---------------------------------------------------------------- behind a number

/** After these units a small word goes on: 2 oz. of milk. After the ones that are also words only these small words do: 5 min. at 180 degrees. */
const UNITS = list('oz lb lbs tsp tbsp tbs pcs ft yd h m s g l t');
const UNITS_AND_WORDS = list('ms mm cm km kg ml hl in min mins hr hrs sec secs');
const AFTER_UNIT = list('of at per to and or on for each long wide tall high deep thick away until before after from with by de del por y e o ou à a et bei und oder pro lang breit hoch');
/** 5 ft. 3 in., 1 hr. 30 min., but "He weighs 80 kg. 5 years ago it was 60." */
const SMALLER_UNIT = /^\p{N}+\s?(?:mins?|secs?|in|oz|mm|cm|g|ml|s)(?!\p{L})/u;
/** 60 W., 25 L., but in 1995 W. Brown left */
const BIG_UNITS = list('W V L A');
const UP_TO_999 = /(?:^|[^\p{N}])\p{N}{1,3}(?:[.,]\p{N}+)?\s?$/u;
/** In German the thing itself follows: 5 Mio. Euro, 5 Std. Arbeit */
const BEFORE_THINGS = list('mio mrd tsd Std Min Sek Stk Wo Tg');
/** In German a full stop makes a date (3. Oktober) and a place in a row (im 19. Jahrhundert, der 2. Weltkrieg, die 5. und 6. Klasse). */
const GERMAN_MONTHS = list('januar februar märz april mai juni juli august september oktober november dezember');
const GERMAN_ORDER = /(?:(?:^|[^\p{L}])(?:der|die|den|dem|vom|zum|zur|beim|jede[nmrs]?)|\p{N}\. (?:und|oder|bis|sowie))\s$/iu;
const AND_ANOTHER = /^(?:und|oder|bis|sowie) \p{N}{1,3}\./u;
const GERMAN_DAY = /(?:^|(?<!(?:^|\s)i)\s)am\s$/i;
const GERMAN_DATE = /(?:^|\s)(?:am|vom|zum|bis|ab|seit|der|den|dem)\s$/i;
const GERMAN_PLACE = /(?:^|\s)(?:am|im|ins|das|des|eine?[nmrs]?)\s$/i;
const GERMAN_NOUNS = /^(?:Jahrh|Jahrt|Jh|Halbj|Lebensj|Quartal|Semester|Monat|Woche|Klasse|Stock|Obergeschoss|OG$|Mal$|Platz|Teil|Kapitel|Runde|Advent|\p{L}*(?:[tT]ag|[jJ]ahr)(?:s|es|en|e)?$)/u;

// ---------------------------------------------------------------- what comes after

/** Words that often begin a sentence. */
const STARTERS = list('the a an it he she we they you i this that these those there then in on at for from but and so if when while after before what who why how yes no my our your his her their its');
/** The same in German. Behind a single letter they could be a name: S. Das */
const GERMAN_STARTERS = list('das der die den dem ein eine er sie es wir ihr ich du man mein meine unser unsere mehr aber und oder dann danach dort da hier heute gestern morgen jetzt nun wenn weil wer wie wo was warum ja nein nicht kein keine bitte danke auch viele liebe beste im um mit nach');
/** And in a chat, behind an emoji: Great 😂 See you. But in Happy Birthday 🎉 Rahul Sharma the sentence goes on. */
const CHAT_STARTERS = list(
  'see thanks thank please let call can could will would do did does have has are is was good great hope love miss come ok okay sorry also just now today tomorrow take send tell',
  'kal main mai mein aap tum hum kya koi abhi aur phir te me yo gracias muchas hasta vamos mañana obrigado obrigada vou você até hoje amanhã merci je tu vous à bonne wann kommst hast bist',
);
/** "Stop!" Tom said. */
const SAID = /^(?:I|\p{Lu}[\p{L}'’.-]+(?: \p{Lu}[\p{L}'’-]+)?) (?:(?:said|says|asked|asks|thought|whispered|replied|answered|exclaimed)(?!\p{L})|(?:cried|shouted|yelled|screamed)(?!\p{L}| and ))/u;
/** “चलो।” राम ने कहा। */
const SAID_IN_HINDI = /^(?![^।]*नहीं)[^।.!?…\n"'“”‘’]{1,60}?\s(?:कहा|पूछा|बोला|बोली|बोले|बताया|चिल्लाया|चिल्लाई|चिल्लाए|पुकारा|सोचा|समझाया|फुसफुसा\p{M}*(?:या|ई|ए)|बुदबुदा\p{M}*(?:या|ई|ए)|आवाज़ दी|आवाज़ लगाई|जवाब दिया|उत्तर दिया)(?:\s(?:था|थी|थे|है))?\s*[।.]/u;
/** Viens ! dit-il. */
const SAID_IN_FRENCH = /^\p{Ll}+-(?:t-)?(?:il|elle|ils|elles|on|je|nous|vous)(?!\p{L})/u;

// ---------------------------------------------------------------- lines

/** A label with a number: Step 2. Mix the flour. */
const LABEL = /(?:^|\n)\s*(?:question|exercise|chapter|lesson|unit|step|part|section|article|rule|day|प्रश्न|उत्तर|पाठ|अध्याय|भाग|चरण|pregunta|ejercicio|capítulo|paso|parte|artículo|pergunta|exercício|passo|artigo|frage|aufgabe|kapitel|schritt|teil|artikel|exercice|chapitre|étape|partie)\s$/iu;
/** What begins a new line on purpose: "- milk", "1. milk", "a) milk", "✅ milk", "Monday: closed", "¿Vas?", "(he sits down)", or an address alone in its line. */
const NEW_LINE = /^(?:[-–—*•·▪◦‣✓✔☐→+](?:\s|$)|\p{Emoji_Presentation}|\p{N}{1,3}[.)](?:\s|$)|\(?\p{L}[.)](?:\s|$)|[¿¡]|\([^()\n]{1,60}\)\s*(?:\n|$)|[\p{Lu}\p{Lo}][\p{L}\p{M} ]{1,24}:\s|(?:(?:https?:|www\.)\S*|\S+@\S+\.\S+|[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}(?:\/\S*)?)[^\S\n]*(?:[|·•\n]|$))/u;
/** A long line that ends with one of these goes on in the next one. */
const GOES_ON = /\s(?:the|a|of|and|or|because|my|your|der|den|dem|des|ein|eine[nmrs]?|und|oder|von|vom|zum|zur|im|el|la|los|las|un|una|de|del|al|y|su|que|os|as|uma|e|ou|le|les|une|et|au|aux|और|या|कि|का|की|के|ने|से|में)$/u;
/** Dear Anna, and in the next line the letter goes on in small letters. */
const GREETING = /^(?:(?:[Dd]ear|[Hh]i|[Hh]ello|[Hh]ey|[Gg]ood (?:morning|afternoon|evening)|[Hh]allo|[Gg]uten (?:Tag|Morgen|Abend)|[Mm]oin|Servus|[Hh]ola|[Bb]uen[oa]s|[Oo]lá|[Oo]i|[Bb]om dia|[Bb]oa (?:tarde|noite)|[Bb]onjour|[Bb]onsoir|[Ss]alut|[Cc]oucou|Cher|Madame|Monsieur)(?!\p{L})|Liebe[rs]? \p{Lu}|Sehr geehrte|Estimad|Querid|Prezad|Car[oa]s? \p{Lu}|Chère?s? \p{Lu})[^!?]*,$/u;
/** After these only a really long line goes on, because "Are you able to log in" can also be a message. */
const LONG_GOES_ON = /\s(?:in|at|for|from|with|by|to|is|are|was|were|will|that|which|than|into|between|about|en|con|por|para|com|em|dans|pour|avec|sur|par|für|bei|को|पर)$/u;
/** Short lines after a colon are a list, also in small letters. */
const LIST_AFTER_COLON = /:[^\S\n]*(?:\n[^\n.!?…,;]{1,29})+$/;
/** In a text without any capital letter the lines are messages or a list, unless they go on with one of these. */
const JOINERS = list('and or but because y e pero porque que ou mas und oder aber weil dass et mais');
const HINDI_JOINERS = list('और या लेकिन मगर पर कि तो');
/** Shorter lines are never broken by a program. */
const LONG = 30;
/** In a PDF file not every letter is equally wide, so the full lines are not equally long. */
const NEARLY = 0.92;

/** Many people type | for the Hindi ।, because it is on every keyboard. In a table it stands behind other words. */
const HINDI_BAR = String.raw`(?<=(?<!\S)(?:है|हैं|हूँ|हूं|हो|था|थी|थे|थीं|गया|गई|गयी|गए|गये|रहा|रही|रहे|होगा|होगी|होंगे|हुआ|हुई|हुए|किया|दिया|लिया|आया|आई|आए|करें|करो|चाहिए|सकता|सकती|सकते|करता|करती|करते)\s?)\|{1,2}(?=\s|$)`;
/** End marks with everything that closes behind them (quotes, brackets, emoji, footnotes like [1] or 1), or a line break, or an emoji in the place of the full stop. */
const STOP = new RegExp(String.raw`([.!?…\p{Sentence_Terminal}]+|${HINDI_BAR})((?:[\p{Pe}\p{Pf}"'’“‘«‹*_]|[ \u00a0\u202f]»(?![\p{L}\p{N}])|\[[\p{N}a-z]{1,4}\]|(?<=\p{Ll}{3}[.!?])\p{N}{1,2}(?=\s+\p{Lu})|[⁰¹²³⁴-⁹]|[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f])*)(\s*)|\n\s*|(?:(?<![\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f])(?!\p{Regional_Indicator})\p{Emoji_Presentation}[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f]*|[:;]-?[)(]|(?<=\S\s)[:;]-?[DP])[^\S\n]+(?=\p{Lu}\S*[^\S\n]+\S)`, 'gu');
const NEXT_WORD = /[\p{Ps}\p{Pi}"'*_¿¡]*([\p{L}\p{M}]*)(\.?)/uy;
const BLANK_LINE = /\n[^\S\n]*\n/;

/** @param {string} text */
export function countSentences(text) {
  const capitals = /\p{Lu}/u.test(text) && /\p{Ll}/u.test(text);
  const lines = { capitals, wrapped: wrappedBreaks(text, capitals) };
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
    if (endsSentence(text, from, stop, STOP.lastIndex, lines)) close(STOP.lastIndex);
  }
  close(text.length + 1);
  return count;
}

/** @typedef {{ capitals: boolean, wrapped: Set<number> }} Lines Do capital letters say something (not when there are none, or nothing else), and which line breaks are only there because the line was full? */

/**
 * @param {string} text
 * @param {number} from Where this sentence began.
 * @param {RegExpExecArray} stop
 * @param {number} after The place behind the stop.
 * @param {Lines} lines
 */
function endsSentence(text, from, stop, after, lines) {
  const [all, marks, closers, gap] = stop;
  if (after >= text.length) return true;
  const behind = text.slice(after, after + 80);
  NEXT_WORD.lastIndex = after;
  const [, next = '', dot = ''] = NEXT_WORD.exec(text) ?? [];
  const small = /^\p{Ll}/u.test(next);

  if (marks === undefined && !all.startsWith('\n')) return [STARTERS, GERMAN_STARTERS, CHAT_STARTERS].some((words) => words.has(next.toLowerCase())); // an emoji
  if (marks === undefined) return endsLine(text, stop, behind, next, small, lines);
  const quoted = /^[ \u00a0\u202f]?[\p{Pe}\p{Pf}"'’“‘«‹*_]/u.test(closers);
  if (gap === '' && quoted && next) return false; // “你好。”然后
  if (gap === '' && /^[.!?…]+$/.test(marks) && !isSpaceMissing(text, stop.index, behind, next)) return false; // 3.14, example.com, ?q=1
  if (BLANK_LINE.test(gap)) return true;
  if (/^[:;,|/]/.test(behind)) return false; // Tél. : 01 23 45 67
  if (/^\p{N}/u.test(closers) && !/\s\S+\s/.test(text.slice(from, stop.index).trim())) return false; // Step.1 Open the app.

  const newLine = gap.includes('\n') && !lines.wrapped.has(stop.index + all.indexOf('\n'));
  const speaks = /^\s*[—–]/.test(text.slice(from, from + 4));
  if (!newLine) {
    if ((speaks || quoted) && /^[—–] ?\p{Ll}/u.test(behind)) return false; // —¡Vámonos! —dijo Ana.
    if (quoted && ((/[!?]/.test(marks) && SAID.test(behind)) || SAID_IN_HINDI.test(behind)) && !isIntroduced(text.slice(Math.max(from, stop.index - 400), stop.index))) return false;
    if (small && /[!?]/.test(marks) && (speaks || SAID_IN_FRENCH.test(behind))) return false; // — Viens ! dit Paul.
  }
  if (quoted && small) return false; // "Stop!" he said.
  if (/^(?:[.…]{2,}|…)$/.test(marks)) return !(small || HINDI_JOINERS.has(next) || (/^\p{Lo}/u.test(next) && text.endsWith(next, stop.index))); // Wait... what? मैं... मैं नहीं जानता।
  if (marks !== '.') return true;

  const before = text.slice(Math.max(from, stop.index - 40), stop.index);
  // the last word, without a quote or an article in front of it: "Dr, «Dr, l'art, Mo.–Fr
  const word = (before.match(/[^\s([{"“„«»‹›*_]*$/)?.[0] ?? '').replace(/^['’‘‚]+|^.*['’–](?=\p{L}{2})/u, '');
  if (isListNumber(text, stop.index - word.length, word.toLowerCase())) return false;
  const number = !newLine && (/^[+(]?\p{N}/u.test(behind) || /^\p{N}/u.test(closers));
  return !goesOnAfter(word, before.slice(0, before.length - word.length), { next, initial: dot !== '' && next.length === 1, dot: dot !== '', small, number, newLine, behind, capitals: lines.capitals });
}

/** He yelled "Fire!" Everyone screamed. Here the quote has its speaker already. @param {string} sentence */
const isIntroduced = (sentence) => /\p{L}/u.test(sentence.slice(0, Math.max(0, ...['"', '“', '„', '«', '»'].map((quote) => sentence.lastIndexOf(quote)))));

/**
 * I like it.Please help. But not in Booking.Com, System.Out and anna.Smith@example.com
 * @param {string} text @param {number} at The place of the full stop. @param {string} behind @param {string} next
 */
function isSpaceMissing(text, at, behind, next) {
  if (!/^\p{Lu}(?:[\p{Ll}\s'’]|$)/u.test(behind)) return false;
  const ahead = text.slice(Math.max(0, at - 40), at).match(/\S*$/)?.[0] ?? '';
  if (/[/\\@=<>{}()]|^www/i.test(ahead + behind.match(/^\S*/)?.[0])) return false; // an address or a program
  const word = ahead.match(/[\p{L}'’]+$/u)?.[0] ?? '';
  return /^\p{Ll}[\p{Ll}'’]+$/u.test(word) || (/^\p{Lu}[\p{Ll}'’]+$/u.test(word) && STARTERS.has(next.toLowerCase()));
}

/**
 * Is this full stop only a part of a short form or of a date?
 * @param {string} word The word it stands behind.
 * @param {string} ahead The text before that word.
 * @param {{ next: string, initial: boolean, dot: boolean, small: boolean, number: boolean, newLine: boolean, behind: string, capitals: boolean }} follows
 *   The next word: is it an initial, does it have a full stop, does it begin with a small letter, or is it a number? Does it stand on a new line? Do capital letters say something?
 */
function goesOnAfter(word, ahead, { next, initial, dot, small, number, newLine, behind, capitals }) {
  const key = word.toLowerCase();
  const first = next.toLowerCase();
  const isIn = (/** @type {Set<string>} */ forms) => forms.has(key) || forms.has(word);
  /** Goes on, if no typical first word follows. */
  const unlessStarter = (german = true) => small || initial || !(STARTERS.has(first) || (german && GERMAN_STARTERS.has(first)));

  if (/^\p{N}/u.test(word)) return isGermanOrder(word, ahead, { next, first, small, behind, unlessStarter });
  if (number && (isIn(BEFORE_NUMBER) || /nr$/.test(key)) && !(ALSO_WORDS.has(key) && OWN.test(ahead))) return true;
  if (number && MONTHS_AND_WORDS.has(key) && (/^(?:19|20)\p{N}\p{N}(?!\p{N})/u.test(behind) || /(?:\p{N}|\s(?:de|em|en|in|on|by|to|from|since|until))\s$/u.test(ahead))) return true;
  if (/^e[xj]$/.test(key) && /(?:^|\s)p\.\s?$/i.test(ahead)) return true; // p. ex., p. ej.
  if (/^\s*p\.?[\s-]?[sd]$/i.test(ahead + word)) return true; // P.S., PS, P. D.

  if (/\p{N}\s?$/u.test(ahead)) {
    if (UNITS_AND_WORDS.has(word)) return SMALLER_UNIT.test(behind) || (small && capitals && AFTER_UNIT.has(first));
    if (UNITS.has(word) || (BIG_UNITS.has(word) && UP_TO_999.test(ahead))) return SMALLER_UNIT.test(behind) || small;
    if (isIn(BEFORE_THINGS)) return unlessStarter();
  }
  if (isIn(NEVER_LAST)) return /^\p{Lu}{2,}$/u.test(word) ? unlessStarter(false) : true; // Dr. Smith, but he lives in San Jose, CA.
  if (/\.-ing$/.test(key) || (AFTER_TITLE.has(word) && /\.\s?$/.test(ahead))) return true; // Dr.-Ing., Dr. med.
  if (ALSO_INITIALS.has(word)) return (dot && isInitial(next)) || isInitial(ahead.match(/([\p{L}\p{M}]+)\.\s?$/u)?.[1]);
  if (newLine && !small && !behind.startsWith('(')) return false; // 12 Main St. and in the next line Boston

  if ((key === 'min' || key === 'max') && !(word === 'Max' && /\p{L}\s$/u.test(ahead))) return number || (small && !STARTERS.has(first)); // the max. speed, but "wait a min. i am coming"
  if (/^[ap]\.m$/.test(key) && BEHIND_THE_TIME.test(behind)) return true; // at 10 a.m. Monday, 5 p.m. EST
  if (key === 'co' && /^(?:KG|OHG)/.test(next)) return true; // Meier GmbH & Co. KG
  if (SO_AND_DO.has(word) && OPEN_OR_NOT.has(next)) return true;
  if (/^[–-]/.test(behind) && (DAYS.has(key) || word === 'Do') && /^\p{Lu}\p{Ll}/u.test(word)) return true; // Mo. – Fr.
  if (isIn(SOMETIMES_LAST) || /\p{L}str$/u.test(key) || (DAYS.has(key) && /^\p{Lu}\p{Ll}/u.test(word))) return small || number;
  if ((key === 'm' && /\s[ap]\.\s?$/i.test(ahead)) || (key === 'c' && /\s[ad]\.\s?$/i.test(ahead))) return small || number; // 5 p. m., 476 d. C.
  if (/^[IVX]{2,}$/.test(word) || (word === 'I' && /\p{Lu}\p{Ll}+\s$/u.test(ahead))) return small; // Johannes Paul II. war Papst.
  if (isIn(BEFORE_NAMES)) return unlessStarter() && !/^["“„«]/.test(behind);
  return isShortForm(word, ahead) && unlessStarter(word.length > 1 || /\p{N}\s?$/u.test(ahead));
}

/** @param {string} [word] */
const isInitial = (word = '') => ALSO_INITIALS.has(word) || (/^\p{Lo}/u.test(word) && NEVER_LAST.has(word));

/**
 * 3. Oktober, der 2. Weltkrieg, am 24.12. feiern wir
 * @param {string} word
 * @param {string} ahead
 * @param {{ next: string, first: string, small: boolean, behind: string, unlessStarter: () => boolean }} follows
 */
function isGermanOrder(word, ahead, { next, first, small, behind, unlessStarter }) {
  if (/^\p{N}{1,2}\.\p{N}{1,2}$/u.test(word)) return small && GERMAN_DATE.test(ahead);
  if (!/^\p{N}{1,3}$/u.test(word)) return false;
  if (GERMAN_MONTHS.has(first) || AND_ANOTHER.test(behind)) return true;
  if (GERMAN_ORDER.test(ahead)) return unlessStarter();
  return (small && GERMAN_DAY.test(ahead)) || (GERMAN_NOUNS.test(next) && GERMAN_PLACE.test(ahead));
}

/** J. K. Rowling, the U.S. Army, a Ph.D., a B.Tech., J.-P. Martin, एम.एस. धोनी, z. B. @param {string} word @param {string} ahead The text before it. */
function isShortForm(word, ahead) {
  if (/^(?:(?:\p{L}\p{M}*){1,3}\.-?)+(?:\p{L}\p{M}*){1,4}$/u.test(word)) return true;
  if (!/^\p{L}$/u.test(word) || (word === 'I' && !/\p{Lu}\.\s$/u.test(ahead))) return false; // So do I.
  return !BEFORE_LETTER.has(ahead.match(/(\p{L}+)\s$/u)?.[1].toLowerCase() ?? '');
}

/** The 1. or 1.1. or a. or iv. or Q3. or Step 2. in front of a line. @param {string} text @param {number} at @param {string} word */
function isListNumber(text, at, word) {
  if (/^\p{N}{1,3}$/u.test(word) && LABEL.test(text.slice(Math.max(0, at - 24), at))) return true;
  return /^(?:\p{L}?\p{N}{1,3}(?:\.\p{N}{1,3})*|\p{L}|[ivx]{1,5})$/u.test(word) && /(?:^|\n)[^\S\n]*$/.test(text.slice(Math.max(0, at - 20), at));
}

/**
 * Does the sentence end with the line, although there is no end mark?
 * @param {string} text @param {RegExpExecArray} stop @param {string} behind @param {string} next @param {boolean} small @param {Lines} lines
 */
function endsLine(text, stop, behind, next, small, { capitals, wrapped }) {
  if (BLANK_LINE.test(stop[0]) || NEW_LINE.test(behind)) return true;
  const tail = text.slice(Math.max(0, stop.index - 60), stop.index).replace(/^[^]*\n/, '').trim();
  const line = capitals ? tail : tail.toLowerCase();
  if (wrapped.has(stop.index)) return false;
  if (line.endsWith(':') || GREETING.test(line)) return true; // Ingredients: and in the next line flour
  if (line.length >= LONG && (GOES_ON.test(line) || (line.length >= 1.5 * LONG && LONG_GOES_ON.test(line)) || (line.endsWith(',') && /(?:(?:^|\s)\p{Ll}[^]*){3}/u.test(line)))) return false; // with three small words it is a poem and not an address
  if (!small) return true;
  if (JOINERS.has(next) || line.endsWith(',')) return false;
  return LIST_AFTER_COLON.test(text.slice(Math.max(0, stop.index - 200), stop.index)) || !(capitals || line.length >= LONG);
}

/**
 * Line breaks that are only there because the line was full, as in emails and in text from a PDF file: the first word of the next line had no room any more.
 * That can be an accident, two lines of a list are often of the same length. So it needs a proof: one of the full lines goes on in small letters
 * or ends with a word like "the". In a script without capital letters there have to be several long ones, or the । comes in the next line.
 * @param {string} text
 * @param {boolean} capitals
 */
function wrappedBreaks(text, capitals) {
  /** @type {Set<number>} */
  const found = new Set();
  if (!text.includes('\n')) return found;
  /** Full lines without a proof of their own. @type {{ at: number, length: number, needed: number }[]} */
  const open = [];
  /** The width of the lines that have a proof. */
  let width = 0;

  /** Lines without an empty line between them. @param {{ line: string, at: number }[]} block */
  const look = (block) => {
    let longest = 0;
    for (const { line } of block) longest = Math.max(longest, line.length);
    if (longest < LONG || block.length < 2) return;
    const full = [];
    let proofs = 0;
    for (let i = 0; i < block.length - 1; i += 1) {
      const { line, at } = block[i];
      const following = block[i + 1].line;
      const needed = line.length + 1 + (/^\S*/.exec(following)?.[0].length ?? 0);
      if (needed <= longest * NEARLY) continue;
      full.push({ at, length: line.length, needed });
      const [sign = ''] = /[\p{L}\p{N}]/u.exec(following.slice(0, 5)) ?? [];
      const end = capitals ? line.slice(-12) : line.slice(-12).toLowerCase();
      if (GOES_ON.test(end) || (capitals && /\p{Ll}/u.test(sign))) proofs += 2;
      else if ((capitals ? /\p{Lo}/u : /\p{L}/u).test(sign) && line.length >= 45) proofs += /^\p{Lo}/u.test(sign) && !/[।.!?…]/.test(line.slice(-3)) && following.includes('।') ? 2 : 1;
    }
    if (full.length < (block.length - 1) * 0.6) return;
    if (proofs < 2) { open.push(...full); return; }
    for (const { at } of full) found.add(at);
    width = Math.max(width, longest);
  };

  /** @type {{ line: string, at: number }[]} */
  let block = [];
  for (let start = 0; start <= text.length;) {
    const end = text.indexOf('\n', start);
    const at = end < 0 ? text.length : end;
    const line = text.slice(start, at).trim();
    if (!line || NEW_LINE.test(line.slice(0, 80)) || (block.at(-1)?.line.endsWith(':') && !/^\p{Ll}/u.test(line))) { look(block); block = []; }
    if (line) block.push({ line, at });
    start = at + 1;
  }
  look(block);
  for (const { at, length, needed } of open) if (length <= width * 1.15 && needed > width * NEARLY) found.add(at);
  return found;
}
