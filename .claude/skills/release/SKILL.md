---
name: release
description: Use when a new version of the extension should go to the Chrome Web Store or to the store of Microsoft Edge, when a zip or store texts are needed, when the owner has submitted a version, or when Google or Microsoft has approved one and it is live in the store.
---

# Releasing a version

Two stores, one zip: the Chrome Web Store and Microsoft Edge Add-ons. A version normally goes to both on the same day, and each store checks it on its own.

Three moments, often in three different chats. Find out first which one it is, for each store: `pnpm live` (what people get now), `git tag` (what was submitted), `CLAUDE.local.md` (what the owner said last), and the message of the owner. When they do not fit together, say so and ask.

**Never upload and never press "Submit for review" without the owner's clear yes for this version.** Normally the owner does it in the dashboard. When he asks you to do it, he signs in himself and you do the rest, `CLAUDE.local.md` says how. Then: a copy of every field first, change only what is different from `store/`, save, reload, and compare every language and every picture before you submit.
**"Do everything" is not the yes for a push to `main`.** Prepare all of it, then ask once for all pushes.

## 1. Before the upload

1. Is another version still in review? Preparing the zip is fine, but a new one can only be uploaded after "Cancel review" (menu of the tab "Store listing"), and then the waiting starts again. Normally wait, and tell the owner.
2. The owner changed something himself? `git status` and `git diff` first. Nothing there: stop and ask, a zip without the change helps nobody.
3. The number. **No tag for the number in `manifest.json`: keep it.** It was never submitted, so the change goes into it. With a tag: `2.1.1` for a fix, `2.2.0` for something new, in `extension/manifest.json`, `package.json`, and in the title and the zip name in `store/listing.md`.
4. `pnpm test`, and the browser tests in Microsoft Edge (`BROWSER_PATH`, see `CLAUDE.md`). Is Edge not on this computer: the end of this file says how to get it without installing. Something visible changed: `pnpm look`, and open the pictures.
5. Do the store pictures show the change? `pnpm pictures`. Do the popup pictures of the website, too? `pnpm pictures:website`, on the website's branch. Open them.
6. Changed behaviour, permission or stored data: correct `store/listing.md`, every language in `store/languages.md`, `extension/privacy.html`, and the website in every language (`src/texts/`: start page, support, privacy). **The stores link to the live pages `/privacy` and `/privacy/edge`**, so a change there has to be live before the upload, also when the rest of the website waits. Both stores get the same description, so no browser is named in it.
7. `lib/counting.js` or `lib/sentences.js` changed: `pnpm sync` in `../textinsights-website`, on the branch with the same name.
8. Commit on the branch, then `pnpm zip` (it prints the commit), then `EXTENSION_DIR=dist/unpacked pnpm test:browser`.
9. Write number and commit into `CLAUDE.local.md`. Give the owner the full path of the zip and short numbered steps for the dashboard, only what changed since the last tag: `git diff <last tag> -- store/ extension/manifest.json`. For Microsoft: the table in `store/edge.md`, and its notes for certification, they are asked for with every submission.

## 2. The owner has submitted it

1. `git tag -a vX.Y.Z -m "Submitted to <the store or stores> on <date>" <commit of the zip>`. One tag for both stores.
2. With the owner's yes: `main` forward to that commit (`git merge --ff-only`), push `main` and the tag. Leave the website alone, it still describes the version people get.
3. Write number and date into `CLAUDE.local.md`.

## 3. A store has approved it

1. `pnpm live` has to show the new number. If not, stop and say so. Is there no tag for it yet, then do part 2 first.
2. Open the store page and compare it with the texts **of this version**, the folder can be further: `git show vX.Y.Z:store/listing.md`, and `languages.md` with `?hl=` for every language. The page in the store of Microsoft can be read as data: `https://microsoftedge.microsoft.com/addons/getproductdetailsbycrxid/<id>?hl=de-DE&gl=DE`. Report what is missing. The owner has to paste it, and a change of the texts needs a new review.
3. Website, on `main`: is there a branch **for exactly this version**, then merge it. The branch of a later version stays where it is, or the website promises what nobody can install yet. Then `IN_STORE` has to be `true` in `src/config/links.ts`. `pnpm build && pnpm test`. On `main` the test accepts the counting code of a submitted version (by its tag), so no `pnpm sync` there. Does it stop there all the same, then `main` still has an older check: run the rest with `pnpm exec playwright test`.
4. Ask for the yes, then push the website's `main`. Vercel puts it live in about a minute. Check it: `SITE_URL=https://textinsights.imshyam.in pnpm test`.
5. Remind the owner of imshyam.in: it shows a picture of the popup (`store/popup-for-portfolio.png` is the new one) and names a version. That is another repository, do not change it from here.
6. Is a newer version already waiting on its branch? Both folders back to that branch, then part 1 from step 8, and the steps for the dashboard.
7. Update `CLAUDE.local.md`.

## The store of Microsoft Edge

- The dashboard is Partner Center: https://partner.microsoft.com/en-us/dashboard/microsoftedge/overview. It is the owner's account, he signs in himself. The pages are Packages, Availability, Properties, Privacy and Store listings. What goes in stands in `store/edge.md`.
- Every language needs its own description, logo and pictures, Microsoft takes nothing over from English. "Save draft" in every language, and read all of it again after saving.
- Microsoft opens every address in the form. One that is not live yet is called broken, also after it went live: type the last letter again, then it is checked once more.
- "Publish" first opens the page for the notes for certification. Only the second "Publish" sends it. The page "Extension overview" shows the true state.
- Edge for the tests without installing it: the address of the package is in https://edgeupdates.microsoft.com/api/products?view=enterprise (Stable, MacOS). `pkgutil --expand-full <file> <folder>` unpacks it.
