/**
 * Offscreen renders of the pets, used as artwork inside the phone app and the
 * pet picker. Same rig as the live 3D views → one asset pipeline.
 */
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { PetRig, studioLights, type Mood } from '../three/pet'
import { PET_LIST, type Species } from './pets'

export type SnapKey = Mood | 'side' | 'face'
export type Snaps = Partial<Record<SnapKey, string>>

let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let cam: THREE.PerspectiveCamera | null = null
function setup() {
  if (renderer) return
  const size = 360
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  renderer.setSize(size, size)
  renderer.setPixelRatio(1)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.outputColorSpace = THREE.SRGBColorSpace
  scene = new THREE.Scene()
  const pm = new THREE.PMREMGenerator(renderer)
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.45
  scene.add(studioLights(0.9))
  cam = new THREE.PerspectiveCamera(28, 1, 0.1, 30)
}

const SHOTS: [SnapKey, Mood, number, number, number, number][] = [
  ['idle', 'idle', 0.15, 0.1, 1.2, 6.4],
  ['happy', 'happy', -0.2, 0.15, 1.2, 6.4],
  ['grumpy', 'grumpy', 0.35, -0.1, 1.2, 6.4],
  ['surprised', 'surprised', 0, 0.2, 1.2, 6.4],
  ['sleepy', 'sleepy', -0.1, -0.2, 1.2, 6.4],
  ['love', 'love', 0.25, 0.2, 1.2, 6.4],
  ['curious', 'curious', -0.45, 0.2, 1.2, 6.4],
  ['face', 'happy', 0, 0.05, 1.8, 3.3],
  ['side', 'curious', -0.9, 0.1, 1.2, 6.4],
]

function render(species: Species, keys: SnapKey[]): Snaps {
  setup()
  const out: Snaps = {}
  const rig = new PetRig(species, 12)
  rig.frozen = true
  scene!.add(rig.root)
  for (const [key, mood, lx, ly, cy, cz] of SHOTS) {
    if (!keys.includes(key)) continue
    rig.lookAt.set(lx, ly)
    rig.settle(mood)
    cam!.position.set(0, cy, cz)
    cam!.lookAt(0, cy - 0.05, 0)
    renderer!.render(scene!, cam!)
    out[key] = renderer!.domElement.toDataURL('image/png')
  }
  scene!.remove(rig.root)
  rig.dispose()
  return out
}

const full = new Map<Species, Promise<Snaps>>()
/** All moods for one pet (rendered on demand, cached). */
export function getSnapshots(species: Species): Promise<Snaps> {
  let p = full.get(species)
  if (!p) {
    p = new Promise((res) => setTimeout(() => res(render(species, SHOTS.map((s) => s[0]))), 0))
    full.set(species, p)
  }
  return p
}

let thumbs: Promise<Record<Species, string>> | null = null
/** One happy portrait per pet, for pickers and friend lists. */
export function getThumbs() {
  if (!thumbs)
    thumbs = new Promise((res) =>
      setTimeout(() => {
        const out = {} as Record<Species, string>
        for (const s of PET_LIST) out[s] = render(s, ['happy']).happy!
        res(out)
      }, 0),
    )
  return thumbs
}
