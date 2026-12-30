import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { STAGES, STAGE_BY_ID, initialParams } from '../data/stages'
import { PLANT_TECH, oreForPlant } from '../data/plants'
import { buildResults } from '../data/results'
import { buildInputs, missingInputs, techOf, modelKeyOf, MID_FIELD, MID_DECIMALS } from '../data/modelMap'
import { api } from '../lib/api'
import { emitTouch } from '../lib/bus'

const ids = STAGES.map((s) => s.id)
export const STEP_MS = 480
let runToken = 0

export const useSimStore = create(
  persist(
    (set, get) => ({
      plant: '',
      capacity: '',
      params: initialParams(),
      saved: {},
      active: ids[0],
      saveTick: 0,

      phase: 'inputs',
      runStep: -1,
      panelMax: false,
      stale: false,
      undo: null,
      summary: null,
      results: null,
      runError: null,
      live: { status: 'waiting', missing: [], midsReady: false, midsFill: null, midsWarnings: [], final: null, base: null, error: '' },

      setLive: (patch) => set((s) => ({ live: { ...s.live, ...patch } })),
      setPlant: (plant) => set((s) => {
        const mode = plant ? (PLANT_TECH[plant] === 'straight_grate' ? 'furnace' : 'grate') : 'furnace'
        return { plant, stale: s.phase === 'results' || s.stale, params: { ...s.params, indu: { ...s.params.indu, mode }, feed: { ...s.params.feed, oreType: oreForPlant(plant) } } }
      }),
      setCapacity: (capacity) => set((s) => ({ capacity, stale: s.phase === 'results' || s.stale })),
      setParam: (group, key, value) => set((s) => ({
        stale: s.phase === 'results' || s.stale,
        params: { ...s.params, [group]: { ...s.params[group], [key]: value } },
      })),
      patchGroup: (group, patch) => set((s) => ({
        stale: s.phase === 'results' || s.stale,
        params: { ...s.params, [group]: { ...s.params[group], ...patch } },
      })),

      setMid: (field, value) => set((s) => ({
        stale: s.phase === 'results' || s.stale,
        runError: null,
        params: { ...s.params, greenball: { ...s.params.greenball, [field]: value, manual: { ...s.params.greenball.manual, [field]: true } } },
      })),
      resetMid: (field) => set((s) => ({
        stale: s.phase === 'results' || s.stale,
        params: { ...s.params, greenball: { ...s.params.greenball, manual: { ...s.params.greenball.manual, [field]: false } } },
      })),
      applyMids: (vals) => set((s) => {
        const g = { ...s.params.greenball }
        for (const [field, v] of Object.entries(vals)) if (!g.manual[field]) g[field] = v
        return { params: { ...s.params, greenball: g } }
      }),

      goTo: (id) => set((s) => (s.phase === 'running' ? {} : { active: id })),
      saveStage: (id) => set((s) => ({ saved: { ...s.saved, [id]: true }, saveTick: s.saveTick + 1 })),
      step: (dir) => set((s) => {
        const i = ids.indexOf(s.active) + dir
        return i >= 0 && i < ids.length ? { active: ids[i] } : {}
      }),
      togglePanel: () => set((s) => ({ panelMax: !s.panelMax })),

      runSimulation: () => {
        const cur = get()
        if (cur.phase === 'running') return
        const params = cur.params
        const tech = modelKeyOf(params)
        const inputs = buildInputs(params)
        const missing = missingInputs(inputs)
        if (missing.length) {
          set({ runError: { kind: 'missing', missing }, active: STAGE_BY_ID[missing[0].stage] ? missing[0].stage : cur.active })
          return
        }
        const g = params.greenball
        const mids = {}
        for (const [name, field] of Object.entries(MID_FIELD)) if (g.manual[field] && g[field] !== '') mids[name] = Number(g[field])

        const token = ++runToken
        const started = Date.now()
        const showMs = ids.length * STEP_MS + 500
        set({ phase: 'running', runStep: 0, panelMax: false, stale: false, runError: null })
        ids.forEach((_, i) => setTimeout(() => runToken === token && set({ runStep: i }), i * STEP_MS))

        api.predict(tech, inputs, mids).then((res) => {
          setTimeout(() => {
            if (runToken !== token) return
            const fill = {}
            for (const [name, field] of Object.entries(MID_FIELD)) fill[field] = res.mids[name].value.toFixed(MID_DECIMALS[name])
            get().applyMids(fill)
            set({ phase: 'results', runStep: -1, summary: null, results: buildResults(res, tech), runError: null })
            emitTouch()
          }, Math.max(0, showMs - (Date.now() - started)))
        }).catch((err) => {
          if (runToken !== token) return
          set({ phase: 'inputs', runStep: -1, runError: { kind: 'api', message: err.message } })
        })
      },

      reset: () => {
        runToken++
        const s = get()
        const undo = {
          plant: s.plant, capacity: s.capacity, params: s.params, saved: s.saved, active: s.active,
          phase: s.phase === 'running' ? 'inputs' : s.phase, summary: s.summary, results: s.results, stale: s.stale,
        }
        set({
          plant: '', capacity: '', params: initialParams(), saved: {}, active: ids[0],
          phase: 'inputs', runStep: -1, panelMax: false, stale: false, summary: null, results: null, runError: null, undo,
        })
      },
      markStale: () => set((s) => (s.phase === 'results' ? { stale: true } : {})),
      clearRunError: () => set({ runError: null }),
      undoReset: () => set((s) => (s.undo ? { ...s.undo, undo: null, runStep: -1, panelMax: false } : {})),
      clearUndo: () => set({ undo: null }),
    }),
    {
      name: 'abhitech_sim_v5',
      version: 6,
      migrate: (s) => {
        const next = { ...s, active: STAGE_BY_ID[s?.active] ? s.active : ids[0] }
        if (next.params?.lab) {
          const lab = { ...next.params.lab }
          if (lab.ri === '9.0' || lab.ri === 9) lab.ri = '65.0'
          if (lab.riOb === '8.5' || lab.riOb === 8.5) lab.riOb = '65.0'
          next.params = { ...next.params, lab }
        }
        return next
      },
      merge: (persisted, current) => {
        const saved = persisted || {}
        const defaults = initialParams()
        const params = {}
        for (const g of Object.keys(defaults)) {
          params[g] = { ...defaults[g], ...((saved.params && saved.params[g]) || {}) }
        }
        const resultsOk = saved.results && Array.isArray(saved.results.kpis) && Array.isArray(saved.results.gauges) && Array.isArray(saved.results.mids)
        return {
          ...current,
          ...saved,
          params,
          saved: saved.saved || {},
          active: STAGE_BY_ID[saved.active] ? saved.active : ids[0],
          results: resultsOk ? saved.results : null,
          summary: resultsOk ? saved.summary || null : null,
          phase: resultsOk && saved.phase === 'results' ? 'results' : 'inputs',
        }
      },
      partialize: (s) => ({
        plant: s.plant, capacity: s.capacity, params: s.params, saved: s.saved, active: s.active,
        phase: s.phase === 'results' && s.results ? 'results' : 'inputs', summary: s.summary, results: s.results,
      }),
    },
  ),
)

export const stageStatus = (id, saved, params) =>
  saved[id] ? 'saved' : STAGE_BY_ID[id].isDone(params) ? 'draft' : 'empty'
