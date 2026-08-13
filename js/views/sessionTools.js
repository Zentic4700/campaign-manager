import { mountCrudView } from "../crud.js";

function nameOf(list, id) {
  const found = (list || []).find((x) => x.id === id);
  return found ? found.name : "";
}

export function renderSessionLog(container, ctx) {
  const { campaign, save, navigateTo, query } = ctx;
  mountCrudView({
    container,
    items: campaign.sessions,
    itemLabel: "Session",
    preselectId: query.select,
    navigateTo,
    onChange: save,
    summary: (s) => ({
      title: `#${s.sessionNumber ?? "?"} — ${s.title || "Untitled"}`,
      sub: [s.realDate, s.worldDate].filter(Boolean).join(" · "),
    }),
    fields: [
      { key: "sessionNumber", label: "Session #", type: "number" },
      { key: "title", label: "Title", type: "text" },
      { key: "realDate", label: "Real-world Date Played", type: "date" },
      { key: "worldDate", label: "In-world Date", type: "text", placeholder: "e.g. 15th of Hammer, 1492 DR" },
      { key: "xpAwarded", label: "XP Awarded", type: "number" },
      { key: "recap", label: "Recap / Summary", type: "textarea", full: true },
      { key: "keyEvents", label: "Key Events", type: "textarea", full: true },
      { key: "lootGained", label: "Loot Gained", type: "textarea", full: true },
      { key: "notes", label: "Notes for Next Time", type: "textarea", full: true },
    ],
  });
}

export function renderQuests(container, ctx) {
  const { campaign, save, navigateTo, query } = ctx;
  mountCrudView({
    container,
    items: campaign.quests,
    itemLabel: "Quest",
    preselectId: query.select,
    navigateTo,
    onChange: save,
    summary: (q) => ({
      title: q.name,
      sub: [q.status, q.giverNpcId ? `from ${nameOf(campaign.npcs, q.giverNpcId)}` : null].filter(Boolean).join(" · "),
    }),
    fields: [
      { key: "name", label: "Quest Name", type: "text", full: true },
      { key: "status", label: "Status", type: "select", options: [
        "Active", "On Hold", "Completed", "Failed",
      ].map((v) => ({ value: v, label: v })) },
      { key: "giverNpcId", label: "Quest Giver", type: "select-ref", refList: () => campaign.npcs, refRoute: "#/world/npcs" },
      { key: "relatedLocationId", label: "Related Location", type: "select-ref", refList: () => campaign.locations, refRoute: "#/world/locations" },
      { key: "reward", label: "Reward", type: "text", full: true },
      { key: "description", label: "Description", type: "textarea", full: true },
      { key: "notes", label: "GM Notes", type: "textarea", full: true },
    ],
  });
}

export function renderPrep(container, ctx) {
  const { campaign, save, navigateTo, query } = ctx;
  mountCrudView({
    container,
    items: campaign.prepSheets,
    itemLabel: "Prep Sheet",
    preselectId: query.select,
    navigateTo,
    onChange: save,
    summary: (p) => ({
      title: p.title || "Untitled Prep Sheet",
      sub: p.forDate || "",
    }),
    fields: [
      { key: "title", label: "Title", type: "text" },
      { key: "forDate", label: "Planned For", type: "date" },
      { key: "recap", label: "Where We Left Off", type: "textarea", full: true },
      { key: "plannedScenes", label: "Planned Scenes / Beats", type: "textarea", full: true },
      { key: "npcsInvolved", label: "NPCs Likely to Appear (free text)", type: "text", full: true },
      { key: "locationsInvolved", label: "Locations in Play (free text)", type: "text", full: true },
      { key: "encounterNotes", label: "Encounter / Monster Notes", type: "textarea", full: true },
      { key: "lootToGive", label: "Loot / Rewards to Hand Out", type: "textarea", full: true },
      { key: "openQuestions", label: "Open Questions / Reminders", type: "textarea", full: true },
    ],
  });
}
