/** Splits text into per-character spans for GSAP. Words keep their spacing. */
export function Chars({ text, className = '' }: { text: string; className?: string }) {
  return (
    <span className={`chars ${className}`} aria-label={text}>
      {[...text].map((c, i) => (
        <span key={i} className="ch" aria-hidden="true" style={c === ' ' ? { width: '0.22em' } : undefined}>
          {c === ' ' ? ' ' : c}
        </span>
      ))}
    </span>
  )
}
