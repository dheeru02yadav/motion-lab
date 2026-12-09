import { useEffect, useRef } from 'react'
import { gsap, scrollToId, reduced } from '../lib/scroll'
import { on, state } from '../lib/bus'
import { scramble } from '../lib/scramble'
import { fitAll } from '../lib/fit'
import { usePet } from '../lib/pets'
import { MascotView, makeCtrl } from '../three/Mascot'
import { Chars } from '../components/Chars'
import { Flower, Heart } from '../components/Shapes'
import { PetPicker } from '../components/PetPicker'

export function Hero() {
  const root = useRef<HTMLElement>(null)
  const mascotBox = useRef<HTMLDivElement>(null)
  const nameRef = useRef<HTMLSpanElement>(null)
  const ctrl = useRef(makeCtrl({ rise: 0, camZ: 9.5, camY: 1.45, autoActs: true })).current
  const pet = usePet()
  const first = useRef(true)

  // name line: match line-1 size, roll the letters in when the pet changes
  useEffect(() => {
    const l1 = root.current!.querySelector<HTMLElement>('.hero__l1')!
    const size = () => {
      if (nameRef.current) nameRef.current.style.fontSize = l1.style.fontSize
    }
    size()
    document.fonts.ready.then(size)
    addEventListener('resize', size)
    const t = setTimeout(size, 50)
    if (!first.current) {
      gsap.fromTo(nameRef.current!.querySelectorAll('.ch'), { yPercent: 110, rotate: 8 }, { yPercent: 0, rotate: 0, stagger: 0.05, duration: 0.9, ease: 'expo.out' })
      ctrl.mood = 'happy'
      gsap.delayedCall(1.6, () => (ctrl.mood = 'idle'))
      root.current!.querySelectorAll<HTMLElement>('[data-scramble]').forEach((el, i) => setTimeout(() => scramble(el, el.dataset.src), i * 120))
    }
    first.current = false
    return () => {
      removeEventListener('resize', size)
      clearTimeout(t)
    }
  }, [pet.id, ctrl])

  useEffect(() => {
    const q = gsap.utils.selector(root)
    const ctx = gsap.context(() => {
      fitAll(root.current!)
      gsap.set(q('.hero__title .ch'), { yPercent: 115, rotate: 6 })
      gsap.set(q('.hero__panel'), { clipPath: 'inset(92% 47% 3% 47% round 999px)' })
      gsap.set(q('.hero__flower, .hero__heart'), { scale: 0, rotate: -120 })
      gsap.set(q('.hero__btn, .hero__vlabel, .hero__scroll, .hero__picker, .hero__credit'), { autoAlpha: 0, y: 24 })

      const intro = () => {
        const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, onComplete: () => (state.introDone = true) })
        tl.to(q('.hero__panel'), { clipPath: 'inset(90% 45% 3% 45% round 999px)', duration: 0.35, ease: 'power2.in' })
          .to(q('.hero__panel'), { clipPath: 'inset(90% 2% 3% 2% round 999px)', duration: 0.7, ease: 'expo.inOut' })
          .to(q('.hero__panel'), { clipPath: 'inset(52% 2% 3% 2% round 28px)', duration: 1.1 }, '-=0.15')
          .to(q('.hero__l1 .ch'), { yPercent: 0, rotate: 0, duration: 1.3, stagger: 0.045, ease: 'power4.out' }, 0.35)
          .to(q('.hero__l2 .ch'), { yPercent: 0, rotate: 0, duration: 1.3, stagger: { each: 0.06, from: 'end' }, ease: 'power4.out' }, 0.5)
          .to(ctrl, { rise: 1, duration: 1.5, ease: 'back.out(1.5)' }, 1.05)
          .to(ctrl, { camZ: innerWidth < 760 ? 8.4 : 6.9, duration: 4.5, ease: 'power2.out' }, 1.05)
          .add(() => {
            ctrl.mood = 'wave'
            gsap.delayedCall(2.2, () => {
              if (ctrl.mood === 'wave') ctrl.mood = 'idle'
            })
          }, 2.1)
          .to(q('.hero__flower, .hero__heart'), { scale: 1, rotate: 0, duration: 1.2, stagger: 0.12, ease: 'back.out(1.7)' }, 1.5)
          .to(q('.hero__btn, .hero__vlabel, .hero__scroll, .hero__picker, .hero__credit'), { autoAlpha: 1, y: 0, duration: 1, stagger: 0.06 }, 1.7)
          .add(() => q('[data-scramble]').forEach((el: HTMLElement, i: number) => setTimeout(() => scramble(el, el.dataset.src), i * 160)), 1.6)
        if (reduced) tl.progress(1)
      }
      const off = state.ready ? (intro(), () => {}) : on('intro', intro)

      const mm = gsap.matchMedia()
      mm.add({ desk: '(min-width: 760px)', mob: '(max-width: 759px)' }, (c) => {
        const desk = c.conditions!.desk
        const tl = gsap.timeline({
          scrollTrigger: { trigger: root.current, start: 'top top', end: '+=120%', scrub: 1, pin: true, anticipatePin: 1 },
          defaults: { ease: 'none' },
        })
        // explicit start values: a ScrollTrigger refresh must never rewind the intro
        const ir = { immediateRender: false }
        const restZ = innerWidth < 760 ? 8.4 : 6.9
        tl.fromTo(q('.hero__l1'), { xPercent: 0 }, { xPercent: desk ? -22 : -30, ease: 'power1.in', ...ir }, 0)
          .fromTo(q('.hero__l2'), { xPercent: 0 }, { xPercent: desk ? 22 : 30, ease: 'power1.in', ...ir }, 0)
          .fromTo(q('.hero__panel'), { clipPath: 'inset(52% 2% 3% 2% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power2.inOut', ...ir }, 0)
          .fromTo(q('.hero__copy, .hero__btn, .hero__vlabel, .hero__picker, .hero__credit'), { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -40, ...ir }, 0)
          .fromTo(q('.hero__flower--a'), { x: 0, y: 0, rotate: 0, scale: 1 }, { x: '-30vw', y: '20vh', rotate: -200, scale: 2.2, ...ir }, 0)
          .fromTo(q('.hero__flower--b'), { x: 0, y: 0, rotate: 0, scale: 1 }, { x: '30vw', y: '-30vh', rotate: 180, scale: 1.8, ...ir }, 0)
          .fromTo(q('.hero__heart'), { y: 0, rotate: 0, scale: 1 }, { y: '-60vh', rotate: 40, scale: 0.4, ...ir }, 0)
          .fromTo(ctrl, { camZ: restZ, camY: 1.45 }, { camZ: desk ? 3.4 : 4.2, camY: 1.7, ...ir }, 0)
          .add(() => (ctrl.mood = tl.scrollTrigger!.direction > 0 ? 'love' : 'idle'), 0.5)
          .fromTo(q('.hero__title'), { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.25, ...ir }, 0.75)
      })
      return () => {
        off()
        mm.revert()
      }
    }, root)
    return () => ctx.revert()
  }, [ctrl])

  const copyA = `[ ] MEET ${pet.name} THE ${pet.kind.toUpperCase()} —\n${pet.tagline.toUpperCase()}\nPOKE ${pet.name} OR PICK ANOTHER BUDDY [ ↘ ]`
  const copyB = `[+] FAV SNACK: ${pet.snack.toUpperCase()}\nHOBBY: ${pet.hobby.toUpperCase()}\nAGE: ${pet.age.toUpperCase()} [ ● ]`

  return (
    <section id="hero" className="hero" ref={root} data-theme="light">
      <h1 className="hero__title" aria-label={`Say hi to ${pet.name}`}>
        <span className="hero__line hero__l1" data-fit="0.86">
          <Chars text="SAY HI TO" />
        </span>
        <span className="hero__line hero__l2" ref={nameRef}>
          <Chars key={pet.id} text={pet.name} />
        </span>
      </h1>

      <div className="hero__panel">
        <div className="hero__copy hero__copy--a">
          <span key={pet.id} data-scramble data-src={copyA}>
            {copyA}
          </span>
        </div>
        <div className="hero__copy hero__copy--b">
          <span key={pet.id} data-scramble data-src={copyB}>
            {copyB}
          </span>
        </div>
        <button className="pill hero__btn" onClick={() => scrollToId('what')} data-cursor="Go">
          See what {pet.name} can do <span>↘</span>
        </button>
        <PetPicker className="hero__picker" />
        <span className="hero__vlabel hero__vlabel--l">( SAY HI ) — ( POKE ) — ( PLAY )</span>
        <span className="hero__vlabel hero__vlabel--r">( DHEERU YADAV ) — ( BCA 1ST YEAR ) — ( 2026 )</span>
        <p className="hero__credit">
          DESIGNED &amp; DEVELOPED BY <b>DHEERU YADAV</b> · BCA 1ST YEAR STUDENT
        </p>
        <Flower className="hero__flower hero__flower--a" petals={7} color="#0b0b0d" />
        <Flower className="hero__flower hero__flower--b" petals={9} color="#ff2a1f" />
        <Heart className="hero__heart" />
      </div>

      <div className="hero__mascot" ref={mascotBox}>
        <MascotView ctrl={ctrl} track={mascotBox} className="view" />
      </div>
      <div className="hero__scroll">
        <span>SCROLL</span>
        <i />
      </div>
    </section>
  )
}
