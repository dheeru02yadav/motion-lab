import { useEffect, useRef } from 'react'
import { gsap, scrollToId, ScrollTrigger } from '../lib/scroll'
import { usePet } from '../lib/pets'
import { MascotView, makeCtrl } from '../three/Mascot'
import { Chars } from '../components/Chars'
import { Marquee } from '../components/Marquee'
import { Star } from '../components/Shapes'


/**
 * A pinned motion-design "film": the four words build, recolour, rearrange
 * and overlap while the mascot box travels between them; finally the O of DO
 * floods the screen black and hands over to the showcase.
 */
export function WhatAI() {
  const root = useRef<HTMLElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const ctrl = useRef(makeCtrl({ camZ: 4.6, camY: 1.3, lookX: 0, lookY: 0 })).current
  const pet = usePet()
  const TICKER = ['BINKIES', 'ZOOMIES', '+', `WHAT ${pet.name} CAN DO`, 'HEAD PATS', '•', 'NAP MODE', 'SNACK RADAR']

  useEffect(() => {
    const q = gsap.utils.selector(root)
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()
      mm.add({ desk: '(min-width: 760px)', mob: '(max-width: 759px)' }, (c) => {
        const desk = c.conditions!.desk
        const k = desk ? 1 : 0.6 // motion amplitude
        gsap.set(q('.w-what .ch'), { yPercent: -110 })
        gsap.set(q('.w-ai .ch'), { xPercent: -130 })
        gsap.set(q('.w-can .ch'), { xPercent: 130 })
        gsap.set(q('.w-do .ch'), { yPercent: 110 })
        gsap.set(q('.what__rule'), { scaleX: 0 })
        gsap.set(q('.what__rule .pill'), { autoAlpha: 0 })
        gsap.set(q('.what__tag'), { autoAlpha: 0 })
        gsap.set(q('.what__box'), { scale: 0, rotate: -14 })
        gsap.set(q('.what__paren--l'), { x: '1.2em' })
        gsap.set(q('.what__paren--r'), { x: '-1.2em' })
        gsap.set(q('.what__star'), { scale: 0, rotate: -180 })
        gsap.set(q('.what__fill'), { scale: 0 })
        gsap.set(q('.what__hl'), { scaleX: 0 })

        const tl = gsap.timeline({
          defaults: { ease: 'power3.inOut', duration: 1 },
          scrollTrigger: {
            trigger: root.current,
            start: 'top top',
            end: desk ? '+=420%' : '+=320%',
            scrub: 1.1,
            pin: q('.what__pin')[0],
            onUpdate: (st) => {
              // the mascot looks the way it is travelling
              const v = gsap.utils.clamp(-1, 1, st.getVelocity() / 3000)
              ctrl.lookX = gsap.utils.interpolate(ctrl.lookX ?? 0, (st.progress < 0.62 ? -0.25 : 0.4) + v * 0.4, 0.2)
              ctrl.lookY = st.progress > 0.42 && st.progress < 0.62 ? 0.35 : 0.05
            },
          },
        })

        /* 1 — build while the section scrolls in, so it never opens on a blank screen */
        gsap
          .timeline({ defaults: { duration: 1 }, scrollTrigger: { trigger: root.current, start: 'top 85%', end: 'top 5%', scrub: 0.8 } })
          .to(q('.w-what .ch'), { yPercent: 0, stagger: 0.06, ease: 'power4.out' }, 0)
          .to(q('.w-ai .ch'), { xPercent: 0, stagger: { each: 0.08, from: 'end' }, ease: 'power4.out' }, 0.15)
          .to(q('.w-can .ch'), { xPercent: 0, stagger: 0.06, ease: 'power4.out' }, 0.25)
          .to(q('.w-do .ch'), { yPercent: 0, stagger: 0.08, ease: 'power4.out' }, 0.4)
        tl.to(q('.what__rule'), { scaleX: 1, stagger: 0.15, ease: 'expo.inOut', duration: 1.2 }, 0.3)
          .fromTo(q('.what__rule--a .pill'), { autoAlpha: 1, x: '30vw' }, { x: 0, ease: 'expo.out', duration: 1.2 }, 0.8)
          .fromTo(q('.what__rule--b .pill'), { autoAlpha: 1, x: '-30vw' }, { x: 0, ease: 'expo.out', duration: 1.2 }, 0.9)
          .to(q('.what__tag'), { autoAlpha: 1, stagger: 0.1, duration: 0.4 }, 1)

          /* 2 — the mascot box pops in between the words, brackets spring open */
          .to(q('.what__box'), { scale: 1, rotate: 0, ease: 'back.out(1.8)', duration: 1 }, 1.2)
          .to(q('.what__paren--l'), { x: 0, ease: 'back.out(2.5)', duration: 0.8 }, 1.45)
          .to(q('.what__paren--r'), { x: 0, ease: 'back.out(2.5)', duration: 0.8 }, 1.45)
          .to(q('.what__star'), { scale: 1, rotate: 0, ease: 'back.out(2)', duration: 0.8 }, 1.55)
          .add(() => (ctrl.mood = 'happy'), 1.6)

          /* 3 — recolour: AI turns black on a red bar, CAN turns red, WHAT gets a yellow underline */
          .to(q('.what__hl'), { scaleX: 1, ease: 'expo.inOut', duration: 0.9 }, 2.2)
          .to(q('.w-ai'), { color: '#0b0b0d', duration: 0.6 }, 2.4)
          .to(q('.w-can'), { color: '#ff2a1f', duration: 0.6 }, 2.4)
          .to(q('.w-what .ch'), { color: (i: number) => (i % 2 ? '#0b0b0d' : '#ff2a1f'), stagger: 0.05, duration: 0.3 }, 2.5)

          /* 4 — rearrange: words fly to new positions, scale up, overlap on purpose */
          .to(q('.what__rule, .what__tag'), { autoAlpha: 0, duration: 0.5 }, 3)
          .to(q('.w-what'), { x: -32 * k + 'vw', y: -18 * k + 'vh', scale: 1.7, duration: 1.4 }, 3)
          .to(q('.w-ai'), { x: -14 * k + 'vw', y: -4 * k + 'vh', scale: desk ? 3.2 : 2.4, duration: 1.4 }, 3.05)
          .to(q('.w-can'), { x: 6 * k + 'vw', y: 6 * k + 'vh', scale: desk ? 2.6 : 2, duration: 1.4 }, 3.1)
          .to(q('.w-do'), { x: 30 * k + 'vw', y: 4 * k + 'vh', scale: 1.9, duration: 1.4 }, 3.15)
          .add(() => (ctrl.mood = 'curious'), 3.2)
          // the mascot box travels a path between the words
          .to(q('.what__box'), {
            keyframes: [
              { x: -20 * k + 'vw', y: 16 * k + 'vh', rotate: -10, duration: 0.7, ease: 'power2.inOut' },
              { x: 22 * k + 'vw', y: -12 * k + 'vh', rotate: 8, scale: 1.25, duration: 0.9, ease: 'power2.inOut' },
            ],
          }, 3.1)
          .to(q('.what__paren, .what__star'), { autoAlpha: 0, duration: 0.4 }, 3.1)
          .to(q('.what__marq'), { yPercent: (i: number) => (i ? 300 : -300), duration: 1 }, 3.2)

          /* 5 — collapse: everything slides through each other, the O of DO swells and floods black */
          .to(q('.w-what'), { x: -70 + 'vw', duration: 1.2, ease: 'power2.in' }, 4.6)
          .to(q('.w-ai'), { y: -60 + 'vh', duration: 1.2, ease: 'power2.in' }, 4.65)
          .to(q('.w-can'), { x: 70 + 'vw', duration: 1.2, ease: 'power2.in' }, 4.7)
          .to(q('.what__box'), { y: '-70vh', rotate: 30, duration: 1.1, ease: 'back.in(1.4)' }, 4.6)
          .add(() => (ctrl.mood = 'surprised'), 4.55)
          .to(q('.w-do'), {
            x: 0,
            // centre DO in the stage (layout offsets ignore transforms)
            y: () => {
              const el = q('.w-do')[0] as HTMLElement
              const stage = q('.what__pin')[0] as HTMLElement
              let top = 0
              for (let n: HTMLElement | null = el; n && n !== stage; n = n.offsetParent as HTMLElement | null) top += n.offsetTop
              return stage.clientHeight / 2 - (top + el.offsetHeight / 2)
            },
            scale: desk ? 5 : 4,
            duration: 1.1,
            ease: 'power2.inOut',
          }, 4.7)
          .to(q('.what__fill'), { scale: 1, duration: 1.1, ease: 'power3.in' }, 5.3)
          .to({}, { duration: 0.3 })
      })
      return () => mm.revert()
    }, root)
    requestAnimationFrame(() => {
      ScrollTrigger.sort()
      ScrollTrigger.refresh()
    })
    return () => ctx.revert()
  }, [ctrl, pet.id])

  return (
    <section id="what" className="what" ref={root} data-theme="light">
      <div className="what__pin">
        <Marquee className="what__marq what__marq--top" items={TICKER} />
        <div className="what__stage">
          <div className="what__words">
            <div className="w w-what">
              <span className="what__mask">
                <Chars text="WHAT" />
              </span>
              <span className="what__hl" />
            </div>
            <div className="w-row">
              <div className="w w-ai">
                <span className="what__redbar" />
                <span className="what__mask">
                  <Chars key={pet.id} text={pet.name} />
                </span>
              </div>
              <div className="w w-can">
                <span className="what__mask">
                  <Chars text="CAN" />
                </span>
              </div>
            </div>
            <div className="what__boxrow">
              <Star className="what__star" />
              <span className="what__paren what__paren--l">(</span>
              <div className="what__box" ref={boxRef}>
                <MascotView ctrl={ctrl} track={boxRef} className="view" shadow={false} />
              </div>
              <span className="what__paren what__paren--r">)</span>
            </div>
            <div className="w w-do">
              <span className="what__mask">
                <Chars text="DO" />
              </span>
              <span className="what__o" />
            </div>
          </div>

          <div className="what__rule what__rule--a">
            <button className="pill" onClick={() => scrollToId('petfile')} data-cursor="Open">
              Open pet file
            </button>
          </div>
          <div className="what__rule what__rule--b">
            <button className="pill" onClick={() => scrollToId('showcase')} data-cursor="Go">
              Play with {pet.name}
            </button>
          </div>
          <span className="what__tag what__tag--a">( {pet.kind.toUpperCase()} SKILLS )</span>
          <span className="what__tag what__tag--b">← THAT’S {pet.name}</span>
        </div>
        <Marquee className="what__marq what__marq--bot" items={TICKER} reverse />
        <div className="what__fill" />
      </div>
    </section>
  )
}
