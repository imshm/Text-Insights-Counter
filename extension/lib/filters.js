// The filters of version 1.1.0, moved out of popup.js without a change, so that tests can reach them.

const stopWords = ['a', 'an', 'the', 'and', 'but', 'or', 'for', 'nor', 'on', 'at', 'to', 'by', 'in', 'of', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'shall', 'should', 'may', 'might', 'must', 'can', 'could', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'this', 'that', 'these', 'those'];

export function filterText(text, { punctuation = false, numbers = false, commonWords = false }) {
  if (punctuation) text = text.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, '');
  if (numbers) text = text.replace(/\d+/g, '');
  if (commonWords) text = text.replace(new RegExp('\\b(' + stopWords.join('|') + ')\\b', 'gi'), '');
  if (punctuation || numbers || commonWords) text = text.replace(/\s+/g, ' ').trim();
  return text;
}
