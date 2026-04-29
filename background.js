// Boast — service worker
// Schedule-driven LinkedIn block, with a temporary override flow.

import { linkedin } from "./platforms/linkedin.js";
import { isBlocking, nextTransition } from "./lib/schedule.js";
import { ensureDefaults, getSettings, STORAGE_KEY } from "./lib/storage.js";

const REDIRECT_RULE_ID = 1;
const ALARM_TRANSITION = "boast-transition";
const ALARM_REBLOCK = "boast-reblock";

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

async function updateBadge(blocking) {
  try {
    await chrome.action.setBadgeText({ text: blocking ? "•" : "" });
    await chrome.action.setBadgeBackgroundColor({ color: "#000000" });
    if (chrome.action.setBadgeTextColor) {
      await chrome.action.setBadgeTextColor({ color: "#FFFFFF" });
    }
    await chrome.action.setTitle({
      title: blocking ? "Boast — LinkedIn is blocked" : "Boast — LinkedIn is open",
    });
  } catch (err) {
    // setBadgeTextColor not supported in all Chrome versions; ignore.
    console.warn("Boast: badge update partial", err);
  }
}

async function reconcile() {
  const settings = await getSettings();
  // If a re-block alarm is queued (override active), do not re-apply yet.
  const reblockAlarm = await chrome.alarms.get(ALARM_REBLOCK);
  const overrideActive = !!reblockAlarm;

  const shouldBlock = isBlocking(settings.schedule) && !overrideActive;

  if (shouldBlock) await applyBlock();
  else await clearBlock();

  await updateBadge(shouldBlock);

  await chrome.alarms.clear(ALARM_TRANSITION);
  const next = nextTransition(settings.schedule);
  if (next) {
    await chrome.alarms.create(ALARM_TRANSITION, { when: next.at.getTime() });
  }
}

async function handleOverride() {
  const settings = await getSettings();
  if (!settings.override.enabled) {
    throw new Error("Override is disabled");
  }
  const minutes = settings.override.unblockMinutes ?? 10;
  await clearBlock();
  await chrome.alarms.clear(ALARM_REBLOCK);
  await chrome.alarms.create(ALARM_REBLOCK, { when: Date.now() + minutes * 60 * 1000 });
  await updateBadge(false);
}

chrome.runtime.onInstalled.addListener(async () => {
  await ensureDefaults();
  await reconcile();
});

chrome.runtime.onStartup.addListener(reconcile);

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_TRANSITION || alarm.name === ALARM_REBLOCK) {
    reconcile();
  }
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && changes[STORAGE_KEY]) reconcile();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.action === "override") {
    handleOverride()
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }));
    return true; // keep the channel open for the async response
  }
  if (message?.action === "status") {
    getSettings().then((settings) => {
      const blocking = isBlocking(settings.schedule);
      sendResponse({ ok: true, blocking, schedule: settings.schedule });
    });
    return true;
  }
});

self.boast = { reconcile, applyBlock, clearBlock, handleOverride };
