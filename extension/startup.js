// Runs before the first frame, so nobody sees the wrong theme. chrome.storage answers a little later,
// that is why a copy of the theme is in localStorage.
{
  const system = matchMedia('(prefers-color-scheme: dark)');
  let theme = null;
  try { theme = localStorage.getItem('theme'); } catch { /* then the theme of the system is the first guess */ }

  const paint = () => {
    const dark = theme === 'dark' || (theme !== 'light' && system.matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  };
  paint();
  system.addEventListener('change', paint);

  globalThis.startup = {
    saved: chrome.storage.local.get(['theme', 'darkTheme', 'savedText', 'proStatus', 'readingSpeed']),
    /** @param {'system' | 'light' | 'dark'} next */
    setTheme(next) {
      theme = next;
      try { localStorage.setItem('theme', next); } catch { /* it still changes now */ }
      paint();
    },
  };
}
