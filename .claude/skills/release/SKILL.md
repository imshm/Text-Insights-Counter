---
name: release
description: Use when a new version of the extension should go to the Chrome Web Store, when a zip or store texts are needed, when the owner has submitted a version, or when Google has approved one and it is live.
---

# Releasing a version

Three moments, often in three different chats. Find out first which one it is: `pnpm live` (what people get now), `git tag` (what was submitted), `CLAUDE.local.md` (what the owner said last).

**You never upload and never press "Submit for review".** The owner does that in the dashboard. Google refuses a sign-in in a browser that a tool controls.

## 1. Before the upload

1. The number: a fix is `2.1.1`, something new is `2.2.0`. Never a number that has a tag. Change it in `extension/manifest.json` and `package.json`, and in the title and the zip name in `store/listing.md`.
2. `pnpm test`, then `pnpm look` when something visible changed.
3. Visible change: `pnpm pictures --website`, and open the new pictures. Changed behaviour, permission or stored data: correct `store/listing.md`, all languages in `store/languages.md`, and the privacy text in both places.
4. `lib/counting.js` changed: `pnpm sync` in `../textinsights-website`, on a branch with the same name.
5. `pnpm zip`, then `EXTENSION_DIR=dist/unpacked pnpm test:browser`.
6. Commit on the branch. Give the owner the full path of the zip and short numbered steps: only the tabs and fields that change this time.

Is another version still in review? A new zip can only be uploaded after "Cancel review" in the menu of the tab "Store listing", and then the waiting starts again. Normally wait.

## 2. The owner has submitted it

1. `git tag -a vX.Y.Z -m "Submitted to the Chrome Web Store on <date>"` on the commit the zip was made from.
2. With the owner's yes: `main` forward to that commit (`git merge --ff-only`), push `main` and the tag. Leave the website alone, it still describes the version people get.
3. Write number and date into `CLAUDE.local.md`.

## 3. Google has approved it

1. `pnpm live` has to show the new number. If not, stop and say so.
2. Open the store page and compare it with `store/listing.md`, also with `?hl=hi`, `es`, `pt-BR`, `de` and `fr`. Report what is missing, the owner has to paste it.
3. Website: in `src/config/links.ts` set `IN_STORE` to `true`. If the branch with this version is waiting, merge it. `pnpm build && pnpm test`.
4. Ask for the yes, then push the website's `main`. Vercel puts it live in about a minute. Check it: `SITE_URL=https://textinsights.imshyam.in pnpm test`.
5. Remind the owner of imshyam.in: it shows a picture of the popup (`store/popup-for-portfolio.png` is the new one) and names a version. That is another repository, do not change it from here.
6. Update `CLAUDE.local.md`.
