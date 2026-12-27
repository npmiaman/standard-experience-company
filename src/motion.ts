import * as React from "react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"

gsap.registerPlugin(ScrollTrigger)
ScrollTrigger.config({ ignoreMobileResize: true })
export { gsap, ScrollTrigger }

export const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

type Query = (selector: string) => HTMLElement[]

/**
 * Motion for one section. `setup` gets a selector scoped to the element, and the element. It never runs with
 * reduced motion, is fully undone on unmount, and if it throws the section simply stays as CSS drew it.
 * May return its own cleanup, for observers and listeners.
 */
export function useMotion(ref: React.RefObject<HTMLElement>, setup: (q: Query, el: HTMLElement) => void | (() => void), deps: React.DependencyList = []) {
  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const mm = gsap.matchMedia()
    let bad = false
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      try {
        return setup(gsap.utils.selector(el) as Query, el) || undefined
      } catch (e) {
        bad = true
        console.warn("motion skipped", e)
      }
    }, el)
    if (bad) mm.revert()
    return () => mm.revert()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}

/** ScrollTrigger settings for something arriving with the sheet it stands on: runs while the roll climbs the window. */
export const withRoll = (el: Element, extra: ScrollTrigger.Vars = {}): ScrollTrigger.Vars =>
  ({ trigger: el.closest("[data-sheet]"), start: "top 85%", end: "top top", scrub: 0.5, invalidateOnRefresh: true, ...extra })

/** Runs `fn` once, the first time any of `el` is on screen. Safe after an anchor jump. Returns a cleanup. */
export function onSeen(el: Element, fn: () => void, threshold = 0) {
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return
    io.disconnect()
    fn()
  }, { threshold })
  io.observe(el)
  return () => io.disconnect()
}

/** A beat on its own clock. `play` runs when `sheet` has passed `start` and is still being looked at a moment later, so nobody who flies past
    spends it. It is wound back by `reset` only once the sheet is out of sight, and plays again next time. */
export function onArrive(sheet: Element, start: string, play: () => void, reset: () => void) {
  let t = 0, played = false
  ScrollTrigger.create({
    trigger: sheet, start, end: "bottom 25%", invalidateOnRefresh: true,
    onToggle: (s) => {
      window.clearTimeout(t)
      if (s.isActive && !played) t = window.setTimeout(() => {
        played = true
        play()
      }, 120)
    },
  })
  ScrollTrigger.create({
    trigger: sheet, start: "top bottom", end: "bottom top",
    onToggle: (s) => {
      if (s.isActive) return
      window.clearTimeout(t)
      played = false
      reset()
    },
  })
  return () => window.clearTimeout(t)
}

/** Heavy work (building a 3D scene) waits for a moment when nobody is scrolling. `must`: true when it cannot wait any longer. Returns a cancel. */
export function whenQuiet(fn: () => void, must: () => boolean = () => false) {
  let moved = performance.now(), t = 0
  const onScroll = () => { moved = performance.now() }
  window.addEventListener("scroll", onScroll, { passive: true })
  const stop = () => {
    window.clearTimeout(t)
    window.removeEventListener("scroll", onScroll)
  }
  const look = () => {
    if (performance.now() - moved < 200 && !must()) return void (t = window.setTimeout(look, 90))
    stop()
    fn()
  }
  t = window.setTimeout(look, 60)
  return stop
}

let last = 0
/** The shutter. One flash on `el` (a .flash layer), at most one in 1.2 seconds on the whole page, none with reduced motion. Returns whether it fired. */
export function flash(el: Element | null, duration = 0.9) {
  const now = performance.now()
  if (!el || calm() || now - last < 1200) return false
  last = now
  gsap.fromTo(el, { opacity: 0.8 }, { opacity: 0, duration, ease: "power2.out", overwrite: true })
  return true
}

const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()))

/** After a jump: lets the section on screen finish arriving, with scrubbed motion caught up and pictures drawn. Waits 250ms at most. */
export async function settled() {
  await frame()
  await frame()
  ScrollTrigger.update()
  for (const t of ScrollTrigger.getAll()) {
    const catchUp = t.getTween() // 0 when nothing is scrubbing
    if (catchUp) catchUp.progress(1)
  }
  const seen = [...document.querySelectorAll<HTMLImageElement>("main img, footer img")].filter((i) => {
    const r = i.getBoundingClientRect()
    return !i.complete && r.width > 0 && r.bottom > 0 && r.top < window.innerHeight
  })
  if (seen.length) await Promise.race([Promise.allSettled(seen.map((i) => i.decode())), new Promise((r) => setTimeout(r, 250))])
  await frame()
}

/** Tells the header that the next scrolling is the page's doing, not the reader's */
export const announceJump = () => window.dispatchEvent(new Event("page-jump"))

/** Keeps the reader's place when the window changes width or the device is turned: every sheet is measured in windows,
    so without this the same scroll position lands on another section. */
function keepPlace(refresh: () => void) {
  type Place = { sheet: HTMLElement | null; share: number; held: boolean; w: number; h: number }
  let at: Place | null = null, t = 0
  const size = () => ({ w: document.documentElement.clientWidth, h: window.innerHeight })
  const same = (a: { w: number; h: number }) => { const n = size(); return a.w === n.w && Math.abs(a.h - n.h) <= 130 }
  const note = () => {
    if (t || (at && !same(at))) return // the window has just changed: this scrolling is the browser's
    const { w, h } = size()
    const sheets = [...document.querySelectorAll<HTMLElement>("[data-sheet]")]
    const sheet = sheets.reverse().find((s) => s.getBoundingClientRect().top <= 2) ?? null
    if (!sheet) return void (at = { sheet, share: window.scrollY / h, held: false, w, h })
    const r = sheet.getBoundingClientRect()
    at = { sheet, share: -r.top / r.height, held: r.bottom >= h - 2, w, h }
  }
  const onResize = () => {
    if (!at) return
    if (!t && same(at)) return
    window.clearTimeout(t)
    t = window.setTimeout(() => {
      refresh()
      const h = window.innerHeight
      let y = at!.share * h
      if (at!.sheet) {
        const r = at!.sheet.getBoundingClientRect(), top = r.top + window.scrollY
        y = top + at!.share * r.height
        if (at!.held) y = Math.max(top, Math.min(y, top + r.height - h)) // it was standing still in front of them: so it is again
      }
      announceJump()
      window.scrollTo({ top: Math.round(y), behavior: "instant" })
      requestAnimationFrame(() => {
        t = 0
        at = null
        note()
      })
    }, 280)
  }
  note()
  window.addEventListener("scroll", note, { passive: true })
  window.addEventListener("resize", onResize)
  return () => {
    window.clearTimeout(t)
    window.removeEventListener("scroll", note)
    window.removeEventListener("resize", onResize)
  }
}

/** App calls this once. Re-measures every trigger after fonts, load and real height changes. */
export function useRefresh(ref: React.RefObject<HTMLElement>) {
  React.useEffect(() => {
    let live = true, t = 0, h = ref.current!.offsetHeight
    const refresh = () => live && ScrollTrigger.refresh()
    const io = new ResizeObserver(() => {
      window.clearTimeout(t)
      t = window.setTimeout(() => {
        const n = ref.current?.offsetHeight ?? h
        if (Math.abs(n - h) < 2) return
        h = n
        refresh()
      }, 150)
    })
    io.observe(ref.current!)
    document.fonts?.ready.then(refresh)
    window.addEventListener("load", refresh)
    const forget = keepPlace(refresh)
    return () => {
      live = false
      forget()
      window.clearTimeout(t)
      io.disconnect()
      window.removeEventListener("load", refresh)
    }
  }, [ref])
}
