import { attachHold } from "./lib/hold.js";

const params = new URLSearchParams(location.search);
const site = params.get("site") || "";

const siteChip = document.getElementById("siteChip");
const timerWrap = document.getElementById("timerWrap");
const sessionWrap = document.getElementById("sessionWrap");
const timerVal = document.getElementById("timerVal");
const backBtn = document.getElementById("backBtn");
const allowBtn = document.getElementById("allowBtn");

siteChip.textContent = site || "this site";

function fmt(ms) {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

async function renderTimer() {
  const status = await chrome.runtime.sendMessage({ type: "getStatus" });
  if (!status || !status.active) {
    // Focus ended — nothing is blocked anymore; go where they wanted.
    if (site) location.replace("https://" + site);
    return;
  }
  if (status.mode === "session") {
    sessionWrap.hidden = false;
    timerWrap.hidden = true;
  } else if (status.mode === "timed") {
    timerWrap.hidden = false;
    sessionWrap.hidden = true;
    const tick = () => {
      const left = status.endTime - Date.now();
      if (left <= 0) {
        if (site) location.replace("https://" + site);
        return;
      }
      timerVal.textContent = fmt(left);
    };
    tick();
    setInterval(tick, 1000);
  }
}

backBtn.addEventListener("click", () => {
  history.length > 1 ? history.back() : window.close();
});

// Hold to allow — unblocks this domain in THIS TAB ONLY (not the whole
// session). We resolve our own tab id here (sender.tab is unreliable for a
// page opened via a DNR redirect) and let the background add the rule and
// navigate the tab once it's committed.
attachHold(allowBtn, async () => {
  if (!site) return;
  allowBtn.disabled = true;
  const tab = await chrome.tabs.getCurrent();
  const res = await chrome.runtime.sendMessage({
    type: "allowTab",
    domain: site,
    tabId: tab?.id,
  });
  // If the background couldn't navigate for us, fall back to navigating here.
  if (!res || !res.ok) {
    location.replace("https://" + site);
  }
});

renderTimer();
