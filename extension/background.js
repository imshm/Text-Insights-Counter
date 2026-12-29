// The right-click menu, and the number of words on the icon.
import { countText } from './lib/counting.js';
import { showWords } from './lib/badge.js';
import { LANGUAGES, languageFor } from './lib/languages.js';

// Edge on Android has no right-click menu for extensions, so chrome.contextMenus can be missing.
const MENU = 'countSelectedText';

chrome.runtime.onInstalled.addListener(({ reason, previousVersion = '' }) => {
  // After an update the menu entry is still there, and creating it twice is an error.
  chrome.contextMenus?.removeAll(async () => {
    chrome.contextMenus.create({ id: MENU, title: await menuTitle(), contexts: ['selection'] });
  });
  showSavedText();
  if (reason === 'update' && previousVersion.startsWith('1.')) stayLight();
});

chrome.runtime.onStartup.addListener(() => {
  showSavedText();
  translateMenu(); // the browser can have another language since the last time
});

chrome.storage.local.onChanged.addListener(({ language }) => { if (language) translateMenu(); });

async function menuTitle() {
  const { language } = await chrome.storage.local.get('language').catch(() => ({}));
  return LANGUAGES[languageFor(language, chrome.i18n.getUILanguage())].menu;
}

async function translateMenu() {
  chrome.contextMenus?.update(MENU, { title: await menuTitle() }, () => chrome.runtime.lastError); // no entry yet is no problem
}

chrome.contextMenus?.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU) return;
  // Chrome's own version of the selection has no line breaks. It is good enough where the page can not be read.
  const text = (await readSelection(tab?.id, info.frameId)) || info.selectionText || '';
  if (!text.trim()) return;
  // The popup reads the saved text when it opens, so the text has to be there first. When the storage is full it is only kept until the browser closes.
  const at = Date.now();
  await chrome.storage.local.set({ savedText: text, savedAt: at }).catch(() => chrome.storage.session.set({ selected: { text, at } })).catch(() => {});
  showWords(countText(text).words);
  // Older versions of Chrome do not let an extension open its popup. Then the icon shows the words, and a click on it the rest.
  await chrome.action.openPopup(tab?.windowId > 0 ? { windowId: tab.windowId } : undefined).catch(() => {});
});

/** The click on the menu allows the extension to look into this one tab, until the page changes. */
async function readSelection(tabId, frameId = 0) {
  if (!(tabId >= 0)) return '';
  try {
    const [answer] = await chrome.scripting.executeScript({
      target: { tabId, frameIds: [frameId] },
      func: () => window.getSelection()?.toString() ?? '',
    });
    return answer?.result ?? '';
  } catch {
    return ''; // Chrome's own pages, the Web Store, PDF files and frames of other websites stay closed.
  }
}

/** Version 1 was always light until somebody switched it. New installs follow the system, but nobody should be surprised by an update. */
async function stayLight() {
  const { theme, darkTheme } = await chrome.storage.local.get(['theme', 'darkTheme']);
  if (theme === undefined && darkTheme === undefined) await chrome.storage.local.set({ theme: 'light' });
}

async function showSavedText() {
  const { savedText = '' } = await chrome.storage.local.get('savedText');
  showWords(countText(savedText).words);
}
