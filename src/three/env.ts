import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

const cache = new WeakMap<THREE.WebGLRenderer, THREE.Texture>()
/** One prefiltered studio environment per renderer, shared by every view. */
export function studioEnv(gl: THREE.WebGLRenderer) {
  let t = cache.get(gl)
  if (!t) {
    const pm = new THREE.PMREMGenerator(gl)
    t = pm.fromScene(new RoomEnvironment(), 0.04).texture
    pm.dispose()
    cache.set(gl, t)
  }
  return t
}
