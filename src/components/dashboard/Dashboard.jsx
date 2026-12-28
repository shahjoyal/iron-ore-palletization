import { AnimatePresence, motion } from 'framer-motion'
import { Fragment, useEffect, useRef, useState } from 'react'
import { StageCard, ORDER } from './StageCard'
import { GreenBallCard } from './GreenBallCard'
import { FinalCard } from './FinalCard'
import { MachineCard } from './MachineCard'
import { DiscCard } from './DiscCard'
import { PsdCard } from './PsdCard'
import { SilicaNotice } from './SilicaNotice'
// import { VideoCard } from '../cards/VideoCard'
// import { STAGE_BY_ID, stageView } from '../../data/stages'
import { useSimStore } from '../../store/useSimStore'
import { useLivePrediction } from '../../hooks/useLivePrediction'

const pop = (delay = 0) => ({
  initial: { opacity: 0, y: 22, scale: 0.97 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, scale: 0.97 },
  transition: { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] },
})

function Waiting({ missing, status, error }) {
  const goTo = useSimStore((s) => s.goTo)
  const jump = (stage) => {
    goTo(stage)
    document.querySelector(`[data-stage="${stage}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }
  return (
    <div className="dash-wait">
      <i className="empty-note-dot" />
      {status === 'error' ? (
        <p><strong>Could not reach the model.</strong> {error}</p>
      ) : (
        <p className="dash-hint"><strong>Predictions appear here as you fill in the inputs.</strong> Still needed:{' '}
          {missing.map((m, i) => (
            <span key={m.key}>
              <button type="button" className="link-btn" onClick={() => jump(m.stage)}>{m.label}</button>
              {i < missing.length - 1 ? ', ' : ''}
            </span>
          ))}
        </p>
      )}
    </div>
  )
}

export function Dashboard() {
  useLivePrediction()
  const params = useSimStore((s) => s.params)
  const active = useSimStore((s) => s.active)
  const live = useSimStore((s) => s.live)
  const [hover, setHover] = useState(null)
  const timers = useRef({ enter: null, leave: null })
  useEffect(() => () => { clearTimeout(timers.current.enter); clearTimeout(timers.current.leave) }, [])
  const onEnter = (id) => {
    clearTimeout(timers.current.enter); clearTimeout(timers.current.leave)
    timers.current.enter = setTimeout(() => setHover(id), 140)
  }
  const onLeave = (id) => {
    clearTimeout(timers.current.enter); clearTimeout(timers.current.leave)
    timers.current.leave = setTimeout(() => setHover((h) => (h === id ? null : h)), 260)
  }
  const expandedId = hover || ([...ORDER, 'psd', 'disc', 'machine'].includes(active) ? active : 'feed')
  // const focusStage = stageView(STAGE_BY_ID[expandedId] || STAGE_BY_ID.feed, params)
  const card = (id) => <StageCard id={id} open={id === expandedId} onEnter={onEnter} onLeave={onLeave} />
  const cmp = !!(params.ob.on && live.base && live.final)
  const waiting = live.status === 'waiting' || (live.status === 'error' && !live.midsReady && !live.final)

  return (
    <main className="workspace">
      <SilicaNotice />
      <div className="dash dash-v">
        <div className="dash-left">
          {ORDER.map((id) => <Fragment key={id}>{card(id)}</Fragment>)}
          <PsdCard open={expandedId === 'psd'} active={active === 'psd'} pos={ORDER.length + 1} onEnter={onEnter} onLeave={onLeave}
            onFocus={() => { if (active !== 'psd') useSimStore.getState().goTo('psd') }} />
          <DiscCard open={expandedId === 'disc'} active={active === 'disc'} pos={ORDER.length + 2} onEnter={onEnter} onLeave={onLeave}
            onFocus={() => { if (active !== 'disc') useSimStore.getState().goTo('disc') }} />
          <MachineCard open={expandedId === 'machine'} active={active === 'machine'} pos={ORDER.length + 3} onEnter={onEnter} onLeave={onLeave}
            onFocus={() => { if (active !== 'machine') useSimStore.getState().goTo('machine') }} />
        </div>

        <div className="dash-right is-cmp">
          {waiting ? (
            <Waiting missing={live.missing} status={live.status} error={live.error} />
          ) : (
            <>
              <div className="dash-slot dash-out dash-out-mids">
                <AnimatePresence>{live.midsReady && <motion.div key="mids" className="dash-pop" {...pop(0)}><GreenBallCard /></motion.div>}</AnimatePresence>
                {!live.midsReady && <div className="dash-wait is-slot"><i className="spin" /><span className="dash-hint">Predicting green ball properties…</span></div>}
              </div>
              <div className="dash-slot dash-out dash-out-final">
                <AnimatePresence>{live.final && <motion.div key="final" className="dash-pop" {...pop(0.12)}><FinalCard /></motion.div>}</AnimatePresence>
                {!live.final && <div className="dash-wait is-slot"><i className="spin" /><span className="dash-hint">Predicting finished pellet quality…</span></div>}
              </div>
            </>
          )}
          {/* {!cmp && <div className="dash-slot dash-video">
            <VideoCard stage={focusStage} />
          </div>} */}
        </div>
      </div>
    </main>
  )
}
