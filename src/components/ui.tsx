import * as React from "react"
import { IMAGES, type ImageName } from "@/images"
import { announceJump, calm, settled } from "@/motion"

export function Photo({ name, alt, sizes, pos, eager, className }: { name: ImageName; alt: string; sizes: string; pos?: string; eager?: boolean; className?: string }) {
  const m = IMAGES[name]
  return (
    <img
      className={className}
      src={`/images/${name}-${m.s[1]}.webp`}
      srcSet={m.s.map((w) => `/images/${name}-${w}.webp ${w}w`).join(", ")}
      sizes={sizes}
      width={m.w}
      height={m.h}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      style={pos ? { objectPosition: pos } : undefined}
    />
  )
}

/** Marks artwork that shows the idea, not a past event. */
export const Concept = () => <span className="concept">Concept visual</span>

/** Quiet headings in the poster face: they wrap like ordinary text. Classes h2, h3. */
export function Split({ text, as: As = "h2", className = "h2", id }: { text: string; as?: "h2" | "h3" | "p"; className?: string; id?: string }) {
  return <As className={className} id={id}>{text}</As>
}

const go = (el: HTMLElement, id: string, behavior: ScrollBehavior) => {
  // the hero stays put while its paper is covered, so "scroll it into view" can stop a window short of the start
  if (id === "top") window.scrollTo({ top: 0, behavior })
  else el.scrollIntoView({ behavior, block: "start" })
}

/** The heading a section is announced by: where the keyboard goes after a jump */
export const focusHead = (el: Element | null) => {
  const head = el?.querySelector<HTMLElement>("h1,h2")
  if (!head) return
  head.tabIndex = -1
  head.focus({ preventScroll: true })
}

/** A long way to go is covered by one roll of paper in the colour of the place: it climbs the window, the page changes behind it, and it is wound up again. */
async function behindPaper(el: HTMLElement, move: () => void) {
  const sheet = el.matches("[data-sheet],[data-hero]") ? el : el.closest("[data-sheet]") ?? el.querySelector("[data-sheet]") ?? el
  const wipe = document.createElement("div")
  wipe.className = "wipe " + ([...sheet.classList].find((c) => c.startsWith("paper-")) ?? "paper-rani")
  wipe.setAttribute("aria-hidden", "true")
  wipe.innerHTML = '<div class="wipe-paper"></div><div class="roll"><div class="roll-tube"></div></div>'
  document.body.append(wipe)
  const [paper, roll] = wipe.children as unknown as HTMLElement[]
  const h = window.innerHeight, d = roll.offsetHeight
  const run = (from: number, to: number, clip: [string, string], ease: string) => Promise.all([
    paper.animate({ clipPath: clip }, { duration: 460, easing: ease, fill: "forwards" }).finished,
    roll.animate({ transform: [`translateY(${from}px)`, `translateY(${to}px)`] }, { duration: 460, easing: ease, fill: "forwards" }).finished,
  ])
  try {
    await run(h, -d, ["inset(100% 0 0 0)", "inset(0 0 0 0)"], "cubic-bezier(.45,0,.55,1)")
    move()
    await settled()
    await run(h, -d, ["inset(0 0 0 0)", "inset(0 0 100% 0)"], "cubic-bezier(.45,0,.4,1)")
  } finally {
    wipe.remove()
  }
}
let covering = false

/** Goes to a section, moves keyboard focus to its heading and puts it in the address bar. A neighbour is scrolled to; anything further is reached behind paper. */
export function scrollToId(id: string, jump?: boolean) {
  const el = document.getElementById(id)
  if (!el || covering) return
  const still = jump || calm()
  const far = Math.abs(id === "top" ? window.scrollY : el.getBoundingClientRect().top) > window.innerHeight * 1.5
  if (far && !still) {
    covering = true
    announceJump()
    behindPaper(el, () => {
      announceJump()
      go(el, id, "instant")
      focusHead(el)
    }).finally(() => { covering = false })
  } else {
    go(el, id, still ? "instant" : "smooth")
    focusHead(el)
  }
  if (!jump) history.pushState(null, "", id === "top" ? location.pathname + location.search : "#" + id)
}

/** onClick for a link to a section on this page. */
export const goTo = (id: string) => (e: React.MouseEvent) => {
  e.preventDefault()
  scrollToId(id)
}
