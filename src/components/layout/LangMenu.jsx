import { useEffect, useRef, useState } from 'react'
import { getLang, setLang } from '../../i18n/translator'

const LANGS = [['en', 'English'], ['ru', 'Русский']]

export function LangMenu() {
  const [lang, setCurrent] = useState(getLang)
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const away = (e) => { if (!ref.current.contains(e.target)) setOpen(false) }
    const esc = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc) }
  }, [open])
  const choose = (code) => { setLang(code); setCurrent(code); setOpen(false) }

  return (
    <div className="lang-menu" ref={ref}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen(false)}>
      <button type="button" className="lang-btn" aria-label="Language" aria-expanded={open}
        onClick={(e) => setOpen((o) => (e.nativeEvent.pointerType === 'mouse' ? true : !o))}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <circle cx="12" cy="12" r="9" /><ellipse cx="12" cy="12" rx="4" ry="9" /><path d="M3 12h18" />
        </svg>
      </button>
      {open && (
        <div className="lang-pop" data-no-i18n>
          {LANGS.map(([code, name]) => (
            <button key={code} type="button" lang={code} aria-pressed={lang === code} onClick={() => choose(code)}>{name}</button>
          ))}
        </div>
      )}
    </div>
  )
}
