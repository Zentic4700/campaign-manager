#!/usr/bin/env python3
"""
Builds the trimmed SRD reference data files used by the campaign manager app
from the source data published at https://github.com/5e-bits/5e-database
(the open dataset that also powers dnd5eapi.co).

That repo publishes the official D&D 5e SRD content (Open Gaming License /
Creative Commons content released by Wizards of the Coast) as JSON. This
script pulls the fields the app actually displays and writes smaller,
flatter files into data/srd/.

Usage:
    git clone --depth 1 https://github.com/5e-bits/5e-database.git /tmp/srd-data
    python3 scripts/build-srd-data.py /tmp/srd-data/src/2014/en data/srd
"""
import json
import os
import sys


def load(src_dir, filename):
    with open(os.path.join(src_dir, filename), encoding="utf-8") as f:
        return json.load(f)


def joined(lst):
    if not lst:
        return ""
    return "\n\n".join(lst)


def build_spells(src_dir):
    spells = load(src_dir, "5e-SRD-Spells.json")
    out = []
    for s in spells:
        out.append({
            "index": s["index"],
            "name": s["name"],
            "level": s.get("level", 0),
            "school": s.get("school", {}).get("name", ""),
            "casting_time": s.get("casting_time", ""),
            "range": s.get("range", ""),
            "components": ", ".join(s.get("components", [])),
            "material": s.get("material", ""),
            "duration": s.get("duration", ""),
            "concentration": s.get("concentration", False),
            "ritual": s.get("ritual", False),
            "classes": [c["name"] for c in s.get("classes", [])],
            "desc": joined(s.get("desc", [])),
            "higher_level": joined(s.get("higher_level", [])),
        })
    out.sort(key=lambda x: (x["level"], x["name"]))
    return out


def build_classes(src_dir):
    classes = load(src_dir, "5e-SRD-Classes.json")
    out = []
    for c in classes:
        out.append({
            "index": c["index"],
            "name": c["name"],
            "hit_die": c.get("hit_die"),
            "saving_throws": [p["name"] for p in c.get("saving_throws", [])],
            "proficiencies": [p["name"] for p in c.get("proficiencies", [])],
            "proficiency_choices_desc": [
                pc.get("desc", "") for pc in c.get("proficiency_choices", [])
            ],
            "spellcasting_ability": (c.get("spellcasting") or {}).get("spellcasting_ability", {}).get("name", ""),
            "subclasses": [sc["name"] for sc in c.get("subclasses", [])],
        })
    out.sort(key=lambda x: x["name"])
    return out


def build_races(src_dir):
    races = load(src_dir, "5e-SRD-Races.json")
    out = []
    for r in races:
        out.append({
            "index": r["index"],
            "name": r["name"],
            "speed": r.get("speed"),
            "ability_bonuses": [
                {"ability": ab["ability_score"]["name"], "bonus": ab["bonus"]}
                for ab in r.get("ability_bonuses", [])
            ],
            "size": r.get("size", ""),
            "size_description": r.get("size_description", ""),
            "age": r.get("age", ""),
            "alignment": r.get("alignment", ""),
            "language_desc": r.get("language_desc", ""),
            "languages": [l["name"] for l in r.get("languages", [])],
            "traits": [t["name"] for t in r.get("traits", [])],
            "subraces": [s["name"] for s in r.get("subraces", [])],
            "starting_proficiencies": [p["name"] for p in r.get("starting_proficiencies", [])],
        })
    out.sort(key=lambda x: x["name"])
    return out


def build_monsters(src_dir):
    monsters = load(src_dir, "5e-SRD-Monsters.json")
    out = []
    for m in monsters:
        ac = m.get("armor_class") or []
        ac_val = ac[0].get("value") if ac else None
        out.append({
            "index": m["index"],
            "name": m["name"],
            "size": m.get("size", ""),
            "type": m.get("type", ""),
            "alignment": m.get("alignment", ""),
            "armor_class": ac_val,
            "hit_points": m.get("hit_points"),
            "hit_dice": m.get("hit_dice", ""),
            "speed": m.get("speed", {}),
            "strength": m.get("strength"),
            "dexterity": m.get("dexterity"),
            "constitution": m.get("constitution"),
            "intelligence": m.get("intelligence"),
            "wisdom": m.get("wisdom"),
            "charisma": m.get("charisma"),
            "challenge_rating": m.get("challenge_rating"),
            "xp": m.get("xp"),
            "senses": m.get("senses", {}),
            "languages": m.get("languages", ""),
            "damage_vulnerabilities": m.get("damage_vulnerabilities", []),
            "damage_resistances": m.get("damage_resistances", []),
            "damage_immunities": m.get("damage_immunities", []),
            "condition_immunities": [c["name"] for c in m.get("condition_immunities", [])],
            "special_abilities": [
                {"name": a.get("name", ""), "desc": a.get("desc", "")}
                for a in m.get("special_abilities", [])
            ],
            "actions": [
                {"name": a.get("name", ""), "desc": a.get("desc", "")}
                for a in m.get("actions", [])
            ],
            "legendary_actions": [
                {"name": a.get("name", ""), "desc": a.get("desc", "")}
                for a in m.get("legendary_actions", [])
            ],
        })
    out.sort(key=lambda x: (x["challenge_rating"] if x["challenge_rating"] is not None else 0, x["name"]))
    return out


def main():
    if len(sys.argv) != 3:
        print(__doc__)
        sys.exit(1)
    src_dir, out_dir = sys.argv[1], sys.argv[2]
    os.makedirs(out_dir, exist_ok=True)

    builders = {
        "spells.json": build_spells,
        "classes.json": build_classes,
        "races.json": build_races,
        "monsters.json": build_monsters,
    }
    for filename, fn in builders.items():
        data = fn(src_dir)
        out_path = os.path.join(out_dir, filename)
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        print(f"wrote {out_path} ({len(data)} entries, {os.path.getsize(out_path)} bytes)")


if __name__ == "__main__":
    main()
