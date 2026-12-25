// Bonhomme de profil servant aux démonstrations. Il produit les mêmes points que MediaPipe :
// chaque démonstration est donc jugée par le vrai moteur dans tests/demo.test.js.
// Unité : le mètre environ. Sol à y = 0, l'axe y pointe vers le bas.

export const BODY = { torso: 0.5, arm: [0.3, 0.27], leg: [0.42, 0.42] };
const RAD = Math.PI / 180;

/** Coude ou genou : point à `l1` de a et `l2` de b. `bend` (1 ou -1) choisit le côté du pli. */
function joint(a, b, [l1, l2], bend) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 1e-4);
  const along = (l1 ** 2 - l2 ** 2 + d ** 2) / (2 * d);
  const off = Math.sqrt(Math.max(0, l1 ** 2 - along ** 2)) * bend;
  const ux = dx / Math.hypot(dx, dy), uy = dy / Math.hypot(dx, dy);
  return { x: a.x + ux * along - uy * off, y: a.y + uy * along + ux * off };
}

/**
 * near / far : membres du côté de la caméra et de l'autre. facing : 1 regarde à droite, -1 à gauche.
 * shift : décalage d'un côté, pour distinguer les deux jambes.
 * foot : rotation du pied en degrés (0 à plat, positif = talon levé).
 */
export function figure({ hip, shoulder, near, far, facing = 1 }) {
  const points = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));
  for (const [side, limb, visibility] of [[1, near, 1], [0, far, 0.9]]) {
    const { hand, ankle, elbow = 1, foot = 0, shift = 0 } = limb;
    const put = (i, p) => { points[i] = { x: p.x + shift, y: p.y, visibility }; };
    put(11 + side, shoulder);
    put(13 + side, joint(shoulder, hand, BODY.arm, elbow * facing));
    put(15 + side, hand);
    put(23 + side, hip);
    put(25 + side, joint(hip, ankle, BODY.leg, -facing));
    put(27 + side, ankle);
    const turn = ([x, y]) => ({
      x: ankle.x + facing * (x * Math.cos(foot * RAD) - y * Math.sin(foot * RAD)),
      y: ankle.y + x * Math.sin(foot * RAD) + y * Math.cos(foot * RAD),
    });
    put(29 + side, turn([-0.06, 0.06]));
    put(31 + side, turn([0.16, 0.07]));
  }
  // La tête prolonge le buste.
  const ux = (shoulder.x - hip.x) / BODY.torso, uy = (shoulder.y - hip.y) / BODY.torso;
  const head = { x: shoulder.x + ux * 0.26, y: shoulder.y + uy * 0.26 };
  points[7] = points[8] = { ...head, visibility: 1 };
  points[0] = { x: head.x - uy * 0.1 * facing, y: head.y + ux * 0.1 * facing, visibility: 1 };
  return points;
}

const smooth = (k) => k * k * (3 - 2 * k);

/** État de la démonstration à l'instant t : valeurs interpolées entre deux étapes, et consigne. */
export function sample({ steps }, t) {
  const next = steps.findIndex((s) => s.at > t);
  const b = steps.at(next), a = next > 0 ? steps[next - 1] : b;
  const ratio = b.at > a.at ? (t - a.at) / (b.at - a.at) : 1;
  const k = b.linear ? ratio : smooth(ratio);
  const mix = (u, v) => (Array.isArray(u) ? u.map((x, i) => mix(x, v[i])) : u + (v - u) * k);
  const pose = {};
  for (const key of Object.keys(a.pose)) pose[key] = mix(a.pose[key], b.pose[key]);
  const said = steps.slice(0, next > 0 ? next : steps.length).findLast((s) => s.say);
  return { pose, say: said?.say ?? '' };
}

export const length = ({ steps }) => steps.at(-1).at;
