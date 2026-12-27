import * as React from "react"
import { PAPER, useNear } from "@/components/GreeterRobot"
import { Poster, type Line } from "@/components/Poster"
import { Cut, Sheet, type Paper } from "@/components/Sheet"
import { Concept } from "@/components/ui"
import { ACTIVITIES, type ActivityId } from "@/components/robot/activities"
import type { createStage } from "@/components/robot/stage"
import { BRAND, ROBOT } from "@/content"
import type { CutName } from "@/cuts"
import { calm, gsap, whenQuiet } from "@/motion"
import { useView } from "@/view"
import "@/components/robot/robot.css"
import "./moves.css"

/* One poster for each activity: its paper, its words, which side Naman takes, how far (in his own units, from his
   middle) the people in it reach to the left and right, and the headroom they need. `low`: the words, or the second of
   two, stand on the floor. `prints`: photographs land beside them. `pic` is the still used if there is no 3D. */
type Side = "left" | "right" | "centre"
type Words = [string, number][]
type Set = { paper: Paper; words: Words; phone: Words; side: Side; from: number; to: number; tall?: number; low?: boolean; prints?: boolean; pic: CutName }
const HANDS_UP = 11.5
const SETS: Record<ActivityId, Set> = {
  welcome: { paper: "emerald", words: [["Welcome", 0.3]], phone: [["Welcome", 0.105]], side: "right", from: -2.9, to: 1.9, low: true, pic: "bot-wave" },
  together: { paper: "rani", words: [["Pose", 0.22], ["together", 0.15]], phone: [["Pose", 0.062], ["together", 0.055]], side: "left", from: -4.6, to: 4.6, tall: HANDS_UP, prints: true, pic: "bot-fold" },
  selfie: { paper: "marigold", words: [["Take a", 0.13], ["selfie", 0.23]], phone: [["Take a", 0.046], ["selfie", 0.07]], side: "right", from: -3.1, to: 5.9, tall: 11.1, prints: true, pic: "bot-wave" },
  photographer: { paper: "powder", words: [["Take", 0.112], ["their", 0.112], ["photo", 0.112]], phone: [["Take their", 0.05], ["photo", 0.066]], side: "left", from: -1.6, to: 8, prints: true, pic: "bot-fold" },
  highfive: { paper: "rani", words: [["High", 0.2], ["five", 0.2]], phone: [["High five", 0.105]], side: "centre", from: -1.9, to: 5.1, low: true, pic: "bot-five" },
  guide: { paper: "cobalt", words: [["Show", 0.26], ["the way", 0.18]], phone: [["Show", 0.11], ["the", 0.07], ["way", 0.07]], side: "left", from: -1.9, to: 4.4, pic: "bot-welcome" },
  dance: { paper: "marigold", words: [["Dance", 0.24]], phone: [["Dance", 0.105]], side: "right", from: -5.4, to: 6, tall: HANDS_UP, low: true, pic: "bot-wave" },
  namaste: { paper: "powder", words: [["Namaste", 0.215]], phone: [["Namaste", 0.1]], side: "left", from: -1.7, to: 4.9, pic: "bot-fold" },
}
const HEADING = `${ROBOT} does more than wave.`
const ASK = "Pick a move."
/** The first paper has guests on it: he has already waved further up the page */
const FIRST: ActivityId = "together"
const line = (id: ActivityId) => ACTIVITIES.find((a) => a.id === id)!.line

/** Something printed on the paper, placed from the top or from the floor */
type Print = { left: number; top?: number; bottom?: number; width: number; lines?: Line[]; say?: boolean; heading?: boolean }

/** Every measurement of the stage, from the size of the window */
function measure({ W, H, m, M }: ReturnType<typeof useView>) {
  const stacked = m || H > W
  const short = m && H < 620 // small phones: everything gives way to the people
  const top = m ? (short ? 62 : 70) : stacked ? Math.max(92, H * 0.095) : Math.max(92, H * 0.115)
  const rack = m ? (short ? 96 : 112) : Math.min(96, Math.max(76, H * 0.1))
  const floor = rack + (m ? (short ? 47 : 50) : H * 0.03)
  const full = W - 2 * M
  /** Where he stands and what is printed around him. */
  const place = (id: ActivityId) => {
    const s = SETS[id], span = s.to - s.from, tall = s.tall ?? 10.95
    const set = (words: Words, w: number): Line[] => words.map(([t, c]) => ({ t, w, c: c * H }))
    const high = (words: Words, gap: number) => words.reduce((n, [, c], i) => n + c * H * (i ? 1 + gap : 1), 0)
    const prints: Print[] = []

    if (stacked) {
      const head = short ? 0 : H * 0.017
      if (head) prints.push({ left: M, top, width: full, heading: true, lines: [m ? { t: HEADING, w: full * 0.72, c: head } : { t: `${HEADING} ${ASK}`, w: full * 0.8, c: head }] })
      const wordsAt = top + (head && head + H * (m ? 0.022 : 0.035))
      const guide = id === "guide" // the first word is over his head, the others start at his fingertips
      const words = guide ? s.phone.slice(0, 1) : s.phone
      prints.push({ left: M, top: wordsAt, width: full, lines: set(words, full) })
      const under = wordsAt + high(words, 0.18) + H * 0.016
      if (guide) {
        const unit = Math.min((H - floor - under) / tall, (W * 0.61) / (span - 0.1))
        const x = M * 0.4 - s.from * unit
        const left = x + s.to * unit + W * 0.012
        const w = W - M - left
        const hand = H - floor - 7.55 * unit
        const rest = s.phone.slice(1)
        prints.push({ left, top: hand, width: w, lines: set(rest, w) })
        prints.push({ left, top: hand + high(rest, 0.18) + H * 0.018, width: w, say: true })
        return { unit, x, prints }
      }
      prints.push({ left: M, top: under, width: full, say: true })
      const size = m ? 16 : 22
      const rows = Math.ceil((line(id).length * size * 0.5) / full)
      const unit = Math.min((H - floor - under - rows * size * 1.25 - H * 0.008) / tall, (W - M) / span)
      // photographs need the room beside their feet
      const x = s.prints ? M * 0.4 - (m ? 8 : 0) - s.from * unit : W / 2 - ((s.from + s.to) / 2) * unit
      return { unit, x, prints }
    }

    const head = H * 0.028
    const unit = Math.min((H - floor - top) / tall, (W * 0.46) / span)
    const x = s.side === "right" ? W - M - s.to * unit : s.side === "left" ? M - s.from * unit : W / 2 - ((s.from + s.to) / 2) * unit
    const w = (s.side === "centre" ? W / 2 - (span / 2) * unit : W - M - span * unit) - M - W * 0.018
    const left = s.side === "left" ? W - M - w : M
    const foot = rack + 74 // clear of the "Concept visual" tag
    const wordsAt = top + head * 2 + H * 0.084
    const headW = Math.min(w, H * 0.62)
    prints.push({ left, top, width: w, heading: true, lines: [{ t: HEADING, w: headW, c: head }, { t: ASK, w: headW * 0.44, c: head }] })
    if (s.side === "centre") {
      prints.push({ left, top: wordsAt, width: w, lines: set(s.words.slice(0, 1), w), say: true })
      prints.push({ left: W - M - w, bottom: foot, width: w, lines: set(s.words.slice(1), w) })
    } else if (s.low) prints.push({ left, bottom: foot, width: w, lines: set(s.words, w), say: true })
    else prints.push({ left, top: wordsAt, width: w, lines: set(s.words, w), say: true })
    return { unit, x, prints }
  }
  return { stacked, rack, floor, place }
}

/** A length of backdrop with everything printed on it, so new paper can fall over old. */
function Backdrop({ id }: { id: ActivityId }) {
  const v = useView()
  const at = measure(v)
  const s = SETS[id]
  return (
    <div className={`mv-paper lit paper-${s.paper}`}>
      {at.place(id).prints.map(({ lines, say, heading, ...where }, i) => (
        <div key={i} className={"mv-print" + (heading ? " mv-head" : "") + (where.bottom ? " is-low" : "")} style={where}>
          {lines && <Poster as="p" lines={lines} gap={heading ? 0.42 : at.stacked ? 0.18 : 0.16} />}
          {say && <p className="mv-say">{line(id)}</p>}
        </div>
      ))}
      <div className={`mv-tag is-${at.stacked ? "stacked" : s.side}`}><Concept /></div>
      {v.m && <p className="mv-ask">{ASK}</p>}
    </div>
  )
}

/** Paper gathers speed as it falls. It leads: guests wait until it has passed their heads (HOLD in stage.ts). */
const DROP = { duration: 1.05, ease: (t: number) => Math.pow(t, 1.6) }

/**
 * Naman's studio. Each activity has its own paper: choose one from the rack and it drops from the ceiling behind him
 * while he walks to his mark and guests join him. Photographs he takes land on the floor. three.js arrives on its own, later.
 */
export function Moves() {
  const v = useView()
  const at = measure(v)
  const latest = React.useRef(at)
  latest.current = at
  const root = React.useRef<HTMLDivElement>(null)
  const host = React.useRef<HTMLDivElement>(null)
  const pile = React.useRef<HTMLDivElement>(null)
  const stage = React.useRef<ReturnType<typeof createStage>>()
  // the papers that are up, oldest first: one, or more while another is still falling
  const [papers, setPapers] = React.useState<{ id: ActivityId; n: number }[]>([{ id: FIRST, n: 0 }])
  const { id, n } = papers[papers.length - 1]
  const showing = React.useRef(id) // a move may be picked before he is built
  showing.current = id
  const [live, setLive] = React.useState<"waiting" | "yes" | "no">("waiting")
  const [paused, setPaused] = React.useState(false)
  const sheet = () => root.current?.closest("[data-sheet]")
  const near = useNear(sheet)

  const pull = React.useCallback((next: ActivityId) => {
    stage.current?.paper(PAPER[SETS[next].paper])
    setPapers((all) => {
      const last = all[all.length - 1]
      if (last.id === next) return all
      return [...(calm() ? [] : all), { id: next, n: last.n + 1 }]
    })
  }, [])

  React.useEffect(() => {
    if (!near) return
    let gone = false
    let cancel = () => {}
    const print = document.createElement("canvas")
    print.width = 480
    print.height = 360
    let shots = 0
    /** Drops the newest photograph on the pile, or sweeps the pile away */
    const onPrint = (shown: boolean) => {
      const prints = [...(pile.current?.children ?? [])] as HTMLElement[]
      if (!shown) {
        shots = 0
        prints.forEach((p) => { p.style.visibility = "hidden" })
        return
      }
      const p = prints[shots % prints.length]
      if (!p) return
      const ctx = p.querySelector("canvas")!.getContext("2d")!
      ctx.drawImage(print, 0, 0)
      // the white border starts inside the picture, so its edge stays smooth at any tilt
      ctx.strokeStyle = "#fff"
      ctx.lineWidth = 14
      ctx.strokeRect(0, 0, print.width, print.height)
      p.style.visibility = "visible"
      p.style.zIndex = String(++shots)
      if (!calm()) p.animate([
        { transform: "translateY(-24%) rotate(-15deg) scale(1.16)", easing: "cubic-bezier(.5,0,.9,.6)" },
        { transform: "translateY(0) rotate(4deg)", offset: 0.55, easing: "ease-out" },
        { transform: "translateY(-6px) rotate(-1.5deg)", offset: 0.78, easing: "ease-in" },
        { transform: "none" },
      ], 460)
    }
    const skip = (e: unknown) => {
      console.warn("3D skipped", e)
      if (!gone) setLive("no")
    }
    import("@/components/robot/stage").then(({ createStage }) => {
      if (gone) return
      const watch = sheet()!.querySelector(".uncover")!
      const must = () => watch.getBoundingClientRect().top < window.innerHeight * 0.4
      // building him takes a moment, so it waits for a pause in the scrolling
      cancel = whenQuiet(() => {
        try {
          stage.current = createStage(host.current!, {
            print, onPrint, watch,
            paper: PAPER[SETS[showing.current].paper],
            first: showing.current,
            onReady: () => setLive("yes"),
            must,
            onActivity: pull,
            // they keep to the first pose until its paper is all the way up
            ready: () => watch.getBoundingClientRect().top <= 1,
            mark: (a, _w, h) => {
              const { unit, x } = latest.current.place(a)
              // where the sheet is not pinned (the same limits as in paper.css), it is an ordinary block with the rack at its own foot
              const hidden = window.innerHeight < 540 || calm() ? 0 : Math.max(0, h - window.innerHeight)
              return { unit, x, feet: latest.current.floor + hidden }
            },
          })
        } catch (e) {
          skip(e)
        }
      }, must)
    }).catch(skip)
    return () => {
      gone = true
      cancel()
      stage.current?.dispose()
      stage.current = undefined
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [near, pull])

  // the new paper falls: its roll runs down the wall ahead of it. What it covers is then taken away
  React.useLayoutEffect(() => {
    if (!n || calm()) return
    const set = root.current!.querySelector(`[data-n="${n}"]`)
    if (!set) return
    const [paper, roll] = set.children as unknown as HTMLElement[]
    const h = root.current!.offsetHeight, d = roll.offsetHeight
    gsap.fromTo(paper, { clipPath: "inset(0% 0% 100% 0%)" }, {
      clipPath: "inset(0% 0% 0% 0%)", ...DROP, clearProps: "clipPath",
      onComplete: () => setPapers((all) => all.filter((p) => p.n >= n)),
    })
    gsap.fromTo(roll, { visibility: "visible", y: -d }, { y: h, ...DROP, onComplete: () => gsap.set(roll, { visibility: "hidden" }) })
    // it grows thinner as it runs out, staying against the edge of its paper and on top of its own shadow
    gsap.fromTo(roll.children[0], { scaleY: 1, transformOrigin: "50% 0%" }, { scaleY: 0.5, ...DROP })
    gsap.fromTo(roll.children[1], { y: 0 }, { y: d * -0.5, ...DROP })
  }, [n])
  React.useEffect(() => {
    const el = root.current!
    return () => gsap.killTweensOf(el.querySelectorAll(".mv-paper,.mv-roll,.mv-roll *"))
  }, [])

  const choose = (next: ActivityId) => {
    setPaused(false)
    if (!stage.current) return pull(next)
    stage.current.pause(false)
    stage.current.play(next)
  }
  const pause = () => {
    stage.current?.pause(!paused)
    setPaused(!paused)
  }

  const now = ACTIVITIES.find((a) => a.id === id)!
  const { unit, x } = at.place(id)
  return (
    <Sheet as="section" paper={SETS[FIRST].paper} pin hold={0.9} id="moves" aria-labelledby="moves-h" className="moves">
      <div className="mv" data-live={live} ref={root} style={{ "--rack": at.rack + "px" } as React.CSSProperties}>
        <h2 className="sr-only" id="moves-h">{HEADING}</h2>
        <div aria-hidden="true">
          {papers.map((p) => (
            <div className="mv-set" key={p.n} data-n={p.n}>
              <Backdrop id={p.id} />
              <div className={`mv-roll paper-${SETS[p.id].paper}`}><div className="roll-tube" /><div className="roll-shade" /></div>
            </div>
          ))}
        </div>

        <div className="mv-stage" ref={host} role="img" aria-label={`3D scene of ${ROBOT}, the humanoid robot. Concept visual. ${now.label}: ${now.line}`}>
          {live !== "yes" && <Cut name={SETS[id].pic} className="mv-still" sizes="30vw" style={{ height: unit * 10.9, left: x, bottom: SETS[id].pic === "bot-welcome" ? at.floor : at.rack }} />}
        </div>
        <div className={`mv-pile is-${at.stacked ? "stacked" : SETS[id].side}`} ref={pile} aria-hidden="true">
          {[0, 1, 2].map((i) => <div key={i} className="mv-shot"><canvas width={480} height={360} /><span>{BRAND}</span></div>)}
        </div>

        <div className="mv-rack" role="group" aria-label={`Choose what ${ROBOT} does`}>
          {ACTIVITIES.map((a) => (
            <button key={a.id} type="button" className={"paper-" + SETS[a.id].paper} aria-pressed={a.id === id} onClick={() => choose(a.id)}>
              <span>{a.label}</span><span className="sr-only">. {a.line}</span>
            </button>
          ))}
        </div>
        {live === "yes" && <button type="button" className="mv-pause" onClick={pause}>{paused ? "Play" : "Pause"}</button>}
      </div>
    </Sheet>
  )
}
