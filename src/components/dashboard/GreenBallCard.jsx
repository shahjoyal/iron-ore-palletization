import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Card } from '../cards/Card'
import { LiveNumber } from './LiveNumber'
import { useSimStore } from '../../store/useSimStore'
import { api } from '../../lib/api'
import { emitTouch } from '../../lib/bus'
import { techOf } from '../../data/modelMap'
import { CompareTile, findItem } from './CompareTile'

const TILES = [
  { name: 'greenBallMoisture', field: 'moisture', label: 'Green ball moisture', unit: '%', decimals: 2, step: 0.01 },
  { name: 'gcs', field: 'gcs', label: 'GCS per green pellet', unit: 'Kg', decimals: 2, step: 0.01 },
  { name: 'dropNumber', field: 'dropNumber', label: 'Drop number', unit: 'drops', decimals: 1, step: 0.1 },
]

export function GreenBallCard() {
  const params = useSimStore((s) => s.params)
  const live = useSimStore((s) => s.live)
  const setMid = useSimStore((s) => s.setMid)
  const resetMid = useSimStore((s) => s.resetMid)
  const applyMids = useSimStore((s) => s.applyMids)
  const g = params.greenball
  const tech = techOf(params)
  const [metrics, setMetrics] = useState(null)
  const cmp = !!(params.ob.on && live.base)

  useEffect(() => {
    api.modelInfo(tech).then((info) => setMetrics(info.metrics)).catch(() => setMetrics(null))
  }, [tech])

  const useModel = (f) => {
    resetMid(f.field)
    if (live.midsFill) { applyMids({ [f.field]: live.midsFill[f.field] }); emitTouch() }
  }
  const settle = (f) => { if (g[f.field] === '') useModel(f) }

  return (
    <Card className={`card-output card-mids${live.status === 'loading' ? ' is-updating' : ''}`} title="Green Ball Properties"
      meta={live.status === 'loading' ? <span className="chip ok"><i className="spin" /> Updating</span> : <span className="chip ok">Model predicted</span>}>
      {cmp ? (
        <div className="mids mids-cmp">
          {TILES.map((f, i) => {
            const b = findItem(live.base, f.name)
            const v = g[f.field]
            if (!b || v === '') return null
            return <CompareTile key={f.name} itemKey={f.name} i={i} label={f.label} unit={f.unit} decimals={f.decimals} value={Number(v)} baseValue={b.value} />
          })}
        </div>
      ) : (
      <div className="mids">
        {TILES.map((f, i) => {
          const manual = g.manual[f.field]
          const r2 = metrics?.[f.name]?.r2
          const v = g[f.field]
          return (
            <motion.div key={f.name} className="mid-tile" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1 + i * 0.08, ease: [0.22, 1, 0.36, 1] }}>
              <span className="mid-label">{f.label}</span>
              <div className="mid-value">
                {manual ? (
                  <input className="mid-input mono" type="number" step={f.step} value={v} aria-label={f.label}
                    onChange={(e) => setMid(f.field, e.target.value)} onBlur={() => settle(f)} />
                ) : (
                  <strong className="mono">{v === '' ? '—' : <LiveNumber value={Number(v)} decimals={f.decimals} />}</strong>
                )}
                <small>{f.unit}</small>
              </div>
              <div className="mid-meta">
                {manual
                  ? <button type="button" className="link-btn" onClick={() => useModel(f)}>Use model value</button>
                  : <button type="button" className="link-btn" onClick={() => setMid(f.field, v)} title="Type a measured value instead of the model's">Enter by hand</button>}
                {manual && <span className="chip check">By hand</span>}
                {typeof r2 === 'number' && <span className="mid-r2 mono" title="Cross-validated accuracy (1.00 = perfect)">R² {r2.toFixed(2)}</span>}
              </div>
            </motion.div>
          )
        })}
      </div>
      )}
      {live.midsWarnings.length > 0 && (
        <p className="out-note is-warn dash-note">
          Outside trained range: {live.midsWarnings.map((w) => `${w.label} ${w.value} (${w.min} – ${w.max})`).join('; ')}.
        </p>
      )}
    </Card>
  )
}
