import * as React from "react"

/* Anybody is a variable face whose letters widen in a straight line from 50% to 150%.
   These are its advances (per 1000) at the two ends, so a line can be set to an exact
   width and height by arithmetic, with no measuring and no reflow. */
const ADV: Record<string, [number, number]> = {
  "A": [380, 1195], "B": [372, 1097], "C": [370, 1084], "D": [370, 1085], "E": [251, 962], "F": [250, 877], "G": [372, 1134], "H": [372, 1128], "I": [187, 513],
  "J": [368, 1087], "K": [383, 1025], "L": [254, 853], "M": [604, 1408], "N": [480, 1258], "O": [368, 1130], "P": [372, 1033], "Q": [368, 1130], "R": [376, 1074],
  "S": [375, 1100], "T": [310, 1069], "U": [372, 1137], "V": [386, 1116], "W": [609, 1610], "X": [404, 1102], "Y": [398, 1143], "Z": [254, 998],
  "0": [372, 971], "1": [328, 941], "2": [372, 1005], "3": [366, 1001], "4": [402, 955], "5": [366, 989], "6": [366, 1003], "7": [322, 903], "8": [366, 984], "9": [366, 1009],
  ",": [206, 494], "?": [390, 1009], "!": [220, 394], "-": [235, 754], ".": [190, 371], ":": [190, 382], "&": [484, 1275], "'": [146, 278], "’": [136, 326], " ": [100, 425],
}
/* The clear space each letter carries at its left and right in the widest setting. At the narrowest it is 6 for all of them.
   Lines are fitted by their ink, so an I and an N start on the same margin. */
const BEAR: Record<string, [number, number]> = {
  "A": [50, 48], "B": [70, 81], "C": [26, 55], "D": [70, 44], "E": [60, 73], "F": [49, 61], "G": [40, 98], "H": [70, 98], "I": [112, 121], "J": [44, 90], "K": [70, 12],
  "L": [70, 56], "M": [70, 97], "N": [70, 98], "O": [40, 43], "P": [70, 44], "Q": [40, 43], "R": [70, 50], "S": [48, 70], "T": [63, 64], "U": [66, 79], "V": [41, 46],
  "W": [27, 39], "X": [0, 0], "Y": [2, 0], "Z": [50, 77], "?": [57, 62], ".": [54, 68], ",": [33, 143], "!": [24, 18],
}
const NEAR = 6
/** Height of a capital, as a share of the font size. */
export const CAP = 0.675

/** Font size and letter width that make the ink of `text` exactly `w` wide with capitals `c` tall, or as near as the face allows.
    A line that is too long gets shorter; one that runs out of width grows, by an eighth at most. indent: what to pull it left by, in em. */
export function squeeze(text: string, w: number, c: number) {
  let lo = 0, hi = 0
  const caps = text.toUpperCase()
  for (const ch of caps) {
    const a = ADV[ch] ?? ADV.N
    lo += a[0]
    hi += a[1]
  }
  const l = BEAR[caps[0]]?.[0] ?? 60, r = BEAR[caps[caps.length - 1]]?.[1] ?? 60
  lo -= 2 * NEAR
  hi -= l + r
  let size = c / CAP
  let k = ((w / size) * 1000 - lo) / (hi - lo)
  if (k < 0) {
    k = 0
    size = (w / lo) * 1000
  }
  if (k > 1) {
    k = 1
    size = Math.min((w / hi) * 1000, size * 1.125)
  }
  return { size, stretch: 50 + k * 100, indent: (NEAR + (l - NEAR) * k) / 1000 }
}

/** t: the words. w: width in px the line must fill. c: height of its capitals in px (an upper limit: a long line gets shorter). */
export type Line = { t: string; w: number; c: number }

/** Poster type: every line is squeezed or stretched to stand beside whoever is in the picture. */
export function Poster({ lines, as: As = "h2", id, className = "", gap = 0.16, hidden }: { lines: Line[]; as?: "h1" | "h2" | "h3" | "p"; id?: string; className?: string; gap?: number; hidden?: boolean }) {
  return (
    <As className={"poster " + className} id={id} aria-hidden={hidden || undefined}>
      {lines.map((l, i) => {
        const { size, stretch, indent } = squeeze(l.t, l.w, l.c)
        return (
          <React.Fragment key={i}>
            <span style={{ fontSize: size, fontStretch: stretch + "%", marginLeft: -indent + "em", height: size * CAP, marginTop: i ? l.c * gap : 0 }}>{l.t}</span>{" "}
          </React.Fragment>
        )
      })}
    </As>
  )
}
