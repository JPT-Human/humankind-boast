# Architecture

How Boast actually works. Read this first if you're forming a mental model of the codebase.

---

## In one paragraph

Boast is a Chrome extension, Manifest V3, no build step. A service worker reads a weekly schedule from `chrome.storage.sync`, decides whether the current moment is inside a block window, and either installs or removes a single `declarativeNetRequest` redirect rule that points every linkedin.com URL to the local `blocked/blocked.html` page. That page picks one statement at random from the active library plus any custom statements the user has written, and shows it large on a black canvas. After a configurable cool-off, a "let me through" button appears that messages the service worker to clear the rule for ten minutes. An options page edits the schedule and the library; a popup shows current status. Nothing leaves the browser.

---

## Components

```
chrome.runtime
      |
      v
+-----------------------+        +----------------------+
| background.js         |        | options/options.js   |
| (service worker)      |<------>| (UI for schedule +   |
|                       |        |  library + custom)   |
| reconcile()           |        +----------+-----------+
|   isBlocking?         |                   |
|   nextTransition?     |                   v
|   apply / clear rule  |        chrome.storage.sync
|   set alarm           |        { boastSettings: {...} }
+-----+--------+--------+                   ^
      |        |                            |
      v        v                            |
chrome.alarms  chrome.declarativeNetRequest |
      |        |                            |
      |        v                            |
      |   redirect rule                     |
      |        |                            |
      |        v                            |
      |   blocked/blocked.html              |
      |        ^                            |
      v        |                            |
"transition"   |                  chrome.storage.local
"reblock"      |                  { boast_last_shown_id }
alarms         |                            ^
               |                            |
               +-- sendMessage("override") -+
               |
       +-------+-------+
       | popup/popup.js|
       | (status text) |
       +---------------+
```

**`background.js` (service worker, ES module).**
The brain. On `runtime.onInstalled` it seeds defaults. On `runtime.onStartup`, on storage changes, and when an alarm fires, it calls `reconcile()`:

1. Read settings.
2. Check if a re-block alarm is queued (override is active). If yes, do not block, regardless of schedule.
3. Otherwise, ask `isBlocking(schedule, now)`. If true, install the rule; if false, clear it.
4. Update the toolbar badge and title accordingly.
5. Compute `nextTransition(schedule, now)` and queue a `boast-transition` alarm at that moment.

It also listens for `chrome.runtime.onMessage` with two actions:

- `{ action: "override" }` from the blocked page when the user clicks "let me through". Clears the rule, queues a `boast-reblock` alarm for the configured unblock window, returns `{ ok: true }`.
- `{ action: "status" }` for any caller wanting current state.

**`lib/schedule.js` (pure JS).**
Three exported functions, no `chrome.*` access:

- `isBlocking(schedule, now)` — true if `now` falls inside any window of the schedule. Day-of-week and minute-of-day comparison; end is exclusive, start is inclusive. Windows that cross midnight are not supported and are skipped silently.
- `nextTransition(schedule, now)` — the next moment the boolean returned by `isBlocking` flips, looking up to seven days ahead. Iterates minute-by-minute in JS Date space (cheap, bounded, never wrong on DST). Returns `{ at: Date, becomesBlocking: boolean }` or `null` if the schedule never produces a transition.
- `describeStatus(schedule, now)` — the human-readable string used by the popup.

These are pure functions and unit-testable from Node without any Chrome shims.

**`lib/storage.js` (chrome.storage.sync wrapper).**
Single key `boastSettings` holds the full state object. Public surface:

- `getSettings()` — returns the full state with defaults merged. Always safe to call; missing fields hydrate from defaults.
- `setSettings(settings)` — writes the full state.
- `patchSettings(patch)` — convenience for partial updates.
- `ensureDefaults()` — runs once on install; seeds the schedule, the override settings, and a fully-populated `library.enabledIds` list derived from `statements.json`. Materialising the enabled list at install time means later UI work only has to remove IDs, not invert a fragile default.

**`platforms/linkedin.js`.**
The platform module. Exports a single object with the uniform shape any future platform module must implement:

```js
export const linkedin = {
  id: "linkedin",
  name: "LinkedIn",
  hostPattern: "https://*.linkedin.com/*",
  urlFilter: "||linkedin.com/",
  statementsUrl: "/statements.json",
  attributionTagline: "You set this up yourself.",
};
```

Adding a second platform (X, Reddit) means adding a sibling file with the same shape and registering it. The schedule engine, the storage shape, and the override flow do not need to change.

**`blocked/`.**
The override page. Loads `lib/storage.js` and `platforms/linkedin.js` to know which library to draw from and what tagline to show. Picks a statement weighted against the most-recently-shown ID (kept in `chrome.storage.local`). Sets up the override button after the cool-off if `settings.override.enabled`.

**`options/`.**
The settings page. Editable schedule (with day chips and time inputs), toggleable shipped library, and a custom-statements editor. Writes back to `chrome.storage.sync` as the user makes changes, debounced for text input. Listens to `chrome.storage.onChanged` so a second tab editing the settings updates this view too.

**`popup/`.**
The toolbar popup. Reads settings, calls `describeStatus(schedule)`, renders a one-line status and a settings link. Closes itself when the link is clicked.

---

## Data flow

**Settings (durable, cross-device):** `chrome.storage.sync` under the key `boastSettings`. Schema:

```json
{
  "schedule": [
    { "days": ["mon","tue","wed","thu","fri"], "start": "09:00", "end": "12:00" },
    { "days": ["mon","tue","wed","thu","fri"], "start": "13:00", "end": "17:00" }
  ],
  "library": {
    "enabledIds": ["ln-001", "ln-002", "..."]
  },
  "customStatements": [
    { "id": "user-1", "text": "Whatever's bothering you isn't on here." }
  ],
  "override": {
    "enabled": true,
    "coolOffSeconds": 30,
    "unblockMinutes": 10
  }
}
```

**Last-shown statement (ephemeral, per-device):** `chrome.storage.local` under the key `boast_last_shown_id`. Used only to weight the next pick away from the previous one. Lost on extension reload, never synced.

---

## Browser APIs in use

- `chrome.declarativeNetRequest` — single dynamic rule, ID `1`, redirects `||linkedin.com/` main-frame requests to `chrome-extension://<id>/blocked/blocked.html`.
- `chrome.alarms` — two named alarms: `boast-transition` (the next schedule flip) and `boast-reblock` (re-instate block after override).
- `chrome.storage.sync` — settings.
- `chrome.storage.local` — last-shown statement ID.
- `chrome.runtime` — install, startup, message passing, `getURL` for fetching packaged JSON.
- `chrome.action` — toolbar badge (`•` when blocking, empty otherwise) and dynamic title.

No content scripts. No host permissions beyond `https://*.linkedin.com/*`. No `tabs` permission. No `<all_urls>`.

---

## What is not here

- No bundler, no transpiler, no minifier. The extension is small enough that the readability of unminified source is worth more than the few KB it would save.
- No telemetry, analytics, or external network calls. The extension's worst-case behaviour is determined by what the manifest declares.
- No content scripts. The redirect happens at the network layer before LinkedIn's page loads, so Boast never sees LinkedIn's DOM.
- No background page (Manifest V2 concept). The service worker is event-driven and terminates when idle.
- No tests yet. The schedule engine is pure and easy to test; adding a small Node-based test harness for `lib/schedule.js` would be a sensible next step. **TODO: decide whether to add a test runner. The schedule logic is the only thing complex enough to justify it.**

---

## Why no build step

Boast has a small surface area, no dependencies, and no DOM-heavy UI. A bundler would add a hundred-megabyte `node_modules`, a release-time build artefact, and a layer of abstraction between the source and what users run, in exchange for tree-shaking and minification savings of roughly 30 KB. The extension is currently 47 KB zipped. The trade is not worth it at this scale.

If a future version brings a framework or a heavier UI, the call should be revisited and recorded in `docs/DECISIONS.md`.
