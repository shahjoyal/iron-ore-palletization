import { motion } from 'framer-motion'
import { useSimStore } from '../../store/useSimStore'

const ease = [0.22, 1, 0.36, 1]
const fmt = (v, d) => Number(v).toFixed(d)

function Side({ title, snap, other, delay }) {
  const rows = snap ? [...snap.mids, ...snap.final.kpis, ...snap.final.gauges] : []
  const otherVal = (k) => other?.final && [...other.mids, ...other.final.kpis, ...other.final.gauges].find((x) => x.key === k)
  return (
    <motion.section className={`cmp-card ${title === 'With' ? 'is-with' : 'is-without'}`} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease, delay }}>
      <header><h2>{title}</h2>{snap && <span className="mono">{snap.tech.startsWith('grate') ? 'Grate kiln' : 'Induration furnace'}{snap.obOn ? ` · OB ${snap.ob} G/T` : ''}</span>}</header>
      {!snap ? (
        <div className="cmp-empty">Nothing saved yet. Go back, {title === 'With' ? 'add OB' : 'turn OB off'}, and press Save for comparison.</div>
      ) : (
        <div className="cmp-grid">
          {rows.map((r) => {
            const o = otherVal(r.key)
            const d = o ? r.value - o.value : null
            return (
              <div key={r.key} className="cmp-row">
                <span>{r.label}</span>
                <strong className="mono">{fmt(r.value, r.decimals)}<small>{r.unit}</small></strong>
                {title === 'With' && d !== null && <em className={`mono ${d >= 0 ? 'up' : 'down'}`}>{d >= 0 ? '+' : ''}{fmt(d, r.decimals)}</em>}
              </div>
            )
          })}
        </div>
      )}
    </motion.section>
  )
}

export function CompareView() {
  const compare = useSimStore((s) => s.compare)
  const setView = useSimStore((s) => s.setView)
  const clear = useSimStore((s) => s.clearCompare)
  return (
    <main className="workspace">
      <div className="cmp">
        <div className="cmp-bar">
          <button type="button" id="cmp-back" className="act-btn" onClick={() => setView('dash')}>← Back</button>
          <button type="button" className="act-btn" onClick={clear}>Clear</button>
        </div>
        <div className="cmp-cards">
          <Side title="Without" snap={compare.without} other={compare.with} delay={0} />
          <Side title="With" snap={compare.with} other={compare.without} delay={0.08} />
        </div>
      </div>
    </main>
  )
}
