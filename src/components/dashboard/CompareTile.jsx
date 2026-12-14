import { motion } from 'framer-motion'
import { LiveNumber } from './LiveNumber'

const ease = [0.22, 1, 0.36, 1]

export function findItem(base, key) {
  if (!base) return null
  return [...base.mids, ...base.kpis, ...base.gauges].find((x) => x.key === key) || null
}

export function Delta({ value, base, decimals }) {
  const d = value - base
  const flat = Math.abs(d) < 0.5 * 10 ** -decimals
  const pct = base ? (d / Math.abs(base)) * 100 : 0
  const dir = flat ? 'flat' : d > 0 ? 'up' : 'down'
  return (
    <span className={`tick tick-${dir}`}>
      <i className="tick-arrow">{flat ? '–' : d > 0 ? '▲' : '▼'}</i>
      <b className="mono">{d > 0 ? '+' : ''}{d.toFixed(decimals)}</b>
      <em className="mono">{pct > 0 ? '+' : ''}{pct.toFixed(1)}%</em>
    </span>
  )
}

export function CompareTile({ label, unit, value, baseValue, decimals, i = 0 }) {
  return (
    <motion.div className="ctile" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.08 + i * 0.06, ease }}>
      <span className="ctile-label">{label}</span>
      <div className="ctile-pair">
        <div className="ctile-box ctile-without">
          <span className="ctile-tag">Without OB</span>
          <span className="mono ctile-num"><LiveNumber value={baseValue} decimals={decimals} /><small>{unit}</small></span>
        </div>
        <div className="ctile-box ctile-with">
          <span className="ctile-tag">With OB</span>
          <span className="mono ctile-num"><LiveNumber value={value} decimals={decimals} /><small>{unit}</small></span>
        </div>
      </div>
      <Delta value={value} base={baseValue} decimals={decimals} />
    </motion.div>
  )
}
