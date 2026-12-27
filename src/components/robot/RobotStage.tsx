import * as React from "react"
import { ROBOT } from "@/content"
import { whenQuiet } from "@/motion"
import { ACTIVITIES, type ActivityId } from "./activities"
import { createStage } from "./stage"

type Stage = ReturnType<typeof createStage>

/** Naman on his own, in a tall narrow frame, with a button for his next move and one to stop him. An error is handed to React so the page's error boundary can leave him out when WebGL is unavailable. */
export default function RobotStage({ paper }: { paper?: string }) {
  const host = React.useRef<HTMLDivElement>(null)
  const stage = React.useRef<Stage>()
  const act = React.useRef<ActivityId>()
  const [error, setError] = React.useState<unknown>()
  const [drawn, setDrawn] = React.useState(false)
  const [paused, setPaused] = React.useState(false)
  const [said, setSaid] = React.useState("") // only what was asked for is announced, never his own changes
  if (error) throw error
  React.useEffect(() => {
    const watch = host.current!.closest(".uncover") ?? undefined
    const must = () => (watch ?? host.current!).getBoundingClientRect().top < window.innerHeight * 0.4
    // building him takes a moment, so it waits for a pause in the scrolling
    const cancel = whenQuiet(() => {
      try {
        stage.current = createStage(host.current!, {
          solo: true, paper, watch, must,
          onActivity: (id) => { act.current = id },
          onReady: () => setDrawn(true),
        })
      } catch (e) {
        setError(e)
      }
    }, must)
    return () => {
      cancel()
      stage.current?.dispose()
      stage.current = undefined
    }
  }, [paper])
  const next = () => {
    if (!drawn) return
    stage.current!.pause(false)
    setPaused(false)
    stage.current!.next()
    const now = ACTIVITIES.find((a) => a.id === act.current)
    if (now) setSaid(`${now.label}. ${now.line}`)
  }
  const pause = () => {
    stage.current!.pause(!paused)
    setPaused(!paused)
  }
  return (
    <>
      <div ref={host} className="humanoid" data-drawn={drawn || undefined} role="img" aria-label={`${ROBOT}, the humanoid robot, in 3D. Concept visual`} onClick={next} />
      {drawn && (
        <div className="humanoid-ask">
          <button type="button" className="dab" onClick={next}>Next<br />move</button>
          <button type="button" className="btn humanoid-pause" onClick={pause}>{paused ? "Play" : "Pause"}</button>
        </div>
      )}
      <p className="sr-only" role="status">{said}</p>
    </>
  )
}
