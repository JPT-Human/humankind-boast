import { linkedin } from "../platforms/linkedin.js";

const KEY_LAST_SHOWN = "boast_last_shown_id";

async function loadStatements() {
  const url = chrome.runtime.getURL(linkedin.statementsUrl);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load statements: ${res.status}`);
  return res.json();
}

async function pickStatement(all) {
  const { [KEY_LAST_SHOWN]: lastId } = await chrome.storage.local.get(KEY_LAST_SHOWN);
  const pool = all.length > 1 && lastId ? all.filter((s) => s.id !== lastId) : all;
  const choice = pool[Math.floor(Math.random() * pool.length)];
  await chrome.storage.local.set({ [KEY_LAST_SHOWN]: choice.id });
  return choice;
}

async function render() {
  const all = await loadStatements();
  const chosen = await pickStatement(all);
  document.getElementById("statement").textContent = chosen.text;
  document.getElementById("tagline").textContent = linkedin.attributionTagline;
  document.title = `Boast — ${chosen.text}`;
}

render().catch((err) => {
  console.error("Boast: failed to render override page", err);
  document.getElementById("statement").textContent =
    "Closing this tab and doing the work is the post.";
  document.getElementById("tagline").textContent = linkedin.attributionTagline;
});
