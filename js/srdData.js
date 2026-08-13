// Loads and caches the official 5e SRD reference data (spells, classes,
// races, monsters), fetched once from data/srd/*.json. That data is sourced
// from https://github.com/5e-bits/5e-database, an open compilation of the
// Open Gaming/Creative Commons SRD content (see README for details).

const cache = {};

async function loadJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to load ${path}: ${res.status}`);
  return res.json();
}

async function getData(key, path) {
  if (!cache[key]) {
    cache[key] = await loadJson(path);
  }
  return cache[key];
}

export const getSpells = () => getData("spells", "data/srd/spells.json");
export const getClasses = () => getData("classes", "data/srd/classes.json");
export const getRaces = () => getData("races", "data/srd/races.json");
export const getMonsters = () => getData("monsters", "data/srd/monsters.json");

// Merges SRD entries with a campaign's homebrew entries of the same shape,
// tagging homebrew ones so the UI can badge them.
export function withHomebrew(srdList, homebrewList) {
  const srd = srdList.map((x) => ({ ...x, homebrew: false }));
  const home = (homebrewList || []).map((x) => ({ ...x, homebrew: true }));
  return [...srd, ...home];
}
