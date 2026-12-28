// Machine parameters. Filled-in values are sent to the models under the name in `model`; blanks are left out.
const p = (key, model, label, min, max, step, unit) => ({ key, model, id: `mp-${key}`, label, min, max, step, unit })

export const MACHINE_PARAMS = {
  furnace: {
    title: 'Induration furnace',
    fields: [
      p('fBedLevel', 'bedLevel', 'Bed level', 250, 550, 1, 'mm'),
      p('fDrmTemp', 'drmTemp', 'DRM temp', 100, 1100, 1, '°C'),
      p('fBurnThroughTemp', 'bttTemp', 'Burn through temp', 200, 500, 1, '°C'),
      p('fExhaustFluePressure', 'fluePressure', 'Exhaust flue pressure', -600, 0, 1, 'mmWC'),
    ],
  },
  grate: {
    title: 'Grate kiln',
    fields: [
      p('gBedLevel', 'bedLevel', 'Bed level', 100, 550, 1, 'mm'),
      p('gMultiCycloneTemp', 'mcTemp', 'Multi cyclone temp', 100, 600, 1, '°C'),
      p('gCoolerTemp', 'coolerTemp', 'Cooler temp', 50, 900, 1, '°C'),
      p('gExhaustHoodPressure', 'hoodPressure', 'Exhaust hood pressure', -10, 500, 0.1, 'mmWC'),
    ],
  },
}

export const machineParamsView = (mode) => MACHINE_PARAMS[mode === 'grate' ? 'grate' : 'furnace']

export const initialMachineParams = () =>
  Object.fromEntries(Object.values(MACHINE_PARAMS).flatMap((m) => m.fields.map((f) => [f.key, ''])))
