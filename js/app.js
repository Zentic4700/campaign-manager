import * as storage from "./storage.js";
import { download, readFileAsText, el } from "./utils.js";
import { renderDashboard } from "./views/dashboard.js";
import { renderLocations, renderNpcs, renderFactions, renderItems } from "./views/world.js";
import { renderSpells, renderClasses, renderRaces, renderMonsters } from "./views/reference.js";
import { renderSessionLog, renderQuests, renderPrep } from "./views/sessionTools.js";
import { renderParty } from "./views/party.js";
import { renderCalendar } from "./views/calendarView.js";

let campaign = null;

const mainInner = document.getElementById("app-main-inner");
const campaignSelect = document.getElementById("campaign-select");

function save() {
  storage.saveCampaign(campaign);
  refreshCampaignSelect();
}

function navigateTo(hash) {
  window.location.hash = hash.startsWith("#") ? hash : `#${hash}`;
}

const routes = {
  "dashboard": (c, q) => renderDashboard(mainInner, ctx(q)),
  "world/locations": (c, q) => renderLocations(mainInner, ctx(q)),
  "world/npcs": (c, q) => renderNpcs(mainInner, ctx(q)),
  "world/factions": (c, q) => renderFactions(mainInner, ctx(q)),
  "world/items": (c, q) => renderItems(mainInner, ctx(q)),
  "reference/spells": (c, q) => renderSpells(mainInner, ctx(q)),
  "reference/classes": (c, q) => renderClasses(mainInner, ctx(q)),
  "reference/races": (c, q) => renderRaces(mainInner, ctx(q)),
  "reference/monsters": (c, q) => renderMonsters(mainInner, ctx(q)),
  "sessions/log": (c, q) => renderSessionLog(mainInner, ctx(q)),
  "sessions/quests": (c, q) => renderQuests(mainInner, ctx(q)),
  "sessions/prep": (c, q) => renderPrep(mainInner, ctx(q)),
  "party": (c, q) => renderParty(mainInner, ctx(q)),
  "calendar": (c, q) => renderCalendar(mainInner, ctx(q)),
};

function ctx(query) {
  return {
    campaign,
    save,
    navigateTo,
    query,
  };
}

function parseHash() {
  const raw = window.location.hash.replace(/^#\/?/, "");
  const [path, queryStr] = raw.split("?");
  const query = {};
  if (queryStr) {
    for (const pair of queryStr.split("&")) {
      const [k, v] = pair.split("=");
      query[decodeURIComponent(k)] = decodeURIComponent(v || "");
    }
  }
  return { path: path || "dashboard", query };
}

function router() {
  const { path, query } = parseHash();
  document.querySelectorAll("#app-nav a").forEach((a) => {
    a.classList.toggle("active", a.dataset.nav === path);
  });
  const handler = routes[path] || routes["dashboard"];
  mainInner.className = "";
  handler(campaign, query);
}

function refreshCampaignSelect() {
  const list = storage.listCampaigns();
  campaignSelect.innerHTML = "";
  for (const c of list) {
    const opt = document.createElement("option");
    opt.value = c.id;
    opt.textContent = c.name;
    if (c.id === campaign.id) opt.selected = true;
    campaignSelect.appendChild(opt);
  }
}

function switchCampaign(id) {
  const loaded = storage.loadCampaign(id);
  if (!loaded) return;
  campaign = loaded;
  storage.setActiveCampaignId(id);
  refreshCampaignSelect();
  router();
}

function wireHeader() {
  campaignSelect.addEventListener("change", (e) => switchCampaign(e.target.value));

  document.getElementById("new-campaign-btn").addEventListener("click", () => {
    const name = prompt("Name your new campaign:", "New Campaign");
    if (!name) return;
    const c = storage.createCampaign(name);
    switchCampaign(c.id);
  });

  document.getElementById("rename-campaign-btn").addEventListener("click", () => {
    const name = prompt("Rename campaign:", campaign.name);
    if (!name) return;
    storage.renameCampaign(campaign, name);
    refreshCampaignSelect();
  });

  document.getElementById("delete-campaign-btn").addEventListener("click", () => {
    if (!confirm(`Delete "${campaign.name}"? This cannot be undone (export a backup first if unsure).`)) return;
    const remaining = storage.listCampaigns().filter((c) => c.id !== campaign.id);
    storage.deleteCampaign(campaign.id);
    if (remaining.length > 0) {
      switchCampaign(remaining[0].id);
    } else {
      const c = storage.createCampaign("My First Campaign");
      switchCampaign(c.id);
    }
  });

  document.getElementById("export-btn").addEventListener("click", () => {
    const json = storage.exportCampaignJson(campaign);
    const safeName = campaign.name.replace(/[^a-z0-9-_]+/gi, "_");
    download(`${safeName || "campaign"}.json`, json);
  });

  document.getElementById("import-input").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await readFileAsText(file);
      const imported = storage.importCampaignJson(text);
      switchCampaign(imported.id);
      alert(`Imported "${imported.name}".`);
    } catch (err) {
      alert("Could not import that file: " + err.message);
    } finally {
      e.target.value = "";
    }
  });
}

function init() {
  campaign = storage.getOrCreateActiveCampaign();
  refreshCampaignSelect();
  wireHeader();
  window.addEventListener("hashchange", router);
  router();
}

init();
