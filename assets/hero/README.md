# HSE HERO art

## Files

**Approved art as supplied:**

- `idle_01..04.png`: full-PPE idle frames, 543×724. They are the cells of `HSE_Idle_Sprite_Sheet.png` and are used at full size on the title screen.
- `source/idle_no_ppe_sheet.png`: no-PPE idle.
- `source/walk_no_ppe_sheet.png`: no-PPE walk.
- `source/walk_ppe_sheet.png`: walk with helmet, goggles, vest and gloves.

**`rig/`:** the in-game character, built by `tools/hero-rig`.

- Per frame there is the no-PPE body (`base`), the same body with the hair hidden under the helmet (`base_hat`), and one layer each for `helmet`, `goggles`, `earmuffs`, `vest` and `gloves`.
- The layers are cut from the approved full-PPE frames and lined up on the body. Nothing is redrawn, with one exception: the walk sheets have no ear defenders, so the walk frames reuse the ear defenders from idle frame 1, placed relative to the helmet.

## Animation states and the frames they use

| State | Frames used | Art still needed for a proper version |
|---|---|---|
| Idle | no-PPE idle 1–4 at 6 fps | — |
| Walk | no-PPE walk 1–6, advanced by distance walked | — |
| Run | the walk frames, cycling faster with speed | **run cycle** (no PPE + PPE), about 6 frames |
| Jump | walk frame 3 (one leg lifted) | **jump / rising pose** (no PPE + PPE) |
| Fall | walk frame 2 (stride) | **falling pose** (no PPE + PPE) |
| Interact | idle frames | **interact** (hands working a valve or panel), about 4 frames |
| Celebrate | idle frames | **celebrate** (arms up), about 4 frames |

## Other art that is missing

- **Ordinary work shoes for the no-PPE body.** Every no-PPE frame supplied already wears brown safety boots, so collecting the safety boots counts in the game but can't change the picture.
- **Ear defenders in the walk sheet.** They are currently copied from the idle art.
- **Matching frames for each new state.** Every state in the table needs a no-PPE frame plus a full-PPE frame in exactly the same pose, the same pair as the walk sheets.
- **Mirrored "HSE" lettering.** Facing left mirrors the art, so the vest lettering reads backwards. The fix is a separate lettering layer, or left-facing frames.
