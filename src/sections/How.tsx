import * as React from "react"
import { Poster } from "@/components/Poster"
import { Cut, Sheet } from "@/components/Sheet"
import { Concept } from "@/components/ui"
import { ROBOT, STEPS } from "@/content"
import { gsap, useMotion } from "@/motion"
import { useView } from "@/view"
import "./how.css"

const NARROW = 637 / 1223 // bot-welcome, width to height
const GRIP = 0.7 // top of the strip, at the height of his palm, as a share of his height above the floor
const LEAN = 3 // degrees he leans back as the roll comes to him
const FIRST = 0.3 // share of the strip that the first step takes, same as the grid in how.css

/**
 * A roll of paper runs across the floor to Naman, laying the three steps down in order, and stops under his hand.
 * On upright screens the roll hangs level instead and the strip runs down beside him.
 */
export function How() {
  const { W, H, m, M } = useView()
  const down = m || H > W
  const root = React.useRef<HTMLDivElement>(null)

  const full = W - 2 * M
  // sizes in px, from the window, like the poster type
  const bot = down ? Math.min(W * 0.94, H * 0.62) : Math.min(H * 0.75, W * 0.5)
  const wide = bot * NARROW
  const right = down ? 0 : W * 0.035
  const tube = Math.min(100, Math.max(56, W * 0.054))
  const end = right + wide - tube * 0.82 // from the right of the window to the near side of the roll, whose top is under his palm
  const long = W - end - tube / 2 // the strip, from the edge of the window to the middle of the roll
  const say = down ? full : W - right - wide * 0.72 - M
  const step = Math.max(18, Math.min(long * 0.0285, bot * GRIP * 0.07))
  const lines = down
    ? [{ t: "You bring the guests.", w: full, c: W * 0.072 }, { t: "We bring", w: full, c: W * 0.15 }, { t: "the robot.", w: full, c: W * 0.15 }]
    : [{ t: "You bring the guests.", w: say * 0.54, c: H * 0.052 }, { t: "We bring the robot.", w: say, c: Math.min(H * 0.122, W * 0.077) }]

  useMotion(root, (q, el) => {
    const st = { trigger: el, start: "top 80%", end: down ? "top 12%" : "top 18%", scrub: 0.5, invalidateOnRefresh: true }
    const go = { ease: "power1.out", scrollTrigger: st }
    const roll = q(".how-tube"), turn = q(".how-turn"), lean = q(".how-lean")
    if (down) {
      const paper = q(".how-paper")[0]
      gsap.fromTo(paper, { y: () => -paper.offsetHeight * 0.86 }, { y: 0, ...go })
      gsap.fromTo(turn, { yPercent: -60 }, { yPercent: 0, ...go })
      gsap.fromTo(roll, { scaleY: 1.35 }, { scaleY: 1, ...go })
      // he sees it down to the floor, straightening up as it lands
      gsap.fromTo(lean, { rotation: 5 }, { rotation: 0, ...go })
      return
    }
    // the first step is out from the start; the other two follow as the roll travels, getting thinner
    const back = long * (1 - FIRST)
    gsap.fromTo(q(".how-strip"), { clipPath: `inset(-80px ${back}px -80px 0px)` }, { clipPath: "inset(-80px 0px -80px 0px)", ...go })
    gsap.fromTo(roll, { x: -back, scaleX: 1.35 }, { x: 0, scaleX: 1, ...go })
    gsap.fromTo(turn, { xPercent: 0 }, { xPercent: 60, ...go })
    gsap.fromTo(lean, { rotation: LEAN }, { rotation: 0, ...go })
  }, [down, W, H])

  return (
    <Sheet as="section" paper="powder" id="how" aria-labelledby="how-h" className={"how " + (down ? "how-down" : "how-across")}>
      <div ref={root} className="how-room" style={{ "--bot": bot + "px", "--wide": wide + "px", "--right": right + "px", "--grip": bot * GRIP + "px", "--step": step + "px", "--tube": down ? undefined : tube + "px", "--end": end + "px" } as React.CSSProperties}>
        <Poster id="how-h" lines={lines} className="how-title" />
        <div className="how-stage">
          <div className="how-strip">
            <ol className="how-paper">
              {STEPS.map((s, i) => <li key={s}><span aria-hidden="true">{i + 1}</span><p>{s}</p></li>)}
            </ol>
          </div>
          <div className="how-tube" aria-hidden="true"><div><i className="how-turn" /></div></div>
          <div className="how-walk">
            <div className="how-lean">
              <Cut name="bot-welcome" sizes={Math.round(wide) + "px"} alt={`${ROBOT}, the humanoid robot, ${down ? "presenting a long strip" : "with one hand on a standing roll"} of paper`} className="how-bot" />
            </div>
          </div>
          {/* the same hand again, under him, only for the shadow it drops on the roll */}
          {!down && (
            <div className="how-walk how-hand" aria-hidden="true">
              <div className="how-lean"><i><Cut name="bot-welcome" sizes={Math.round(wide) + "px"} className="how-bot" /></i></div>
            </div>
          )}
          <Concept />
        </div>
      </div>
    </Sheet>
  )
}
