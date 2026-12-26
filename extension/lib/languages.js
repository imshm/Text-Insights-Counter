// The languages of the extension: how each one calls itself, and the entry in the right-click menu.
// The background script needs both before any other text, so they are not in the folder texts.

/** @type {Record<string, { name: string, menu: string }>} */
export const LANGUAGES = {
  en: { name: 'English', menu: 'Count selected text' },
  hi: { name: 'हिन्दी', menu: 'चुना हुआ टेक्स्ट गिनें' },
  es: { name: 'Español', menu: 'Contar el texto seleccionado' },
  pt: { name: 'Português', menu: 'Contar texto selecionado' },
  de: { name: 'Deutsch', menu: 'Markierten Text zählen' },
  fr: { name: 'Français', menu: 'Compter le texte sélectionné' },
};

/**
 * The language to use: the chosen one, or the one of the browser, or English.
 * @param {unknown} chosen
 * @param {string} browser For example pt-BR.
 */
export function languageFor(chosen, browser) {
  if (typeof chosen === 'string' && Object.hasOwn(LANGUAGES, chosen)) return chosen;
  const own = browser.toLowerCase().split(/[-_]/)[0];
  return Object.hasOwn(LANGUAGES, own) ? own : 'en';
}
