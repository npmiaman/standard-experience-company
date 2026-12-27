import * as React from "react"
import { CUTS, type CutName } from "@/cuts"
import { gsap, useMotion } from "@/motion"
import { useView } from "@/view"
import { Poster } from "./Poster"

export type Paper = "rani" | "cobalt" | "marigold" | "powder" | "emerald" | "oxblood" | "white"

/** A subject standing on the paper. */
export function Cut({ name, alt = "", sizes, eager, className = "", style }: { name: CutName; alt?: string; sizes: string; eager?: boolean; className?: string; style?: React.CSSProperties }) {
  const c = CUTS[name]
  const last = c.s[c.s.length - 1]
  return (
    <img
      className={"cut " + className}
      src={`/cuts/${name}-${last}.webp`}
      srcSet={c.s.map((w) => `/cuts/${name}-${w}.webp ${w}w`).join(", ")}
      sizes={sizes}
      width={c.w}
      height={c.h}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      style={style}
    />
  )
}

/* Words printed on the paper, seen wrapped round the roll: the half cylinder facing us is cut into bands,
   each showing its own stretch of the print, foreshortened by its angle. */
const BANDS = 9
const ARC = Math.PI / 2 / BANDS // of the roll's diameter
const REPEAT = 1.35 // distance between two prints of the words, in diameters
const at = (i: number) => (1 + Math.sin((i / BANDS - 0.5) * Math.PI)) / 2

function RollWords({ text }: { text: string }) {
  const { W, H, M } = useView()
  const d = Math.min(96, Math.max(52, H * 0.095))
  const line = [{ t: text, w: W - 2 * M, c: d * 0.7 }]
  return (
    <>
      {Array.from({ length: BANDS }, (_, i) => {
        const h = at(i + 1) - at(i)
        return (
          <div key={i} className="roll-band" style={{ top: at(i) * 100 + "%", height: `calc(${h * 100}% + .6px)` }}>
            <div style={{ transform: `scaleY(${h / ARC})`, transformOrigin: "0 0" }}>
              <div className="roll-ink" data-ink style={{ top: `calc(var(--roll) * ${-i * ARC})` }}>
                {[0, 1, 2].map((k) => <div key={k} style={{ position: "absolute", top: `calc(var(--roll) * ${Math.PI / 4 - 0.35 + k * REPEAT})` }}><Poster as="p" lines={line} /></div>)}
              </div>
            </div>
          </div>
        )
      })}
    </>
  )
}

/** The unrolled end of a sheet: it climbs the wall as you scroll and thins as the paper comes off it. */
export function Roll({ words }: { words?: string }) {
  const root = React.useRef<HTMLDivElement>(null)
  useMotion(root, (q, roll) => {
    const st = { trigger: roll, start: "bottom bottom", end: "bottom top", scrub: true }
    gsap.fromTo(q("[data-tube]"), { scaleY: 1 }, { scaleY: 0.42, ease: "none", scrollTrigger: st })
    gsap.fromTo(q("[data-seam]"), { yPercent: 0 }, { yPercent: -100, ease: "none", scrollTrigger: st })
    const ink = q("[data-ink]")
    if (ink.length) {
      const turn = { v: 0 }, step = (REPEAT / 4) * 100 // .roll-ink is four diameters tall
      const set = gsap.quickSetter(ink, "yPercent")
      gsap.to(turn, { v: 4, ease: "none", scrollTrigger: st, onUpdate: () => set(-(turn.v % 1) * step) })
    }
  }, [words])
  return (
    <div className="roll" data-roll ref={root}>
      <div className="roll-tube" data-tube aria-hidden="true">
        <i data-seam />
        {words && <RollWords text={words} />}
        <b />
      </div>
      <div className="roll-shade" aria-hidden="true" />
    </div>
  )
}

/**
 * One length of backdrop paper. With `pin`, the picture on it stays still while the roll climbs past,
 * so the sheet is truly uncovered rather than slid in. That is done in CSS alone: the sheet clips a fixed layer.
 * hold: how long it stays, in windows, once uncovered. words: printed on the roll.
 * across: windows of scroll in which this sheet is pulled across from the right, over the one before, instead of being rolled up from below.
 * The sheet before it needs that much more `hold`.
 * after: ordinary content that follows the pinned picture on the same sheet.
 */
export function Sheet({ paper, pin, hold = 0.5, across = 0, words, children, after, as: As = "div", className = "", ...rest }: {
  paper: Paper; pin?: boolean; hold?: number; across?: number; words?: string; after?: React.ReactNode; as?: "div" | "section" | "footer"
} & React.HTMLAttributes<HTMLElement>) {
  const root = React.useRef<HTMLElement>(null)
  useMotion(root, (_q, sheet) => {
    if (!across || window.innerHeight < 540) return // the same limit as in paper.css
    const roll = sheet.querySelector(".roll-across")!
    gsap.timeline({ defaults: { ease: "none", duration: 1 }, scrollTrigger: { trigger: sheet, start: "top top", end: () => "+=" + window.innerHeight * across, scrub: true, invalidateOnRefresh: true } })
      .fromTo(sheet.querySelector(".still"), { clipPath: "inset(0% 0% 0% 100%)" }, { clipPath: "inset(0% 0% 0% 0%)" }, 0)
      .fromTo(roll, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.02 }, 0)
      .fromTo(roll, { x: () => window.innerWidth }, { x: () => -roll.clientWidth }, 0)
      .fromTo(roll.firstElementChild, { scaleX: 1 }, { scaleX: 0.45 }, 0)
  }, [across])
  // a fixed picture cannot be scrolled to by the browser, so tabbing into it brings its sheet up
  const show = (e: React.FocusEvent) => {
    const el = e.target as HTMLElement
    if (el.tabIndex < 0 || !el.matches(":focus-visible")) return
    const box = e.currentTarget.getBoundingClientRect()
    if (box.top > 1 || box.bottom < window.innerHeight - 1) window.scrollTo({ top: window.scrollY + box.top + 1, behavior: "auto" })
  }
  return (
    <As ref={root as never} className={`sheet paper-${paper} ${pin ? "is-pinned" : ""} ${across ? "is-across" : ""} ${className}`} data-sheet {...rest} style={across ? { "--across": across, ...rest.style } as React.CSSProperties : rest.style}>
      <Roll words={words} />
      {pin ? (
        <div className="uncover" onFocus={show} style={{ "--hold": hold + across } as React.CSSProperties}><div className="still">{children}</div>{!!across && <div className="roll-across" aria-hidden="true"><i /></div>}</div>
      ) : children}
      {after}
    </As>
  )
}
