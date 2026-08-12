// Shared state helpers for Focus.
//
// Durable settings live in chrome.storage.local:
//   blocklist   : [{ domain, category, enabled }]
//   categories  : { social: bool, adult: bool }
//   timedFocus  : { active: bool, endTime: number(ms) }
//
// Session-only state lives in chrome.storage.session (wiped on browser close):
//   sessionFocus    : bool          -> "until browser closes" mode
//   temporaryAllows : string[]      -> domains allowed for the current session

import { defaultBlocklist, defaultCategories } from "./defaults.js";

export const KEYS = {
  blocklist: "blocklist",
  categories: "categories",
  timedFocus: "timedFocus",
  sessionFocus: "sessionFocus",
  temporaryAllows: "temporaryAllows",
};

export async function getSettings() {
  const local = await chrome.storage.local.get([
    KEYS.blocklist,
    KEYS.categories,
    KEYS.timedFocus,
  ]);
  return {
    blocklist: local[KEYS.blocklist] ?? defaultBlocklist(),
    categories: local[KEYS.categories] ?? defaultCategories(),
    timedFocus: local[KEYS.timedFocus] ?? { active: false, endTime: 0 },
  };
}

export async function getSessionState() {
  const session = await chrome.storage.session.get([
    KEYS.sessionFocus,
    KEYS.temporaryAllows,
  ]);
  return {
    sessionFocus: session[KEYS.sessionFocus] ?? false,
    temporaryAllows: session[KEYS.temporaryAllows] ?? [],
  };
}

// Focus status resolved from both storage areas.
// mode: "off" | "session" | "timed"
export async function getStatus() {
  const { timedFocus } = await getSettings();
  const { sessionFocus } = await getSessionState();
  const now = Date.now();

  if (sessionFocus) {
    return { active: true, mode: "session", endTime: 0 };
  }
  if (timedFocus.active && timedFocus.endTime > now) {
    return { active: true, mode: "timed", endTime: timedFocus.endTime };
  }
  return { active: false, mode: "off", endTime: 0 };
}

export async function setBlocklist(blocklist) {
  await chrome.storage.local.set({ [KEYS.blocklist]: blocklist });
}

export async function setCategories(categories) {
  await chrome.storage.local.set({ [KEYS.categories]: categories });
}

export async function setTemporaryAllows(list) {
  await chrome.storage.session.set({ [KEYS.temporaryAllows]: list });
}

// Normalize any user input (URL or bare host) down to a registrable-ish host.
export function normalizeDomain(input) {
  if (!input) return "";
  let s = String(input).trim().toLowerCase();
  s = s.replace(/^[a-z]+:\/\//, ""); // strip scheme
  s = s.replace(/^www\./, ""); // strip leading www.
  s = s.split("/")[0]; // drop path
  s = s.split("?")[0];
  s = s.split(":")[0]; // drop port
  return s;
}
