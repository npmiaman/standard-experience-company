import * as React from "react"
import { goTo, scrollToId } from "@/components/ui"
import { useRefresh } from "@/motion"
import { Header } from "@/sections/Header"
import { Hero } from "@/sections/Hero"
import { Experience } from "@/sections/Experience"
import { Booth } from "@/sections/Booth"
import { Frames } from "@/sections/Frames"
import { Greeting } from "@/sections/Greeting"
import { Moves } from "@/sections/Moves"
import { Occasions } from "@/sections/Occasions"
import { How } from "@/sections/How"
import { Finale } from "@/sections/Finale"
import { Contact } from "@/sections/Contact"
import { Footer } from "@/sections/Footer"

/** The order of the paper rolls. Each section owns its markup, styles and motion. */
export default function App() {
  const main = React.useRef<HTMLElement>(null)
  const [preset, setPreset] = React.useState<{ type: string } | null>(null)
  useRefresh(main)

  // arriving with a #section in the address: the page is drawn by script, so the browser cannot do this itself
  React.useEffect(() => {
    const id = location.hash.slice(1)
    if (!id) return
    const t = setTimeout(() => scrollToId(id, true), 150)
    return () => clearTimeout(t)
  }, [])

  const pick = (type: string) => {
    setPreset({ type })
    scrollToId("contact")
  }

  return (
    <div className="site">
      <a className="skip" href="#experience" onClick={goTo("experience")}>Skip to content</a>
      <Header />
      <main ref={main}>
        <Hero />
        <Experience />
        <Booth />
        <Frames />
        <Greeting />
        <Moves />
        <Occasions onPick={pick} />
        <How />
        <Finale />
        <Contact preset={preset} />
      </main>
      <Footer />
    </div>
  )
}
