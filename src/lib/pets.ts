/** The pet roster + a tiny global store for the selected pet. */
import { useSyncExternalStore } from 'react'

export type Species = 'bunny' | 'kitty' | 'puppy' | 'panda'

export interface PetProfile {
  id: Species
  name: string
  kind: string
  tagline: string
  age: string
  snack: string
  hobby: string
  power: string
  sound: string
  glow: string // rim-glow colour
  stats: [string, number][]
  parts: Record<'ears' | 'eyes' | 'nose' | 'fur' | 'paws' | 'tail' | 'collar', string>
  facts: string[]
}

export const PETS: Record<Species, PetProfile> = {
  bunny: {
    id: 'bunny',
    name: 'BUN',
    kind: 'Bunny',
    tagline: 'Soft ears, big feelings.',
    age: '2 moons',
    snack: 'Crunchy carrot chips',
    hobby: 'Binky jumps',
    power: 'Hears a snack bag from three rooms away',
    sound: 'Happy tooth-purr',
    glow: '#fff1b8',
    stats: [['Cuddles', 92], ['Energy', 74], ['Curiosity', 88], ['Sass', 40]],
    parts: {
      ears: 'Two long ears that turn on their own — each one listens in a different direction.',
      eyes: 'Big glossy eyes with almost 360° vision. Yes, Bun can see you behind it.',
      nose: 'A wiggly nose that twitches up to 120 times a minute when curious.',
      fur: 'Velvet-black fur, so soft it makes the cushion jealous.',
      paws: 'Fluffy feet with pink pads — built for binkies and happy zoomies.',
      tail: 'A tiny cotton-ball tail that flicks up when Bun is excited.',
      collar: 'Red collar with a gold tag. Name: Bun. Owner: you.',
    },
    facts: ['Bunnies jump and twist in the air when happy — it’s called a binky!', 'A bunny’s teeth never stop growing.', 'Bun purrs by gently grinding teeth when calm.'],
  },
  kitty: {
    id: 'kitty',
    name: 'MOCHI',
    kind: 'Kitten',
    tagline: 'Professional napper. Part-time chaos.',
    age: '4 moons',
    snack: 'Tuna flakes',
    hobby: 'Pushing pens off desks',
    power: 'Lands on four feet. Every single time.',
    sound: 'Purr at 25 Hz',
    glow: '#ffd9a8',
    stats: [['Cuddles', 70], ['Energy', 66], ['Curiosity', 97], ['Sass', 95]],
    parts: {
      ears: 'Pointy ears with 32 muscles each — they swivel like radar dishes.',
      eyes: 'Eyes that see six times better than yours in the dark.',
      nose: 'A pink nose with a print as unique as your fingerprint.',
      fur: 'Ginger tabby fur with a cream tummy and three forehead stripes.',
      paws: 'Toe-bean paws with hidden claws for climbing curtains.',
      tail: 'A long swishy tail — it tells you exactly how Mochi feels.',
      collar: 'Red collar, gold bell tag. Silent mode: never.',
    },
    facts: ['Cats spend about 70% of their lives sleeping.', 'A cat’s purr sits around 25 Hz — the frequency that helps bones heal.', 'Mochi’s whiskers are as wide as its body: perfect for squeezing through gaps.'],
  },
  puppy: {
    id: 'puppy',
    name: 'BISCUIT',
    kind: 'Puppy',
    tagline: 'Tail runs on pure happiness.',
    age: '3 moons',
    snack: 'Peanut butter',
    hobby: 'Zoomies at 3 a.m.',
    power: 'Smells 10,000× better than you',
    sound: 'Excited boof',
    glow: '#ffe2b0',
    stats: [['Cuddles', 99], ['Energy', 97], ['Curiosity', 80], ['Sass', 18]],
    parts: {
      ears: 'Floppy ears that bounce with every step — and flip inside-out on windy days.',
      eyes: 'Puppy-dog eyes. Scientifically proven to get extra treats.',
      nose: 'A wet nose with 300 million smell sensors.',
      fur: 'Golden fur with a cream muzzle and one chocolate eye patch.',
      paws: 'Big paws for a little pup — Biscuit is still growing into them.',
      tail: 'A tail that wags faster the happier Biscuit gets.',
      collar: 'Red collar, gold bone tag. Good boy certified.',
    },
    facts: ['A dog’s nose print is unique, like a fingerprint.', 'Puppies are born deaf and blind — and grow into super-sniffers.', 'Biscuit wags more to the right when happy. Real science!'],
  },
  panda: {
    id: 'panda',
    name: 'BAO',
    kind: 'Panda cub',
    tagline: 'Eats, rolls, naps. Repeat.',
    age: '5 moons',
    snack: 'Fresh bamboo shoots',
    hobby: 'Rolling down hills',
    power: 'Naps anywhere, anytime',
    sound: 'Tiny bleat',
    glow: '#e8f4ff',
    stats: [['Cuddles', 96], ['Energy', 38], ['Curiosity', 62], ['Sass', 55]],
    parts: {
      ears: 'Round black ears — fuzzy, floppy-free, and perfect for headphones.',
      eyes: 'Black eye patches make Bao’s eyes look extra huge and sleepy.',
      nose: 'A little black button nose that sniffs out the freshest bamboo.',
      fur: 'Thick black-and-white fur that keeps Bao warm in snowy mountains.',
      paws: 'A special “thumb” bone for gripping bamboo like a snack bar.',
      tail: 'A short white tail most people never notice. Now you do.',
      collar: 'Red collar, gold leaf tag. VIP: Very Important Panda.',
    },
    facts: ['Pandas eat bamboo for 10–16 hours a day.', 'Newborn pandas are about the size of a stick of butter.', 'Bao’s black-and-white coat helps it hide in snow and shadows.'],
  },
}
export const PET_LIST: Species[] = ['bunny', 'kitty', 'puppy', 'panda']

let current: Species = 'bunny'
const subs = new Set<() => void>()
export const petStore = {
  get: () => current,
  set: (s: Species) => {
    if (s === current) return
    current = s
    subs.forEach((f) => f())
  },
  subscribe: (f: () => void) => {
    subs.add(f)
    return () => {
      subs.delete(f)
    }
  },
}
export function usePet(): PetProfile {
  const s = useSyncExternalStore(petStore.subscribe, petStore.get)
  return PETS[s]
}
