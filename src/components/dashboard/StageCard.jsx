import { Card } from '../cards/Card'
import { StageForm } from '../stages'
import { STAGE_BY_ID, stageView } from '../../data/stages'
import { useSimStore } from '../../store/useSimStore'
import { emitTouch } from '../../lib/bus'

export const ORDER = ['feed', 'grind', 'filter', 'mix']

export function StageCard({ id, open, onEnter, onLeave, below = null, className = '' }) {
  const params = useSimStore((s) => s.params)
  const active = useSimStore((s) => s.active)
  const goTo = useSimStore((s) => s.goTo)
  const stage = stageView(STAGE_BY_ID[id], params)
  const pos = ORDER.indexOf(id)
  const sparse = !!stage.sections && stage.sections(params).reduce((n, sec) => n + sec.fields.length, 0) <= 1
  const focus = () => { if (active !== id) goTo(id) }

  return (
    <div className={`dash-slot ${open ? 'is-open' : 'is-closed'}${below ? ' has-video' : ''} ${className}`} data-stage={id}>
      <div className="dash-card-wrap" onPointerEnter={() => onEnter(id)} onPointerLeave={() => onLeave(id)}
        onPointerDown={focus} onFocus={focus} tabIndex={open ? -1 : 0} aria-expanded={open}>
      <Card className={`card-input dash-input${active === id ? ' is-focus' : ''}${open ? ' is-open' : ' is-collapsed'}`}
        title={<><span className="dash-num mono">{pos + 1}</span>{stage.title}</>}
        meta={<span className="dash-blurb">{stage.blurb}</span>}>
        <div className="form-scroll" onFocusCapture={focus} onPointerDownCapture={focus} onInputCapture={emitTouch} onChangeCapture={emitTouch}>
          <div className={`form${sparse ? ' is-sparse' : ' is-dense'}`}>
            <StageForm stage={stage} />
          </div>
        </div>
      </Card>
      </div>
      {below}
    </div>
  )
}
