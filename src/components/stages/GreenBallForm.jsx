import { useEffect, useMemo, useRef, useState } from 'react'
import { useSimStore } from '../../store/useSimStore'
import { Section } from '../fields/Section'
import { InlineSlider } from '../fields/Field'
import { api } from '../../lib/api'
import { emitTouch } from '../../lib/bus'
import { buildInputs, missingInputs, techOf, MID_FIELD, MID_DECIMALS } from '../../data/modelMap'

const FIELDS = [
  { name: 'greenBallMoisture', field: 'moisture', id: 'm-gbp-moist', label: 'Green ball moisture', min: 7, max: 14, step: 0.01, unit: '%' },
  { name: 'gcs', field: 'gcs', id: 'm-gbp-gcs', label: 'GCS per green pellet', min: 0.6, max: 1.8, step: 0.01, unit: 'Kg' },
  { name: 'dropNumber', field: 'dropNumber', id: 'm-gbp-drop', label: 'Drop number', min: 0, max: 60, step: 0.1, unit: 'drops' },
]

const DEBOUNCE_MS = 350

export function GreenBallForm() {
  const params = useSimStore((s) => s.params)
  const manual = params.greenball.manual
  const setMid = useSimStore((s) => s.setMid)
  const resetMid = useSimStore((s) => s.resetMid)
  const applyMids = useSimStore((s) => s.applyMids)
  const goTo = useSimStore((s) => s.goTo)

  const tech = techOf(params)
  const inputs = useMemo(() => buildInputs(params), [params])
  const inputKey = JSON.stringify(inputs) + tech
  const missing = useMemo(() => missingInputs(inputs), [inputs])

  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const [warnings, setWarnings] = useState([])
  const [metrics, setMetrics] = useState(null)
  const [retry, setRetry] = useState(0)
  const predicted = useRef(null)

  useEffect(() => {
    api.modelInfo(tech).then((info) => setMetrics(info.metrics)).catch(() => setMetrics(null))
  }, [tech, retry])

  useEffect(() => {
    if (missing.length) {
      predicted.current = null
      setStatus('waiting')
      setWarnings([])
      applyMids({ moisture: '', gcs: '', dropNumber: '' })
      emitTouch()
      return undefined
    }
    setStatus('loading')
    const ctl = new AbortController()
    const t = setTimeout(() => {
      api.predictMids(tech, inputs, ctl.signal)
        .then((res) => {
          const fill = {}
          for (const f of FIELDS) fill[f.field] = res.mids[f.name].toFixed(MID_DECIMALS[f.name])
          predicted.current = fill
          applyMids(fill)
          setWarnings(res.warnings || [])
          setStatus('ready')
          emitTouch()
        })
        .catch((e) => { if (e.name === 'AbortError') return; setError(e.message); setStatus('error') })
    }, DEBOUNCE_MS)
    return () => { clearTimeout(t); ctl.abort() }
  }, [inputKey, retry])

  const useModel = (f) => {
    resetMid(f.field)
    if (predicted.current) { applyMids({ [f.field]: predicted.current[f.field] }); emitTouch() }
  }

  const jump = (stageId) => goTo(stageId)

  return (
    <>
      <Section title="Predicted from your inputs">
        <div className={`model-status is-${status}`} role="status" aria-live="polite">
          {status === 'waiting' && (
            <>
              <span className="chip check">Waiting for inputs</span>
              <p>Enter these first and the three values are predicted for you:{' '}
                {missing.map((m, i) => (
                  <span key={m.key}>
                    <button type="button" className="link-btn" onClick={() => jump(m.stage)}>{m.label}</button>
                    {i < missing.length - 1 ? ', ' : ''}
                  </span>
                ))}.
              </p>
            </>
          )}
          {status === 'loading' && (<><span className="chip ok"><i className="spin" /> Predicting</span><p>Running the model on your inputs…</p></>)}
          {status === 'ready' && (
            <>
              <span className="chip ok">Model predicted</span>
              <p>Calculated from the earlier stages and updated whenever they change. Drag a slider to enter a measured value instead.</p>
            </>
          )}
          {status === 'error' && (
            <>
              <span className="chip check">Model unavailable</span>
              <p>{error} <button type="button" className="link-btn" onClick={() => setRetry((n) => n + 1)}>Try again</button></p>
            </>
          )}
        </div>

        {FIELDS.map((f) => {
          const isManual = manual[f.field]
          const r2 = metrics?.[f.name]?.r2
          return (
            <div className="mid-field" key={f.id}>
              <InlineSlider id={f.id} label={f.label} min={f.min} max={f.max} step={f.step} unit={f.unit}
                value={params.greenball[f.field]} onChange={(v) => setMid(f.field, v)} />
              <div className="mid-meta">
                <span className={`chip ${isManual ? 'check' : 'ok'}`}>{isManual ? 'Entered by hand' : 'Model predicted'}</span>
                {isManual && <button type="button" className="link-btn" onClick={() => useModel(f)}>Use model value</button>}
                {typeof r2 === 'number' && <span className="mid-r2 mono" title="Cross-validated accuracy of this prediction (1.00 = perfect)">R² {r2.toFixed(2)}</span>}
              </div>
            </div>
          )
        })}
      </Section>

      {warnings.length > 0 && (
        <p className="form-note is-warn">
          Outside the range the model was trained on: {warnings.map((w) => `${w.label} (${w.value}, trained on ${w.min} – ${w.max})`).join('; ')}. Treat the prediction as less reliable.
        </p>
      )}
    </>
  )
}
