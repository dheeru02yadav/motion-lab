import { useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger } from '../lib/scroll'
import { usePet, type PetProfile } from '../lib/pets'
import { MascotView, makeCtrl } from '../three/Mascot'
import type { Mood } from '../three/pet'

type Part = keyof PetProfile['parts']
// camera choreography per detail: camZ, camY, yaw, mood, callout side
const SHOTS: { part: Part; label: string; z: number; y: number; yaw: number; mood: Mood; side: 'l' | 'r' }[] = [
  { part: 'ears', label: 'Ears', z: 6, y: 1.9, yaw: -0.35, mood: 'curious', side: 'l' },
  { part: 'eyes', label: 'Eyes', z: 4.2, y: 1.65, yaw: 0.15, mood: 'surprised', side: 'r' },
  { part: 'nose', label: 'Nose', z: 4, y: 1.5, yaw: -0.2, mood: 'happy', side: 'l' },
  { part: 'fur', label: 'Fur', z: 4.8, y: 1.5, yaw: 0.75, mood: 'love', side: 'r' },
  { part: 'collar', label: 'Collar', z: 4.4, y: 0.85, yaw: 0.0, mood: 'happy', side: 'l' },
  { part: 'paws', label: 'Paws', z: 4.8, y: 0.6, yaw: -0.25, mood: 'idle', side: 'r' },
  { part: 'tail', label: 'Tail', z: 5.8, y: 0.9, yaw: 2.6, mood: 'happy', side: 'l' },
]

/**
 * Pinned "pet file": the camera visits each body part while a callout
 * explains it; the leader line is re-aimed every frame at the part's real
 * projected position on screen.
 */
export function PetFile() {
  const root = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const ctrl = useRef(makeCtrl({ camZ: 6.4, camY: 1.3, lookX: 0.1, lookY: 0.05, anchors: {} })).current
  const pet = usePet()
  const [active, setActive] = useState(0)
  const activeRef = useRef(0)

  // leader line follows the active anchor
  useEffect(() => {
    const tick = () => {
      const pin = root.current?.querySelector('.pf__pin') as HTMLElement | null
      if (!pin) return
      const pr = pin.getBoundingClientRect()
      if (pr.bottom < 0 || pr.top > innerHeight) return
      const shot = SHOTS[activeRef.current]
      const a = ctrl.anchors?.[shot.part]
      const box = pin.querySelector(`.pf__call[data-i="${activeRef.current}"] .pf__card`) as HTMLElement | null
      const line = pin.querySelector('.pf__line') as SVGPathElement | null
      const dot = pin.querySelector('.pf__dot') as HTMLElement | null
      if (!a || !box || !line || !dot) return
      const br = box.getBoundingClientRect()
      const sx = (shot.side === 'l' ? br.right : br.left) - pr.left
      const sy = br.top + br.height / 2 - pr.top
      const ex = a.x - pr.left
      const ey = a.y - pr.top
      const mx = sx + (ex - sx) * 0.5
      line.setAttribute('d', `M${sx},${sy} C${mx},${sy} ${mx},${ey} ${ex},${ey}`)
      dot.style.transform = `translate(${ex}px, ${ey}px)`
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [ctrl])

  useEffect(() => {
    const q = gsap.utils.selector(root)
    const ctx = gsap.context(() => {
      const n = SHOTS.length
      const tl = gsap.timeline({
        defaults: { ease: 'power2.inOut' },
        scrollTrigger: {
          trigger: root.current,
          start: 'top top',
          end: `+=${n * 70}%`,
          pin: q('.pf__pin')[0],
          scrub: 1,
          onUpdate: (st) => {
            const i = Math.min(n - 1, Math.floor(st.progress * n))
            if (i !== activeRef.current) {
              activeRef.current = i
              setActive(i)
              ctrl.mood = SHOTS[i].mood
            }
          },
        },
      })
      // title builds while the section scrolls in, so the pinned view opens complete
      gsap.fromTo(q('.pf__title .ch'), { yPercent: 110 }, { yPercent: 0, stagger: 0.04, ease: 'power4.out', scrollTrigger: { trigger: root.current, start: 'top 80%', end: 'top 15%', scrub: 0.8 } })
      SHOTS.forEach((s, i) => {
        tl.to(ctrl, { camZ: s.z, camY: s.y, yaw: s.yaw, duration: 0.8 }, i)
        tl.to(ctrl, { lookX: s.side === 'l' ? -0.35 : 0.35, lookY: s.part === 'paws' ? -0.4 : 0.1, duration: 0.6 }, i + 0.1)
      })
      tl.to({}, { duration: 0.6 })
    }, root)
    requestAnimationFrame(() => {
      ScrollTrigger.sort()
      ScrollTrigger.refresh()
    })
    return () => ctx.revert()
  }, [ctrl])

  const shot = SHOTS[active]
  return (
    <section id="petfile" className="pf" ref={root} data-theme="light">
      <div className="pf__pin">
        <div className="pf__head">
          <span className="mono">( 04 ) — PET FILE · KEEP SCROLLING</span>
          <h2 className="pf__title">
            {[`${pet.name}'S`, 'FILE'].map((w) => (
              <span className="pf__mask" key={pet.id + w}>
                {[...w].map((c, i) => (
                  <span key={i} className="ch">
                    {c}
                  </span>
                ))}
              </span>
            ))}
          </h2>
        </div>

        <div className="pf__stage" ref={stage}>
          <span className="pf__disc" />
          <MascotView ctrl={ctrl} track={stage} className="view" />
        </div>

        <svg className="pf__svg" aria-hidden="true">
          <path className="pf__line" fill="none" />
        </svg>
        <span className="pf__dot" />

        {SHOTS.map((s, i) => (
          <div key={s.part} className={`pf__call pf__call--${s.side} ${i === active ? 'is-on' : ''} ${i < active ? 'is-past' : ''}`} data-i={i}>
            <div className="pf__card">
              <span className="pf__idx mono">
                {String(i + 1).padStart(2, '0')} / {String(SHOTS.length).padStart(2, '0')}
              </span>
              <h3>{s.label}</h3>
              <p>{pet.parts[s.part]}</p>
            </div>
          </div>
        ))}

        <ol className="pf__dots mono" aria-hidden="true">
          {SHOTS.map((s, i) => (
            <li key={s.part} className={i === active ? 'on' : i < active ? 'done' : ''}>
              {s.label}
            </li>
          ))}
        </ol>
        <div className="pf__fact mono" key={pet.id + shot.part}>
          ✦ {pet.facts[active % pet.facts.length]}
        </div>
      </div>
    </section>
  )
}
