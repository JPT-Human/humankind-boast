// Storage wrapper. Single key in chrome.storage.sync holds the full settings
// object; callers get a hydrated object (defaults merged on every read) so
// missing fields never break the consumer.

import { linkedin } from "../platforms/linkedin.js";

export const STORAGE_KEY = "boastSettings";

export const DEFAULT_SCHEDULE = [
  { days: ["mon", "tue", "wed", "thu", "fri"], start: "09:00", end: "12:00" },
  { days: ["mon", "tue", "wed", "thu", "fri"], start: "13:00", end: "17:00" },
];

export const DEFAULT_OVERRIDE = {
  enabled: true,
  coolOffSeconds: 30,
  unblockMinutes: 10,
};

async function loadShippedStatementIds() {
  const url = chrome.runtime.getURL(linkedin.statementsUrl);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load statements: ${res.status}`);
  const statements = await res.json();
  return statements.map((s) => s.id);
}

export async function getSettings() {
  const { [STORAGE_KEY]: stored } = await chrome.storage.sync.get(STORAGE_KEY);
  const merged = {
    schedule: stored?.schedule ?? DEFAULT_SCHEDULE,
    library: { enabledIds: stored?.library?.enabledIds ?? null },
    customStatements: stored?.customStatements ?? [],
    override: { ...DEFAULT_OVERRIDE, ...(stored?.override ?? {}) },
  };
  return merged;
}

export async function setSettings(settings) {
  await chrome.storage.sync.set({ [STORAGE_KEY]: settings });
}

export async function patchSettings(patch) {
  const current = await getSettings();
  const next = { ...current, ...patch };
  await setSettings(next);
  return next;
}

// On first install, materialise the full enabledIds list from statements.json
// so disabling later only has to remove ids, not invert a fragile default.
export async function ensureDefaults() {
  const { [STORAGE_KEY]: stored } = await chrome.storage.sync.get(STORAGE_KEY);
  if (stored && stored.library?.enabledIds) return;

  const enabledIds = await loadShippedStatementIds();
  const seed = {
    schedule: stored?.schedule ?? DEFAULT_SCHEDULE,
    library: { enabledIds },
    customStatements: stored?.customStatements ?? [],
    override: { ...DEFAULT_OVERRIDE, ...(stored?.override ?? {}) },
  };
  await setSettings(seed);
}
