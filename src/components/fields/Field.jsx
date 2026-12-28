import { useState } from 'react'
import { useSimStore } from '../../store/useSimStore'

export function Field({ label, hint, warn, children, htmlFor }) {
  return (
    <div className={`field${warn ? ' is-warn' : ''}`}>
      <label className="field-label" htmlFor={htmlFor}>{label}</label>
      {children}
      {hint && <div className="field-hint">{hint}</div>}
    </div>
  )
}

const decimals = (step) => (String(step).split('.')[1] || '').length

const hash = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }

function PelletBed({ count, p, empty }) {
  const last = count - 1
  return (
    <div className="pellet-bed" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const on = !empty && (i === 0 ? p > 0 : i / last <= p + 0.0001)
        const size = 7 + Math.round(hash(i) * 3)
        const lift = Math.round((hash(i + 40) - 0.5) * 4)
        return <i key={i} className={`pellet${on ? ' is-on' : ''}`} style={{ '--s': `${size}px`, '--lift': `${lift}px` }} />
      })}
    </div>
  )
}

function ValueInput({ value, empty, onChange, min, max, step, label }) {
  const [draft, setDraft] = useState(null)
  const shown = draft ?? (empty ? '' : String(value))
  const clamp = (v) => Math.min(max, Math.max(min, v))
  const commitTyped = (t) => {
    const v = Number(t)
    if (t === '' || t === '.' || Number.isNaN(v)) return
    if (v >= min && v <= max) onChange(t)
  }
  return (
    <input className="slider-input mono" type="text" inputMode="decimal" autoComplete="off" placeholder="—"
      aria-label={`${label} value`} value={shown} style={{ width: `${Math.max(3, shown.length + 1)}ch` }}
      onFocus={(e) => e.target.select()} onPointerDown={(e) => e.stopPropagation()}
      onChange={(e) => {
        const t = e.target.value.replace(',', '.')
        if (!(min < 0 ? /^-?\d*\.?\d*$/ : /^\d*\.?\d*$/).test(t)) return
        setDraft(t); commitTyped(t)
      }}
      onBlur={() => {
        if (draft !== null && draft !== '' && draft !== '.' && !Number.isNaN(Number(draft))) onChange(clamp(Number(draft)).toFixed(decimals(step)))
        setDraft(null)
      }}
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />
  )
}

export function InlineSlider({ label, value, onChange, min, max, step, unit, unitSlot, id, hint, tip, hero, count = 22, className = '' }) {
  const empty = value === '' || value === undefined || value === null
  const n = empty ? min : Math.min(max, Math.max(min, Number(value)))
  const p = max === min ? 0 : (n - min) / (max - min)
  const claim = () => { if (empty) onChange(String(min)) }
  const sliderId = id ? `${id}-slider` : undefined
  return (
    <div className={`field field-pellet${hero ? ' is-hero' : ''}${empty ? ' is-empty' : ''} ${className}`}
      style={{ '--fill': empty ? 0 : p }} title={hint || `Range: ${min} – ${max}${unit || ''}`}>
      <div className="pellet-head">
        <label className="field-label" htmlFor={sliderId}>{label}</label>
        <span className="slider-value mono">
          <ValueInput value={value} empty={empty} onChange={onChange} min={min} max={max} step={step} label={label} />
          {unitSlot || (unit && <small>{unit}</small>)}
        </span>
      </div>
      <div className="pellet-slider" style={{ '--p': p }}>
        <PelletBed count={count} p={p} empty={empty} />
        <div className="pellet-rail" aria-hidden="true"><i /></div>
        <input id={sliderId} type="range" className="pellet-range" min={min} max={max} step={step} value={n}
          aria-label={label} onPointerDown={claim} onKeyDown={claim}
          onChange={(e) => onChange(Number(e.target.value).toFixed(decimals(step)))} />
        <span className="pellet-thumb" aria-hidden="true"><b /></span>
      </div>
      <div className="pellet-scale mono" aria-hidden="true"><span>{min}</span><span>{max}</span></div>
      {hint && <div className="field-hint">{hint}</div>}
      {tip && <p className="pellet-tip">{tip}</p>}
      {id && <input id={id} type="hidden" value={value ?? ''} readOnly />}
    </div>
  )
}

export function NumberField({ field }) {
  const { group, key, id, label, min, max, step, unit, hint, tip, hero } = field
  const value = useSimStore((s) => s.params[group][key])
  const setParam = useSimStore((s) => s.setParam)
  return <InlineSlider id={id} label={label} min={min} max={max} step={step} unit={unit} hint={hint} tip={tip} hero={hero}
    value={value} onChange={(v) => setParam(group, key, v)} />
}

export function SelectControl({ id, value, onChange, options, placeholder = 'Select…' }) {
  return (
    <div className="select-wrap">
      <select id={id} className="input select" value={value} onChange={(e) => onChange(e.target.value)}>
        {placeholder !== null && <option value="">{placeholder}</option>}
        {options.map((o) => {
          const opt = typeof o === 'string' ? { value: o, label: o } : o
          return <option key={opt.value} value={opt.value}>{opt.label}</option>
        })}
      </select>
    </div>
  )
}

export function SelectField({ field }) {
  const { group, key, id, label, options, hint } = field
  const value = useSimStore((s) => s.params[group][key])
  const setParam = useSimStore((s) => s.setParam)
  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <SelectControl id={id} value={value} options={options} onChange={(v) => setParam(group, key, v)} />
    </Field>
  )
}

export function NumberUnitField({ field }) {
  const { group, key, unitKey, id, unitId, label, units, ranges, hint } = field
  const value = useSimStore((s) => s.params[group][key])
  const unit = useSimStore((s) => s.params[group][unitKey])
  const setParam = useSimStore((s) => s.setParam)
  const [min, max, step] = ranges[unit] || ranges[units[0]]
  return (
    <InlineSlider id={id} label={label} hint={hint} min={min} max={max} step={step}
      value={value} onChange={(v) => setParam(group, key, v)}
      unitSlot={<UnitSelect id={unitId} value={unit} units={units} onChange={(u) => setParam(group, unitKey, u)} />} />
  )
}

export function UnitSelect({ id, value, units, onChange }) {
  return (
    <select id={id} className="unit-select mono" value={value} aria-label="Unit" onChange={(e) => onChange(e.target.value)}>
      {units.map((u) => <option key={u.value ?? u} value={u.value ?? u}>{u.label ?? u}</option>)}
    </select>
  )
}

export function renderField(field) {
  const props = { key: field.id, field }
  if (field.type === 'select') return <SelectField {...props} />
  if (field.type === 'numberUnit') return <NumberUnitField {...props} />
  return <NumberField {...props} />
}
