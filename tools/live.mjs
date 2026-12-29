// Asks both stores which version they give to people right now. These are the addresses the browsers themselves use for updates.
//   pnpm live
import { readFileSync } from 'node:fs';
import path from 'node:path';

const STORES = {
  'The Chrome Web Store': ['https://clients2.google.com/service/update2/crx', 'dbpnejmepldfddchgegioimjphpiipho'],
  'The store of Microsoft Edge': ['https://edge.microsoft.com/extensionwebstorebase/v1/crx', 'piiopohalbldkdnjfcnhmegpieekacek'],
};
const { version } = JSON.parse(readFileSync(path.join(import.meta.dirname, '../extension/manifest.json'), 'utf8'));

await Promise.all(Object.entries(STORES).map(async ([store, [address, id]]) => {
  // Microsoft only answers when it is told a version, so this asks like a very old copy.
  const answer = await fetch(`${address}?response=updatecheck&prodversion=140.0&acceptformat=crx3&x=${encodeURIComponent(`id=${id}&v=0.0.0.1&uc`)}`);
  // Microsoft writes 2.1.1.0 for 2.1.1
  const live = (await answer.text()).match(/<updatecheck[^>]*\bversion="(\d+\.\d+\.\d+)/)?.[1];
  console.log(live ? `${store} gives people ${live}.` : `${store} has nothing for people yet.`);
}));
console.log(`This folder has ${version}.`);
