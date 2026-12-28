import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useSimStore } from '../../store/useSimStore'
import { modelKeyOf } from '../../data/modelMap'
import { api } from '../../lib/api'
import { Section } from '../fields/Section'
import { InlineSlider, NumberField } from '../fields/Field'
import { FLUXES } from '../../data/modelMap'
import { BentoniteModal } from '../dashboard/BentoniteModal'
import { BENTONITE_TYPES, bentoniteOf } from '../../data/bentonite'

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

function ObBlock() {
  const ob = useSimStore((s) => s.params.ob)
  const key = useSimStore((s) => modelKeyOf(s.params))
  const bento = useSimStore((s) => s.params.mix.bentoniteDosageValue)
  const setParam = useSimStore((s) => s.setParam)
  const patchGroup = useSimStore((s) => s.patchGroup)
  const [rel, setRel] = useState(null)

  useEffect(() => {
    if (!ob.on) return
    api.modelInfo(key).then((i) => setRel(i.relation || null)).catch(() => setRel(null))
  }, [ob.on, key])

  const shown = ob.on ? ob.value : '0'
  const choose = (on) => patchGroup('ob', on ? { on: true, value: ob.value === '' ? '0' : ob.value } : { on: false, value: '' })
  const slide = (v) => patchGroup('ob', Number(v) > 0 ? { on: true, value: v } : { on: false, value: '' })

  const hasVal = ob.on && ob.value !== '' && Number(ob.value) > 0
  const suggest = hasVal && rel ? clamp(rel.intercept + rel.slope * Number(ob.value), rel.bentonite_min, rel.bentonite_max) : null
  const sugText = suggest === null ? null : suggest.toFixed(1)
  const applied = sugText !== null && Number(bento) === Number(sugText)

  return (
    <div className={`ob-block${ob.on ? ' is-on' : ''}`}>
      <div className="ob-switch" role="radiogroup" aria-label="OB option">
        {[{ on: false, label: 'Without OB' }, { on: true, label: 'With OB' }].map((o) => (
          <button key={String(o.on)} type="button" role="radio" aria-checked={ob.on === o.on} id={o.on ? 'm-ob-with' : 'm-ob-without'}
            className={ob.on === o.on ? 'is-on' : ''} onClick={() => choose(o.on)}>
            <span>{o.label}</span>
          </button>
        ))}
      </div>
      <InlineSlider id="m-ob" label="OB consumption" min={0} max={70} step={0.5} unit="G/T" value={shown} onChange={slide} />
      <AnimatePresence>
        {sugText !== null && (
          <motion.div key={sugText} className="ob-suggest" role="status" initial={{ opacity: 0, y: 8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
            <span>With <b>{Number(ob.value)} G/T</b> OB, bentonite should be <strong>{sugText} Kg/T</strong></span>
            <button type="button" className="ob-apply" disabled={applied}
              onClick={() => setParam('mix', 'bentoniteDosageValue', sugText)}>{applied ? 'Applied' : 'Apply'}</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function MixForm() {
  const mix = useSimStore((s) => s.params.mix)
  const setParam = useSimStore((s) => s.setParam)
  const [bentoOpen, setBentoOpen] = useState(false)
  return (
    <div className="mix-layout">
      <Section title="Bentonite">
        <div className="bento-row">
          <span className="bento-type">{BENTONITE_TYPES[bentoniteOf(mix.bentoniteType)].label}</span>
          <button type="button" id="m-bento-type" className="bento-change" aria-haspopup="dialog" onClick={() => setBentoOpen(true)}>Change type</button>
        </div>
        <BentoniteModal open={bentoOpen} selected={mix.bentoniteType} onSelect={(v) => setParam('mix', 'bentoniteType', v)} onClose={() => setBentoOpen(false)} />
        <InlineSlider id="m-bento-dose" label="Bentonite dosage" min={0} max={20} step={0.1} unit="Kg/T"
          value={mix.bentoniteDosageValue} onChange={(v) => setParam('mix', 'bentoniteDosageValue', v)} />
      </Section>

      <Section title="Flux">
        {FLUXES.map((f) => (
          <InlineSlider key={f.key} id={f.id} label={f.label} min={0} max={60} step={0.1} unit="Kg/T"
            value={mix[f.key] ?? '0'} onChange={(v) => setParam('mix', f.key, v)} />
        ))}
      </Section>

      <Section title="OB">
        <ObBlock />
      </Section>

      <Section title="Mix material moisture">
        <div className="moist-card">
          <InlineSlider id="m-mmoist" label="Mix material moisture" min={7} max={13} step={0.1} unit="%"
            value={mix.mixMoisture} onChange={(v) => setParam('mix', 'mixMoisture', v)} />
        </div>
      </Section>
    </div>
  )
}
