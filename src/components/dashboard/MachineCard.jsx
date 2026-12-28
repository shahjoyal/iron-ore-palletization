import { AnimatePresence, motion } from 'framer-motion'
import { Card } from '../cards/Card'
import { Section } from '../fields/Section'
import { InlineSlider } from '../fields/Field'
import { machineParamsView } from '../../data/machineParams'
import { useSimStore } from '../../store/useSimStore'
import { emitTouch } from '../../lib/bus'

// "Machine parameters" card: four sliders for the selected machine, used as model inputs.
export function MachineCard({ open, active, onEnter, onLeave, onFocus, pos }) {
  const mode = useSimStore((s) => s.params.indu.mode)
  const values = useSimStore((s) => s.params.machine)
  const setParam = useSimStore((s) => s.setParam)
  const view = machineParamsView(mode)

  return (
    <div className={`dash-slot ${open ? 'is-open' : 'is-closed'}`} data-stage="machine">
      <div className="dash-card-wrap" onPointerEnter={() => onEnter('machine')} onPointerLeave={() => onLeave('machine')}
        onPointerDown={onFocus} onFocus={onFocus} tabIndex={open ? -1 : 0} aria-expanded={open}>
        <Card className={`card-input dash-input${active ? ' is-focus' : ''}${open ? ' is-open' : ' is-collapsed'}`}
          title={<><span className="dash-num mono">{pos}</span>Machine parameters</>}
          meta={<span className="dash-blurb">{view.title}</span>}>
          <div className="form-scroll" onFocusCapture={onFocus} onPointerDownCapture={onFocus} onInputCapture={emitTouch} onChangeCapture={emitTouch}>
            <div className="form is-dense">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={mode} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }}>
                  <Section>
                    {view.fields.map((f) => (
                      <InlineSlider key={f.id} id={f.id} label={f.label} min={f.min} max={f.max} step={f.step} unit={f.unit}
                        value={values[f.key]} onChange={(v) => setParam('machine', f.key, v)} />
                    ))}
                  </Section>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
