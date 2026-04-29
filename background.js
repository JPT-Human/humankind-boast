// Boast — service worker
// Schedule-driven LinkedIn block. The redirect rule is added when entering a
// block window and removed when leaving one. Alarms wake the worker at each
// transition; the storage-change listener keeps it in sync if the user edits
// their schedule.

import { linkedin } from "./platforms/linkedin.js";
import { isBlocking, nextTransition } from "./lib/schedule.js";
import { ensureDefaults, getSettings, STORAGE_KEY } from "./lib/storage.js";

const REDIRECT_RULE_ID = 1;
const ALARM_TRANSITION = "boast-transition";

function buildRedirectRule() {
  return {
    id: REDIRECT_RULE_ID,
    priority: 1,
    action: {
      type: "redirect",
      redirect: { extensionPath: "/blocked/blocked.html" },
    },
    condition: {
      urlFilter: linkedin.urlFilter,
      resourceTypes: ["main_frame"],
    },
  };
}

async function applyBlock() {
  await chrome.declarativeNetRequest.updateDynamicRules({
    addRules: [buildRedirectRule()],
    removeRuleIds: [REDIRECT_RULE_ID],
  });
}

async function clearBlock() {
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [REDIRECT_RULE_ID],
  });
}

async function reconcile() {
  const settings = await getSettings();
  const blocking = isBlocking(settings.schedule);

  if (blocking) {
    await applyBlock();
  } else {
    await clearBlock();
  }

  await chrome.alarms.clear(ALARM_TRANSITION);
  const next = nextTransition(settings.schedule);
  if (next) {
    await chrome.alarms.create(ALARM_TRANSITION, { when: next.at.getTime() });
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  await ensureDefaults();
  await reconcile();
});

chrome.runtime.onStartup.addListener(reconcile);

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_TRANSITION) reconcile();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && changes[STORAGE_KEY]) reconcile();
});

// Exposed for manual testing in the service-worker devtools console.
self.boast = { reconcile, applyBlock, clearBlock };
