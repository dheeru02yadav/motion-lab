import { useEffect, useState } from 'react'
import { PETS, PET_LIST, petStore, usePet, type Species } from '../lib/pets'
import { getThumbs, getSnapshots } from '../lib/snapshots'

/** Round avatar buttons for choosing the pet. Selecting one switches it everywhere. */
export function PetPicker({ className = '', label = true, size = 'md' }: { className?: string; label?: boolean; size?: 'sm' | 'md' }) {
  const pet = usePet()
  const [thumbs, setThumbs] = useState<Partial<Record<Species, string>>>({})
  useEffect(() => {
    getThumbs().then(setThumbs)
  }, [])
  const choose = (s: Species) => {
    petStore.set(s)
    getSnapshots(s) // warm the phone artwork
  }
  return (
    <div className={`picker picker--${size} ${className}`} role="radiogroup" aria-label="Choose your pet">
      {label && <span className="picker__label">( CHOOSE YOUR BUDDY )</span>}
      <div className="picker__row">
        {PET_LIST.map((s) => (
          <button
            key={s}
            role="radio"
            aria-checked={pet.id === s}
            className={`picker__btn ${pet.id === s ? 'is-on' : ''}`}
            onClick={() => choose(s)}
            data-cursor={PETS[s].name}
            title={`${PETS[s].name} the ${PETS[s].kind}`}
          >
            {thumbs[s] ? <img src={thumbs[s]} alt="" draggable={false} /> : <span />}
            <em>{PETS[s].name}</em>
          </button>
        ))}
      </div>
    </div>
  )
}
