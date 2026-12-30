import { useEffect, useRef, useState } from 'react'
import { PLANTS } from '../../data/plants'
import { ModelPanel } from './ModelPanel'
import { InlineSlider, SelectControl } from '../fields/Field'
import { useSimStore } from '../../store/useSimStore'
import { LangMenu } from './LangMenu'

function signOut() {
  try { sessionStorage.removeItem('abhitech_auth') } catch (e) { }
  window.location.href = 'home.html'
}

const MACHINES = [{ value: 'furnace', label: 'Induration furnace' }, { value: 'grate', label: 'Grate kiln' }]

function TgCcsDropdown() {
  const value = useSimStore((s) => s.params.indu.tgCcs)
  const setParam = useSimStore((s) => s.setParam)
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const away = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    const esc = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc) }
  }, [open])
  return (
    <div className="topbar-field tg-drop" ref={ref}>
      <span>TG CCS</span>
      <button type="button" id="tg-ccs-toggle" className={`tg-btn${value === '' ? ' is-empty' : ''}`} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <b className="mono">{value === '' ? 'Add' : value}</b>{value !== '' && <small>Kg/P</small>}
        <svg viewBox="0 0 12 8" width="10" height="7" aria-hidden="true"><path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
      </button>
      {open && (
        <div className="tg-pop" role="dialog" aria-label="TG CCS">
          <InlineSlider id="m-tgccs" label="TG CCS" min={0} max={80} step={1} unit="Kg/P" value={value} onChange={(v) => setParam('indu', 'tgCcs', v)} />
        </div>
      )}
    </div>
  )
}

const ORE_TYPES = ['Hematite', 'Magnetite']

export function Header() {
  const oreType = useSimStore((s) => s.params.feed.oreType)
  const setParam = useSimStore((s) => s.setParam)
  const { plant, capacity, setPlant, setCapacity, reset } = useSimStore()
  const mode = useSimStore((s) => s.params.indu.mode)
  const patchGroup = useSimStore((s) => s.patchGroup)
  const [modelsOpen, setModelsOpen] = useState(false)
  return (
    <>
    <header className="topbar">
      <a className="brand" href="home.html" aria-label="Abhitech Energycon home">
        <img src="./logo.png" alt="" />
        <span className="brand-text">
          <strong>Abhitech</strong>
          <small>Pelletization simulator</small>
        </span>
      </a>
      <div className="topbar-fields">
        <label className="topbar-field">
          <span>Plant</span>
          <SelectControl id="plantName" value={plant} options={PLANTS} placeholder="Select plant" onChange={setPlant} />
        </label>
        <label className="topbar-field is-ore">
          <span>Ore type</span>
          <SelectControl id="m-ore-type" value={oreType} options={ORE_TYPES} placeholder={null} onChange={(v) => setParam('feed', 'oreType', v)} />
        </label>
        <label className="topbar-field">
          <span>Machine</span>
          <SelectControl id="machineType" value={mode} options={MACHINES} placeholder="Select machine" onChange={(v) => patchGroup('indu', { mode: v || 'furnace' })} />
        </label>
        {mode === 'grate' && <TgCcsDropdown />}
        <InlineSlider id="plantCapacity" className="topbar-capacity" label="Capacity" min={0} max={2000} step={5} unit="TPH"
          value={capacity} onChange={setCapacity} />
      </div>
      <nav className="topbar-nav">
        <a href="home.html">Home</a>
        <button type="button" className="nav-btn" onClick={reset}>Reset</button>
        <button type="button" className="nav-btn" onClick={() => setModelsOpen(true)}>Models</button>
        <button type="button" className="nav-btn is-signout" onClick={signOut}>Sign out</button>
        <LangMenu />
      </nav>
    </header>
    <ModelPanel open={modelsOpen} onClose={() => setModelsOpen(false)} />
    </>
  )
}
