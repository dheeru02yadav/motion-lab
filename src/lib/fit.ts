/** Fit every [data-fit] element's text to its parent width (optionally * data-fit factor). */
export function fitAll(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>('[data-fit]').forEach((el) => {
    const parent = el.parentElement!
    const k = parseFloat(el.dataset.fit || '1') || 1
    el.style.fontSize = '100px'
    const w = el.scrollWidth
    const target = parent.clientWidth * k
    if (w > 0) el.style.fontSize = `${(100 * target) / w}px`
  })
}
