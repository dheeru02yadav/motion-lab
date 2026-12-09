import { useEffect, useRef, useState } from 'react'
import { gsap, scrollToId, getLenis } from '../lib/scroll'
import { on } from '../lib/bus'
import { Chars } from './Chars'

const LINKS = [
  ['hero', 'Say hi'],
  ['what', 'Skills'],
  ['showcase', 'Pet studio'],
  ['petfile', 'Pet file'],
  ['app', 'PetPal app'],
  ['trends', 'Growing up'],
  ['ask', 'Ask me'],
  ['end', 'Make friends'],
] as const

export function Header() {
  const [open, setOpen] = useState(false)
  const head = useRef<HTMLElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const tl = useRef<gsap.core.Timeline | null>(null)

  useEffect(() => {
    gsap.set(head.current, { yPercent: -120 })
    return on('intro', () => gsap.to(head.current, { yPercent: 0, duration: 1.1, delay: 0.9, ease: 'expo.out' }))
  }, [])

  useEffect(() => {
    const m = menu.current!
    tl.current = gsap
      .timeline({ paused: true })
      .set(m, { visibility: 'visible' })
      .fromTo(m, { clipPath: 'circle(0% at 96% 3%)' }, { clipPath: 'circle(150% at 96% 3%)', duration: 0.9, ease: 'expo.inOut' })
      .fromTo(m.querySelectorAll('.menu__link .ch'), { yPercent: 110 }, { yPercent: 0, duration: 0.7, ease: 'power4.out', stagger: 0.012 }, '-=0.45')
      .fromTo(m.querySelectorAll('.menu__foot > *'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, stagger: 0.06, duration: 0.5 }, '-=0.5')
  }, [])

  useEffect(() => {
    if (!tl.current) return
    const l = getLenis()
    if (open) {
      l?.stop()
      tl.current.timeScale(1).play()
    } else {
      l?.start()
      tl.current.timeScale(1.6).reverse()
    }
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [open])

  const go = (id: string) => {
    setOpen(false)
    setTimeout(() => scrollToId(id), 350)
  }

  return (
    <>
      <header className="head" ref={head}>
        <button className="head__logo" onClick={() => go('hero')} data-cursor="Top">
          MOTION<span>●</span>LAB
        </button>
        <nav className="head__nav">
          {LINKS.filter(([id]) => ['showcase', 'petfile', 'app', 'ask'].includes(id)).map(([id, label], i) => (
            <span key={id}>
              {i > 0 && <i>•</i>}
              <button onClick={() => go(id)}>( {label.toUpperCase()} )</button>
            </span>
          ))}
        </nav>
        <button className="head__menu" onClick={() => setOpen((o) => !o)} aria-expanded={open} data-cursor={open ? 'Close' : 'Menu'}>
          <span className="head__plus" style={{ transform: open ? 'rotate(45deg)' : 'none' }}>+</span> ( {open ? 'CLOSE' : 'MENU'} )
        </button>
      </header>
      <div className={`menu ${open ? 'is-open' : ''}`} ref={menu} aria-hidden={!open}>
        <div className="menu__links">
          {LINKS.map(([id, label], i) => (
            <button key={id} className="menu__link" onClick={() => go(id)} tabIndex={open ? 0 : -1} data-cursor="Go">
              <em>{String(i + 1).padStart(2, '0')}</em>
              <span className="menu__mask">
                <Chars text={label.toUpperCase()} />
              </span>
            </button>
          ))}
        </div>
        <div className="menu__foot">
          <a href="mailto:hello@motionlab.studio">HELLO@MOTIONLAB.STUDIO</a>
          <span>( BY DHEERU YADAV — BCA 1ST YEAR )</span>
          <span>PRESS ESC TO CLOSE</span>
        </div>
      </div>
    </>
  )
}
