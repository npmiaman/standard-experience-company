import * as React from "react"
import { Poster } from "@/components/Poster"
import { Cut, Sheet } from "@/components/Sheet"
import { Concept, goTo } from "@/components/ui"
import { ROBOT } from "@/content"
import { flash, gsap, useMotion, withRoll } from "@/motion"
import { useView } from "@/view"
import "./finale.css"

const CAST = 1600 / 871 // the group cut-out, width to height

/** The group shot. Everyone who came stands behind one length of paper with his name printed on it. */
export function Finale() {
  const root = React.useRef<HTMLDivElement>(null)
  const { W, H, m, M } = useView()
  const full = W - 2 * M
  const tall = !m && H > W * 0.95 // tablets held upright
  const stack = m || tall

  const top = m ? Math.max(76, H * 0.105) : Math.max(92, H * 0.115)
  const banner = m ? Math.max(272, H * 0.41) : tall ? H * 0.36 : Math.max(262, H * 0.365)
  const copy = Math.min(430, Math.max(300, W * 0.29))
  const cap = Math.min(H * (H < 640 ? 0.08 : 0.095), 88)
  const ask = m
    ? [{ t: "Shall we", w: full, c: cap }, { t: "bring", w: full, c: cap }]
    : tall ? [{ t: "Shall we", w: full, c: H * 0.105 }, { t: "bring", w: full, c: H * 0.105 }]
      : [{ t: "Shall we bring", w: full, c: H * 0.19 }]
  const name = { t: ROBOT + "?", w: stack ? full : full - copy - W * 0.035, c: m ? Math.min(H * 0.11, 104) : H * (tall ? 0.14 : 0.2) }

  // the cast fills the space between the question and the banner, tucked behind both edges a little,
  // and reaches the floor, since the banner is not there yet when they are first seen
  const under = top + ask.reduce((s, l, i) => s + l.c * (i ? 1.16 : 1), 0)
  const tuck = m ? -6 : H * 0.028 // on phones the heads stay clear of the letters
  const seen = H - banner - under + tuck
  const fit = Math.min(W, (seen / 0.5) * CAST)
  const cast = stack ? W * 1.25 : Math.max(fit, Math.min(fit * 1.06, (H - under + tuck) * CAST))

  // the picture is fetched while the page is idle, or a few windows early, so nobody arrives to an empty studio
  const [near, setNear] = React.useState(false)
  React.useEffect(() => {
    const go = () => setNear(true)
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && go(), { rootMargin: "300% 0px" })
    io.observe(root.current!.closest("[data-sheet]")!)
    let t = 0
    const idle = () => { t = window.setTimeout(go, 1500) }
    if (document.readyState === "complete") idle()
    else window.addEventListener("load", idle, { once: true })
    return () => {
      io.disconnect()
      window.clearTimeout(t)
      window.removeEventListener("load", idle)
    }
  }, [])

  useMotion(root, (q, el) => {
    const sheet = el.closest("[data-sheet]")!
    const light = q(".flash")[0]
    const shot = gsap.timeline({ paused: true })
      .to(q(".fin-lean"), { scaleY: 0.985, scaleX: 1.008, duration: 0.14, ease: "power2.in" })
      .add(() => { flash(light, 0.28) })
      .to(q(".fin-lean"), { scaleY: 1, scaleX: 1, duration: 0.6, ease: "back.out(2.4)" })

    // the picture is taken once, when the banner has landed, everyone is there and somebody is looking
    let live = true, taken = false
    const onView = () => { const r = sheet.getBoundingClientRect(); return r.top < 2 && r.bottom > window.innerHeight * 0.8 }
    const take = () => {
      if (taken || !onView()) return
      const img = q(".fin-cast img")[0] as HTMLImageElement
      img.decode().then(() => {
        if (!live || taken || !onView()) return
        taken = true
        shot.play()
      }, () => {})
    }

    // the question and the cast come first; the answer is then drawn across and lands as the sheet does
    const pull = gsap.timeline({ defaults: { ease: "power1.in", duration: 1 }, onComplete: take, scrollTrigger: withRoll(el, stack ? { start: "top 88%", end: "top 40%" } : { start: "top 55%", end: "top top" }) })
    const banner = q(".fin-banner")[0], name = q(".fin-type>span:last-of-type")
    const off = () => -window.innerWidth * 1.12
    if (stack) {
      // upright windows: they stand on the banner's edge, so it lifts them into place, name and all, before the question is read
      pull.fromTo([banner, q(".fin-copy"), q(".fin-cast"), name].flat(), { y: () => banner.offsetHeight }, { y: 0 }, 0)
    } else {
      pull.fromTo([banner, q(".fin-copy"), name].flat(), { x: off }, { x: 0 }, 0)
      gsap.fromTo(q(".fin-cast"), { yPercent: 9, scale: 0.94 }, { yPercent: 0, scale: 1, ease: "power1.out", scrollTrigger: withRoll(el, { end: "top 4%" }) })
    }
    return () => { live = false }
  }, [stack])

  return (
    <Sheet as="section" paper="rani" pin hold={0.45} words={`Shall we bring ${ROBOT}?`} aria-labelledby="fin-h" className={"fin " + (m ? "fin-m" : tall ? "fin-tall" : "fin-wide")}>
      <div className="fin-stage" ref={root} style={{ "--fin-b": banner + "px", "--fin-copy": copy + "px", "--fin-c": name.c + "px" } as React.CSSProperties}>
        <Poster id="fin-h" className="at-top fin-type" lines={[...ask, name]} />
        <div className="fin-cast" style={{ width: cast, top: under - tuck, [stack ? "left" : "right"]: -1 }}>
          <div className="fin-lean"><Cut name="group" eager={near} sizes={Math.round(cast) + "px"} alt={`Four laughing guests in wedding finery gather round ${ROBOT}, a white humanoid robot, who raises a hand`} /></div>
        </div>
        <div className="fin-banner paper-marigold"><i /><Concept /></div>
        <div className="fin-copy paper-marigold">
          <p>He'll greet your guests and pose with them in the photo booth. Let us know what you're planning.</p>
          <a className="btn" href="#contact" onClick={goTo("contact")}>Enquire about {ROBOT}</a>
        </div>
        <div className="flash" />
      </div>
    </Sheet>
  )
}
