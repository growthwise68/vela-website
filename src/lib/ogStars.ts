// Fixed, hard-coded star-field positions for the night-sky share-image
// background (src/lib/ogImage.tsx) — generated once (Python, seeded RNG) and
// pasted in as literals, deliberately NOT computed with Math.random() at
// render time, so every build produces an identical image. Each tuple is
// [x, y, sizePx, opacity] in the 1200x630 card's own coordinate space. The
// generator kept most points out of the zone where title text sits (roughly
// x 40–900, y 60–560), letting only a sparse ~15% of candidates there
// through, so the sky stays dense at the edges without crowding the text.

export const SMALL_STARS: [number, number, number, number][] = [
  [1023, 414, 2, 0.46], [349, 596, 1, 0.52], [1086, 24, 1, 0.26], [604, 16, 1, 0.45],
  [1136, 95, 1, 0.58], [943, 582, 1, 0.33], [22, 253, 1, 0.24], [78, 467, 2, 0.5],
  [1174, 311, 1, 0.21], [1052, 178, 2, 0.38], [15, 85, 1, 0.56], [1119, 453, 1, 0.3],
  [199, 609, 1, 0.47], [1163, 522, 2, 0.41], [59, 35, 1, 0.29], [1008, 68, 1, 0.53],
  [931, 27, 1, 0.35], [1192, 215, 1, 0.48], [45, 574, 1, 0.22], [1147, 165, 2, 0.44],
  [883, 605, 1, 0.31], [12, 338, 2, 0.5], [1101, 59, 1, 0.27], [1180, 388, 1, 0.39],
  [992, 548, 1, 0.46], [62, 136, 1, 0.33], [1039, 288, 1, 0.58], [128, 20, 1, 0.24],
  [1166, 460, 1, 0.51], [850, 18, 1, 0.28], [1123, 530, 2, 0.36], [35, 441, 1, 0.45],
  [1073, 128, 1, 0.5], [970, 600, 1, 0.29], [1198, 70, 1, 0.41], [100, 589, 1, 0.33],
  [1152, 243, 1, 0.55], [8, 190, 1, 0.26], [1095, 390, 2, 0.48], [919, 60, 1, 0.37],
  [1181, 480, 1, 0.3], [55, 112, 1, 0.52], [1140, 507, 1, 0.42], [750, 580, 1, 0.25],
  [1140, 350, 2, 0.47], [20, 20, 1, 0.34], [1065, 560, 1, 0.5], [900, 605, 1, 0.28],
  [1189, 150, 1, 0.44], [660, 10, 1, 0.31], [1111, 230, 1, 0.53], [40, 300, 2, 0.4],
  [1176, 605, 1, 0.26], [980, 15, 1, 0.49], [1047, 490, 1, 0.35], [120, 60, 1, 0.57],
  [1203, 420, 1, 0.3], [820, 610, 1, 0.44], [1131, 10, 1, 0.38], [70, 530, 2, 0.46],
  [1083, 348, 1, 0.27], [550, 605, 1, 0.5], [1158, 95, 1, 0.33], [5, 420, 1, 0.41],
  [1012, 232, 1, 0.56], [1198, 560, 1, 0.29],
];

export const GOLD_STARS: [number, number, number, number][] = [
  [1152, 140, 3, 0.75], [1050, 400, 3, 0.68], [40, 70, 3, 0.6], [1195, 320, 3, 0.72],
  [980, 540, 3, 0.65], [15, 500, 3, 0.58], [1110, 540, 3, 0.7],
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
