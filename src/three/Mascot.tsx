import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { View, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { PetRig, furConfig, type Mood, type PetAction } from './pet'
import { studioEnv } from './env'
import { pointer, drag, isMobile } from '../lib/pointer'
import { petStore, PETS, type Species } from '../lib/pets'

/** Mutable values that GSAP timelines write and the render loop reads. */
export interface MascotCtrl {
  rise: number
  y: number
  x: number
  yaw: number
  scale: number
  camZ: number
  camY: number
  lookX: number | null
  lookY: number | null
  lightMix: number
  mood?: Mood
  poke?: number
  /** trick to play: bump actN to trigger `act` */
  act?: PetAction
  actN?: number
  /** idle tricks every few seconds */
  autoActs?: boolean
  /** mouth flaps for `talk` seconds whenever talkN changes */
  talk?: number
  talkN?: number
  /** when set, filled every frame with client-px positions of the rig's anchors */
  anchors?: Record<string, { x: number; y: number; visible: boolean }>
}

export const playAct = (c: MascotCtrl, a: PetAction) => {
  c.act = a
  c.actN = (c.actN ?? 0) + 1
}
export const sayIt = (c: MascotCtrl, sec: number) => {
  c.talk = sec
  c.talkN = (c.talkN ?? 0) + 1
}

export const makeCtrl = (o: Partial<MascotCtrl> = {}): MascotCtrl => ({
  rise: 1,
  y: 0,
  x: 0,
  yaw: 0,
  scale: 1,
  camZ: 5,
  camY: 1.05,
  lookX: null,
  lookY: null,
  lightMix: 0,
  ...o,
})

export interface LightPreset {
  key: string
  rimA: string
  rimB: string
  fill: string
  env: number
  keyI: number
}
export const LIGHTS: Record<string, LightPreset> = {
  studio: { key: '#ffffff', rimA: '#fff0c4', rimB: '#ffd6d6', fill: '#dfe6ff', env: 0.5, keyI: 2.3 },
  signal: { key: '#ffe1d6', rimA: '#ff2a1f', rimB: '#ff5a3c', fill: '#ffb3a6', env: 0.4, keyI: 2.1 },
  noir: { key: '#cfd8ff', rimA: '#ffffff', rimB: '#8aa0ff', fill: '#30364d', env: 0.25, keyI: 1.5 },
  gold: { key: '#fff2cc', rimA: '#ffd400', rimB: '#ffae00', fill: '#ffe9a8', env: 0.5, keyI: 2.3 },
}

interface Props {
  ctrl: MascotCtrl
  track?: RefObject<HTMLElement | null>
  mood?: Mood
  light?: keyof typeof LIGHTS
  onPoke?: () => void
  shadow?: boolean
  glow?: boolean
  /** fixed species, otherwise follows the global pet picker */
  species?: Species
  fur?: number
}

const glowTex = (() => {
  let t: THREE.CanvasTexture | null = null
  return () => {
    if (t) return t
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const g = c.getContext('2d')!
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    grad.addColorStop(0, 'rgba(255,255,255,0.9)')
    grad.addColorStop(0.35, 'rgba(255,255,255,0.35)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 128, 128)
    t = new THREE.CanvasTexture(c)
    return t
  }
})()
const shadowTex = (() => {
  let t: THREE.CanvasTexture | null = null
  return () => {
    if (t) return t
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const g = c.getContext('2d')!
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    grad.addColorStop(0, 'rgba(0,0,0,0.55)')
    grad.addColorStop(0.5, 'rgba(0,0,0,0.22)')
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 128, 128)
    t = new THREE.CanvasTexture(c)
    return t
  }
})()

function Rig({ ctrl, track, mood = 'idle', light = 'studio', onPoke, shadow = true, glow = true, species, fur }: Props & { species: Species }) {
  const rig = useMemo(() => new PetRig(species, fur ?? (isMobile() ? 8 : furConfig.shells)), [species, fur])
  const camRef = useRef<THREE.PerspectiveCamera>(null)
  const lights = useRef<THREE.Group>(null)
  const glowRef = useRef<THREE.Mesh>(null)
  const { gl, scene } = useThree()
  const pokeSeen = useRef(ctrl.poke ?? 0)
  const actSeen = useRef(ctrl.actN ?? 0)
  const talkSeen = useRef(ctrl.talkN ?? 0)
  const lastMood = useRef<Mood | undefined>(undefined)
  const shadowRef = useRef<THREE.Mesh>(null)
  const appear = useRef(0)
  const v3 = useMemo(() => new THREE.Vector3(), [])

  useEffect(() => {
    scene.environment = studioEnv(gl)
    return () => rig.dispose()
  }, [gl, scene, rig])

  useEffect(() => {
    rig.setMood(ctrl.mood ?? mood)
    lastMood.current = ctrl.mood
  }, [mood, rig, ctrl])

  const target = useMemo(() => {
    const p = LIGHTS[light]
    return { key: new THREE.Color(p.key), rimA: new THREE.Color(p.rimA), rimB: new THREE.Color(p.rimB), fill: new THREE.Color(p.fill), env: p.env, keyI: p.keyI }
  }, [light])
  const glowColor = useMemo(() => new THREE.Color(PETS[species].glow), [species])

  useFrame((state, dt) => {
    let rect: DOMRect | null = null
    if (track?.current) {
      rect = track.current.getBoundingClientRect()
      if (rect.bottom < -200 || rect.top > innerHeight + 200) return
    }
    if (ctrl.lookX !== null && ctrl.lookY !== null) rig.lookAt.set(ctrl.lookX, ctrl.lookY)
    else if (rect) {
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height * 0.42
      rig.lookAt.set(THREE.MathUtils.clamp((pointer.x - cx) / (innerWidth * 0.45), -1, 1), THREE.MathUtils.clamp(-(pointer.y - cy) / (innerHeight * 0.5), -1, 1))
    }
    if (ctrl.mood && ctrl.mood !== lastMood.current) {
      lastMood.current = ctrl.mood
      rig.setMood(ctrl.mood)
    }
    if ((ctrl.poke ?? 0) !== pokeSeen.current) {
      pokeSeen.current = ctrl.poke ?? 0
      rig.poke()
    }
    if ((ctrl.actN ?? 0) !== actSeen.current) {
      actSeen.current = ctrl.actN ?? 0
      if (ctrl.act) rig.play(ctrl.act)
    }
    if ((ctrl.talkN ?? 0) !== talkSeen.current) {
      talkSeen.current = ctrl.talkN ?? 0
      rig.talk(ctrl.talk ?? 1)
    }
    rig.autoActs = !!ctrl.autoActs
    // pop-in when the pet (re)appears, e.g. after switching species
    appear.current = Math.min(1, appear.current + dt * 2.2)
    const a = appear.current
    const pop = a >= 1 ? 1 : 1 - Math.pow(1 - a, 3) * Math.cos(a * Math.PI * 2.5)
    rig.yaw = ctrl.yaw + (1 - a) * 3
    rig.root.position.set(ctrl.x, THREE.MathUtils.lerp(-3.2, 0, ctrl.rise) + ctrl.y, 0)
    rig.root.scale.setScalar(ctrl.scale * pop)
    rig.update(dt)

    const sh = shadowRef.current
    if (sh) {
      const lift = rig.hop.position.y + Math.max(0, rig.root.position.y)
      const k = 1 / (1 + lift * 1.6)
      sh.position.set(ctrl.x, 0.002, 0.05)
      sh.scale.setScalar(ctrl.scale * pop * (0.8 + k * 0.4))
      ;(sh.material as THREE.MeshBasicMaterial).opacity = ctrl.rise * k
    }
    const gm = glowRef.current
    if (gm) {
      gm.position.set(ctrl.x, rig.root.position.y + 1.15 * ctrl.scale, -0.9)
      gm.scale.setScalar(ctrl.scale * pop * (3.2 + Math.sin(state.clock.elapsedTime * 1.6) * 0.12))
      ;(gm.material as THREE.MeshBasicMaterial).color.copy(glowColor)
      ;(gm.material as THREE.MeshBasicMaterial).opacity = 0.42 * ctrl.rise
    }

    const cam = camRef.current
    if (cam) {
      // keep the pet framed in tall/narrow viewports: back the camera off by aspect
      const aspect = rect ? rect.width / Math.max(1, rect.height) : cam.aspect
      const fit = Math.max(1, Math.pow(0.85 / aspect, 0.85))
      cam.position.z = THREE.MathUtils.damp(cam.position.z, ctrl.camZ * fit, 3, dt)
      cam.position.y = THREE.MathUtils.damp(cam.position.y, ctrl.camY, 3, dt)
      cam.lookAt(0, cam.position.y - 0.05, 0)
      cam.updateMatrixWorld()
      if (ctrl.anchors && rect) {
        for (const [k, o] of Object.entries(rig.anchors)) {
          o.getWorldPosition(v3)
          v3.project(cam)
          ctrl.anchors[k] = { x: rect.left + (v3.x * 0.5 + 0.5) * rect.width, y: rect.top + (-v3.y * 0.5 + 0.5) * rect.height, visible: v3.z < 1 }
        }
      }
    }
    const g = lights.current
    if (g) {
      const [key, fill, rimA, rimB] = g.children as THREE.DirectionalLight[]
      const f = 1 - Math.exp(-4 * dt)
      key.color.lerp(target.key, f)
      key.intensity = THREE.MathUtils.damp(key.intensity, target.keyI, 4, dt)
      fill.color.lerp(target.fill, f)
      rimA.color.lerp(target.rimA, f)
      rimB.color.lerp(target.rimB, f)
      scene.environmentIntensity = THREE.MathUtils.damp(scene.environmentIntensity ?? 1, target.env, 4, dt)
    }
  })

  return (
    <>
      <PerspectiveCamera ref={camRef} makeDefault fov={30} position={[0, ctrl.camY, ctrl.camZ]} near={0.1} far={50} />
      <group ref={lights}>
        <directionalLight position={[2.5, 4, 4]} intensity={2.3} />
        <directionalLight position={[-4, 1, 3]} intensity={0.7} />
        <directionalLight position={[-3, 3, -4]} intensity={3.4} />
        <directionalLight position={[3.5, 2, -3]} intensity={2.6} />
      </group>
      <ambientLight intensity={0.22} />
      {glow && (
        <mesh ref={glowRef} renderOrder={-2}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={glowTex()} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      )}
      <primitive
        object={rig.root}
        onClick={(e: { stopPropagation: () => void }) => {
          e.stopPropagation()
          if (drag.moved) return
          rig.poke()
          onPoke?.()
        }}
        onPointerOver={() => document.body.classList.add('cursor-poke')}
        onPointerOut={() => document.body.classList.remove('cursor-poke')}
      />
      {shadow && (
        <mesh ref={shadowRef} rotation-x={-Math.PI / 2} renderOrder={-1}>
          <planeGeometry args={[1.9, 1.3]} />
          <meshBasicMaterial map={shadowTex()} transparent depthWrite={false} />
        </mesh>
      )}
    </>
  )
}

/** Global pet species, as React state. */
export function useSpecies(): Species {
  const [s, set] = useState(petStore.get())
  useEffect(() => {
    const off = petStore.subscribe(() => set(petStore.get()))
    return () => {
      off()
    }
  }, [])
  return s
}

/** A DOM-tracked 3D viewport containing the selected pet. */
export function MascotView({ className, style, species, ...props }: Props & { className?: string; style?: React.CSSProperties }) {
  const global = useSpecies()
  const sp = species ?? global
  return (
    <View className={className} style={style}>
      <Rig key={sp} species={sp} {...props} />
    </View>
  )
}
