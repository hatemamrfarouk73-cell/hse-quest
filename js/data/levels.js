// HSE Quest — level definitions. Pure data, no rendering.
// Coordinates are world pixels; GROUND (y=470) is the walkway surface. Solids are top-left rects.
(function (H) {
  'use strict';
  const G = H.CFG.GROUND;
  // Safety-token layout helpers: a straight row, or an arc (jump-shaped) of n tokens.
  const row = (x, y, n, dx) => Array.from({ length: n }, (_, i) => ({ x: x + i * (dx || 45), y }));
  const arc = (x, y, n, dx, h) => Array.from({ length: n }, (_, i) => ({ x: x + i * dx, y: y - Math.sin(Math.PI * i / (n - 1)) * h }));
  const tokens = (...groups) => [].concat(...groups);

  H.LEVELS = [null, {
    id: 1, code: 'MISSION 01', name: 'Site Safety Walk', width: 7000, seed: 11, sky: 'morning',
    briefing: {
      text: 'You are the HSE engineer on today’s site safety walk at the refinery. Collect and check your PPE, report every hazard you find, complete the safety task stations and reach the muster point.',
      objectives: [
        'Collect the required PPE (hard hat, goggles, vest, gloves, boots)',
        'Report AMBER hazards — press E, identify them and choose the correct control',
        'Complete GREEN task stations — press E',
        'Touch the flags to save checkpoints',
        'Respond to the emergency and evacuate to the muster point'
      ],
      tip: 'Hazards in your path must be controlled before you pass. Walking into one is an incident.'
    },
    requiredPPE: ['hardhat', 'goggles', 'vest', 'gloves', 'boots'],
    carryPPE: false,
    zones: [
      { name: 'Site Entry', x0: 0, x1: 1500, hint: 'Collect your PPE, then complete the green PPE STATION to open the site gate.' },
      { name: 'Pipe Rack', x0: 1500, x1: 3000, hint: 'Pick up goggles and gloves. The upper catwalk (take the lift) is an optional bonus route.' },
      { name: 'Excavation Area', x0: 3000, x1: 4300, hint: 'Complete the excavation inspection and report the open trench before you cross.' },
      { name: 'Electrical Area', x0: 4300, x1: 5500, hint: 'Report the live cable, then complete LOTO to open the permit gate.' },
      { name: 'Emergency Zone', x0: 5500, x1: 7000, hint: 'Control the spill, respond to the fire and evacuate to the MUSTER POINT.' }
    ],
    groundGaps: [{ x0: 3440, x1: 3760, kind: 'trench' }],
    solids: [
      { x: 560, y: G - 60, w: 70, h: 60, kind: 'crate' },
      { x: 740, y: G - 70, w: 100, h: 70, kind: 'crate' },
      { x: 840, y: G - 130, w: 70, h: 130, kind: 'crate' },
      { x: 1560, y: G - 60, w: 80, h: 60, kind: 'block' },
      { x: 2280, y: G - 70, w: 100, h: 70, kind: 'block' },
      { x: 4980, y: G - 60, w: 90, h: 60, kind: 'cabletray' },
      { x: 6560, y: G - 50, w: 90, h: 50, kind: 'pipes' }
    ],
    catwalks: [
      { x: 1660, y: G - 130, w: 400 },
      { x: 2190, y: G - 260, w: 530 },
      { x: 3790, y: G - 140, w: 360, walkway: true }
    ],
    movers: [
      { id: 'lift1', kind: 'lift', x: 2080, y: G - 130, w: 90, axis: 'y', dist: -130, move: 1.6, wait: 1.2 }
    ],
    ppe: [
      { id: 'hardhat', x: 390, y: G - 42 },
      { id: 'vest', x: 875, y: G - 172 },
      { id: 'boots', x: 1010, y: G - 42 },
      { id: 'goggles', x: 1860, y: G - 42 },
      { id: 'gloves', x: 2330, y: G - 112 },
      { id: 'hearing', x: 2430, y: G - 302, bonus: true }
    ],
    hazards: [
      { id: 'h_house', type: 'housekeeping', x: 1070, w: 130, blocking: false },
      { id: 'h_scaf', type: 'scaffold', x: 2760, w: 130, blocking: false },
      { id: 'h_exc', type: 'excavation', x: 3440, w: 320, blocking: true, requiresTask: 't_exc' },
      { id: 'h_elec', type: 'electrical', x: 4560, w: 110, blocking: true },
      { id: 'h_spill', type: 'spill', x: 5620, w: 320, blocking: true }
    ],
    tasks: [
      { id: 't_ppe', type: 'ppe_station', x: 1300, mandatory: true },
      { id: 't_exc', type: 'excavation_inspection', x: 3200, mandatory: true },
      { id: 't_loto', type: 'loto', x: 4870, mandatory: true },
      { id: 't_fire', type: 'fire_response', x: 6160, mandatory: true }
    ],
    checkpoints: [{ x: 120 }, { x: 1470 }, { x: 2960 }, { x: 4180 }, { x: 5370 }],
    gates: [
      { id: 'g_site', x: 1410, requires: 't_ppe', label: 'SITE ACCESS — PPE CHECK REQUIRED' },
      { id: 'g_permit', x: 5150, requires: 't_loto', label: 'PERMIT GATE — LOTO REQUIRED' }
    ],
    bonuses: [
      { id: 'b_pipes', x: 2640, y: G - 305, fact: 'pipes', xp: 40 },
      { id: 'b_ladder', x: 1720, y: G - 175, fact: 'ladder', xp: 30 },
      { id: 'b_muster', x: 4070, y: G - 42, fact: 'muster', xp: 30 }
    ],
    signs: [
      { x: 240, kind: 'tutorial', text: 'A / D  or  ← →  to move', touchText: '◀ ▶ buttons to move' },
      { x: 480, kind: 'tutorial', text: 'SPACE / W / ↑  to jump', touchText: '▲ button to jump' },
      { x: 1003, kind: 'tutorial', text: 'AMBER ⚠ = HAZARD · E' },
      { x: 1980, low: true, kind: 'tutorial', text: 'Lift ↑ bonus route · SHIFT to sprint', touchText: 'Lift ↑ bonus route · RUN to sprint' },
      { x: 3330, kind: 'warn', text: 'DANGER · EXCAVATION' },
      { x: 4440, kind: 'warn', text: 'DANGER · HIGH VOLTAGE' },
      { x: 6380, kind: 'info', text: 'ESCAPE ROUTE →' }
    ],
    vents: [
      { id: 'v1', x: 6420, w: 70, on: 1.1, off: 1.9, warn: 0.8, offset: 0 }
    ],
    decor: [
      { type: 'cabin', x: 10 }, { type: 'windsock', x: 640 },
      { type: 'pipeSupport', x: 1700 }, { type: 'pipeSupport', x: 2000 },
      { type: 'excavator', x: 3900 }, { type: 'spoil', x: 3800 },
      { type: 'substation', x: 4250 }, { type: 'mcc', x: 4800 },
      { type: 'pump', x: 5990, fire: true }, { type: 'fence', x: 5960, w: 120 },
      { type: 'alarmPost', x: 6230 }
    ],
    // Moving hazards: touching one is a near miss. Linked ones stop once that hazard is controlled.
    dynamics: [
      { type: 'drums', x: 2180, dir: -1, travel: 470, speed: 150, every: 2.8, offset: 1.6, linked: 'h_house' },
      { type: 'drop', x: 2825, topY: G - 232, every: 2.6, warn: 0.9, linked: 'h_scaf' },
      { type: 'forklift', x0: 3830, x1: 4000, speed: 115, pause: 1.4 }
    ],
    tokens: tokens(
      row(170, 430, 4), arc(520, 380, 5, 40, 40), row(760, 360, 2),
      arc(1530, 370, 4, 40, 30), row(1770, 300, 6),
      row(2250, 170, 3), row(2500, 170, 3), row(2420, 430, 4),
      row(3010, 430, 3), row(3500, 410, 5, 50), row(3830, 290, 6, 50),
      row(4320, 430, 4), row(4700, 430, 3), arc(4950, 370, 4, 40, 25),
      row(5200, 430, 3), row(5420, 430, 4), row(6250, 430, 3), arc(6540, 380, 4, 40, 25)
    ),
    fireTriggerX: 6060,
    timed: { task: 't_fire', seconds: 40, label: 'EVACUATE TO THE MUSTER POINT' },
    finish: { x: 6800, kind: 'muster', requires: ['t_ppe', 't_exc', 't_loto', 't_fire'] }
  }, {
    id: 2, code: 'MISSION 02', name: 'Turnaround Maintenance', width: 6300, seed: 29, sky: 'sunset',
    briefing: {
      text: 'Level 2 unlocked. The unit is in turnaround: compressors running, heavy lifts and tank-farm work. Enter the noise area correctly, check the lift plan, respond to a leak and hand the permit back safely.',
      objectives: [
        'Wear all six PPE items, including hearing protection',
        'Report AMBER hazards (rotating equipment, suspended load, housekeeping, scaffold)',
        'Complete the NOISE, LIFT PLAN, SPILL RESPONSE and PERMIT HANDBACK stations',
        'Cross the sump on the trolley bridge — or take the safe upper pipe bridge',
        'Reach the CONTROL ROOM to finish'
      ],
      tip: 'Moving platforms flash amber before they change direction.'
    },
    requiredPPE: ['hardhat', 'goggles', 'vest', 'gloves', 'boots', 'hearing'],
    carryPPE: true,
    zones: [
      { name: 'Compressor House', x0: 0, x1: 1600, hint: 'High-noise area: collect hearing protection and complete the NOISE AREA ENTRY check.' },
      { name: 'Lifting Zone', x0: 1600, x1: 3200, hint: 'Check the lift plan, then report the suspended load. Cross the sump safely.' },
      { name: 'Tank Farm', x0: 3200, x1: 4700, hint: 'Report hazards around the bund and complete the spill response.' },
      { name: 'Control Room', x0: 4700, x1: 6300, hint: 'Hand back the permit, then reach the CONTROL ROOM.' }
    ],
    groundGaps: [{ x0: 2480, x1: 2800, kind: 'sump' }],
    solids: [
      { x: 760, y: G - 70, w: 90, h: 70, kind: 'crate' },
      { x: 850, y: G - 130, w: 100, h: 130, kind: 'crate' },
      { x: 2330, y: G - 70, w: 80, h: 70, kind: 'block' },
      { x: 3560, y: G - 50, w: 80, h: 50, kind: 'steps' },
      { x: 3640, y: G - 100, w: 160, h: 100, kind: 'bund' },
      { x: 3800, y: G - 50, w: 80, h: 50, kind: 'steps' },
      { x: 5450, y: G - 50, w: 80, h: 50, kind: 'pipes' }
    ],
    catwalks: [
      { x: 2430, y: G - 150, w: 440 },
      { x: 5720, y: G - 260, w: 300 },
      { x: 4700, y: G - 140, w: 320, walkway: true }
    ],
    movers: [
      { id: 'trolley', kind: 'trolley', x: 2488, y: G, w: 110, axis: 'x', dist: 204, move: 1.8, wait: 1.3 },
      { id: 'lift2', kind: 'lift', x: 5610, y: G - 60, w: 90, axis: 'y', dist: -200, move: 1.8, wait: 1.2 }
    ],
    ppe: [
      { id: 'hardhat', x: 280, y: G - 42 },
      { id: 'vest', x: 360, y: G - 42 },
      { id: 'boots', x: 440, y: G - 42 },
      { id: 'gloves', x: 520, y: G - 42 },
      { id: 'goggles', x: 600, y: G - 42 },
      { id: 'hearing', x: 900, y: G - 172 }
    ],
    hazards: [
      { id: 'h_rot', type: 'rotating', x: 1360, w: 140, blocking: false },
      { id: 'h_load', type: 'suspended_load', x: 1990, w: 260, blocking: true, requiresTask: 't_lift' },
      { id: 'h_house2', type: 'housekeeping', x: 3300, w: 140, blocking: false },
      { id: 'h_scaf2', type: 'scaffold', x: 3960, w: 130, blocking: false }
    ],
    tasks: [
      { id: 't_noise', type: 'hearing_station', x: 1080, mandatory: true },
      { id: 't_lift', type: 'lifting_plan', x: 1760, mandatory: true },
      { id: 't_spill', type: 'spill_response', x: 4300, mandatory: true },
      { id: 't_hand', type: 'handback', x: 5020, mandatory: true }
    ],
    checkpoints: [{ x: 120 }, { x: 1580 }, { x: 3080 }, { x: 4600 }],
    gates: [
      { id: 'g_noise', x: 1230, requires: 't_noise', label: 'NOISE AREA — HEARING PROTECTION CHECK' }
    ],
    bonuses: [
      { id: 'b_wind', x: 2660, y: G - 195, fact: 'wind', xp: 40 },
      { id: 'b_stop', x: 5880, y: G - 305, fact: 'stopwork', xp: 40 }
    ],
    signs: [
      { x: 690, kind: 'warn', text: 'NOISE > 85 dB(A) · EAR PROTECTION' },
      { x: 1900, kind: 'warn', text: 'DANGER · LIFTING IN PROGRESS' },
      { x: 2270, kind: 'info', text: 'TROLLEY: WAIT FOR GREEN' },
      { x: 5250, kind: 'info', text: 'HOT STEAM VENT · WAIT FOR THE LIGHT' }
    ],
    vents: [
      { id: 'v2', x: 5320, w: 70, on: 1.1, off: 2.0, warn: 0.8, offset: 0.4 }
    ],
    decor: [
      { type: 'compressorHouse', x: 980 }, { type: 'crane', x: 2120 },
      { type: 'tankBig', x: 3640 }, { type: 'drum', x: 4380 },
      { type: 'pipeSupport', x: 2470 },
      { type: 'controlRoom', x: 6020 }
    ],
    dynamics: [
      { type: 'drums', x: 3466, dir: -1, travel: 300, speed: 170, every: 2.5, offset: 1.2, linked: 'h_house2' },
      { type: 'drop', x: 4025, topY: G - 232, every: 2.3, warn: 0.85, linked: 'h_scaf2' },
      { type: 'forklift', x0: 4720, x1: 4860, speed: 125, pause: 1.3 }
    ],
    tokens: tokens(
      row(120, 430, 3), row(780, 360, 2), row(1000, 430, 2),
      row(1640, 430, 3), arc(2300, 360, 4, 40, 25),
      row(2470, 280, 4), row(2720, 280, 3), row(2900, 430, 4),
      row(3575, 380, 2, 40), row(3660, 330, 4, 40), row(3815, 380, 2, 40),
      row(4150, 430, 3), row(4420, 430, 4), row(4740, 290, 5, 50), row(5100, 430, 3),
      arc(5420, 380, 4, 40, 25), row(5740, 170, 2), row(5930, 170, 2)
    ),
    finish: { x: 6100, kind: 'control', requires: ['t_noise', 't_lift', 't_spill', 't_hand'] }
  }];
})(window.HSE);
