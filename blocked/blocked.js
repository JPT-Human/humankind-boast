import { linkedin } from "../platforms/linkedin.js";
import { getSettings } from "../lib/storage.js";

const KEY_LAST_SHOWN = "boast_last_shown_id";
const FALLBACK_STATEMENT = "Closing this tab and doing the work is the post.";

async function loadStatements() {
  const url = chrome.runtime.getURL(linkedin.statementsUrl);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load statements: ${res.status}`);
  return res.json();
}

function buildPool(shipped, settings) {
  const enabledIds = new Set(settings.library.enabledIds ?? []);
  const enabledShipped = shipped.filter((s) => enabledIds.has(s.id));
  const custom = settings.customStatements ?? [];
  const pool = [...enabledShipped, ...custom];
  return pool.length > 0 ? pool : shipped; // never strand the user
}

async function pickStatement(pool) {
  const { [KEY_LAST_SHOWN]: lastId } = await chrome.storage.local.get(KEY_LAST_SHOWN);
  const choices = pool.length > 1 && lastId ? pool.filter((s) => s.id !== lastId) : pool;
  const choice = choices[Math.floor(Math.random() * choices.length)];
  await chrome.storage.local.set({ [KEY_LAST_SHOWN]: choice.id });
  return choice;
}

async function renderStatement() {
  const [shipped, settings] = await Promise.all([loadStatements(), getSettings()]);
  const pool = buildPool(shipped, settings);
  const chosen = await pickStatement(pool);
  document.getElementById("statement").textContent = chosen.text;
  document.getElementById("tagline").textContent = linkedin.attributionTagline;
  document.title = `Boast — ${chosen.text}`;
  return settings;
}

function setupOverride(settings) {
  if (!settings.override?.enabled) return;
  const overrideEl = document.getElementById("override");
  const btn = document.getElementById("override-btn");
  const seconds = settings.override.coolOffSeconds ?? 30;

  setTimeout(() => {
    overrideEl.hidden = false;
  }, seconds * 1000);

  btn.addEventListener("click", async () => {
    btn.disabled = true;
    btn.textContent = "Letting you through";
    try {
      const response = await chrome.runtime.sendMessage({ action: "override" });
      if (!response?.ok) throw new Error(response?.error || "Override failed");
      window.location.replace("https://www.linkedin.com/");
    } catch (err) {
      console.error(err);
      btn.disabled = false;
      btn.textContent = "Let me through anyway";
    }
  });
}

renderStatement()
  .then((settings) => setupOverride(settings))
  .catch((err) => {
    console.error("Boast: failed to render override page", err);
    document.getElementById("statement").textContent = FALLBACK_STATEMENT;
    document.getElementById("tagline").textContent = linkedin.attributionTagline;
  });
