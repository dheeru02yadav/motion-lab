import { useEffect } from 'react'
import { Canvas } from '@react-three/fiber'
import { View, AdaptiveDpr } from '@react-three/drei'
import * as THREE from 'three'
import { initScroll, ScrollTrigger, getLenis } from './lib/scroll'
import { fitAll } from './lib/fit'
import { on } from './lib/bus'
import { isMobile } from './lib/pointer'
import { Preloader } from './components/Preloader'
import { Header } from './components/Header'
import { Cursor } from './components/Cursor'
import { PetLab } from './components/PetLab'
import { Companion } from './components/Companion'

const LAB = location.search.includes('pets')
import { Hero } from './sections/Hero'
import { WhatAI } from './sections/WhatAI'
import { Showcase } from './sections/Showcase'
import { PhoneShowcase } from './sections/PhoneShowcase'
import { PetFile } from './sections/PetFile'
import { TrendBreakdown } from './sections/TrendBreakdown'
import { MakeWaves, Footer } from './sections/MakeWaves'
import { AskPet } from './sections/AskPet'

export default function App() {
  useEffect(() => {
    const lenis = initScroll()
    lenis.stop()
    scrollTo(0, 0)
    const offReady = on('ready', () => {
      lenis.start()
      ScrollTrigger.sort()
      ScrollTrigger.refresh()
    })
    // header colour follows the section under it
    const triggers = Array.from(document.querySelectorAll<HTMLElement>('[data-theme]')).map((el) =>
      ScrollTrigger.create({
        trigger: el,
        start: 'top 30px',
        end: 'bottom 30px',
        onToggle: (s) => s.isActive && document.querySelector('.head')?.classList.toggle('is-dark', el.dataset.theme === 'dark'),
      }),
    )
    let w = innerWidth
    const resize = () => {
      if (Math.abs(innerWidth - w) < 2 && isMobile()) return // ignore mobile URL-bar resizes
      w = innerWidth
      fitAll()
      ScrollTrigger.refresh()
    }
    document.fonts.ready.then(() => {
      fitAll()
      ScrollTrigger.refresh()
    })
    addEventListener('resize', resize)
    return () => {
      offReady()
      triggers.forEach((t) => t.kill())
      removeEventListener('resize', resize)
      getLenis()?.destroy()
    }
  }, [])

  return (
    <>
      {!LAB && <Preloader />}
      {!LAB && <Header />}
      {LAB ? <PetLab /> : <main>
        <Hero />
        <WhatAI />
        <Showcase />
        <PetFile />
        <PhoneShowcase />
        <TrendBreakdown />
        <AskPet />
        <MakeWaves />
        <Footer />
      </main>}
      {!LAB && <Companion />}
      <Cursor />
      <Canvas
        className="gl"
        eventSource={document.getElementById('root')!}
        eventPrefix="client"
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        dpr={isMobile() ? [1, 1.4] : [1, 1.75]}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
        }}
      >
        <View.Port />
        <AdaptiveDpr pixelated={false} />
      </Canvas>
    </>
  )
}
