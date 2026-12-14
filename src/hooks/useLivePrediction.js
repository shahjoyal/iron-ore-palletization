import { useEffect, useMemo } from 'react'
import { useSimStore } from '../store/useSimStore'
import { api } from '../lib/api'
import { emitTouch } from '../lib/bus'
import { buildResults } from '../data/results'
import { buildInputs, missingInputs, techOf, MID_FIELD, MID_DECIMALS } from '../data/modelMap'

const DEBOUNCE_MS = 250

export function useLivePrediction() {
  const params = useSimStore((s) => s.params)
  const setLive = useSimStore((s) => s.setLive)
  const applyMids = useSimStore((s) => s.applyMids)

  const tech = techOf(params)
  const inputs = useMemo(() => buildInputs(params), [params])
  const missing = useMemo(() => missingInputs(inputs), [inputs])
  const mids = useMemo(() => {
    const g = params.greenball
    const out = {}
    for (const [name, field] of Object.entries(MID_FIELD)) if (g.manual[field] && g[field] !== '') out[name] = Number(g[field])
    return out
  }, [params.greenball])
  const obOn = !!params.ob.on
  const key = JSON.stringify({ inputs, tech, mids })

  useEffect(() => {
    if (missing.length) {
      setLive({ status: 'waiting', missing, midsReady: false, midsFill: null, midsWarnings: [], final: null, base: null, error: '' })
      applyMids({ moisture: '', gcs: '', dropNumber: '' })
      emitTouch()
      return undefined
    }
    setLive({ status: 'loading', missing: [], error: '' })
    if (!obOn) setLive({ base: null })
    const ctl = new AbortController()
    const timer = setTimeout(() => {
      Promise.all([
        api.predict(tech, inputs, mids, ctl.signal),
        obOn ? api.predict(tech, { ...inputs, ob: 0 }, mids, ctl.signal).catch((e) => { if (e.name === 'AbortError') throw e; return null }) : null,
      ])
        .then(([res, baseRes]) => {
          const fill = {}
          for (const [name, field] of Object.entries(MID_FIELD)) fill[field] = Number(res.mids[name].value).toFixed(MID_DECIMALS[name])
          applyMids(fill)
          setLive({
            status: 'ready', midsReady: true, midsFill: fill, midsWarnings: res.warnings || [],
            final: buildResults(res, tech), base: baseRes ? buildResults(baseRes, tech) : null, error: '',
          })
          emitTouch()
        })
        .catch((e) => { if (e.name !== 'AbortError') setLive({ status: 'error', error: e.message }) })
    }, DEBOUNCE_MS)
    return () => { clearTimeout(timer); ctl.abort() }
  }, [key])
}
