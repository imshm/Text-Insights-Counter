// This page is in English. For somebody who uses the extension in another language, a link with the name of that language
// stands behind the date. It leads to the same policy on the website, where it is in every language.
import { LANGUAGES, languageFor } from './lib/languages.js';

const { language } = await globalThis.startup.saved;
const own = languageFor(language, chrome.i18n.getUILanguage());
if (own !== 'en') {
  const { store } = document.documentElement.dataset;
  const { href } = document.querySelector(store === 'edge' ? '.only-edge' : '.not-edge');
  const link = Object.assign(document.createElement('a'), { href: href.replace('/privacy', `/${own}/privacy`), lang: own, textContent: LANGUAGES[own].name });
  document.querySelector('.date').append(' \u00B7 ', link);
}
