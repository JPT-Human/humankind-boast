# Chrome Web Store listing copy

Source of truth for the submission. Update here, paste into the developer dashboard.

The extension source is public at [github.com/JPT-Human/humankind-boast](https://github.com/JPT-Human/humankind-boast).

## Name

Boast

## Short description (132 char limit)

Boast interrupts your LinkedIn habit during the hours you said you'd be working. A focus tool with a point of view.

## Full description

Boast is a Chrome extension that blocks LinkedIn during the hours you decide. When you open it anyway, you're met with a short, dry reminder of why you said you wouldn't.

It ships with a library of pre-written deterrents. You can edit them, disable the ones that don't land, and write your own.

There is no streak counter. No motivational quotes. No analytics dashboard. No subscription. Boast does one thing and tries to do it with a straight face.

Built by Human Kind, an independent digital studio. Free, ad-free, and your data never leaves your browser.

## Category

Productivity

## URLs

- Homepage URL: https://thehumankind.co/boast/
- Privacy policy URL: https://thehumankind.co/boast/privacy/
- Support URL: https://thehumankind.co/boast/support/

## Privacy practices answers

- **Single purpose:** Block LinkedIn during a user-defined schedule and replace the page with a deterrent statement.
- **Permission justifications:**
  - `storage` — saves the user's schedule, library toggles, and custom statements locally.
  - `declarativeNetRequest` — adds a single redirect rule that points linkedin.com to the local override page during block windows.
  - `alarms` — wakes the service worker at scheduled transitions to apply or remove the rule.
  - `host_permissions` for `https://*.linkedin.com/*` — required for the redirect rule to match.
- **Remote code:** None.
- **Data collected:** None.
- **Data sold or transferred:** None.
- **Data usage compliance:** Settings are stored only via `chrome.storage.sync` and never transmitted to any server controlled by Human Kind or any third party.

State the privacy practices plainly in the dashboard — vague answers slow review.

## Screenshots required (1280×800)

- [ ] Override page with statement
- [ ] Options page — schedule
- [ ] Options page — statement library
- [ ] Popup showing current state

Screenshots are not generated programmatically; capture from a real Chrome install.

## Pre-submit checklist

- [ ] Bump `manifest.json` version
- [ ] Confirm permissions match the listed justifications exactly
- [ ] Test fresh install: schedule defaults seed, redirect activates inside a block window
- [ ] Test override: cool-off appears after 30s, click unblocks for 10min, then re-blocks
- [ ] Verify popup status text in both states ("Blocked until …", "Free until …")
- [ ] Production icons replace the placeholder mark
- [ ] thehumankind.co/boast pages live on production with WebApplication schema
