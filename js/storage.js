// Campaign data layer: localStorage persistence, multi-campaign switching,
// and JSON export/import. This is the only module that touches
// localStorage directly.

import { uid } from "./utils.js";

const INDEX_KEY = "cm.campaignIndex"; // list of {id, name}
const ACTIVE_KEY = "cm.activeCampaignId";
const CAMPAIGN_KEY_PREFIX = "cm.campaign.";
const SCHEMA_VERSION = 1;

function emptyCampaign(name) {
  return {
    schemaVersion: SCHEMA_VERSION,
    id: uid("camp"),
    name: name || "New Campaign",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    worldDate: { calendar: "harptos", year: 1492, seqIndex: 0, day: 1 }, // seqIndex into calendar.yearSequence(year)
    locations: [],
    npcs: [],
    factions: [],
    items: [],
    homebrewSpells: [],
    homebrewMonsters: [],
    homebrewClasses: [],
    homebrewRaces: [],
    sessions: [],
    quests: [],
    party: [],
    calendarEvents: [],
    prepSheets: [],
  };
}

function readIndex() {
  try {
    return JSON.parse(localStorage.getItem(INDEX_KEY)) || [];
  } catch {
    return [];
  }
}

function writeIndex(list) {
  localStorage.setItem(INDEX_KEY, JSON.stringify(list));
}

export function listCampaigns() {
  return readIndex();
}

export function getActiveCampaignId() {
  return localStorage.getItem(ACTIVE_KEY);
}

export function setActiveCampaignId(id) {
  localStorage.setItem(ACTIVE_KEY, id);
}

export function loadCampaign(id) {
  try {
    const raw = localStorage.getItem(CAMPAIGN_KEY_PREFIX + id);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return migrate(data);
  } catch {
    return null;
  }
}

function migrate(data) {
  // Fill in any fields added in later versions so old saves keep working.
  const fresh = emptyCampaign();
  return { ...fresh, ...data };
}

export function saveCampaign(campaign) {
  campaign.updatedAt = new Date().toISOString();
  localStorage.setItem(CAMPAIGN_KEY_PREFIX + campaign.id, JSON.stringify(campaign));
  const idx = readIndex();
  const existing = idx.find((c) => c.id === campaign.id);
  if (existing) {
    existing.name = campaign.name;
  } else {
    idx.push({ id: campaign.id, name: campaign.name });
  }
  writeIndex(idx);
}

export function createCampaign(name) {
  const campaign = emptyCampaign(name);
  saveCampaign(campaign);
  setActiveCampaignId(campaign.id);
  return campaign;
}

export function deleteCampaign(id) {
  localStorage.removeItem(CAMPAIGN_KEY_PREFIX + id);
  const idx = readIndex().filter((c) => c.id !== id);
  writeIndex(idx);
  if (getActiveCampaignId() === id) {
    localStorage.removeItem(ACTIVE_KEY);
  }
}

export function renameCampaign(campaign, newName) {
  campaign.name = newName;
  saveCampaign(campaign);
}

// Ensures there is always an active campaign to work with; creates a
// starter campaign on first run.
export function getOrCreateActiveCampaign() {
  let activeId = getActiveCampaignId();
  if (activeId) {
    const existing = loadCampaign(activeId);
    if (existing) return existing;
  }
  const idx = readIndex();
  if (idx.length > 0) {
    setActiveCampaignId(idx[0].id);
    return loadCampaign(idx[0].id);
  }
  return createCampaign("My First Campaign");
}

export function exportCampaignJson(campaign) {
  return JSON.stringify(campaign, null, 2);
}

export function importCampaignJson(jsonText) {
  const data = JSON.parse(jsonText);
  if (!data.id) data.id = uid("camp");
  // Avoid clobbering an existing campaign with the same id on import.
  if (loadCampaign(data.id)) {
    data.id = uid("camp");
  }
  const campaign = migrate(data);
  saveCampaign(campaign);
  return campaign;
}
