// The number of words on the icon.

/** Four signs fit on the icon: 999, 12k, 3M. */
export function shortNumber(number) {
  if (number < 1000) return String(number);
  if (number < 1_000_000) return `${Math.floor(number / 1000)}k`;
  return `${Math.floor(number / 1_000_000)}M`;
}

export function showWords(words) {
  chrome.action.setBadgeText({ text: words ? shortNumber(words) : '' });
  chrome.action.setBadgeBackgroundColor({ color: '#1b2040' });
  chrome.action.setBadgeTextColor({ color: '#fff9ec' });
}
