import { motion } from 'framer-motion'
import { Card } from '../cards/Card'
import { LiveNumber } from './LiveNumber'
import { CompareTile, ManualInput, findItem } from './CompareTile'
import { outOfLimit } from '../../data/colorRules'
import { useSimStore } from '../../store/useSimStore'

const ease = [0.22, 1, 0.36, 1]
const rise = (i) => ({ initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.45, ease, delay: 0.1 + i * 0.06 } })

function Accuracy({ x }) {
  if (x.rmse === undefined) return null
  return (
    <span className="acc" title={`Cross-validated R² ${x.r2}. Typical error ${x.rmse} ${x.unit}.`}>
      <i className={`conf conf-${x.confidence}`} />
      <span>± {Number(x.rmse).toFixed(x.decimals + (x.decimals === 0 ? 1 : 0))}</span>
      {x.confidence === 'low' && <b className="chip check">Low confidence</b>}
    </span>
  )
}

// RDI and RI have no model: they are typed in by hand (without OB and with OB).
const MANUAL = [
  { key: 'rdi', label: 'RDI', unit: '%', decimals: 1 },
  { key: 'ri', label: 'RI', unit: '%', decimals: 1, min: 60, max: 75 },
]

function ManualKpi({ k, i }) {
  const value = useSimStore((s) => s.params.lab[k.key])
  const setParam = useSimStore((s) => s.setParam)
  return (
    <motion.div className="kpi" {...rise(i + 7)}>
      <span className="kpi-label">{k.label}</span>
      <div className="kpi-value mono"><ManualInput value={value} onChange={(v) => setParam('lab', k.key, v)} label={k.label} min={k.min} max={k.max} /><small>{k.unit}</small></div>
      <div className="kpi-sub"><span className="kpi-target">Entered by hand</span></div>
    </motion.div>
  )
}

function Kpi({ k, i }) {
  return (
    <motion.div className="kpi" {...rise(i)}>
      <span className="kpi-label">{k.label}</span>
      <div className="kpi-value mono"><LiveNumber value={k.value} decimals={k.decimals} /><small>{k.unit}</small></div>
      <div className="kpi-sub"><span className="kpi-target">{k.target}</span><Accuracy x={k} /></div>
    </motion.div>
  )
}

function GaugeKpi({ g, i }) {
  const out = outOfLimit(g.key, g.value, g.decimals)
  return (
    <motion.div className={`kpi${out ? ' is-out' : ''}`} {...rise(i + 3)}>
      <span className="kpi-label">{g.label}</span>
      <div className="kpi-value mono"><LiveNumber value={g.value} decimals={g.decimals} /><small>{g.unit}</small></div>
      <div className="kpi-sub"><Accuracy x={g} /></div>
    </motion.div>
  )
}

function Gauge({ g, i }) {
  const pos = (v) => `${((Math.min(g.max, Math.max(g.min, v)) - g.min) / (g.max - g.min)) * 100}%`
  const ok = g.value >= g.from && g.value <= g.to
  return (
    <motion.div className="gauge" {...rise(i + 3)}>
      <div className="gauge-head">
        <span>{g.label}</span>
        <span className="gauge-chips">
          <span className={`chip ${ok ? 'ok' : 'check'}`}>{ok ? 'Typical' : 'Unusual'}</span>
        </span>
      </div>
      <div className="gauge-track">
        <i className="gauge-band" style={{ left: pos(g.from), width: `calc(${pos(g.to)} - ${pos(g.from)})` }} />
        <motion.b className="gauge-mark" initial={false} animate={{ left: pos(g.value) }} transition={{ duration: 0.7, ease }} />
      </div>
      <div className="gauge-foot mono">
        <span>{g.min}</span>
        <strong><LiveNumber value={g.value} decimals={g.decimals} /> {g.unit}
          {g.rmse !== undefined && <em className={g.confidence === 'low' ? 'is-low' : ''} title={`Cross-validated R² ${g.r2}. Typical error ${g.rmse} ${g.unit}.${g.confidence === 'low' ? ' Low confidence.' : ''}`}> ± {Number(g.rmse).toFixed(g.decimals + (g.decimals === 0 ? 1 : 0))}</em>}
        </strong>
        <span>{g.max}</span>
      </div>
    </motion.div>
  )
}

export function FinalCard() {
  const live = useSimStore((s) => s.live)
  const results = live.final
  const updating = live.status === 'loading'
  const lab = useSimStore((s) => s.params.lab)
  const setParam = useSimStore((s) => s.setParam)
  const base = useSimStore((s) => (s.params.ob.on ? s.live.base : null))
  return (
    <Card className={`card-output card-final${updating ? ' is-updating' : ''}`} title="Finished Pellets"
      meta={updating ? <span className="chip ok"><i className="spin" /> Updating</span> : <span className="chip ok">Live prediction</span>}>
      <div className="out-scroll">
        {base ? (
          <div className="final-grid final-cmp">
            <div className="cmp-row3">{results.kpis.map((k, i) => { const b = findItem(base, k.key); return b ? <CompareTile key={k.key} itemKey={k.key} i={i} label={k.label} unit={k.unit} decimals={k.decimals} value={k.value} baseValue={b.value} /> : null })}</div>
            <div className="cmp-row3">{results.gauges.map((k, i) => { const b = findItem(base, k.key); return b ? <CompareTile key={k.key} itemKey={k.key} i={i + 3} label={k.label} unit={k.unit} decimals={k.decimals} value={k.value} baseValue={b.value} /> : null })}</div>
            <div className="cmp-row3 cmp-pending">{MANUAL.map((k, i) => <CompareTile key={k.key} itemKey={k.key} i={i + 7} label={k.label} unit={k.unit} decimals={k.decimals}
              value={lab[`${k.key}Ob`]} baseValue={lab[k.key]} onValue={(v) => setParam('lab', `${k.key}Ob`, v)} onBase={(v) => setParam('lab', k.key, v)} min={k.min} max={k.max} />)}</div>
          </div>
        ) : (
        <div className="final-grid">
          <div className="kpi-row">{results.kpis.map((k, i) => <Kpi key={k.key} k={k} i={i} />)}</div>
          <div className="kpi-row kpi-row-2">{results.gauges.map((g, i) => <GaugeKpi key={g.key} g={g} i={i} />)}</div>
          <div className="kpi-row kpi-row-pending">{MANUAL.map((k, i) => <ManualKpi key={k.key} k={k} i={i} />)}</div>
        </div>
        )}
        {results.warnings.length > 0 && (
          <p className="out-note is-warn dash-note">
            Outside the trained range, so less reliable: {results.warnings.map((w) => `${w.label} ${w.value} (${w.min} – ${w.max})`).join('; ')}.
          </p>
        )}
        {results.lowConfidence.length > 0 && (
          <p className="out-note dash-note">Low confidence (close to the training average, indicative only): {results.lowConfidence.join(', ')}.</p>
        )}
      </div>
    </Card>
  )
}
