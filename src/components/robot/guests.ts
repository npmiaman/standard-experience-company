/** Two faceless figures in evening wear who join the robot. The stage lights them up when they are needed. */
import { Color, CylinderGeometry, DoubleSide, Group, MeshPhysicalMaterial, SphereGeometry } from "three"
import { add, ball, hoop, Rig } from "./rig"
import { bell, loft, seam, toFront } from "./shape"
import type { Shape } from "./shape"

const HEAD: Shape = {
  open: false,
  rings: [
    [0.76, 0.01, 0.01, -0.05], [0.735, 0.2, 0.23, -0.05], [0.6, 0.4, 0.48, -0.05], [0.32, 0.5, 0.6, -0.03], [0.02, 0.485, 0.585, 0],
    [-0.28, 0.42, 0.5, 0.05], [-0.54, 0.3, 0.36, 0.12], [-0.7, 0.17, 0.2, 0.17], [-0.74, 0.01, 0.01, 0.18],
  ],
  bend: p => {
    if (p.z < 0.2) return
    p.z += 0.1 * bell(p.x, 0.075) * bell(p.y + 0.14, 0.13) + 0.02 * bell(p.x, 0.2) * bell(p.y + 0.4, 0.07)
    p.z -= 0.022 * (bell(p.x - 0.2, 0.12) + bell(p.x + 0.2, 0.12)) * bell(p.y - 0.03, 0.1)
  },
}
/** A cap of hair: low at the nape, high at the forehead */
const hair = (nape: number): Shape => ({
  rings: [[0.86, 0.01, 0.01, -0.09], [0.83, 0.24, 0.27, -0.09], [0.68, 0.45, 0.54, -0.09], [0.38, 0.55, 0.655, -0.07], [0.08, 0.54, 0.63, -0.06], [nape, 0.44, 0.52, -0.08]],
  bend: p => { p.y += toFront(p.z + 0.02) * Math.max(0.5 - p.y, 0) * 0.86 },
})

const BUST: Shape = { rings: [[9.4, 0.2, 0.2, -0.04], [9.0, 0.205, 0.21, -0.04], [8.78, 0.27, 0.25, -0.04], [8.6, 0.52, 0.31, -0.03], [8.4, 0.8, 0.35, 0], [8.0, 0.8, 0.4, 0.02]] }
const BODICE: Shape = {
  square: 2.15,
  rings: [[8.42, 0.8, 0.375, 0], [8.1, 0.83, 0.44, 0.02], [7.7, 0.78, 0.5, 0.04], [7.2, 0.66, 0.43, 0.02], [6.7, 0.57, 0.38, 0], [6.35, 0.6, 0.4, 0]],
  bend: p => {
    if (p.z > 0) p.z += 0.09 * (bell(p.x - 0.32, 0.25) + bell(p.x + 0.32, 0.25)) * bell(p.y - 7.78, 0.3)
    p.y -= 0.2 * bell(p.x, 0.36) * toFront(p.z) * Math.max((p.y - 8) / 0.42, 0)
  },
}
const SKIRT: Shape = {
  rings: [[6.75, 0.55, 0.37], [6.3, 0.66, 0.46], [5.7, 0.83, 0.6], [4.8, 0.92, 0.7], [3.4, 1.04, 0.84], [1.8, 1.22, 1.04], [0.08, 1.42, 1.28]],
  bend: p => {
    const drop = Math.min(Math.max((6.2 - p.y) / 6, 0), 1)
    const fold = 1 + 0.05 * drop * Math.sin(Math.atan2(p.x, p.z) * 15)
    p.x *= fold
    p.z *= fold
  },
}
const JACKET: Shape = {
  square: 2.25,
  rings: [[8.92, 0.28, 0.27, -0.04], [8.76, 0.42, 0.33, -0.04], [8.58, 0.8, 0.4, -0.02], [8.28, 0.98, 0.48, 0], [7.7, 0.98, 0.55, 0.02], [6.9, 0.85, 0.5, 0], [6.3, 0.84, 0.52, 0]],
}
/** The lower half follows the hips, so it stays over the trousers when he moves */
const HEM: Shape = { square: 2.25, rings: [[6.55, 0.82, 0.49, 0], [6.3, 0.86, 0.54, 0], [5.6, 0.98, 0.74, 0.04], [4.7, 1.08, 0.94, 0.08]] }
const TROUSER: Shape = { rings: [[5.6, 0.46, 0.5, 0, 0.45], [4.6, 0.44, 0.47, 0, 0.48], [3.2, 0.35, 0.38, 0, 0.51], [1.6, 0.29, 0.33, 0, 0.53], [0.34, 0.27, 0.31, 0, 0.53]] }
const SHOE: Shape = {
  square: 2.4,
  open: false,
  rings: [[0.44, 0.01, 0.01], [0.42, 0.17, 0.22], [0.3, 0.22, 0.45, 0.13], [0.12, 0.235, 0.62, 0.26], [0, 0.22, 0.6, 0.26], [0, 0.01, 0.01, 0.26]],
}
const SLEEVE: Shape = { rings: [[0.36, 0.01, 0.01], [0.34, 0.12, 0.13], [0.24, 0.225, 0.245], [0.02, 0.285, 0.31], [-0.5, 0.25, 0.27], [-1.0, 0.215, 0.23], [-1.45, 0.195, 0.205]] }
const CUFF: Shape = { rings: [[0.03, 0.19, 0.2], [-0.5, 0.2, 0.21], [-1, 0.175, 0.185], [-1.36, 0.16, 0.168]] }
const slim = (shape: Shape, k: number): Shape => ({ ...shape, rings: shape.rings.map(([y, x, z]) => [y, x * k, z * k]) })

function wardrobe() {
  const all: { m: MeshPhysicalMaterial; color: Color; sheen: number; coat: number }[] = []
  const cloth = (color: string, roughness: number, sheen = 0, metalness = 0, coat = 0) => {
    const m = new MeshPhysicalMaterial({ color, roughness, metalness, sheen, sheenRoughness: 0.45, sheenColor: new Color(color).lerp(new Color("#fff"), 0.35), clearcoat: coat, clearcoatRoughness: 0.35, side: DoubleSide })
    all.push({ m, color: m.color.clone(), sheen, coat })
    return m
  }
  /** Brings the stage light on this figure up or down, 0 to 1 */
  const light = (level: number) => {
    for (const { m, color, sheen, coat } of all) {
      m.color.copy(color).multiplyScalar(level)
      m.specularIntensity = level
      m.sheen = sheen * level
      m.clearcoat = coat * level
    }
  }
  return { cloth, light }
}

export function createWoman() {
  const { cloth, light } = wardrobe()
  const skin = cloth("#a56f4b", 0.5)
  const silk = cloth("#0e5a45", 0.42, 1)
  const gold = cloth("#d9ae62", 0.3, 0, 1)
  const black = cloth("#17110f", 0.4, 0.4)
  const rig = new Rig(0.9, skin, skin)
  const { body: torso } = rig.chest
  add(torso, loft(BUST, 56), skin)
  add(torso, loft(BODICE, 64), silk)
  add(rig.hips.body, loft(SKIRT, 180, 6), silk)
  // A gold border runs from the shoulder across the bodice and down the skirt
  add(torso, seam(BODICE, [0.03, 0.75], [0.97, -0.75], 0.004, 0.028), gold)
  add(rig.hips.body, seam(SKIRT, [0.08, -0.75], [0.995, 0.35], 0.03, 0.03), gold)
  const head = new Group()
  head.position.y = 9.98
  rig.head.body.add(head)
  add(head, loft(HEAD, 64, 6), skin)
  add(head, loft(hair(-0.38), 56, 6), black)
  const bun = new SphereGeometry(0.33, 32, 24)
  bun.scale(1, 0.92, 0.85)
  add(head, bun, black, [0, -0.08, -0.78])
  for (const side of [-1, 1]) {
    ball(head, 0.055, gold, [side * 0.5, -0.2, 0.02])
    ball(head, 0.085, gold, [side * 0.5, -0.34, 0.02])
  }
  for (const { upper, fore } of rig.arms) {
    add(upper, loft(slim(SLEEVE, 0.74), 36), skin)
    add(upper, loft({ rings: SLEEVE.rings.slice(0, 5).map(([y, x, z]) => [y * 0.9 + 0.02, x * 0.8, z * 0.8]) }, 36), silk)
    ball(fore, 0.15, skin)
    add(fore, loft(slim(CUFF, 0.76), 36), skin)
    for (let i = 0; i < 4; i++) hoop(fore, 0.15, 0.016, gold, [0, -1.2 - i * 0.045, 0])
  }
  rig.root.scale.setScalar(0.9)
  return { rig, light }
}

export function createMan() {
  const { cloth, light } = wardrobe()
  const skin = cloth("#8c5a3b", 0.5)
  const wool = cloth("#1c2a4d", 0.7, 1)
  const trousers = cloth("#12161f", 0.8, 0.7)
  const gold = cloth("#d9ae62", 0.3, 0, 1)
  const leather = cloth("#0d0c0c", 0.35, 0, 0, 1)
  const black = cloth("#120e0d", 0.45, 0.4)
  const rig = new Rig(1.05, skin, skin)
  const { body: torso } = rig.chest
  add(torso, new CylinderGeometry(0.23, 0.26, 0.9, 32), skin, [0, 9.1, -0.04])
  add(torso, loft(JACKET, 72), wool)
  add(rig.hips.body, loft(HEM, 72), wool)
  add(torso, new CylinderGeometry(0.28, 0.3, 0.26, 40, 1, true), wool, [0, 9.0, -0.04])
  add(torso, seam(JACKET, [0.06, 0], [1, 0], 0.002, 0.006), trousers)
  add(rig.hips.body, seam(HEM, [0, 0], [1, 0], 0.002, 0.006), trousers)
  for (let i = 0; i < 5; i++) ball(torso, 0.036, gold, [0.07, 8.3 - i * 0.42, [0.485, 0.545, 0.56, 0.545, 0.525][i]])
  const head = new Group()
  head.position.y = 10.02
  rig.head.body.add(head)
  add(head, loft(HEAD, 64, 6), skin)
  add(head, loft(hair(-0.26), 56, 6), black)
  for (const side of [-1, 1]) {
    const ear = new SphereGeometry(0.12, 20, 14)
    ear.scale(0.45, 1, 0.7)
    add(head, ear, skin, [side * 0.51, -0.05, -0.02])
  }
  rig.addLegs((thigh, shin, foot) => {
    // Trousers hang straight, so both halves are cut from the same shape and overlap at the knee
    add(thigh, loft({ rings: TROUSER.rings.slice(0, 3) }, 48), trousers)
    ball(thigh, 0.355, trousers, [0.51, 3.2, 0])
    add(shin, loft({ rings: TROUSER.rings.slice(2) }, 48), trousers)
    add(foot, loft(SHOE, 44, 5), leather, [0.53, 0, 0])
  })
  for (const { upper, fore } of rig.arms) {
    add(upper, loft(SLEEVE, 44), wool)
    ball(fore, 0.2, wool)
    add(fore, loft(CUFF, 44), wool)
  }
  rig.root.scale.setScalar(0.97)
  return { rig, light }
}
