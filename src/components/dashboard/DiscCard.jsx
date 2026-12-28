import { Card } from '../cards/Card'
import { Section } from '../fields/Section'
import { InlineSlider } from '../fields/Field'
import { DISC_FIELDS } from '../../data/discParams'
import { useSimStore } from '../../store/useSimStore'
import { emitTouch } from '../../lib/bus'

// "Disc parameters" card: balling disc angle and speed (display only, not sent to the models).
export function DiscCard({ open, active, onEnter, onLeave, onFocus, pos }) {
  const values = useSimStore((s) => s.params.disc)
  const setParam = useSimStore((s) => s.setParam)
  return (
    <div className={`dash-slot ${open ? 'is-open' : 'is-closed'}`} data-stage="disc">
      <div className="dash-card-wrap" onPointerEnter={() => onEnter('disc')} onPointerLeave={() => onLeave('disc')}
        onPointerDown={onFocus} onFocus={onFocus} tabIndex={open ? -1 : 0} aria-expanded={open}>
        <Card className={`card-input dash-input${active ? ' is-focus' : ''}${open ? ' is-open' : ' is-collapsed'}`}
          title={<><span className="dash-num mono">{pos}</span>Disc parameters</>}
          meta={<span className="dash-blurb">Balling disc</span>}>
          <div className="form-scroll" onFocusCapture={onFocus} onPointerDownCapture={onFocus} onInputCapture={emitTouch} onChangeCapture={emitTouch}>
            <div className="form is-dense">
              <Section>
                {DISC_FIELDS.map((f) => (
                  <InlineSlider key={f.id} id={f.id} label={f.label} min={f.min} max={f.max} step={f.step} unit={f.unit}
                    value={values[f.key]} onChange={(v) => setParam('disc', f.key, v)} />
                ))}
              </Section>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
