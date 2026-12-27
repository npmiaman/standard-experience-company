import * as React from "react"

/** W, H: the window. M: the page margin in px, same as --m in CSS. m: phone layout. */
export type View = { W: number; H: number; m: boolean; M: number }

const read = (): View => {
  const W = document.documentElement.clientWidth
  // while a phone is still laying the page out it can report a window zoomed out to more than the screen: undo that
  const zoom = window.innerWidth > W + 24 ? W / window.innerWidth : 1
  return { W, H: Math.max(Math.round(window.innerHeight * zoom), 540), m: W < 820, M: Math.max(16, W * 0.028) }
}
let view = read()
const subs = new Set<() => void>()
const on = () => {
  const n = read()
  // a phone's address bar sliding away does not count as a resize
  if (n.W === view.W && (n.H === view.H || (n.W < 820 && Math.abs(n.H - view.H) < 130))) return
  view = n
  subs.forEach((f) => f())
}
const subscribe = (f: () => void) => {
  if (!subs.size) {
    window.addEventListener("resize", on)
    window.addEventListener("load", on)
  }
  subs.add(f)
  on()
  return () => {
    subs.delete(f)
    if (subs.size) return
    window.removeEventListener("resize", on)
    window.removeEventListener("load", on)
  }
}

/** The size poster type is set for. Every section calls this itself. */
export const useView = () => React.useSyncExternalStore(subscribe, () => view)
