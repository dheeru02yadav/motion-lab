import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)
gsap.config({ nullTargetWarn: false })

export const reduced = typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

let lenis: Lenis | null = null
export const scrollState = { velocity: 0 }

export function initScroll() {
  if (lenis) return lenis
  lenis = new Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: !reduced, touchMultiplier: 1.4 })
  lenis.on('scroll', (l: Lenis) => {
    scrollState.velocity = l.velocity
    ScrollTrigger.update()
  })
  gsap.ticker.add((t) => lenis!.raf(t * 1000))
  gsap.ticker.lagSmoothing(0)
  ;(window as unknown as { __lenis: Lenis }).__lenis = lenis
  return lenis
}
export const getLenis = () => lenis

export function scrollToId(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  if (lenis) lenis.scrollTo(el, { duration: 1.6, easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) })
  else el.scrollIntoView({ behavior: 'smooth' })
}
export { gsap, ScrollTrigger }
