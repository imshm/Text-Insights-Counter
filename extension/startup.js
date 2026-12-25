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
    for (const sheet of document.querySelectorAll('link[data-look]')) sheet.media = sheet.dataset.look === look ? 'all' : 'not all';
  };

  paint();
  dress(recall('look') === 'new' ? 'new' : 'simple');
  system.addEventListener('change', paint);

  // Chrome can close the popup faster than chrome.storage takes the last words. Then they are still here.
  const last = JSON.parse(recall('lastWords') ?? 'null');

  globalThis.startup = {
    saved: chrome.storage.local.get(['look', 'theme', 'darkTheme', 'savedText', 'savedAt', 'proStatus', 'readingSpeed'])
      .then((saved) => (last && last.at > (saved.savedAt ?? 0) ? { ...saved, savedText: last.text, rescued: true } : saved)),
    keepLastWords(text) { remember('lastWords', JSON.stringify({ text, at: Date.now() })); },
    forgetLastWords() { try { localStorage.removeItem('lastWords'); } catch { /* nothing was kept */ } },
    /** @param {'system' | 'light' | 'dark'} next */
    setTheme(next) { theme = next; remember('theme', next); paint(); },
    /** @param {'simple' | 'new'} next */
    setLook(next) { remember('look', next); dress(next); },
  };
}
