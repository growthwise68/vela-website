// Fixed, hard-coded star-field positions for the night-sky share-image
// background (src/lib/ogImage.tsx) — generated once (Python, seeded RNG) and
// pasted in as literals, deliberately NOT computed with Math.random() at
// render time, so every build produces an identical image. Each tuple is
// [x, y, sizePx, opacity] in the 1200x630 card's own coordinate space. The
// generator let only a sparse fraction of candidates through in the zone
// where title text sits (roughly x 40–900, y 60–560), so the sky stays
// dense at the edges without crowding the text; the small size of each dot
// (2–3px cream, 4px gold) relative to the 60–72px title text keeps any that
// do land near it from meaningfully interfering with legibility.

export const SMALL_STARS: [number, number, number, number][] = [
  [1047, 227, 2, 0.39], [1136, 442, 2, 0.72], [134, 598, 3, 0.53], [460, 55, 3, 0.74],
  [601, 437, 2, 0.61], [1155, 193, 2, 0.61], [392, 389, 3, 0.38], [1096, 445, 2, 0.56],
  [936, 378, 2, 0.46], [376, 257, 2, 0.59], [345, 358, 2, 0.54], [166, 579, 3, 0.71],
  [1025, 601, 2, 0.38], [642, 599, 3, 0.72], [718, 31, 2, 0.51], [247, 513, 2, 0.41],
  [1024, 90, 2, 0.55], [1133, 292, 2, 0.72], [1134, 293, 3, 0.54], [317, 92, 2, 0.65],
  [32, 504, 3, 0.43], [585, 12, 2, 0.54], [764, 587, 2, 0.78], [1063, 63, 2, 0.75],
  [1153, 409, 2, 0.53], [135, 203, 2, 0.55], [217, 8, 3, 0.42], [753, 493, 2, 0.8],
  [962, 499, 2, 0.49], [338, 536, 3, 0.51], [1120, 35, 3, 0.48], [1098, 562, 3, 0.5],
  [1017, 372, 3, 0.36], [723, 381, 2, 0.45], [11, 498, 3, 0.5], [896, 348, 3, 0.53],
  [356, 138, 3, 0.76], [307, 618, 2, 0.65], [276, 29, 2, 0.71], [406, 224, 2, 0.48],
  [500, 608, 2, 0.47], [866, 142, 3, 0.51], [946, 605, 3, 0.54], [1035, 141, 3, 0.42],
  [1053, 27, 2, 0.7], [16, 161, 2, 0.41], [254, 577, 2, 0.5], [1069, 551, 3, 0.57],
  [225, 581, 2, 0.46], [575, 51, 2, 0.58], [1158, 36, 2, 0.55], [1043, 532, 2, 0.66],
  [934, 528, 3, 0.71], [1047, 261, 3, 0.59], [539, 580, 2, 0.73], [288, 434, 2, 0.49],
  [500, 446, 3, 0.49], [341, 237, 2, 0.8], [738, 334, 2, 0.36], [1142, 477, 2, 0.67],
  [537, 423, 3, 0.61], [558, 25, 3, 0.39], [257, 472, 3, 0.54], [556, 140, 3, 0.46],
  [45, 264, 2, 0.68], [1136, 202, 3, 0.56], [923, 116, 3, 0.72], [119, 140, 3, 0.68],
  [531, 449, 2, 0.65], [585, 621, 2, 0.66], [558, 464, 2, 0.78], [1128, 339, 2, 0.37],
  [10, 351, 2, 0.39], [814, 31, 2, 0.49], [1091, 166, 3, 0.75], [1020, 161, 2, 0.68],
  [304, 52, 3, 0.75], [887, 525, 3, 0.69], [1172, 24, 3, 0.61], [478, 95, 2, 0.64],
  [1151, 59, 3, 0.36], [1096, 258, 2, 0.47],
];

export const GOLD_STARS: [number, number, number, number][] = [
  [955, 91, 4, 0.9], [1050, 568, 4, 0.9], [208, 558, 4, 0.9], [990, 278, 4, 0.9],
  [962, 525, 4, 0.9], [643, 601, 4, 0.9], [293, 32, 4, 0.9], [1007, 82, 4, 0.9],
  [1014, 295, 4, 0.9],
];

// One faint constellation in the right third of the card: five points
// joined by four straight lines, cream at low opacity.
export const CONSTELLATION_POINTS: [number, number][] = [
  [850, 110],
  [925, 190],
  [880, 310],
  [985, 370],
  [1060, 265],
];
