// Time-window helpers for the weekly block schedule.
// Schedule shape: array of { days: ["mon","tue",...], start: "HH:MM", end: "HH:MM" }
// Windows are interpreted in the user's local timezone (Date.getDay/Hours).
// Windows that cross midnight (end <= start) are treated as same-day truncated;
// the v1 options UI does not allow them.

const DAY_CODES = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
const DAY_NAMES = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

function timeToMinutes(t) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

function minutesToTime(m) {
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

function nowMinuteOfDay(date) {
  return date.getHours() * 60 + date.getMinutes();
}

export function isBlocking(schedule, now = new Date()) {
  if (!Array.isArray(schedule) || schedule.length === 0) return false;
  const day = now.getDay();
  const minute = nowMinuteOfDay(now);

  for (const window of schedule) {
    if (!window.days?.some((d) => DAY_CODES[d] === day)) continue;
    const start = timeToMinutes(window.start);
    const end = timeToMinutes(window.end);
    if (end <= start) continue;
    if (minute >= start && minute < end) return true;
  }
  return false;
}

// Returns the next moment the blocking state flips, looking up to 7 days ahead.
// Iterates minute-by-minute in JS Date space (cheap; bounded; never wrong on DST).
// Returns null if the schedule never produces a transition in the next week.
export function nextTransition(schedule, now = new Date()) {
  if (!Array.isArray(schedule) || schedule.length === 0) return null;
  const startState = isBlocking(schedule, now);
  const horizon = 7 * 24 * 60;
  for (let i = 1; i <= horizon; i++) {
    const t = new Date(now.getTime() + i * 60 * 1000);
    if (isBlocking(schedule, t) !== startState) {
      return { at: t, becomesBlocking: !startState };
    }
  }
  return null;
}

// Human-readable "Blocked until 17:00" / "Free until 09:00 tomorrow" used by
// the popup. Locale-respecting via toLocaleTimeString.
export function describeStatus(schedule, now = new Date()) {
  const blocking = isBlocking(schedule, now);
  const next = nextTransition(schedule, now);
  if (!next) {
    return blocking ? "Blocked indefinitely" : "No block windows scheduled";
  }
  const sameDay = next.at.toDateString() === now.toDateString();
  const time = next.at.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
  if (blocking) {
    return sameDay ? `Blocked until ${time}` : `Blocked until ${time} ${dayLabel(next.at, now)}`;
  }
  return sameDay ? `Free until ${time}` : `Free until ${time} ${dayLabel(next.at, now)}`;
}

function dayLabel(target, now) {
  const oneDay = 24 * 60 * 60 * 1000;
  const a = new Date(now);
  a.setHours(0, 0, 0, 0);
  const b = new Date(target);
  b.setHours(0, 0, 0, 0);
  const diffDays = Math.round((b - a) / oneDay);
  if (diffDays === 1) return "tomorrow";
  return DAY_NAMES[target.getDay()].replace(/^\w/, (c) => c.toUpperCase());
}

export const _internals = { timeToMinutes, minutesToTime, DAY_CODES, DAY_NAMES };
