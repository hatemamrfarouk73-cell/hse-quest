# Hero rig builder

Builds `assets/hero/rig/*.png` and `js/art/hero-rig-data.js` from the approved HSE HERO sheets.

**What it does:**

- Splits the walk sheets into frames and removes the ground shadows baked into the art.
- Cuts each PPE item out of the full-PPE frames by colour: helmet, goggles, ear defenders, vest and gloves.
- Registers every layer onto the matching no-PPE frame:
  - helmet, goggles and earmuffs are aligned by the face;
  - the vest is aligned by the torso and arms;
  - each glove is aligned by its fist.
- Hides hair that would poke through the helmet.
- Scales the frames to game size.

Inputs go in the working folder:

- `noppe_01..04.png`: the no-PPE idle frames, the four cells of `assets/hero/source/idle_no_ppe_sheet.png`.
- `idle_01..04.png`: the full-PPE idle frames from `assets/hero/`.
- `walk_base.png` and `walk_ppe.png`: from `assets/hero/source/`.

Run these commands in that folder (needs numpy, scipy, opencv-python-headless and pillow):

```
python3 frames.py
python3 make_all.py
```

`make_all.py` writes `out/*.png` and `out/manifest.json`. Copy the PNGs to `assets/hero/rig/`, then regenerate `js/art/hero-rig-data.js` from the manifest.
