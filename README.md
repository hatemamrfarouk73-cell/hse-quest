# HSE Quest — 2D Safety Platformer

A browser-based 2D side-scrolling platformer for oil-and-gas HSE training. You play the site HSE engineer: collect PPE, report hazards, complete safety task stations, reach checkpoints, and finish two levels with a scored debrief.

**Play online:** https://hatemamrfarouk73-cell.github.io/hse-quest/ (GitHub Pages)

**Single-file version:** `HSE-Quest.html` bundles the whole game in one file (rebuild with `python3 build-single.py`).

**Run it:** open `index.html` in a browser. No build step, no backend, no internet needed. If your browser blocks local files, serve the folder (`python3 -m http.server`) and open `http://localhost:8000`.

## Important: art is placeholder
No original HSE Quest source or approved art was supplied (the handoff zip held only `GAME_BRIEF.md` and a static starter `index.html`). Every visual is **code-drawn vector placeholder art**. Each asset is one named draw function, so approved art can replace it one piece at a time:

| Asset | Where |
|---|---|
| Player (HSE engineer, PPE shown as collected) | `js/art/art-player.js` → `drawPlayer` |
| PPE icons / pickups | `js/art/art-player.js` → `drawPPEIcon`, `drawPPEPickup` |
| Hazards (one `case` per type) | `js/art/art-objects.js` → `drawHazard` |
| Task stations, checkpoints, gates, muster point | `js/art/art-objects.js` |
| Parallax refinery background, ground, platforms, props | `js/art/art-world.js` |

To use image sprites, replace a function body with `ctx.drawImage(...)` using a local image file.

## Controls
A/← and D/→ move · Space/W/↑ jump · Shift sprint · E interact/report · P/Esc pause · M sound. In dialogs: 1–6 to choose, Enter to confirm. On touch devices, on-screen buttons appear automatically.

## Structure
```
index.html          page shell + HUD
css/style.css
js/util.js          constants (physics tuning) + helpers
js/input.js         keyboard + touch → actions
js/audio.js         synthesized sound effects
js/save.js          localStorage progression + checkpoint saves
js/data/content.js  PPE, hazard and task/quiz content (edit training text here)
js/data/levels.js   level layouts (pure data)
js/art/*.js         all rendering (placeholder art)
js/world.js         level runtime: solids, one-way + moving platforms, objects
js/player.js        player physics (delta time, coyote time, jump buffer) + camera
js/missions.js      scoring, safety rating, medals, debrief, snapshots
js/ui.js            HUD, prompts, decision dialogs, briefing/pause/debrief
js/game.js          state machine + requestAnimationFrame loop
```

## Design rules implemented from the brief
- Hazards are **amber/red** (`E — REPORT`): identify the hazard, then choose a control. Wrong answers lower the safety rating. Hazards in your path (excavation, live cable, spill, suspended load) are impassable until controlled, and walking into one is an incident.
- Tasks are **green** (ring + beacon, `E — INTERACT`): choice, ordered-sequence (LOTO, spill response) and checklist mini-games.
- No unsafe shortcut is rewarded: gaps and arc zones are sized so they can't be jumped, and optional routes are safe and give bonus PPE/notes.
- Medals depend on the safety rating (Gold ≥ 90 % with no incidents, Silver ≥ 75 %, Bronze ≥ 55 %). Time is a small capped bonus.
- Level 2 unlocks automatically, and the debrief has a **Continue** button that goes straight to it.

Developer hook: add `?debug=1` to the URL to expose `HSE.debug` (teleport/state inspection) for testing.
