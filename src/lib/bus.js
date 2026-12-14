const target = new EventTarget()
export const emitTouch = () => setTimeout(() => target.dispatchEvent(new Event('touch')), 0)
export const onTouch = (fn) => {
  target.addEventListener('touch', fn)
  return () => target.removeEventListener('touch', fn)
}
