# HSE HERO art

## Files

**Approved art as supplied:**

- `idle_01..04.png`: full-PPE idle frames, 543×724. They are the cells of `HSE_Idle_Sprite_Sheet.png`. They are drawn as supplied on the title screen and whenever the hero stands still wearing the full outfit.
- `source/idle_no_ppe_sheet.png`: no-PPE idle.
- `source/walk8/`: the aligned 8-frame walk in 4 PPE stages (No PPE · Helmet · Helmet + Goggles + Vest · Full PPE).
- `source/jump_sheet.png`: the 8-frame jump in 6 PPE stages (No PPE · Helmet · + Goggles · + Ear · + Vest · Full PPE).

**`rig/`:** the in-game character, built by `tools/hero-rig`.

- Per frame there is the no-PPE body (`base`), the body wearing the helmet (`base_hat`), and one layer each for
  `goggles`, `earmuffs`, `vest`, `gloves` and, in the jump set, `boots`. Idle also has a separate `helmet` layer.
- Each layer is cut from the supplied PPE stage and lined up on the body. Nothing is redrawn.
- In the jump sheet the Helmet + Goggles row is missing the goggles in some frames, so the goggles come from the Ear row.

## Animation states and the frames they use

| State | Frames used | Art still needed for a proper version |
|---|---|---|
| Idle | full outfit: the approved idle frames `idle_01..04.png` exactly as supplied, at 6 fps. Otherwise jump frames 1 and 8 (standing), swapped slowly, with each collected item as a layer | — |
| Walk | walk 1–8, advanced by distance walked | — |
| Jump | jump 3 (push-off), 4 (rising), 5 (top of the arc), chosen by vertical speed | — |
| Fall | jump 6 (coming down) | a separate falling loop is optional |
| Landing | jump 7 (crouch) for 0.12 s | — |
| Run | the walk frames, cycling faster with speed | **run cycle**, 8 frames, same 4 PPE stages as the walk |
| Interact | idle frames | **interact** (hands working a valve or panel), about 4 frames |
| Celebrate | idle frames | **celebrate** (arms up), about 4 frames |

Jump frames 1, 2 and 8 (standing / crouch before take-off) are kept in the rig but not shown: take-off in the game is instant.

## Other art that is missing

- **Ordinary work shoes for the no-PPE walk body.** It already wears brown safety boots, so collecting the boots
  changes the picture only when standing or jumping (the jump sheet has black shoes without PPE).
- **The approved idle in the other PPE stages.** With the full outfit the standing pose is the approved idle art (with the
  radio and tool pouch). Before that, the jump sheet's standing frames are used, which have no radio or pouch.
- **Mirrored "HSE" lettering.** Facing left mirrors the art, so the vest lettering reads backwards. The fix is a
  separate lettering layer, or left-facing frames.
