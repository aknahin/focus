// Focus — background service worker.
// Owns the Focus state machine, declarativeNetRequest rules, and timers.

import {
  KEYS,
  getSettings,
  getSessionState,
  getStatus,
} from "./lib/state.js";

const ALARM_FOCUS_END = "focusEnd";
const BLOCKED_PAGE = "blocked.html";

// ---------------------------------------------------------------------------
// Rule synchronization
// ---------------------------------------------------------------------------

// Returns the list of domains that should be blocked right now, or [] if Focus
// is inactive.
async function activeBlockedDomains() {
  const status = await getStatus();
  if (!status.active) return [];

  const { blocklist, categories } = await getSettings();
  const { temporaryAllows } = await getSessionState();
  const allowed = new Set(temporaryAllows);

  return blocklist
    .filter((site) => site.enabled)
    .filter((site) => categories[site.category] !== false)
    .map((site) => site.domain)
    .filter((domain) => !allowed.has(domain));
}

function buildRule(id, domain) {
  return {
    id,
    priority: 1,
    action: {
      type: "redirect",
      redirect: {
        extensionPath: `/${BLOCKED_PAGE}?site=${encodeURIComponent(domain)}`,
      },
    },
    condition: {
      urlFilter: `||${domain}^`,
      resourceTypes: ["main_frame"],
    },
  };
}

// Rebuild the full dynamic rule set from current state. Idempotent.
async function syncRules() {
  const domains = await activeBlockedDomains();

  const existing = await chrome.declarativeNetRequest.getDynamicRules();
  const removeRuleIds = existing.map((r) => r.id);

  const addRules = domains.map((domain, i) => buildRule(i + 1, domain));

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds,
    addRules,
  });

  await updateBadge();
}

async function updateBadge() {
  const status = await getStatus();
  try {
    if (status.active) {
      await chrome.action.setBadgeText({ text: "ON" });
      await chrome.action.setBadgeBackgroundColor({ color: "#14b8a6" });
    } else {
      await chrome.action.setBadgeText({ text: "" });
    }
  } catch (_) {
    // action badge APIs can be unavailable very early in startup; ignore.
  }
}

// ---------------------------------------------------------------------------
// Focus state transitions
// ---------------------------------------------------------------------------

async function enableFocus({ mode, minutes }) {
  if (mode === "session") {
    await chrome.storage.session.set({ [KEYS.sessionFocus]: true });
    await chrome.storage.local.set({
      [KEYS.timedFocus]: { active: false, endTime: 0 },
    });
    await chrome.alarms.clear(ALARM_FOCUS_END);
  } else if (mode === "timed") {
    const endTime = Date.now() + Math.max(1, Number(minutes) || 0) * 60_000;
    await chrome.storage.session.set({ [KEYS.sessionFocus]: false });
    await chrome.storage.local.set({
      [KEYS.timedFocus]: { active: true, endTime },
    });
    await chrome.alarms.create(ALARM_FOCUS_END, { when: endTime });
  }
  await syncRules();
  return getStatus();
}

async function disableFocus() {
  await chrome.storage.session.set({ [KEYS.sessionFocus]: false });
  await chrome.storage.local.set({
    [KEYS.timedFocus]: { active: false, endTime: 0 },
  });
  // Allowlist is per-session; clear it so the next session starts clean.
  await chrome.storage.session.set({ [KEYS.temporaryAllows]: [] });
  await chrome.alarms.clear(ALARM_FOCUS_END);
  await syncRules();
  return getStatus();
}

// ---------------------------------------------------------------------------
// Event wiring
// ---------------------------------------------------------------------------

chrome.runtime.onInstalled.addListener(() => syncRules());
chrome.runtime.onStartup.addListener(() => syncRules());

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_FOCUS_END) {
    disableFocus();
  }
});

// Re-sync whenever settings or the session allowlist change, so edits made in
// the options page or blocked page take effect immediately.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && (changes[KEYS.blocklist] || changes[KEYS.categories])) {
    syncRules();
  }
  if (area === "session" && changes[KEYS.temporaryAllows]) {
    syncRules();
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    switch (msg?.type) {
      case "getStatus":
        sendResponse(await getStatus());
        break;
      case "enableFocus":
        sendResponse(await enableFocus(msg));
        break;
      case "disableFocus":
        sendResponse(await disableFocus());
        break;
      case "syncRules":
        await syncRules();
        sendResponse({ ok: true });
        break;
      default:
        sendResponse({ error: "unknown message" });
    }
  })();
  return true; // keep the message channel open for the async response
});
