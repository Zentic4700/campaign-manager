import { mountCrudView } from "../crud.js";

function nameOf(list, id) {
  const found = (list || []).find((x) => x.id === id);
  return found ? found.name : "";
}

export function renderLocations(container, ctx) {
  const { campaign, save, navigateTo, query } = ctx;
  mountCrudView({
    container,
    items: campaign.locations,
    itemLabel: "Location",
    preselectId: query.select,
    navigateTo,
    onChange: save,
    summary: (loc) => ({
      title: loc.name,
      sub: [loc.type, loc.parentLocationId ? `in ${nameOf(campaign.locations, loc.parentLocationId)}` : null].filter(Boolean).join(" · "),
    }),
    fields: [
      { key: "name", label: "Name", type: "text", full: true },
      { key: "type", label: "Type", type: "select", options: [
        "City", "Town", "Village", "Region", "Dungeon", "Wilderness",
        "Tavern / Inn", "Temple", "Shop", "Landmark", "Other",
      ].map((v) => ({ value: v, label: v })) },
      { key: "parentLocationId", label: "Part of / Contained In", type: "select-ref",
        refList: () => campaign.locations.filter((l) => l.id), refRoute: "#/world/locations" },
      { key: "tags", label: "Tags (comma separated)", type: "text", full: true },
      { key: "description", label: "Description (players may see this)", type: "textarea", full: true },
      { key: "secrets", label: "GM Secrets & Notes", type: "textarea", full: true },
    ],
  });
}

export function renderNpcs(container, ctx) {
  const { campaign, save, navigateTo, query } = ctx;
  mountCrudView({
    container,
    items: campaign.npcs,
    itemLabel: "NPC",
    preselectId: query.select,
    navigateTo,
    onChange: save,
    summary: (npc) => ({
      title: npc.name,
      sub: [npc.role, npc.locationId ? `@ ${nameOf(campaign.locations, npc.locationId)}` : null].filter(Boolean).join(" · "),
    }),
    fields: [
      { key: "name", label: "Name", type: "text", full: true },
      { key: "race", label: "Race", type: "text" },
      { key: "role", label: "Role / Occupation", type: "text" },
      { key: "attitude", label: "Attitude toward the Party", type: "select", options: [
        "Friendly", "Neutral", "Unfriendly", "Hostile", "Unknown",
      ].map((v) => ({ value: v, label: v })) },
      { key: "locationId", label: "Location", type: "select-ref", refList: () => campaign.locations, refRoute: "#/world/locations" },
      { key: "factionId", label: "Faction", type: "select-ref", refList: () => campaign.factions, refRoute: "#/world/factions" },
      { key: "tags", label: "Tags (comma separated)", type: "text", full: true },
      { key: "description", label: "Description & Personality", type: "textarea", full: true },
      { key: "hooks", label: "GM Secrets & Hooks", type: "textarea", full: true },
    ],
  });
}

export function renderFactions(container, ctx) {
  const { campaign, save, navigateTo, query } = ctx;
  mountCrudView({
    container,
    items: campaign.factions,
    itemLabel: "Faction",
    preselectId: query.select,
    navigateTo,
    onChange: save,
    summary: (f) => ({
      title: f.name,
      sub: f.leaderNpcId ? `Led by ${nameOf(campaign.npcs, f.leaderNpcId)}` : "",
    }),
    fields: [
      { key: "name", label: "Name", type: "text", full: true },
      { key: "leaderNpcId", label: "Leader", type: "select-ref", refList: () => campaign.npcs, refRoute: "#/world/npcs" },
      { key: "goal", label: "Goal / Agenda", type: "textarea", full: true },
      { key: "allies", label: "Allies", type: "text", full: true },
      { key: "enemies", label: "Enemies / Rivals", type: "text", full: true },
      { key: "notes", label: "Notes", type: "textarea", full: true },
    ],
  });
}

export function renderItems(container, ctx) {
  const { campaign, save, navigateTo, query } = ctx;
  mountCrudView({
    container,
    items: campaign.items,
    itemLabel: "Item",
    preselectId: query.select,
    navigateTo,
    onChange: save,
    summary: (it) => ({
      title: it.name,
      sub: [it.type, it.rarity].filter(Boolean).join(" · "),
    }),
    fields: [
      { key: "name", label: "Name", type: "text", full: true },
      { key: "type", label: "Type", type: "select", options: [
        "Weapon", "Armor", "Wondrous Item", "Potion", "Scroll", "Ring", "Rod", "Staff", "Wand", "Other",
      ].map((v) => ({ value: v, label: v })) },
      { key: "rarity", label: "Rarity", type: "select", options: [
        "Common", "Uncommon", "Rare", "Very Rare", "Legendary", "Artifact", "Varies",
      ].map((v) => ({ value: v, label: v })) },
      { key: "attunement", label: "Requires Attunement", type: "checkbox" },
      { key: "ownerNpcId", label: "Current Owner (NPC)", type: "select-ref", refList: () => campaign.npcs, refRoute: "#/world/npcs" },
      { key: "ownerNote", label: "Or: held by (free text, e.g. a PC)", type: "text" },
      { key: "effects", label: "Mechanical Effects", type: "textarea", full: true },
      { key: "history", label: "History / Lore", type: "textarea", full: true },
    ],
  });
}
