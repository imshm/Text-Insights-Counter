// Asks the Chrome Web Store which version it gives to people right now. This is the address Chrome itself uses for updates.
//   pnpm live
import { readFileSync } from 'node:fs';
import path from 'node:path';

const ID = 'dbpnejmepldfddchgegioimjphpiipho';
const { version } = JSON.parse(readFileSync(path.join(import.meta.dirname, '../extension/manifest.json'), 'utf8'));
const answer = await fetch(`https://clients2.google.com/service/update2/crx?response=updatecheck&prodversion=140.0&acceptformat=crx3&x=${encodeURIComponent(`id=${ID}&uc`)}`);
const live = (await answer.text()).match(/<updatecheck[^>]*\bversion="([\d.]+)"/)?.[1];
console.log(`The store gives people ${live ?? 'nothing I could read'}. This folder has ${version}.`);
