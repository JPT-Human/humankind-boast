import { getSettings } from "../lib/storage.js";
import { describeStatus } from "../lib/schedule.js";

async function init() {
  const settings = await getSettings();
  document.getElementById("status").textContent = describeStatus(settings.schedule);

  document.getElementById("settings-link").addEventListener("click", (e) => {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
    window.close();
  });
}

init().catch((err) => {
  console.error("Boast popup:", err);
  document.getElementById("status").textContent = "Boast";
});
