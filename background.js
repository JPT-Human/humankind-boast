// Boast — service worker
// Step 1: hardcoded block. Schedule logic lands in step 3.

const REDIRECT_RULE_ID = 1;

function buildRedirectRule() {
  return {
    id: REDIRECT_RULE_ID,
    priority: 1,
    action: {
      type: "redirect",
      redirect: { extensionPath: "/blocked/blocked.html" },
    },
    condition: {
      urlFilter: "||linkedin.com/",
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

chrome.runtime.onInstalled.addListener(() => {
  applyBlock();
});

chrome.runtime.onStartup.addListener(() => {
  applyBlock();
});

// Exposed for manual testing in the service-worker devtools console.
self.boast = { applyBlock, clearBlock };
