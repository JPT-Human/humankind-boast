# Security

Boast is a small Chrome extension. The whole point is that it does very little and does it transparently. This document is here so anyone auditing the code knows what to expect and how to flag a real concern.

## Scope of what the extension does

- Redirects `linkedin.com` URLs to a local override page during a user-defined schedule.
- Stores the user's schedule, library toggles, and custom statements in `chrome.storage.sync`.
- Stores a single "last-shown statement ID" in `chrome.storage.local`.
- Sets a small toolbar badge that reflects the current block state.
- Nothing else.

## What is not in the code

- No content scripts. The extension never sees LinkedIn's DOM.
- No analytics, telemetry, or remote logging.
- No `fetch()` calls beyond loading packaged JSON files via `chrome.runtime.getURL`.
- No third-party services or libraries. No dependencies. No build step.
- No `<all_urls>`, no `tabs` permission, no broad host access.

If any of the above changes in a future version, this file and the privacy page at `thehumankind.co/boast/privacy/` will be updated to match.

## Permissions and why each one is requested

| Permission | What it allows | What Boast uses it for |
| --- | --- | --- |
| `storage` | Read and write `chrome.storage` | Save the user's schedule, library toggles, and custom statements locally |
| `declarativeNetRequest` | Register URL-redirect rules | One rule, scoped to `\|\|linkedin.com/`, that points main-frame requests to the local override page |
| `alarms` | Schedule wake-ups for the service worker | Two named alarms: the next schedule transition, and the override re-block timer |
| Host permission for `https://*.linkedin.com/*` | Match LinkedIn URLs in the redirect rule | Required for the rule above; not used for anything else |

## How to report a concern

If you find something in the code that contradicts the claims above, or that you believe is a security or privacy risk, email `johnpaul@thehumankind.co` with:

- The file and line you're concerned about
- Why you think it's a problem
- What you think the right fix is, if you have a view

Boast is a side project, so replies will not be instant. They will be from a person, and a real concern will lead to a fix and a new release.

## What is in scope for a report

- Anything that contradicts the privacy claims on `thehumankind.co/boast/privacy/`
- A permission being used for something beyond its stated purpose
- Any code path that reaches the network outside the local extension package
- Storage-shape changes that would corrupt or expose existing user data

## What is out of scope

- Cosmetic issues, feature requests, or "I'd prefer it worked differently"
- Issues that depend on the user installing additional malicious extensions or modifying their own browser
- Issues with Chrome itself, with the Chrome Web Store, or with `chrome.storage.sync`

## Disclosure expectations

Please give a reasonable amount of time for a fix before publishing details — a couple of weeks is usually enough for a side project at this scale. If a fix is taking longer than that, an email will explain why.
