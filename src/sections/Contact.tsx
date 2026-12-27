import * as React from "react"
import { checkAll, checkField, FIELDS, rows, type Values } from "@/enquiry"
import { EVENT_TYPES, FORM_ENDPOINT, ROBOT, WHATSAPP_NUMBER } from "@/content"
import { Poster, squeeze } from "@/components/Poster"
import { Cut, Sheet } from "@/components/Sheet"
import { Concept } from "@/components/ui"
import { useView } from "@/view"
import "./contact.css"

const today = () => {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

const check = (name: string, value: string) => checkField(FIELDS.find((f) => f.name === name)!, value, today())

// crypto.randomUUID is missing on plain-http pages, such as a phone on the local network
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2)

const DRAFT = "booth-enquiry"
const readDraft = (): Values => {
  try {
    const d = JSON.parse(sessionStorage.getItem(DRAFT) || "{}") ?? {}
    return Object.fromEntries(FIELDS.filter((f) => typeof d[f.name] === "string").map((f) => [f.name, d[f.name]]))
  } catch {
    return {}
  }
}

type Status = "edit" | "sending" | "sent" | "failed" | "busy"

/** `preset` is the event type of the occasion they clicked. A new object each click, so the same one can be picked twice. */
export function Contact({ preset }: { preset: { type: string } | null }) {
  const [v, setV] = React.useState<Values>(() => readDraft())
  const [err, setErr] = React.useState<Record<string, string>>({})
  const [status, setStatus] = React.useState<Status>("edit")
  const [copied, setCopied] = React.useState(false)
  const id = React.useRef(newId())
  const sending = React.useRef(false)
  const trap = React.useRef<HTMLInputElement>(null)
  const form = React.useRef<HTMLFormElement>(null)
  const done = React.useRef<HTMLDivElement>(null)
  const note = React.useRef<HTMLDivElement>(null)
  const { W, H, m, M } = useView()

  const summary = () => {
    const r = rows(v)
    return "Hello, I'm planning an event and I'm interested in the robot photo booth." + (r.length ? "\n\n" + r.map((x) => x.join(": ")).join("\n") : "")
  }
  const wa = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(summary())}`

  const set = (name: string, value: string) => {
    if (sending.current) return // what is on its way is what we will show as sent
    setV((s) => ({ ...s, [name]: value }))
    if (err[name]) setErr((s) => ({ ...s, [name]: checkNow(name, value) }))
  }

  // a half-typed or impossible date reaches us as an empty value; only the field itself knows
  const badDate = () => !!(form.current?.elements.namedItem("date") as HTMLInputElement | null)?.validity.badInput
  const checkNow = (name: string, value: string) => (name === "date" && badDate() ? "Pick a valid date." : check(name, value))

  const showErrors = (next: Values) => {
    setErr(next)
    const first = FIELDS.find((f) => next[f.name])
    if (first) (form.current?.elements.namedItem(first.name) as HTMLElement | null)?.focus()
    return !!first
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (sending.current || showErrors({ ...checkAll(v, today()), ...(badDate() && { date: "Pick a valid date." }) })) return
    sending.current = true
    setStatus("sending")
    new Image().src = "/cuts/bot-five-640.webp" // so the robot is ready to step in when the answer comes
    try {
      const r = await fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...v, id: id.current, contact_ref: trap.current?.value }),
        signal: AbortSignal.timeout(20000),
      })
      const out = await r.json().catch(() => null)
      if (r.ok && out?.ok === true) {
        id.current = newId()
        setStatus("sent")
      } else if (r.status === 422 && out?.errors) {
        setStatus("edit")
        showErrors(out.errors)
      } else setStatus(r.status === 429 ? "busy" : "failed")
    } catch {
      setStatus("failed")
    } finally {
      sending.current = false
    }
  }

  const again = () => {
    setV({})
    setErr({})
    setStatus("edit")
    requestAnimationFrame(() => document.getElementById("f-name")?.focus())
  }

  React.useEffect(() => {
    // at once, not smoothly: the page has just changed height, and re-measuring it would stop a smooth scroll half way
    if (status === "sent") {
      done.current?.focus({ preventScroll: true })
      done.current?.scrollIntoView({ block: "start" })
    }
    if (status === "failed" || status === "busy") note.current?.scrollIntoView({ block: "nearest" })
  }, [status])

  // Keep what they typed if the page reloads. It stays in this tab only and goes once sent.
  React.useEffect(() => {
    try {
      if (status === "sent") sessionStorage.removeItem(DRAFT)
      else sessionStorage.setItem(DRAFT, JSON.stringify(v))
    } catch { /* storage blocked: the form still works */ }
  }, [v, status])

  React.useEffect(() => {
    if (!preset || sending.current) return
    setStatus((s) => (s === "sent" ? "edit" : s))
    setV((s) => ({ ...s, type: preset.type }))
    setErr((e) => ({ ...e, type: "" }))
  }, [preset])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summary())
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  // Both columns are set by arithmetic, so the poster lines fit them exactly. The same shares are in contact.css.
  const full = W - 2 * M
  const wide = W >= 1024
  const left = wide ? full * 0.35 : m ? full : full * 0.5
  const pad = m ? 16 : 36
  const slip = m ? 12 : 24 // the paper showing round the fields, --slip in contact.css
  const card = (wide ? full * 0.57 : full) - 2 * slip - 2 * pad
  const cap = m ? Math.min(58, H * 0.075) : Math.min(H * 0.095, left * 0.17)
  const busy = status === "sending"
  const label = busy ? "Sending your enquiry" : "Send my enquiry"
  const type = squeeze(label, card, m ? 20 : 25)

  // Once sent, the card has the whole sheet: words at the left and the robot at the right, or on phones one above the other.
  const sent = status === "sent"
  const says = (full - 2 * (m ? 20 : 44)) * (wide ? 0.62 : 1)
  const receipt = sent && (
    <div className={m ? "contact-sent paper-white" : "contact-sent"}>
      <p>We'll reply to {v.email?.trim()}.</p>
      <dl>
        {rows(v).map(([k, x]) => <div key={k} data-long={x.length > (W < 400 ? 9 : m ? 13 : W < 1200 ? 16 : 24) || undefined}><dt>{k}</dt><dd>{x}</dd></div>)}
      </dl>
      <div className="row">
        <button type="button" className="btn" onClick={copy}>{copied ? "Copied" : "Copy details"}</button>
        <button type="button" className="btn btn-text" onClick={again}>Send another enquiry</button>
      </div>
    </div>
  )

  return (
    <Sheet paper="cobalt"><section className="contact pad" id="contact" data-sent={sent || undefined} aria-labelledby={sent ? "contact-done-h" : "contact-h"}>
      {!sent && <div className="contact-side" style={{ "--c": cap + "px" } as React.CSSProperties}>
        <Poster id="contact-h" lines={[{ t: "Tell us", w: left, c: cap }, { t: "about", w: left, c: cap }, { t: "your event.", w: left, c: cap }]} />
        <div className="contact-intro">
          <p>Share what you know so far. We'll reply to talk through {ROBOT}, the photo booth and your venue.</p>
          {WHATSAPP_NUMBER && (
            <a className="btn btn-plain" href={wa} target="_blank" rel="noreferrer">
              <svg className="wa" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
                <path d="M3.5 20.5 5 16a8.7 8.7 0 1 1 3.3 3.1z" />
                <path d="M9 8.3c-.6 2.8 3 6.7 6 6.6.9-.1 1.5-.9 1.5-1.6l-2-1-1 1c-1.2-.4-2.2-1.4-2.7-2.6l.9-1-.9-1.9c-.7-.2-1.6 0-1.8.5z" />
              </svg>
              Message us on WhatsApp
            </a>
          )}
        </div>
        <div className="contact-wait"><Cut name="bot-fold" sizes="(max-width: 819px) 150px, 320px" alt={`${ROBOT}, a white humanoid robot, waits beside the form with his arms folded`} /></div>
        <Concept />
      </div>}

      {sent ? (
        <div className="contact-done" tabIndex={-1} ref={done} role="group" aria-labelledby="contact-done-h">
          <div className="contact-print paper-rani">
            <div className="contact-card lit">
              <Poster id="contact-done-h" lines={m
                ? ["Thank you.", "We have", "your enquiry."].map((t) => ({ t, w: says, c: Math.min(says * 0.152, Math.max(46, H * 0.1)) }))
                : [{ t: "Thank you.", w: says, c: Math.min(H * 0.16, says * 0.17) }, { t: "We have your enquiry.", w: says, c: Math.min(H * 0.085, says * 0.095) }]} />
              {!m && receipt}
              <div className="contact-bot">
                <Cut name="bot-five" eager sizes="(max-width: 819px) 260px, 36vw" alt={`${ROBOT} raising his hand`} />
              </div>
              <Concept />
            </div>
            <div className="contact-tube" aria-hidden="true"><div><div className="roll-tube"><i /><b /></div></div></div>
          </div>
          {m && receipt}
        </div>
      ) : (
        <form ref={form} className="contact-form paper-white" onSubmit={submit} noValidate aria-busy={busy}>
          <div className="contact-slip" aria-hidden="true"><i /></div>
          {FIELDS.map((f) => {
            const shared = {
              id: "f-" + f.name,
              name: f.name,
              value: v[f.name] || "",
              required: !f.optional,
              "aria-invalid": !!err[f.name],
              "aria-describedby": err[f.name] ? "e-" + f.name : undefined,
              onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => set(f.name, e.target.value),
              onBlur: () => (v[f.name] || f.name === "date") && setErr((s) => ({ ...s, [f.name]: checkNow(f.name, v[f.name] || "") })),
            }
            return (
              <div className={f.type === "textarea" ? "contact-cell contact-wide" : "contact-cell"} data-empty={!v[f.name] || undefined} data-err={!!err[f.name] || undefined} key={f.name}>
                <label htmlFor={"f-" + f.name}>{f.label}{f.optional && <span> (optional)</span>}</label>
                {f.type === "select" ? (
                  <select {...shared}>
                    <option value="" disabled>Choose one</option>
                    {EVENT_TYPES.map((t) => <option key={t}>{t}</option>)}
                  </select>
                ) : f.type === "textarea" ? (
                  <textarea {...shared} rows={3} maxLength={f.max} />
                ) : (
                  <input {...shared} type={f.type} maxLength={f.type === "date" ? undefined : f.max} autoComplete={f.auto || "off"} placeholder={f.hint} min={f.type === "date" ? today() : undefined} />
                )}
                {err[f.name] && <p className="contact-err" id={"e-" + f.name}><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" /><path d="M10 4.6v6.6M10 13.6v2.2" /></svg>{err[f.name]}</p>}
              </div>
            )
          })}
          <input ref={trap} className="contact-trap" name="contact_ref" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          <div className="contact-wide">
            {/* aria-disabled, not disabled: the button keeps keyboard focus while it sends */}
            <button className="contact-send" aria-disabled={busy} data-busy={busy || undefined}>
              {busy && <i aria-hidden="true" />}
              <span style={{ fontSize: type.size, fontStretch: type.stretch + "%" }}>{label}</span>
            </button>
            <p className="sr-only" role="status">{busy ? label : ""}</p>
            {(status === "failed" || status === "busy") && (
              <div className="contact-note paper-marigold" role="alert" ref={note}>
                <p>
                  {status === "busy" ? "We can't take another try just yet. Your details are still here. Please wait ten minutes and try again" : "That didn't go through. Your details are still here. Please try again"}
                  {WHATSAPP_NUMBER && <>, or <a href={wa} target="_blank" rel="noreferrer">send them on WhatsApp</a></>}.
                </p>
                <button type="button" className="btn btn-plain" onClick={copy}>{copied ? "Copied" : "Copy details"}</button>
              </div>
            )}
          </div>
        </form>
      )}
    </section></Sheet>
  )
}
