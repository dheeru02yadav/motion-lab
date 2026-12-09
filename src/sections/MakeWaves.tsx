import { useEffect, useRef, useState } from 'react'
import { gsap, scrollToId, reduced } from '../lib/scroll'
import { MascotView, makeCtrl } from '../three/Mascot'
import { Marquee } from '../components/Marquee'

const WORDS = ['MAKE', 'FRIENDS']

/**
 * Giant closing type. A width-wave travels through the letters (the variable
 * font's wdth axis), letters ride a sine swell, and the mascot surfaces
 * between the lines to wave goodbye.
 */
export function MakeWaves() {
  const root = useRef<HTMLElement>(null)
  const mascotBox = useRef<HTMLDivElement>(null)
  const ctrl = useRef(makeCtrl({ rise: 0, camZ: 5.4, camY: 1.35, mood: 'idle' })).current

  useEffect(() => {
    const q = gsap.utils.selector(root)
    const ctx = gsap.context(() => {
      const chars = q('.mw__ch') as HTMLElement[]
      const wave = { phase: 0, amp: 0, stretch: 0 }
      const apply = () => {
        chars.forEach((el, i) => {
          const s = Math.max(0, Math.sin(wave.phase * 1.4 - i * 0.75))
          const w = 62 + wave.stretch * (8 + 34 * s)
          el.style.fontVariationSettings = `'wdth' ${w.toFixed(1)}`
          const y = Math.sin(wave.phase - i * 0.6) * wave.amp
          el.style.transform = `translate3d(0, ${y.toFixed(2)}%, 0) scaleY(${(1 + s * wave.stretch * 0.08).toFixed(3)})`
        })
      }
      apply()

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: root.current,
          start: 'top top',
          end: reduced ? '+=100%' : '+=240%',
          pin: q('.mw__pin')[0],
          scrub: 1,
        },
        onUpdate: apply,
      })
      // words rise in while the section scrolls into view (no blank first screen)
      gsap.fromTo(q('.mw__line'), { yPercent: (i: number) => (i ? 70 : -70), autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, ease: 'power3.out', scrollTrigger: { trigger: root.current, start: 'top 80%', end: 'top 10%', scrub: 0.8 } })
      tl.to(wave, { phase: Math.PI * 6, duration: 4 }, 0)
        .to(wave, { amp: 9, stretch: 1, duration: 1.2, ease: 'power2.inOut' }, 0.2)
        // the mascot surfaces between the lines, waves, and ducks back down
        .to(ctrl, { rise: 1, duration: 0.7, ease: 'back.out(1.6)' }, 1.1)
        .add(() => (ctrl.mood = 'wave'), 1.3)
        .to(ctrl, { lookX: 0.0, lookY: 0.1, duration: 0.1 }, 1.3)
        .add(() => (ctrl.mood = 'happy'), 2.5)
        .to(wave, { amp: 0, stretch: 0.25, duration: 1, ease: 'power2.inOut' }, 2.7)
        .to(ctrl, { rise: 0, duration: 0.6, ease: 'back.in(1.6)' }, 3.2)
        .to(q('.mw__line'), { scale: 0.92, yPercent: (i: number) => (i ? 10 : -10), duration: 0.8, ease: 'power2.in' }, 3.2)
        .to(q('.mw__fill'), { scaleY: 1, duration: 0.7, ease: 'power3.in' }, 3.75)
    }, root)
    return () => ctx.revert()
  }, [ctrl])

  return (
    <section id="end" className="mw" ref={root} data-theme="light">
      <div className="mw__pin">
        <Marquee className="mw__marq" items={['MAKE FRIENDS', 'BE KIND TO PETS', '+', 'ADOPT, DON’T SHOP', 'MOTION LAB ©2026']} />
        <div className="mw__words" aria-label="Make friends">
          {WORDS.map((w, li) => (
            <div key={w} className={`mw__line mw__line--${li}`} aria-hidden="true">
              {[...w].map((c, i) => (
                <span key={i} className="mw__ch">
                  {c}
                </span>
              ))}
            </div>
          ))}
          <div className="mw__mascot" ref={mascotBox}>
            <MascotView ctrl={ctrl} track={mascotBox} className="view" shadow={false} />
          </div>
        </div>
        <div className="mw__fill" />
      </div>
    </section>
  )
}

export function Footer() {
  const [copied, setCopied] = useState(false)
  const email = 'hello@motionlab.studio'
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      location.href = `mailto:${email}`
    }
  }
  const mark = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.foot__mark span', {
        yPercent: 100,
        scaleY: 1.6,
        transformOrigin: '50% 100%',
        ease: 'power3.out',
        scrollTrigger: { trigger: mark.current, start: 'top bottom', end: 'bottom bottom', scrub: 1 },
      })
    }, mark)
    return () => ctx.revert()
  }, [])
  const [time, setTime] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <footer className="foot" data-theme="dark">
      <div className="foot__grid mono">
        <nav className="foot__nav">
          {[
            ['hero', 'Home'],
            ['what', 'What AI can do'],
            ['showcase', 'Meet Bun'],
            ['app', 'The app'],
            ['trends', 'Trends'],
          ].map(([id, l]) => (
            <button key={id} onClick={() => scrollToId(id)} data-cursor="Go">
              {l}
            </button>
          ))}
        </nav>
        <div className="foot__social">
          <span>( SOCIAL )</span>
          <a href="https://www.instagram.com/" target="_blank" rel="noreferrer" data-cursor="Open">
            Instagram ↗
          </a>
          <a href="https://www.linkedin.com/" target="_blank" rel="noreferrer" data-cursor="Open">
            LinkedIn ↗
          </a>
          <a href="https://www.youtube.com/" target="_blank" rel="noreferrer" data-cursor="Open">
            YouTube ↗
          </a>
        </div>
        <div className="foot__about">
          <p>MOTION LAB IS A HOME FOR LITTLE 3D BUDDIES — BUN, MOCHI, BISCUIT AND BAO — BUILT WITH CODE, FUR SHADERS AND A LOT OF LOVE.</p>
          <p>REAL PETS NEED REAL HOMES: IF YOU CAN, ADOPT FROM A LOCAL SHELTER. 🐾</p>
          <button className="foot__mail" onClick={copy} data-cursor={copied ? 'Copied' : 'Copy'}>
            {copied ? 'COPIED TO CLIPBOARD ✓' : email.toUpperCase()}
          </button>
          <span>
            LOCAL TIME {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })} · OPEN FOR PROJECTS
          </span>
        </div>
        <button className="foot__top" onClick={() => scrollToId('hero')} data-cursor="Top">
          ↑ BACK TO TOP
        </button>
      </div>
      <div className="foot__mark" ref={mark}>
        <span data-fit="1">MOTION LAB</span>
      </div>
      <div className="foot__credit">
        <span className="mono">( CREDITS )</span>
        <p>
          Designed &amp; developed by <b>Dheeru Yadav</b>
        </p>
        <span className="mono">BCA 1ST YEAR STUDENT · REACT · THREE.JS · GSAP · 2026</span>
      </div>
      <div className="foot__base mono">
        <span>+ ( MADE WITH ♥ BY DHEERU YADAV ) — ( 2026 )</span>
        <span>( TERMS ) • ( PRIVACY ) • ( COOKIES: NONE )</span>
      </div>
    </footer>
  )
}
