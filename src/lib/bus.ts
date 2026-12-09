/** Tiny app-wide event bus (preloader → intro, etc). */
export const bus = new EventTarget()
export const emit = (name: string, detail?: unknown) => bus.dispatchEvent(new CustomEvent(name, { detail }))
export const on = (name: string, fn: (e: CustomEvent) => void) => {
  const h = (e: Event) => fn(e as CustomEvent)
  bus.addEventListener(name, h)
  return () => bus.removeEventListener(name, h)
}
export const state = { introDone: false, ready: false }
