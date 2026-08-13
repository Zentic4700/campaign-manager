// The Harptos calendar (Calendar of Harptos), the standard reckoning used
// across the Forgotten Realms. 12 months of 30 days each, plus 5 named
// intercalary (single-day) festivals, plus Shieldmeet, an extra festival
// day added every 4th year. Years are counted in Dalereckoning (DR).
//
// This module builds an ordered "sequence" of the year's days so the UI can
// render a normal-looking set of month grids while still accounting for the
// festival days that fall between months.

export const MONTHS = [
  { id: "hammer", name: "Hammer", nickname: "Deepwinter", days: 30 },
  { id: "alturiak", name: "Alturiak", nickname: "The Claw of Winter", days: 30 },
  { id: "ches", name: "Ches", nickname: "The Claw of the Sunsets", days: 30 },
  { id: "tarsakh", name: "Tarsakh", nickname: "The Claw of the Storms", days: 30 },
  { id: "mirtul", name: "Mirtul", nickname: "The Melting", days: 30 },
  { id: "kythorn", name: "Kythorn", nickname: "The Time of Flowers", days: 30 },
  { id: "flamerule", name: "Flamerule", nickname: "Summertide", days: 30 },
  { id: "eleasis", name: "Eleasis", nickname: "Highsun", days: 30 },
  { id: "eleint", name: "Eleint", nickname: "The Fading", days: 30 },
  { id: "marpenoth", name: "Marpenoth", nickname: "Leaffall", days: 30 },
  { id: "uktar", name: "Uktar", nickname: "The Rotting", days: 30 },
  { id: "nightal", name: "Nightal", nickname: "The Drawing Down", days: 30 },
];

// Intercalary (festival) days, keyed by which month they follow.
// afterMonthId: null means "before the first month" (not used here).
export const INTERCALARY = [
  { id: "midwinter", name: "Midwinter", afterMonthId: "hammer" },
  { id: "greengrass", name: "Greengrass", afterMonthId: "ches" },
  { id: "midsummer", name: "Midsummer", afterMonthId: "flamerule" },
  { id: "shieldmeet", name: "Shieldmeet", afterMonthId: "flamerule", leapOnly: true },
  { id: "highharvestide", name: "Highharvestide", afterMonthId: "eleint" },
  { id: "feast_of_the_moon", name: "Feast of the Moon", afterMonthId: "uktar" },
];

export function isLeapYear(year) {
  // Simplified: Shieldmeet falls every 4th year (matches most published
  // Harptos reckonings closely enough for campaign-tracking purposes).
  return year % 4 === 0;
}

// Builds the ordered sequence of entries for a given year:
// [{type:'month', id, name, days}, {type:'intercalary', id, name}, ...]
export function yearSequence(year) {
  const seq = [];
  for (const month of MONTHS) {
    seq.push({ type: "month", ...month });
    for (const fest of INTERCALARY) {
      if (fest.afterMonthId !== month.id) continue;
      if (fest.leapOnly && !isLeapYear(year)) continue;
      seq.push({ type: "intercalary", id: fest.id, name: fest.name, days: 1 });
    }
  }
  return seq;
}

// A "date" in this app is {year, seqIndex, day} where seqIndex indexes into
// yearSequence(year), and day is 1-based within that entry (always 1 for
// intercalary days).
export function describeDate(date) {
  const seq = yearSequence(date.year);
  const entry = seq[date.seqIndex];
  if (!entry) return `Unknown date, ${date.year} DR`;
  if (entry.type === "intercalary") {
    return `${entry.name}, ${date.year} DR`;
  }
  const tenday = Math.floor((date.day - 1) / 10) + 1;
  return `${ordinal(date.day)} of ${entry.name}, ${date.year} DR (${tenday === 1 ? "1st" : tenday === 2 ? "2nd" : "3rd"} tenday)`;
}

function ordinal(n) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

// Total ordinal position of a date within its year, for sorting/comparison.
export function dateOrdinal(date) {
  const seq = yearSequence(date.year);
  let total = 0;
  for (let i = 0; i < date.seqIndex; i++) total += seq[i].days;
  return date.year * 100000 + total + date.day;
}

export function compareDates(a, b) {
  return dateOrdinal(a) - dateOrdinal(b);
}

export function defaultDate() {
  return { year: 1492, seqIndex: 0, day: 1 };
}
