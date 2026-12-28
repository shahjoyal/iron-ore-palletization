import { Card } from '../cards/Card'
import { Section } from '../fields/Section'
import { InlineSlider } from '../fields/Field'
import { PSD_FIELDS } from '../../data/psdParams'
import { useSimStore } from '../../store/useSimStore'
import { emitTouch } from '../../lib/bus'

// "PSD" card: particle size distribution (display only, not sent to the models).
export function PsdCard({ open, active, onEnter, onLeave, onFocus, pos }) {
  const values = useSimStore((s) => s.params.psd)
  const setParam = useSimStore((s) => s.setParam)
  return (
    <div className={`dash-slot ${open ? 'is-open' : 'is-closed'}`} data-stage="psd">
      <div className="dash-card-wrap" onPointerEnter={() => onEnter('psd')} onPointerLeave={() => onLeave('psd')}
        onPointerDown={onFocus} onFocus={onFocus} tabIndex={open ? -1 : 0} aria-expanded={open}>
        <Card className={`card-input dash-input${active ? ' is-focus' : ''}${open ? ' is-open' : ' is-collapsed'}`}
          title={<><span className="dash-num mono">{pos}</span>PSD</>}
          meta={<span className="dash-blurb">Depends on grinding and ore chemistry</span>}>
          <div className="form-scroll" onFocusCapture={onFocus} onPointerDownCapture={onFocus} onInputCapture={emitTouch} onChangeCapture={emitTouch}>
            <div className="form is-dense">
              <Section note="Depends on grinding and ore chemistry">
                {PSD_FIELDS.map((f) => (
                  <InlineSlider key={f.id} id={f.id} label={f.label} min={f.min} max={f.max} step={f.step} unit={f.unit}
                    value={values[f.key]} onChange={(v) => setParam('psd', f.key, v)} />
                ))}
              </Section>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
