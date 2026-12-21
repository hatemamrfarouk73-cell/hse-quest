# Hero rig builder

Builds `assets/hero/rig/*.png` and `js/art/hero-rig-data.js` from the approved HSE HERO art.

**What it does:**

- Cleans the supplied frames: removes the sheet background, baked-in ground shadows, number labels and row lines.
- Cuts each PPE item out of the PPE stages by colour: helmet, goggles, ear defenders, vest, gloves and boots.
- Registers every layer onto the matching no-PPE frame (legs for the whole figure, then face, torso or fist per item).
- Hides hair that would poke through the helmet (idle). In the walk and jump sets the supplied Helmet stage is the body.
- Scales the frames to game size, so that the standing height matches in every set.

**Inputs, copied into one working folder:**

- `noppe_01..04.png`: the four cells of `assets/hero/source/idle_no_ppe_sheet.png`.
- `idle_01..04.png`: the full-PPE idle frames from `assets/hero/`.
- The walk frames: run `python3 prep_walk.py <path to assets/hero/source/walk8>`.
- The jump frames: run `python3 prep_jump.py <path to assets/hero/source/jump_sheet.png>`.

**Build** (needs numpy, scipy, opencv-python-headless and pillow):

```
python3 make_all.py
python3 add_jump.py
```

`make_all.py` writes the idle and walk layers to `out/*.png` and `out/manifest.json`; `add_jump.py` adds the jump set to both.
Copy the PNGs to `assets/hero/rig/`, then regenerate `js/art/hero-rig-data.js` from the manifest
(`H.HERO_RIG = <manifest JSON>;`).
