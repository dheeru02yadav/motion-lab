import { useEffect, useRef, useState } from 'react'
import { gsap, getLenis, ScrollTrigger } from '../lib/scroll'
import { getSnapshots, getThumbs, type Snaps } from '../lib/snapshots'
import type { Species } from '../lib/pets'
import { usePet } from '../lib/pets'
import { ScreenTrends, ScreenInspo, ScreenCharacters, ScreenBreakdown, ScreenIdeas } from './AppScreens'

const STEPS = [
  { word: 'TRENDING', title: 'Pet trends', text: 'PetPal shows what pets everywhere are into right now — from zoomies o’clock to tiny hat parades.' },
  { word: 'ALBUM', title: 'Photo album', text: 'Every mood gets saved. Smitten, sleepy, surprised — tap the heart to keep your favourites.' },
  { word: 'FRIENDS', title: 'Pet friends', text: 'Meet the whole gang. Switch pets anywhere on this page and the app updates instantly.' },
  { word: 'MY DAY', title: 'Daily breakdown', text: 'See how your buddy spent the day: playing, snacking and very serious napping.' },
  { word: 'PLAY', title: 'Play ideas', text: 'Vote on the best games and tap the button to invent a brand-new one for your pet.' },
]

// phone pose per step: rotateY, rotateX, rotateZ, y (vh), scale
const POSES = [
  [-20, 10, 4, 4, 0.94],
  [18, 6, -4, -2, 1],
  [-12, 14, 3, 3, 1.06],
  [0, 0, 0, 2, 1.3],
  [16, 8, -5, -2, 1],
]

const FLY = [
  ['Zoomies +214%', 'New trend', '●'],
  ['Smitten ♥', 'Album', '♥ 2.4k'],
  ['New friend ↑', 'Say hi', '★'],
  ['63% playing', 'Nap log', '◐'],
  ['▲ 248', 'Game ✦', 'Let’s play'],
]

export function PhoneShowcase() {
  const root = useRef<HTMLElement>(null)
  const phone = useRef<HTMLDivElement>(null)
  const [snaps, setSnaps] = useState<Snaps>({})
  const [step, setStep] = useState(0)
  const stRef = useRef<ScrollTrigger | null>(null)

  const pet = usePet()
  const [thumbs, setThumbs] = useState<Partial<Record<Species, string>>>({})
  useEffect(() => {
    getThumbs().then(setThumbs)
  }, [])
  useEffect(() => {
    let live = true
    getSnapshots(pet.id).then((s) => live && setSnaps(s))
    return () => {
      live = false
    }
  }, [pet.id])

  useEffect(() => {
    const q = gsap.utils.selector(root)
    const ctx = gsap.context(() => {
      const screens = q('.scr') as HTMLElement[]
      const p = phone.current!
      const mm = gsap.matchMedia()
      mm.add({ desk: '(min-width: 760px)', mob: '(max-width: 759px)' }, (c) => {
        const desk = c.conditions!.desk
        const s = desk ? 1 : 0.86
        gsap.set(screens.slice(1), { clipPath: 'inset(100% 0% 0% 0% round 3.6em)' })
        gsap.set(p, { rotateY: POSES[0][0], rotateX: POSES[0][1] + 30, rotateZ: POSES[0][2], y: '40vh', scale: POSES[0][4] * s })

        // entry: the phone swings up into its first pose as the panel arrives
        gsap.to(p, {
          rotateX: POSES[0][1],
          y: POSES[0][3] + 'vh',
          ease: 'power2.out',
          scrollTrigger: { trigger: root.current, start: 'top 90%', end: 'top top', scrub: 1 },
        })
        gsap.from(q('.app__panel'), {
          clipPath: 'inset(12% 8% 0% 8% round 60px)',
          ease: 'power2.out',
          scrollTrigger: { trigger: root.current, start: 'top 95%', end: 'top 10%', scrub: 1 },
        })

        const tl = gsap.timeline({
          defaults: { ease: 'power2.inOut' },
          scrollTrigger: {
            trigger: root.current,
            start: 'top top',
            end: desk ? '+=520%' : '+=420%',
            pin: q('.app__pin')[0],
            scrub: 1,
            onUpdate: (st) => {
              const i = Math.min(STEPS.length - 1, Math.floor(st.progress * STEPS.length * 0.999 + 0.12))
              setStep((prev) => (prev === i ? prev : i))
              const ry = gsap.getProperty(p, 'rotateY') as number
              p.style.setProperty('--gx', `${50 + ry * 2.2}%`)
              q('.app__bar i')[0]?.style.setProperty('transform', `scaleY(${st.progress})`)
            },
          },
        })
        stRef.current = tl.scrollTrigger!

        for (let i = 1; i < STEPS.length; i++) {
          const at = i - 0.55
          const [ry, rx, rz, y, sc] = POSES[i]
          // UI chips fly from the edges into the screen, then the new screen wipes up
          tl.fromTo(
            q(`.fly--${i} .fly__chip`),
            { x: (j: number) => (j % 2 ? 1 : -1) * (desk ? 34 : 30) + 'vw', y: (j: number) => (j - 1) * 18 + 'vh', scale: 1, autoAlpha: 0 },
            {
              keyframes: [
                { autoAlpha: 1, x: (j: number) => (j % 2 ? 1 : -1) * (desk ? 20 : 26) + 'vw', duration: 0.25, ease: 'power2.out' },
                { x: 0, y: 0, scale: 0.25, autoAlpha: 0, duration: 0.3, ease: 'power3.in' },
              ],
              stagger: 0.05,
            },
            at - 0.1,
          )
            .to(p, { rotateY: ry, rotateX: rx, rotateZ: rz, y: y + 'vh', scale: sc * s, duration: 0.9 }, at)
            .to(screens[i - 1], { yPercent: -12, scale: 0.92, filter: 'brightness(0.6)', duration: 0.5 }, at + 0.3)
            .to(screens[i], { clipPath: 'inset(0% 0% 0% 0% round 3.6em)', duration: 0.5, ease: 'power3.inOut' }, at + 0.3)
            .fromTo(
              screens[i].querySelectorAll('.ui-in'),
              { y: 24, autoAlpha: 0 },
              { y: 0, autoAlpha: 1, stagger: 0.015, duration: 0.25, ease: 'power3.out' },
              at + 0.3,
            )
        }
        tl.to(p, { rotateY: -6, rotateX: 4, y: '-4vh', scale: 0.9 * s, duration: 0.6 }, STEPS.length - 0.6)
      })
      return () => mm.revert()
    }, root)
    return () => ctx.revert()
  }, [])

  // per-step side effects: counters on the breakdown screen
  useEffect(() => {
    const root_ = root.current!
    if (step === 3) {
      root_.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
        const o = { v: 0 }
        gsap.to(o, { v: +el.dataset.count!, duration: 1.4, ease: 'power3.out', onUpdate: () => (el.textContent = String(Math.round(o.v))) })
      })
    }
    // the big background word swaps letter-by-letter
    gsap.fromTo(root_.querySelectorAll('.app__word .ch'), { yPercent: 100 }, { yPercent: 0, duration: 0.8, stagger: 0.03, ease: 'expo.out', overwrite: true })
  }, [step])

  const goStep = (i: number) => {
    const st = stRef.current
    const l = getLenis()
    if (!st || !l) return
    l.scrollTo(st.start + (st.end - st.start) * ((i + 0.12) / STEPS.length), { duration: 1.4 })
  }

  return (
    <section id="app" className="app" ref={root} data-theme="light">
      <div className="app__pin">
        <div className="app__panel">
          <div className="app__word" aria-hidden="true">
            {[...STEPS[step].word].map((c, i) => (
              <span className="ch" key={step + '-' + i}>
                {c}
              </span>
            ))}
          </div>

          <div className="app__side app__side--l">
            <span className="mono">( 05 ) — PETPAL / THE APP</span>
            <div className="app__num">
              <b key={step}>{String(step + 1).padStart(2, '0')}</b>
              <span>/05</span>
            </div>
            <h3 key={'t' + step} className="app__title">
              {STEPS[step].title}
            </h3>
            <p key={'p' + step} className="app__text">
              {STEPS[step].text}
            </p>
          </div>

          <div className="app__side app__side--r">
            <div className="app__bar">
              <i />
            </div>
            <ol>
              {STEPS.map((s, i) => (
                <li key={s.word} className={i === step ? 'on' : ''}>
                  <button onClick={() => goStep(i)} data-cursor="Jump">
                    <em>{String(i + 1).padStart(2, '0')}</em> {s.title}
                  </button>
                </li>
              ))}
            </ol>
          </div>

          {FLY.map((chips, i) => (
            <div key={i} className={`fly fly--${i}`} aria-hidden="true">
              {chips.map((c, j) => (
                <span key={j} className={`fly__chip fly__chip--${j}`}>
                  {c}
                </span>
              ))}
            </div>
          ))}

          <div className="phone-stage">
            <div className="phone" ref={phone}>
              <div className="phone__edge" />
              <div className="phone__edge phone__edge--2" />
              <div className="phone__body">
                <span className="phone__btn phone__btn--a" />
                <span className="phone__btn phone__btn--b" />
                <span className="phone__btn phone__btn--c" />
                <div className="phone__screen">
                  <ScreenTrends snaps={snaps} />
                  <ScreenInspo snaps={snaps} />
                  <ScreenCharacters snaps={snaps} thumbs={thumbs} />
                  <ScreenBreakdown />
                  <ScreenIdeas snaps={snaps} />
                  <span className="phone__island" />
                  <span className="phone__glare" />
                </div>
              </div>
            </div>
            <div className="phone-shadow" />
          </div>
        </div>
      </div>
    </section>
  )
}
