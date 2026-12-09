/** Scalloped flower / cloud shapes from the brand kit. */
export function Flower({ petals = 8, color = '#111', className = '', style, children }: { petals?: number; color?: string; className?: string; style?: React.CSSProperties; children?: React.ReactNode }) {
  const pts: string[] = []
  const R = 38
  const r = 14
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2
    pts.push(`<circle cx="${50 + Math.cos(a) * R * 0.78}" cy="${50 + Math.sin(a) * R * 0.78}" r="${r + 60 / petals}" />`)
  }
  return (
    <div className={`flower ${className}`} style={style}>
      <svg viewBox="0 0 100 100" aria-hidden="true" fill={color} dangerouslySetInnerHTML={{ __html: `<circle cx="50" cy="50" r="${R * 0.82}"/>${pts.join('')}` }} />
      {children && <div className="flower__in">{children}</div>}
    </div>
  )
}

export function Heart({ color = '#ff2a1f', className = '', style }: { color?: string; className?: string; style?: React.CSSProperties }) {
  return (
    <svg className={className} style={style} viewBox="0 0 100 92" aria-hidden="true">
      <path fill={color} d="M50 90 C20 66 2 50 2 28 C2 12 14 2 28 2 C38 2 46 8 50 16 C54 8 62 2 72 2 C86 2 98 12 98 28 C98 50 80 66 50 90Z" />
    </svg>
  )
}

export function Star({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      <path fill="currentColor" d="M50 0 L56 38 L94 22 L64 50 L94 78 L56 62 L50 100 L44 62 L6 78 L36 50 L6 22 L44 38Z" />
    </svg>
  )
}
