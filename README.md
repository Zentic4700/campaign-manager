# Campaign Codex

A single-page campaign manager for D&D 5e Dungeon Masters: track locations, NPCs,
factions, and items; browse the full 5e SRD (spells, classes, races, monsters) and
add your own homebrew; log sessions, track quests, and prep for game day; keep a
party roster; and mark events on an in-world Calendar of Harptos (the standard
Forgotten Realms calendar).

It's a static site — plain HTML/CSS/JavaScript, no build step, no backend. Your
campaign data is stored in your browser's local storage, and you can export/import
it as a JSON file at any time (use this for backups or to move a campaign to
another device).

## Running it locally

Because the app loads its reference data files with `fetch()`, opening
`index.html` directly by double-clicking it won't work in most browsers (they
block `fetch` on local `file://` pages). Serve the folder instead:

```bash
cd campaign-manager
python3 -m http.server 8000
# then open http://localhost:8000 in your browser
```

Any other static file server works too (`npx serve`, VS Code's "Live Server"
extension, etc).

## Putting it on GitHub Pages

This gives you a permanent URL you can open from any device, with no local
server needed.

1. Create a new repository on GitHub (public, unless you're on a GitHub plan
   that supports private Pages sites).
2. From inside this folder:
   ```bash
   git init
   git add .
   git commit -m "Initial campaign manager"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
3. On GitHub, go to your repo's **Settings → Pages**, and under "Build and
   deployment" set **Source** to "Deploy from a branch", branch `main`,
   folder `/ (root)`. Save.
4. After a minute or two, your site will be live at
   `https://<your-username>.github.io/<your-repo>/`.

Any time you want to update the live site, commit and push your changes again.

## How your data is stored

- Everything you enter (locations, NPCs, items, session logs, calendar
  events, etc.) is saved to your browser's local storage, scoped to whichever
  URL you're using (so `localhost` and your GitHub Pages URL are treated as
  separate storage — pick one to use day-to-day).
- Local storage is **per browser, per device**. It is not synced anywhere.
  Use the **Export JSON** button regularly to download a backup, and
  **Import JSON** to load a campaign on a different browser/device.
- You can run multiple campaigns from the same page — use the campaign
  switcher in the top bar to create, rename, delete, or switch between them.

## Updating the SRD reference data

The `data/srd/*.json` files were generated from the official D&D 5e SRD
content published at [github.com/5e-bits/5e-database](https://github.com/5e-bits/5e-database)
(the same open dataset behind [dnd5eapi.co](https://www.dnd5eapi.co/)), using
`scripts/build-srd-data.py`. To regenerate them (e.g. after that project
updates its data):

```bash
git clone --depth 1 https://github.com/5e-bits/5e-database.git /tmp/srd-data
python3 scripts/build-srd-data.py /tmp/srd-data/src/2014/en data/srd
```

## Content & licensing

The reference spells, classes, races, and monsters are 5e SRD content,
released by Wizards of the Coast under the Open Gaming License / Creative
Commons license for reuse. Everything you personally add (locations, NPCs,
homebrew spells/monsters, session notes, etc.) is your own content and stays
in your browser/export files — it's never sent anywhere.

## Project structure

```
index.html            App shell and layout
css/styles.css         Theme
js/
  app.js                Router + header wiring
  storage.js             Campaign persistence (localStorage, export/import)
  srdData.js              Fetches/caches the SRD reference JSON
  calendar.js             Calendar of Harptos logic
  crud.js                  Generic list+detail editor used by most modules
  views/                   One file per section (world, reference, sessions, etc.)
data/srd/               Trimmed SRD reference data (spells, classes, races, monsters)
scripts/build-srd-data.py  Regenerates data/srd/ from the source dataset
```

## Ideas for later

- Multi-select tagging/linking (e.g. a quest tied to several locations)
- Printable/PDF export of a Game Day Prep sheet
- Homebrew subclasses/backgrounds
- Real-world session scheduler alongside the in-world calendar
