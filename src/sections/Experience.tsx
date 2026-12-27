import * as React from "react"
import { GreeterRobot } from "@/components/GreeterRobot"
import { Poster } from "@/components/Poster"
import { Cut, Roll, Sheet } from "@/components/Sheet"
import { Concept, Photo } from "@/components/ui"
import { ROBOT } from "@/content"
import { calm, gsap, onSeen, useMotion, withRoll } from "@/motion"
import { useView } from "@/view"
import "./experience.css"

/** The three rolls: how wide each is, as a share of the row. Same numbers as the grid in experience.css. */
const WIDE = [0.38, 0.28, 0.34]

/** Naman alone on a very large sheet, showing you his own name. Then three narrow rolls come down over him, each to its own length. */
export function Experience() {
  const { W, H, m, M } = useView()
  const full = W - 2 * M
  const stack = m || H > W // phones, and tablets held upright
  const col = (i: number) => (m ? full : W * WIDE[i] - 2 * M)
  const cap = (phone: number, share: number) => (m ? phone : Math.min(H, W / 1.5) * share)
  const head = stack ? full : W * 0.6 - M
  const short = window.innerHeight < 540 // the same limit as in paper.css
  const live = !stack && !calm()
  const still = <Cut name="bot-welcome" sizes="(max-width: 819px) 62vw, 34vw" alt={`${ROBOT}, a white humanoid robot, stands with one arm held out in welcome`} />
  const trio = React.useRef<HTMLDivElement>(null)
  const bot = React.useRef<HTMLDivElement>(null)

  // he shifts his weight as the paper settles under him
  useMotion(bot, (_q, el) => {
    gsap.timeline({ defaults: { ease: "sine.inOut" }, scrollTrigger: withRoll(el, { end: "top -14%", scrub: 0.7 }) })
      .fromTo(el, { rotation: -5 }, { rotation: 1.6, duration: 0.8 })
      .to(el, { rotation: 0, duration: 0.2 })
  })

  useMotion(trio, (q, el) => {
    // three rolls, three speeds: the further right, the later it starts and the faster it runs (very short windows are not pinned, so there they lie still)
    if (!m && !short) {
      q(".exp-roll").slice(1).forEach((a, i) => gsap.fromTo(a, { y: () => window.innerHeight * (i ? 0.42 : 0.2) }, {
        y: 0, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "top 6%", scrub: true, invalidateOnRefresh: true },
      }))
    }
    // the group steps up from behind the length of paper in front of them
    gsap.fromTo(q(".exp-group"), { yPercent: 26 }, { yPercent: 0, ease: "power1.out", scrollTrigger: { trigger: q(".is-pose")[0], start: "top 80%", end: m ? "top 25%" : "top 12%", scrub: 0.4, invalidateOnRefresh: true } })
    // the prints are tossed on to the pile from beyond the edge of the paper
    const pile = q(".exp-pile")[0], prints = q(".exp-toss")
    gsap.set(prints, { x: () => pile.offsetWidth * 1.5, rotation: 38 })
    return onSeen(pile, () => gsap.to(prints, { x: 0, rotation: 0, duration: 0.75, ease: "power3.out", stagger: 0.2, delay: 0.1 }), 0.25)
  }, [m, short])

  return (
    <Sheet as="section" paper="cobalt" pin hold={1.4} id="experience" aria-labelledby="exp-h" words={`Guests, meet ${ROBOT}.`} className="exp"
      after={
        <div className="exp-trio" ref={trio}>
          <article className="exp-roll is-hello paper-powder">
            <Roll />
            <div className="exp-in">
              <Poster as="h3" lines={[{ t: "Say", w: col(0), c: cap(98, 0.19) }, { t: "hello", w: col(0), c: cap(72, 0.14) }]} />
              <p>{ROBOT} greets your guests as they come in, and they can interact with him.</p>
              <div className="exp-scene"><Photo name="greeting" sizes="(max-width: 819px) 170vw, 74vw" pos="92% 50%" alt={`${ROBOT}, a white humanoid robot, shows a guest in a red sari in through the doors of a hotel`} /><Concept /></div>
            </div>
          </article>
          <article className="exp-roll is-pose paper-rani">
            <Roll />
            <div className="exp-in">
              <div className="exp-group"><Cut name="duo" sizes="(max-width: 819px) 84vw, 27vw" alt={`A guest in a black gown folds her arms to match ${ROBOT}`} /><Concept /></div>
              {/* they stand behind a second, shorter length of paper, and the words are on that */}
              <div className="exp-front paper-white">
                <Roll />
                <Poster as="h3" lines={[{ t: "Strike", w: col(1) * (m ? 1 : 0.86), c: cap(76, 0.12) }, { t: "a pose", w: col(1) * (m ? 1 : 0.86), c: cap(60, 0.085) }]} />
                <p>Guests get in the frame with {ROBOT}, and the photographs are professionally captured.</p>
              </div>
            </div>
          </article>
          <article className="exp-roll is-home paper-emerald">
            <Roll />
            <div className="exp-in">
              <Poster as="h3" lines={[{ t: "Take the", w: col(2), c: cap(44, 0.06) }, { t: "photos", w: col(2), c: cap(66, 0.095) }, { t: "home", w: col(2), c: cap(66, 0.095) }]} />
              <p>Photographs are delivered digitally, with optional branded photo frames and <span className="exp-nb">AI-generated</span> portraits.</p>
              <div className="exp-pile">
                <div className="exp-toss"><div className="exp-print is-a"><Photo name="group" alt="" sizes="(max-width: 819px) 80vw, 24vw" pos="30% 50%" /></div></div>
                <div className="exp-toss"><div className="exp-print is-b"><Photo name="brand" alt="" sizes="(max-width: 819px) 50vw, 16vw" pos="50% 12%" /></div></div>
                <div className="exp-toss"><div className="exp-print is-c"><Photo name="wedding" alt={`Photographs of guests with ${ROBOT}, in white and coloured frames`} sizes="(max-width: 819px) 56vw, 18vw" pos="70% 24%" /><Concept /></div></div>
              </div>
            </div>
          </article>
        </div>
      }>
      <i className="exp-floor" aria-hidden="true" />
      <div className="exp-bot" ref={bot}>
        {/* the first time you meet him he is live, in 3D. On upright screens, with reduced motion or without WebGL he is a picture. */}
        {live
          ? <GreeterRobot on="cobalt" className="exp-live">{still}</GreeterRobot>
          : still}
      </div>
      <Poster id="exp-h" className="exp-type" gap={0.21} lines={[{ t: "Guests, meet", w: head, c: H * (stack ? 0.062 : 0.1) }, { t: `${ROBOT}.`, w: head, c: H * (stack ? 0.115 : 0.225) }]} />
      <p className="exp-say">Imagine walking into a party and being welcomed by {ROBOT}, a humanoid robot. You say hello, pose together and go home with the photographs.</p>
      <Concept />
    </Sheet>
  )
}
