// Generic two-pane (list + detail form) CRUD view builder, used by the
// World, Session Tools, and Party modules so each of those files only has
// to describe *what* fields an entity has, not how to render list/detail
// UI for it.
//
// config = {
//   container: HTMLElement,
//   items: array (campaign.locations, campaign.npcs, ...),
//   itemLabel: "Location",
//   fields: [{ key, label, type: 'text'|'textarea'|'number'|'checkbox'|'select'|'select-ref',
//              options?: array of {value,label} (for 'select'),
//              refList?: () => array of {id, name} (for 'select-ref'),
//              refRoute?: string hash to jump to on the "view" link,
//              full?: boolean, placeholder?: string }],
//   summary: (item) => { title, sub } for the list row,
//   onChange: () => void   // called after any create/update/delete so the caller can persist
//   navigateTo: (hash) => void
//   preselectId?: string
// }
import { uid, escapeHtml, el, byName } from "./utils.js";

export function mountCrudView(config) {
  const { container, items, itemLabel, fields, summary, onChange, navigateTo } = config;
  let selectedId = config.preselectId || null;
  let filterText = "";
  let creatingNew = false;

  function render() {
    container.innerHTML = "";

    const wrap = el("div", { class: "two-pane" });

    // ---- List pane ----
    const listPane = el("div", { class: "pane-list" });
    const searchRow = el("div", { class: "view-toolbar" }, [
      el("input", {
        class: "search-input",
        type: "text",
        placeholder: `Search ${itemLabel.toLowerCase()}s...`,
        value: filterText,
        oninput: (e) => { filterText = e.target.value; renderList(); },
      }),
      el("button", { class: "btn btn-small", onclick: () => { creatingNew = true; selectedId = null; render(); } }, `+ Add ${itemLabel}`),
    ]);
    listPane.appendChild(searchRow);
    const listBox = el("div", { id: "crud-list-box" });
    listPane.appendChild(listBox);

    function renderList() {
      listBox.innerHTML = "";
      const filtered = items
        .filter((it) => !filterText || JSON.stringify(it).toLowerCase().includes(filterText.toLowerCase()))
        .sort(byName);
      if (filtered.length === 0) {
        listBox.appendChild(el("div", { class: "empty-state" }, `No ${itemLabel.toLowerCase()}s yet.`));
        return;
      }
      for (const item of filtered) {
        const s = summary(item);
        const row = el("div", {
          class: "list-item" + (item.id === selectedId ? " active" : ""),
          onclick: () => { selectedId = item.id; creatingNew = false; render(); },
        }, [
          el("div", { class: "item-title" }, s.title || "(unnamed)"),
          s.sub ? el("div", { class: "item-sub" }, s.sub) : null,
        ]);
        listBox.appendChild(row);
      }
    }
    renderList();

    // ---- Detail pane ----
    const detailPane = el("div", { class: "pane-detail" });
    if (creatingNew || selectedId) {
      const item = creatingNew ? {} : items.find((i) => i.id === selectedId);
      if (item) {
        detailPane.appendChild(buildForm(item, creatingNew));
      } else {
        detailPane.appendChild(el("div", { class: "empty-state" }, "That entry no longer exists."));
      }
    } else {
      detailPane.appendChild(el("div", { class: "empty-state" }, `Select a ${itemLabel.toLowerCase()} from the list, or add a new one.`));
    }

    wrap.appendChild(listPane);
    wrap.appendChild(detailPane);
    container.appendChild(wrap);
  }

  function buildForm(item, isNew) {
    const card = el("div", { class: "card" });
    card.appendChild(el("h3", {}, isNew ? `New ${itemLabel}` : (summary(item).title || itemLabel)));

    const formGrid = el("div", { class: "form-grid" });
    const inputs = {};

    for (const f of fields) {
      const fieldWrap = el("div", { class: "form-field" + (f.full ? " full" : "") });
      fieldWrap.appendChild(el("label", {}, f.label));
      let input;
      const currentVal = item[f.key] ?? (f.type === "checkbox" ? false : "");

      if (f.type === "textarea") {
        input = el("textarea", { placeholder: f.placeholder || "" });
        input.value = currentVal;
      } else if (f.type === "checkbox") {
        input = el("input", { type: "checkbox" });
        input.checked = !!currentVal;
      } else if (f.type === "select") {
        input = el("select", {});
        input.appendChild(el("option", { value: "" }, "--"));
        for (const opt of f.options || []) {
          const o = el("option", { value: opt.value }, opt.label);
          if (String(currentVal) === String(opt.value)) o.selected = true;
          input.appendChild(o);
        }
      } else if (f.type === "select-ref") {
        input = el("select", {});
        input.appendChild(el("option", { value: "" }, "(none)"));
        const refItems = (f.refList() || []).slice().sort(byName);
        for (const opt of refItems) {
          const o = el("option", { value: opt.id }, opt.name || "(unnamed)");
          if (String(currentVal) === String(opt.id)) o.selected = true;
          input.appendChild(o);
        }
        if (f.refRoute && currentVal) {
          const viewLink = el("button", {
            type: "button",
            class: "link-btn",
            style: "margin-top:0.2rem;display:block;",
            onclick: () => navigateTo(`${f.refRoute}?select=${encodeURIComponent(currentVal)}`),
          }, "→ open linked entry");
          fieldWrap.appendChild(input);
          inputs[f.key] = input;
          fieldWrap.appendChild(viewLink);
          formGrid.appendChild(fieldWrap);
          continue;
        }
      } else if (f.type === "number") {
        input = el("input", { type: "number", placeholder: f.placeholder || "" });
        input.value = currentVal;
      } else {
        input = el("input", { type: "text", placeholder: f.placeholder || "" });
        input.value = currentVal;
      }
      inputs[f.key] = input;
      fieldWrap.appendChild(input);
      formGrid.appendChild(fieldWrap);
    }
    card.appendChild(formGrid);

    const actions = el("div", { class: "form-actions" });
    actions.appendChild(el("button", {
      class: "btn",
      onclick: () => {
        const updated = { ...item };
        if (isNew) updated.id = uid(itemLabel.toLowerCase());
        for (const f of fields) {
          const input = inputs[f.key];
          if (f.type === "checkbox") updated[f.key] = input.checked;
          else if (f.type === "number") updated[f.key] = input.value === "" ? null : Number(input.value);
          else updated[f.key] = input.value;
        }
        if (isNew) {
          items.push(updated);
        } else {
          Object.assign(item, updated);
        }
        selectedId = updated.id;
        creatingNew = false;
        onChange();
        render();
      },
    }, isNew ? "Create" : "Save Changes"));

    if (!isNew) {
      actions.appendChild(el("button", {
        class: "btn btn-danger",
        onclick: () => {
          if (!confirm(`Delete this ${itemLabel.toLowerCase()}? This cannot be undone.`)) return;
          const idx = items.findIndex((i) => i.id === item.id);
          if (idx >= 0) items.splice(idx, 1);
          selectedId = null;
          onChange();
          render();
        },
      }, "Delete"));
    }
    actions.appendChild(el("button", {
      class: "btn btn-ghost",
      style: "color:var(--ink);border-color:var(--ink-light);",
      onclick: () => { creatingNew = false; selectedId = isNew ? null : item.id; render(); },
    }, "Cancel"));

    card.appendChild(actions);
    return card;
  }

  render();
}
