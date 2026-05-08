# Boast

A Chrome extension by [Human Kind](https://thehumankind.co/boast/) that mocks you out of LinkedIn during the hours you said you'd be working.

- **Live** in the Chrome Web Store. Current version is in `manifest.json`.
- **Source** at [github.com/JPT-Human/humankind-boast](https://github.com/JPT-Human/humankind-boast).
- **Security policy** in [`SECURITY.md`](./SECURITY.md).

## Local install (development)

1. Clone this repo.
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode** (top right).
4. Click **Load unpacked** and pick this directory.
5. Visit any `linkedin.com` URL during an active block window. You should be redirected to the Boast override page.

To reload after edits: open `chrome://extensions`, find Boast, click the reload icon.

## Architecture (overview)

Standard Chrome Extension, Manifest V3. No build step. What's in the repo is what ships.

```
boast/
  manifest.json          declared permissions, version, entry points
  background.js          service worker, schedule reconciliation, rule management
  blocked/               override page shown during block windows
  options/               settings UI (schedule, library, custom statements)
  popup/                 toolbar icon popup with current status
  platforms/linkedin.js  platform module (domain, URL filter, attribution)
  lib/                   schedule logic, storage wrapper
  statements.json        v1 statement library (stable IDs)
  icons/                 16/48/128 PNG action icons
  assets/                runtime brand assets
  brand/                 source PNGs (excluded from shipped zip)
  preview/               headless preview shims for screenshot capture (excluded)
  screenshots/           1280x800 listing assets (excluded)
  marketing/             listing copy, launch post
  docs/                  ARCHITECTURE, RUNBOOK, DECISIONS
```

The `platforms/` directory is the structural seam that lets a future v2 add a new platform without touching the engine. v1 ships with one module: LinkedIn.

For the full picture, see [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md).

## Permissions

- `storage` — settings, schedule, custom statements, library toggles.
- `declarativeNetRequest` — single redirect rule, scoped to LinkedIn.
- `alarms` — schedule rule transitions.
- Host permission for `https://*.linkedin.com/*` only.

No `<all_urls>`. No `tabs` permission. No content scripts. No data leaves the browser.

## Privacy

No data is collected, transmitted, or sold. All settings live in `chrome.storage.sync`, which syncs across the user's signed-in Chrome installs via Google account but never touches Human Kind servers. See [thehumankind.co/boast/privacy](https://thehumankind.co/boast/privacy/).

## Documentation

- [`CLAUDE.md`](./CLAUDE.md) — house style and rules for anyone (including Claude) editing this repo.
- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — how the system actually works.
- [`docs/RUNBOOK.md`](./docs/RUNBOOK.md) — how to operate, release, and recover.
- [`docs/DECISIONS.md`](./docs/DECISIONS.md) — non-obvious technical choices and why.
- [`marketing/listing.md`](./marketing/listing.md) — Web Store listing copy and pre-submit checklist.

## Releasing a new version

The release procedure is in [`docs/RUNBOOK.md`](./docs/RUNBOOK.md). In short: bump `manifest.json` `version`, re-zip, upload to the developer dashboard, wait for review.

## License

TBD. Likely MIT once v1 is settled in the wild.
