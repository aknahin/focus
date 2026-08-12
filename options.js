import {
  getSettings,
  getSessionState,
  getStatus,
  setBlocklist,
  setCategories,
  setTemporaryAllows,
  normalizeDomain,
} from "./lib/state.js";
import { CATEGORY_LABELS, defaultBlocklist, defaultCategories } from "./lib/defaults.js";

const sectionsEl = document.getElementById("sections");
const statusPill = document.getElementById("statusPill");
const tpl = document.getElementById("siteRowTpl");

const CATEGORY_ORDER = ["social", "adult"];

async function renderStatus() {
  const status = await getStatus();
  if (status.active) {
    statusPill.textContent = "Focus is ON";
    statusPill.classList.add("on");
  } else {
    statusPill.textContent = "Focus is OFF";
    statusPill.classList.remove("on");
  }
}

async function render() {
  const { blocklist, categories } = await getSettings();
  const { temporaryAllows } = await getSessionState();
  const allowed = new Set(temporaryAllows);

  sectionsEl.innerHTML = "";

  for (const cat of CATEGORY_ORDER) {
    const sites = blocklist.filter((s) => s.category === cat);

    const section = document.createElement("section");
    section.className = "category";

    const head = document.createElement("div");
    head.className = "cat-head";
    head.innerHTML = `
      <div class="cat-title">
        <h2>${CATEGORY_LABELS[cat]}</h2>
        <span class="cat-count">${sites.length} site${sites.length === 1 ? "" : "s"}</span>
      </div>`;

    const sw = document.createElement("button");
    sw.className = "switch" + (categories[cat] !== false ? " on" : "");
    sw.title = "Block this whole category";
    sw.addEventListener("click", async () => {
      const next = { ...categories, [cat]: categories[cat] === false };
      await setCategories(next);
      render();
    });
    head.appendChild(sw);
    section.appendChild(head);

    const list = document.createElement("div");
    list.className = "site-list";

    if (sites.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = "No sites in this category.";
      list.appendChild(empty);
    }

    for (const site of sites) {
      const row = tpl.content.firstElementChild.cloneNode(true);
      const isAllowed = allowed.has(site.domain);
      if (isAllowed) row.classList.add("allowed");
      row.querySelector(".domain").textContent = site.domain;

      const check = row.querySelector(".check");
      if (isAllowed) check.classList.add("on");
      check.addEventListener("click", () => toggleAllow(site.domain));

      row.querySelector(".remove").addEventListener("click", () =>
        removeSite(site.domain)
      );

      list.appendChild(row);
    }

    section.appendChild(list);
    sectionsEl.appendChild(section);
  }
}

async function toggleAllow(domain) {
  const { temporaryAllows } = await getSessionState();
  const set = new Set(temporaryAllows);
  if (set.has(domain)) set.delete(domain);
  else set.add(domain);
  await setTemporaryAllows([...set]);
  render();
}

async function removeSite(domain) {
  const { blocklist } = await getSettings();
  await setBlocklist(blocklist.filter((s) => s.domain !== domain));
  render();
}

// --- add form -------------------------------------------------------------
document.getElementById("addForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = document.getElementById("addInput");
  const category = document.getElementById("addCategory").value;
  const domain = normalizeDomain(input.value);
  if (!domain || !domain.includes(".")) {
    input.focus();
    input.select();
    return;
  }
  const { blocklist } = await getSettings();
  if (blocklist.some((s) => s.domain === domain)) {
    input.value = "";
    return;
  }
  await setBlocklist([...blocklist, { domain, category, enabled: true }]);
  input.value = "";
  render();
});

document.getElementById("restoreBtn").addEventListener("click", async () => {
  await setBlocklist(defaultBlocklist());
  await setCategories(defaultCategories());
  render();
});

// Keep the page live if the session ends elsewhere.
chrome.storage.onChanged.addListener((_changes, area) => {
  if (area === "session" || area === "local") {
    render();
    renderStatus();
  }
});

render();
renderStatus();
