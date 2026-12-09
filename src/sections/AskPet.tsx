import { useEffect, useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { gsap } from '../lib/scroll'
import { usePet, type PetProfile } from '../lib/pets'
import { MascotView, makeCtrl, playAct, sayIt, type MascotCtrl } from '../three/Mascot'
import type { Mood, PetAction } from '../three/pet'

type Reply = { text: string; mood?: Mood; act?: PetAction }
type Msg = { id: number; from: 'you' | 'pet'; text: string }

const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0]
const has = (q: string, words: string[]) => words.some((w) => new RegExp(`\\b${w}`, 'i').test(q))

/** A tiny on-device "brain": keyword intents answered from the pet's profile. */
function answer(q: string, p: PetProfile): Reply {
  const n = p.name.charAt(0) + p.name.slice(1).toLowerCase()
  if (has(q, ['who made', 'who built', 'creator', 'developer', 'designed', 'dheeru', 'website', 'this site']))
    return { text: `This whole place was designed & developed by Dheeru Yadav, a BCA 1st year student. I'm a big fan. 🐾`, mood: 'love', act: 'hop2' }
  if (has(q, ['ear'])) return { text: p.parts.ears, mood: 'curious', act: 'tilt' }
  if (has(q, ['eye', 'see', 'look'])) return { text: p.parts.eyes, mood: 'surprised' }
  if (has(q, ['nose', 'smell', 'sniff'])) return { text: p.parts.nose, mood: 'curious' }
  if (has(q, ['fur', 'soft', 'fluff', 'coat', 'colou?r'])) return { text: p.parts.fur + ' Watch this —', mood: 'happy', act: 'shake' }
  if (has(q, ['paw', 'feet', 'foot', 'toe'])) return { text: p.parts.paws, mood: 'happy', act: 'hop2' }
  if (has(q, ['tail'])) return { text: p.parts.tail, mood: 'happy', act: 'wiggle' }
  if (has(q, ['collar', 'tag', 'owner'])) return { text: p.parts.collar, mood: 'love' }
  if (has(q, ['name', 'who are', 'called'])) return { text: `I'm ${n}! A ${p.age}-old ${p.kind.toLowerCase()}. ${p.tagline}`, mood: 'happy', act: 'hello' }
  if (has(q, ['old', 'age', 'born', 'birthday'])) return { text: `I'm ${p.age} old. Still a baby, but a very wise one.`, mood: 'happy' }
  if (has(q, ['eat', 'food', 'snack', 'hungry', 'treat', 'favou?rite'])) return { text: `${p.snack}! Shake the bag and I'll appear out of nowhere.`, mood: 'love', act: 'hop2' }
  if (has(q, ['sleep', 'nap', 'tired', 'bed', 'night'])) return { text: `Naps are my second job. Wake me for snacks only. *yaaawn*`, mood: 'sleepy', act: 'yawn' }
  if (has(q, ['play', 'hobby', 'fun', 'game', 'free time'])) return { text: `My favourite thing ever: ${p.hobby.toLowerCase()}. Wanna join?`, mood: 'happy', act: 'spin' }
  if (has(q, ['sound', 'noise', 'say', 'speak', 'purr', 'bark', 'meow'])) return { text: `My signature sound is a ${p.sound.toLowerCase()}. Very rare. Very cute.`, mood: 'happy', act: 'wiggle' }
  if (has(q, ['power', 'special', 'skill', 'talent', 'best at'])) return { text: `Superpower: ${p.power.toLowerCase()}.`, mood: 'surprised', act: 'spin' }
  if (has(q, ['trick', 'dance', 'spin', 'jump', 'shake', 'move'])) return { text: `Ta-daa! Did you see the fluff fly?`, mood: 'happy', act: pick<PetAction>(['spin', 'shake', 'wiggle', 'hop2']) }
  if (has(q, ['love', 'like me', 'friend', 'cute', 'pet you', 'hug', 'cuddle'])) return { text: pick([`Friends forever! Cuddle meter: ${p.stats[0][1]}%.`, `Aww, stop it… okay don't stop. ♥`]), mood: 'love', act: 'wiggle' }
  if (has(q, ['how are', 'feel', 'mood', 'happy', 'sad'])) return { text: `Feeling fluffy and fabulous. Even better now that you're here!`, mood: 'happy' }
  if (has(q, ['fact', 'tell me', 'something', 'teach', 'know'])) return { text: pick(p.facts), mood: 'curious', act: 'tilt' }
  if (has(q, ['hi', 'hello', 'hey', 'yo', 'namaste'])) return { text: `Hiii! I'm ${n}. Ask me about my ears, snacks, naps or superpowers!`, mood: 'wave', act: 'hello' }
  if (has(q, ['bye', 'see you', 'goodnight'])) return { text: `Bye-bye! Come back soon, I'll save you a ${p.snack.toLowerCase().split(' ').pop()}.`, mood: 'wave', act: 'hello' }
  return { text: pick([`Hmm, my tiny brain is thinking… try asking about my food, naps, ears or superpower!`, `I only speak fluent ${p.kind.toLowerCase()}, but ask me what I eat or how old I am!`]), mood: 'curious', act: 'tilt' }
}

const SUGGEST = (p: PetProfile) => [`What's your name?`, `What do you eat?`, `Do a trick!`, `Tell me a fact`, `What's your superpower?`, `How soft is your fur?`, `Who made this site?`, `Do you like naps?`].map((s) => s.replace('your name', `your name, ${p.name.toLowerCase()}`))

const FAQ: [string, string][] = [
  ['Are the pets real 3D models?', 'Yes — every pet is built live in your browser with three.js: sculpted shapes, shell-texture fur that sways when they move, spring-animated ears and real-time lighting.'],
  ['Can I switch pets?', 'Anytime. Use the round buddy buttons in the hero, the Pet Studio, or the little companion in the corner.'],
  ['Does the chat use the internet?', 'No. Answers come from each pet’s profile right on your device, so it’s instant and private.'],
  ['Who made Motion Lab?', 'Designed & developed by Dheeru Yadav, BCA 1st year student — with React, Three.js, GSAP and a lot of fluff.'],
]

export function AskPet() {
  const pet = usePet()
  const root = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const ctrl = useRef<MascotCtrl>(makeCtrl({ camZ: 6.6, camY: 1.3, lookX: 0.35, lookY: 0.05, autoActs: true })).current
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [typing, setTyping] = useState(false)
  const [text, setText] = useState('')
  const [open, setOpen] = useState(0)
  const idRef = useRef(1)
  const timers = useRef<number[]>([])

  // fresh greeting whenever the pet changes
  useEffect(() => {
    const nm = pet.name.charAt(0) + pet.name.slice(1).toLowerCase()
    setMsgs([
      { id: idRef.current++, from: 'pet', text: `Hi, I'm ${nm}! Ask me anything — food, naps, ears, superpowers…` },
      { id: idRef.current++, from: 'you', text: `What's your favourite snack?` },
      { id: idRef.current++, from: 'pet', text: `${pet.snack}! Now your turn — tap a bubble below or type your own question 👇` },
    ])
    return () => timers.current.forEach(clearTimeout)
  }, [pet.id])

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: 'smooth' })
  }, [msgs, typing])

  useEffect(() => {
    const q = gsap.utils.selector(root)
    const ctx = gsap.context(() => {
      gsap.fromTo(q('.ask__title .ask__w'), { yPercent: 110 }, { yPercent: 0, stagger: 0.08, duration: 1, ease: 'power4.out', scrollTrigger: { trigger: root.current, start: 'top 70%' } })
      gsap.fromTo(q('.ask__chat, .ask__faq'), { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.12, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: root.current, start: 'top 60%' } })
      gsap.fromTo(ctrl, { rise: 0 }, { rise: 1, duration: 1.2, ease: 'back.out(1.6)', scrollTrigger: { trigger: root.current, start: 'top 60%' } })
    }, root)
    return () => ctx.revert()
  }, [ctrl])

  const ask = (q: string) => {
    q = q.trim()
    if (!q || typing) return
    setMsgs((m) => [...m, { id: idRef.current++, from: 'you', text: q }])
    setText('')
    setTyping(true)
    ctrl.mood = 'curious'
    ctrl.lookX = 0.15
    const r = answer(q, pet)
    timers.current.push(
      window.setTimeout(() => {
        setTyping(false)
        setMsgs((m) => [...m, { id: idRef.current++, from: 'pet', text: r.text }])
        ctrl.lookX = 0.35
        if (r.mood) ctrl.mood = r.mood
        if (r.act) playAct(ctrl, r.act)
        sayIt(ctrl, Math.min(3.2, 0.6 + r.text.length * 0.03))
        timers.current.push(window.setTimeout(() => (ctrl.mood = 'idle'), 4200))
      }, 650 + Math.random() * 400),
    )
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    ask(text)
  }

  return (
    <section id="ask" className="ask" ref={root} data-theme="dark">
      <div className="ask__head">
        <span className="mono">( 07 ) — ASK ME ANYTHING</span>
        <h2 className="ask__title">
          {['ASK', pet.name].map((w) => (
            <span className="ask__mask" key={pet.id + w}>
              <span className="ask__w">{w}</span>
            </span>
          ))}
        </h2>
      </div>

      <div className="ask__grid">
        <div className="ask__stage" ref={stage}>
          <span className="ask__ring" />
          <MascotView ctrl={ctrl} track={stage} className="view" />
        </div>

        <div className="ask__chat">
          <div className="ask__bar mono">
            <i /> {pet.name} · ONLINE <span>TYPING WITH PAWS</span>
          </div>
          <div className="ask__log" ref={log} aria-live="polite">
            <AnimatePresence initial={false}>
              {msgs.map((m) => (
                <motion.p key={m.id} className={`ask__msg ask__msg--${m.from}`} initial={{ opacity: 0, y: 16, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 26 }}>
                  {m.text}
                </motion.p>
              ))}
              {typing && (
                <motion.p key="typing" className="ask__msg ask__msg--pet ask__typing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <i />
                  <i />
                  <i />
                </motion.p>
              )}
            </AnimatePresence>
          </div>
          <div className="ask__chips">
            {SUGGEST(pet).map((s) => (
              <button key={s} className="ask__chip" onClick={() => ask(s)} data-cursor="Ask">
                {s}
              </button>
            ))}
          </div>
          <form className="ask__form" onSubmit={submit}>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder={`Ask ${pet.name.toLowerCase()} a question…`} aria-label="Your question" maxLength={140} />
            <button type="submit" disabled={!text.trim() || typing} data-cursor="Send">
              Ask ↗
            </button>
          </form>
        </div>
      </div>

      <div className="ask__faq">
        <span className="mono ask__faqlabel">( FAQ ) — QUESTIONS HUMANS ASK</span>
        {FAQ.map(([q, a], i) => (
          <div key={q} className={`faq ${open === i ? 'is-open' : ''}`}>
            <button className="faq__q" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
              <em className="mono">{String(i + 1).padStart(2, '0')}</em>
              <span>{q}</span>
              <b>+</b>
            </button>
            <div className="faq__a">
              <p>{a}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
