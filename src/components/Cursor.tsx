import { useEffect, useRef } from 'react'
import { gsap } from '../lib/scroll'
import { isTouch } from '../lib/pointer'

/** Ring cursor with lag; grows and labels itself over [data-cursor] targets. */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (isTouch) return
    document.body.classList.add('has-cursor')
    const el = dot.current!
    const xTo = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3' })
    const move = (e: PointerEvent) => {
      xTo(e.clientX)
      yTo(e.clientY)
      const t = (e.target as HTMLElement).closest?.('[data-cursor]') as HTMLElement | null
      const poke = document.body.classList.contains('cursor-poke')
      const text = poke ? 'Poke' : t?.dataset.cursor || ''
      el.classList.toggle('is-big', !!text)
      if (label.current && label.current.textContent !== text) label.current.textContent = text
    }
    const down = () => el.classList.add('is-down')
    const up = () => el.classList.remove('is-down')
    addEventListener('pointermove', move)
    addEventListener('pointerdown', down)
    addEventListener('pointerup', up)
    return () => {
      removeEventListener('pointermove', move)
      removeEventListener('pointerdown', down)
      removeEventListener('pointerup', up)
    }
  }, [])
  if (isTouch) return null
  return (
    <div className="cursor" ref={dot} aria-hidden="true">
      <span ref={label} />
    </div>
  )
}
