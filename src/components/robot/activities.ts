/** What the robot can be seen doing. Each activity says where everyone's hands, head and hips are at a given moment. */
import type { Hand, Stance, V3 } from "./rig"

export type ActivityId = "welcome" | "selfie" | "together" | "highfive" | "photographer" | "guide" | "dance" | "namaste"

type Actor = { x: number; z: number; stance: (t: number) => Stance }
export type Activity = {
  id: ActivityId
  label: string
  line: string
  /** Seconds before it starts over or the next one begins */
  length: number
  /** The moment shown when the visitor prefers reduced motion */
  still: number
  robot: (t: number, solo: boolean) => Stance
  woman?: Actor
  man?: Actor
  /** Middle and width of what must be in the picture */
  view: [centre: number, width: number]
  holds?: "phone" | "camera"
  /** Seconds at which a photo is taken, and the part of the scene that ends up on the print: middle x, middle y, width */
  shots?: number[]
  print?: V3
  /** He holds the camera himself, so he is not in the picture */
  behind?: boolean
}

const OPEN = [0.15, 0.04, 0.03, 0.05, 0.08]
const RELAXED = [0.3, 0.2, 0.26, 0.32, 0.38]
const GRIP = [0.45, 0.42, 0.42, 0.45, 0.5]
const PEACE = [0.95, 0, 0, 1, 1]

const flip = ([x, y, z]: V3): V3 => [-x, y, z]
/** The same thing done with the other hand */
const other = (h: Hand): Hand => ({ ...h, at: flip(h.at), elbow: flip(h.elbow), fingers: flip(h.fingers), palm: flip(h.palm) })
/** 0 before `from`, 1 after `to`, smooth in between */
const during = (t: number, from: number, to: number) => {
  const k = Math.min(Math.max((t - from) / (to - from), 0), 1)
  return k * k * (3 - 2 * k)
}

// Right hands; `other` makes the left ones
const DOWN: Hand = { at: [-1.5, 5.36, 0.14], elbow: [-0.45, 0, -1], fingers: [-0.04, -1, 0.1], palm: [1, 0, -0.25], curl: RELAXED }
const V_SIGN: Hand = { at: [-1.02, 8.1, 1.5], elbow: [-0.5, -1, 0], fingers: [-0.18, 1, 0.05], palm: [0.1, 0, 1], curl: PEACE }
const PRAY: Hand = { at: [-0.13, 7.55, 1.2], elbow: [-1, -0.55, 0.05], fingers: [0.02, 1, 0.12], palm: [1, 0, 0], curl: [0, 0.01, 0.01, 0.01, 0.01] }
const CLASP: Hand = { at: [-0.42, 6.35, 0.95], elbow: [-1, -0.1, -0.5], fingers: [0.85, -0.5, 0.15], palm: [0.1, 0, -1], curl: RELAXED }

export const stand = (s: Partial<Stance> = {}): Stance => ({
  turn: 0, lean: [0, 0, 0], hips: [0, 0, 0], head: [0, 0, 0], feet: [0, 0], right: DOWN, left: other(DOWN), ...s,
})
const onStage = (at: V3, elbow: V3, fingers: V3, palm: V3, curl = RELAXED): Hand => ({ at, elbow, fingers, palm, curl, stage: true })

const wave = (t: number, up: number): Hand =>
  up < 0.5 ? DOWN : { at: [-2.1 + Math.sin(t * 6.2) * 0.2, 9.0, 0.85], elbow: [-0.6, -1, -0.1], fingers: [-0.1 + Math.sin(t * 6.2) * 0.34, 1, 0.08], palm: [0.12, 0, 1], curl: OPEN }

/** Arms round both guests. His hands go up behind their backs, then over and down onto their shoulders, and leave the
    same way: never through anybody. */
const embrace = (t: number): Stance => {
  const way = t < 0.25 ? 0 : t < 0.6 ? 1 : t < 0.95 ? 2 : t < 2.7 ? 3 : t < 2.95 ? 2 : 1
  if (!way) return stand()
  const right: V3[] = [[-1.7, 6.6, -1.7], [-3.3, 8.2, -1.5], [-3.4, 7.3, 0.12]]
  const left: V3[] = [[1.7, 7, -1.7], [3.2, 9.2, -1.4], [3.3, 8.62, -0.1]]
  return stand({
    right: onStage(right[way - 1], [-0.5, -0.3, -1], [0.18, -0.55, 0.9], [1, 0.1, -0.1]),
    left: onStage(left[way - 1], [0.3, -0.5, -1], [0.4, -0.3, 0.85], [0, -1, -0.2]),
  })
}

/** Three poses for the group photo, one for each flash */
const pick = <T,>(t: number, a: T, b: T, c: T) => (t < 2.7 ? a : t < 5 ? b : c)
const CHEER: Hand = { at: [-1.5, 10.0, 0.5], elbow: [-1, -0.3, 0], fingers: [-0.3, 1, 0.1], palm: [0.15, 0, 1], curl: OPEN }

const groove = (t: number, late = 0) => {
  const b = (t - late) * Math.PI * 2 * 0.92
  const side = Math.sin(b / 2)
  const bounce = Math.abs(Math.cos(b / 2))
  return { side, bounce, beat: Math.floor((t * 0.92) / 4) % 2 }
}
const dancer = (t: number, late: number, k = 1): Stance => {
  const { side, bounce, beat } = groove(t, late)
  const pump = (s: number): Hand => ({ at: [-1.25 + s * 0.12, 7.35 + s * 0.75, 1.15], elbow: [-1, -0.7, -0.2], fingers: [0.35, 0.9, 0.35], palm: [1, -0.1, -0.1], curl: [0.7, 0.8, 0.82, 0.84, 0.86] })
  const high = (s: number): Hand => ({ at: [-1.8 + s * 0.2, 9.8, 0.6], elbow: [-1, -0.3, 0.1], fingers: [s * 0.25 - 0.1, 1, 0.1], palm: [0.3, 0, 1], curl: OPEN })
  return stand({
    lean: [0.05, side * 0.2 * k, side * -0.1 * k],
    hips: [side * 0.24 * k, (bounce * 0.15 - 0.2) * k * k, 0],
    head: [0.03 + (1 - bounce) * 0.09, side * -0.12, side * 0.1],
    feet: [Math.max(side - 0.55, 0) * 0.45, Math.max(-side - 0.55, 0) * 0.45],
    right: beat ? high(side) : pump(side),
    left: other(beat ? high(-side) : pump(-side)),
  })
}

export const ACTIVITIES: Activity[] = [
  {
    id: "welcome", label: "Welcome", line: "Waves guests in as they arrive.", length: 6.5, still: 2, view: [-0.4, 6],
    robot: t => {
      const up = t > 0.4 && t < 5.2 ? 1 : 0
      return stand({ turn: -0.24, lean: [0, 0, up * -0.03], hips: [up * 0.08, -0.02, 0], head: [0, 0.1, up * 0.07], right: wave(t, up) })
    },
  },
  {
    id: "together", label: "Pose together", line: "Stands in with your guests, a new pose for every flash.", length: 8.4, still: 1.8, view: [0, 9.8],
    shots: [2.2, 4.5, 6.8], print: [0, 8, 9],
    robot: t => pick(t,
      embrace(t),
      t < 3.25 ? embrace(t) : stand({ lean: [0, 0, 0.05], hips: [0.12, -0.04, 0], head: [0, 0, 0.12], right: V_SIGN, left: other(V_SIGN) }),
      stand({ hips: [0, -0.02, 0], head: [-0.1, 0, 0], right: CHEER, left: other(CHEER) }),
    ),
    woman: { x: -2.35, z: 0.35, stance: t => pick(t,
      stand({ turn: 0.16, head: [0, 0, -0.1], lean: [0, 0, 0.03], right: { ...DOWN, at: [-1.05, 6.35, 0.45], elbow: [-1, 0, -0.5], fingers: [0.5, -0.7, 0.4], palm: [0.6, 0, -0.7] }, left: other(CLASP) }),
      stand({ turn: 0.1, head: [0, 0, -0.14], hips: [0.1, 0, 0], right: { ...V_SIGN, at: [-1.3, 8.4, 1.05] }, left: other(CLASP) }),
      stand({ turn: 0.1, head: [-0.14, 0, 0], right: { ...CHEER, at: [-1.6, 9.9, 0.4] }, left: other({ ...DOWN, at: [-1.12, 5.4, 0.2] }) }),
    ) },
    man: { x: 2.45, z: 0.35, stance: t => pick(t,
      stand({ turn: -0.16, head: [0, 0, 0.06], right: CLASP, left: other(DOWN) }),
      stand({ turn: -0.1, head: [0, 0, 0.12], right: CLASP, left: other({ ...V_SIGN, at: [-1.5, 8.5, 1.05] }) }),
      stand({ turn: -0.1, head: [-0.14, 0, 0], right: DOWN, left: other({ ...CHEER, at: [-1.6, 9.9, 0.4] }) }),
    ) },
  },
  {
    id: "selfie", label: "Take a selfie", line: "Holds the phone so everyone fits in.", length: 7, still: 2.5, view: [1.45, 9.6], holds: "phone",
    shots: [3, 5.2], print: [1.6, 8.5, 7.6],
    robot: t => {
      const lift = during(t, 0.2, 1.2)
      return stand({
        turn: -0.12, lean: [0, 0, -0.05], hips: [0.1, -0.03, 0], head: [-0.1, -0.3, t > 4 ? 0.16 : 0.04],
        right: lift < 0.5 ? DOWN : { at: [-2.3, 9.2, 1.75], elbow: [-0.6, -1, 0], fingers: [0.1, 1, 0.12], palm: [0.55, -0.12, -1], curl: GRIP },
        left: t > 4 ? other(V_SIGN) : other(DOWN),
      })
    },
    woman: { x: 2.35, z: 0.75, stance: t => stand({
      turn: -0.3, lean: [0, 0, 0.09], head: [-0.1, -0.2, 0.12], right: CLASP,
      left: other(t > 4 ? { ...V_SIGN, at: [-0.95, 7.9, 1.35] } : { ...CLASP, at: [-0.4, 6.35, 1] }),
    }) },
    man: { x: 4.0, z: -0.35, stance: t => stand({
      turn: -0.34, lean: [0, 0, 0.1], head: [-0.08, -0.2, 0.06], right: DOWN,
      left: other(t > 4 ? { ...CHEER, at: [-1.6, 9.6, 0.7] } : DOWN),
    }) },
  },
  {
    id: "photographer", label: "Take their photo", line: "Steps behind the camera and frames the shot.", length: 8, still: 2.6, view: [3, 10.8], holds: "camera",
    shots: [3, 5.6], print: [5.4, 8.45, 5.9], behind: true,
    robot: (t, solo) => {
      const up = t > 0.9 && t < 6.9
      const grip = (y: number, z: number): Hand => ({ at: [-0.8, y, z], elbow: [-0.75, -1, -0.1], fingers: [0.25, 0.75, 0.75], palm: [1, 0.05, -0.2], curl: GRIP })
      const h = up ? grip(9.2, 1.1) : grip(7.1, 1.4)
      return stand({
        turn: solo ? -0.2 : 0.92, lean: [up ? 0.05 : 0, 0, 0], hips: [0, up ? -0.1 : 0, 0], head: [up ? 0.04 : 0.12, 0, up && t > 4.2 ? 0.09 : 0], right: h, left: other(h),
      })
    },
    woman: { x: 4.45, z: 0.5, stance: t => stand({
      turn: -0.7, head: [0, -0.24, 0.08], lean: [0, 0, 0.03], hips: [-0.08, 0, 0],
      right: t > 4.2 ? { ...V_SIGN, at: [-1.35, 8.55, 0.95] } : { ...DOWN, at: [-1.05, 6.35, 0.45], elbow: [-1, 0, -0.5], fingers: [0.5, -0.7, 0.4], palm: [0.6, 0, -0.7] },
      left: other({ ...DOWN, at: [-1.1, 5.4, 0.2] }),
    }) },
    man: { x: 6.3, z: 0, stance: t => stand({
      turn: -0.76, head: [0, -0.22, 0.04], right: DOWN, left: other(t > 4.2 ? { ...V_SIGN, at: [-1.6, 8.65, 0.95] } : { ...CLASP, at: [-0.35, 6.4, 1.05] }),
    }) },
  },
  {
    id: "highfive", label: "High five", line: "Never leaves a guest hanging.", length: 6.4, still: 1.55, view: [1.7, 7.6],
    robot: t => {
      const hit = clap(t)
      return stand({ turn: 0.72, lean: [hit * 0.05, 0, 0], head: [-0.05, 0.05, 0], hips: [0, -0.04, hit * 0.05], left: onStage([1.6 - (1 - hit) * 0.45, 8.75 - (1 - hit) * 0.25, 0.2], [0.2, -1, -0.5], [-0.02 - (1 - hit) * 0.25, 1, 0], [1, 0, 0.1], OPEN) })
    },
    man: { x: 3.55, z: 0, stance: t => {
      const hit = clap(t)
      return stand({ turn: -0.78, lean: [hit * 0.06, 0, 0], head: [-0.06, -0.05, 0], right: onStage([1.88 + (1 - hit) * 0.45, 8.75 - (1 - hit) * 0.25, 0.2], [-0.2, -1, -0.5], [0.02 + (1 - hit) * 0.25, 1, 0], [-1, 0, 0.1], OPEN) })
    } },
  },
  {
    id: "guide", label: "Show the way", line: "Points guests towards the photo booth.", length: 6.5, still: 2.2, view: [0.9, 8.6],
    robot: t => {
      const out = t > 0.5 && t < 5.4
      const nod = Math.sin(t * 2.6) * 0.12
      return stand({
        turn: out ? 0.12 : -0.2, lean: [0.03, out ? 0.14 : 0, out ? 0.05 : 0], head: [0.02, out && t > 1.5 && t < 3.6 ? 0.65 : -0.15, 0], hips: [out ? 0.12 : 0, -0.03, 0],
        left: out ? { at: [3.35 + nod, 7.75 + nod, 1.05], elbow: [0.2, -1, -0.4], fingers: [1, 0.12, 0.3], palm: [0, 1, 0.55], curl: OPEN } : other(DOWN),
        right: out ? { at: [-0.35, 6.6, 1.1], elbow: [-1, -0.2, -0.4], fingers: [0.9, -0.1, 0.2], palm: [0.1, 0, -1], curl: RELAXED } : DOWN,
      })
    },
  },
  {
    id: "dance", label: "Dance", line: "Joins in when the music starts.", length: 8.7, still: 5.4, view: [0.05, 11],
    robot: t => ({ ...dancer(t, 0), turn: Math.sin(t * 0.7) * 0.25 }),
    woman: { x: -3.5, z: -0.1, stance: t => ({ ...dancer(t, 0.12, 0.8), turn: 0.4, feet: [0, 0] }) },
    man: { x: 3.65, z: -0.1, stance: t => ({ ...dancer(t, 0.07, 0.48), turn: -0.4 }) },
  },
  {
    id: "namaste", label: "Namaste", line: "Greets guests with folded hands and a bow.", length: 6, still: 2.4, view: [1.5, 7.4],
    robot: (t, solo) => {
      const up = t > 0.3 && t < 5
      const bow = during(t, 1.3, 2.1) - during(t, 3.1, 3.9)
      return stand({ turn: solo ? -0.2 : 0.62, lean: [bow * 0.34, 0, 0], hips: [0, 0, bow * -0.16], head: [bow * 0.24, 0, 0], ...(up && { right: PRAY, left: other(PRAY) }) })
    },
    woman: { x: 3.3, z: 0.1, stance: t => {
      const bow = during(t, 1.7, 2.4) - during(t, 3.3, 4)
      const pray = { ...PRAY, at: [-0.12, 7.6, 1.1] as V3 }
      return stand({ turn: -0.68, lean: [bow * 0.2, 0, 0], head: [bow * 0.26, 0, 0], right: pray, left: other(pray) })
    } },
  },
]

/** 1 when the palms touch, less as they draw back. Two high fives each time round. */
function clap(t: number) {
  const near = Math.min(Math.abs(t - 1.7), Math.abs(t - 4))
  return 1 - during(near, 0.18, 0.6)
}

/** What the lone robot in the opening scene does */
export const SOLO: ActivityId[] = ["welcome", "photographer", "namaste", "dance"]
