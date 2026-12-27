import * as React from "react"
import { Poster } from "@/components/Poster"
import { Cut, Sheet } from "@/components/Sheet"
import { Concept, goTo } from "@/components/ui"
import { BRAND, DISCLOSURE, NAV, ROBOT, WHATSAPP_NUMBER } from "@/content"
import { gsap, onSeen, useMotion } from "@/motion"
import { useView } from "@/view"
import "./footer.css"

/** The last sheet. He waves goodbye from behind the company's name. */
export function Footer() {
  const root = React.useRef<HTMLDivElement>(null)
  const { W, H, m, M } = useView()
  const full = W - 2 * M
  const tall = !m && H > W
  const first = m ? full * 0.195 : H * (tall ? 0.15 : 0.25) // capitals of the first word, which he stands behind

  useMotion(root, (q, el) => {
    gsap.fromTo(q(".foot-rise"), { yPercent: 34 }, { yPercent: 0, ease: "power1.out", scrollTrigger: { trigger: el, start: "top 80%", end: "bottom bottom", scrub: 0.5, invalidateOnRefresh: true } })
    return onSeen(q(".foot-seen")[0], () => {
      gsap.timeline({ delay: 0.25, defaults: { ease: "sine.inOut" } })
        .to(q(".foot-sway"), { rotation: -3.2, duration: 0.34 })
        .to(q(".foot-sway"), { rotation: 2.4, duration: 0.42, repeat: 3, yoyo: true })
        .to(q(".foot-sway"), { rotation: 0, duration: 0.5 })
    })
  })

  return (
    <Sheet as="footer" paper="oxblood" words={BRAND} className="foot">
      <div className="foot-stage" ref={root}>
        <div className="foot-row">
          <div className="foot-bye">
            <p className="h3">See you at the party.</p>
            <p className="foot-line">A humanoid robot photo booth and guest greeter, for hire.</p>
          </div>
          <nav aria-label="Footer">
            {NAV.map((n) => <a key={n.id} href={"#" + n.id} onClick={goTo(n.id)}>{n.label}</a>)}
          </nav>
          <nav aria-label="Contact links">
            <a href="#contact" onClick={goTo("contact")}>Enquire</a>
            {WHATSAPP_NUMBER && <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer">WhatsApp</a>}
          </nav>
          <div className="foot-legal">
            <p>{DISCLOSURE}</p>
            <p>© {new Date().getFullYear()} {BRAND}</p>
          </div>
        </div>
        <i className="foot-seen" aria-hidden="true" />
        <div className="foot-end" style={{ "--foot-c": first + "px" } as React.CSSProperties}>
          <div className="foot-bot">
            <div className="foot-rise"><div className="foot-sway"><Cut name="bot-wave" sizes="(max-width: 819px) 56vw, 30vw" alt={`${ROBOT}, a white humanoid robot, waves goodbye`} /></div></div>
          </div>
          <Concept />
          <Poster as="p" hidden className="foot-mark" gap={m ? 0.18 : 0.1} lines={m
            ? BRAND.split(" ").map((t, i) => ({ t, w: full, c: i ? full * (i > 1 ? 0.145 : 0.13) : first }))
            : [{ t: "Standard", w: full, c: first }, { t: "Experience Company", w: full, c: H * (tall ? 0.08 : 0.145) }]} />
        </div>
      </div>
    </Sheet>
  )
}
