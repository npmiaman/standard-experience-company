import * as React from "react"
import { Cut, type Paper } from "@/components/Sheet"
import { Poster, type Line } from "@/components/Poster"
import { Concept, goTo } from "@/components/ui"
import { HERO_SAY, ROBOT } from "@/content"
import { calm, gsap, useMotion } from "@/motion"
import { useView } from "@/view"

const PAPERS: Paper[] = ["rani", "emerald", "oxblood"]

/** A guest and the robot high-five. Press the button and they do it again, on a new sheet of paper. */
export function Hero() {
  const root = React.useRef<HTMLElement>(null)
  const busy = React.useRef(false)
  const [n, setN] = React.useState(0)

  const clap = React.useCallback((first?: boolean) => {
    const q = gsap.utils.selector(root)
    return gsap.timeline()
      .to(q(".five-guest"), { xPercent: -5, rotation: -2.5, duration: first ? 0 : 0.32, ease: "power2.out" }, 0)
      .to(q(".five-bot"), { xPercent: 6, rotation: 3, duration: first ? 0 : 0.32, ease: "power2.out" }, 0)
      .to(q(".five-guest,.five-bot"), { xPercent: 0, rotation: 0, duration: 0.26, ease: "power4.in" }, first ? 0.5 : 0.36)
      .addLabel("hit")
      .fromTo(q(".clap path"), { scaleY: 0, opacity: 1 }, { scaleY: 1, duration: 0.16, ease: "power3.out" }, "hit")
      .to(q(".clap path"), { opacity: 0, duration: 0.3 }, "hit+=.32")
      .fromTo(q(".five"), { y: 0 }, { y: -10, duration: 0.09, yoyo: true, repeat: 1, ease: "power2.out" }, "hit")
  }, [])

  useMotion(root, () => void clap(true))

  /* next paper: uncovered from the floor up, behind the two of them */
  const again = () => {
    if (busy.current) return
    if (calm()) return setN(n + 1)
    busy.current = true
    const q = gsap.utils.selector(root)
    const h = root.current!.offsetHeight
    const tl = clap()
    tl.set(q(".hero-next"), { visibility: "visible" }, "hit")
      .fromTo(q(".hero-next .hero-sheet"), { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.05, ease: "power2.inOut" }, "hit+=.04")
      .fromTo(q(".hero-next .roll"), { y: h }, { y: 0, duration: 1.05, ease: "power2.inOut" }, "hit+=.04")
      .fromTo(q(".hero-next .roll-tube"), { scaleY: 1 }, { scaleY: 0.4, duration: 1.05, ease: "power1.in" }, "hit+=.04")
      .add(() => {
        setN((x) => x + 1)
        busy.current = false
      })
  }
  React.useLayoutEffect(() => {
    gsap.set(root.current!.querySelector(".hero-next"), { visibility: "hidden" })
  }, [n])

  const { W, H, m, M } = useView()
  const tall = !m && H > W // tablets held upright
  const pair = tall ? W * 0.62 : Math.min(H * 0.66, W * 0.52)
  const left = W - M - pair * 1.016 - W * 0.012
  const lines: Line[] = m
    ? [
        { t: "Invite", w: W - 2 * M, c: H * 0.115 },
        { t: `${ROBOT}.`, w: W - 2 * M, c: H * 0.1 },
      ]
    : tall ? [
        { t: "Invite", w: W - 2 * M, c: H * 0.2 },
        { t: `${ROBOT}.`, w: W - 2 * M, c: H * 0.17 },
      ]
    : [
        { t: "Invite", w: W - 2 * M, c: H * 0.235 },
        { t: `${ROBOT}.`, w: left, c: H * 0.18 },
      ]
  const now = PAPERS[n % 3], next = PAPERS[(n + 1) % 3]

  return (
    <div className="hero-track">
      <section className={`hero paper-${now}`} id="top" ref={root} data-hero>
        <div className="hero-sheet"><Poster as="h1" lines={lines} className="hero-type" /></div>
        <div className={`hero-next paper-${next}`} aria-hidden="true">
          <div className="hero-sheet"><Poster as="p" lines={lines} className="hero-type" /></div>
          <div className="roll"><div className="roll-tube" /><div className="roll-shade" /></div>
        </div>

        <div className="five" style={m ? undefined : { height: pair }}>
          <Cut name="five-guest" className="five-guest" eager sizes="(max-width: 819px) 92vw, 52vw" alt={`A guest in a silver gown high-fives ${ROBOT}, a white humanoid robot`} />
          <Cut name="five-bot" className="five-bot" eager sizes="(max-width: 819px) 92vw, 52vw" />
          <svg className="clap" viewBox="-50 -50 100 100" aria-hidden="true">
            {[-70, -35, 0, 35, 70].map((a) => <g key={a} transform={`rotate(${a})`}><path d="M-1.6 -26h3.2l1.6 -20h-6.4z" /></g>)}
          </svg>
          <button className="dab" onClick={again}>High<br />five!</button>
          <Concept />
        </div>

        <div className="hero-copy" style={m ? undefined : { width: tall ? left - 8 : Math.min(left * 0.8, 500, W * 0.355 - M) }}>
          <p>{HERO_SAY}</p>
          <div className="row">
            <a className="btn" href="#contact" onClick={goTo("contact")}>Tell us about your event</a>
            <a className="btn btn-plain" href="#experience" onClick={goTo("experience")}>See what {ROBOT} does</a>
          </div>
        </div>
      </section>
    </div>
  )
}
