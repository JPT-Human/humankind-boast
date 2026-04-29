import { getSettings, setSettings } from "../lib/storage.js";
import { linkedin } from "../platforms/linkedin.js";

const DAYS = [
  { code: "mon", label: "Mon" },
  { code: "tue", label: "Tue" },
  { code: "wed", label: "Wed" },
  { code: "thu", label: "Thu" },
  { code: "fri", label: "Fri" },
  { code: "sat", label: "Sat" },
  { code: "sun", label: "Sun" },
];

let state = null;
let shippedStatements = [];
let saveTimer = null;

async function init() {
  state = await getSettings();
  if (!state.library.enabledIds) state.library.enabledIds = [];
  const res = await fetch(chrome.runtime.getURL(linkedin.statementsUrl));
  if (!res.ok) throw new Error(`Failed to load statements: ${res.status}`);
  shippedStatements = await res.json();
  render();
}

function save() {
  return setSettings(state);
}

function debouncedSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => save(), 300);
}

function render() {
  renderSchedule();
  renderLibrary();
  renderCustom();
}

// ─── Schedule ───────────────────────────────────────────────
function renderSchedule() {
  const container = document.getElementById("schedule");
  container.replaceChildren();
  state.schedule.forEach((window, i) => container.appendChild(renderWindow(window, i)));

  const add = document.createElement("button");
  add.className = "btn-add";
  add.textContent = "+ Add window";
  add.addEventListener("click", () => {
    state.schedule.push({ days: ["mon", "tue", "wed", "thu", "fri"], start: "09:00", end: "12:00" });
    render();
    save();
  });
  container.appendChild(add);
}

function renderWindow(window, index) {
  const row = document.createElement("div");
  row.className = "window-row";

  const days = document.createElement("div");
  days.className = "days";
  DAYS.forEach((d) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip" + (window.days.includes(d.code) ? " is-active" : "");
    chip.textContent = d.label;
    chip.setAttribute("aria-pressed", window.days.includes(d.code) ? "true" : "false");
    chip.addEventListener("click", () => {
      const has = window.days.includes(d.code);
      window.days = has ? window.days.filter((x) => x !== d.code) : [...window.days, d.code];
      render();
      save();
    });
    days.appendChild(chip);
  });
  row.appendChild(days);

  const times = document.createElement("div");
  times.className = "times";
  const startInput = document.createElement("input");
  startInput.type = "time";
  startInput.value = window.start;
  startInput.setAttribute("aria-label", "Start time");
  startInput.addEventListener("change", (e) => {
    window.start = e.target.value;
    save();
  });
  const to = document.createElement("span");
  to.className = "to";
  to.textContent = "to";
  const endInput = document.createElement("input");
  endInput.type = "time";
  endInput.value = window.end;
  endInput.setAttribute("aria-label", "End time");
  endInput.addEventListener("change", (e) => {
    window.end = e.target.value;
    save();
  });
  times.append(startInput, to, endInput);
  row.appendChild(times);

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "btn-remove";
  remove.textContent = "Remove";
  remove.setAttribute("aria-label", "Remove this window");
  remove.addEventListener("click", () => {
    state.schedule.splice(index, 1);
    render();
    save();
  });
  row.appendChild(remove);

  return row;
}

// ─── Library ────────────────────────────────────────────────
function renderLibrary() {
  const container = document.getElementById("library");
  container.replaceChildren();

  shippedStatements.forEach((s) => {
    const row = document.createElement("label");
    row.className = "library-row";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = state.library.enabledIds.includes(s.id);
    checkbox.addEventListener("change", (e) => {
      if (e.target.checked) {
        if (!state.library.enabledIds.includes(s.id)) state.library.enabledIds.push(s.id);
      } else {
        state.library.enabledIds = state.library.enabledIds.filter((x) => x !== s.id);
      }
      save();
      // re-render this row's strikethrough state via :has — no DOM rewrite needed
    });

    const text = document.createElement("span");
    text.className = "text";
    text.textContent = s.text;

    row.append(checkbox, text);
    container.appendChild(row);
  });
}

// ─── Custom statements ──────────────────────────────────────
function renderCustom() {
  const container = document.getElementById("custom");
  container.replaceChildren();

  state.customStatements.forEach((c, i) => {
    const row = document.createElement("div");
    row.className = "custom-row";

    const ta = document.createElement("textarea");
    ta.value = c.text;
    ta.rows = 1;
    ta.setAttribute("aria-label", "Custom statement");
    ta.addEventListener("input", (e) => {
      c.text = e.target.value;
      debouncedSave();
    });

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "btn-remove";
    remove.textContent = "Remove";
    remove.addEventListener("click", () => {
      state.customStatements.splice(i, 1);
      render();
      save();
    });

    row.append(ta, remove);
    container.appendChild(row);
  });

  const addRow = document.createElement("div");
  addRow.className = "custom-add";
  const newInput = document.createElement("textarea");
  newInput.placeholder = "Write your own line";
  newInput.rows = 1;
  newInput.setAttribute("aria-label", "New custom statement");

  const addBtn = document.createElement("button");
  addBtn.type = "button";
  addBtn.className = "btn-add";
  addBtn.textContent = "Add";
  addBtn.disabled = true;

  newInput.addEventListener("input", () => {
    addBtn.disabled = newInput.value.trim().length === 0;
  });

  const submit = () => {
    const text = newInput.value.trim();
    if (!text) return;
    state.customStatements.push({ id: `user-${Date.now()}`, text });
    newInput.value = "";
    render();
    save();
  };
  addBtn.addEventListener("click", submit);
  newInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      submit();
    }
  });

  addRow.append(newInput, addBtn);
  container.appendChild(addRow);
}

// React to settings changes from elsewhere (e.g. another tab editing them).
chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area !== "sync") return;
  state = await getSettings();
  if (!state.library.enabledIds) state.library.enabledIds = [];
  render();
});

init().catch((err) => console.error("Boast options:", err));
