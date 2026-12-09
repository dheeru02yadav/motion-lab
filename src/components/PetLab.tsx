import { useRef } from 'react'
import { MascotView, makeCtrl } from '../three/Mascot'
import { PET_LIST } from '../lib/pets'
import type { Mood } from '../three/pet'

/** Debug sheet (?pets): every species side by side, for model review. */
export function PetLab() {
  const mood = (new URLSearchParams(location.search).get('mood') || 'happy') as Mood
  const yaw = +(new URLSearchParams(location.search).get('yaw') || 0)
  const camZ = +(new URLSearchParams(location.search).get('z') || 6.2)
  const camY = +(new URLSearchParams(location.search).get('y') || 1.3)
  const refs = useRef(PET_LIST.map(() => makeCtrl({ camZ, camY, yaw, lookX: 0.15, lookY: 0.05, mood }))).current
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', height: '100vh', background: '#ffd400' }}>
      {PET_LIST.map((p, i) => (
        <div key={p} style={{ position: 'relative', borderRight: '1px solid #0002' }}>
          <MascotView species={p} ctrl={refs[i]} className="view" />
          <span style={{ position: 'absolute', left: 10, top: 10, font: '12px monospace' }}>{p}</span>
        </div>
      ))}
    </div>
  )
}
