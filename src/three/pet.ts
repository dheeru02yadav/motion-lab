/**
 * Motion Lab pets — a procedural, rigged character family (bunny, kitten,
 * puppy, panda) built from sculpted three.js geometry. No external model files.
 *
 * Polish layers on top of the base sculpt:
 *  · Shell-texture fur: every furry part gets an InstancedMesh of N shells
 *    (one draw call); a strand-noise shader tapers strands and darkens roots.
 *  · Rim glow: fur tips pick up a soft fresnel emission in the pet's glow colour.
 *  · Details: whiskers, collar + gold tag, eyebrows, muzzles, eye patches,
 *    tabby stripes, paw pads, species ears and animated tails.
 *
 * Rig:  root ─ hop ─ body ─ torso / belly / arms / feet / tail chain / collar
 *                         └─ neck ─ head ─ face (eyes, lids, brows, muzzle, nose, mouth, whiskers)
 *                                         └─ ears (spring chains)
 */
import * as THREE from 'three'
import type { Species } from '../lib/pets'

export type Mood = 'idle' | 'happy' | 'curious' | 'grumpy' | 'surprised' | 'sleepy' | 'love' | 'wave'

interface MoodParams {
  upper: number
  lower: number
  tilt: number
  mouth: number
  perk: number
  blush: number
  eye: number
  bounce: number
  wave: number
  headTilt: number
}

export const MOODS: Record<Mood, MoodParams> = {
  idle: { upper: 0.12, lower: 0.02, tilt: 0, mouth: 0.0, perk: 0, blush: 0.25, eye: 1, bounce: 0.25, wave: 0, headTilt: 0 },
  happy: { upper: 0.05, lower: 0.42, tilt: -0.05, mouth: 0.55, perk: 0.45, blush: 0.7, eye: 1, bounce: 1, wave: 0, headTilt: 0.12 },
  curious: { upper: 0.0, lower: 0.0, tilt: -0.12, mouth: 0.12, perk: 0.7, blush: 0.2, eye: 1.08, bounce: 0.2, wave: 0, headTilt: -0.22 },
  grumpy: { upper: 0.48, lower: 0.12, tilt: 0.5, mouth: 0.0, perk: -0.55, blush: 0.0, eye: 0.96, bounce: 0.05, wave: 0, headTilt: 0 },
  surprised: { upper: -0.06, lower: 0.0, tilt: 0, mouth: 1, perk: 1, blush: 0.15, eye: 1.16, bounce: 0.4, wave: 0, headTilt: 0 },
  sleepy: { upper: 0.46, lower: 0.28, tilt: -0.2, mouth: 0.08, perk: -1, blush: 0.4, eye: 0.98, bounce: 0.1, wave: 0, headTilt: 0.18 },
  love: { upper: 0.1, lower: 0.5, tilt: -0.1, mouth: 0.35, perk: 0.3, blush: 1, eye: 1.04, bounce: 0.7, wave: 0, headTilt: -0.12 },
  wave: { upper: 0.04, lower: 0.36, tilt: -0.05, mouth: 0.6, perk: 0.5, blush: 0.6, eye: 1, bounce: 0.6, wave: 1, headTilt: 0.1 },
}

/* ------------------------------------------------------------------ */
/* Species looks                                                      */
/* ------------------------------------------------------------------ */

type EarKind = 'long' | 'pointy' | 'floppy' | 'round'
type TailKind = 'pom' | 'long' | 'wag' | 'stub'
interface Look {
  body: string
  belly: string
  muzzle: string | null
  inner: string
  ear: string
  limbs: string
  feet: string
  tail: string
  tailTip?: string
  lid: string
  patch: string | null // eye patches (panda both, puppy right only)
  patchBoth?: boolean
  nose: string
  ears: EarKind
  tailKind: TailKind
  whiskers: string | null
  brows: string | null
  stripes: string | null
  fur: number // fur length
  glow: string
  iris: [string, string] // iris inner / outer
}

export const LOOKS: Record<Species, Look> = {
  bunny: {
    body: '#18181c', belly: '#18181c', muzzle: null, inner: '#c48e95', ear: '#18181c', limbs: '#18181c', feet: '#18181c',
    tail: '#2a2a30', lid: '#18181c', patch: null, nose: '#4a2a32', ears: 'long', tailKind: 'pom',
    whiskers: '#d9d9de', brows: null, stripes: null, fur: 0.03, glow: '#fff1b8', iris: ['#6b3a1d', '#2a140b'],
  },
  kitty: {
    body: '#e98f45', belly: '#fde9cf', muzzle: '#fde9cf', inner: '#f3a5a8', ear: '#e98f45', limbs: '#e98f45', feet: '#fde9cf',
    tail: '#e98f45', tailTip: '#fde9cf', lid: '#e98f45', patch: null, nose: '#f07c8a', ears: 'pointy', tailKind: 'long',
    whiskers: '#ffffff', brows: null, stripes: '#b85a22', fur: 0.032, glow: '#ffd9a8', iris: ['#4f8a3a', '#1f3a18'],
  },
  puppy: {
    body: '#d9a062', belly: '#fcefd9', muzzle: '#fcefd9', inner: '#8a5530', ear: '#7a4626', limbs: '#d9a062', feet: '#fcefd9',
    tail: '#d9a062', tailTip: '#fcefd9', lid: '#d9a062', patch: '#7a4626', nose: '#1a1012', ears: 'floppy', tailKind: 'wag',
    whiskers: null, brows: '#7a4626', stripes: null, fur: 0.034, glow: '#ffe2b0', iris: ['#7a4524', '#2e170a'],
  },
  panda: {
    body: '#f3f1ea', belly: '#f3f1ea', muzzle: '#ffffff', inner: '#2a2a2e', ear: '#151517', limbs: '#151517', feet: '#151517',
    tail: '#f3f1ea', lid: '#151517', patch: '#151517', patchBoth: true, nose: '#111113', ears: 'round', tailKind: 'stub',
    whiskers: null, brows: null, stripes: null, fur: 0.036, glow: '#e8f4ff', iris: ['#3d2a1e', '#120a06'],
  },
}

/* ------------------------------------------------------------------ */
/* Fur — shell texturing                                              */
/* ------------------------------------------------------------------ */

export type PetAction = 'shake' | 'yawn' | 'spin' | 'hop2' | 'wiggle' | 'tilt' | 'hello'
const ACT_DUR: Record<PetAction, number> = { shake: 1.1, yawn: 1.9, spin: 1.0, hop2: 1.5, wiggle: 1.3, tilt: 1.4, hello: 0.1 }
const AUTO_ACTS: PetAction[] = ['shake', 'yawn', 'wiggle', 'tilt', 'hop2']

/** visual coat length vs. the placement length in LOOKS */
const FUR_BOOST = 1.75

export const furConfig = { shells: 22 }

export interface FurUniforms {
  uTime: { value: number }
  uDisp: { value: THREE.Vector3 }
}

/**
 * Soft plush fur. Strand height comes from two octaves of smooth 3D value
 * noise plus a clump field; alpha-to-coverage feathers every strand edge, so
 * the coat reads as fluffy instead of spiky. Tips are pushed by a per-pet
 * displacement vector (gravity + motion + shake) and ripple in a breeze.
 */
function furMaterial(cache: Map<string, THREE.MeshStandardMaterial>, rigU: FurUniforms, color: string, glow: string, len: number, shells: number, face = 0) {
  const key = `${color}|${len}|${face}`
  const hit = cache.get(key)
  if (hit) return hit
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0 })
  const uniforms = {
    uFurLen: { value: len },
    uShells: { value: shells },
    uDensity: { value: 62 },
    uGlow: { value: new THREE.Color(glow) },
    uGlowAmt: { value: 0.5 },
    uFace: { value: face },
  }
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms, rigU)
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uFurLen; uniform float uShells; uniform float uDensity; uniform float uFace; uniform float uTime; uniform vec3 uDisp;
        varying float vLayer; varying vec3 vFurP;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float layer = (float(gl_InstanceID) + 1.0) / uShells;
        vLayer = layer;
        vFurP = position * uDensity;
        vec3 nn = normalize(normal);
        float faceK = 1.0 - uFace * 0.82 * smoothstep(0.55, 0.9, nn.z) * smoothstep(-0.7, -0.2, nn.y) * (1.0 - smoothstep(0.35, 0.6, nn.y));
        float furL = uFurLen * faceK;
        transformed += nn * furL * layer;
        // gentle breeze ripple travelling across the coat
        float rip = sin(uTime * 2.3 + dot(position, vec3(11.0, 7.0, 5.0)));
        transformed += cross(nn, vec3(0.0, 1.0, 0.0)) * rip * furL * layer * layer * 0.35;
        // brushed flow: tips lean downward and away from the face
        vec3 comb = normalize(vec3(nn.x * 0.6, -1.0, -0.35));
        transformed += comb * furL * layer * layer * 0.55;`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        // world-space push (gravity, motion, shake) bends the tips
        mvPosition.xyz += (viewMatrix * vec4(uDisp, 0.0)).xyz * furL * layer * layer * 1.6;
        gl_Position = projectionMatrix * mvPosition;`,
      )
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uGlow; uniform float uGlowAmt;
        varying float vLayer; varying vec3 vFurP;
        float fh(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float vn(vec3 x) {
          vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(fh(i), fh(i + vec3(1,0,0)), f.x), mix(fh(i + vec3(0,1,0)), fh(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(fh(i + vec3(0,0,1)), fh(i + vec3(1,0,1)), f.x), mix(fh(i + vec3(0,1,1)), fh(i + vec3(1,1,1)), f.x), f.y), f.z);
        }`,
      )
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        float clump = vn(vFurP * 0.5);
        // undercoat: dense short down that hides the skin
        float under = (vn(vFurP * 3.0) * 0.6 + vn(vFurP * 7.0) * 0.4) * 0.62;
        bool keep = vLayer < under * (0.75 + 0.4 * clump);
        // guard hairs: one tapered strand per cell, random height
        vec3 gp = vFurP * 1.45;
        vec3 gc = floor(gp);
        vec3 gf = fract(gp) - 0.5;
        float gh = mix(0.5, 1.0, fh(gc)) * (0.8 + 0.35 * clump);
        float gr = length(gf + (vec3(fh(gc + 3.1), fh(gc + 5.7), fh(gc + 9.3)) - 0.5) * 0.35);
        if (!keep && vLayer < gh && gr < 0.5 * (1.0 - vLayer / gh)) keep = true;
        if (!keep && vLayer > 0.001) discard;
        float strandTone = 0.9 + 0.2 * fh(gc + 1.7);`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // root occlusion -> sunlit tips, per-strand tone variation
        diffuseColor.rgb *= mix(0.45, 1.15, pow(vLayer, 0.7)) * (0.92 + 0.16 * clump) * mix(1.0, strandTone, vLayer);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float fres = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));
        totalEmissiveRadiance += uGlow * pow(fres, 2.2) * vLayer * uGlowAmt;`,
      )
  }
  m.customProgramCacheKey = () => 'fur-v5'
  cache.set(key, m)
  return m
}

/* ------------------------------------------------------------------ */
/* Materials & textures                                               */
/* ------------------------------------------------------------------ */

const irisCache = new Map<string, THREE.CanvasTexture>()
function irisTexture(inner: string, outer: string) {
  const k = inner + outer
  const hit = irisCache.get(k)
  if (hit) return hit.clone()
  const s = 512
  const c = document.createElement('canvas')
  c.width = c.height = s
  const g = c.getContext('2d')!
  g.fillStyle = '#050304'
  g.fillRect(0, 0, s, s)
  const r = s * 0.4
  const grad = g.createRadialGradient(s / 2, s * 0.52, r * 0.2, s / 2, s / 2, r)
  grad.addColorStop(0, outer)
  grad.addColorStop(0.45, inner)
  grad.addColorStop(0.8, outer)
  grad.addColorStop(1, '#0a0504')
  g.fillStyle = grad
  g.beginPath()
  g.arc(s / 2, s / 2, r, 0, Math.PI * 2)
  g.fill()
  g.globalAlpha = 0.16
  for (let i = 0; i < 140; i++) {
    const a = (i / 140) * Math.PI * 2
    g.strokeStyle = i % 2 ? '#e8c08a' : '#000'
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(s / 2 + Math.cos(a) * r * 0.5, s / 2 + Math.sin(a) * r * 0.5)
    g.lineTo(s / 2 + Math.cos(a) * r * 0.95, s / 2 + Math.sin(a) * r * 0.95)
    g.stroke()
  }
  g.globalAlpha = 1
  g.fillStyle = '#020102'
  g.beginPath()
  g.arc(s / 2, s / 2, r * 0.5, 0, Math.PI * 2)
  g.fill()
  const low = g.createRadialGradient(s / 2, s * 0.7, 0, s / 2, s * 0.7, r * 0.7)
  low.addColorStop(0, 'rgba(255,190,110,0.35)')
  low.addColorStop(1, 'rgba(255,190,110,0)')
  g.fillStyle = low
  g.fillRect(0, 0, s, s)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  irisCache.set(k, t)
  return t.clone()
}

function skin(color: string) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color).multiplyScalar(0.62),
    roughness: 0.7,
    sheen: 0.6,
    sheenColor: new THREE.Color(color),
    sheenRoughness: 0.5,
  })
}

/* ------------------------------------------------------------------ */
/* Geometry helpers                                                   */
/* ------------------------------------------------------------------ */

function lathe(profile: [number, number][], seg = 56) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y))
  const curve = new THREE.SplineCurve(pts)
  const g = new THREE.LatheGeometry(curve.getPoints(40), seg)
  g.rotateY(Math.PI)
  g.computeVertexNormals()
  return g
}

function headGeometry(species: Species) {
  const g = new THREE.SphereGeometry(1, 96, 72)
  const p = g.attributes.position as THREE.BufferAttribute
  const v = new THREE.Vector3()
  const cheeks = [new THREE.Vector3(0.62, -0.42, 0.66).normalize(), new THREE.Vector3(-0.62, -0.42, 0.66).normalize()]
  const muzzle = new THREE.Vector3(0, -0.35, 1).normalize()
  const cheekAmt = species === 'kitty' ? 0.2 : species === 'panda' ? 0.18 : 0.16
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const n = v.clone().normalize()
    let d = 0
    for (const c of cheeks) d += cheekAmt * Math.exp(-n.distanceToSquared(c) / 0.16)
    d += 0.06 * Math.exp(-n.distanceToSquared(muzzle) / 0.05)
    const under = THREE.MathUtils.smoothstep(-n.y, 0.35, 1.0)
    d -= under * 0.12
    v.multiplyScalar(1 + d)
    v.x *= species === 'kitty' ? 1.1 : 1.06
    v.y *= 0.95
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}

function eyeGeometry() {
  const g = new THREE.SphereGeometry(1, 48, 36)
  const p = g.attributes.position as THREE.BufferAttribute
  const uv = g.attributes.uv as THREE.BufferAttribute
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.5 + 0.5, p.getY(i) * 0.5 + 0.5)
  return g
}

class Spring {
  x = 0
  v = 0
  k: number
  c: number
  constructor(k = 90, c = 9) {
    this.k = k
    this.c = c
  }
  step(target: number, dt: number) {
    const a = this.k * (target - this.x) - this.c * this.v
    this.v += a * dt
    this.x += this.v * dt
    return this.x
  }
}
const damp = (a: number, b: number, l: number, dt: number) => THREE.MathUtils.damp(a, b, l, dt)

interface Ear {
  base: THREE.Group
  tip: THREE.Group
  side: 1 | -1
  sx: Spring
  sz: Spring
  tx: Spring
  tz: Spring
  twitch: number
}
interface Eye {
  group: THREE.Group
  side: 1 | -1
  u: { uTop: { value: number }; uBot: { value: number }; uTilt: { value: number } }
  hls: { m: THREE.Mesh; y: number }[]
  lashes: THREE.Group
  closed: THREE.Mesh
}

/** Eye whose lids are cut straight into the eyeball: the face itself becomes
 *  the lid, with a dark lash line on the cut edge and a soft outline. */
function eyeMaterial(map: THREE.Texture) {
  const m = new THREE.MeshPhysicalMaterial({ map, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 })
  const u = { uTop: { value: 1.1 }, uBot: { value: -1.1 }, uTilt: { value: 0 } }
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u)
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vEyeP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEyeP = position;')
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vEyeP; uniform float uTop; uniform float uBot; uniform float uTilt;')
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        float lt = uTop + uTilt * vEyeP.x;
        float lb = uBot - uTilt * 0.3 * vEyeP.x;
        if (vEyeP.y > lt || vEyeP.y < lb) discard;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float dTop = lt - vEyeP.y;
        float dBot = vEyeP.y - lb;
        // lid shadow, lash lines and a soft outline where the eye meets the face
        diffuseColor.rgb *= mix(0.45, 1.0, smoothstep(0.0, 0.4, dTop));
        float ink = min(min(smoothstep(0.05, 0.16, dTop), smoothstep(0.02, 0.09, dBot)), smoothstep(0.1, 0.34, vEyeP.z));
        diffuseColor.rgb = mix(vec3(0.035, 0.02, 0.03), diffuseColor.rgb, ink);`,
      )
  }
  m.customProgramCacheKey = () => 'eye-v2'
  return { m, u }
}

/* ------------------------------------------------------------------ */
/* Rig                                                                */
/* ------------------------------------------------------------------ */

export class PetRig {
  species: Species
  look: Look
  root = new THREE.Group()
  hop = new THREE.Group()
  body = new THREE.Group()
  neck = new THREE.Group()
  head = new THREE.Group()
  face = new THREE.Group()
  ears: Ear[] = []
  eyes: Eye[] = []
  brows: THREE.Mesh[] = []
  tailSegs: THREE.Group[] = []
  armL = new THREE.Group()
  armR = new THREE.Group()
  mouthOpen!: THREE.Mesh
  mouthLine!: THREE.Mesh
  tongue!: THREE.Mesh
  blush: THREE.Mesh[] = []
  fangs: THREE.Mesh[] = []
  iris: THREE.Texture
  /** points of interest for UI callouts */
  anchors: Record<string, THREE.Object3D> = {}

  lookAt = new THREE.Vector2()
  yaw = 0
  mood: Mood = 'idle'
  frozen = false

  private p: MoodParams = { ...MOODS.idle }
  private headSpring = { y: new Spring(60, 11), x: new Spring(60, 11) }
  private blinkT = 2
  private blink = 0
  private blinkPhase = -1
  private hopT = -1
  private wavePhase = 0
  private prevHeadY = 0
  private t = Math.random() * 10
  furU: FurUniforms = { uTime: { value: 0 }, uDisp: { value: new THREE.Vector3(0, -0.4, 0) } }
  private furCache = new Map<string, THREE.MeshStandardMaterial>()
  private moodTimer = 0
  private moodReturn: Mood = 'idle'
  private disposables: { dispose(): void }[] = []

  constructor(species: Species = 'bunny', shells = furConfig.shells) {
    this.species = species
    const L = (this.look = LOOKS[species])
    const furLen = L.fur
    const mats: Record<string, THREE.Material> = {}
    const skinOf = (c: string) => (mats['s' + c] ??= this.keep(skin(c)))
    const furred = (mesh: THREE.Mesh, color: string, len = furLen, face = 0) => {
      if (shells <= 0) return mesh
      const im = new THREE.InstancedMesh(mesh.geometry, furMaterial(this.furCache, this.furU, color, L.glow, len * FUR_BOOST, shells, face), shells)
      im.frustumCulled = false
      mesh.add(im)
      return mesh
    }
    const fm = (geo: THREE.BufferGeometry, color: string, len = furLen, face = 0) => furred(new THREE.Mesh(geo, skinOf(color)), color, len, face)

    const inner = this.keep(new THREE.MeshPhysicalMaterial({ color: L.inner, roughness: 0.6, sheen: 1, sheenColor: new THREE.Color('#ffd6d8'), sheenRoughness: 0.5 }))
    this.iris = irisTexture(L.iris[0], L.iris[1])
    const spec = this.keep(new THREE.MeshBasicMaterial({ color: '#ffffff' }))
    const noseMat = this.keep(new THREE.MeshPhysicalMaterial({ color: L.nose, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 }))
    const mouthMat = this.keep(new THREE.MeshStandardMaterial({ color: '#2a0910', roughness: 0.8 }))
    const tongueMat = this.keep(new THREE.MeshPhysicalMaterial({ color: '#ef5b6b', roughness: 0.4, clearcoat: 0.6 }))
    const blushMat = this.keep(new THREE.MeshBasicMaterial({ color: '#ff6f86', transparent: true, opacity: 0.3, depthWrite: false }))
    const gold = this.keep(new THREE.MeshPhysicalMaterial({ color: '#ffd400', metalness: 1, roughness: 0.2, clearcoat: 1 }))
    const collarMat = this.keep(new THREE.MeshPhysicalMaterial({ color: '#ff2a1f', roughness: 0.35, clearcoat: 0.8 }))

    this.root.add(this.hop)
    this.hop.add(this.body)

    /* torso + belly */
    const torso = fm(
      lathe([
        [0.0, 0.0],
        [0.38, 0.03],
        [0.54, 0.16],
        [0.57, 0.32],
        [0.5, 0.52],
        [0.34, 0.68],
        [0.16, 0.76],
        [0.0, 0.78],
      ]),
      L.body,
    )
    torso.scale.set(0.96, 0.93, 0.88)
    torso.position.y = 0.04
    this.body.add(torso)
    const belly = fm(new THREE.SphereGeometry(0.36, 40, 28), L.belly, furLen * 0.8)
    belly.scale.set(0.86, 0.82, 0.5)
    belly.position.set(0, 0.28, 0.27)
    this.body.add(belly)

    /* collar + tag */
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 18, 72), collarMat)
    collar.rotation.x = Math.PI / 2 + 0.14
    collar.scale.set(1, 0.93, 1)
    collar.position.set(0, 0.53, 0.02)
    this.body.add(collar)
    const tagPivot = new THREE.Group()
    tagPivot.position.set(0, 0.44, 0.44)
    this.body.add(tagPivot)
    const ringG = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 8, 20), gold)
    tagPivot.add(ringG)
    const tag = new THREE.Mesh(
      species === 'puppy' ? new THREE.CapsuleGeometry(0.03, 0.06, 6, 16) : species === 'kitty' ? new THREE.SphereGeometry(0.05, 24, 16) : new THREE.CylinderGeometry(0.055, 0.055, 0.014, 32),
      gold,
    )
    if (species === 'puppy') tag.rotation.z = Math.PI / 2
    else if (species !== 'kitty') tag.rotation.x = Math.PI / 2 - 0.25
    tag.position.y = -0.07
    tagPivot.add(tag)
    this.anchors.collar = tag

    /* feet with pads */
    for (const s of [-1, 1]) {
      const foot = fm(new THREE.SphereGeometry(1, 32, 20), L.feet, furLen * 0.6)
      foot.scale.set(0.17, 0.11, 0.27)
      foot.position.set(0.24 * s, 0.07, 0.22)
      foot.rotation.y = 0.2 * s
      this.body.add(foot)
      const pad = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), inner.clone())
      ;(pad.material as THREE.MeshPhysicalMaterial).color.set(species === 'panda' ? '#3a3a40' : '#e9a1a6')
      this.keep(pad.material as THREE.Material)
      pad.scale.set(0.075, 0.06, 0.02)
      pad.position.set(0.25 * s, 0.085, 0.49)
      pad.rotation.y = 0.2 * s
      this.body.add(pad)
      for (const tx of [-1, 0, 1]) {
        const bean = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8), pad.material)
        bean.position.set(0.25 * s + tx * 0.05, 0.15, 0.465 - Math.abs(tx) * 0.02)
        bean.scale.z = 0.6
        this.body.add(bean)
      }
      if (s === 1) this.anchors.paw = pad
    }

    /* tail */
    const tailRoot = new THREE.Group()
    tailRoot.position.set(0, 0.22, -0.46)
    this.body.add(tailRoot)
    if (L.tailKind === 'pom' || L.tailKind === 'stub') {
      const t = fm(new THREE.SphereGeometry(L.tailKind === 'pom' ? 0.15 : 0.1, 28, 20), L.tail, furLen * (L.tailKind === 'pom' ? 1.8 : 1.2))
      tailRoot.add(t)
      this.tailSegs.push(tailRoot)
      this.anchors.tail = t
    } else {
      const n = L.tailKind === 'long' ? 6 : 3
      const r = L.tailKind === 'long' ? 0.058 : 0.07
      let parent: THREE.Object3D = tailRoot
      tailRoot.rotation.x = L.tailKind === 'long' ? -1.0 : -0.7
      for (let i = 0; i < n; i++) {
        const seg = new THREE.Group()
        seg.position.y = i === 0 ? 0 : 0.13
        parent.add(seg)
        const tip = i === n - 1 && L.tailTip
        const cap = fm(new THREE.CapsuleGeometry(r * (1 - i * 0.05), 0.1, 6, 16), tip ? L.tailTip! : L.tail, furLen * 0.9)
        cap.position.y = 0.065
        seg.add(cap)
        this.tailSegs.push(seg)
        parent = seg
        if (i === n - 1) this.anchors.tail = cap
      }
    }

    /* arms */
    for (const [arm, s] of [
      [this.armL, -1],
      [this.armR, 1],
    ] as const) {
      arm.position.set(0.37 * s, 0.48, 0.1)
      const a = fm(new THREE.CapsuleGeometry(0.09, 0.14, 8, 20), L.limbs, furLen * 0.7)
      a.position.y = -0.17
      arm.add(a)
      const paw = fm(new THREE.SphereGeometry(0.11, 20, 14), L.limbs, furLen * 0.6)
      paw.position.y = -0.26
      arm.add(paw)
      arm.rotation.z = 0.28 * s
      arm.rotation.x = -0.25
      this.body.add(arm)
    }

    /* neck → head */
    this.neck.position.y = 0.56
    this.body.add(this.neck)
    this.neck.add(this.head)
    const skull = fm(headGeometry(species), L.body, furLen, 1)
    skull.scale.setScalar(0.7)
    skull.position.y = 0.52
    this.head.add(skull)
    this.anchors.fur = new THREE.Object3D()
    this.anchors.fur.position.set(-0.55, 0.62, 0.2)
    this.head.add(this.anchors.fur)

    const face = this.face
    face.position.y = 0.52
    face.scale.setScalar(1.16)
    this.head.add(face)

    /* tabby stripes on the forehead */
    if (L.stripes) {
      const sm = this.keep(new THREE.MeshStandardMaterial({ color: L.stripes, roughness: 0.9 }))
      for (const [x, rz, len] of [
        [0, 0, 0.13],
        [-0.09, 0.25, 0.1],
        [0.09, -0.25, 0.1],
      ] as const) {
        const st = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, len, 4, 10), sm)
        const dir = new THREE.Vector3(x, 0.62, 0.78).normalize()
        st.position.copy(dir.multiplyScalar(0.64 * 1.0))
        st.position.x *= 1.1
        st.lookAt(st.position.clone().multiplyScalar(2))
        st.rotateX(Math.PI / 2)
        st.rotateZ(rz)
        st.scale.z = 0.5
        face.add(st)
      }
    }

    /* muzzle */
    const muzzleZ = (species === 'puppy' ? 0.06 : species === 'bunny' ? 0 : 0.03) + L.fur * 0.4
    if (L.muzzle) {
      const mz = fm(new THREE.SphereGeometry(1, 40, 28), L.muzzle, furLen * 0.5)
      if (species === 'puppy') {
        mz.scale.set(0.22, 0.15, 0.16)
        mz.position.set(0, -0.17, 0.53)
      } else {
        mz.scale.set(0.2, 0.13, 0.12)
        mz.position.set(0, -0.16, 0.54)
      }
      face.add(mz)
    }

    /* eye patches */
    const eyeDirs: Record<number, THREE.Vector3> = {}
    for (const s of [-1, 1] as const) eyeDirs[s] = new THREE.Vector3(0.38 * s, -0.08, 0.92).normalize()
    if (L.patch) {
      const pm = this.keep(new THREE.MeshPhysicalMaterial({ color: L.patch, roughness: 0.7, sheen: 0.6, sheenColor: new THREE.Color(L.patch).offsetHSL(0, 0, 0.2) }))
      for (const s of [-1, 1] as const) {
        if (!L.patchBoth && s === -1) continue
        const patch = furred(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), pm), L.patch, furLen * 0.35)
        patch.position.copy(eyeDirs[s].clone().multiplyScalar(0.5 + furLen * 0.5))
        patch.position.x *= 1.1
        patch.position.y -= species === 'panda' ? 0.03 : 0
        patch.lookAt(patch.position.clone().multiplyScalar(2))
        patch.scale.set(species === 'panda' ? 0.25 : 0.24, species === 'panda' ? 0.3 : 0.27, 0.12)
        patch.rotateZ(species === 'panda' ? -0.55 * s : 0.3)
        face.add(patch)
      }
    }

    /* eyes */
    const eg = eyeGeometry()
    const eyeScale = species === 'panda' ? 0.88 : species === 'kitty' ? 1.02 : 1
    const linerMat = this.keep(new THREE.MeshStandardMaterial({ color: '#0d0709', roughness: 0.6 }))
    const lashG = this.keep(new THREE.ConeGeometry(0.07, 0.55, 8))
    lashG.translate(0, 0.27, 0)
    const arcG = this.keep(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-1, -0.2, 0), new THREE.Vector3(0, 0.5, 0), new THREE.Vector3(1, -0.2, 0)), 24, 0.075, 8))
    for (const s of [-1, 1] as const) {
      const dir = eyeDirs[s]
      const group = new THREE.Group()
      group.position.copy(dir.clone().multiplyScalar(0.53 + furLen * 0.45 + 0.028))
      group.position.x *= 1.1
      group.lookAt(group.position.clone().add(dir.clone().setX(dir.x * 0.6)))
      face.add(group)
      const inner_ = new THREE.Group()
      inner_.scale.setScalar(eyeScale)
      group.add(inner_)
      const em = eyeMaterial(this.iris)
      this.keep(em.m)
      const ball = new THREE.Mesh(eg, em.m)
      const SY = species === 'kitty' ? 0.225 : 0.235
      ball.scale.set(0.2, SY, 0.085)
      inner_.add(ball)
      const hls: { m: THREE.Mesh; y: number }[] = []
      const hl = (r: number, x: number, y: number, sy = 1) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), spec)
        const nx = x / 0.2, ny = y / SY
        m.position.set(x, y, Math.sqrt(Math.max(0.05, 1 - nx * nx - ny * ny)) * 0.085 + 0.004)
        m.scale.set(1, sy, 0.3)
        inner_.add(m)
        hls.push({ m, y: ny })
      }
      hl(0.048, -0.065, 0.085, 1.15)
      hl(0.016, 0.06, -0.085)
      hl(0.011, -0.015, 0.14)
      // lashes ride on the upper lid's outer corner
      const lashes = new THREE.Group()
      inner_.add(lashes)
      for (const [k, a] of [0.15, 0.55, 0.95].entries()) {
        const lash = new THREE.Mesh(lashG, linerMat)
        lash.rotation.z = -s * (0.9 + a * 0.5)
        lash.position.set(s * (0.15 + k * 0.012), -k * 0.012, 0.02)
        lash.scale.setScalar(0.11 * (1 - k * 0.18))
        lashes.add(lash)
      }
      const closed = new THREE.Mesh(arcG, linerMat)
      closed.scale.set(0.19, 0.14, 0.14)
      closed.position.z = 0.06
      closed.visible = false
      inner_.add(closed)
      this.eyes.push({ group, side: s, u: em.u, hls, lashes, closed })
      if (s === -1) this.anchors.eyes = group
    }

    /* brows: puppy dots, soft arcs for the rest */
    const browColor = L.brows ?? ({ bunny: '#4b4b58', kitty: '#b45a20', panda: '#2a2a2e', puppy: '#7a4626' } as Record<Species, string>)[species]
    if (!L.brows) {
      const bm = this.keep(new THREE.MeshStandardMaterial({ color: browColor, roughness: 0.8 }))
      const arc = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.06, -0.01, 0), new THREE.Vector3(0, 0.022, 0.01), new THREE.Vector3(0.06, -0.012, 0))
      const ag = new THREE.TubeGeometry(arc, 16, 0.011, 6)
      for (const s of [-1, 1]) {
        const b = new THREE.Mesh(ag, bm)
        const dir = new THREE.Vector3(0.36 * s, species === 'panda' ? 0.42 : 0.33, 0.86).normalize()
        b.position.copy(dir.multiplyScalar(0.655 + L.fur * 0.4))
        b.position.x *= 1.08
        b.lookAt(b.position.clone().multiplyScalar(2))
        b.userData.y = b.position.y
        face.add(b)
        this.brows.push(b)
      }
    }
    if (L.brows) {
      const bm = this.keep(new THREE.MeshStandardMaterial({ color: L.brows, roughness: 0.8 }))
      for (const s of [-1, 1]) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), bm)
        const dir = new THREE.Vector3(0.3 * s, 0.4, 0.86).normalize()
        b.position.copy(dir.multiplyScalar(0.665))
        b.position.x *= 1.08
        b.lookAt(b.position.clone().multiplyScalar(2))
        b.scale.set(0.06, 0.04, 0.02)
        b.userData.y = b.position.y
        face.add(b)
        this.brows.push(b)
      }
    }

    /* nose */
    const nose = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), noseMat)
    if (species === 'puppy') {
      nose.scale.set(0.075, 0.05, 0.05)
      nose.position.set(0, -0.1, 0.68)
    } else if (species === 'panda') {
      nose.scale.set(0.065, 0.042, 0.04)
      nose.position.set(0, -0.11, 0.655)
    } else if (species === 'kitty') {
      nose.scale.set(0.045, 0.03, 0.03)
      nose.position.set(0, -0.115, 0.655)
    } else {
      nose.scale.set(0.05, 0.032, 0.03)
      nose.position.set(0, -0.12, 0.63)
    }
    nose.position.z += L.fur * 0.4
    face.add(nose)
    const noseHl = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), spec)
    noseHl.position.copy(nose.position).add(new THREE.Vector3(-0.015, 0.018, nose.scale.z * 0.85))
    face.add(noseHl)
    this.anchors.nose = nose
    for (const s of [-1, 1]) {
      const nos = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mouthMat)
      nos.scale.set(nose.scale.x * 0.22, nose.scale.y * 0.28, 0.01)
      nos.position.copy(nose.position).add(new THREE.Vector3(s * nose.scale.x * 0.42, -nose.scale.y * 0.25, nose.scale.z * 0.82))
      face.add(nos)
    }
    const phil = new THREE.Mesh(new THREE.CapsuleGeometry(0.0055, 0.03, 4, 8), mouthMat)
    phil.position.copy(nose.position).add(new THREE.Vector3(0, -nose.scale.y - 0.02, -0.005))
    face.add(phil)
    const toothMat = this.keep(new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.2, clearcoat: 1 }))
    if (species === 'bunny') {
      for (const s of [-1, 1]) {
        const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.018, 4, 10), toothMat)
        t.scale.z = 0.5
        t.position.set(s * 0.0135, -0.215, 0.622 + muzzleZ)
        face.add(t)
      }
    }
    if (species === 'kitty' || species === 'puppy') {
      for (const s of [-1, 1]) {
        const f = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.026, 8), toothMat)
        f.rotation.x = Math.PI
        f.position.set(s * 0.035, -0.205, 0.615 + muzzleZ)
        face.add(f)
        this.fangs.push(f)
      }
    }

    /* mouth */
    const mz0 = muzzleZ
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.07, -0.18, 0.6 + mz0),
      new THREE.Vector3(-0.035, -0.205, 0.618 + mz0),
      new THREE.Vector3(0, -0.18, 0.625 + mz0),
      new THREE.Vector3(0.035, -0.205, 0.618 + mz0),
      new THREE.Vector3(0.07, -0.18, 0.6 + mz0),
    ])
    this.mouthLine = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.008, 8), mouthMat)
    face.add(this.mouthLine)
    this.mouthOpen = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), mouthMat)
    this.mouthOpen.position.set(0, -0.215, 0.585 + mz0)
    face.add(this.mouthOpen)
    this.tongue = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), tongueMat)
    this.tongue.position.set(0, -0.235, 0.6 + mz0)
    face.add(this.tongue)

    /* whiskers */
    if (L.whiskers) {
      const wm = this.keep(new THREE.MeshBasicMaterial({ color: L.whiskers, transparent: true, opacity: 0.85 }))
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const y0 = -0.15 - i * 0.035
          const c = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(0.12 * s, y0, 0.6 + mz0),
            new THREE.Vector3(0.3 * s, y0 + 0.03 - i * 0.02, 0.62 + mz0),
            new THREE.Vector3(0.48 * s, y0 - 0.02 - i * 0.06, 0.5 + mz0),
          )
          face.add(new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.0035, 5), wm))
        }
      }
    }

    /* blush */
    for (const s of [-1, 1]) {
      const b = new THREE.Mesh(new THREE.CircleGeometry(0.075, 28), blushMat.clone())
      this.keep(b.material as THREE.Material)
      const dir = new THREE.Vector3(0.56 * s, -0.26, 0.78).normalize()
      b.position.copy(dir.multiplyScalar(0.71))
      b.position.x *= 1.08
      b.lookAt(b.position.clone().multiplyScalar(2))
      b.scale.set(1.3, 0.75, 1)
      face.add(b)
      this.blush.push(b)
    }

    /* ears */
    this.buildEars(L, fm, inner, gold)

    this.root.traverse((o) => {
      const m = o as THREE.Mesh
      if (m.isMesh) this.disposables.push(m.geometry)
    })
  }

  private keep<T extends { dispose(): void }>(m: T): T {
    this.disposables.push(m)
    return m
  }

  private earDef = { x0: -0.12, z0: 0.2, flex: 1, tip0: -0.18 }

  private buildEars(L: Look, fm: (g: THREE.BufferGeometry, c: string, len?: number) => THREE.Mesh, inner: THREE.Material, gold: THREE.Material) {
    const kind = L.ears
    let lowerG: THREE.BufferGeometry
    let upperG: THREE.BufferGeometry | null = null
    let pos: [number, number, number]
    let flat = 0.4
    let widen = 1.18
    if (kind === 'long') {
      lowerG = lathe([[0.0, -0.02], [0.09, 0.0], [0.14, 0.18], [0.165, 0.42], [0.17, 0.5]])
      upperG = lathe([[0.17, 0.0], [0.185, 0.16], [0.17, 0.36], [0.12, 0.54], [0.05, 0.64], [0.0, 0.66]])
      pos = [0.273, 1.065, -0.060]
      this.earDef = { x0: -0.12, z0: 0.2, flex: 1, tip0: -0.18 }
    } else if (kind === 'pointy') {
      lowerG = lathe([[0.0, -0.02], [0.2, 0.0], [0.19, 0.1], [0.12, 0.24], [0.04, 0.34], [0.0, 0.36]])
      pos = [0.360, 0.989, -0.040]
      flat = 0.38
      widen = 1.2
      this.earDef = { x0: -0.05, z0: 0.42, flex: 0.45, tip0: 0 }
    } else if (kind === 'floppy') {
      lowerG = lathe([[0.0, -0.02], [0.12, 0.0], [0.17, 0.12], [0.19, 0.26], [0.185, 0.3]])
      upperG = lathe([[0.185, 0.0], [0.2, 0.1], [0.17, 0.2], [0.1, 0.27], [0.0, 0.29]])
      pos = [0.512, 0.891, -0.020]
      flat = 0.3
      widen = 1.15
      this.earDef = { x0: 0.12, z0: 2.75, flex: 0.6, tip0: 0.2 }
    } else {
      lowerG = new THREE.SphereGeometry(0.17, 32, 20)
      pos = [0.436, 1.000, -0.080]
      flat = 0.55
      widen = 1
      this.earDef = { x0: -0.1, z0: 0.55, flex: 0.2, tip0: 0 }
    }
    for (const s of [-1, 1] as const) {
      const base = new THREE.Group()
      base.position.set(pos[0] * s, pos[1], pos[2])
      base.scale.set(widen, 1, 1)
      this.head.add(base)
      const lo = fm(lowerG, L.ear, L.fur * (kind === 'long' ? 0.6 : 0.8))
      lo.scale.z = flat
      base.add(lo)
      const loIn = new THREE.Mesh(lowerG, inner)
      loIn.scale.set(kind === 'round' ? 0.55 : 0.62, kind === 'round' ? 0.55 : 0.92, flat * 0.75)
      loIn.position.set(0, kind === 'round' ? 0 : 0.04, (kind === 'round' ? 0.07 : 0.035) + L.fur * FUR_BOOST * 0.55)
      base.add(loIn)
      if (kind === 'pointy') {
        // fluffy tuft inside the ear
        const tuft = fm(new THREE.ConeGeometry(0.06, 0.16, 12), '#fff3e6', 0.02)
        tuft.position.set(0, 0.06, 0.05)
        base.add(tuft)
      }
      const tip = new THREE.Group()
      tip.position.y = kind === 'floppy' ? 0.3 : 0.5
      base.add(tip)
      if (upperG) {
        const r = kind === 'floppy' ? 0.185 : 0.17
        const joint = fm(new THREE.SphereGeometry(r, 28, 14), L.ear, L.fur * 0.6)
        joint.scale.z = flat
        tip.add(joint)
        const up = fm(upperG, L.ear, L.fur * 0.6)
        up.scale.z = flat
        tip.add(up)
        const upIn = new THREE.Mesh(upperG, inner)
        upIn.scale.set(0.64, 0.9, flat * 0.75)
        upIn.position.set(0, -0.02, 0.035 + L.fur * FUR_BOOST * 0.45)
        const jIn = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 12), inner)
        jIn.scale.set(0.62, 0.5, flat * 0.75)
        jIn.position.set(0, -0.01, 0.035 + L.fur * FUR_BOOST * 0.5)
        tip.add(jIn)
        tip.add(upIn)
        if (s === -1 && kind === 'long') {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 14, 40), gold)
          ring.position.set(-0.13, 0.17, 0.03)
          ring.rotation.set(0, 0.25, 0.4)
          tip.add(ring)
          const bead = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), gold)
          bead.position.set(-0.15, 0.115, 0.045)
          tip.add(bead)
        }
      }
      if (s === -1) {
        const a = new THREE.Object3D()
        a.position.y = kind === 'long' ? 0.45 : kind === 'floppy' ? 0.2 : 0.2
        ;(upperG ? tip : base).add(a)
        this.anchors.ears = a
      }
      this.ears.push({ base, tip, side: s, sx: new Spring(70, 7), sz: new Spring(70, 7), tx: new Spring(120, 6), tz: new Spring(120, 6), twitch: 0 })
    }
  }

  setMood(m: Mood, hold = 0) {
    if (hold > 0) {
      if (this.moodTimer <= 0) this.moodReturn = this.mood
      this.moodTimer = hold
    } else {
      this.moodTimer = 0
      this.moodReturn = m
    }
    this.mood = m
  }

  poke() {
    if (this.hopT >= 0 && this.hopT < 0.5) return
    this.hopT = 0
    this.setMood('surprised', 0.35)
    setTimeout(() => this.setMood('happy', 1.6), 350)
    for (const e of this.ears) e.twitch = 1
  }

  settle(mood: Mood) {
    this.mood = mood
    this.moodReturn = mood
    Object.assign(this.p, MOODS[mood])
    this.blink = 0
    for (const e of this.ears) {
      e.sx.x = e.sz.x = e.tx.x = e.tz.x = 0
      e.sx.v = e.sz.v = e.tx.v = e.tz.v = 0
    }
    this.headSpring.x.x = -this.lookAt.y * 0.32
    this.headSpring.y.x = this.lookAt.x * 0.62
    for (let i = 0; i < 90; i++) this.update(1 / 60) // let springs settle
  }

  /** one-shot "tricks" layered on top of the mood */
  action: PetAction | null = null
  actT = 0
  autoActs = false
  private autoT = 4 + Math.random() * 4
  private talkT = 0
  private prevHopY = 0
  private prevYaw = 0
  private disp = new THREE.Vector3(0, -0.38, 0)
  play(a: PetAction) {
    this.action = a
    this.actT = 0
    if (a === 'hop2' || a === 'spin') this.hopT = 0
    if (a === 'hello') this.setMood('wave', 2.2)
  }
  talk(sec: number) {
    this.talkT = Math.max(this.talkT, sec)
  }

  update(dt: number) {
    dt = Math.min(dt, 1 / 20)
    this.t += dt
    const t = this.t
    const P = this.p

    if (this.moodTimer > 0) {
      this.moodTimer -= dt
      if (this.moodTimer <= 0) this.mood = this.moodReturn
    }
    const target = MOODS[this.mood]
    for (const k of Object.keys(target) as (keyof MoodParams)[]) P[k] = damp(P[k], target[k], 9, dt)

    /* actions: envelope-shaped overrides */
    const ac = { mouth: 0, eyes: 0, yaw: 0, roll: 0, pitch: 0, arms: 0, shake: 0 }
    if (this.autoActs && !this.frozen && !this.action) {
      this.autoT -= dt
      if (this.autoT <= 0) {
        this.autoT = 6 + Math.random() * 6
        this.play(AUTO_ACTS[(Math.random() * AUTO_ACTS.length) | 0])
      }
    }
    if (this.action) {
      this.actT += dt
      const a = this.action
      const T = this.actT
      const dur = ACT_DUR[a]
      const k = Math.min(1, T / dur)
      const env = Math.sin(k * Math.PI)
      if (a === 'shake') {
        const osc = Math.sin(T * 30)
        ac.yaw = osc * 0.32 * env
        ac.roll = Math.sin(T * 30 + 0.8) * 0.1 * env
        ac.eyes = 0.75 * Math.min(1, env * 2)
        ac.shake = osc * env
      } else if (a === 'yawn') {
        ac.mouth = Math.min(1, env * 1.6) * 1.15
        ac.eyes = Math.min(1, env * 1.8) * 0.9
        ac.pitch = -0.28 * env
        ac.arms = 1.6 * env
      } else if (a === 'spin') {
        ac.yaw = Math.PI * 2 * (1 - Math.pow(1 - k, 3))
        ac.eyes = 0.3 * env
      } else if (a === 'hop2') {
        if (T > 0.62 && T - dt <= 0.62) this.hopT = 0
        ac.arms = 0.7 * env
      } else if (a === 'wiggle') {
        ac.roll = Math.sin(T * 13) * 0.16 * env
        ac.yaw = Math.sin(T * 6.5) * 0.25 * env
        ac.shake = Math.sin(T * 13) * env * 0.4
      } else if (a === 'tilt') {
        ac.roll = -0.12 * env
        ac.pitch = 0.1 * env
      }
      if (k >= 1) this.action = null
    }
    if (this.talkT > 0) {
      this.talkT -= dt
      ac.mouth = Math.max(ac.mouth, 0.2 + 0.32 * Math.abs(Math.sin(this.t * 13)) * Math.abs(Math.sin(this.t * 4.1 + 1)))
    }

    /* hop */
    let hopY = 0
    let squash = 0
    if (this.hopT >= 0) {
      this.hopT += dt
      const h = this.hopT
      if (h < 0.12) squash = -(h / 0.12) * 0.12
      else if (h < 0.52) {
        const k = (h - 0.12) / 0.4
        hopY = Math.sin(k * Math.PI) * 0.42
        squash = 0.1 * Math.cos(k * Math.PI)
      } else if (h < 0.85) {
        const k = (h - 0.52) / 0.33
        squash = -0.13 * Math.sin(k * Math.PI) * (1 - k * 0.4)
      } else this.hopT = -1
    }
    const idleBounce = this.frozen ? 0 : Math.max(0, Math.sin(t * 5.2)) * 0.025 * P.bounce
    const breathe = this.frozen ? 0 : Math.sin(t * 1.9) * 0.012
    this.hop.position.y = hopY + idleBounce
    this.body.scale.set(1 - squash * 0.6 - breathe * 0.3, 1 + squash + breathe, 1 - squash * 0.6)

    /* head */
    const lx = THREE.MathUtils.clamp(this.lookAt.x, -1, 1)
    const ly = THREE.MathUtils.clamp(this.lookAt.y, -1, 1)
    const hy = this.headSpring.y.step(lx * 0.62, dt)
    const hx = this.headSpring.x.step(-ly * 0.32, dt)
    const sway = this.frozen ? 0 : Math.sin(t * 0.7) * 0.04
    this.head.rotation.set(hx + ac.pitch + (this.frozen ? 0 : Math.sin(t * 1.3) * 0.015), hy, P.headTilt + sway - ac.roll * 0.6)
    this.body.rotation.y = this.yaw + hy * 0.22 + ac.yaw
    this.body.rotation.z = ac.roll
    this.neck.rotation.x = -squash * 0.4
    const headVel = (hy - this.prevHeadY) / Math.max(dt, 1e-4)
    this.prevHeadY = hy
    this.iris.offset.set(-lx * 0.06, -ly * 0.05)

    /* blinks */
    if (!this.frozen) {
      this.blinkT -= dt
      if (this.blinkT <= 0 && this.blinkPhase < 0) {
        this.blinkPhase = 0
        this.blinkT = 1.8 + Math.random() * 3.4
        if (Math.random() < 0.2) this.blinkT = 0.22
      }
      if (this.blinkPhase >= 0) {
        this.blinkPhase += dt / 0.16
        this.blink = Math.sin(Math.min(this.blinkPhase, 1) * Math.PI)
        if (this.blinkPhase >= 1) {
          this.blinkPhase = -1
          this.blink = 0
        }
      }
    }
    for (const e of this.eyes) {
      e.group.scale.setScalar(P.eye)
      const up = THREE.MathUtils.clamp(P.upper + (1 - P.upper) * Math.max(this.blink, ac.eyes), -0.2, 1)
      const lo = THREE.MathUtils.clamp(P.lower, 0, 1)
      const top = 1.1 - up * 2.2
      const bot = Math.min(top, -1.1 + lo * 1.05)
      e.u.uTop.value = top
      e.u.uBot.value = bot
      e.u.uTilt.value = P.tilt * e.side * 0.9
      const shut = top - bot < 0.12
      e.closed.visible = shut
      if (shut) {
        e.closed.position.y = ((top + bot) / 2) * 0.235
        e.closed.scale.y = P.lower > 0.3 ? 0.14 : -0.14 // happy ^ ^ vs sleepy u u
      }
      for (const h of e.hls) h.m.visible = h.y < top - 0.12 && h.y > bot + 0.1
      const lt = top + e.u.uTilt.value * 0.75 * e.side
      e.lashes.position.y = THREE.MathUtils.clamp(lt, -1, 1) * 0.235 * 0.8
      e.lashes.visible = !shut || P.lower <= 0.3
    }
    this.brows.forEach((b, i) => {
      const side = i === 0 ? -1 : 1
      b.rotation.z = P.tilt * 0.9 * side
      b.position.y = b.userData.y + (P.eye - 1) * 0.35 - P.upper * 0.03
    })

    /* mouth */
    const mo = Math.max(P.mouth, ac.mouth)
    this.mouthLine.visible = mo < 0.18
    this.mouthOpen.visible = mo >= 0.18
    this.tongue.visible = mo >= 0.3
    for (const f of this.fangs) f.visible = mo >= 0.25
    this.mouthOpen.scale.set(0.06 + mo * 0.03, 0.012 + mo * 0.07, 0.035)
    this.tongue.scale.set(0.045 + mo * 0.015, 0.02 + mo * 0.02, 0.02)
    this.tongue.position.y = this.mouthOpen.position.y - 0.02 - mo * (this.species === 'puppy' ? 0.07 : 0.04)
    for (const b of this.blush) (b.material as THREE.MeshBasicMaterial).opacity = 0.08 + P.blush * 0.38

    /* arms */
    this.wavePhase += dt * 9
    const w = P.wave
    this.armR.rotation.z = THREE.MathUtils.lerp(0.28, 2.5 + Math.sin(this.wavePhase) * 0.35, w)
    this.armR.rotation.x = THREE.MathUtils.lerp(-0.25, -0.1, w)
    const armSwing = this.frozen ? 0 : Math.sin(t * 1.9 + 1) * 0.04
    this.armL.rotation.z = -0.28 - armSwing - squash * 0.8 - (this.hopT > 0 ? 0.5 * Math.max(0, hopY) : 0)
    if (w < 0.05) this.armR.rotation.z += armSwing + squash * 0.8 + ac.arms
    this.armL.rotation.z -= ac.arms

    /* tail */
    const kind = this.look.tailKind
    if (kind === 'long') {
      this.tailSegs.forEach((s, i) => {
        s.rotation.z = Math.sin(t * 1.8 - i * 0.55) * (0.18 + P.bounce * 0.1)
        s.rotation.x = 0.22 + (P.perk < 0 ? -0.1 : 0.05) + Math.sin(t * 1.2 - i * 0.4) * 0.05
      })
    } else if (kind === 'wag') {
      const speed = 8 + P.bounce * 18
      this.tailSegs.forEach((s, i) => {
        s.rotation.z = Math.sin(t * speed - i * 0.6) * (0.35 + P.bounce * 0.3) * (this.frozen ? 0.4 : 1)
        s.rotation.x = 0.15
      })
    } else if (this.tailSegs[0]) {
      this.tailSegs[0].rotation.y = this.frozen ? 0 : Math.sin(t * 3) * 0.1 * P.bounce
      this.tailSegs[0].position.y = 0.22 + hopY * 0.05
    }

    /* ears */
    const D = this.earDef
    for (const e of this.ears) {
      if (!this.frozen && Math.random() < dt * 0.25) e.twitch = 0.6 + Math.random() * 0.4
      e.twitch = damp(e.twitch, 0, 4, dt)
      const tw = Math.sin(t * 38) * e.twitch * 0.12 * D.flex
      const perk = P.perk
      const baseX = D.x0 - perk * 0.12 * D.flex + Math.max(0, -perk) * 0.55 * D.flex
      const baseZ = -e.side * (D.z0 + Math.max(0, -perk) * 0.5 * D.flex - Math.max(0, perk) * (this.look.ears === 'floppy' ? 0.35 : 0.08) * D.flex)
      const inertia = -headVel * 0.04 * e.side
      const bob = -(hopY * 2.2) - squash * 2
      e.base.rotation.x = e.sx.step(baseX + bob * 0.25 * D.flex + tw, dt)
      e.base.rotation.z = e.sz.step(baseZ + inertia + tw * e.side * 0.5 + (this.look.ears === 'floppy' ? -e.side * bob * 0.3 : 0), dt)
      const tipX = D.tip0 - Math.max(0, -perk) * 0.9 * D.flex + bob * 0.5 * D.flex + (this.frozen ? 0 : Math.sin(t * 1.4 + e.side) * 0.04)
      e.tip.rotation.x = e.tx.step(tipX - e.sx.v * 0.02, dt)
      e.tip.rotation.z = e.tz.step(inertia * 1.6 - e.sz.v * 0.03 * e.side + (e.side < 0 ? -0.08 : 0.05), dt)
      e.base.rotation.z += ac.shake * 0.5 * e.side
    }

    /* fur: lags behind motion, sags with gravity, ripples in a breeze */
    const vy = (this.hop.position.y - this.prevHopY) / Math.max(dt, 1e-4)
    const vyaw = (this.body.rotation.y - this.prevYaw) / Math.max(dt, 1e-4)
    this.prevHopY = this.hop.position.y
    this.prevYaw = this.body.rotation.y
    const wind = this.frozen ? 0 : Math.sin(t * 1.3) * 0.05 + Math.sin(t * 3.1) * 0.025
    this.disp.x = damp(this.disp.x, THREE.MathUtils.clamp(-vyaw * 0.09, -0.6, 0.6) + wind, 10, dt)
    this.disp.y = damp(this.disp.y, -0.38 + THREE.MathUtils.clamp(-vy * 0.18, -0.4, 0.5), 10, dt)
    this.disp.z = damp(this.disp.z, wind * 0.5, 10, dt)
    this.furU.uDisp.value.set(this.disp.x + ac.shake * 0.45, this.disp.y + Math.abs(ac.shake) * 0.15, this.disp.z)
    this.furU.uTime.value = this.frozen ? 0 : t
  }

  dispose() {
    for (const m of this.furCache.values()) m.dispose()
    this.furCache.clear()
    for (const d of this.disposables) d.dispose()
    this.disposables = []
  }
}

/** Key, fill and two coloured rim lights. */
export function studioLights(scale = 1) {
  const g = new THREE.Group()
  const key = new THREE.DirectionalLight('#ffffff', 2.6 * scale)
  key.position.set(2.5, 4, 4)
  const fill = new THREE.DirectionalLight('#dfe6ff', 0.7 * scale)
  fill.position.set(-4, 1, 3)
  const rimA = new THREE.DirectionalLight('#ffe7a8', 3.2 * scale)
  rimA.position.set(-3, 3, -4)
  const rimB = new THREE.DirectionalLight('#ffd0d0', 2.4 * scale)
  rimB.position.set(3.5, 2, -3)
  g.add(key, fill, rimA, rimB, new THREE.AmbientLight('#ffffff', 0.25 * scale))
  return g
}
