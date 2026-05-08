# Decisions

Brief, dated entries on non-obvious technical choices. One paragraph per decision is plenty. The point is to save anyone reading this in twelve months from reverse-engineering the reasoning.

---

## 2026-04-29 — Manifest V3 over V2

Manifest V3 is mandatory for new submissions to the Chrome Web Store. There was no real choice. What it changed for Boast: the redirect is implemented through `declarativeNetRequest` (declarative rules registered with Chrome) rather than through the V2 `webRequest` listener (intercept-and-rewrite at runtime). This is more privacy-respecting, more performant, and reviewer-friendly, but it limits the rule to a known shape — no dynamic logic per request. For Boast's purpose, a single static rule scoped to LinkedIn is exactly the right shape.

---

## 2026-04-29 — Single platform module pattern, not a registry

`platforms/linkedin.js` exports a single object with the platform shape. The service worker imports it directly. There is no registry, no `platforms/index.js` enumerating modules, and no abstraction layer. v1 only ships one platform; an abstraction layer for one item is dead weight. When v2 adds a second platform, the registry can be added then, with concrete requirements informed by what the second platform actually needs. Speculative abstractions tend to fit the speculation rather than the reality.

---

## 2026-04-29 — chrome.storage.sync for settings, chrome.storage.local for last-shown

`storage.sync` propagates settings across the user's signed-in Chrome installs via Google's sync service. The user's schedule, library toggles, and custom statements should follow them between work and personal laptops. `storage.local` does not sync. The "last shown statement" is per-device ephemeral state used only to weight the next pick away from the previous one; syncing it would be both pointless and could cause two devices to show the same statement after both bumping it.

---

## 2026-04-29 — Statement IDs are stable forever (`ln-NNN`)

Each shipped statement has a stable ID like `ln-001`. Users who disable a statement have its ID removed from `library.enabledIds` in their storage. If a future version repurposed an ID (for instance, re-using `ln-005` for a new line because the original was retired), every user who had `ln-005` disabled would silently re-see it as new content. New statements get new IDs. Old statements may have their text edited (carefully, since some users may not have noticed the original wording either) but their ID never moves.

---

## 2026-04-29 — Materialised `enabledIds` list, not "enabled by default" flag

The first-install seed in `lib/storage.js` writes the full list of all 24 shipped statement IDs into `library.enabledIds`. The alternative was a `disabledIds` field where missing meant enabled, but that creates a correctness problem: when v1.1 ships with new statements, "missing means enabled" silently enables every new line for users who'd previously disabled most of the library. Materialising the enabled list at install time means new statements default to **enabled** for new users (which is what we want) and also default to **enabled** for existing users when they update (which is also what we want, but only if we explicitly add the new IDs to their list during a migration). **Open question: should new statements be opt-in or opt-out for existing users on update?** Currently the answer is opt-out, because the migration in `ensureDefaults` only runs when `library.enabledIds` is missing entirely. New statements are not added to existing users' lists; they only see them if they reset.

---

## 2026-04-29 — Override is deliberate friction, not a trap

The "let me through" button appears after a 30-second cool-off. It is fully functional and does what it says. The brief was explicit: "deliberate friction, not a trap." The 30 seconds is enough to make scrolling-on-impulse pause and reconsider, while not being so long that the user feels punished. The 10-minute unblock is enough to read what someone tagged them in and respond, then snaps back.

The override could have been built as a "type a justification to continue" prompt, or as a "wait 5 minutes longer for each consecutive override". Both were rejected: they nudge towards self-flagellation, which the brief explicitly didn't want. Boast is calling out, not punishing.

---

## 2026-04-29 — System fonts in the extension, Clash Display only on the marketing site

The override page and options page use `-apple-system, BlinkMacSystemFont, "Inter", "Helvetica Neue", Arial, sans-serif`. On macOS this resolves to San Francisco; on Windows it falls through to Inter or Helvetica. The Human Kind marketing site uses Clash Display for headings, self-hosted from `/public/fonts/`. Bundling Clash Display in the extension would add roughly 30 KB per weight and raises a licensing question (the Indian Type Foundry Free Font License permits free use, but redistribution as a font file inside an extension package is a separate clause that hadn't been checked). System fonts render fast, look sharp, and avoid the licence question. If a future version wants brand-consistent type, the licence question gets answered first and the woff2 is added to `assets/`.

---

## 2026-04-29 — No tests in v1

The codebase is small and most of the surface is integration with `chrome.*` APIs that don't run outside an extension. The only thing complex enough to test in isolation is `lib/schedule.js` (pure JS, no Chrome dependencies). A handful of inline checks were run during development via `node --input-type=module`. A real test runner was not added because the cost of standing one up exceeded the cost of running those checks ad-hoc against a small, stable codebase. **Open question: add a Node test harness for `lib/schedule.js` before v0.2?**

---

## 2026-04-29 — Service worker is `"type": "module"` so it can `import`

Manifest V3 service workers can be classic scripts or ES modules. Classic scripts use `importScripts()` which doesn't compose with `lib/` and `platforms/` shaped as ES modules. Module mode lets `background.js` `import { isBlocking } from "./lib/schedule.js"` which keeps the schedule helpers usable from both the worker and from Node-based testing. The trade-off is that `importScripts` is unavailable in module mode, which we don't need.

---

## 2026-04-29 — Brand mark on the override page is a small green badge, not a footer line

The brief specified a "small footer line confirming this is Boast and the user set this up themselves." When the supplied logo turned out to be black-on-neon-green BOAST, treating it as a stamp-shaped badge (rather than as plain text) made the green a deliberate visual punctuation rather than a clash with the otherwise black-and-white aesthetic. The badge sits bottom-left, the tagline ("You set this up yourself.") sits bottom-right separated by a thin rule. It reads as a quiet co-sign rather than branding.

---

## 2026-04-29 — No GitHub push yet

The repo is local-only by intent. Pushing to a public GitHub repo invites issues and PRs from strangers before v1 has been validated against real users. Pushing to a private GitHub repo is fine and gives backup, but the call hadn't been made by the owner yet at v0.1.0 release time. **Open question: push to `JPT-Human/humankind-boast` (private) before or after first public reviews land?**

*Resolved 2026-05-06, see entry below.*

## 2026-05-06 — Pushed to public GitHub at JPT-Human/humankind-boast

The launch raised the question of how to respond to "is this safe?" claims from people seeing the install dialog warnings (Chrome's stock "read your data on linkedin.com" + "block content on any page"). Web Store approval is necessary but not sufficient for that crowd; the strongest answer is "the source is public, audit it." Public was chosen over private for that reason. SECURITY.md added at the same time, listing scope, reporting channel, what's in/out. Branch protection on `main` blocks force-push and deletion. Issues are enabled; PRs are not actively solicited but won't be refused. The repo's public commit history was audited before push for secrets, client references, and cross-repo leakage; nothing flagged. The other six JPT-Human repos remain private.

---

## 2026-04-29 — Marketing site lives in a separate repo

The three pages on `thehumankind.co/boast` (`/`, `/privacy/`, `/support/`) are in `~/humankind-site`, not here. This is partly an Astro-vs-vanilla concern (the marketing site is Astro, the extension is vanilla) and partly an audience concern (the marketing site is for prospective users, the extension is for installed users). Co-locating would require either bringing Astro into this repo or duplicating the marketing pages here. Both are worse than the small duplication of having the privacy and support URLs hardcoded in two places (the extension's options/popup page and the Web Store listing).

---

## 2026-04-29 — Screenshots generated headlessly via mocked chrome.* shim

The `preview/` folder contains HTML files that import the real options/popup/blocked code, with a small inline shim that mocks `chrome.runtime`, `chrome.storage`, and `chrome.alarms` so the page can render outside an extension context. Headless Chrome captures screenshots from these. The alternative was opening Chrome, loading the unpacked extension, and screenshotting manually each time the UI changes. The shim approach is reproducible and means screenshots can be regenerated as part of any UI change without reopening a browser. The shim files are excluded from the shipped zip.
