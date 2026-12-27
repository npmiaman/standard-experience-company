import * as React from "react"
import { Poster } from "@/components/Poster"
import { Cut, Sheet, type Paper } from "@/components/Sheet"
import { Concept } from "@/components/ui"
import { OCCASIONS } from "@/content"
import type { CutName } from "@/cuts"
import { gsap, useMotion } from "@/motion"
import { useView } from "@/view"
import "./occasions.css"

/* The four papers, in the order of OCCASIONS. share: width in the row. from: where its roll starts, as a share of the strip. ends: how far up the window (%)
   the row is when its roll comes to rest. lines: the title broken for the poster face, with the cap height each line
   has on a strip whose text is `fit` px wide. Everything scales from there. */
type Strip = { paper: Paper; cut: CutName; phone?: CutName; share: number; from: number; ends: number; fit: number; lines: [string, number][] }
const STRIPS: Strip[] = [
  { paper: "rani", cut: "occasions-group", share: 1.68, from: 0.3, ends: 60, fit: 388, lines: [["Weddings", 92]] },
  { paper: "powder", cut: "tie", phone: "friends", share: 1.14, from: 0.52, ends: 44, fit: 276, lines: [["Corporate", 47], ["events", 47]] },
  { paper: "cobalt", cut: "bot-five", share: 1, from: 0.4, ends: 52, fit: 304, lines: [["Brand", 47], ["activations", 44]] },
  { paper: "marigold", cut: "bot-fold", share: 1.06, from: 0.6, ends: 36, fit: 262, lines: [["Product", 35], ["launches and", 33], ["exhibitions", 35]] },
]
const TOTAL = STRIPS.reduce((n, s) => n + s.share, 0)

/** Four papers hung at four heights, each with its own party on it. The wedding paper is the longest and hangs beside the headline. Every strip is one link into the form. */
export function Occasions({ onPick }: { onPick: (type: string) => void }) {
  const { W, H, m, M } = useView()
  const full = W - 2 * M
  const root = React.useRef<HTMLDivElement>(null)
  const mode = m ? "bands" : W < 1200 || H > W ? "quad" : "row"
  const first = W * STRIPS[0].share / TOTAL // the wedding paper; in a row the headline starts where its neighbour's words do
  const cap = Math.min(H * 0.094, W * 0.058)
  const pad = m ? M : Math.min(36, Math.max(20, W * 0.0225))

  // colour comes back one roll at a time: each climbs its own strip and comes to rest under the headline
  useMotion(root, (q, el) => {
    q(".occ-strip").forEach((a, i) => {
      const from = mode === "row" ? STRIPS[i].from : 0.45
      const st = {
        trigger: mode === "row" ? el : a, start: "top bottom", scrub: 0.4, invalidateOnRefresh: true,
        end: `top ${mode === "row" ? STRIPS[i].ends : mode === "quad" ? 58 - (i % 2) * 14 : 66}%`,
      }
      gsap.fromTo(a.querySelector(".occ-paper"), { clipPath: `inset(${from * 100}% 0 0 0)` }, { clipPath: "inset(0% 0 0 0)", ease: "none", scrollTrigger: st })
      gsap.fromTo(a.querySelector(".occ-roll"), { y: () => a.offsetHeight * from, scaleY: 2.1 }, { y: 0, scaleY: 1, ease: "none", scrollTrigger: st })
      // the counter Naman stands behind comes up last
      const front = a.querySelector(".is-behind .occ-say")
      if (front && mode !== "bands") gsap.fromTo(front, { yPercent: 38 }, { yPercent: 0, ease: "none", scrollTrigger: st })
    })
  }, [mode])

  return (
    <Sheet as="section" paper="white" id="occasions" aria-labelledby="occ-h" className={"occ occ-in-" + mode} style={{ "--first": first + pad + "px", "--cap": cap + "px" } as React.CSSProperties}>
      <div className="occ-head">
        <Poster id="occ-h" lines={mode === "row"
          ? [{ t: "What’s the occasion?", w: W - first - pad - M, c: cap }]
          : [{ t: "What’s the", w: full, c: m ? 46 : W * 0.085 }, { t: "occasion?", w: full, c: m ? 46 : W * 0.085 }]} />
      </div>
      <div className={"occ-row is-" + mode} ref={root}>
        {OCCASIONS.map((o, i) => {
          const s = STRIPS[i]
          const w = m ? W : mode === "quad" ? W * (i % 3 ? 10 : 12) / 22 : W * s.share / TOTAL
          const text = m ? (i ? W * 0.55 - M : full) : w - 2 * pad
          const k = Math.min(text / s.fit, mode === "row" ? (H / 900) * 1.05 : 9)
          const pic = <Cut name={m && s.phone ? s.phone : s.cut} alt={o.alt} sizes={m ? "130vw" : mode === "quad" ? "80vw" : "46vw"} />
          const behind = !m && s.cut === "bot-five"     // the words are on a second length of paper, in front of him
          return (
            <a key={o.type} href="#contact" onClick={(e) => { e.preventDefault(); onPick(o.type) }}
              className={"occ-strip paper-" + s.paper + (behind ? " is-behind" : "")}
              style={{ "--w": w + "px", "--text": text + "px", "--pad": pad + "px" } as React.CSSProperties}>
              <div className="occ-paper lit">
                <div className="occ-say">
                  {behind && <div className="occ-front" aria-hidden="true"><div className="roll-tube" /><div className="roll-shade" /></div>}
                  <Poster as="h3" gap={0.18} lines={s.lines.map(([t, c]) => ({ t, w: text, c: c * k }))} />
                  <div className="occ-copy">
                    <p>{o.text.replace(/ (\S+)$/, "\u00a0$1")}</p>
                    <span className="occ-cta">{o.cta}{o.more && <span className="occ-more">{o.more}</span>}</span>
                  </div>
                </div>
                <div className={"occ-art is-" + s.cut}>{pic}</div>
                <Concept />
              </div>
              <div className="occ-roll" aria-hidden="true"><div className="roll-tube" /><div className="roll-shade" /></div>
            </a>
          )
        })}
      </div>
    </Sheet>
  )
}
