import { initialMachineParams } from './machineParams'
import { initialDiscParams } from './discParams'
import { initialPsdParams } from './psdParams'

const num = (group, key, id, label, min, max, step, unit = '', extra = {}) => ({
  type: 'number', group, key, id, label, min, max, step, unit, ...extra,
})

export const STAGES = [
  {
    id: 'feed', title: 'Iron ore feed', blurb: 'Ore chemistry and coal',
    drawing: 'Iron ore feed hopper', video: 'feed', form: 'feed', groups: ['feed'],
    isDone: (p) => !!(p.feed.chemFe || p.feed.chemSio2 || p.feed.chemAl2o3 || p.feed.coalPct),
  },
  {
    id: 'grind', title: 'Grinding', blurb: 'Fineness of the ground ore',
    drawing: 'Ball mill – grinding and mixing', video: 'grinding', groups: ['grind'],
    isDone: (p) => !!p.grind.blain,
    sections: () => [
      { fields: [
        num('grind', 'blain', 'm-blain', 'Blaine number', 1000, 3500, 10, 'cm²/g', {
          hero: true,
        }),
        num('grind', 'loi', 'm-loi', 'LOI', 0, 12, 0.1, '%'),
      ] },
    ],
  },
  {
    id: 'filter', title: 'Filter cake', blurb: 'Moisture left in the cake',
    drawing: 'Disk filter – vacuum filtration', video: 'filter', groups: ['filter'],
    isDone: (p) => !!p.filter.cakeMoisture,
    sections: () => [{ fields: [
      num('filter', 'cakeMoisture', 'm-fcm', 'Filter cake moisture', 8, 13, 0.1, '%', {
        hero: true,
      }),
    ] }],
  },
  {
    id: 'mix', title: 'Additive building', blurb: 'Bentonite, flux, OB and mix moisture',
    drawing: 'Horizontal paddle mixer', video: 'mixing', form: 'mix', groups: ['mix'],
    isDone: (p) => !!(p.mix.bentoniteDosageValue || p.mix.mixMoisture || Number(p.mix.fluxLimestone) || Number(p.mix.fluxDolomite) || Number(p.mix.fluxPyroxenite)),
  },
  {
    id: 'greenball', title: 'Green ball', blurb: 'Predicted by the model from your inputs',
    drawing: 'Screening conveyor', video: 'greenball', form: 'greenball', groups: ['greenball'],
    isDone: (p) => !!(p.greenball.moisture || p.greenball.dropNumber || p.greenball.gcs),
  },
  {
    id: 'indu', title: 'Induration', blurb: 'Machine type and TG CCS',
    drawing: 'Induration machine', video: 'induration_furnace', form: 'indu', groups: ['indu'],
    isDone: (p) => (p.indu.mode === 'grate' ? !!p.indu.tgCcs : false),
  },
]

export const STAGE_BY_ID = Object.fromEntries(STAGES.map((s) => [s.id, s]))

export function stageView(stage, params) {
  if (stage.id !== 'indu') return stage
  const grate = params.indu.mode === 'grate'
  return {
    ...stage,
    title: grate ? 'Grate kiln' : 'Induration furnace',
    drawing: grate ? 'Grate kiln – travelling grate' : 'Induration furnace – straight grate',
    video: grate ? 'grate_kiln' : 'induration_furnace',
  }
}

export const initialParams = () => ({
  machine: initialMachineParams(),
  disc: initialDiscParams(),
  feed: { ore: '', orePercent: '', feedRate: '', fluxes: [], fuels: [], zone: '', location: '', loi: '', coalPct: '',
    chemMoisture: '', chemFe: '', chemSio2: '', chemAl2o3: '', chemBlain: '', chemMic45: '',
    chemBentonite: '', chemOb1205: '', chemCcs: '', chemTi: '', chemAi: '',
    oreType: 'Hematite', caco3: '', ldSlag: '', millScale: '' },
  grind: { rawFeedMoisture: '', blain: '', millSpeed: '', retentionTime: '', loi: '' },
  psd: initialPsdParams(),
  thickner: { underflowDensity: '', vacuumPressure: '' },
  filter: { cakeMoisture: '', vacuumPressure: '' },
  ob: { on: false, value: '' },
  lab: { rdi: '9.0', rdiOb: '8.5', ri: '65.0', riOb: '65.0' },
  mix: { binder: '', bentonite: '', bentoniteType: '', bentoniteDosageValue: '', bentoniteDosageUnit: '%',
    dosageValue: '', dosageUnit: 'GPT', fluxes: [], fluxLimestone: '0', fluxDolomite: '0', fluxPyroxenite: '0', mixMoisture: '', waterAddition: '' },
  ball: { angle: '', motorRpm: '', discRpm: '', greenBallMoisture: '', waterSprayRate: '' },
  greenball: { moisture: '', dropNumber: '', gcs: '', greenBallSize: '', porosity: '',
    manual: { moisture: false, dropNumber: false, gcs: false } },
  screen: { s8_10: '', s10_12: '', s12_14: '', s14_16: '', recycled: '', recycledUnit: '%' },
  indu: { mode: 'furnace', rpm: '', btt: '', drm: '', exhaust: '', tgRpm: '', mcTemp: '', tgDischarge: '', tgExhaust: '', tgCcs: '' },
  cool: { zone1: '', zone2: '', zone3: '', zone4: '', zoneCount: 1 },
})
