// The texts of the popup in the language that is used right now, and numbers and dates the way that language writes them.
// Chrome's own translation (_locales) only knows the language of the browser, so it is used for the name and the summary alone.
import english from '../texts/en.js';
import { languageFor } from './languages.js';

let language = 'en';
let texts = english;
let locale = 'en-US';
let plural = new Intl.PluralRules(locale);

export const languageNow = () => language;

/** @param {unknown} chosen What the user chose. Without a choice it is the language of the browser. */
export async function useLanguage(chosen) {
  const browser = chrome.i18n.getUILanguage();
  language = languageFor(chosen, browser);
  const wanted = language;
  const own = wanted === 'en' ? english : (await import(`../texts/${wanted}.js`)).default;
  if (wanted !== language) return; // somebody chose again in the meantime
  texts = own;
  // de-AT writes some numbers in another way than de, and en-GB the date, so the region of the browser counts when the language is the same.
  locale = browser.toLowerCase().startsWith(language) ? browser.replace('_', '-') : language;
  plural = new Intl.PluralRules(locale);
}

/** @param {string} key @param {Record<string, string | number>} values What stands for {…} in the text. */
export function t(key, values = {}) {
  return (texts[key] ?? english[key]).replace(/\{(\w+)\}/g, (place, name) => String(values[name] ?? place));
}

/** Puts the texts into the page: data-t for the text of an element, data-t-title and data-t-label for its hint and its name. */
export function translatePage() {
  document.documentElement.lang = language;
  for (const element of document.querySelectorAll('[data-t]')) element.textContent = t(element.dataset.t);
  for (const element of document.querySelectorAll('[data-t-title]')) element.title = t(element.dataset.tTitle);
  for (const element of document.querySelectorAll('[data-t-label]')) element.ariaLabel = t(element.dataset.tLabel);
}

/** @param {number} value */
export const number = (value) => value.toLocaleString(locale);
/** @param {number} value */
export const decimal = (value) => value.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
/** @param {number} share */
export const percent = (share) => (share > 0 && share < 0.01 ? '<' : '') + Math.max(share, share > 0 ? 0.01 : 0).toLocaleString(locale, { style: 'percent' });
/** In Portuguese the longer date is so long that the line breaks: 26 de dez. de 2026. @param {number} time */
export const dateAndTime = (time) => new Date(time).toLocaleString(locale, { dateStyle: language === 'pt' ? 'short' : 'medium', timeStyle: 'short' });
/** @param {number} count */
export const howManyWords = (count) => t(plural.select(count) === 'one' ? 'oneWord' : 'manyWords', { count: number(count) });
