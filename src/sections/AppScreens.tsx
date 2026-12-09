/**
 * The five screens of "ML Radar", Motion Lab's original trend-discovery app,
 * shown inside the floating phone. All sizes are in em (phone font-size scales
 * with the phone), so the UI stays crisp at any zoom.
 */
import { useState } from 'react'
import type { Snaps } from '../lib/snapshots'
import { PETS, PET_LIST, usePet, type Species } from '../lib/pets'
import { Flower, Heart } from '../components/Shapes'

function StatusBar({ dark = false }: { dark?: boolean }) {
  return (
    <div className={`sb ${dark ? 'sb--dark' : ''}`}>
      <b>9:41</b>
      <span className="sb__island" />
      <span className="sb__icons">
        <svg viewBox="0 0 18 12">
          <rect x="0" y="8" width="3" height="4" rx="1" />
          <rect x="5" y="5" width="3" height="7" rx="1" />
          <rect x="10" y="2" width="3" height="10" rx="1" />
          <rect x="15" y="0" width="3" height="12" rx="1" opacity=".35" />
        </svg>
        <svg viewBox="0 0 26 12">
          <rect x="0.5" y="0.5" width="22" height="11" rx="3" fill="none" stroke="currentColor" />
          <rect x="2" y="2" width="16" height="8" rx="1.5" />
          <rect x="24" y="4" width="2" height="4" rx="1" />
        </svg>
      </span>
    </div>
  )
}

function Spark({ pts, color = '#0b0b0d' }: { pts: number[]; color?: string }) {
  const max = Math.max(...pts)
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${(i / (pts.length - 1)) * 60},${22 - (p / max) * 20}`).join(' ')
  return (
    <svg className="spark" viewBox="0 0 60 24" preserveAspectRatio="none">
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

const Img = ({ src, className = '' }: { src?: string; className?: string }) =>
  src ? <img className={`snap ${className}`} src={src} alt="" draggable={false} /> : <span className={`snap snap--empty ${className}`} />

/* 1 ─ Trend discovery */
export function ScreenTrends({ snaps }: { snaps: Snaps }) {
  const pet = usePet()
  const [tab, setTab] = useState(0)
  const tabs = ['Pet\nTrends', 'Near\nYou', 'New\nFriends']
  const rows = [
    ['Zoomies o’clock', [3, 4, 4, 6, 9, 14, 22], '+214%'],
    ['Tiny hat parade', [5, 6, 8, 8, 11, 13, 17], '+142%'],
    ['Nap Olympics', [8, 7, 9, 10, 10, 12, 13], '+38%'],
  ] as const
  return (
    <div className="scr scr--trends">
      <StatusBar />
      <div className="scr__head ui-in">
        <h3>PetPal</h3>
        <span className="scr__menu">≡</span>
      </div>
      <p className="scr__sub ui-in">What pets everywhere are loving today.</p>
      <div className="bubbles ui-in">
        <div className="bub bub--red">
          <Img src={snaps.happy} />
          <em>{pet.name}</em>
        </div>
        <Flower className="bub bub--flower" petals={9} color="#0b0b0d">
          <span className="bub__dot" />
        </Flower>
        <Flower className="bub bub--flower bub--y" petals={10} color="#ffd400">
          <b>Hot<br />Today</b>
        </Flower>
      </div>
      <div className="note ui-in">
        <span>{pet.name} is {pet.age} old today and wants a {pet.snack.toLowerCase()} party.</span>
        <b>→</b>
      </div>
      <span className="scr__label ui-in">Trending with pets</span>
      <div className="tabs ui-in">
        {tabs.map((t, i) => (
          <button key={t} className={tab === i ? 'on' : ''} onClick={() => setTab(i)}>
            {t}
          </button>
        ))}
      </div>
      <ul className="rows">
        {rows.map(([n, p, g], i) => (
          <li key={n} className="ui-in">
            <i>{String(i + 1 + tab * 3).padStart(2, '0')}</i>
            <span>{n}</span>
            <Spark pts={[...p].map((v, j) => v + ((j * tab * 3) % 5))} color={i === 0 ? '#ff2a1f' : '#0b0b0d'} />
            <b>{g}</b>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* 2 ─ Creative inspiration */
export function ScreenInspo({ snaps }: { snaps: Snaps }) {
  const pet = usePet()
  const [saved, setSaved] = useState<number[]>([1])
  const toggle = (i: number) => setSaved((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]))
  const tiles = [
    { cls: 't-yellow tall', node: <Img src={snaps.love} className="t-mascot" />, tag: 'Smitten' },
    { cls: 't-red', node: <Img src={snaps.surprised} className="t-mascot" />, tag: 'Wow face' },
    { cls: 't-black', node: <b className="t-type">{pet.name.slice(0, 3)}<br />{pet.name.slice(3) || '♥'}</b>, tag: 'Name tag' },
    { cls: 't-stripe tall', node: <Img src={snaps.side} className="t-mascot t-mascot--side" />, tag: 'Side profile' },
    { cls: 't-grey', node: <Img src={snaps.sleepy} className="t-mascot" />, tag: 'Nap mode' },
  ]
  return (
    <div className="scr scr--inspo">
      <StatusBar />
      <div className="scr__head ui-in">
        <h3>Album</h3>
        <span className="scr__pill">{saved.length} saved</span>
      </div>
      <div className="tags ui-in">
        <span className="on">#{pet.name.toLowerCase()}</span>
        <span>#cute</span>
        <span>#{pet.kind.toLowerCase().replace(' ', '')}</span>
        <span>#fluff</span>
      </div>
      <div className="masonry">
        {tiles.map((t, i) => (
          <div key={i} className={`tile ${t.cls} ui-in`}>
            {t.node}
            <span className="tile__tag">{t.tag}</span>
            <button className={`tile__save ${saved.includes(i) ? 'on' : ''}`} onClick={() => toggle(i)} aria-label="Save">
              ♥
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

/* 3 ─ Trending characters */
export function ScreenCharacters({ snaps, thumbs }: { snaps: Snaps; thumbs: Partial<Record<Species, string>> }) {
  const pet = usePet()
  const friends = PET_LIST.filter((s) => s !== pet.id)
  const pct = ['+96%', '+71%', '+54%']
  const chars = friends.map((s, i) => [PETS[s].name, thumbs[s], pct[i]] as const)
  return (
    <div className="scr scr--chars">
      <StatusBar />
      <div className="scr__head ui-in">
        <h3>
          Pet
          <br />
          Friends
        </h3>
      </div>
      <div className="hero-card ui-in">
        <span className="hero-card__rank">#1 GRUMPIEST CUTIE</span>
        <Img src={snaps.grumpy} className="hero-card__img" />
        <div className="hero-card__foot">
          <b>Grumpy {pet.name}</b>
          <span>+312%</span>
        </div>
      </div>
      <div className="mini-row">
        {chars.map(([n, src, g]) => (
          <div key={n} className="mini ui-in">
            <Img src={src} />
            <b>{n}</b>
            <span>{g}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* 4 ─ Trend breakdown */
export function ScreenBreakdown() {
  const pet = usePet()
  return (
    <div className="scr scr--break">
      <StatusBar />
      <div className="scr__head ui-in">
        <h3>
          {pet.name}’s
          <br />
          Day
        </h3>
        <span className="scr__x">×</span>
      </div>
      <p className="scr__sub ui-in">How {pet.name} spent today, tracked by PetPal.</p>
      <div className="blobs">
        <Flower className="blob blob--y ui-in" petals={10} color="#ffd400">
          <b>
            <span data-count="63">0</span>%
          </b>
        </Flower>
        <Heart className="blob blob--r ui-in" />
        <b className="blob__lbl blob__lbl--r ui-in">
          <span data-count="18">0</span>%
        </b>
        <Flower className="blob blob--k ui-in" petals={7} color="#0b0b0d">
          <b>
            <span data-count="19">0</span>%
          </b>
        </Flower>
      </div>
      <ul className="legend">
        <li className="ui-in">
          <i style={{ background: '#ffd400' }} /> Playing <b>63%</b>
        </li>
        <li className="ui-in">
          <i style={{ background: '#ff2a1f' }} /> Snacks <b>18%</b>
        </li>
        <li className="ui-in">
          <i style={{ background: '#0b0b0d' }} /> Naps <b>19%</b>
        </li>
      </ul>
    </div>
  )
}

/* 5 ─ Popular ideas (functional: vote + generate) */
const A = ['Cardboard', 'Treat', 'Bubble', 'Sock', 'Blanket', 'Sunbeam']
const B = ['castle build', 'hunt', 'chase', 'tug-of-war', 'fort', 'nap race']
export function ScreenIdeas({ snaps }: { snaps: Snaps }) {
  const pet = usePet()
  const [ideas, setIdeas] = useState([
    { t: 'Hide & seek with a snack', v: 248, on: false },
    { t: 'Cardboard box fort', v: 191, on: true },
    { t: 'Belly-rub o’clock', v: 133, on: false },
  ])
  const [fresh, setFresh] = useState(-1)
  const vote = (i: number) =>
    setIdeas((list) => list.map((x, j) => (j === i ? { ...x, on: !x.on, v: x.v + (x.on ? -1 : 1) } : x)))
  const generate = () => {
    const t = `${A[(Math.random() * A.length) | 0]} ${B[(Math.random() * B.length) | 0]}`
    setIdeas((list) => [{ t, v: 1, on: true }, ...list].slice(0, 4))
    setFresh(Date.now())
  }
  return (
    <div className="scr scr--ideas">
      <StatusBar />
      <div className="scr__head ui-in">
        <h3>
          Play
          <br />
          Ideas
        </h3>
        <Img src={snaps.face} className="scr__avatar" />
      </div>
      <ul className="ideas">
        {ideas.map((x, i) => (
          <li key={x.t + (i === 0 ? fresh : '')} className={`ui-in ${i === 0 && fresh > 0 ? 'is-new' : ''}`}>
            <span>{x.t}</span>
            <button className={x.on ? 'on' : ''} onClick={() => vote(i)} aria-label="Upvote">
              ▲ {x.v}
            </button>
          </li>
        ))}
      </ul>
      <button className="gen ui-in" onClick={generate}>
        ✦ New game for {pet.name}
      </button>
    </div>
  )
}
