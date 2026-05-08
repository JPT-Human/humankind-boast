# Runbook

How to operate, release, and recover Boast. The questions you'd want answered at 11pm when something is on fire.

---

## Run locally

```
1. Open chrome://extensions
2. Toggle Developer mode (top right)
3. Click "Load unpacked" and pick this directory (~/humankind-boast)
4. Visit any linkedin.com URL inside an active block window. You should be redirected.
```

After a code change, return to `chrome://extensions`, find Boast, and click the reload icon. The service worker restarts; the rule is reapplied via `runtime.onStartup`.

To inspect the service worker:
- `chrome://extensions` → Boast → "service worker" link → opens DevTools.
- The exposed `self.boast` object lets you call `reconcile()`, `applyBlock()`, `clearBlock()`, and `handleOverride()` directly from the console.

To test the override page without waiting for a block window: load `blocked/blocked.html` directly via the extension's URL (right-click the popup → Inspect → check the `chrome-extension://...` ID).

To verify schedule logic without Chrome:
```
node --input-type=module -e '
  import { isBlocking, nextTransition } from "./lib/schedule.js";
  console.log(isBlocking([{ days:["mon"], start:"09:00", end:"17:00" }], new Date("2026-04-27T10:00")));
'
```
Schedule helpers are pure JS with no `chrome.*` access; they run in plain Node.

---

## Release a new version

A release means a new version live in the Chrome Web Store. There is no auto-deploy.

**Always wait for explicit sign-off before doing this.** Once a version is published, the only forward action is publishing another version.

### Pre-flight

1. Confirm the change is verified in a real Chrome install via "Load unpacked".
2. Confirm `manifest.json` has no new permission compared to the version currently in the Store. If it does, this is a permissions bump and existing users will be prompted to re-approve. Note this in the release message.
3. Confirm `statements.json` only **adds** new IDs; never repurpose an existing ID (see CLAUDE.md).
4. Confirm the storage schema is unchanged, or that `lib/storage.js` has migration code to handle the change for already-installed users.
5. Update `docs/DECISIONS.md` if the release introduces a non-obvious choice.

### Steps

1. Bump `manifest.json` `version`. Use semver:
   - **Patch** (0.1.0 → 0.1.1): bug fix, statement addition, copy edit.
   - **Minor** (0.1.0 → 0.2.0): new feature, options page change, popup change.
   - **Major** (0.1.0 → 1.0.0): permission change, schema migration, breaking behaviour.
2. Commit the version bump on its own: `git commit -am "release: vX.Y.Z"`.
3. Tag the release: `git tag vX.Y.Z`.
4. Build the upload zip:
   ```
   cd ~/humankind-boast
   rm -f boast-vX.Y.Z.zip
   zip -r boast-vX.Y.Z.zip . \
     -x ".git/*" \
     -x "*.DS_Store" \
     -x "marketing/*" \
     -x "preview/*" \
     -x "screenshots/*" \
     -x "docs/*" \
     -x "README.md" \
     -x "CLAUDE.md" \
     -x ".gitignore" \
     -x "brand/*" \
     -x "boast-v*.zip"
   ```
5. Open the [Chrome Web Store dashboard](https://chrome.google.com/webstore/devconsole), select Boast, upload the new zip.
6. If anything in `marketing/listing.md` has changed, paste it into the matching dashboard fields.
7. Submit for review.
8. Review takes 1 to 3 working days. The Store emails the result.

### Once the new version is published

- Verify in a fresh Chrome profile (not the developer's) that auto-update picks up the new version. This usually takes a few hours.
- Update `marketing/listing.md` if the user-facing copy changed.
- If the change is user-visible enough to matter, update `/boast/support` on thehumankind.co.

---

## Recovery scenarios

### Review is rejected

1. Read the email Google sends. The reason will be in plain English under "Reasons for rejection".
2. Common rejections:
   - **Vague permission justification.** Update `marketing/listing.md` with the more precise wording, paste into the dashboard's Privacy Practices tab, resubmit.
   - **Privacy policy URL not reachable.** Confirm `https://thehumankind.co/boast/privacy/` returns 200 and has actual content.
   - **Incorrect single-purpose description.** Re-paste the exact wording from `marketing/listing.md`.
3. Fix the source of the rejection. Bump the **patch** version (the rejected build is consumed even though it didn't ship).
4. Resubmit.

### A bug is reported in a published version

1. Reproduce locally via "Load unpacked".
2. Fix in source. Land on `main`.
3. Bump the patch version and follow the release procedure.
4. Existing users will pick up the fix automatically within hours of publication. There is no way to force a faster update. There is no way to roll back to a previous version on devices that have already received the broken build; the only forward is publishing the fix as a higher version number.

### A storage schema change is needed

A schema change is high-risk because installed users have data in the old shape. Procedure:

1. Add the migration to `lib/storage.js` `ensureDefaults()`. The migration must be idempotent and must not destroy data the user might still need.
2. Bump the **minor** version (or major if behaviour changes).
3. Test by manually setting the old shape into `chrome.storage.sync` from the service worker DevTools, then reloading the extension and confirming the new shape is correct and existing user data is preserved.
4. Note the migration in `docs/DECISIONS.md` with the date and the migration logic summary.
5. Release.

The previous schema version should remain readable for at least one release cycle. Removing the migration too early breaks anyone who skipped a version.

### A permission needs to be added

Adding a permission is a re-review trigger and shows existing users a "Boast wants new permissions" prompt that disables the extension until they accept.

Before doing this:
1. Confirm the permission is genuinely required and not avoidable through API redesign.
2. Update `manifest.json` permissions, `marketing/listing.md` justifications, and the dashboard's Privacy Practices tab justifications.
3. Update the user-facing FAQ at `/boast/support` so users searching for the new permission warning find an explanation.
4. Bump the **major** version.
5. Submit for review. Expect the review to take longer than usual.

### The Web Store delists Boast

Rare but possible (Google sometimes delists for vague policy reasons; appeals are slow).

1. Don't panic. Existing installs continue to function until the next auto-update cycle removes them.
2. Read the delisting email carefully. Identify the specific policy cited.
3. If the policy citation is incorrect, file an appeal through the dashboard. Appeals are handled by a different reviewer.
4. If the policy citation is valid, fix the violation in source, bump the version, and resubmit.

### The repo is lost or corrupted

The canonical home is [github.com/JPT-Human/humankind-boast](https://github.com/JPT-Human/humankind-boast) (public). Restore by cloning:

```
git clone https://github.com/JPT-Human/humankind-boast.git ~/humankind-boast
```

Branch protection on `main` blocks force-pushes and deletions, so the GitHub copy can't be silently destroyed. The Web Store-submitted zips are a secondary fallback (they contain runtime files only, not docs or source comments).

### The Web Store developer account is lost

**TODO: document where the Chrome Web Store developer account credentials live and who has the account recovery codes.** This is the single point of failure for publishing updates. Without account access, no fix can be shipped to users no matter what the source state is.

### A LinkedIn URL change breaks the redirect

LinkedIn occasionally changes URL structure. If the redirect rule stops matching:

1. Inspect the failing URL in DevTools.
2. Update `linkedin.urlFilter` in `platforms/linkedin.js`.
3. Verify the new filter matches via the service worker DevTools console:
   ```js
   chrome.declarativeNetRequest.testMatchOutcome({
     url: "https://www.linkedin.com/feed/",
     type: "main_frame",
     method: "get"
   });
   ```
4. Release as a patch version.

---

## Where things live

| Thing | Location |
| --- | --- |
| Source code | [github.com/JPT-Human/humankind-boast](https://github.com/JPT-Human/humankind-boast) (public) and `~/humankind-boast/` locally |
| Live extension | Chrome Web Store, listing managed via [Developer Dashboard](https://chrome.google.com/webstore/devconsole) |
| Marketing pages | `~/humankind-site/src/pages/boast/` deployed via Netlify to `thehumankind.co/boast/` |
| User settings | On each user's device under `chrome.storage.sync`. **Never** on any Human Kind server. |
| Logs | Chrome service worker DevTools console, viewable per-device only. There is no centralised logging. |
| Submitted zips | The most recent uploaded zip is in the Developer Dashboard under Boast → Package. **TODO: keep tagged release zips in the local repo too?** |

---

## Backup and data loss

**User data:** Lives only on user devices via `chrome.storage.sync`. Synced through the user's Google account. Human Kind has zero copies and zero ability to restore. This is by design and is the privacy promise.

**Source code:** Public on GitHub at JPT-Human/humankind-boast, with branch protection blocking force-push and deletion. Local clone at `~/humankind-boast/` is the working copy. Time Machine on the local machine adds a third layer.

**Listing assets (icons, screenshots, descriptions):** Source of truth is this repo. Re-uploaded to the Store dashboard on each version release.

**Web Store account:** Single point of failure. See "The Web Store developer account is lost" above.

---

## Monitoring

There is no app-level monitoring (no telemetry, by design). What can be watched:

- **Chrome Web Store dashboard**, item statistics: install count, weekly active users, ratings, reviews. Check at least weekly while the extension is new.
- **User reports** via `johnpaul@thehumankind.co` (the support contact).
- **Reviews** on the Store listing. Negative reviews citing specific bugs are usually the first signal that something has broken on a Chrome update.

**TODO: decide whether to set a calendar reminder for weekly dashboard checks, or whether ad-hoc is fine for a side product.**
