import { useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger, scrollState } from '../lib/scroll'
import { usePet, type PetProfile } from '../lib/pets'
import { isMobile } from '../lib/pointer'
import { MascotView, makeCtrl, playAct } from '../three/Mascot'
import type { PetAction } from '../three/pet'
import { PetPicker } from './PetPicker'

const LINES: Record<string, (p: PetProfile) => string> = {
  what: (p) => `Psst… these are ${p.name}'s skills 👀`,
  showcase: (p) => `That's me, ${p.name}! Drag me around →`,
  petfile: (p) => `That's my file. Skip the bit about ${p.snack.toLowerCase()}.`,
  app: (p) => `PetPal is ${p.name}'s favourite app. Obviously.`,
  trends: (p) => `Watch ${p.name} grow up!`,
  end: (p) => `${p.name} says bye-bye! Go make friends ♥`,
  foot: () => `Built by Dheeru Yadav — say thanks! 🐾`,
}

/** A small pet that rides along the whole page, reacts to scrolling and chats. */
export function Companion() {
  const box = useRef<HTMLDivElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const ctrl = useRef(makeCtrl({ camZ: 5.6, camY: 1.2, rise: 0, mood: 'idle', autoActs: true })).current
  const pet = usePet()
  const [line, setLine] = useState('')
  const [shown, setShown] = useState(false)
  const [away, setAway] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [picker, setPicker] = useState(false)
  const petRef = useRef(pet)
  petRef.current = pet

  // section-aware chatter + visibility (not over the hero)
  useEffect(() => {
    const ids = ['what', 'showcase', 'petfile', 'app', 'trends', 'end']
    const ts = ids.map((id) =>
      ScrollTrigger.create({
        trigger: '#' + id,
        start: 'top 60%',
        end: 'bottom 60%',
        onToggle: (s) => s.isActive && setLine(LINES[id](petRef.current)),
      }),
    )
    ts.push(
      ScrollTrigger.create({ trigger: '.foot', start: 'top 70%', onToggle: (s) => s.isActive && setLine(LINES.foot(petRef.current)) }),
      // the Ask section has its own big pet: the buddy steps aside there
      ScrollTrigger.create({ trigger: '#ask', start: 'top 60%', end: 'bottom 40%', onToggle: (s) => setAway(s.isActive) }),
      ScrollTrigger.create({ trigger: '#hero', start: 'bottom 70%', end: 'max', onToggle: (s) => setShown(s.isActive) }),
    )
    return () => ts.forEach((t) => t.kill())
  }, [])

  useEffect(() => {
    const up = shown && !hidden && !away
    gsap.to(ctrl, { rise: up ? 1 : 0, duration: up ? 0.9 : 0.5, ease: up ? 'back.out(1.6)' : 'back.in(1.6)' })
    if (up) {
      ctrl.mood = 'wave'
      const d = gsap.delayedCall(1.8, () => (ctrl.mood = 'idle'))
      return () => {
        d.kill()
      }
    }
  }, [shown, hidden, away, ctrl])

  // react to scroll: look down & bounce while scrolling, startled when it's fast
  useEffect(() => {
    let sm = 0
    const tick = () => {
      const v = scrollState.velocity
      sm += (v - sm) * 0.08
      ctrl.lookY = gsap.utils.clamp(-0.9, 0.4, -sm * 0.04)
      ctrl.lookX = gsap.utils.clamp(-1, 1, Math.sin(performance.now() / 2400) * 0.4 - 0.25)
      ctrl.y = Math.abs(sm) > 2 ? Math.abs(Math.sin(performance.now() / 110)) * 0.12 : ctrl.y * 0.9
      if (Math.abs(sm) > 40 && ctrl.mood !== 'surprised') ctrl.mood = 'surprised'
      else if (Math.abs(sm) < 6 && ctrl.mood === 'surprised') {
        ctrl.mood = 'happy'
        playAct(ctrl, 'shake') // fluff back into place after a wild ride
      }
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [ctrl])

  // speech bubbles fade after a few seconds so they never sit on top of content
  useEffect(() => {
    if (!line) return
    const t = setTimeout(() => setLine(''), 5000)
    return () => clearTimeout(t)
  }, [line])

  const poke = () => {
    const tricks: PetAction[] = ['shake', 'spin', 'wiggle', 'hop2', 'yawn']
    if (Math.random() < 0.6) playAct(ctrl, tricks[(Math.random() * tricks.length) | 0])
    else ctrl.poke = (ctrl.poke ?? 0) + 1
    const f = pet.facts[(Math.random() * pet.facts.length) | 0]
    setLine(f)
  }

  return (
    <div className={`buddy ${shown && !hidden && !away ? 'is-on' : ''}`} ref={wrap}>
      {line && shown && !hidden && !away && (
        <div className="buddy__bubble" key={line}>
          <b>{pet.name}:</b> {line}
        </div>
      )}
      <div className="buddy__pet" ref={box} onClick={poke} data-cursor="Poke">
        <MascotView ctrl={ctrl} track={box} className="view" shadow={false} fur={isMobile() ? 5 : 7} />
      </div>
      <div className="buddy__tools">
        <button onClick={() => setPicker((p) => !p)} aria-label="Switch pet" data-cursor="Switch">
          ⇄
        </button>
        <button onClick={() => setHidden(true)} aria-label="Hide buddy" data-cursor="Hide">
          ×
        </button>
      </div>
      {picker && shown && !hidden && <PetPicker size="sm" label={false} className="buddy__picker" />}
      {hidden && shown && (
        <button className="buddy__back" onClick={() => setHidden(false)} data-cursor="Bring back">
          🐾 {pet.name}
        </button>
      )}
    </div>
  )
}
