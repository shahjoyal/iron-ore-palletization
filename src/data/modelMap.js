import { machineParamsView } from './machineParams'

export const modelKeyOf = (params) => `${params.indu.mode === 'grate' ? 'grate' : 'normal'}${params.ob?.on ? '_ob' : ''}`
export const techOf = modelKeyOf

const num = (v) => (v === '' || v === undefined || v === null || Number.isNaN(Number(v)) ? null : Number(v))

export const FLUXES = [
  { key: 'fluxLimestone', id: 'm-flux-limestone', label: 'Limestone' },
  { key: 'fluxDolomite', id: 'm-flux-dolomite', label: 'Dolomite' },
  { key: 'fluxPyroxenite', id: 'm-flux-pyroxenite', label: 'Pyroxenite' },
]

export function fluxTotal(mix = {}) {
  const vals = FLUXES.map((f) => num(mix[f.key] ?? 0)).map((v) => (v === null ? 0 : v))
  return vals.reduce((a, b) => a + b, 0)
}

export function buildInputs(params) {
  const inputs = {
    fe: num(params.feed.chemFe),
    sio2: num(params.feed.chemSio2),
    al2o3: num(params.feed.chemAl2o3),
    coal: num(params.feed.coalPct),
    blaine: num(params.grind.blain),
    filterCakeMoisture: num(params.filter.cakeMoisture),
    bentoniteDosage: num(params.mix.bentoniteDosageValue),
    flux: fluxTotal(params.mix),
  }
  inputs.mixMoisture = num(params.mix.mixMoisture)
  if (params.indu.mode === 'grate') inputs.tgCcs = num(params.indu.tgCcs)
  if (params.ob?.on) inputs.ob = num(params.ob.value)
  for (const field of machineParamsView(params.indu.mode).fields) {
    const v = num(params.machine?.[field.key])
    if (v !== null) inputs[field.model] = v
  }
  return inputs
}

export const INPUT_META = {
  fe: { label: 'Fe', stage: 'feed' },
  sio2: { label: 'SiO₂', stage: 'feed' },
  al2o3: { label: 'Al₂O₃', stage: 'feed' },
  coal: { label: 'Mix material carbon', stage: 'feed' },
  blaine: { label: 'Blaine number', stage: 'grind' },
  filterCakeMoisture: { label: 'Filter cake moisture', stage: 'filter' },
  bentoniteDosage: { label: 'Bentonite dosage', stage: 'mix' },
  flux: { label: 'Flux', stage: 'mix' },
  mixMoisture: { label: 'Mix material moisture', stage: 'mix' },
  tgCcs: { label: 'TG CCS', stage: 'indu' },
  ob: { label: 'OB consumption', stage: 'mix' },
}

export const missingInputs = (inputs) =>
  Object.entries(inputs).filter(([, v]) => v === null).map(([key]) => ({ key, ...INPUT_META[key] }))

export const MID_FIELD = { greenBallMoisture: 'moisture', gcs: 'gcs', dropNumber: 'dropNumber' }
export const MID_DECIMALS = { greenBallMoisture: 2, gcs: 2, dropNumber: 1 }
