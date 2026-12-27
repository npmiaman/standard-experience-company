import * as React from "react"
import { Poster, squeeze } from "@/components/Poster"
import { Sheet } from "@/components/Sheet"
import { Concept, Photo } from "@/components/ui"
import { ROBOT } from "@/content"
import { gsap, useMotion, withRoll } from "@/motion"
import { useView } from "@/view"
import "./frames.css"

const KINDS = {
  wedding: { tab: "Wedding", label: "Names on the frame", empty: "Your names", hint: "Type your names", image: "wedding", pos: "30% 22%" },
  corporate: { tab: "Corporate", label: "Event or company name", empty: "Your event", hint: "Type a name", image: "corporate", pos: "50% 14%" },
} as const
type Kind = keyof typeof KINDS
const ORDER = Object.keys(KINDS) as Kind[]
const FINISHES = ["Ivory", "Black", "Silver"] as const
type Finish = (typeof FINISHES)[number]

/** The name, set as a poster line across the mount. Other scripts and accents are fitted by their real ink instead: no wider than `w`, no taller than `h`. */
function FrameName({ text, w, c, h }: { text: string; w: number; c: number; h: number }) {
  const ref = React.useRef<HTMLSpanElement>(null)
  const { size, stretch } = squeeze(text, w, c)
  React.useLayoutEffect(() => {
    const el = ref.current!
    const fit = () => {
      const pen = document.createElement("canvas").getContext("2d")!, { fontFamily } = getComputedStyle(el)
      pen.font = `900 ${size}px ${fontFamily}`
      const m = pen.measureText(text.toUpperCase()), up = m.actualBoundingBoxAscent, down = m.actualBoundingBoxDescent
      el.style.scale = String(Math.min(1, w / el.offsetWidth, h / (up + down)))
      // the middle of the ink, not of the line, goes to the middle of the mount
      el.style.translate = `0 ${((up - down) - (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent)) / 2 * Number(el.style.scale)}px`
    }
    el.style.scale = el.style.translate = el.style.lineHeight = el.style.margin = ""
    if (/^[\w ,.?!:&'’-]*$/.test(text)) return
    el.style.lineHeight = "normal"
    el.style.margin = "0"
    fit()
    let live = true
    document.fonts?.ready.then(() => live && fit())
    return () => { live = false }
  }, [text, w, c, h, size])
  return <p className="poster frames-name"><span ref={ref} style={{ fontSize: size, fontStretch: stretch + "%" }}>{text}</span></p>
}

/** How a new finish arrives: wiped across the old one, the same but once the print is at the back, or already there. */
type How = "wipe" | "late" | "now"
function Mount({ finish, how, children }: { finish: Finish; how: How; children: React.ReactNode }) {
  const seen = React.useRef<[Finish, Finish]>([finish, finish])
  if (seen.current[0] !== finish) seen.current = [finish, seen.current[0]]
  return (
    <>
      {[seen.current[1], finish].map((f, i) => (
        <div key={i ? f : "under"} className={"frames-mount" + (i ? " frames-wipe" : "")} data-finish={f} data-how={how}><i className="frames-mat" />{children}</div>
      ))}
    </>
  )
}

/** The quiet table after the show: pick the occasion and finish, type a name, and it is set on the print. */
export function Frames() {
  const { W, H, m, M } = useView()
  const root = React.useRef<HTMLDivElement>(null)
  const [kind, setKind] = React.useState<Kind>("wedding")
  // the print underneath always has a different finish, so the two never merge. The one coming up wears the chosen finish before it is uncovered
  const [fin, setFin] = React.useState<{ front: Finish; back: Finish; turned: boolean }>({ front: "Ivory", back: "Black", turned: false })
  const pickKind = (x: Kind) => { setKind(x); setFin((f) => ({ ...f, turned: true })) }
  const pickFinish = (x: Finish) => setFin((f) => ({ front: x, back: f.back === x ? f.front : f.back, turned: false }))
  const [name, setName] = React.useState("")
  const k = KINDS[kind]
  const words = name.trim().replace(/\s+/g, " ")

  // the print's width: everything on it is a share of this. On phones it is small enough to stay in view above the slip
  const w = Math.round(m ? Math.min(W - 2 * M - 40, 360, (H * 0.375) / 1.04) : H > W ? Math.min(W * 0.42, (H * 0.8) / 1.25) : Math.min(W * 0.44, H * 0.67))
  // the writing width of the slip, and the name in the size that fits it
  const gap = m ? 0 : Math.round(Math.min(90, Math.max(40, W * 0.05)))
  const cw = Math.round(m || H > W ? W - 2 * M : W - 2 * M - gap - w * 1.12) // the headline's column, out to the page margin
  const sw = Math.round(m ? Math.min(W - 2 * M - 36, 440) : H > W ? W - 2 * M - gap - w * 1.12 - 32 : cw)
  const big = m ? 1 : Math.min(1.45, Math.max(1, sw / 600)) // the slip is written larger where there is room
  const pen = squeeze(name || k.hint, sw * 0.96, (m ? 25 : 33) * big)

  // it slides across the table as the paper is laid
  useMotion(root, (q, el) => {
    gsap.fromTo(q("[data-print]"), { xPercent: -26, rotation: -9 }, { xPercent: 0, rotation: 0, ease: "power2.out", scrollTrigger: withRoll(el, { end: "top 8%" }) })
  })

  // changing the occasion: the top print is slid off to the left, away from the slip, and tucked underneath, uncovering the other
  const shown = React.useRef(kind)
  useMotion(root, (q) => {
    if (shown.current === kind) return
    shown.current = kind
    const next = q(`[data-card=${kind}]`), last = q(`[data-card]:not([data-card=${kind}])`)
    gsap.timeline()
      .set(last, { zIndex: 2 }).set(next, { zIndex: 1 })
      .to(last, { xPercent: -16, yPercent: 7, rotation: -10, duration: 0.36, ease: "power2.inOut" }, 0)
      .to(next, { xPercent: 4, rotation: 2, duration: 0.36, ease: "power2.inOut" }, 0)
      .set(next, { zIndex: 3 })
      .to(last, { xPercent: 0, yPercent: 0, rotation: 0, duration: 0.5, ease: "power3.out" }, 0.4)
      .to(next, { xPercent: 0, rotation: 0, duration: 0.5, ease: "back.out(1.6)" }, 0.4)
  }, [kind])

  return (
    <Sheet paper="powder">
      <div className="frames" ref={root} style={{ "--w": w + "px", "--gap": gap + "px", "--sw": sw + "px", "--big": big } as React.CSSProperties}>
        <div className="frames-head">
          <Poster as="h3" lines={m
            ? [{ t: "Put your", w: cw, c: 58 }, { t: "name on it.", w: cw, c: 58 }]
            : [{ t: "Put your", w: cw, c: H * (H > W ? 0.075 : 0.14) }, { t: "name on it.", w: cw, c: H * (H > W ? 0.075 : 0.14) }]} />
          <p className="lede">Add a photo frame customised for your wedding or corporate event. It's optional. Type a name to see how it looks.</p>
        </div>

        <div className="frames-print" data-print>
          {ORDER.map((x) => {
            const on = x === kind, text = words || KINDS[x].empty
            return (
              <div key={x} className="frames-card" data-card={x} data-on={on || undefined} aria-hidden={!on || undefined}
                role="img" aria-label={`Sample framed photograph of guests with ${ROBOT}. ${on ? fin.front : fin.back} frame, reading: ${text}`}>
                <div className="frames-pose">
                  <Mount finish={on ? fin.front : fin.back} how={!fin.turned ? "wipe" : on ? "now" : "late"}><FrameName text={text} w={w * 0.905} c={w * 0.12} h={w * 0.15} /></Mount>
                  <div className="frames-art">
                    <Photo name={KINDS[x].image} pos={KINDS[x].pos} alt="" sizes="(max-width: 819px) 90vw, 42vw" />
                    <Concept />
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="frames-slip" data-narrow={m || sw < 440 || undefined}>
          <div className="frames-paper">
            <div className="frames-line">
              <label htmlFor="frame-name">{k.label}</label>
              <input id="frame-name" value={name} maxLength={28} placeholder={k.hint} autoComplete="off" spellCheck={false} enterKeyHint="done"
                style={{ fontSize: pen.size, fontStretch: Math.min(78, pen.stretch) + "%" }}
                onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
            </div>
            <fieldset className="frames-finish">
              <legend>Finish</legend>
              <div className="frames-opts">
                {FINISHES.map((x) => (
                  <label key={x}>
                    <input type="radio" name="frame-finish" checked={fin.front === x} onChange={() => pickFinish(x)} />
                    <i className="frames-corner" data-finish={x}><Photo name={k.image} alt="" sizes="100px" pos="50% 0" /></i>
                    <span>{x}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="frames-kind">
              <legend>Occasion</legend>
              <div className="frames-opts">
                {ORDER.map((x) => (
                  <label key={x}><input type="radio" name="frame-kind" checked={kind === x} onChange={() => pickKind(x)} /><span>{KINDS[x].tab}</span></label>
                ))}
              </div>
            </fieldset>
          </div>
        </div>
      </div>
    </Sheet>
  )
}
