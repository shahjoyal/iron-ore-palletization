import { useEffect, useRef } from 'react'
import { animate, motion } from 'framer-motion'
import { Card } from '../cards/Card'
import { useSimStore } from '../../store/useSimStore'

const ease = [0.22, 1, 0.36, 1]
const rise = (i) => ({
  initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 },
  transition: { duration: 0.55, ease, delay: 0.25 + i * 0.09 },
})

function CountUp({ value, decimals = 1, delay = 0.35 }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = animate(0, value, {
      duration: 1.4, ease, delay,
      onUpdate: (v) => { if (ref.current) ref.current.textContent = v.toFixed(decimals) },
    })
    return () => c.stop()
  }, [value, decimals, delay])
  return <span ref={ref}>{(0).toFixed(decimals)}</span>
}

function Accuracy({ x }) {
  if (x.rmse === undefined) return null
  return (
    <span className="acc" title={`Cross-validated R² ${x.r2}. Typical error ${x.rmse} ${x.unit}.`}>
      <i className={`conf conf-${x.confidence}`} />
      <span>± {Number(x.rmse).toFixed(x.decimals + (x.decimals === 0 ? 1 : 0))} typical error</span>
      {x.confidence === 'low' && <b className="chip check">Low confidence</b>}
    </span>
  )
}

function Kpi({ k, i }) {
  return (
    <motion.div className="kpi" {...rise(i)}>
      <span className="kpi-label">{k.label}</span>
      <div className="kpi-value mono"><CountUp value={k.value} decimals={k.decimals} /><small>{k.unit}</small></div>
      <span className="kpi-target">{k.target}</span>
      <Accuracy x={k} />
    </motion.div>
  )
}

function Gauge({ g, i }) {
  const pos = (v) => `${((Math.min(g.max, Math.max(g.min, v)) - g.min) / (g.max - g.min)) * 100}%`
  const ok = g.value >= g.from && g.value <= g.to
  return (
    <motion.div className="gauge" {...rise(i)}>
      <div className="gauge-head">
        <span>{g.label}</span>
        <span className={`chip ${ok ? 'ok' : 'check'}`}>{ok ? 'Typical' : 'Unusual'}</span>
      </div>
      <div className="gauge-track">
        <i className="gauge-band" style={{ left: pos(g.from), width: `calc(${pos(g.to)} - ${pos(g.from)})` }} />
        <motion.b className="gauge-mark" initial={{ left: '0%', opacity: 0 }} animate={{ left: pos(g.value), opacity: 1 }}
          transition={{ duration: 1.1, ease, delay: 0.8 + i * 0.12 }} />
      </div>
      <Accuracy x={g} />
      <div className="gauge-foot mono">
        <span>{g.min}</span>
        <strong><CountUp value={g.value} decimals={g.decimals} delay={0.8 + i * 0.12} /> {g.unit}</strong>
        <span>{g.max}</span>
      </div>
    </motion.div>
  )
}

const MID_SOURCE = { model: 'Model predicted', manual: 'Entered by hand' }

export function OutputCard() {
  const results = useSimStore((s) => s.results)
  const summary = useSimStore((s) => s.summary)
  const run = useSimStore((s) => s.runSimulation)
  const reset = useSimStore((s) => s.reset)
  const stale = useSimStore((s) => s.stale)
  if (!results) return null
  return (
    <Card className="card-output" title="Finished Pellets"
      meta={stale ? <span className="chip check">Inputs changed. Run again to update</span> : <span className="chip ok">Simulation complete</span>}
      footer={
        <div className="actions">
          <button type="button" className="btn btn-ghost" onClick={reset}>Reset</button>
          <button type="button" className="btn btn-primary" onClick={run}>Run again</button>
        </div>
      }>
      <div className="out-scroll">
        <div className="out-inner">
        <p className="card-lede out-lede">Predicted quality of the finished pellets for the settings you entered.</p>

        <section className="out-section">
          <div className="kpi-row">{results.kpis.map((k, i) => <Kpi key={k.key} k={k} i={i} />)}</div>
        </section>

        <section className="out-section">
          <h3 className="form-section-title">Quality indices</h3>
          <div className="gauge-grid">{results.gauges.map((g, i) => <Gauge key={g.key} g={g} i={i} />)}</div>
        </section>

        <section className="out-section">
          <h3 className="form-section-title">Green-ball properties (stage 1)</h3>
          <div className="sum-grid">
            {results.mids.map((m, i) => (
              <motion.div key={m.key} className="sum-tile" {...rise(i * 0.4)}>
                <span>{m.label}</span>
                <strong className="mono">{Number(m.value).toFixed(m.decimals)} <small>{m.unit}</small></strong>
                <span className={`sum-src${m.source === 'manual' ? ' is-manual' : ''}`}>{MID_SOURCE[m.source]}</span>
              </motion.div>
            ))}
          </div>
        </section>

        {results.warnings.length > 0 && (
          <p className="out-note is-warn">
            Some values are outside the range this model was trained on, where it cannot be fully trusted: {results.warnings.map((w) => `${w.label} ${w.value} (trained on ${w.min} – ${w.max})`).join('; ')}.
          </p>
        )}
        {results.lowConfidence.length > 0 && (
          <p className="out-note">
            Low confidence: {results.lowConfidence.join(', ')}. The training data shows little link between these and the inputs, so the model returns close to the average. Read them as indicative only.
          </p>
        )}
        <p className="out-note">
          Predictions come from the trained {results.tech?.startsWith('grate') ? 'grate kiln' : 'induration furnace'} model. "Typical" is the 10th – 90th percentile of its training data; the ± figure is the model's cross-validated error.
        </p>

        </div>
      </div>
    </Card>
  )
}
