import { useEffect, useRef } from 'react'
import { gsap } from '../lib/scroll'
import { isMobile } from '../lib/pointer'
import { MascotView, makeCtrl } from '../three/Mascot'
import type { Mood } from '../three/pet'
import { Chars } from '../components/Chars'
import { Flower } from '../components/Shapes'
import { usePet } from '../lib/pets'

const PANELS = [
  { n: '01', t: 'Feels Your Mood', d: 'Your pet notices tiny things — your voice, your smile, how fast you scroll — and reacts with real expressions: happy, curious, grumpy or smitten.', mood: 'curious' as Mood },
  { n: '02', t: 'Grows Every Day', d: 'Every poke, pat and play session adds up. Watch the happiness meter climb and your buddy learn your little routines.', mood: 'surprised' as Mood },
  { n: '03', t: 'Plays With You', d: 'Fetch, hide & seek, box forts, belly rubs — every happy moment blooms into a new game you can play together.', mood: 'happy' as Mood },
]

// radar blips (percent coordinates)
const BLIPS = [
  [62, 30],
  [38, 58],
  [70, 64],
  [30, 34],
  [55, 76],
  [78, 44],
  [46, 22],
]
const IDEAS = ['Fetch', 'Hide & seek', 'Belly rubs', 'Box fort', 'Treat hunt', 'Nap pile']

export function TrendBreakdown() {
  const root = useRef<HTMLElement>(null)
  const mascotWrap = useRef<HTMLDivElement>(null)
  const ctrl = useRef(makeCtrl({ camZ: 5.2, camY: 1.2, lookX: 0, lookY: -0.2 })).current
  const nav = useRef({ active: 0, x: 0, vx: 0 }).current
  const pet = usePet()

  useEffect(() => {
    const q = gsap.utils.selector(root)
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()

      mm.add('(min-width: 900px)', () => {
        const panels = q('.tb__panel') as HTMLElement[]
        gsap.set(panels, { flexGrow: (i: number) => (i === 0 ? 3.2 : 1) })
        gsap.set(q('.tb__body'), { autoAlpha: (i: number) => (i === 0 ? 1 : 0) })
        gsap.set(q('.tb__title'), { autoAlpha: (i: number) => (i === 0 ? 1 : 0) })
        gsap.set(q('.tb__vlabel'), { autoAlpha: (i: number) => (i === 0 ? 0 : 1) })
        gsap.set(q('.tb__blip'), { scale: 0 })
        gsap.set(q('.tb__bar'), { scaleY: 0.05 })
        gsap.set(q('.tb__bloom'), { scale: 0, rotate: -90 })
        gsap.set(q('.tb__idea'), { autoAlpha: 0, y: 30 })
        const path = q('.tb__curve')[0] as unknown as SVGPathElement
        const len = path.getTotalLength()
        gsap.set(path, { strokeDasharray: len, strokeDashoffset: len })

        const tl = gsap.timeline({
          defaults: { ease: 'power3.inOut' },
          scrollTrigger: {
            trigger: root.current,
            start: 'top top',
            end: '+=330%',
            pin: q('.tb__pin')[0],
            scrub: 1,
            onUpdate: (st) => {
              const a = st.progress < 0.36 ? 0 : st.progress < 0.7 ? 1 : 2
              if (a !== nav.active) {
                nav.active = a
                ctrl.mood = PANELS[a].mood
                ctrl.poke = (ctrl.poke ?? 0) + 1
              }
            },
          },
        })

        // the header type shifts as panels change
        tl.to(q('.tb__head .ch'), { yPercent: -8, stagger: 0.02, duration: 0.6 }, 0)
        // 01 — radar: blips pop one by one
        tl.to(q('.tb__blip'), { scale: 1, stagger: 0.12, ease: 'back.out(3)', duration: 0.4 }, 0)
        tl.to({}, { duration: 0.3 })

        const swap = (from: number, to: number, at: number) => {
          tl.to(panels[from], { flexGrow: 1, duration: 1 }, at)
            .to(panels[to], { flexGrow: 3.2, duration: 1 }, at)
            .to(q('.tb__body')[from], { autoAlpha: 0, y: -30, duration: 0.4 }, at)
            .fromTo(q('.tb__body')[to], { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.6 }, at + 0.45)
            .to(q('.tb__title')[from], { autoAlpha: 0, x: -60, duration: 0.4 }, at)
            .fromTo(q('.tb__title')[to], { autoAlpha: 0, x: 80, y: 0 }, { autoAlpha: 1, x: 0, duration: 0.7, ease: 'expo.out' }, at + 0.5)
            .fromTo(q('.tb__vlabel')[from], { autoAlpha: 0, yPercent: 40 }, { autoAlpha: 1, yPercent: 0, duration: 0.5 }, at + 0.5)
            .to(q('.tb__vlabel')[to], { autoAlpha: 0, yPercent: -40, duration: 0.4 }, at)
            .to(q('.tb__num')[to], { scale: 1.12, color: to === 2 ? '#ffd400' : '#0b0b0d', duration: 0.6, yoyo: true, repeat: 1 }, at + 0.3)
        }
        swap(0, 1, 1.2)
        // 02 — growth curve draws, bars rise
        tl.to(path, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut' }, 1.8)
          .to(q('.tb__bar'), { scaleY: 1, stagger: 0.06, ease: 'back.out(1.6)', duration: 0.6 }, 1.9)
          .to(q('.tb__peak'), { scale: 1, autoAlpha: 1, ease: 'back.out(3)', duration: 0.4 }, 2.7)
        swap(1, 2, 3.2)
        // 03 — flowers bloom into ideas
        tl.to(q('.tb__bloom'), { scale: 1, rotate: 0, stagger: 0.1, ease: 'back.out(2)', duration: 0.6 }, 3.8)
          .to(q('.tb__idea'), { autoAlpha: 1, y: 0, stagger: 0.07, ease: 'back.out(2)', duration: 0.5 }, 4.1)
          .to({}, { duration: 0.5 })

        // the mascot rides along the top edge of the active panel, hopping between them
        const tick = (_t: number, dt: number) => {
          const w = mascotWrap.current
          const pin = q('.tb__track')[0] as HTMLElement
          if (!w || !pin) return
          const pr = pin.getBoundingClientRect()
          const r = panels[nav.active].getBoundingClientRect()
          const target = r.left - pr.left + r.width * (nav.active === 1 ? 0.78 : 0.62)
          const k = 1 - Math.exp(-dt * 0.004)
          const prev = nav.x
          nav.x += (target - nav.x) * k
          nav.vx = (nav.x - prev) / Math.max(dt, 1)
          const arc = Math.min(150, Math.abs(target - nav.x) * 0.35)
          w.style.transform = `translate3d(${nav.x}px, ${-arc}px, 0)`
          ctrl.lookX = gsap.utils.clamp(-1, 1, nav.vx * 0.8)
          ctrl.lookY = arc > 20 ? 0.3 : -0.35
          ctrl.yaw = gsap.utils.clamp(-0.6, 0.6, nav.vx * 0.5)
        }
        gsap.ticker.add(tick)
        return () => gsap.ticker.remove(tick)
      })

      // tablet & mobile: stacked panels, each reveals on its own
      mm.add('(max-width: 899px)', () => {
        q('.tb__panel').forEach((p: HTMLElement) => {
          const t = gsap.timeline({ scrollTrigger: { trigger: p, start: 'top 85%', end: 'top 30%', scrub: 1 } })
          t.from(p, { clipPath: 'inset(10% 10% 10% 10% round 120px)', ease: 'power2.out' })
            .from(p.querySelectorAll('.tb__blip, .tb__bar, .tb__bloom'), { scale: 0, stagger: 0.05, ease: 'back.out(2)' }, 0.2)
            .from(p.querySelectorAll('.tb__idea'), { autoAlpha: 0, y: 20, stagger: 0.05 }, 0.4)
        })
      })
      return () => mm.revert()
    }, root)
    return () => ctx.revert()
  }, [ctrl, nav])

  return (
    <section id="trends" className="tb" ref={root} data-theme="light">
      <div className="tb__pin">
        <header className="tb__head">
          <span className="mono">( 06 ) — HOW {pet.name} GROWS UP</span>
          <h2>
            <span className="tb__mask">
              <Chars text="TINY" />
            </span>
            <span className="tb__arrow">→</span>
            <span className="tb__mask tb__mask--red">
              <Chars text="MIGHTY" />
            </span>
          </h2>
        </header>

        <div className="tb__track">
          {/* 01 — detect */}
          <article className="tb__panel tb__panel--1">
            <div className="tb__top">
              <span className="tb__num">{PANELS[0].n}</span>
              <h3 className="tb__title">{PANELS[0].t}</h3>
            </div>
            <span className="tb__vlabel">{PANELS[0].t}</span>
            <div className="tb__body">
              <div className="tb__radar">
                <svg viewBox="0 0 100 100" aria-hidden="true">
                  {[46, 34, 22, 10].map((r) => (
                    <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="#0b0b0d" strokeOpacity=".22" strokeWidth=".4" />
                  ))}
                  <line x1="50" y1="4" x2="50" y2="96" stroke="#0b0b0d" strokeOpacity=".15" strokeWidth=".3" />
                  <line x1="4" y1="50" x2="96" y2="50" stroke="#0b0b0d" strokeOpacity=".15" strokeWidth=".3" />
                </svg>
                <span className="tb__sweep" />
                {BLIPS.map(([x, y], i) => (
                  <span key={i} className={`tb__blip ${i === 0 ? 'tb__blip--hot' : ''}`} style={{ left: x + '%', top: y + '%' }} />
                ))}
                <span className="tb__blipnote mono">MOOD: CHEERFUL ♥</span>
              </div>
              <p className="tb__desc">{PANELS[0].d}</p>
            </div>
          </article>

          {/* 02 — predict */}
          <article className="tb__panel tb__panel--2">
            <div className="tb__top">
              <span className="tb__num">{PANELS[1].n}</span>
              <h3 className="tb__title">{PANELS[1].t}</h3>
            </div>
            <span className="tb__vlabel">{PANELS[1].t}</span>
            <div className="tb__body">
              <div className="tb__chart">
                <div className="tb__bars">
                  {[18, 24, 22, 34, 41, 58, 72, 90].map((h, i) => (
                    <span key={i} className="tb__bar" style={{ height: h + '%' }} />
                  ))}
                </div>
                <svg viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true">
                  <path className="tb__curve" d="M0,92 C30,90 50,84 70,78 S110,64 130,46 S170,12 200,6" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                </svg>
                <span className="tb__peak mono">BEST FRIENDS IN 9 DAYS ↗</span>
              </div>
              <p className="tb__desc">{PANELS[1].d}</p>
            </div>
          </article>

          {/* 03 — ideas */}
          <article className="tb__panel tb__panel--3">
            <div className="tb__top">
              <span className="tb__num">{PANELS[2].n}</span>
              <h3 className="tb__title">{PANELS[2].t}</h3>
            </div>
            <span className="tb__vlabel">{PANELS[2].t}</span>
            <div className="tb__body">
              <div className="tb__garden">
                <Flower className="tb__bloom tb__bloom--a" petals={9} color="#ffd400" />
                <Flower className="tb__bloom tb__bloom--b" petals={7} color="#ff2a1f" />
                <Flower className="tb__bloom tb__bloom--c" petals={10} color="#ffffff" />
                <div className="tb__ideas">
                  {IDEAS.map((t) => (
                    <span key={t} className="tb__idea">
                      ✦ {t}
                    </span>
                  ))}
                </div>
              </div>
              <p className="tb__desc">{PANELS[2].d}</p>
            </div>
          </article>

          {!isMobile() && (
            <div className="tb__mascot" ref={mascotWrap}>
              <MascotView ctrl={ctrl} track={mascotWrap} className="view" shadow={false} />
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
