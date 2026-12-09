/** Global pointer in client pixels, shared by DOM and 3D code. */
export const pointer = { x: innerWidth / 2, y: innerHeight / 2, active: false }
if (typeof window !== 'undefined') {
  window.addEventListener('pointermove', (e) => {
    pointer.x = e.clientX
    pointer.y = e.clientY
    pointer.active = true
  }, { passive: true })
}
export const isTouch = typeof window !== 'undefined' && matchMedia('(hover: none)').matches
export const isMobile = () => innerWidth < 760

/** Set by drag-to-rotate surfaces so a drag does not count as a click. */
export const drag = { moved: false }
