// The right-click menu, and the number of words on the icon.
import { countText } from './lib/counting.js';
import { showWords } from './lib/badge.js';

const MENU = 'countSelectedText';

chrome.runtime.onInstalled.addListener(() => {
  // After an update the menu entry is still there, and creating it twice is an error.
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: MENU, title: 'Count selected text', contexts: ['selection'] });
  });
  showSavedText();
});

chrome.runtime.onStartup.addListener(showSavedText);

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU) return;
  // Chrome's own version of the selection has no line breaks. It is good enough where the page can not be read.
  const text = (await readSelection(tab?.id, info.frameId)) || info.selectionText || '';
  if (!text.trim()) return;
  // The popup reads the saved text when it opens, so the text has to be there first.
  await chrome.storage.local.set({ savedText: text, savedAt: Date.now() });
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

async function showSavedText() {
  const { savedText = '' } = await chrome.storage.local.get('savedText');
  showWords(countText(savedText).words);
}
