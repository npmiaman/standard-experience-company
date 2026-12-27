import * as React from "react"
import { Poster } from "@/components/Poster"
import { Cut, Sheet } from "@/components/Sheet"
import { Concept } from "@/components/ui"
import { GREETING, ROBOT } from "@/content"
import { CUTS, type CutName } from "@/cuts"
import { gsap, useMotion, withRoll } from "@/motion"
import { useView } from "@/view"
import "./greeting.css"

const BOT = 637 / 1223 // width of the cut-out for a height of 1
const BODY = 0.65 // where the robot's body ends and only the outstretched arm goes on
const OPEN = 97 // how far the door stands open, in degrees. Same as the resting angle in greeting.css

/** A door is cut in the marigold paper. Naman stands at the jamb and shows the arriving guests in: everyone on one floor, at one scale,
    since they and he are lifted from the same photograph. */
export function Greeting() {
  const root = React.useRef<HTMLDivElement>(null)
  const { W, H, m, M } = useView()
  const full = W - 2 * M
  const tall = !m && H > W // tablets held upright

  /* From the left: the guests, Naman, his name and duties through the door. The headline is over the guests.
     Phones: two guests meet him in the doorway, and the duties are on the paper laid across the foot of the picture. */
  const bot = m ? Math.min(520, W * 1.12) : tall ? Math.min(H * 0.47, W * 0.66) : Math.min(H * 0.61, W * 0.4)
  const who: CutName = m || tall ? "arrivals-two" : "arrivals"
  const { w: cw, h: ch } = CUTS[who]
  const width = (bot / 1223) * cw // the same scale as his
  const right = m ? 0 : W * (tall ? 0.05 : 0.08) // the paper left standing beyond the door, where the flap folds back
  const botX = m ? W * -0.08 : (tall ? M * 0.2 : M * 0.5) + width - bot * 0.03
  const list = m ? botX + bot * BOT * BODY + 14 : botX + bot * BOT + W * 0.018
  const text = W - right - list - (m ? M : W * (tall ? 0.02 : 0.03))
  const doorX = botX + bot * BOT * 0.42
  const head = m || tall ? full : doorX - M - W * 0.022

  useMotion(root, (q) => {
    const [bot, guests, step, door] = [q(".greet-bot")[0], q(".greet-guests")[0], q(".greet-step")[0], q(".greet-door")[0]]
    const side = m ? 1 : -1 // the edge they come in from
    // the guests walk in as the paper is laid
    const walk = () => withRoll(guests, m ? { trigger: door, start: "top 95%", end: "top 45%" } : {})
    gsap.fromTo(guests, { xPercent: side * 50 }, { xPercent: 0, ease: "none", scrollTrigger: walk() })
    gsap.fromTo(q(".greet-guests img"), { y: 0 }, { y: -9, repeat: 5, yoyo: true, ease: "sine.inOut", scrollTrigger: walk() })
    // once the whole door can be seen it swings open, Naman straightens up and they take their last step: one beat,
    // on its own clock, so a jump from the menu never lands on a door left half open
    const leaf = q(".greet-leaf")[0], cast = gsap.quickSetter(q(".greet-cast"), "scaleX")
    const shade = () => { const a = (Number(gsap.getProperty(leaf, "rotationY")) * Math.PI) / 180; cast(Math.max(0, Math.cos(a)) + 0.2 * Math.sin(a)) }
    gsap.timeline({ onUpdate: shade, defaults: { duration: 0.9, ease: "power2.inOut" }, scrollTrigger: { trigger: m ? door : bot.closest("[data-sheet]"), start: m ? "top 62%" : "top 38%", toggleActions: "play none none reverse" } })
      .fromTo(leaf, { rotationY: 0 }, { rotationY: OPEN }, 0)
      .fromTo(q(".greet-fall"), { scaleX: 0 }, { scaleX: 1, ease: "power2.in" }, 0)
      .fromTo(q(".greet-dim"), { opacity: 0 }, { opacity: 1 }, 0)
      .fromTo(bot, { rotation: -4 }, { rotation: 0, ease: "back.out(1.6)" }, 0)
      .fromTo(step, { xPercent: side * 11 }, { xPercent: 0, ease: "power1.inOut" }, 0)
      .fromTo(step, { y: 0 }, { y: -8, duration: 0.225, repeat: 3, yoyo: true, ease: "sine.inOut" }, 0)
  }, [m])

  const duties = <ul className="greet-list">{GREETING.map((g) => <li key={g}>{g}</li>)}</ul>
  const guests = (
    <div className="greet-guests"><div className="greet-step">
      <Cut name={who} sizes={Math.round(width) + "px"} alt={`${m || tall ? "Two" : "Four"} guests in evening dress arrive, smiling at ${ROBOT}`} />
    </div></div>
  )

  return (
    <Sheet as="section" paper="marigold" id="greeting" aria-labelledby="greet-h" className="greet" words="The first hello" pin={!m} hold={0.8}>
      <div className={"greet-stage" + (tall ? " is-tall" : "")} ref={root} style={{ "--bot": bot + "px", "--bot-x": botX + "px", "--door-x": doorX + "px", "--right": right + "px", "--list": list + "px", "--text": text + "px", "--guests": width + "px", "--guests-h": (width * ch) / cw + "px" } as React.CSSProperties}>
        <Poster id="greet-h" className="greet-h" lines={m
          ? [{ t: "The first", w: full, c: 58 }, { t: "hello comes", w: full, c: 50 }, { t: "from a robot.", w: full, c: 50 }]
          : [{ t: "The first hello", w: head, c: H * (tall ? 0.09 : 0.115) }, { t: "comes from a robot.", w: head, c: H * (tall ? 0.075 : 0.1) }]} />

        <div className="greet-scene">
          <div className="greet-door paper-emerald">
            <div className="greet-hole"><i className="greet-cast" /></div>
            <div className="greet-in">
              <Poster as="h3" className="greet-name" lines={[{ t: ROBOT, w: text, c: m ? 42 : Math.min(H * 0.13, text * 0.3) }]} />
              <p className="greet-who">The humanoid robot at your door</p>
              {!m && duties}
            </div>
            <i className="greet-fall" />
            <div className="greet-leaf" aria-hidden="true"><i className="greet-front"><b className="greet-dim" /></i><i className="greet-back" /></div>
          </div>
          <div className="greet-bot">
            <Cut name="bot-welcome" sizes={Math.round(bot * BOT) + "px"} alt={`${ROBOT}, a white humanoid robot, stands at the door with one arm held out in welcome`} />
          </div>
          {guests}
          <Concept />
        </div>
        {m && duties}
      </div>
    </Sheet>
  )
}
