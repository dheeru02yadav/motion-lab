import { useEffect, useRef, useState } from 'react'
import { gsap } from '../lib/scroll'
import { drag } from '../lib/pointer'
import { MascotView, makeCtrl, playAct, LIGHTS } from '../three/Mascot'
import type { Mood, PetAction } from '../three/pet'
import { Chars } from '../components/Chars'
import { PetPicker } from '../components/PetPicker'
import { usePet } from '../lib/pets'
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion'

const spring = { type: 'spring', stiffness: 420, damping: 32 } as const
const Glow = ({ id }: { id: string }) => <motion.span layoutId={id} className="chip__glow" transition={spring} />

const MOOD_LIST: [Mood, string][] = [
  ['idle', 'Neutral'],
  ['happy', 'Happy'],
  ['curious', 'Curious'],
  ['grumpy', 'Grumpy'],
  ['surprised', 'Wow'],
  ['sleepy', 'Sleepy'],
  ['love', 'Smitten'],
  ['wave', 'Hello'],
]
const LIGHT_LIST: [keyof typeof LIGHTS, string, string][] = [
  ['studio', 'Studio', '#ffd400'],
  ['signal', 'Signal', '#ff2a1f'],
  ['noir', 'Noir', '#24252b'],
  ['gold', 'Golden', '#ffb800'],
]
const CAMS = {
  full: { camZ: 6.6, camY: 1.3, yaw: 0, label: 'Full body' },
  portrait: { camZ: 3.4, camY: 1.75, yaw: 0, label: 'Portrait' },
  ears: { camZ: 4.2, camY: 2.45, yaw: -0.5, label: 'Ears' },
  back: { camZ: 6, camY: 1.35, yaw: Math.PI, label: 'Back' },
} as const
type Cam = keyof typeof CAMS
const TRICKS: [PetAction, string][] = [
  ['shake', 'Shake fluff'],
  ['yawn', 'Yawn'],
  ['spin', 'Spin'],
  ['hop2', 'Double hop'],
  ['wiggle', 'Wiggle'],
  ['tilt', 'Head tilt'],
]

export function Showcase() {
  const root = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const ctrl = useRef(makeCtrl({ camZ: 9, camY: 1.3, autoActs: true })).current
  const rot = useRef({ spin: 0, drag: 0, vel: 0, down: false, lastX: 0, startX: 0 }).current
  const [mood, setMood] = useState<Mood>('idle')
  const [light, setLight] = useState<keyof typeof LIGHTS>('studio')
  const [cam, setCam] = useState<Cam>('full')
  const [pokes, setPokes] = useState(0)
  const pet = usePet()

  // compose yaw = scroll spin + user drag with inertia
  useEffect(() => {
    const tick = () => {
      if (!rot.down) {
        rot.drag += rot.vel
        rot.vel *= 0.93
      }
      ctrl.yaw = rot.spin + rot.drag
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [ctrl, rot])

  useEffect(() => {
    const c = CAMS[cam]
    gsap.to(ctrl, { camZ: c.camZ, camY: c.camY, duration: 1.4, ease: 'expo.inOut', overwrite: 'auto' })
    // rotate to the shortest equivalent angle
    const cur = rot.drag
    const target = c.yaw + Math.round((cur - c.yaw) / (Math.PI * 2)) * Math.PI * 2
    rot.vel = 0
    gsap.to(rot, { drag: target, duration: 1.4, ease: 'expo.inOut', overwrite: 'auto' })
  }, [cam, ctrl, rot])

  useEffect(() => {
    ctrl.mood = mood
  }, [mood, ctrl])

  useEffect(() => {
    const q = gsap.utils.selector(root)
    const ctx = gsap.context(() => {
      gsap.set(q('.show__title .ch'), { yPercent: 110 })
      const tl = gsap.timeline({
        scrollTrigger: { trigger: root.current, start: 'top 85%', end: 'top 5%', scrub: 1 },
        defaults: { ease: 'power2.out' },
      })
      tl.fromTo(q('.show__stage'), { clipPath: 'inset(18% 26% 18% 26% round 400px)' }, { clipPath: 'inset(0% 0% 0% 0% round 30px)' }, 0)
        .fromTo(rot, { spin: -Math.PI * 2 }, { spin: 0, ease: 'power3.out' }, 0)
        .fromTo(ctrl, { camZ: 10 }, { camZ: CAMS.full.camZ }, 0)
        .to(q('.show__title .ch'), { yPercent: 0, stagger: 0.03 }, 0.2)
        .from(q('.show__col > *'), { y: 60, autoAlpha: 0, stagger: 0.04 }, 0.3)
    }, root)
    return () => ctx.revert()
  }, [ctrl, rot])

  const onDown = (e: React.PointerEvent) => {
    rot.down = true
    rot.lastX = rot.startX = e.clientX
    drag.moved = false
    rot.vel = 0
    gsap.killTweensOf(rot, 'drag')
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const onMove = (e: React.PointerEvent) => {
    if (!rot.down) return
    const dx = e.clientX - rot.lastX
    rot.lastX = e.clientX
    rot.drag += dx * 0.012
    rot.vel = dx * 0.012
    if (Math.abs(e.clientX - rot.startX) > 6) drag.moved = true
  }
  const onUp = () => {
    rot.down = false
    setTimeout(() => (drag.moved = false), 50)
  }

  const stageBg = LIGHT_LIST.find((l) => l[0] === light)![2]

  return (
    <section id="showcase" className="show" ref={root} data-theme="dark">
      <div className="show__grid">
        <div className="show__col show__col--l">
          <span className="mono show__kicker">( 03 ) — PET STUDIO · {pet.kind.toUpperCase()}</span>
          <h2 className="show__title">
            <span className="show__mask">
              <Chars text="MEET" />
            </span>
            <span className="show__mask show__mask--y">
              <Chars key={pet.id} text={pet.name} />
            </span>
          </h2>
          <p className="show__lede" key={pet.id}>
            <b>{pet.tagline}</b> {pet.name} is a real-time 3D {pet.kind.toLowerCase()} with fur, springy ears and a face that reacts to you. Superpower: {pet.power.toLowerCase()}.
          </p>
          <div className="stats" key={'s' + pet.id}>
            {pet.stats.map(([k, v], i) => (
              <div key={k} className="stat">
                <span className="mono">{k}</span>
                <i>
                  <b style={{ width: v + '%', animationDelay: i * 0.08 + 's' }} />
                </i>
                <em className="mono">{v}</em>
              </div>
            ))}
          </div>
          <dl className="show__spec mono">
            <div>
              <dt>Fav snack</dt>
              <dd>{pet.snack}</dd>
            </div>
            <div>
              <dt>Sound</dt>
              <dd>{pet.sound}</dd>
            </div>
            <div>
              <dt>Expressions</dt>
              <dd>{MOOD_LIST.length} moods</dd>
            </div>
            <div>
              <dt>Pokes today</dt>
              <dd>{String(pokes).padStart(3, '0')}</dd>
            </div>
          </dl>
        </div>

        <div
          className="show__stage"
          ref={stage}
          style={{ background: stageBg }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          data-cursor="Drag"
        >
          <span className="show__ring" />
          <MascotView ctrl={ctrl} track={stage} light={light} className="view" onPoke={() => setPokes((p) => p + 1)} />
          <span className="show__hint mono">← DRAG TO ROTATE · CLICK TO POKE →</span>
          <span className="show__cam mono">
            CAM /{' '}
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={cam + mood}
                style={{ display: 'inline-block' }}
                initial={{ y: 12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -12, opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                {CAMS[cam].label.toUpperCase()} · {mood.toUpperCase()}
              </motion.span>
            </AnimatePresence>
          </span>
        </div>

        <LayoutGroup>
        <div className="show__col show__col--r">
          <div className="ctl">
            <span className="mono ctl__label">00 / Pet</span>
            <PetPicker label={false} className="show__picker" />
          </div>
          <div className="ctl">
            <span className="mono ctl__label">01 / Expression</span>
            <div className="ctl__row">
              {MOOD_LIST.map(([m, label]) => (
                <button key={m} className={`chip ${mood === m ? 'is-on' : ''}`} onClick={() => setMood(m)} data-cursor="Set">
                  {mood === m && <Glow id="glow-mood" />}
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="ctl">
            <span className="mono ctl__label">02 / Lighting</span>
            <div className="ctl__row">
              {LIGHT_LIST.map(([k, label, c]) => (
                <button key={k} className={`chip chip--swatch ${light === k ? 'is-on' : ''}`} onClick={() => setLight(k)} data-cursor="Light">
                  {light === k && <Glow id="glow-light" />}
                  <i style={{ background: c }} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="ctl">
            <span className="mono ctl__label">03 / Camera</span>
            <div className="ctl__row">
              {(Object.keys(CAMS) as Cam[]).map((k) => (
                <button key={k} className={`chip ${cam === k ? 'is-on' : ''}`} onClick={() => setCam(k)} data-cursor="Shot">
                  {cam === k && <Glow id="glow-cam" />}
                  <span>{CAMS[k].label}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="ctl">
            <span className="mono ctl__label">04 / Tricks — watch the fur move</span>
            <div className="ctl__row">
              {TRICKS.map(([a, label]) => (
                <button key={a} className="chip chip--trick" onClick={() => playAct(ctrl, a)} data-cursor="Play">
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
        </LayoutGroup>
      </div>
    </section>
  )
}
