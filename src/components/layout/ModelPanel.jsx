import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Segmented } from '../fields/Segmented'
import { api } from '../../lib/api'
import { useSimStore } from '../../store/useSimStore'

const TECHS = [{ value: 'normal', label: 'Furnace' }, { value: 'normal_ob', label: 'Furnace + OB' }, { value: 'grate', label: 'Grate kiln' }, { value: 'grate_ob', label: 'Kiln + OB' }]

const fmtDate = (iso) => (iso ? new Date(iso).toLocaleString(document.documentElement.lang === 'ru' ? 'ru-RU' : undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—')
const r2Class = (r) => (r === null || r === undefined ? '' : r >= 0.85 ? 'ok' : r >= 0.4 ? 'mid' : 'check')

function Table({ rows, labels }) {
  return (
    <div className="mp-table-wrap">
      <table className="mp-table">
        <thead><tr><th>Result</th><th>R²</th><th>Typical error</th><th>Model</th></tr></thead>
        <tbody>
          {rows.map(([key, m]) => (
            <tr key={key}>
              <td>{labels[key]?.label || key}{labels[key]?.unit ? <small> {labels[key].unit}</small> : null}</td>
              <td><span className={`r2 ${r2Class(m.r2)} mono`}>{m.r2 === null ? '—' : Number(m.r2).toFixed(3)}</span></td>
              <td className="mono">± {Number(m.rmse).toFixed(m.rmse >= 10 ? 1 : 3)}</td>
              <td className="mp-model">{m.model || ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function ModelPanel({ open, onClose }) {
  const markStale = useSimStore((s) => s.markStale)
  const [tech, setTech] = useState('normal')
  const [info, setInfo] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState('')
  const [notice, setNotice] = useState('')
  const [mode, setMode] = useState('replace')
  const [trainFile, setTrainFile] = useState(null)
  const [testFile, setTestFile] = useState(null)
  const [test, setTest] = useState(null)
  const trainRef = useRef(null)
  const testRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    let live = true
    setBusy('load'); setErr(''); setNotice(''); setTest(null); setInfo(null)
    api.modelInfo(tech).then((i) => live && setInfo(i)).catch((e) => live && setErr(e.message)).finally(() => live && setBusy(''))
    return () => { live = false }
  }, [open, tech])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const retrain = async (kind) => {
    setBusy('retrain'); setErr(''); setNotice(''); setTest(null)
    try {
      const next = await api.retrain(tech, kind === 'same' ? 'same' : mode, kind === 'same' ? null : trainFile)
      setInfo(next)
      markStale()
      setNotice(`Retrained on ${next.n_rows} rows. New accuracy is shown below. The previous model was kept as a backup.`)
      if (kind !== 'same') { setTrainFile(null); if (trainRef.current) trainRef.current.value = '' }
    } catch (e) { setErr(e.message) } finally { setBusy('') }
  }

  const runTest = async () => {
    setBusy('test'); setErr(''); setNotice(''); setTest(null)
    try { setTest(await api.test(tech, testFile)) } catch (e) { setErr(e.message) } finally { setBusy('') }
  }

  const labels = info?.labels || {}
  const rows = info ? [...info.mids, ...info.outputs].map((k) => [k, info.metrics[k]]) : []
  const cleaning = info?.cleaning || {}

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="mp-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <motion.section className="mp" role="dialog" aria-modal="true" aria-label="Prediction models"
            initial={{ opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}>
            <header className="mp-head">
              <div>
                <h2>Prediction models</h2>
                <p>One model per technology. Retrain on new data and test it here.</p>
              </div>
              <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
              </button>
            </header>

            <div className="mp-body">
              <Segmented value={tech} onChange={setTech} options={TECHS} />

              {err && <div className="run-error" role="alert"><div><strong>Something needs attention</strong><p>{err}</p></div></div>}
              {notice && <div className="mp-notice" role="status">{notice}</div>}

              {busy === 'load' && <p className="mp-muted">Loading model…</p>}
              {info && (
                <>
                  <div className="mp-meta">
                    <span><b>{info.n_rows}</b> training rows</span>
                    <span>Trained <b>{fmtDate(info.trained_at)}</b></span>
                    {info.source && <span>Data <b>{info.source}</b></span>}
                  </div>
                  {cleaning.dropped_outliers > 0 && (
                    <p className="mp-muted">{cleaning.dropped_outliers} row(s) left out as clear typos: {cleaning.outlier_notes.join('; ')}.</p>
                  )}
                  <h3 className="form-section-title">Accuracy (5-fold cross-validation)</h3>
                  <Table rows={rows} labels={labels} />
                  <p className="mp-muted">R² is 1.0 for a perfect model and about 0 for one that just predicts the average. Typical error is in the unit of each result. Green-ball values come first because they feed the final results.</p>
                </>
              )}

              <h3 className="form-section-title">Retrain</h3>
              <div className="mp-row">
                <button type="button" className="btn btn-secondary" disabled={!!busy} onClick={() => retrain('same')}>
                  {busy === 'retrain' ? 'Training…' : 'Retrain on current data'}
                </button>
                <span className="mp-muted">Re-fits the model to the data it already has.</span>
              </div>
              <div className="mp-upload">
                <input ref={trainRef} type="file" accept=".xlsx,.xls,.csv" onChange={(e) => setTrainFile(e.target.files[0] || null)} aria-label="Training data file" />
                <select className="input select mp-select" value={mode} onChange={(e) => setMode(e.target.value)} aria-label="How to use the file">
                  <option value="replace">Replace the training data</option>
                  <option value="append">Add to the existing data</option>
                </select>
                <button type="button" className="btn btn-primary" disabled={!trainFile || !!busy} onClick={() => retrain('file')}>
                  {busy === 'retrain' ? 'Training…' : 'Retrain with this file'}
                </button>
              </div>
              <p className="mp-muted">
                Excel or CSV with the same columns as the original sheet.{' '}
                <a href={`/api/models/${tech}/template`}>Download column template</a> · <a href={`/api/models/${tech}/data`}>Download current training data</a>
              </p>

              <h3 className="form-section-title">Test</h3>
              <div className="mp-upload">
                <input ref={testRef} type="file" accept=".xlsx,.xls,.csv" onChange={(e) => { setTestFile(e.target.files[0] || null); setTest(null) }} aria-label="Test data file" />
                <button type="button" className="btn btn-secondary" disabled={!testFile || !!busy} onClick={runTest}>
                  {busy === 'test' ? 'Testing…' : 'Test the model on this file'}
                </button>
              </div>
              <p className="mp-muted">Scores the saved model on the file without changing it. Use data the model was not trained on for an honest result.</p>
              {test && (
                <>
                  <p className="mp-meta"><span><b>{test.n_rows}</b> rows tested</span>{test.rows_skipped > 0 && <span>{test.rows_skipped} incomplete row(s) skipped</span>}</p>
                  <Table rows={Object.entries(test.metrics).map(([k, m]) => [k, { ...m, model: '' }])} labels={test.labels} />
                </>
              )}
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
