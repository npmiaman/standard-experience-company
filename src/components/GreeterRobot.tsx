import * as React from "react"
import type { Paper } from "@/components/Sheet"
import "./robot/robot.css"

const RobotStage = React.lazy(() => import("@/components/robot/RobotStage"))

/** The same papers as in tokens.css, for the light that bounces off them on to the 3D robot */
export const PAPER: Record<Paper, string> = {
  rani: "#D9105F", cobalt: "#2036D8", marigold: "#FFB000", powder: "#FFC4D6", emerald: "#00704B", oxblood: "#4A0A1C", white: "#ffffff",
}

/** True from when the page has loaded and `find()` is within a window or so of the screen. three.js is large, so it waits for this. */
export function useNear(find: () => Element | null | undefined) {
  const [near, setNear] = React.useState(false)
  React.useEffect(() => {
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return
      setNear(true)
      io.disconnect()
    }, { rootMargin: "900px 0px" })
    let t = 0
    // a moment after the page is up: the hero is still clapping hands
    const start = () => {
      t = window.setTimeout(() => {
        const el = find()
        if (el) io.observe(el)
      }, 1100)
    }
    if (document.readyState === "complete") start()
    else window.addEventListener("load", start, { once: true })
    return () => {
      window.clearTimeout(t)
      window.removeEventListener("load", start)
      io.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return near
}

/** Naman, the 3D humanoid robot, on his own: he waves, takes a photo, bows and dances. He fills a 9 by 20 frame, soles near its lower edge. `children` stand in for him until he is drawn, or for good without WebGL. */
export function GreeterRobot({ on, className = "", children }: { on: Paper; className?: string; children?: React.ReactNode }) {
  const root = React.useRef<HTMLDivElement>(null)
  const near = useNear(() => root.current)
  return (
    <div className={className} ref={root}>
      {near && (
        <Quiet>
          <React.Suspense fallback={null}><RobotStage paper={PAPER[on]} /></React.Suspense>
        </Quiet>
      )}
      {children}
    </div>
  )
}

/** The robot is decoration here: if his code fails to download, the page carries on without him. */
class Quiet extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })
  render() {
    return this.state.failed ? null : this.props.children
  }
}
