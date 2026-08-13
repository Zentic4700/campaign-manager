import { MONTHS, INTERCALARY, yearSequence, describeDate, isLeapYear } from "../calendar.js";
import { el, escapeHtml, uid } from "../utils.js";

function eventsFor(campaign, year, seqIndex, day) {
  return (campaign.calendarEvents || []).filter(
    (ev) => ev.year === year && ev.seqIndex === seqIndex && ev.day === day
  );
}

function isCurrent(campaign, year, seqIndex, day) {
  const wd = campaign.worldDate;
  return wd && wd.year === year && wd.seqIndex === seqIndex && wd.day === day;
}

export function renderCalendar(container, ctx) {
  const { campaign, save } = ctx;
  let displayYear = (campaign.worldDate && campaign.worldDate.year) || 1492;
  let selected = null; // {seqIndex, day}

  function render() {
    container.innerHTML = "";

    container.appendChild(el("div", { class: "view-header" }, [
      el("h2", {}, "Campaign Calendar — Calendar of Harptos"),
    ]));

    container.appendChild(el("div", { class: "card" }, [
      el("strong", {}, "Current in-game date: "),
      document.createTextNode(describeDate(campaign.worldDate) + (isLeapYear(campaign.worldDate.year) ? " (Shieldmeet year)" : "")),
    ]));

    const controls = el("div", { class: "calendar-year-controls" }, [
      el("button", { class: "btn btn-small", onclick: () => { displayYear--; render(); } }, "← Year"),
      el("strong", {}, `${displayYear} DR`),
      el("button", { class: "btn btn-small", onclick: () => { displayYear++; render(); } }, "Year →"),
      el("button", { class: "btn btn-small", onclick: () => { displayYear = campaign.worldDate.year; render(); } }, "Jump to Current Year"),
    ]);
    container.appendChild(controls);

    const seq = yearSequence(displayYear);
    const grid = el("div", { class: "calendar-grid" });

    seq.forEach((entry, seqIndex) => {
      if (entry.type === "month") {
        const monthBox = el("div", { class: "calendar-month" });
        monthBox.appendChild(el("h4", {}, entry.name));
        monthBox.appendChild(el("div", { class: "nickname" }, entry.nickname));
        const daysGrid = el("div", { class: "calendar-days" });
        for (let day = 1; day <= entry.days; day++) {
          const evs = eventsFor(campaign, displayYear, seqIndex, day);
          const cell = el("div", {
            class: "calendar-day" + (evs.length ? " has-event" : "") + (isCurrent(campaign, displayYear, seqIndex, day) ? " is-current" : ""),
            title: evs.map((e) => e.title).join(", "),
            onclick: () => { selected = { seqIndex, day }; renderDetail(); },
          }, String(day));
          daysGrid.appendChild(cell);
        }
        monthBox.appendChild(daysGrid);
        grid.appendChild(monthBox);
      } else {
        const evs = eventsFor(campaign, displayYear, seqIndex, 1);
        const box = el("div", {
          class: "calendar-intercalary" + (evs.length ? " has-event" : "") + (isCurrent(campaign, displayYear, seqIndex, 1) ? " is-current" : ""),
          onclick: () => { selected = { seqIndex, day: 1 }; renderDetail(); },
        }, entry.name);
        grid.appendChild(box);
      }
    });
    container.appendChild(grid);

    const detailBox = el("div", { class: "card", id: "cal-detail", style: "margin-top:1rem;" });
    container.appendChild(detailBox);

    function renderDetail() {
      detailBox.innerHTML = "";
      if (!selected) {
        detailBox.appendChild(el("div", { class: "muted" }, "Click a day above to view or add events."));
        return;
      }
      const dateObj = { year: displayYear, seqIndex: selected.seqIndex, day: selected.day };
      detailBox.appendChild(el("h3", {}, describeDate(dateObj)));

      detailBox.appendChild(el("button", {
        class: "btn btn-small",
        onclick: () => { campaign.worldDate = dateObj; save(); render(); },
      }, "Set as Current Campaign Date"));

      const evs = eventsFor(campaign, displayYear, selected.seqIndex, selected.day);
      const evList = el("div", { style: "margin-top:0.75rem;" });
      if (evs.length === 0) {
        evList.appendChild(el("div", { class: "muted" }, "No events marked on this day yet."));
      }
      for (const ev of evs) {
        evList.appendChild(el("div", { class: "list-item" }, [
          el("div", { class: "item-title" }, ev.title),
          ev.notes ? el("div", { class: "item-sub" }, ev.notes) : null,
          el("button", {
            class: "link-btn", style: "color:var(--accent-red);margin-top:0.3rem;",
            onclick: () => {
              campaign.calendarEvents = campaign.calendarEvents.filter((e) => e.id !== ev.id);
              save(); render(); selected = { seqIndex: selected.seqIndex, day: selected.day }; renderDetail();
            },
          }, "Remove event"),
        ]));
      }
      detailBox.appendChild(evList);

      const form = el("div", { style: "margin-top:1rem;" });
      const titleInput = el("input", { type: "text", placeholder: "Event title (e.g. Harvest Fair, eclipse, deadline)" });
      const notesInput = el("textarea", { placeholder: "Notes (optional)" });
      form.appendChild(el("div", { class: "form-field" }, [el("label", {}, "New Event"), titleInput]));
      form.appendChild(el("div", { class: "form-field" }, [el("label", {}, "Notes"), notesInput]));
      form.appendChild(el("button", {
        class: "btn btn-small",
        onclick: () => {
          if (!titleInput.value.trim()) return;
          campaign.calendarEvents.push({
            id: uid("event"),
            year: displayYear,
            seqIndex: selected.seqIndex,
            day: selected.day,
            title: titleInput.value.trim(),
            notes: notesInput.value.trim(),
          });
          save();
          render();
        },
      }, "Add Event"));
      detailBox.appendChild(form);
    }

    renderDetail();
  }

  render();
}
