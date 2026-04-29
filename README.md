# Boast

A Chrome extension by [Human Kind](https://thehumankind.co/boast/) that mocks you out of LinkedIn during the hours you said you'd be working.

## Status

Pre-release. Active development against the v1 brief. Not yet submitted to the Chrome Web Store.

## Local install (development)

1. Clone this repo.
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode** (top right).
4. Click **Load unpacked** and pick this directory.
5. Visit any `linkedin.com` URL. You should be redirected to the Boast override page.

To reload after edits: open `chrome://extensions`, find Boast, click the reload icon.

## Architecture

Standard Chrome Extension, Manifest V3. No build step.

```
boast/
  manifest.json
  background.js              service worker, schedule logic, rule management
  blocked/                   override page shown during block windows
  options/                   settings UI (schedule, library, custom statements)
  popup/                     icon click, status + settings link
  platforms/linkedin.js      platform module (domains, statements, branding)
  lib/                       schedule logic, storage wrapper
  icons/                     16/48/128 PNG marks
  statements.json            v1 statement library
```

The `platforms/` directory is the structural seam that lets v2 add new platforms without touching the engine. v1 ships with one platform module: LinkedIn.

## Permissions

- `storage` — settings, schedule, custom statements, library toggles.
- `declarativeNetRequest` — redirect rules.
- `alarms` — schedule rule transitions.
- Host permission for `https://*.linkedin.com/*` only.

No `<all_urls>`. No `tabs` permission. No data leaves your browser.

## Build sequence

Tracked one commit per step against the brief:

- [x] Step 1 — Manifest, permissions, basic service worker, hardcoded block proves redirect.
- [x] Step 2 — Override page with random statement from `statements.json`.
- [x] Step 3 — Schedule logic, alarms, dynamic rule registration.
- [x] Step 4 — Options page (schedule editor, library toggles, custom statements).
- [x] Step 5 — Cool-off and override flow.
- [x] Step 6 — Popup, icon states.
- [x] Step 7 — Listing copy. Production icons + screenshots still required for submission.
- [ ] Submission — Chrome Web Store.

See `marketing/listing.md` for the Web Store copy and pre-submit checklist.

## Privacy

No data is collected, transmitted, or sold. All settings live in `chrome.storage.sync`, which syncs across the user's Chrome browsers via Google account but never touches Human Kind servers. See [thehumankind.co/boast/privacy](https://thehumankind.co/boast/privacy/).

## License

TBD (likely MIT once v1 ships).
