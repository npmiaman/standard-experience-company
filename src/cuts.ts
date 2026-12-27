/* Subjects lifted off their backdrop from the photos in public/images. Same concept art, no new imagery.
   Name, full size, and the widths that exist in public/cuts. "Sliced" sides were cut by the edge of the photo and must touch an edge. */
export const CUTS = {
  "arrivals": { w: 1218, h: 1183, s: [620, 1000, 1218] }, // four guests, head to foot
  "arrivals-two": { w: 680, h: 1183, s: [420, 680] },
  "bot-five": { w: 640, h: 1132, s: [320, 640] },
  "bot-fold": { w: 534, h: 1235, s: [320, 534] },
  "bot-wave": { w: 573, h: 1241, s: [320, 573] },
  "bot-welcome": { w: 637, h: 1223, s: [320, 637] }, // nearly full length, can stand on a floor
  "couple": { w: 1564, h: 1284, s: [640, 1100, 1564] }, // sliced: bottom
  "duo": { w: 844, h: 1207, s: [420, 844] }, // a guest and Naman, arms folded. Sliced: bottom
  "experience-meet": { w: 854, h: 908, s: [480, 854] }, // sliced: bottom, right
  "five-bot": { w: 1339, h: 1325, s: [600, 1000, 1339] }, // hero pair, same box as five-guest
  "five-guest": { w: 1339, h: 1325, s: [600, 1000, 1339] },
  "friends": { w: 1600, h: 1207, s: [640, 1100, 1600] }, // sliced: bottom, right
  // the same picture in three layers of one box, so guests can step in beside him
  "friends-bot": { w: 1600, h: 1207, s: [640, 1100, 1600] },
  "friends-her": { w: 1600, h: 1207, s: [640, 1100, 1600] },
  "friends-them": { w: 1600, h: 1207, s: [640, 1100, 1600] },
  "group": { w: 1600, h: 871, s: [640, 1100, 1600] }, // sliced: bottom, right
  "occasions-group": { w: 1068, h: 871, s: [640, 1068] }, // sliced: bottom
  "party": { w: 1600, h: 1111, s: [640, 1100, 1600] }, // sliced: bottom, right
  "tie": { w: 1250, h: 1347, s: [480, 900, 1250] }, // sliced: bottom, left, right
} as const
export type CutName = keyof typeof CUTS
