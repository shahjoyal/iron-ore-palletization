import { motion } from 'framer-motion'
import { LiveNumber } from './LiveNumber'
import { toneOf } from '../../data/colorRules'

const ease = [0.22, 1, 0.36, 1]

export function findItem(base, key) {
  if (!base) return null
  return [...base.mids, ...base.kpis, ...base.gauges].find((x) => x.key === key) || null
}

export function Delta({ itemKey, value, base, decimals }) {
  const d = value - base
  const flat = Math.abs(d) < 0.5 * 10 ** -decimals
  const pct = base ? (d / Math.abs(base)) * 100 : 0
  const tone = toneOf(itemKey, value, d, decimals)
  return (
    <span className={`tick tick-${tone}`}>
      <i className="tick-arrow">{flat ? '–' : d > 0 ? '▲' : '▼'}</i>
      <b className="mono">{d > 0 ? '+' : ''}{d.toFixed(decimals)}</b>
      <em className="mono">{pct > 0 ? '+' : ''}{pct.toFixed(1)}%</em>
    </span>
  )
}

export function ManualInput({ value, onChange, label, min = 0, max }) {
  return <input className="mid-input manual-input mono" type="number" step="0.1" min={min} max={max} value={value} aria-label={label} onChange={(e) => onChange(e.target.value)} />
}

// Pass onValue / onBase to make a box hand-typed.
export function CompareTile({ itemKey, label, unit, value, baseValue, decimals, onValue, onBase, min = 0, max, i = 0 }) {
  return (
    <motion.div className="ctile" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.08 + i * 0.06, ease }}>
      <span className="ctile-label">{label}</span>
      <div className="ctile-pair">
        <div className="ctile-box ctile-without">
          <span className="ctile-tag">Without OB</span>
          <span className="mono ctile-num">{onBase ? <ManualInput value={baseValue} onChange={onBase} label={`${label} without OB`} min={min} max={max} /> : <LiveNumber value={baseValue} decimals={decimals} />}<small>{unit}</small></span>
        </div>
        <div className="ctile-box ctile-with">
          <span className="ctile-tag">With OB</span>
          <span className="mono ctile-num">{onValue ? <ManualInput value={value} onChange={onValue} label={`${label} with OB`} min={min} max={max} /> : <LiveNumber value={value} decimals={decimals} />}<small>{unit}</small></span>
        </div>
      </div>
      {value !== '' && baseValue !== '' && <Delta itemKey={itemKey} value={Number(value)} base={Number(baseValue)} decimals={decimals} />}
    </motion.div>
  )
}
