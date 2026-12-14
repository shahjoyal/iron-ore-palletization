import { useEffect, useRef } from 'react'
import { animate } from 'framer-motion'

export function LiveNumber({ value, decimals = 1 }) {
  const ref = useRef(null)
  const prev = useRef(0)
  useEffect(() => {
    const c = animate(prev.current, value, {
      duration: 0.7, ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => { prev.current = v; if (ref.current) ref.current.textContent = v.toFixed(decimals) },
    })
    return () => c.stop()
  }, [value, decimals])
  return <span ref={ref}>{Number(value).toFixed(decimals)}</span>
}
