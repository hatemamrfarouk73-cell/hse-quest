// HSE Quest — training content (PPE, hazards, task stations). Pure data: edit freely.
(function (H) {
  'use strict';

  H.PPE = {
    hardhat: { name: 'Hard hat', desc: 'Protects against falling objects and head strikes.' },
    goggles: { name: 'Safety goggles', desc: 'Protect eyes from splashes, dust and flying particles.' },
    vest:    { name: 'High-visibility vest', desc: 'Makes you visible to drivers and crane operators.' },
    gloves:  { name: 'Gloves', desc: 'Protect hands from cuts, abrasion and chemicals.' },
    boots:   { name: 'Safety boots', desc: 'Steel toe caps and slip-resistant soles.' },
    hearing: { name: 'Hearing protection', desc: 'Required where noise exceeds 85 dB(A).' }
  };
  H.PPE_ORDER = ['hardhat', 'goggles', 'vest', 'gloves', 'boots', 'hearing'];

  // Every hazard: identify step (choose the hazard) + control step (choose the control).
  H.HAZARDS = {
    spill: {
      name: 'Oil / chemical spill', label: 'OIL SPILL',
      control: {
        q: 'Oil is spreading across the walkway. What is the correct control?',
        options: [
          { t: 'Stop, warn others, barricade the area and use the spill kit absorbent; keep it out of drains.', ok: true, why: 'Isolate the area first, then contain and absorb. Drains carry oil to the environment.' },
          { t: 'Walk carefully across — it is only a small spill.', ok: false, why: 'Slips are one of the most common causes of injury. Never cross an uncontrolled spill.' },
          { t: 'Hose it down into the nearest drain.', ok: false, why: 'Washing hydrocarbons into drains spreads the hazard and causes pollution.' }
        ]
      },
      incident: 'You slipped on the uncontrolled oil spill.',
      lesson: 'Uncontrolled spills cause slips and pollution. Barricade, contain and absorb before anyone crosses.'
    },
    excavation: {
      name: 'Open excavation', label: 'OPEN EXCAVATION',
      control: {
        q: 'The trench edge has no protection and no crossing. What is the correct control?',
        options: [
          { t: 'Stop and report: install hard barricades / edge protection and an engineered crossing with handrails.', ok: true, why: 'Edge protection prevents falls; a proper crossing removes the need to jump.' },
          { t: 'Take a run-up and jump across — it saves time.', ok: false, why: 'Jumping an excavation risks a fall and edge collapse. Shortcuts are never rewarded.' },
          { t: 'Put a single traffic cone near the edge.', ok: false, why: 'A cone is a warning, not a physical barrier. It will not stop a fall.' }
        ]
      },
      incident: 'You fell into the unprotected excavation.',
      lesson: 'Unprotected excavation edges cause falls and collapses. Barricade and use engineered crossings.'
    },
    electrical: {
      name: 'Exposed electrical hazard', label: 'EXPOSED LIVE CABLE',
      control: {
        q: 'A damaged cable is arcing across the walkway. What is the correct control?',
        options: [
          { t: 'Keep clear, barricade it and report it so an authorised electrician isolates and locks it out.', ok: true, why: 'Only authorised people isolate electrical systems. Keep everyone out of the arc zone.' },
          { t: 'Wrap it with insulating tape yourself.', ok: false, why: 'Working on live conductors without authorisation and isolation can be fatal.' },
          { t: 'Step over it quickly in rubber boots.', ok: false, why: 'Boots are not rated arc/shock protection. Never pass an exposed live conductor.' }
        ]
      },
      incident: 'You received an electric shock from the exposed cable.',
      lesson: 'Exposed live conductors can kill. Keep clear, barricade and have it isolated by an authorised person.'
    },
    suspended_load: {
      name: 'Suspended load', label: 'SUSPENDED LOAD',
      control: {
        q: 'A crane is holding a load over the walkway with no exclusion zone. What is the correct control?',
        options: [
          { t: 'Stay out, ask the lift supervisor to land the load and set up a barricaded exclusion zone.', ok: true, why: 'Nobody goes under a suspended load. An exclusion zone keeps people out of the drop zone.' },
          { t: 'Walk quickly underneath while it is still.', ok: false, why: 'Loads can drop or swing without warning. Never walk under a suspended load.' },
          { t: 'Steady the load by hand from underneath.', ok: false, why: 'Use tag lines from outside the drop zone, never hands under the load.' }
        ]
      },
      incident: 'You walked under the suspended load and were struck.',
      lesson: 'Never walk under a suspended load. Lifts need a plan, a signaller and a barricaded exclusion zone.'
    },
    rotating: {
      name: 'Unguarded rotating equipment', label: 'UNGUARDED COUPLING',
      control: {
        q: 'A pump coupling is spinning with its guard removed. What is the correct control?',
        options: [
          { t: 'Keep clear and report it: the equipment is stopped, isolated and the guard refitted before use.', ok: true, why: 'Guards stop entanglement. Equipment must not run without them.' },
          { t: 'Wear gloves and keep working near it.', ok: false, why: 'Gloves can be caught and pull your hand in. Gloves are not a guard.' },
          { t: 'Hang a sign and leave it running.', ok: false, why: 'A sign does not prevent entanglement. The guard must be fitted.' }
        ]
      },
      incident: 'Your sleeve was caught by the unguarded coupling.',
      lesson: 'Rotating equipment must be guarded. PPE such as gloves increases entanglement risk.'
    },
    scaffold: {
      name: 'Damaged scaffold', label: 'DAMAGED SCAFFOLD',
      control: {
        q: 'The scaffold has missing boards and a bent standard. What is the correct control?',
        options: [
          { t: 'Do not use it: tag it UNSAFE (red tag), barricade the access and report it to the scaffold inspector.', ok: true, why: 'Only a competent scaffolder may repair it; the tag system tells everyone it is out of use.' },
          { t: 'Climb carefully and avoid the missing boards.', ok: false, why: 'Damaged scaffolds can collapse. Never use a scaffold without a valid green tag.' },
          { t: 'Fix the boards yourself with wire.', ok: false, why: 'Untrained modifications make scaffolds more dangerous.' }
        ]
      },
      incident: 'You climbed the damaged scaffold and fell.',
      lesson: 'Use only inspected, green-tagged scaffolds. Report damage and keep others off.'
    },
    housekeeping: {
      name: 'Poor housekeeping', label: 'POOR HOUSEKEEPING',
      control: {
        q: 'Hoses, planks and cables are scattered beside the walkway. What is the correct control?',
        options: [
          { t: 'Clear or secure the trip hazards (coil hoses, stack planks) and report the housekeeping issue.', ok: true, why: 'Good housekeeping prevents slips, trips and fire load build-up.' },
          { t: 'Step over it — it is not your mess.', ok: false, why: 'Everyone owns site safety. Others may not see the trip hazard.' },
          { t: 'Cover it with a tarp so it looks tidy.', ok: false, why: 'Covering a trip hazard hides it and makes it worse.' }
        ]
      },
      incident: 'You tripped over loose hoses.',
      lesson: 'Trip hazards are easy to fix. Keep walkways clear and report poor housekeeping.'
    }
  };
  H.HAZARD_ORDER = ['spill', 'excavation', 'electrical', 'suspended_load', 'rotating', 'scaffold', 'housekeeping'];

  // Stage kinds: 'choice' (one correct), 'sequence' (click in order), 'checklist' (select all that apply).
  H.TASKS = {
    ppe_station: {
      name: 'PPE STATION', title: 'PPE Station — Pre-use Check',
      needsPPE: ['hardhat', 'vest', 'boots'],
      stages: [{
        kind: 'choice',
        q: 'You have collected your PPE. Before entering the site, what must you do?',
        options: [
          { t: 'Inspect each item for damage, check it fits and is in date, then wear it correctly.', ok: true, why: 'Damaged or ill-fitting PPE may fail when you need it.' },
          { t: 'Nothing — new PPE never needs checking.', ok: false, why: 'Even new PPE can be the wrong size or damaged in transit.' },
          { t: 'Carry it and put it on only if a supervisor is nearby.', ok: false, why: 'PPE only works when it is worn at all times in the required area.' }
        ]
      }]
    },
    excavation_inspection: {
      name: 'EXCAVATION INSPECTION', title: 'Excavation Inspection Checklist',
      stages: [{
        kind: 'checklist',
        q: 'Select ALL items that must be confirmed before work near this excavation.',
        options: [
          { t: 'Excavation permit is valid and signed', ok: true },
          { t: 'Competent person has inspected it this shift', ok: true },
          { t: 'Edge protection / barricades are in place', ok: true },
          { t: 'Safe access and egress (ladder) is provided', ok: true },
          { t: 'Spoil is heaped right at the trench edge', ok: false },
          { t: 'Vehicles may park at the edge to save time', ok: false }
        ],
        why: 'Permits, inspection, edge protection and safe access are mandatory. Spoil and vehicles must stay back from the edge to prevent collapse.'
      }]
    },
    loto: {
      name: 'LOTO STATION', title: 'Lockout / Tagout — Pump P-204 Motor',
      needsPPE: ['gloves', 'goggles'],
      stages: [{
        kind: 'sequence',
        q: 'Put the isolation steps in the correct order to make the pump motor safe for maintenance.',
        steps: [
          'Notify affected personnel',
          'Shut down the equipment normally',
          'Isolate the energy source (open breaker)',
          'Apply your personal lock and tag',
          'Release / dissipate stored energy',
          'Verify zero energy (test and try-start)'
        ],
        why: 'Notify → shut down → isolate → lock & tag → release stored energy → verify. Never work before verifying zero energy.'
      }]
    },
    lifting_plan: {
      name: 'LIFT PLAN CHECK', title: 'Lifting Plan Check — 8 t Heat Exchanger Bundle',
      stages: [{
        kind: 'checklist',
        q: 'Select ALL conditions that must be confirmed before this lift may continue.',
        options: [
          { t: 'Lift plan approved and load weight known', ok: true },
          { t: 'Crane and rigging inspected and certified', ok: true },
          { t: 'Exclusion zone barricaded under the load path', ok: true },
          { t: 'Competent signaller / banksman appointed', ok: true },
          { t: 'Wind speed not checked — it looks calm', ok: false },
          { t: 'People may pass under the load if they are quick', ok: false }
        ],
        why: 'A lift needs an approved plan, certified equipment, a signaller and an exclusion zone. Wind must be measured, and nobody goes under the load.'
      }]
    },
    spill_response: {
      name: 'SPILL RESPONSE', title: 'Spill Response — Leaking Solvent Drum',
      stages: [{
        kind: 'sequence',
        q: 'Put the spill response steps in the correct order.',
        steps: [
          'Stop, warn others and raise the alarm',
          'Identify the substance (SDS) and wear the right PPE',
          'Stop the source if it is safe to do so',
          'Contain it: protect drains, use booms and absorbents',
          'Clean up and dispose of it as hazardous waste',
          'Report and record the spill'
        ],
        why: 'Warn → identify → stop source → contain → clean up → report.'
      }]
    },
    fire_response: {
      name: 'FIRE RESPONSE', title: 'Fire Response — Pump Seal Fire',
      stages: [
        {
          kind: 'choice',
          q: 'A small fire has started at the pump seal. What is your FIRST action?',
          options: [
            { t: 'Raise the alarm at the call point and alert the control room.', ok: true, why: 'Raising the alarm gets the emergency response started and warns everyone.' },
            { t: 'Film it on your phone for the incident report.', ok: false, why: 'Every second counts. Raise the alarm first.' },
            { t: 'Throw water on the burning oil.', ok: false, why: 'Water on burning hydrocarbons can spread the fire violently.' }
          ]
        },
        {
          kind: 'choice',
          q: 'The fire grows. The control room orders a site evacuation. What do you do?',
          options: [
            { t: 'Evacuate by the designated route to the muster point and report in.', ok: true, why: 'Muster checks prove everyone is accounted for. Use the safe escape route.' },
            { t: 'Stay and fight the fire alone.', ok: false, why: 'Once it is beyond a small, first-aid fire, leave it to the trained emergency team.' },
            { t: 'Go back to the cabin to collect your belongings.', ok: false, why: 'Never delay evacuation for belongings.' }
          ]
        }
      ]
    },
    hearing_station: {
      name: 'NOISE AREA ENTRY', title: 'High-Noise Area Entry Check',
      needsPPE: ['hearing'],
      stages: [{
        kind: 'choice',
        q: 'The compressor house is above 85 dB(A). How do you enter?',
        options: [
          { t: 'Fit hearing protection correctly before entering and keep it on inside.', ok: true, why: 'Noise damage is permanent. Fit protection before exposure, not after.' },
          { t: 'Go in quickly — a short visit does no harm.', ok: false, why: 'Even short exposure to very high noise damages hearing.' },
          { t: 'Put cotton wool in your ears.', ok: false, why: 'Cotton wool gives almost no protection. Use rated hearing protection.' }
        ]
      }]
    },
    handback: {
      name: 'PERMIT HANDBACK', title: 'Work Permit Handback',
      stages: [{
        kind: 'choice',
        q: 'Maintenance is finished. Before the equipment is handed back to operations:',
        options: [
          { t: 'Confirm everyone is clear, tools are removed and guards refitted; then remove locks and sign off the permit.', ok: true, why: 'A controlled handback prevents equipment restarting on people or with guards missing.' },
          { t: 'Remove everyone’s locks to save time.', ok: false, why: 'Only the person who applied a lock may remove it.' },
          { t: 'Leave the permit open in case more work is needed.', ok: false, why: 'Open permits cause confusion about equipment status. Close them properly.' }
        ]
      }]
    }
  };

  H.FACTS = {
    pipes: 'Safety fact: pipes are colour-coded. Yellow = gas, green = water, red = fire water. Know what is inside before you work on it.',
    ladder: 'Inspection note: on ladders and stairs keep three points of contact and never carry loads in your hands.',
    wind: 'Inspection note: crane lifts usually stop above set wind limits. The lift plan states the limit.',
    stopwork: 'Safety fact: anyone on site can call STOP WORK when something looks unsafe — without blame.',
    muster: 'Inspection note: know your nearest muster point and escape route before you start work.'
  };
})(window.HSE);
