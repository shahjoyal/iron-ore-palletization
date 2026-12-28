import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Segmented } from '../fields/Segmented'
import { BENTONITE_TYPES, bentoniteOf } from '../../data/bentonite'

const TABS = Object.entries(BENTONITE_TYPES).map(([value, t]) => ({ value, label: t.label }))

// Card that opens from "Change type": chemistry of the current and the activated bentonite.
export function BentoniteModal({ open, selected, onSelect, onClose }) {
  const [tab, setTab] = useState(bentoniteOf(selected))
  useEffect(() => { if (open) setTab(bentoniteOf(selected)) }, [open, selected])
  useEffect(() => {
    if (!open) return undefined
    const esc = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open, onClose])
  const t = BENTONITE_TYPES[tab]
  const inUse = bentoniteOf(selected) === tab

  return createPortal(
    <>
      {open && (
        <div className="mp-overlay bento-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <section className="mp bento-modal" role="dialog" aria-modal="true" aria-label="Bentonite type">
            <header className="mp-head">
              <div>
                <h2>Bentonite type</h2>
                <p>Typical chemistry of each type</p>
              </div>
              <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
              </button>
            </header>
            <div className="mp-body">
              <Segmented value={tab} onChange={setTab} options={TABS} />
              <div key={tab} className="mp-table-wrap bento-table">
                  <table className="mp-table">
                    <thead><tr><th colSpan={2}>{t.label} <small>· {t.note}</small></th></tr></thead>
                    <tbody>
                      {t.rows.map(([name, v, unit]) => (
                        <tr key={name}><td>{name}</td><td className="mono bento-val">{v} <small>{unit}</small></td></tr>
                      ))}
                    </tbody>
                  </table>
              </div>
              <div className="bento-actions">
                <button type="button" className="bento-btn" onClick={onClose}>Close</button>
                <button type="button" className="bento-btn is-primary" disabled={inUse} onClick={() => { onSelect(tab); onClose() }}>
                  {inUse ? 'In use' : 'Use this type'}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </>,
    document.body,
  )
}
