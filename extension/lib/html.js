// Turns HTML into plain text. The page that is made here is never shown: it loads no pictures and runs no scripts.
import { findHtml } from './counting.js';

const BLOCKS = 'address,article,aside,blockquote,br,dd,details,div,dl,dt,fieldset,figcaption,figure,footer,form,h1,h2,h3,h4,h5,h6,header,hr,li,main,nav,ol,p,pre,section,table,tr,ul';
const isBlock = new Set(BLOCKS.split(','));
const isHidden = new Set(['script', 'style', 'noscript', 'template', 'head', 'title']);

/** @param {string} text */
export function withoutHtml(text) {
  if (!findHtml(text).tags) return text;
  const { body } = new DOMParser().parseFromString(text, 'text/html');
  // In real HTML a line break is only a space. In a plain text with a few tags in it the lines have a meaning.
  const isPage = body.querySelector(BLOCKS) !== null;
  const parts = [];
  const read = (node, exact) => {
    if (node.nodeType === Node.TEXT_NODE) {
      parts.push(exact ? node.data : node.data.replace(isPage ? /\s+/g : /[^\S\n]+/g, ' '));
    } else if (node.nodeType === Node.ELEMENT_NODE && !isHidden.has(node.localName)) {
      const block = isBlock.has(node.localName);
      if (block) parts.push('\n');
      for (const child of node.childNodes) read(child, exact || node.localName === 'pre');
      if (block && node.localName !== 'br') parts.push('\n');
      else if (node.localName === 'td' || node.localName === 'th') parts.push(' ');
    }
  };
  read(body, false);
  return parts.join('').replace(/[^\S\n]*\n[^\S\n]*/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
