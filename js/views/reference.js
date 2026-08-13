import { getSpells, getClasses, getRaces, getMonsters } from "../srdData.js";
import { el, escapeHtml, textToHtml } from "../utils.js";
import { mountCrudView } from "../crud.js";

function LEVEL_LABEL(lvl) {
  if (lvl === 0) return "Cantrip";
  const suffix = { 1: "st", 2: "nd", 3: "rd" }[lvl] || "th";
  return `${lvl}${suffix} level`;
}

function formatCR(cr) {
  if (cr === null || cr === undefined) return "?";
  if (cr === 0.125) return "1/8";
  if (cr === 0.25) return "1/4";
  if (cr === 0.5) return "1/2";
  return String(cr);
}

function uniqueSorted(values) {
  return [...new Set(values.filter(Boolean))].sort();
}

// Generic "browse the SRD" widget: search box + optional dropdown filters +
// a results table + a detail panel that appears when a row is clicked.
function buildSrdBrowser(container, { allItems, columns, filters, renderDetail, searchFields, rowKey }) {
  let search = "";
  const activeFilters = {};
  let selected = null;

  const wrap = el("div", {});
  const toolbar = el("div", { class: "filter-row" });
  toolbar.appendChild(el("input", {
    class: "search-input", type: "text", placeholder: "Search by name...",
    oninput: (e) => { search = e.target.value.toLowerCase(); renderTable(); },
  }));
  for (const f of filters) {
    const sel = el("select", {
      onchange: (e) => { activeFilters[f.key] = e.target.value; renderTable(); },
    });
    sel.appendChild(el("option", { value: "" }, f.label + ": All"));
    for (const opt of f.options) sel.appendChild(el("option", { value: opt }, opt));
    toolbar.appendChild(sel);
  }
  wrap.appendChild(toolbar);

  const tableBox = el("div", {});
  wrap.appendChild(tableBox);
  const detailBox = el("div", { class: "card", style: "display:none;margin-top:1rem;" });
  wrap.appendChild(detailBox);

  function matches(item) {
    if (search && !searchFields.some((f) => String(item[f] || "").toLowerCase().includes(search))) return false;
    for (const f of filters) {
      const val = activeFilters[f.key];
      if (!val) continue;
      const itemVal = item[f.key];
      if (Array.isArray(itemVal)) {
        if (!itemVal.includes(val)) return false;
      } else if (f.matcher) {
        if (!f.matcher(itemVal, val)) return false;
      } else if (String(itemVal) !== val) {
        return false;
      }
    }
    return true;
  }

  function renderTable() {
    const filtered = allItems.filter(matches);
    tableBox.innerHTML = "";
    if (filtered.length === 0) {
      tableBox.appendChild(el("div", { class: "empty-state" }, "No entries match your filters."));
      return;
    }
    const table = el("table", { class: "data-table" });
    const thead = el("thead", {}, el("tr", {}, columns.map((c) => el("th", {}, c.label))));
    table.appendChild(thead);
    const tbody = el("tbody");
    for (const item of filtered) {
      const tr = el("tr", {
        onclick: () => {
          selected = item;
          detailBox.style.display = "block";
          detailBox.innerHTML = "";
          detailBox.appendChild(renderDetail(item));
          detailBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
        },
      }, columns.map((c) => el("td", {}, c.render ? c.render(item) : String(item[c.key] ?? ""))));
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    tableBox.appendChild(table);
    tableBox.appendChild(el("div", { class: "muted", style: "margin-top:0.4rem;font-size:0.85rem;" }, `${filtered.length} of ${allItems.length} entries`));
  }

  renderTable();
  container.appendChild(wrap);
}

function badgeHtml(item) {
  return item.homebrew ? '<span class="badge badge-homebrew">Homebrew</span>' : '<span class="badge badge-srd">SRD</span>';
}

// ---------------- Spells ----------------

export async function renderSpells(container, ctx) {
  container.innerHTML = '<div class="loading">Loading spell list&hellip;</div>';
  const srd = await getSpells();
  const homebrew = ctx.campaign.homebrewSpells || [];
  container.innerHTML = "";

  container.appendChild(el("div", { class: "view-header" }, [el("h2", {}, "Spells")]));

  const allItems = [...srd.map((s) => ({ ...s, homebrew: false })), ...homebrew.map((s) => ({ ...s, homebrew: true }))];

  buildSrdBrowser(container, {
    allItems,
    searchFields: ["name"],
    filters: [
      { key: "level", label: "Level", options: [0,1,2,3,4,5,6,7,8,9].map(String), matcher: (v, val) => String(v) === val },
      { key: "school", label: "School", options: uniqueSorted(srd.map((s) => s.school)) },
      { key: "classes", label: "Class", options: uniqueSorted(srd.flatMap((s) => s.classes)) },
    ],
    columns: [
      { key: "name", label: "Name", render: (i) => `${escapeHtml(i.name)} ${badgeHtml(i)}` },
      { key: "level", label: "Level", render: (i) => LEVEL_LABEL(i.level) },
      { key: "school", label: "School" },
      { key: "casting_time", label: "Casting Time" },
      { key: "concentration", label: "Conc.", render: (i) => (i.concentration ? "✓" : "") },
      { key: "ritual", label: "Ritual", render: (i) => (i.ritual ? "✓" : "") },
    ],
    renderDetail: (s) => {
      const box = el("div");
      box.innerHTML = `
        <h3>${escapeHtml(s.name)} ${badgeHtml(s)}</h3>
        <div class="muted">${LEVEL_LABEL(s.level)} ${escapeHtml(s.school || "")}${s.ritual ? " (ritual)" : ""}</div>
        <div class="stat-row">
          <span class="stat-chip"><strong>Casting Time:</strong> ${escapeHtml(s.casting_time || "")}</span>
          <span class="stat-chip"><strong>Range:</strong> ${escapeHtml(s.range || "")}</span>
          <span class="stat-chip"><strong>Components:</strong> ${escapeHtml(s.components || "")}${s.material ? ` (${escapeHtml(s.material)})` : ""}</span>
          <span class="stat-chip"><strong>Duration:</strong> ${escapeHtml(s.duration || "")}${s.concentration ? " (concentration)" : ""}</span>
        </div>
        <hr class="section-divider" />
        <div class="desc-block">${textToHtml(s.desc)}</div>
        ${s.higher_level ? `<h4>At Higher Levels</h4><div class="desc-block">${textToHtml(s.higher_level)}</div>` : ""}
        <div class="muted" style="margin-top:0.5rem;">Classes: ${(s.classes || []).join(", ")}</div>
      `;
      return box;
    },
  });

  container.appendChild(el("hr", { class: "section-divider" }));
  container.appendChild(el("h3", {}, "Your Homebrew Spells"));
  const hbBox = el("div");
  container.appendChild(hbBox);
  mountCrudView({
    container: hbBox,
    items: ctx.campaign.homebrewSpells,
    itemLabel: "Homebrew Spell",
    navigateTo: ctx.navigateTo,
    onChange: ctx.save,
    summary: (s) => ({ title: s.name, sub: s.level !== undefined ? LEVEL_LABEL(Number(s.level)) : "" }),
    fields: [
      { key: "name", label: "Name", type: "text", full: true },
      { key: "level", label: "Level (0 = cantrip)", type: "number" },
      { key: "school", label: "School", type: "text" },
      { key: "casting_time", label: "Casting Time", type: "text" },
      { key: "range", label: "Range", type: "text" },
      { key: "components", label: "Components", type: "text" },
      { key: "duration", label: "Duration", type: "text" },
      { key: "concentration", label: "Concentration", type: "checkbox" },
      { key: "ritual", label: "Ritual", type: "checkbox" },
      { key: "classes", label: "Classes (comma separated)", type: "text", full: true },
      { key: "desc", label: "Description", type: "textarea", full: true },
      { key: "higher_level", label: "At Higher Levels", type: "textarea", full: true },
    ],
  });
}

// ---------------- Classes ----------------

export async function renderClasses(container, ctx) {
  container.innerHTML = '<div class="loading">Loading classes&hellip;</div>';
  const srd = await getClasses();
  container.innerHTML = "";
  container.appendChild(el("div", { class: "view-header" }, [el("h2", {}, "Classes")]));

  const allItems = srd.map((c) => ({ ...c, homebrew: false }));

  buildSrdBrowser(container, {
    allItems,
    searchFields: ["name"],
    filters: [],
    columns: [
      { key: "name", label: "Name", render: (i) => `${escapeHtml(i.name)} ${badgeHtml(i)}` },
      { key: "hit_die", label: "Hit Die", render: (i) => `d${i.hit_die}` },
      { key: "spellcasting_ability", label: "Spellcasting" },
      { key: "saving_throws", label: "Saving Throws", render: (i) => (i.saving_throws || []).join(", ") },
    ],
    renderDetail: (c) => {
      const box = el("div");
      box.innerHTML = `
        <h3>${escapeHtml(c.name)} ${badgeHtml(c)}</h3>
        <div class="stat-row">
          <span class="stat-chip"><strong>Hit Die:</strong> d${c.hit_die}</span>
          <span class="stat-chip"><strong>Saving Throws:</strong> ${(c.saving_throws || []).join(", ")}</span>
          ${c.spellcasting_ability ? `<span class="stat-chip"><strong>Spellcasting Ability:</strong> ${escapeHtml(c.spellcasting_ability)}</span>` : ""}
        </div>
        <h4>Proficiencies</h4>
        <div>${(c.proficiencies || []).map((p) => `<span class="tag">${escapeHtml(p)}</span>`).join("") || "<span class=\"muted\">None listed</span>"}</div>
        ${(c.proficiency_choices_desc || []).length ? `<h4>Choose Additional Proficiencies</h4><ul>${c.proficiency_choices_desc.map((d) => `<li>${escapeHtml(d)}</li>`).join("")}</ul>` : ""}
        ${(c.subclasses || []).length ? `<h4>Subclasses</h4><div>${c.subclasses.map((s) => `<span class="tag">${escapeHtml(s)}</span>`).join("")}</div>` : ""}
      `;
      return box;
    },
  });
}

// ---------------- Races ----------------

export async function renderRaces(container, ctx) {
  container.innerHTML = '<div class="loading">Loading races&hellip;</div>';
  const srd = await getRaces();
  container.innerHTML = "";
  container.appendChild(el("div", { class: "view-header" }, [el("h2", {}, "Races")]));

  const allItems = srd.map((r) => ({ ...r, homebrew: false }));

  buildSrdBrowser(container, {
    allItems,
    searchFields: ["name"],
    filters: [],
    columns: [
      { key: "name", label: "Name", render: (i) => `${escapeHtml(i.name)} ${badgeHtml(i)}` },
      { key: "size", label: "Size" },
      { key: "speed", label: "Speed", render: (i) => `${i.speed} ft.` },
      { key: "ability_bonuses", label: "Ability Bonuses", render: (i) => (i.ability_bonuses || []).map((a) => `${a.ability} +${a.bonus}`).join(", ") },
    ],
    renderDetail: (r) => {
      const box = el("div");
      box.innerHTML = `
        <h3>${escapeHtml(r.name)} ${badgeHtml(r)}</h3>
        <div class="stat-row">
          <span class="stat-chip"><strong>Size:</strong> ${escapeHtml(r.size || "")}</span>
          <span class="stat-chip"><strong>Speed:</strong> ${r.speed} ft.</span>
          <span class="stat-chip"><strong>Ability Bonuses:</strong> ${(r.ability_bonuses || []).map((a) => `${a.ability} +${a.bonus}`).join(", ")}</span>
        </div>
        ${r.age ? `<h4>Age</h4><div class="desc-block">${textToHtml(r.age)}</div>` : ""}
        ${r.size_description ? `<h4>Size</h4><div class="desc-block">${textToHtml(r.size_description)}</div>` : ""}
        ${r.alignment ? `<h4>Alignment</h4><div class="desc-block">${textToHtml(r.alignment)}</div>` : ""}
        ${r.language_desc ? `<h4>Languages</h4><div class="desc-block">${textToHtml(r.language_desc)}</div>` : ""}
        <h4>Traits</h4>
        <div>${(r.traits || []).map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join("") || "<span class=\"muted\">None listed</span>"}</div>
        ${(r.subraces || []).length ? `<h4>Subraces</h4><div>${r.subraces.map((s) => `<span class="tag">${escapeHtml(s)}</span>`).join("")}</div>` : ""}
      `;
      return box;
    },
  });
}

// ---------------- Monsters ----------------

const ABILITY_MOD = (score) => {
  const mod = Math.floor((score - 10) / 2);
  return mod >= 0 ? `+${mod}` : `${mod}`;
};

export async function renderMonsters(container, ctx) {
  container.innerHTML = '<div class="loading">Loading monsters&hellip;</div>';
  const srd = await getMonsters();
  const homebrew = ctx.campaign.homebrewMonsters || [];
  container.innerHTML = "";
  container.appendChild(el("div", { class: "view-header" }, [el("h2", {}, "Monsters")]));

  const allItems = [...srd.map((m) => ({ ...m, homebrew: false })), ...homebrew.map((m) => ({ ...m, homebrew: true }))];

  buildSrdBrowser(container, {
    allItems,
    searchFields: ["name"],
    filters: [
      { key: "type", label: "Type", options: uniqueSorted(srd.map((m) => m.type)) },
      { key: "challenge_rating", label: "CR", options: uniqueSorted(srd.map((m) => formatCR(m.challenge_rating))), matcher: (v, val) => formatCR(v) === val },
    ],
    columns: [
      { key: "name", label: "Name", render: (i) => `${escapeHtml(i.name)} ${badgeHtml(i)}` },
      { key: "size", label: "Size" },
      { key: "type", label: "Type" },
      { key: "challenge_rating", label: "CR", render: (i) => formatCR(i.challenge_rating) },
      { key: "hit_points", label: "HP" },
      { key: "armor_class", label: "AC" },
    ],
    renderDetail: (m) => {
      const box = el("div");
      const abilities = ["strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma"];
      const abilityRow = abilities.map((a) => `<span class="stat-chip"><strong>${a.slice(0,3).toUpperCase()}:</strong> ${m[a]} (${ABILITY_MOD(m[a])})</span>`).join("");
      box.innerHTML = `
        <h3>${escapeHtml(m.name)} ${badgeHtml(m)}</h3>
        <div class="muted">${escapeHtml(m.size || "")} ${escapeHtml(m.type || "")}, ${escapeHtml(m.alignment || "")}</div>
        <div class="stat-row">
          <span class="stat-chip"><strong>AC:</strong> ${m.armor_class ?? "?"}</span>
          <span class="stat-chip"><strong>HP:</strong> ${m.hit_points ?? "?"} (${escapeHtml(m.hit_dice || "")})</span>
          <span class="stat-chip"><strong>Speed:</strong> ${typeof m.speed === "object" ? Object.entries(m.speed || {}).map(([k,v]) => `${k} ${v}`).join(", ") : escapeHtml(m.speed || "")}</span>
          <span class="stat-chip"><strong>CR:</strong> ${formatCR(m.challenge_rating)}${m.xp ? ` (${m.xp} XP)` : ""}</span>
        </div>
        <div class="stat-row">${abilityRow}</div>
        ${m.languages ? `<div class="stat-row"><span class="stat-chip"><strong>Languages:</strong> ${escapeHtml(m.languages)}</span></div>` : ""}
        ${(m.damage_resistances||[]).length ? `<div class="stat-row"><span class="stat-chip"><strong>Resistances:</strong> ${(m.damage_resistances||[]).join(", ")}</span></div>` : ""}
        ${(m.damage_immunities||[]).length ? `<div class="stat-row"><span class="stat-chip"><strong>Damage Immunities:</strong> ${(m.damage_immunities||[]).join(", ")}</span></div>` : ""}
        ${(m.condition_immunities||[]).length ? `<div class="stat-row"><span class="stat-chip"><strong>Condition Immunities:</strong> ${(m.condition_immunities||[]).join(", ")}</span></div>` : ""}
        ${(m.special_abilities||[]).length ? `<h4>Traits</h4>` + (m.special_abilities||[]).map((a) => `<p><strong>${escapeHtml(a.name)}.</strong> ${escapeHtml(a.desc)}</p>`).join("") : ""}
        ${(m.actions||[]).length ? `<h4>Actions</h4>` + (m.actions||[]).map((a) => `<p><strong>${escapeHtml(a.name)}.</strong> ${escapeHtml(a.desc)}</p>`).join("") : ""}
        ${(m.legendary_actions||[]).length ? `<h4>Legendary Actions</h4>` + (m.legendary_actions||[]).map((a) => `<p><strong>${escapeHtml(a.name)}.</strong> ${escapeHtml(a.desc)}</p>`).join("") : ""}
        ${m.traitsText ? `<h4>Traits</h4><div class="desc-block">${textToHtml(m.traitsText)}</div>` : ""}
        ${m.actionsText ? `<h4>Actions</h4><div class="desc-block">${textToHtml(m.actionsText)}</div>` : ""}
      `;
      return box;
    },
  });

  container.appendChild(el("hr", { class: "section-divider" }));
  container.appendChild(el("h3", {}, "Your Homebrew Monsters"));
  const hbBox = el("div");
  container.appendChild(hbBox);
  mountCrudView({
    container: hbBox,
    items: ctx.campaign.homebrewMonsters,
    itemLabel: "Homebrew Monster",
    navigateTo: ctx.navigateTo,
    onChange: ctx.save,
    summary: (m) => ({ title: m.name, sub: [m.type, m.challenge_rating ? `CR ${m.challenge_rating}` : null].filter(Boolean).join(" · ") }),
    fields: [
      { key: "name", label: "Name", type: "text", full: true },
      { key: "size", label: "Size", type: "select", options: ["Tiny","Small","Medium","Large","Huge","Gargantuan"].map((v)=>({value:v,label:v})) },
      { key: "type", label: "Type", type: "text" },
      { key: "alignment", label: "Alignment", type: "text" },
      { key: "armor_class", label: "Armor Class", type: "number" },
      { key: "hit_points", label: "Hit Points", type: "number" },
      { key: "hit_dice", label: "Hit Dice", type: "text" },
      { key: "speed", label: "Speed", type: "text", placeholder: "e.g. 30 ft., fly 60 ft." },
      { key: "challenge_rating", label: "Challenge Rating", type: "text" },
      { key: "xp", label: "XP", type: "number" },
      { key: "strength", label: "STR", type: "number" },
      { key: "dexterity", label: "DEX", type: "number" },
      { key: "constitution", label: "CON", type: "number" },
      { key: "intelligence", label: "INT", type: "number" },
      { key: "wisdom", label: "WIS", type: "number" },
      { key: "charisma", label: "CHA", type: "number" },
      { key: "languages", label: "Languages", type: "text" },
      { key: "traitsText", label: "Traits", type: "textarea", full: true },
      { key: "actionsText", label: "Actions", type: "textarea", full: true },
    ],
  });
}
