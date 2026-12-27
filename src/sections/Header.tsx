import * as React from "react"
import { BRAND, NAV } from "@/content"
import { focusHead, scrollToId } from "@/components/ui"
import { settled } from "@/motion"
import { KineticNavigation } from "@/components/ui/sterling-gate-kinetic-navigation"
import "./header.css"

/** Steps aside while you read down the page and comes back when you scroll up yourself. Jumps to a section keep it away, so it never lands on the heading. */
export function Header() {
  const [active, setActive] = React.useState("")
  const [state, setState] = React.useState<"top" | "away" | "strip">("top")

  React.useEffect(() => {
    let y = window.scrollY
    let quiet = 0 // until when scrolling is a jump, not the reader
    const jump = () => { quiet = performance.now() + 1200 }
    // Back and Forward: the browser restores the view, and the keyboard goes to the same section
    const onBack = () => {
      jump()
      focusHead(document.getElementById(location.hash.slice(1) || "top"))
    }
    const own = () => { quiet = 0 }
    const onClick = (e: MouseEvent) => (e.target as Element).closest?.('a[href^="#"]') && jump()
    const onFocus = (e: FocusEvent) => {
      const el = e.target as Element
      if (!el.matches(":focus-visible")) return
      if (!el.closest(".nav")) jump()
      else if (window.scrollY >= window.innerHeight * 0.25) setState("strip") // tabbing to the bar brings it back; scrolling on sends it away
    }
    const onScroll = () => {
      const n = window.scrollY
      const now = performance.now()
      if (now < quiet) {
        quiet = now + 350
        y = n
        setState(n < window.innerHeight * 0.25 ? "top" : "away")
        return
      }
      if (n < window.innerHeight * 0.25) setState("top")
      else if (n > y + 2) setState("away")
      else if (n < y - 6) setState("strip")
      else if (Math.abs(n - y) > 0) return // too small to mean anything: keep measuring from the same place
      y = n
    }
    onScroll()
    if (y >= window.innerHeight * 0.25) setState("away")
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("wheel", own, { passive: true })
    window.addEventListener("touchmove", own, { passive: true })
    window.addEventListener("page-jump", jump)
    window.addEventListener("popstate", onBack)
    document.addEventListener("click", onClick, true)
    document.addEventListener("focusin", onFocus)
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: "-45% 0px -50% 0px" })
    document.querySelectorAll("main section[id]").forEach((s) => io.observe(s))
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("wheel", own)
      window.removeEventListener("touchmove", own)
      window.removeEventListener("page-jump", jump)
      window.removeEventListener("popstate", onBack)
      document.removeEventListener("click", onClick, true)
      document.removeEventListener("focusin", onFocus)
      io.disconnect()
    }
  }, [])

  const jumpTo = async (id: string) => {
    scrollToId(id, true)
    history.pushState(null, "", id === "top" ? location.pathname + location.search : "#" + id)
    setState(window.scrollY < window.innerHeight * 0.25 ? "top" : "away")
    await settled()
  }

  return <KineticNavigation brand={BRAND} items={NAV} active={active} state={state} onNavigate={scrollToId} onJump={jumpTo} />
}
