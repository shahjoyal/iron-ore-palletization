import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useSimStore } from '../../store/useSimStore'

const LIMIT = 7

// Pop-up shown when SiO₂ goes above 7%: silica and alumina move in opposite directions.
export function SilicaNotice() {
  const sio2 = useSimStore((s) => s.params.feed.chemSio2)
  const al2o3 = useSimStore((s) => s.params.feed.chemAl2o3)
  const [open, setOpen] = useState(false)
  const prev = useRef(Number(sio2) || 0)

  useEffect(() => {
    const now = Number(sio2) || 0
    if (now > LIMIT && prev.current <= LIMIT) setOpen(true)
    prev.current = now
  }, [sio2])

  useEffect(() => {
    if (!open) return undefined
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open])

  if (!open) return null
  return createPortal(
    <div className="mp-overlay bento-overlay" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
      <section className="mp silica-notice" role="alertdialog" aria-modal="true" aria-label="Silica and alumina">
        <header className="mp-head">
          <div>
            <h2>Check Al₂O₃</h2>
            <p>Silica and alumina move in opposite directions</p>
          </div>
        </header>
        <div className="mp-body">
          <p className="silica-text">When SiO₂ goes above {LIMIT}%, Al₂O₃ has to come down to around <b>1.5%</b>.</p>
          <div className="silica-now">
            <span>SiO₂ <b className="mono">{sio2}%</b></span>
            <span>Al₂O₃ <b className="mono">{al2o3 || '—'}{al2o3 ? '%' : ''}</b></span>
          </div>
          <div className="bento-actions">
            <button type="button" className="bento-btn is-primary" onClick={() => setOpen(false)}>Got it</button>
          </div>
        </div>
      </section>
    </div>,
    document.body,
  )
}
