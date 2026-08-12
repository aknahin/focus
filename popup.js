import { getSettings } from "./lib/state.js";
import { attachHold } from "./lib/hold.js";

const els = {
  hero: document.getElementById("hero"),
  power: document.getElementById("powerBtn"),
  status: document.getElementById("statusText"),
  sub: document.getElementById("subText"),
  durations: document.getElementById("durations"),
  endBtn: document.getElementById("endBtn"),
  blockedCount: document.getElementById("blockedCount"),
  settingsBtn: document.getElementById("settingsBtn"),
  manageBtn: document.getElementById("manageBtn"),
  customChip: document.getElementById("customChip"),
};

let countdownTimer = null;

function send(msg) {
  return chrome.runtime.sendMessage(msg);
}

function fmt(ms) {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function renderCountdown(endTime) {
  const left = endTime - Date.now();
  if (left <= 0) {
    refresh();
    return;
  }
  els.sub.textContent = `${fmt(left)} left`;
}

async function render(status) {
  clearInterval(countdownTimer);
  countdownTimer = null;

  if (status.active) {
    els.hero.classList.add("active");
    els.durations.classList.add("hidden");
    els.endBtn.classList.remove("hidden");
    els.status.textContent = "Focus is ON";
    if (status.mode === "session") {
      els.sub.textContent = "Until you close the browser";
    } else {
      renderCountdown(status.endTime);
      countdownTimer = setInterval(() => renderCountdown(status.endTime), 1000);
    }
  } else {
    els.hero.classList.remove("active");
    els.durations.classList.remove("hidden");
    els.endBtn.classList.add("hidden");
    els.status.textContent = "Focus is OFF";
    els.sub.textContent = "You're free to browse";
  }
}

async function renderBlockedCount() {
  const { blocklist, categories } = await getSettings();
  const n = blocklist.filter(
    (s) => s.enabled && categories[s.category] !== false
  ).length;
  els.blockedCount.textContent = `${n} site${n === 1 ? "" : "s"} blocked`;
}

async function refresh() {
  const status = await send({ type: "getStatus" });
  await render(status);
}

async function start(mode, minutes) {
  const status = await send({ type: "enableFocus", mode, minutes });
  await render(status);
}

// --- events ---------------------------------------------------------------
els.durations.querySelectorAll("[data-min]").forEach((btn) => {
  btn.addEventListener("click", () => start("timed", Number(btn.dataset.min)));
});
els.durations.querySelectorAll("[data-mode='session']").forEach((btn) => {
  btn.addEventListener("click", () => start("session"));
});

els.customChip.addEventListener("click", () => {
  const input = prompt("Focus for how many minutes?", "45");
  const minutes = Number(input);
  if (minutes > 0) start("timed", minutes);
});

els.power.addEventListener("click", async () => {
  const status = await send({ type: "getStatus" });
  if (status.active) {
    // While active, ending requires a deliberate hold on the button below —
    // a stray click shouldn't drop you out of Focus. Nudge toward it.
    els.endBtn.classList.add("nudge");
    setTimeout(() => els.endBtn.classList.remove("nudge"), 500);
  } else {
    // Default quick-start when tapping the power button while off: 25 min.
    await start("timed", 25);
  }
});

// End the session with a press-and-hold, so it can't happen by accident.
attachHold(els.endBtn, async () => {
  await render(await send({ type: "disableFocus" }));
});

function openOptions() {
  chrome.runtime.openOptionsPage();
}
els.settingsBtn.addEventListener("click", openOptions);
els.manageBtn.addEventListener("click", openOptions);

refresh();
renderBlockedCount();
