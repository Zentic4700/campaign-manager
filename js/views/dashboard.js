import { el, escapeHtml } from "../utils.js";
import { describeDate } from "../calendar.js";

export function renderDashboard(container, ctx) {
  const { campaign, navigateTo } = ctx;
  container.innerHTML = "";

  container.appendChild(el("div", { class: "view-header" }, [
    el("h2", {}, campaign.name),
  ]));

  const grid = el("div", { class: "dashboard-grid" });

  // Current date card
  grid.appendChild(el("div", { class: "card" }, [
    el("h3", {}, "Where We Are"),
    el("p", {}, describeDate(campaign.worldDate)),
    el("button", { class: "btn btn-small", onclick: () => navigateTo("#/calendar") }, "Open Calendar"),
  ]));

  // Last session
  const sessions = [...(campaign.sessions || [])].sort((a, b) => (b.sessionNumber || 0) - (a.sessionNumber || 0));
  const last = sessions[0];
  grid.appendChild(el("div", { class: "card" }, [
    el("h3", {}, "Last Session"),
    last
      ? el("div", {}, [
          el("p", {}, [el("strong", {}, `#${last.sessionNumber ?? "?"} — ${last.title || "Untitled"}`)]),
          el("p", { class: "muted" }, (last.recap || "No recap written yet.").slice(0, 220) + ((last.recap || "").length > 220 ? "…" : "")),
        ])
      : el("p", { class: "muted" }, "No sessions logged yet."),
    el("button", { class: "btn btn-small", onclick: () => navigateTo("#/sessions/log") }, "Open Session Log"),
  ]));

  // Active quests
  const activeQuests = (campaign.quests || []).filter((q) => q.status === "Active");
  const questCard = el("div", { class: "card" }, [el("h3", {}, `Active Quests (${activeQuests.length})`)]);
  if (activeQuests.length === 0) {
    questCard.appendChild(el("p", { class: "muted" }, "No active quests."));
  } else {
    const list = el("ul", { style: "margin:0;padding-left:1.2rem;" });
    for (const q of activeQuests.slice(0, 6)) list.appendChild(el("li", {}, q.name));
    questCard.appendChild(list);
  }
  questCard.appendChild(el("button", { class: "btn btn-small", onclick: () => navigateTo("#/sessions/quests") }, "Open Quest Tracker"));
  grid.appendChild(questCard);

  // Party
  const partyCard = el("div", { class: "card" }, [el("h3", {}, `Party (${(campaign.party || []).length})`)]);
  if ((campaign.party || []).length === 0) {
    partyCard.appendChild(el("p", { class: "muted" }, "No characters added yet."));
  } else {
    const list = el("ul", { style: "margin:0;padding-left:1.2rem;" });
    for (const pc of campaign.party) {
      list.appendChild(el("li", {}, `${pc.characterName || "(unnamed)"} — ${pc.className || ""} ${pc.level ? `Lv ${pc.level}` : ""}`.trim()));
    }
    partyCard.appendChild(list);
  }
  partyCard.appendChild(el("button", { class: "btn btn-small", onclick: () => navigateTo("#/party") }, "Open Party Roster"));
  grid.appendChild(partyCard);

  // Prep
  const prepSheets = [...(campaign.prepSheets || [])];
  const nextPrep = prepSheets[prepSheets.length - 1];
  grid.appendChild(el("div", { class: "card" }, [
    el("h3", {}, "Next Game Day"),
    nextPrep
      ? el("p", {}, `Latest prep sheet: "${nextPrep.title || "Untitled"}"${nextPrep.forDate ? ` for ${nextPrep.forDate}` : ""}`)
      : el("p", { class: "muted" }, "No prep sheet started yet."),
    el("button", { class: "btn btn-small", onclick: () => navigateTo("#/sessions/prep") }, "Open Game Day Prep"),
  ]));

  // World size
  grid.appendChild(el("div", { class: "card" }, [
    el("h3", {}, "World at a Glance"),
    el("div", { class: "stat-row" }, [
      el("span", { class: "stat-chip" }, `${(campaign.locations||[]).length} Locations`),
      el("span", { class: "stat-chip" }, `${(campaign.npcs||[]).length} NPCs`),
      el("span", { class: "stat-chip" }, `${(campaign.factions||[]).length} Factions`),
      el("span", { class: "stat-chip" }, `${(campaign.items||[]).length} Items`),
    ]),
  ]));

  container.appendChild(grid);
}
