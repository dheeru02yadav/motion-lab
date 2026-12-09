import { useEffect, useRef, useState } from 'react'
import { gsap } from '../lib/scroll'
import { emit, state } from '../lib/bus'
import { getThumbs } from '../lib/snapshots'
import { fitAll } from '../lib/fit'

/** Counts to 100 while fonts and mascot artwork load, then wipes away. */
export function Preloader() {
  const root = useRef<HTMLDivElement>(null)
  const num = useRef<HTMLSpanElement>(null)
  const [gone, setGone] = useState(false)

  useEffect(() => {
    const counter = { v: 0 }
    let target = 0
    let finished = false
    const tick = () => {
      counter.v += (target - counter.v) * 0.08 + 0.15
      if (counter.v > target) counter.v = target
      if (num.current) num.current.textContent = String(Math.floor(counter.v)).padStart(3, '0')
      if (counter.v >= 99.5 && !finished) {
        finished = true
        leave()
      }
    }
    gsap.ticker.add(tick)
    const min = new Promise((r) => setTimeout(r, 1300))
    target = 30
    document.fonts.ready.then(() => {
      target = 60
      fitAll()
    })
    Promise.all([document.fonts.ready, getThumbs(), min]).then(() => {
      target = 100
    })
    const leave = () => {
      state.ready = true
      emit('ready')
      const tl = gsap.timeline({ onComplete: () => setGone(true) })
      tl.to('.pre__meta, .pre__num', { yPercent: -120, duration: 0.6, ease: 'power3.in', stagger: 0.05 })
        .to(root.current, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1, ease: 'expo.inOut' }, '-=0.1')
        .add(() => emit('intro'), '-=0.55')
    }
    return () => gsap.ticker.remove(tick)
  }, [])

  if (gone) return null
  return (
    <div className="pre" ref={root} aria-hidden="true">
      <div className="pre__meta">
        <span>MOTION LAB ©2026</span>
        <span>( BRUSHING THE FUR )</span>
        <span>A DHEERU YADAV PROJECT</span>
      </div>
      <div className="pre__numwrap">
        <span className="pre__num" ref={num}>000</span>
      </div>
    </div>
  )
}
