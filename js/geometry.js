// Indices des points MediaPipe Pose, [gauche, droite].
export const JOINTS = {
  shoulder: [11, 12],
  elbow: [13, 14],
  wrist: [15, 16],
  hip: [23, 24],
  knee: [25, 26],
  ankle: [27, 28],
};

const DEG = 180 / Math.PI;

/** Angle ABC en degrés (0 à 180). */
export function angle(a, b, c) {
  const v1x = a.x - b.x, v1y = a.y - b.y;
  const v2x = c.x - b.x, v2y = c.y - b.y;
  const cross = v1x * v2y - v1y * v2x;
  const dot = v1x * v2x + v1y * v2y;
  return Math.abs(Math.atan2(cross, dot)) * DEG;
}

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Inclinaison de AB par rapport à l'horizontale (0 = à plat, 90 = debout). */
export const incline = (a, b) =>
  Math.atan2(Math.abs(a.y - b.y), Math.abs(a.x - b.x)) * DEG;

/** Positif si p est sous la droite AB à l'image (l'axe y pointe vers le bas). */
export function belowLine(p, a, b) {
  if (Math.abs(b.x - a.x) < 1e-6) return 0;
  const lineY = a.y + ((p.x - a.x) / (b.x - a.x)) * (b.y - a.y);
  return p.y - lineY;
}

/** Les points normalisés sont étirés : on rétablit les proportions de l'image. */
export const toImageSpace = (landmarks, aspect) =>
  landmarks.map((p) => ({ x: p.x * aspect, y: p.y, visibility: p.visibility ?? 1 }));

/** Articulations d'un seul côté du corps (0 = gauche, 1 = droite). */
export const sideJoints = (landmarks, side) =>
  Object.fromEntries(Object.entries(JOINTS).map(([name, ids]) => [name, landmarks[ids[side]]]));

/** Côté le mieux vu, en restant sur le précédent si l'écart est faible. */
export function bestSide(landmarks, previous) {
  const score = [0, 1].map((side) =>
    Object.values(JOINTS).reduce((sum, ids) => sum + landmarks[ids[side]].visibility, 0));
  if (previous !== undefined && score[1 - previous] - score[previous] < 0.6) return previous;
  return score[1] > score[0] ? 1 : 0;
}
