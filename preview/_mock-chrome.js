// Preview-only chrome.* shim. Lets the real options/popup/blocked scripts
// render with hardcoded settings outside the extension context, so we can
// take screenshots from a normal browser.
(function () {
  const settings = {
    schedule: [
      { days: ["mon", "tue", "wed", "thu", "fri"], start: "09:00", end: "12:00" },
      { days: ["mon", "tue", "wed", "thu", "fri"], start: "13:00", end: "17:00" },
    ],
    library: {
      enabledIds: [
        "ln-001","ln-002","ln-003","ln-004","ln-005","ln-006","ln-007","ln-008",
        "ln-009","ln-010","ln-011","ln-012","ln-013","ln-014","ln-015","ln-016",
        "ln-017","ln-018","ln-019","ln-020","ln-021","ln-022","ln-023","ln-024",
      ],
    },
    customStatements: [
      { id: "user-1", text: "The brief said by Friday." },
    ],
    override: { enabled: true, coolOffSeconds: 30, unblockMinutes: 10 },
  };

  const sync = {
    _data: { boastSettings: settings },
    get(key) {
      if (typeof key === "string") return Promise.resolve({ [key]: this._data[key] });
      return Promise.resolve({ ...this._data });
    },
    set(obj) { Object.assign(this._data, obj); return Promise.resolve(); },
  };

  const local = {
    _data: {},
    get(k) { return Promise.resolve({ [k]: this._data[k] }); },
    set(o) { Object.assign(this._data, o); return Promise.resolve(); },
  };

  window.chrome = {
    runtime: {
      getURL(path) { return path.startsWith("/") ? path : "/" + path; },
      openOptionsPage() {},
      sendMessage(_msg) { return Promise.resolve({ ok: true }); },
    },
    storage: {
      sync,
      local,
      onChanged: { addListener() {} },
    },
  };
})();
