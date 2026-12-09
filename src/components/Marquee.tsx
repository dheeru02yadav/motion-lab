import { useEffect, useRef } from 'react'
import { gsap, scrollState } from '../lib/scroll'

/** Mono ticker. Speed and skew react to scroll velocity. */
export function Marquee({ items, className = '', reverse = false }: { items: string[]; className?: string; reverse?: boolean }) {
  const track = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = track.current!
    let x = 0
    let skew = 0
    const tick = (_t: number, dt: number) => {
      const v = scrollState.velocity
      const dir = reverse ? 1 : -1
      x += dir * (0.035 + Math.min(Math.abs(v) * 0.01, 0.4)) * dt
      const half = el.scrollWidth / 2
      if (half > 0) {
        if (x <= -half) x += half
        if (x > 0) x -= half
      }
      skew += (gsap.utils.clamp(-8, 8, v * 0.4) - skew) * 0.1
      el.style.transform = `translate3d(${x}px,0,0) skewX(${skew}deg)`
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [reverse])
  const row = items.map((t, i) => (
    <span key={i}>
      ( {t} ) <b>|</b>
    </span>
  ))
  return (
    <div className={`marquee ${className}`} aria-hidden="true">
      <div className="marquee__track" ref={track}>
        {row}
        {row}
        {row}
        {row}
      </div>
    </div>
  )
}
