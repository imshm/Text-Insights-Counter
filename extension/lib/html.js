// Turns HTML into plain text. The page that is made here is never shown: it loads no pictures and runs no scripts.
import { findHtml, NOT_A_TAG } from './counting.js';

const BOXES = 'address,article,aside,blockquote,dd,details,div,dl,dt,fieldset,figcaption,figure,footer,form,h1,h2,h3,h4,h5,h6,header,li,main,nav,ol,p,pre,section,table,tr,ul';
const isBlock = new Set([...BOXES.split(','), 'hr']);
const isHidden = new Set(['script', 'style', 'noscript', 'template', 'head', 'title', 'svg']);

/** Stands where one block ends and the next begins. Two of them are still one line break. */
const EDGE = '\u0001';
/** Spaces and line breaks in <pre> stay exactly as they are. */
const KEEP = { ' ': '\u0002', '\t': '\u0003', '\n': '\u0004' };
const BACK = Object.fromEntries(Object.entries(KEEP).map(([sign, code]) => [code, sign]));

/** @param {string} text */
export function withoutHtml(text) {
  if (!findHtml(text).tags) return text;
  const { body } = new DOMParser().parseFromString(text.replace(NOT_A_TAG, '&lt;'), 'text/html');
  // In real HTML a line break is only a space, and only an empty line separates two paragraphs.
  // In a text with a few tags like <b> or <br> in it every line has a meaning.
  const isPage = body.querySelector(BOXES) !== null;
  const parts = [];
  const read = (node, exact) => {
    if (node.nodeType === Node.TEXT_NODE) {
      if (exact) {
        parts.push(node.data.replace(/[ \t\n]/g, (sign) => KEEP[sign]));
        return;
      }
      // The line break behind a <br> is only there for people who read the HTML.
      const data = node.previousSibling?.localName === 'br' ? node.data.replace(/^[^\S\n]*\n/, '') : node.data;
      const lines = isPage ? data.replace(/[^\S\n]*\n[^\S\n]*(\n\s*)?/g, (_, empty) => (empty ? '\n\n' : ' ')) : data;
      parts.push(lines.replace(/[^\S\n]+/g, ' '));
    } else if (node.nodeType === Node.ELEMENT_NODE && !isHidden.has(node.localName)) {
      if (node.localName === 'br') parts.push('\n');
      if (isBlock.has(node.localName)) parts.push(EDGE);
      for (const child of node.childNodes) read(child, exact || node.localName === 'pre');
      if (isBlock.has(node.localName)) parts.push(EDGE);
      else if (node.localName === 'td' || node.localName === 'th') parts.push(' ');
    }
  };
  read(body, false);
  return parts.join('')
    .replace(/[ \n\u0001]*[\n\u0001][ \n\u0001]*/g, (run) => (run.split('\n').length > 2 ? '\n\n' : '\n'))
    .trim()
    .replace(/[\u0002-\u0004]/g, (sign) => BACK[sign]);
}
