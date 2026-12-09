const GLYPHS = '!<>-_\\/[]{}—=+*^?#ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
/** Decode-style text reveal. Returns a cancel function. */
export function scramble(el: HTMLElement, text = el.dataset.text || el.textContent || '', duration = 1.1) {
  el.dataset.text = text
  const start = performance.now()
  let raf = 0
  const tick = (now: number) => {
    const p = Math.min(1, (now - start) / (duration * 1000))
    let out = ''
    for (let i = 0; i < text.length; i++) {
      const reveal = i / text.length
      if (text[i] === ' ' || text[i] === '\n') out += text[i]
      else if (p > reveal * 0.85 + 0.15) out += text[i]
      else if (p > reveal * 0.85) out += GLYPHS[(Math.random() * GLYPHS.length) | 0]
      else out += ' '
    }
    el.textContent = out
    if (p < 1) raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)
  return () => cancelAnimationFrame(raf)
}
