import * as React from "react"
import { CAP, Poster, squeeze, type Line } from "@/components/Poster"
import { Cut, Sheet } from "@/components/Sheet"
import { Concept, Photo } from "@/components/ui"
import { ROBOT } from "@/content"
import type { ImageName } from "@/images"
import { calm, flash, gsap, onArrive, useMotion, withRoll } from "@/motion"
import { useView } from "@/view"
import "./booth.css"

/** How far down a stack of poster lines reaches, in px */
const depth = (lines: Line[], gap = 0.16) => lines.reduce((n, l, i) => n + squeeze(l.t, l.w, l.c).size * CAP + (i ? l.c * gap : 0), 0)

/** The photographs on the wine paper, in the order they fall. x, y, w: shares of the pile's own size. r: the angle it lands at. */
const PILE: { name: ImageName; pos: string; ratio: number; w: number; x: number; y: number; r: number }[] = [
  { name: "couple", pos: "78% 50%", ratio: 1, w: 0.52, x: 0.02, y: 0.01, r: -11 },
  { name: "pose", pos: "50% 0%", ratio: 0.84, w: 0.43, x: 0.47, y: 0, r: 8 },
  { name: "friends", pos: "100% 50%", ratio: 0.9, w: 0.46, x: 0.53, y: 0.36, r: 15 },
  { name: "hero", pos: "66% 40%", ratio: 1.42, w: 0.7, x: 0.05, y: 0.385, r: -4 },
]

/** The four poses: file, full size, and where the head is, as a share of the width. Lifted from the same photos as src/cuts.ts,
    with the last of the old backdrop taken out from under the arms. */
const LINEUP = [["bot-wave", 573, 1241, 0.5], ["bot-fold", 534, 1235, 0.51], ["bot-five", 640, 1132, 0.58], ["bot-welcome", 637, 1223, 0.38]] as const
/** The figures end at the shin, so they stand this far below the window: a step or a lean never shows the cut. */
const SINK = 24
/** Windows of scroll it takes to pull the wine paper across */
const PULL = 0.7

/** Five poses, five papers. Each point is set as a poster around whoever is standing on it. */
export function Booth() {
  const { W, H, m, M } = useView()
  const full = W - 2 * M
  const up = m || H > W // phones and upright tablets: words above, picture below
  const top = m ? Math.max(76, H * 0.105) : Math.max(92, H * 0.115) // --top
  const root = React.useRef<HTMLElement>(null)
  const px = (n: number) => Math.round(n) + "px"

  // 1: the trio stands inside the sentence
  const one: Line[] = up
    ? [{ t: "The photo booth", w: full, c: H * 0.08 }, { t: "that poses", w: full, c: H * 0.085 }, { t: "with you.", w: full, c: H * 0.1 }]
    : [{ t: "The photo booth", w: full, c: H * 0.185 }]
  const under = top + depth(one)
  const trioH = up ? Math.min(H - under - H * 0.022 - (m ? 68 : 84), W * 1.1) : Math.min(H - under - H * 0.022, W * 0.46)
  const trioW = trioH * (1564 / 1284)
  const side = (full - trioW * 0.93) / 2 - W * 0.012

  // 2: Naman is there before anyone. The column of type is what the guests leave
  const stepIn: Line[] = [{ t: "Your guests", w: full, c: H * 0.08 }, { t: "step in", w: full, c: H * 0.105 }, { t: "beside", w: full, c: H * 0.075 }, { t: `${ROBOT}.`, w: full, c: H * 0.085 }]
  const lineH = up ? Math.min(W * 0.86, H * 0.5) : Math.min(H * 0.8, W * 0.48)
  const lineW = lineH * (1600 / 1207)
  const col = up ? full : W - lineW - M - W * 0.003
  // on upright screens the letters take whatever height is left above their heads
  const spare = up ? Math.max(1, Math.min(1.5, (H - top - lineH * 0.985) / depth(stepIn))) : 1

  // 3
  const tall = H * 0.09 + Math.max(0, H - W * 1.97) * 0.2 // a long phone gives its spare height to the words
  const three: Line[] = up
    ? [{ t: `${ROBOT} has`, w: full, c: H * 0.07 }, { t: "his poses", w: full, c: tall }, { t: "ready.", w: full, c: tall }]
    : [{ t: `${ROBOT} has his`, w: full, c: Math.min(H * 0.13, W * 0.085) }, { t: "poses ready.", w: full, c: Math.min(H * 0.155, W * 0.1) }]
  const noted = top + depth(three) + H * 0.024 // the small line under them
  const said = noted + (m ? 24 : 30)
  const rowH = Math.min(H - said - H * 0.012, W * 0.42) + SINK
  // Upright windows have no room for four abreast: two reach outwards over clear paper and a third folds its arms in front of them.
  const back = Math.min(H - said - 46 + SINK, W * 1.14), front = Math.min(back * 1.05, W * 1.2), low = Math.min((back - SINK) * 0.62, front * 0.72)
  const marks: Record<string, React.CSSProperties> = up ? {
    "bot-five": { height: back, left: 0, bottom: -SINK },
    "bot-welcome": { height: back * 1.1, right: 0, bottom: -SINK - back * 0.1 },
    "bot-fold": { height: front, left: W * 0.5 - front * 0.22, bottom: low - front },
  } : {}

  // unpinned, the next roll lies over the foot of each sheet for good, with the label above it (the same limits as in paper.css)
  const rests = calm() || window.innerHeight < 540
  // 4: on upright screens the pictures are on top this time, and the words at the foot
  const fourW = up ? full : W * 0.36
  const four: Line[] = up
    ? [{ t: "The moment,", w: full, c: H * 0.07 }, { t: "professionally", w: full, c: H * 0.07 }, { t: "photographed.", w: full, c: H * 0.07 }]
    : [{ t: "The moment,", w: fourW, c: H * 0.115 }, { t: "professionally", w: fourW, c: H * 0.09 }, { t: "photographed.", w: fourW, c: H * 0.09 }]
  // room under the first line for its comma
  const fourH = depth(four, 0.3), fourFoot = Math.max(H * (up ? 0.085 : 0.14), rests ? Math.min(96, Math.max(52, H * 0.095)) + 50 : 0)
  const pile = up ? Math.min(W * 0.9, (H - fourFoot - fourH - Math.max(64, H * 0.07)) / 0.94) : Math.min(W * 0.56, H * 0.9)

  // 5
  const phoneH = m ? Math.min(H * 0.62, W * 1.3) : up ? H * 0.62 : Math.min(H * 0.76, W * 0.47)
  const five: Line[] = [{ t: "Guests", w: W * 0.25, c: H * 0.13 }, { t: "receive", w: W * 0.25, c: H * 0.24 }]
  // the sentence runs straight across the phone, which keeps clear paper on both sides at its final tilt
  const line = H * 0.86
  const wide = phoneH * (0.5 * Math.cos(Math.PI / 45) + Math.sin(Math.PI / 45)), air = W * 0.024
  const got = full - W * 0.25 - wide - air * 2
  const rest: Line[] = [{ t: "their", w: got * 0.5, c: H * 0.08 }, { t: "photographs", w: got, c: Math.min(H * 0.095, W * 0.056) }, { t: "digitally.", w: got, c: H * 0.21 }]

  useMotion(root, (q) => {
    const at = (s: string) => q(`[data-b="${s}"]`)[0]

    // 1. The words are one sentence until the trio comes up through the middle and shoulders them apart.
    const trio = at("trio")
    gsap.fromTo(trio, { y: () => trio.offsetHeight * 0.5 }, { y: 0, ease: "power2.out", scrollTrigger: withRoll(trio, { start: "top 62%", end: "top 2%" }) })
    if (!up) q("[data-aside]").forEach((w, i) =>
      gsap.fromTo(w, { x: () => (i ? -1 : 1) * trio.offsetWidth * 0.36 }, { x: 0, ease: "power2.out", scrollTrigger: withRoll(trio, { start: "top 62%", end: "top 2%" }) }))

    // 2. She steps out from behind him, then the other two come in from the edge of the paper, and the type is squeezed to make room.
    const words = at("words"), box = at("guests")
    const room = () => (up ? 0 : box.offsetWidth * 0.2)
    gsap.timeline({ defaults: { ease: "power2.inOut", duration: 1 }, scrollTrigger: withRoll(box, { start: "top 62%", end: "top 6%", scrub: 0.35 }) })
      .fromTo(at("them"), { x: () => box.offsetWidth * 0.52 }, { x: 0 }, 0)
      .fromTo(at("her"), { x: () => box.offsetWidth * 0.26 }, { x: 0 }, 0.55)
      .fromTo(words, { scaleX: () => (col + room()) / col }, { scaleX: 1 }, 0.55)

    // 3. The four arrive in a queue, a head apart, and walk to their marks. Whoever has furthest to go leaves first.
    // In an upright window two step in from the sides they reach towards, and the third comes up between them.
    const row = at("lineup"), bots = [...row.children] as HTMLElement[]
    const walk = gsap.timeline({ scrollTrigger: withRoll(row, { start: "top 70%", end: "top 2%" }) })
    bots.forEach((b, i) => {
      const t = up ? i * 0.2 : i === 0 || i === 3 ? 0 : 0.18
      if (up && i === 2) return void walk.fromTo(b, { y: () => low + 20 }, { y: 0, duration: 0.9, ease: "power2.out" }, 0.3)
      const from = up
        ? (i ? 0.3 : -0.3) * W
        : () => row.clientWidth / 2 + (i - 1.5) * rowH * 0.27 - b.offsetLeft - b.offsetWidth * LINEUP[i][3]
      walk.fromTo(b, { x: from }, { x: 0, duration: 1, ease: "power1.inOut" }, t)
      walk.to(b, { keyframes: { y: [0, -12, 0, -12, 0, -12, 0, -8, 0], rotation: [0, 1.6, 0, -1.6, 0, 1.6, 0, -1, 0], easeEach: "sine.inOut" }, duration: 1 }, t)
    })

    // 4. One flash. Then two more photographs fall on the first two, and what they land on feels it.
    const prints = q("[data-print]"), shutter = at("flash")
    const fall = gsap.timeline({ paused: true })
    prints.slice(2).forEach((p, i) => {
      const r = PILE[i + 2].r, t = 0.25 + i * 0.46
      fall.fromTo(p, { y: -H * 1.25, rotation: r + (i % 2 ? 26 : -26) }, { y: 0, rotation: r + (i % 2 ? -3 : 3), duration: 0.5, ease: "power2.in" }, t)
        .to(p, { rotation: r, duration: 0.4, ease: "back.out(3)" }, t + 0.5)
      prints.slice(0, i + 2).forEach((u, j) => fall.to(u, { keyframes: { rotation: [PILE[j].r, PILE[j].r + (j % 2 ? 0.9 : -0.9), PILE[j].r] }, duration: 0.22 }, t + 0.5))
    })
    gsap.set(prints.slice(2), { y: -H * 1.25 })
    const pictures = shutter.closest("[data-sheet]")!
    const forget = onArrive(pictures, `top -${PULL * 80}%`, () => {
      flash(shutter)
      fall.play(0)
    }, () => fall.pause(0))

    // 5. One picture is on the phone when the paper uncovers it. Two more arrive, and it buzzes in the hand.
    const phone = at("phone"), shots = q("[data-shot] .cut").slice(1)
    gsap.fromTo(phone, { rotation: up ? -13 : -6 }, { rotation: 4, ease: "power1.out", scrollTrigger: withRoll(phone) })
    const buzz = phone.firstElementChild!
    const come = gsap.timeline({ paused: true })
    shots.forEach((s, i) => {
      come.fromTo(s, { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.32, ease: "power3.out" }, i * 0.2)
        .to(buzz, { keyframes: { rotation: [0, 1.3, -1.3, 0.8, -0.8, 0] }, duration: 0.3 }, i * 0.2)
    })
    gsap.set(shots, { clipPath: "inset(0% 0% 100% 0%)" })
    const forget5 = onArrive(phone.closest("[data-sheet]")!, "top 45%", () => come.play(0), () => come.pause(0))
    return () => { forget(); forget5() }
  }, [W, H])

  return (
    <section ref={root} className={"booth" + (up ? " is-up" : "")} id="photo-booth" aria-labelledby="booth-h" style={{ "--bh": H + "px" } as React.CSSProperties}>
      <Sheet paper="marigold" pin hold={0.1} words="The photo booth that poses with you">
        <h2 className="sr-only" id="booth-h">The photo booth that poses with you.</h2>
        <div aria-hidden="true">
          <Poster as="p" className="booth-type" lines={one} />
          {!up && (
            <>
              <div className="booth-aside" data-aside style={{ top: under + H * 0.04 }}><Poster as="p" lines={[{ t: "that", w: side, c: H * 0.11 }, { t: "poses", w: side, c: H * 0.12 }]} /></div>
              <div className="booth-aside is-far" data-aside style={{ top: under + H * 0.04, width: side }}><Poster as="p" lines={[{ t: "with", w: side, c: H * 0.11 }, { t: "you.", w: side, c: H * 0.12 }]} /></div>
            </>
          )}
        </div>
        <div className="booth-trio" data-b="trio" style={{ width: trioW, height: trioH, left: W / 2 - trioW * (up ? 0.48 : 0.5) }}>
          <Cut name="couple" sizes={px(trioW)} alt={`A couple in formal Indian wear laugh with ${ROBOT}, a white humanoid robot, who waves between them`} />
        </div>
        <p className="booth-say" style={up ? { top: under + H * 0.022 } : undefined}>{ROBOT}, a real humanoid robot, is the centrepiece.</p>
        <Concept />
      </Sheet>

      <Sheet paper="powder" pin hold={0.2}>
        <div className="booth-type booth-words" data-b="words">
          <Poster as="p" lines={up
            ? stepIn.map((l) => ({ ...l, c: l.c * spare }))
            : [{ t: "Your guests", w: col, c: H * 0.12 }, { t: "step in", w: col, c: H * 0.21 }, { t: "beside", w: col, c: H * 0.14 }, { t: `${ROBOT}.`, w: col, c: H * 0.17 }]} />
        </div>
        <div className="booth-guests" data-b="guests" role="img" aria-label={`Three guests in black tie fold their arms to match ${ROBOT}'s pose`} style={{ width: lineW, height: lineH, right: up ? Math.min(0, (W - lineW) * 0.55) : 0 }}>
          <div data-b="them"><Cut name="friends-them" sizes={px(lineW)} /></div>
          <div data-b="her"><Cut name="friends-her" sizes={px(lineW)} /></div>
          <Cut name="friends-bot" sizes={px(lineW)} />
        </div>
        <Concept />
      </Sheet>

      <Sheet paper="cobalt" pin hold={0.1 + PULL}>
        <Poster as="p" className="booth-type" lines={three} />
        <p className="booth-note" style={{ top: noted }}>He performs programmed gestures and poses.</p>
        <div className="booth-row" data-b="lineup" role="img" aria-label={`${ROBOT} in ${up ? "three poses: raising a hand for a high five, gesturing a welcome, and arms folded" : "four poses: waving, arms folded, raising a hand for a high five, and gesturing a welcome"}`} style={{ height: up ? back : rowH, bottom: up ? 0 : -SINK }}>
          {(up ? [LINEUP[2], LINEUP[3], LINEUP[1]] : LINEUP).map(([n, w, h]) => (
            <img key={n} className={`cut is-${n}`} src={`/cuts/${n}-${w}.webp`} srcSet={`/cuts/${n}-320.webp 320w, /cuts/${n}-${w}.webp ${w}w`} sizes={px((up ? back : rowH) * 0.62)} style={marks[n]} width={w} height={h} alt="" loading="lazy" decoding="async" draggable={false} />
          ))}
        </div>
        <Concept />
      </Sheet>

      <Sheet paper="oxblood" pin hold={0.35} across={PULL}>
        <div className="booth-four" style={{ width: fourW, bottom: fourFoot }}><Poster as="p" lines={four} gap={0.3} /></div>
        <div className="booth-pile" role="img" aria-label={`A pile of printed photographs: ${ROBOT} with a couple, sharing a high five, with friends in black tie, and with wedding guests under chandeliers`} style={{ width: pile, height: pile * 0.9 }}>
          {PILE.map((p) => (
            <div key={p.name} style={{ left: p.x * 100 + "%", top: p.y * pile, width: p.w * 100 + "%" }}>
              <div className="booth-print" data-print style={{ transform: `rotate(${p.r}deg)`, padding: pile * 0.014 }}>
                <div style={{ aspectRatio: p.ratio }}><Photo name={p.name} pos={p.pos} alt="" sizes={px(p.w * pile * (p.ratio < 1.4 ? 1.78 : 1.25))} /></div>
              </div>
            </div>
          ))}
        </div>
        <Concept />
        <div className="flash" data-b="flash" aria-hidden="true" />
      </Sheet>

      <Sheet paper="emerald" pin hold={0.1}>
        {up ? (
          <Poster as="p" className="booth-type" lines={[{ t: "Guests receive", w: full, c: H * 0.065 }, { t: "their photographs", w: full, c: Math.min(H * 0.048, W * 0.098) }, { t: "digitally.", w: full, c: H * 0.1 }]} />
        ) : (
          <>
            <div className="booth-got" style={{ left: M, top: H * 0.135 }}><Poster as="p" lines={five} /></div>{" "}
            <div className="booth-got" style={{ right: M, top: line - depth(rest, 0.2) }}><Poster as="p" lines={rest} gap={0.2} /></div>
          </>
        )}
        <div className={"booth-phone" + (m ? " is-m" : "")} data-b="phone" style={{ "--ph": phoneH + "px", left: up ? undefined : M + W * 0.25 + air + wide / 2 - phoneH / 4 } as React.CSSProperties}>
          <div className="booth-phone-in">
            <p>Your photographs</p>
            <div className="booth-grid">
              <div className="paper-rani" data-shot><Cut name="couple" sizes="300px" /></div>
              <div className="paper-marigold" data-shot><Cut name="tie" sizes="200px" /></div>
              <div className="paper-powder" data-shot><Cut name="experience-meet" sizes="200px" /></div>
            </div>
          </div>
        </div>
        <Concept />
      </Sheet>
    </section>
  )
}
