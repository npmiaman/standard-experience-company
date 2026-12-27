/** Draws the robot and its guests into an element and plays the activities. */
import { ACESFilmicToneMapping, CanvasTexture, DirectionalLight, Group, HemisphereLight, Material, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene, Vector3, WebGLRenderer } from "three"
import { ACTIVITIES, SOLO, stand } from "./activities"
import type { ActivityId } from "./activities"
import { createMan, createWoman } from "./guests"
import type { Stance } from "./rig"
import { createRobot } from "./robot"
import { createStudio } from "./studio"
import { whenQuiet } from "@/motion"

const FOV = 20
const HEIGHT = 10.8
/** Room above for raised hands and below for the feet */
const TALL = HEIGHT + 1.2

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)

/** Where the robot stands in the picture: size of one unit, his middle from the left and his soles from the bottom, all in px */
export type Mark = { unit: number; x: number; feet: number }

type Options = {
  /** Only the robot, in a tall narrow frame */
  solo?: boolean
  /** The canvas a finished photo is printed on */
  print?: HTMLCanvasElement | null
  onActivity?: (id: ActivityId) => void
  /** A photo has been taken, or the last one should go away */
  onPrint?: (shown: boolean) => void
  /** The page decides where he stands for each activity. He walks to his mark, and guests walk in from the nearest side. */
  mark?: (id: ActivityId, w: number, h: number) => Mark
  /** Watched instead of `el` to know whether the scene is on screen, for a scene in a fixed layer */
  watch?: Element
  /** While this is false he repeats the first activity */
  ready?: () => boolean
  /** What he does when he is first seen. The rest follow in their usual order */
  first?: ActivityId
  /** Everything is built and the first picture is drawn */
  onReady?: () => void
  /** True once the scene is needed and can no longer wait for a pause in the scrolling */
  must?: () => boolean
  /** Colour of the paper he stands on: it lights him from below */
  paper?: string
}

/** Someone on their feet: where they are in the picture and how fast they go, in px */
type Walker = { px: number; v: number; pace: number }
/** Crossing the paper takes about this long, however wide it is */
const CROSSING = 0.85
/** Guests wait this long after a change, in seconds, so the new paper has come down past their heads before they walk on */
const HOLD = 0.45
const setOff = (w: Walker, to: number, unit: number) => {
  w.pace = clamp(Math.abs(to - w.px) / CROSSING, 9 * unit, 26 * unit)
}
const walk = (w: Walker, to: number, dt: number) => {
  const want = clamp((to - w.px) * 7, -w.pace, w.pace)
  w.v += clamp(want - w.v, -w.pace * 9 * dt, w.pace * 9 * dt)
  w.px += w.v * dt
}

const REST = stand()
/** On the move: arms down and swinging, facing the way they go. They keep only the direction they will end up facing. */
const walking = (end: Stance, speed: number, clock: number): Stance => {
  const s = { ...REST, turn: end.turn }
  const k = clamp(Math.abs(speed) / 5 - 0.12, 0, 1)
  if (!k) return s
  const swing = Math.sin(clock * 13)
  const arm = (h: Stance["right"], z: number) => ({ ...h, at: [h.at[0], h.at[1] + Math.abs(z) * 0.12, h.at[2] + z] as typeof h.at })
  return {
    ...s,
    right: arm(s.right, swing * -0.6 * k),
    left: arm(s.left, swing * 0.6 * k),
    turn: s.turn * (1 - k) + Math.sign(speed) * 0.95 * k,
    hips: [s.hips[0], s.hips[1] - 0.08 * k, s.hips[2]],
    feet: [Math.max(swing, 0) * 0.55 * k, Math.max(-swing, 0) * 0.55 * k],
  }
}

/** The soft shadow under someone's feet. `ink`: its colour, r,g,b */
function createShadow(ink: string) {
  const c = document.createElement("canvas")
  c.width = c.height = 128
  const ctx = c.getContext("2d")!
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64)
  g.addColorStop(0, `rgba(${ink},.72)`)
  g.addColorStop(0.45, `rgba(${ink},.4)`)
  g.addColorStop(1, `rgba(${ink},0)`)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const map = new CanvasTexture(c)
  const cast = (to: Group, w: number, d: number) => {
    const m = new Mesh(new PlaneGeometry(w, d).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }))
    m.position.set(w * 0.06, 0.01, -0.1)
    m.renderOrder = -1
    to.add(m)
  }
  return { cast, dispose: () => map.dispose() }
}

export function createStage(el: HTMLElement, { solo = false, print, onActivity, onPrint, mark, watch, ready, first, onReady, must, paper = "#ffffff" }: Options) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true })
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, mark ? 1.5 : 1.75))
  renderer.domElement.setAttribute("aria-hidden", "true")
  el.append(renderer.domElement)

  const scene = new Scene()
  let studio: ReturnType<typeof createStudio> | undefined
  const key = new DirectionalLight("#fff6ec", 1)
  key.position.set(-4, 8, 8)
  const rim = new DirectionalLight("#ffffff", 1.4)
  rim.position.set(4, 8, -8)
  const { rig, phone, camera: held } = createRobot()
  const bounce = new HemisphereLight("#ffffff", paper, 0.7)
  const shadow = createShadow(solo ? "5,5,50" : "38,2,14") // on his own he stands on cobalt
  shadow.cast(rig.root, 4.4, 3.4)
  scene.add(key, rim, bounce, rig.root)
  const guest = <W extends "woman" | "man">(who: W) => {
    const g = { who, ...(who === "woman" ? createWoman() : createMan()), level: 0, here: false, waits: false, px: 0, v: 0, pace: 0, to: 0, part: undefined as (typeof ACTIVITIES)[number]["man"] }
    shadow.cast(g.rig.root, who === "woman" ? 4.8 : 4.2, who === "woman" ? 4 : 3.2)
    scene.add(g.rig.root)
    return g
  }
  const guests: ReturnType<typeof guest<"woman" | "man">>[] = []
  const camera = new PerspectiveCamera(FOV, 1, 1, 200)

  const list = solo ? SOLO.map(id => ACTIVITIES.find(a => a.id === id)!) : ACTIVITIES
  const still = window.matchMedia("(prefers-reduced-motion: reduce)")
  const look = { x: 0, y: 0, toX: 0, toY: 0 }
  const view = { x: 0, span: 0, right: 0, up: 0, unit: 1 }
  const him: Walker = { px: 0, v: 0, pace: 0 }
  const size = { w: 1, h: 1 }
  /** Set to put everyone straight on their marks, unseen */
  let snap = true
  const props = { phone: 0, camera: 0 }
  const opening = list.find(x => x.id === first) ?? list[0]
  let now = opening
  let hold = 0
  /** A new activity has been called: everyone sets off on the next step */
  let called = true
  /** Everyone is on their mark. Until then nobody starts the gesture, and the clock of the activity waits */
  let arrived = !mark
  let chosen = false
  let t = 0
  let clock = 0
  let flash = 0
  let last = 0
  let frame = 0
  let onScreen = false
  let paused = false

  const start = (next: typeof now) => {
    now = next
    t = 0
    if (mark) {
      called = true
      arrived = false
      hold = HOLD
    }
    onPrint?.(false)
    onActivity?.(next.id)
  }

  const [a, b] = [new Vector3(), new Vector3()]
  /** Moves everything on by `dt` seconds; Infinity goes straight to the final position */
  const step = (dt: number) => {
    const toward = (from: number, to: number, speed: number) => from + (to - from) * (1 - Math.exp(-dt * speed))
    const breath = Number.isFinite(dt) ? Math.sin(clock * 1.5) : 0
    look.x = toward(look.x, look.toX, 4)
    look.y = toward(look.y, look.toY, 4)

    const at = mark?.(now.id, size.w, size.h)
    if (Number.isFinite(dt)) hold -= dt
    const instant = snap || !Number.isFinite(dt)
    const parts = [now.woman, now.man].filter(p => !!p)
    if (at) {
      view.unit = instant ? at.unit : toward(view.unit, at.unit, 5)
      const from = him.px
      if (instant) {
        him.px = at.x
        him.v = 0
      } else {
        if (called) setOff(him, at.x, view.unit)
        walk(him, at.x, dt)
      }
      const { unit } = view
      const middle = size.w / 2
      const home = (x: number) => (Math.abs(x) < 0.35 * unit ? 1 : 0)
      let there = home(him.px - at.x) && Math.abs(him.v) < 1.3 * unit
      for (const g of guests) {
        const part = now[g.who]
        if (called || instant) {
          if (part) {
            if (!g.here) {
              // They come in from their own side of him. If he is already standing there, they come round behind him instead,
              // unless someone is due on his other side too.
              const own = Math.sign(part.x)
              const both = parts.some(p => Math.sign(p.x) !== own)
              const side = both || (from - middle) * own > -0.08 * size.w ? own : -own
              const xs = parts.map(p => p.x)
              g.px = side > 0 ? size.w + (3 + part.x - Math.min(...xs)) * unit : -(3 + Math.max(...xs) - part.x) * unit
              g.v = 0
              g.waits = true
              g.rig.root.position.z = side === own ? part.z : -2.8
            }
            g.to = at.x + part.x * at.unit
            g.part = part
          } else if (g.here) g.to = g.px < middle ? -3 * unit : size.w + 3 * unit
          setOff(g, g.to, unit)
        }
        if (part && instant) {
          g.px = g.to
          g.v = 0
        }
      }
      if (instant) there = true
      else for (const g of guests) {
        if (!now[g.who]) continue
        there = there && !called && home(g.px - g.to) && Math.abs(g.v) < 1.3 * unit
      }
      if (there) arrived = true
      view.x = instant ? now.view[0] : toward(view.x, now.view[0], 4)
      view.right = him.px + view.x * unit - middle
      view.up = at.feet - size.h / 2 + (HEIGHT / 2 + 0.2) * unit
      view.span = size.h / unit
    }

    const mine = now.robot(t, solo)
    const s = arrived ? mine : walking(mine, him.v / view.unit, clock)
    // It watches the pointer when nobody else is there to look at
    const free = solo || !(now.woman || now.man) ? 1 : 0
    rig.move({ ...s, head: [s.head[0] - look.y * 0.16 * free, s.head[1] + look.x * 0.4 * free, s.head[2]] }, dt, breath)

    for (const g of guests) {
      const part = now[g.who]
      if (at) {
        // On paper there is no dark to fade into, so guests walk in and out
        const { position } = g.rig.root
        const enters = !!part && !g.here
        if (part) g.here = true
        if (g.here && g.part) {
          const { unit } = view
          if (hold <= 0 || !part) g.waits = false
          if (!instant) { if (!g.waits) walk(g, g.to, dt) }
          else if (!part) g.here = false
          position.x = (g.px - him.px) / unit
          // Whoever has to pass him goes round behind
          const rel = position.x, far = Math.abs(g.to - g.px) > 0.3 * unit
          const passing = far && (rel * (g.to - at.x) < 0 || (Math.abs(rel) < 2.4 && position.z < -0.9))
          position.z = instant ? g.part.z : toward(position.z, passing ? -2.8 : g.part.z, passing ? 15 : 7)
          const pose = g.part.stance(t)
          g.rig.move(arrived && part ? pose : walking(pose, g.v / unit, clock + (g.who === "man" ? 0.1 : 0)), enters || instant ? Infinity : dt, -breath)
          if (!part && !far) g.here = false
        }
        g.rig.root.visible = g.here
        g.light(1)
        continue
      }
      if (part) {
        // Someone who was away takes up their pose unseen, then steps into the light
        const away = g.level < 0.02
        g.rig.root.position.x = away ? part.x : toward(g.rig.root.position.x, part.x, 5)
        g.rig.root.position.z = away ? part.z : toward(g.rig.root.position.z, part.z, 5)
        g.rig.move(part.stance(t), away ? Infinity : dt, -breath)
      }
      g.level = toward(g.level, part ? 1 : 0, part ? 3.5 : 9)
      g.rig.root.visible = g.level > 0.02
      g.light(g.level)
    }

    called = false
    const holds = arrived ? now.holds : undefined
    props.phone = toward(props.phone, holds === "phone" ? 1 : 0, 8)
    props.camera = toward(props.camera, holds === "camera" ? 1 : 0, 8)
    phone.visible = props.phone > 0.02
    phone.scale.setScalar(props.phone)
    held.visible = props.camera > 0.02
    held.scale.setScalar(props.camera * 1.25)
    // The camera sits between the two hands
    rig.arms[0].hand.getWorldPosition(a)
    rig.arms[1].hand.getWorldPosition(b)
    rig.chest.body.worldToLocal(a.add(b).multiplyScalar(0.5))
    held.position.set(a.x, a.y + 0.68, a.z + 0.42)

    if (!at) {
      const [centre, width] = solo ? [-0.2, 4.7] : now.view
      view.x = toward(view.x, centre, 3)
      view.span = toward(view.span || TALL, Math.max(TALL, width / camera.aspect), 3)
    }
    camera.position.set(view.x, HEIGHT / 2 + 0.2, view.span / 2 / Math.tan((FOV * Math.PI) / 360))
    if (at) camera.setViewOffset(size.w, size.h, -view.right, view.up, size.w, size.h)
    renderer.toneMappingExposure = 1 + flash * (at ? 1.1 : 2.4)
    if (dt) snap = false
  }
  const draw = () => renderer.render(scene, camera)

  /** Copies what is on the canvas onto the print. Must run straight after drawing. */
  const develop = () => {
    const ctx = print?.getContext("2d")
    if (!ctx || !print || !now.print) return
    const [x, y, width] = now.print
    // He is behind this camera, so the picture is taken without him
    if (now.behind) {
      rig.root.visible = false
      draw()
    }
    const from = renderer.domElement
    const unit = from.height / view.span
    const w = width * unit
    const h = (w * print.height) / print.width
    const backdrop = ctx.createLinearGradient(0, 0, 0, print.height)
    // The paper he stands on, with the studio's light on it
    ctx.fillStyle = paper
    ctx.fillRect(0, 0, print.width, print.height)
    backdrop.addColorStop(0, "rgba(255,255,255,.16)")
    backdrop.addColorStop(1, "rgba(40,0,20,.2)")
    ctx.fillStyle = backdrop
    ctx.fillRect(0, 0, print.width, print.height)
    const dpr = from.height / size.h
    ctx.drawImage(from, from.width / 2 + view.right * dpr + (x - view.x) * unit - w / 2, from.height / 2 - view.up * dpr - (y - HEIGHT / 2 - 0.2) * unit - h / 2, w, h, 0, 0, print.width, print.height)
    if (now.behind) {
      rig.root.visible = true
      draw()
    }
    onPrint?.(true)
  }

  const drawStill = () => {
    t = now.still
    flash = 0
    step(Infinity)
    // Guests need a second pass: the first brings up their light
    step(Infinity)
    draw()
    if (now.print) develop()
  }
  const tick = (time: number) => {
    frame = requestAnimationFrame(tick)
    const dt = Math.min((time - last) / 1000, 0.05)
    last = time
    clock += dt
    const before = t
    if (arrived) t += dt
    if (t > now.length) {
      if (chosen || ready?.() === false) t = 0
      else start(list[(list.indexOf(now) + 1) % list.length])
    }
    const shot = now.shots?.some(at => before < at && t >= at)
    flash = shot ? 1 : flash * Math.exp(-dt * 7)
    step(dt)
    draw()
    // The print is made once the flash has died down
    if (now.shots?.some(at => before < at + 0.45 && t >= at + 0.45)) develop()
  }
  let built = false
  const update = () => {
    cancelAnimationFrame(frame)
    if (!built || !onScreen || paused || document.hidden) return
    if (still.matches) return drawStill()
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  const fit = () => {
    if (!built) return
    const { clientWidth: w, clientHeight: h } = el
    if (!w || !h) return
    size.w = w
    size.h = h
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    snap = true
    if (!mark) view.span = Math.max(TALL, (solo ? 4.7 : now.view[1]) / camera.aspect)
    if (still.matches) drawStill()
    else {
      step(0)
      draw()
    }
  }
  const sizes = new ResizeObserver(fit)
  sizes.observe(el)
  const seen = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    // Next time it is seen, it starts from the top, unless it was paused: then it stays exactly as it was left
    if (mark && !onScreen && !paused) {
      chosen = false
      snap = true
      if (now !== opening) start(opening)
    }
    update()
  })
  seen.observe(watch ?? el)

  // Built one piece at a time, so the page never stutters while somebody scrolls. The still picture stands in until the end.
  const parts = [
    () => { studio = createStudio(renderer); scene.environment = studio.texture },
    ...(solo ? [] : [() => { guests.push(guest("woman")) }, () => { guests.push(guest("man")) }]),
  ]
  let gone = false
  let cancel = () => {}
  const build = () => {
    const part = parts.shift()
    if (part) {
      part()
      cancel = whenQuiet(build, must)
      return
    }
    renderer.compileAsync(scene, camera).catch(() => {}).then(() => {
      if (gone) return
      built = true
      fit()
      update()
      onReady?.()
    })
  }
  cancel = whenQuiet(build, must)

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || !onScreen) return
    const box = el.getBoundingClientRect()
    look.toX = clamp((e.clientX - box.left - box.width / 2 - view.right) / (window.innerWidth / 2), -1, 1)
    look.toY = clamp((box.top + box.height * 0.12 - e.clientY) / (window.innerHeight / 2), -1, 1)
  }
  const onLeave = () => { look.toX = look.toY = 0 }
  window.addEventListener("pointermove", onMove, { passive: true })
  document.documentElement.addEventListener("pointerleave", onLeave)
  document.addEventListener("visibilitychange", update)
  still.addEventListener("change", update)

  return {
    /** Plays one activity and stays on it */
    play(id: ActivityId) {
      chosen = true
      start(list.find(x => x.id === id)!)
      if (still.matches) drawStill()
    },
    /** The colour of the paper from now on */
    paper(color: string) {
      paper = color
      bounce.groundColor.set(color)
    },
    pause(on: boolean) {
      paused = on
      update()
    },
    /** Moves on to the next activity */
    next() {
      start(list[(list.indexOf(now) + 1) % list.length])
      if (still.matches) drawStill()
    },
    dispose() {
      gone = true
      cancel()
      cancelAnimationFrame(frame)
      sizes.disconnect()
      seen.disconnect()
      window.removeEventListener("pointermove", onMove)
      document.documentElement.removeEventListener("pointerleave", onLeave)
      document.removeEventListener("visibilitychange", update)
      still.removeEventListener("change", update)
      scene.traverse(o => {
        if (!(o instanceof Mesh)) return
        o.geometry.dispose()
        ;(o.material as Material).dispose()
      })
      studio?.dispose()
      shadow.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
