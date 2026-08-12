<div align="center">

<img src="icons/icon128.png" width="96" height="96" alt="Focus logo" />

# Focus

### A calm Chrome extension that blocks distractions so you can do your best work.

Turn on **Focus mode** and social media & adult sites melt away — for a set amount of
time, or until you close the browser. Everything else stays exactly where you left it.

<br />

![Manifest](https://img.shields.io/badge/Manifest-V3-2dd4bf?style=flat-square)
![Chrome](https://img.shields.io/badge/Chrome-Extension-6366f1?style=flat-square&logo=googlechrome&logoColor=white)
![No build step](https://img.shields.io/badge/Build-none-14b8a6?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-a2adcb?style=flat-square)

</div>

---

## ✨ Highlights

- 🎯 **One-tap Focus mode** — a glowing control center in your toolbar. On means blocked, off means free.
- ⏱️ **Focus your way** — start a **25 min** or **1 hour** sprint, pick a **custom** duration, or run **until you close the browser**.
- 🧘 **A gentle wall, not a brick one** — blocked sites redirect to a calm *"Stay Focused"* page with a live countdown, not a scary error.
- ✅ **Temporary allow** — need one blocked site right now? Tick the checkmark and it's allowed for the rest of the session only.
- 🗂️ **Your list, your rules** — add or remove any site, organized into **Social Media** and **Adult** categories you can toggle as a group.
- 🔒 **100% local & private** — no accounts, no servers, no tracking. Your list lives in your browser.
- 🚫 **YouTube is never blocked** by default.

---

## 📸 A look inside

| Control Center | Stay Focused | Settings |
| :---: | :---: | :---: |
| The toolbar popup — toggle Focus, pick a duration, see what's blocked. | Where blocked sites land, with a live countdown. | Manage your blocklist, categories, and temporary allows. |

> The interface uses a calm deep-indigo → teal dark theme with a bullseye "Focus" mark,
> rounded cards, and a glowing power button that pulses while a session is active.

---

## 🚀 Install (Load unpacked)

Focus isn't on the Chrome Web Store yet — load it directly in about a minute:

```bash
git clone https://github.com/aknahin/focus.git
```

1. Open **`chrome://extensions`** in Chrome (or any Chromium browser — Edge, Brave, Arc…).
2. Toggle on **Developer mode** (top-right).
3. Click **Load unpacked** and select the cloned **`focus`** folder.
4. Pin the 🎯 **Focus** icon to your toolbar. Done.

---

## 🕹️ How to use

1. **Click the 🎯 icon** to open the control center.
2. **Start a session** — tap a duration chip (`25 min`, `1 hour`, `Custom…`) or **Until I close the browser**. Tapping the big power button quick-starts a 25-minute sprint.
3. **Get to work.** Any site on your list now redirects to the *Stay Focused* page.
4. **Need a break?** Reopen the popup and hit **End Focus session**, or wait for the timer to run out.
5. **Manage your list** via **Manage blocked sites →** (or the ⚙️ gear): add/remove sites, toggle categories, or tick **temporarily allow** to whitelist a site for the current session only.

---

## 🧠 How it works

Focus is a **Manifest V3** extension with **no build step and zero dependencies** — plain
HTML, CSS, and ES-module JavaScript.

| Piece | Role |
| --- | --- |
| **`declarativeNetRequest`** | Blocking is done with dynamic redirect rules — fast, and rules exist *only* while Focus is active. |
| **`background.js`** | The state machine. A single `syncRules()` rebuilds the rule set from state; `chrome.alarms` ends timed sessions; storage changes re-sync instantly. |
| **`chrome.storage.local`** | Durable settings — your blocklist, category toggles, and any timed session. |
| **`chrome.storage.session`** | Session-only state — "until browser closes" and temporary allows. Wiped automatically when Chrome closes, so Focus naturally ends. |

**Focus is active when** a "session" flag is set **or** a timed session hasn't expired.
Every entry point funnels through `syncRules()`, so the blocking rules always match the
current state.

### Project structure

```
focus/
├── manifest.json        # MV3 manifest
├── background.js        # state machine + declarativeNetRequest rules + alarms
├── lib/
│   ├── state.js         # storage helpers, status resolver, domain normalizer
│   └── defaults.js      # default blocklist (Social + Adult) — no YouTube
├── popup.html/.css/.js  # control center
├── options.html/.css/.js# settings / blocklist manager
├── blocked.html/.css/.js# the "Stay Focused" page
├── theme.css            # shared design tokens
└── icons/               # 16 / 48 / 128 px bullseye icons
```

---

## 🔐 Permissions & privacy

| Permission | Why it's needed |
| --- | --- |
| `declarativeNetRequest` + `host_permissions` | To redirect blocked sites to the Stay Focused page. |
| `storage` | To remember your list and session locally. |
| `alarms` | To end a timed Focus session on schedule. |
| `tabs` | To open the settings page. |

Focus makes **no network requests** and collects **no data**. Everything stays on your machine.

---

## 🛠️ Development

There's nothing to compile — edit a file and hit **Reload** (↻) on the extension card at
`chrome://extensions`. Inspect the service worker from that same card to see logs and the
active rules:

```js
await chrome.declarativeNetRequest.getDynamicRules();
```

---

## 🗺️ Roadmap ideas

- [ ] Scheduled focus (e.g. block automatically 9am–5pm on weekdays)
- [ ] Per-category custom "Stay Focused" messages
- [ ] Optional strict mode (no early exit while a timer runs)
- [ ] Sync the blocklist across devices

Contributions and ideas are welcome — open an issue or a PR.

---

## 📄 License

[MIT](LICENSE) © [aknahin](https://github.com/aknahin)
