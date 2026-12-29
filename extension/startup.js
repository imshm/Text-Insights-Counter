// Runs before the first frame, so nobody sees the wrong look or the wrong theme. chrome.storage answers a little later,
// that is why a copy of both is in localStorage.
{
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const recall = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const remember = (key, value) => { try { localStorage.setItem(key, value); } catch { /* it still changes now */ } };

  let theme = recall('theme');
  const paint = () => {
    const dark = theme === 'dark' || (theme !== 'light' && system.matches);
    root.dataset.theme = dark ? 'dark' : 'light';
  };
  const dress = (look) => {
    root.dataset.look = look;
    for (const { sheet, dataset } of document.querySelectorAll('link[data-look]')) sheet.disabled = dataset.look !== look;
  };

  // The same zip is in the Chrome Web Store and in the one of Microsoft Edge. Each store writes its own address for updates
  // into the manifest. Edge can install from both, so only a copy from a folder, which has no address, goes by the browser.
  const from = chrome.runtime.getManifest().update_url ?? navigator.userAgent;
  root.dataset.store = /edge\.microsoft\.com|\bEdgA?\//.test(from) ? 'edge' : 'chrome';

  paint();
  dress(recall('look') === 'new' ? 'new' : 'simple');
  system.addEventListener('change', paint);

  // Chrome can close the popup faster than chrome.storage takes the last words. Then they are still here.
  let last = null;
  try { last = JSON.parse(recall('lastWords')); } catch { /* then there is nothing to rescue */ }

  globalThis.startup = {
    // An empty popup that works is better than none, so a storage that fails counts as an empty one.
    saved: Promise.all([
      chrome.storage.local.get(['language', 'look', 'theme', 'darkTheme', 'savedText', 'savedAt', 'proStatus', 'readingSpeed']).catch(() => ({})),
      chrome.storage.session.get('selected').catch(() => ({})),
    ]).then(([saved, { selected }]) => {
      // `selected` comes from the right click, when the storage was too full for it.
      const newest = [last, selected].reduce((best, one) => (one && one.at > best.at ? one : best), { at: saved.savedAt ?? 0, text: null });
      return newest.text === null ? saved : { ...saved, savedText: newest.text, rescued: true };
    }),
    keepLastWords(text) { remember('lastWords', JSON.stringify({ text, at: Date.now() })); },
    /** Once chrome.storage has a text of this moment or a later one. @param {number} savedAt */
    forgetLastWords(savedAt) {
      try {
        const kept = JSON.parse(localStorage.getItem('lastWords'));
        if (!(kept?.at > savedAt)) localStorage.removeItem('lastWords');
      } catch { /* nothing was kept */ }
      chrome.storage.session.remove('selected').catch(() => {});
    },
    /** @param {'system' | 'light' | 'dark'} next */
    setTheme(next) { theme = next; remember('theme', next); paint(); },
    /** @param {'simple' | 'new'} next */
    setLook(next) { remember('look', next); dress(next); },
  };
}
