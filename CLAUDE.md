# Development Guidelines for Claude

**About this file (v1.0.0):** Project-level instructions for the Boast Chrome extension. Read at the start of every session. Do not deviate from these rules without explicit instruction.

---

## Project Overview

**What this is:** Boast is a Chrome extension that blocks LinkedIn during a user-defined weekly schedule. When the user opens linkedin.com during a block window, the page is replaced with a deterrent statement chosen at random from a curated library plus any lines the user has written themselves.

**Owner:** Human Kind (independent digital consultancy, Ribble Valley, UK).
**Product page:** [thehumankind.co/boast](https://thehumankind.co/boast/).
**Stack:** Vanilla HTML, CSS, and JavaScript. ES modules. Manifest V3. **No build step.** What's in the repo is what ships.
**Distribution:** Chrome Web Store. The extension's Web Store listing references three URLs on `thehumankind.co`: `/boast/`, `/boast/privacy/`, `/boast/support/`.

This is a Human Kind side product, not a business. The premise is comedic, the technical surface is small, and the constraint to keep it small is deliberate.

---

## Branch and release strategy

Boast uses a **single-branch flow**, not the staging-and-main pattern of the Human Kind site:

- Work happens on `main`.
- A release is a Chrome Web Store submission, not a deploy. There is no auto-deploy and there is no staging environment.
- A release means: bump `manifest.json` `version`, re-zip, upload to the developer dashboard, wait for review (typically 1 to 3 working days).
- Once a version is live, you cannot remove it from existing installs. The only forward action is to publish a newer version.

See `docs/RUNBOOK.md` for the full release procedure.

**Wait for explicit submission approval before submitting a new version.** State what's changing and why. Do not bump the version or zip the package until confirmed.

---

## Core principles

**Small, verified increments.** Manifest V3 has no rebuild step, but every change should still be loaded as an unpacked extension and exercised before the package is rezipped. A broken rule definition takes the redirect down silently.

**No remote code, ever.** All scripts and data must be packaged in the upload. The extension has no network calls beyond the local declarativeNetRequest redirect. Adding remote code triggers a different review tier and contradicts the privacy promise on the support page.

**Every shipped statement keeps its ID forever.** The `id` field in `statements.json` is the persistence key for users who have disabled or hidden a line. Renumbering, reordering, or repurposing an ID will silently un-disable a statement on every device that has it disabled. Add new statements with new IDs only.

**Storage shape is a contract.** The structure under `chrome.storage.sync` key `boastSettings` lives on user devices. Any change to that shape needs a migration step in `lib/storage.js` that runs once per user, not a hard rewrite.

**Permissions are the only thing reviewers really check.** Adding a permission triggers a manual re-review and shows existing users a "this extension wants new permissions" prompt that disables the extension until they approve. Never add a permission without an explicit decision documented in `docs/DECISIONS.md`.

**No em or en dashes in any rendered content.** Applies to everything users see: deterrent statements, options page copy, popup status, blocked page tagline, README, support page references, listing copy. Use commas, colons, or restructured sentences. The `--` double hyphen is fine in code comments only.

---

## Project structure

```
boast/
  manifest.json          declared permissions, version, entry points
  background.js          service worker, schedule reconciliation, rule management
  blocked/               override page shown during block windows
  options/               settings UI (schedule, library, custom statements)
  popup/                 toolbar icon popup with current status
  platforms/linkedin.js  platform module: domain pattern, URL filter, attribution
  lib/schedule.js        pure schedule helpers (isBlocking, nextTransition, describeStatus)
  lib/storage.js         chrome.storage.sync wrapper with defaults and migration
  statements.json        the v1 statement library, stable IDs ln-001 onwards
  icons/                 16/48/128 PNG action icons
  assets/                runtime brand assets (BOAST wordmark used in the UI)
  brand/                 source PNGs (excluded from the shipped zip)
  preview/               headless preview shims for screenshot capture (excluded from zip)
  screenshots/           captured 1280x800 listing assets (excluded from zip)
  marketing/             listing copy, launch post, anything that helps shipping
  docs/                  ARCHITECTURE, RUNBOOK, DECISIONS
```

The `platforms/` directory is the structural seam that lets a future v2 add a second platform without touching the schedule engine. v1 ships with one module.

---

## House style

**Code.** Vanilla JS, no dependencies, no bundler. ES modules throughout, including the service worker (`"type": "module"`). Two-space indent. Double quotes for strings. Async/await over promise chains. Functions named for what they do (`reconcile`, `applyBlock`, `pickStatement`), not for the layer they sit in.

**No global state.** Every long-lived value lives in `chrome.storage.sync` (settings) or `chrome.storage.local` (last-shown statement, ephemeral). Service workers in Manifest V3 can be torn down at any time; nothing should rely on memory persistence.

**Content.** Statements and any prose users see should sound like something a friend would say to you, dryly, while you were typing a bad post. Not productivity-guru. Not preachy. UK English. No emoji. No rhetorical questions opening sentences. Confident without preaching.

**Permissions list.** Whatever's in `manifest.json` is mirrored exactly in the listing's privacy practices answers and in `marketing/listing.md`. If you change one, change all three.

---

## Off-limits without explicit instruction

These are off-limits not because they're sacred but because changing them silently breaks installed users or invalidates the Store listing:

- `manifest.json` `permissions` array, `host_permissions`, `version`, `name` — any change here has Store-review or installed-user consequences.
- `statements.json` IDs (the `id` field on existing statements). Adding new statements with new IDs is fine. Editing the text of a shipped statement is also fine. **Never** repurpose an ID.
- `lib/storage.js` `STORAGE_KEY` constant. The storage shape itself can change, but only via a migration in `ensureDefaults` or an equivalent that handles existing user data.
- `platforms/linkedin.js` `urlFilter`. Changing it changes which URLs get redirected for every installed user.
- The redirect rule's `id` (`REDIRECT_RULE_ID = 1` in `background.js`). Changing it leaves orphaned rules on user devices.
- Anything under `icons/` without confirming the new asset is also reflected in the Web Store dashboard listing icon.

---

## Things never to do without asking

- Submit a new version to the Chrome Web Store. Always state what's changing and wait for sign-off.
- Add a permission to `manifest.json`. Permission additions trigger a manual re-review and disable existing installs until users approve.
- Push the repo to GitHub. The repo is currently local-only by design. Public-vs-private and the GitHub home are owner decisions.
- Touch user data semantics. Any change that could leave users with stale, partial, or unreadable settings needs a migration plan first.
- Add network calls of any kind, including analytics, telemetry, or remote-config fetches.

---

## Documentation

- `docs/ARCHITECTURE.md` — how the system works, components, data flow.
- `docs/RUNBOOK.md` — how to operate, release, recover. Read this first when something is on fire.
- `docs/DECISIONS.md` — non-obvious technical choices and the reasoning behind them.
- `marketing/listing.md` — the Web Store listing copy and pre-submit checklist.
- `README.md` — front-door overview for anyone landing on the repo cold.

---

## Working with Claude

- **Report before acting.** For any change touching more than one file, state your plan before writing code.
- **Verify in a real browser.** Pure JS or HTML changes can be verified by loading the unpacked extension in Chrome (`chrome://extensions`, Reload). Headless preview pages in `preview/` are for screenshot generation only; they mock `chrome.*` APIs and do not exercise real extension behaviour.
- **Capture decisions.** If you make a meaningful technical decision during a session, add a dated entry to `docs/DECISIONS.md` with a brief rationale.
- **Documentation accuracy.** When writing docs, read the implementation source first and verify every claim against it. The manifest, the service worker, and `lib/storage.js` are the sources of truth for what the extension actually does.
- **Never invent statement copy.** If a new line is being added to `statements.json`, the line itself comes from the owner. Do not generate replacement text for the curated library.

---

*Update this file when meaningful conventions change. Version bump on every update.*
