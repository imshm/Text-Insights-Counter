// Words that say little about a text, in every language of the popup. The list of the most used words leaves them out,
// and the filter can take them out of a text.
import { ranked, wordFrequency } from './counting.js';

const list = (words) => words.split(' ');

/** @type {Record<string, string[]>} */
export const COMMON_WORDS = {
  en: list('a an the and but or nor so if as than then because while on at to by in of for from with without into onto over under about after before between through during up down out off is are was were be been being am have has had having do does did doing will would shall should may might must can could i you he she it we they me him her us them my your his its our their mine yours hers ours theirs this that these those there here what which who whom whose when where why how not no yes too very just also only own same such both each all any some more most other'),
  hi: list('का के की को में से पर ने तक और या एवं तथा लेकिन कि जो तो ही भी न नहीं ना मत है हैं हूँ हूं हो था थे थी थीं होता होते होती हुआ हुए हुई होना होने होगा होगी रहा रहे रही गया गए गई कर करना करने करता करते करती किया किए करें सकता सकते सकती चाहिए मैं हम तुम आप यह ये वह वे वो मुझे हमें आपको उसे उन्हें इसे मेरा मेरे मेरी हमारा हमारे हमारी आपका आपके आपकी अपना अपने अपनी उसका उसके उसकी उनका उनके उनकी इसका इसके इसकी इस उस इन उन जिस जिसे कोई कुछ क्या कौन कब कहाँ कहां क्यों कैसे अगर यदि जब जैसे वाला वाले वाली साथ लिए बहुत एक किसी मैंने आपने उसने उन्होंने इसमें फिर'),
  es: list('el la los las lo un una unos unas a al de del en con por para sin sobre entre hasta desde hacia durante según contra y e o u ni que si pero sino aunque porque pues como cuando mientras yo tú él ella nosotros vosotros usted ustedes ellos ellas me te se nos os le les mí ti sí mi mis tu tus su sus nuestro nuestra nuestros nuestras este esta estos estas esto ese esa esos esas eso aquel aquella es son era eran fue fueron ser sido soy está están estoy estaba estaban estar ha han he había haber hay tiene tienen tengo tener puede pueden hace qué quién cuál cómo cuándo dónde quien cual donde no muy más ya así también todo toda todos todas'),
  pt: list('a o as os um uma uns umas de do da dos das em no na nos nas num numa por pelo pela pelos pelas para pra com sem sobre entre até desde ao aos à às e ou mas nem que se porque como quando onde quem qual quais quanto enquanto também já ainda então não sim muito mais menos só eu você vocês ele ela eles elas nós me te lhe meu minha meus minhas seu sua seus suas nosso nossa nossos nossas dele dela deles delas este esta estes estas esse essa esses essas aquele aquela isto isso aquilo neste nesta nesse nessa deste desta desse dessa disso ser é são era eram foi foram sou estou está estão estava ter tem têm tinha há pode podem'),
  de: list('der die das den dem des ein eine einen einem einer eines und oder aber denn sondern weil dass ob wenn als wie so da damit während in im an am auf aus bei beim mit nach von vom vor zu zum zur für über unter um durch gegen ohne bis seit zwischen ich du er sie es wir ihr mich mir dich dir ihn ihm ihnen uns sich man mein meine dein deine sein seine ihre unser unsere dieser diese dieses diesem diesen jeder jede jedes ist sind war waren bin wird werden wurde wurden habe hat haben hatte kann können konnte muss müssen soll sollen will wollen was wer wen wo wann warum welche welches nicht kein keine auch nur noch schon sehr hier dort dann doch also'),
  fr: list('le la les un une des du de au aux et ou mais donc ni car que qui quoi dont où quand comment pourquoi quel quelle quels quelles lequel laquelle à dans par pour en vers avec sans sous sur entre chez depuis pendant avant après contre dès jusque comme si lorsque puisque je tu il elle on nous vous ils elles me te se moi toi lui eux leur leurs mon ma mes ton ta tes son sa ses notre nos votre vos ce cet cette ces cela ça ceci celui celle ceux celles y ne pas plus aussi très tout tous toute toutes même alors être suis es est sommes êtes sont était étaient sera avoir ai as a avons avez ont avait avaient fait faire peut peux peuvent'),
};

const common = new Map(Object.entries(COMMON_WORDS).map(([language, words]) => [language, new Set(words)]));
common.get('en').add("won't").add("shan't").add("ain't");
common.get('fr').add("c'est-à-dire").add("qu'est-ce");

/** The French l'eau is one word, but the word that counts is eau. Not in c'est-à-dire and qu'est-ce. */
const FRENCH_START = /^(?:[ldjmtscn]|qu|jusqu|lorsqu|puisqu|quoiqu)'(?=\p{L})(?!est-)/u;

/**
 * The language whose common words are in the text most often. For the few words that are not enough for the browser.
 * @param {Map<string, number>} words
 * @param {string} popup The language of the popup. It stays, when no other one has more of its words in the text.
 */
export function languageByWords(words, popup) {
  // "a" is as common in English, Spanish and Portuguese, so there it says something, but in French nothing.
  const hits = (/** @type {string} */ language) => [...words.keys()].filter((word) => common.get(language)?.has(word) && !(language === 'fr' && word === 'a')).length;
  let best = popup;
  let most = Math.max(1, hits(popup)); // one word alone says nothing: Las Vegas, Die hard
  for (const language of common.keys()) {
    const found = hits(language);
    if (found > most) [best, most] = [language, found];
  }
  return best;
}

/**
 * The words that say something about the text: no "the" and "and", no numbers alone, no web addresses.
 * @param {string} text
 * @param {Map<string, number>} words
 * @param {string} language The language of the text.
 */
export function topWords(text, words = wordFrequency(text), language = 'en') {
  const leaveOut = common.get(language) ?? common.get('en');
  /** @type {Map<string, number>} */
  const found = new Map();
  for (const [word, count] of words) {
    if (word.length > 40 || !/\p{L}/u.test(word)) continue;
    const own = language === 'fr' ? word.replace(FRENCH_START, '') : word;
    // don't and it's are as common as do and it
    const forms = language === 'en' ? [own, own.replace(/n't$/, ''), own.replace(/'\p{L}{1,2}$/u, '')] : [own];
    if (!forms.some((form) => leaveOut.has(form))) found.set(own, (found.get(own) ?? 0) + count);
  }
  return ranked(found);
}

/** A word the way it stands in the text: Haus and not haus, when it is never there in small letters. @param {string} word @param {string} text */
export function asWritten(word, text) {
  const pattern = `(?<![\\p{L}\\p{M}\\p{N}])${word.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&').replaceAll("'", "['’]")}(?![\\p{L}\\p{M}\\p{N}])`;
  return new RegExp(pattern, 'u').exec(text)?.[0] ?? new RegExp(pattern, 'iu').exec(text)?.[0] ?? word;
}
