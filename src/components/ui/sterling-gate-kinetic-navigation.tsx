import * as React from "react"
import { flushSync } from "react-dom"
import gsap from "gsap"
import { CustomEase } from "gsap/CustomEase"
import { Cut, type Paper } from "@/components/Sheet"
import { CAP, squeeze } from "@/components/Poster"
import { Concept } from "@/components/ui"
import type { CutName } from "@/cuts"
import { useView } from "@/view"

gsap.registerPlugin(CustomEase)
const EASE = CustomEase.create("kinetic", "0.65, 0.01, 0.05, 0.99")

type Item = { id: string; label: string }
type Props = {
  brand: string
  items: Item[]
  /** id of the section on screen */
  active: string
  /** how the bar behaves over the page: see header.css */
  state: "top" | "away" | "strip"
  /** a link used with the menu closed: scrolls there */
  onNavigate: (id: string) => void
  /** an item picked while the papers cover the window: goes there at once and resolves when the section is set */
  onJump: (id: string) => Promise<void>
}

/** Who stands on which paper for each menu item. The item's own strip is cut from the same paper. */
const CAST: Record<string, { paper: Paper; cut: CutName; sizes: string; from: number }> = {
  "experience": { paper: "cobalt", cut: "bot-wave", sizes: "(orientation: landscape) 42vw, 60vw", from: 50 },
  "photo-booth": { paper: "marigold", cut: "couple", sizes: "(orientation: landscape) 46vw, 100vw", from: 30 },
  "greeting": { paper: "emerald", cut: "bot-welcome", sizes: "(orientation: landscape) 30vw, 40vw", from: 60 },
  "moves": { paper: "white", cut: "bot-five", sizes: "(orientation: landscape) 34vw, 50vw", from: 60 },
  "occasions": { paper: "rani", cut: "party", sizes: "(orientation: landscape) 60vw, 110vw", from: 25 },
  "how": { paper: "oxblood", cut: "bot-fold", sizes: "(orientation: landscape) 30vw, 50vw", from: 60 },
}
const cast = (id: string) => CAST[id] ?? CAST.experience

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** Site header with a full-window menu: three papers pulled across, then a small stage where each item has its own backdrop and pose. */
export function KineticNavigation({ brand, items, active, state, onNavigate, onJump }: Props) {
  const root = React.useRef<HTMLDivElement>(null)
  const toggle = React.useRef<HTMLButtonElement>(null)
  const shown = React.useRef(false)
  const [open, setOpen] = React.useState(false)
  const [leaving, setLeaving] = React.useState(false) // an item was picked: the chips go up as the papers come off
  const busy = React.useRef(false)
  const [near, setNear] = React.useState(false) // about to open: fetch the cast
  const here = Math.max(0, items.findIndex((n) => n.id === active))
  const [sel, setSel] = React.useState(0)
  const laid = React.useRef<{ i: number; z: number; tl?: gsap.core.Timeline }>({ i: 0, z: 1 })
  const intent = React.useRef(0)

  const { W, H, M } = useView()
  const tall = W < 820 || H >= W // the stage sits under the list instead of beside it: same test as header.css
  const row = (tall ? H * 0.62 - 84 : H * 0.95 - 96) / items.length
  const fit = { w: (tall ? W : W * 0.57) - M * 2, c: H <= 540 && !(H >= W) ? 48 : row * (tall ? 0.6 : 0.58) } // a phone on its side scrolls the list

  /* Styles are only reverted on unmount, so closing can animate from wherever opening got to. */
  React.useLayoutEffect(() => {
    const ctx = gsap.context(() => {}, root)
    return () => {
      ctx.revert()
      shown.current = false
    }
  }, [])

  React.useLayoutEffect(() => {
    if (!open && !shown.current) return
    shown.current = true
    const q = gsap.utils.selector(root)
    const tl = gsap.timeline({ defaults: { ease: EASE, duration: 0.7 } })
    if (open) {
      tl.set(q(".kn"), { display: "block" })
        .set(q(".kn-panel"), { xPercent: 0 })
        .set(q(".kn-wound"), { autoAlpha: 1 })
        .to(q(".kn-swap > span"), { yPercent: -100, stagger: 0.1 }, 0)
        .to(q(".kn-plus"), { rotate: 315 }, 0)
        .fromTo(q(".kn-overlay"), { autoAlpha: 0 }, { autoAlpha: 1 }, 0)
        .fromTo(q(".kn-layer"), { x: () => window.innerWidth + 90 }, { x: 0, stagger: 0.13, duration: 0.8 }, 0)
        // each roll thins as its paper comes off it
        .fromTo(q(".kn-wound"), { scaleX: 1 }, { scaleX: 0.4, stagger: 0.13, duration: 0.8, ease: "none" }, 0)
        .fromTo(q(".kn-link"), { x: () => window.innerWidth * 0.35 }, { x: 0, stagger: 0.045, duration: 0.7, ease: "power3.out" }, 0.55)
        .fromTo(q(".kn-sheet.is-on .kn-step"), { xPercent: 60 }, { xPercent: 0, duration: 0.8, ease: "back.out(1.2)" }, 0.65)
        .set(q(".kn-wound"), { autoAlpha: 0 }, 1.1)
    } else {
      tl.set(q(".kn-top .kn-wound"), { autoAlpha: 1 })
        .to(q(".kn-overlay"), { autoAlpha: 0 }, 0)
        .to(q(".kn-panel"), { xPercent: 108 }, 0)
        .set(q(".kn"), { display: "none" })
        .call(() => setLeaving(false))
      // the label only rolls back if the button stays to be read
      if (leaving) tl.set(q(".kn-swap > span"), { yPercent: 0 }).set(q(".kn-plus"), { rotate: 0 })
      else tl.to(q(".kn-swap > span"), { yPercent: 0 }, 0).to(q(".kn-plus"), { rotate: 0 }, 0)
    }
    if (reduced()) tl.progress(1)
    return () => { tl.kill() }
    // leaving is set before open changes; its own reset must not restart anything
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  /* A new item: its backdrop drops from the top over the last one and the subject steps in from the side. */
  React.useLayoutEffect(() => {
    if (laid.current.i === sel) return
    laid.current.i = sel
    laid.current.tl?.progress(1)
    const sheet = root.current!.querySelectorAll<HTMLElement>(".kn-sheet")[sel]
    const part = (c: string) => sheet.querySelector<HTMLElement>(c)
    sheet.style.zIndex = String(++laid.current.z)
    const tl = gsap.timeline({ defaults: { duration: 0.6, ease: EASE } })
      .fromTo(part(".kn-paper"), { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)" }, 0)
      .fromTo(part(".kn-drop"), { y: 0, scaleY: 1, autoAlpha: 1 }, { y: () => sheet.offsetHeight, scaleY: 0.45 }, 0)
      .set(part(".kn-drop"), { autoAlpha: 0 })
      .fromTo(part(".kn-step"), { xPercent: cast(items[sel].id).from }, { xPercent: 0, duration: 0.7, ease: "back.out(1.3)" }, 0.12)
    laid.current.tl = tl
    if (reduced() || !open) tl.progress(1)
  }, [sel, open, items])

  /* While open: the page behind is inert and does not scroll, and Escape closes. A layout effect, so the page can take focus as soon as the menu lets go. */
  React.useLayoutEffect(() => {
    if (!open) return
    const behind = [...root.current!.parentElement!.children].filter((el) => el !== root.current)
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close()
    behind.forEach((el) => el.toggleAttribute("inert", true))
    document.documentElement.toggleAttribute("data-modal", true)
    window.addEventListener("keydown", onKey)
    return () => {
      behind.forEach((el) => el.removeAttribute("inert"))
      document.documentElement.removeAttribute("data-modal")
      window.removeEventListener("keydown", onKey)
    }
  }, [open])

  const close = () => {
    if (busy.current) return
    setOpen(false)
    toggle.current?.focus({ preventScroll: true })
  }

  const pick = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    if (open) void leave(id)
    else requestAnimationFrame(() => onNavigate(id))
  }

  /* The page changes behind the papers, then they come off a backdrop that is already hanging. */
  const leave = async (id: string) => {
    if (busy.current) return
    busy.current = true
    setLeaving(id !== "top") // the chips answer the click at once
    try {
      await onJump(id)
    } finally {
      busy.current = false
      flushSync(() => setOpen(false))
      document.getElementById(id)?.querySelector<HTMLElement>("h1,h2")?.focus({ preventScroll: true })
    }
  }

  const toggleMenu = () => {
    if (busy.current) return
    if (!open) setSel(here)
    setLeaving(false)
    setOpen(!open)
  }

  /* A short wait, so crossing the list on the way to an item does not drop every backdrop. */
  const show = (i: number, wait = 0) => {
    window.clearTimeout(intent.current)
    if (wait) intent.current = window.setTimeout(() => setSel(i), wait)
    else setSel(i)
  }
  React.useEffect(() => () => window.clearTimeout(intent.current), [])

  return (
    <div ref={root}>
      <header className="nav" data-state={leaving ? "leaving" : open ? "open" : state} data-on={open || leaving ? cast(items[sel].id).paper : undefined}>
        <div className="nav-in">
          <a className="brand" href="#top" onClick={pick("top")}>{brand}</a>
          <a className="nav-cta" href="#contact" onClick={pick("contact")}>Enquire</a>
          <button ref={toggle} className="kn-toggle" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="site-menu"
            onPointerEnter={() => setNear(true)} onFocus={() => setNear(true)} onClick={toggleMenu}>
            <span className="kn-swap" aria-hidden="true"><span>Menu</span><span>Close</span></span>
            <svg className="kn-plus" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0v16M0 8h16" stroke="currentColor" strokeWidth="1.8" /></svg>
          </button>
        </div>
      </header>

      <div className="kn" id="site-menu">
        <div className="kn-overlay" />
        <div className="kn-panel">
          <div className="kn-layer paper-cobalt"><i className="kn-wound" /></div>
          <div className="kn-layer paper-emerald"><i className="kn-wound" /></div>
          <div className="kn-layer kn-top paper-powder">
            <i className="kn-wound" />
            <nav className="kn-nav" aria-label="Main">
              <ul className="kn-list">
                {items.map((n, i) => {
                  const { size, stretch, indent } = squeeze(n.label, fit.w, fit.c)
                  const type = { fontSize: size, fontStretch: stretch + "%", marginLeft: -indent + "em", height: size * CAP }
                  return (
                    <li key={n.id}>
                      <a className={`kn-link paper-${cast(n.id).paper}${sel === i ? " is-on" : ""}`} href={"#" + n.id} aria-current={active === n.id ? "location" : undefined}
                        onClick={pick(n.id)} onFocus={() => show(i)} onPointerDown={() => show(i)} onPointerEnter={(e) => e.pointerType === "mouse" && show(i, 70)}>
                        <span className="kn-word" style={type}>{n.label}</span>
                        <span className="kn-strip" aria-hidden="true"><span className="kn-word" style={type}>{n.label}</span></span>
                      </a>
                    </li>
                  )
                })}
              </ul>
            </nav>
            <div className="kn-stage" aria-hidden="true">
              {items.map((n, i) => {
                const c = cast(n.id)
                return (
                  <div key={n.id} className={`kn-sheet paper-${c.paper}${sel === i ? " is-on" : ""}`} data-first={i ? undefined : ""}>
                    <div className="kn-paper lit">
                      <div className="kn-step"><Cut name={c.cut} sizes={c.sizes} eager={near || open} className={"kn-" + c.cut} /></div>
                      <Concept />
                    </div>
                    <div className="roll-tube kn-drop"><b /></div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
