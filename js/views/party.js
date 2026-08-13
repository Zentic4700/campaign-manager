import { mountCrudView } from "../crud.js";

export function renderParty(container, ctx) {
  const { campaign, save, navigateTo, query } = ctx;
  mountCrudView({
    container,
    items: campaign.party,
    itemLabel: "Character",
    preselectId: query.select,
    navigateTo,
    onChange: save,
    summary: (pc) => ({
      title: pc.characterName,
      sub: [pc.playerName ? `played by ${pc.playerName}` : null, pc.className, pc.level ? `Level ${pc.level}` : null].filter(Boolean).join(" · "),
    }),
    fields: [
      { key: "characterName", label: "Character Name", type: "text" },
      { key: "playerName", label: "Player Name", type: "text" },
      { key: "race", label: "Race", type: "text" },
      { key: "className", label: "Class(es)", type: "text" },
      { key: "level", label: "Level", type: "number" },
      { key: "ac", label: "Armor Class", type: "number" },
      { key: "hp", label: "Max HP", type: "number" },
      { key: "passivePerception", label: "Passive Perception", type: "number" },
      { key: "notes", label: "Notes (backstory hooks, goals, quirks)", type: "textarea", full: true },
    ],
  });
}
