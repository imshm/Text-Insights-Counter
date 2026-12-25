// The counting of version 1.1.0, moved out of popup.js without a change, so that tests can reach it.

export function countText(text) {
  const characters = text.length;
  const words = text.trim() === '' ? 0 : text.trim().split(/\s+/).filter(word => word.length > 0).length;
  const paragraphs = text.trim() === '' ? 0 : text.trim().split(/\n+/).filter(para => para.trim() !== '').length;
  const sentences = text.trim() === '' ? 0 :
    text.trim().split(/[.!?…]+(?=\s+|$)/).filter(sent => sent.trim() !== '').length;
  const whitespace = text.length - text.replace(/\s/g, '').length;
  return { characters, words, sentences, paragraphs, whitespace };
}

export function countSyllables(word) {
  word = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!word) return 0;
  if (word.length <= 3) return 1;
  word = word.replace(/(?:[^l]e|ed|es)$/, '');
  const matches = word.match(/[aeiouy]+/g);
  return matches ? matches.length : 1;
}

export function readability(text) {
  text = text.trim();
  if (!text) return null;
  const words = text.split(/\s+/).filter(word => word.length > 0);
  const sentences = text.split(/[.!?…]+(?=\s+|$)/).filter(sent => sent.trim() !== '');
  if (sentences.length === 0) return null;
  let totalSyllables = 0;
  let complexWords = 0;
  words.forEach(word => {
    const syllableCount = countSyllables(word);
    totalSyllables += syllableCount;
    if (syllableCount >= 3) complexWords++;
  });
  const flesch = 206.835 - (1.015 * (words.length / sentences.length)) - (84.6 * (totalSyllables / words.length));
  const grade = 0.39 * (words.length / sentences.length) + 11.8 * (totalSyllables / words.length) - 15.59;
  return {
    ease: Math.min(Math.max(Math.round(flesch), 0), 100),
    grade: Math.min(Math.max(Math.round(grade), 1), 18),
    wordLength: Math.round(words.join('').length / words.length),
    sentenceLength: Math.round(words.length / sentences.length),
    complexShare: complexWords / words.length,
  };
}

export function characterFrequency(text) {
  const found = { letters: {}, punctuation: {}, symbols: {} };
  const add = (group, char) => { found[group][char] = (found[group][char] || 0) + 1; };
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (/[a-zA-Z]/.test(char)) add('letters', char.toLowerCase());
    else if (/[.,!?;:'"()[\]{}]/.test(char)) add('punctuation', char);
    else if (!/\s/.test(char) && /\S/.test(char)) add('symbols', char);
  }
  const sorted = (group) => Object.entries(found[group]).sort((a, b) => b[1] - a[1]).map(([item, count]) => ({ item, count }));
  return { letters: sorted('letters'), punctuation: sorted('punctuation'), symbols: sorted('symbols') };
}

export function findHtml(text) {
  const htmlTagsMatch = text.match(/<[^>]+>/g);
  const codeBlocksMatch = text.match(/<code>.*?<\/code>/gs) || text.match(/```.*?```/gs) || text.match(/<pre>.*?<\/pre>/gs);
  return { tags: htmlTagsMatch ? htmlTagsMatch.length : 0, codeBlocks: codeBlocksMatch ? codeBlocksMatch.length : 0 };
}
