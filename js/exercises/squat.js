import { createRepAnalyzer } from '../rep-engine.js';
import { BODY, figure } from '../figure.js';
import { distance, incline } from '../geometry.js';

// bottom : inclinaison maximale des cuisses en bas (90 = debout, 0 = à l'horizontale).
// lean   : inclinaison minimale du buste (90 = droit, 0 = à plat).
// heels  : montée tolérée des talons, en longueurs de jambe.
const LEVELS = {
  easy: { bottom: 22, lean: 30, heels: 0.045 },
  standard: { bottom: 10, lean: 38, heels: 0.035 },
  strict: { bottom: 0, lean: 45, heels: 0.025 },
};

const STANDING = 75;    // inclinaison des cuisses, jambes tendues
const BASELINE = 0.15;  // vitesse de mise à jour de la hauteur des pieds au repos
const ids = (side) => ({
  shoulder: 11 + side, hip: 23 + side, knee: 25 + side, ankle: 27 + side, heel: 29 + side, toe: 31 + side,
});

function measure(points, memory) {
  const legs = [0, 1].map((side) =>
    Object.fromEntries(Object.entries(ids(side)).map(([name, i]) => [name, points[i]])));
  const seen = (leg) => [leg.shoulder, leg.hip, leg.knee].every((p) => p.visibility > 0.5) && leg.ankle.visibility > 0.35;
  if (!legs.some(seen)) return null;

  const torso = distance(legs[0].shoulder, legs[0].hip);
  if (torso < 0.02) return null;

  // De trois quarts, la jambe tournée vers la caméra paraît tendue alors qu'elle est pliée :
  // on fait la moyenne des deux, en comptant moins une jambe mal vue.
  const weights = legs.map((leg) => Math.min(leg.knee.visibility, leg.ankle.visibility) ** 2);
  const mean = (f) => (f(legs[0], 0) * weights[0] + f(legs[1], 1) * weights[1]) / (weights[0] + weights[1]);

  const thigh = mean(({ hip, knee }) =>
    Math.atan2(knee.y - hip.y, Math.abs(knee.x - hip.x)) * (180 / Math.PI));
  const length = mean((leg) => distance(leg.hip, leg.knee) + distance(leg.knee, leg.ankle));

  const feet = legs.flatMap(({ heel, ankle, toe }) => [heel.y, ankle.y, toe.y]);
  if (!memory.feet) Object.assign(memory, { feet, length });
  else if (thigh > STANDING) {
    memory.feet = memory.feet.map((y, i) => y + (feet[i] - y) * BASELINE);
    memory.length += (length - memory.length) * BASELINE;
  }
  // Talon décollé : talon et cheville montent, la pointe reste au sol.
  const rise = (i) => (memory.feet[i] - feet[i]) / memory.length;
  const heels = mean((_, side) => Math.min(rise(side * 3), rise(side * 3 + 1)) - Math.max(0, rise(side * 3 + 2)));

  return {
    thigh,
    heels,
    trunk: mean((leg) => incline(leg.shoulder, leg.hip)),
    upright: mean((leg) => leg.ankle.y - leg.shoulder.y) > 0,
    shoulderSpread: distance(points[11], points[12]) / torso,
  };
}

function positionHint(m) {
  if (!m.upright || m.trunk < 15) return 'Mets-toi debout';
  // Accroupi, le buste penché paraît plus court : on ne juge l'orientation que debout.
  if (m.thigh > STANDING && m.shoulderSpread > 0.7) return 'Place-toi de profil par rapport au téléphone';
  return null;
}

const demo = {
  view: [-1.1, 1.1, -1.95],
  still: 2200,
  steps: [
    { at: 0, say: 'Debout, jambes tendues', pose: { thigh: 88, shin: 88, trunk: 88, reach: 0 } },
    { at: 900, say: 'Descends, fesses en arrière, buste redressé', pose: { thigh: 88, shin: 88, trunk: 88, reach: 0 } },
    { at: 2200, say: 'Cuisses à l’horizontale, talons au sol', pose: { thigh: -4, shin: 62, trunk: 60, reach: 1 } },
    { at: 2800, say: 'Remonte jusqu’à tendre les jambes', pose: { thigh: -4, shin: 62, trunk: 60, reach: 1 } },
    { at: 4000, pose: { thigh: 88, shin: 88, trunk: 88, reach: 0 } },
  ],
  points({ thigh, shin, trunk, reach }) {
    const RAD = Math.PI / 180;
    const go = (p, length, deg, way) => ({
      x: p.x + way * length * Math.cos(deg * RAD), y: p.y - length * Math.sin(deg * RAD),
    });
    const ankle = { x: 0, y: -0.08 };
    const knee = go(ankle, BODY.leg[1], shin, 1);
    const hip = go(knee, BODY.leg[0], thigh, -1);
    const shoulder = go(hip, BODY.torso, trunk, 1);
    // Les bras montent devant pour équilibrer.
    const hand = go(shoulder, 0.55, -85 + 85 * reach, 1);
    return figure({ hip, shoulder, near: { hand, ankle }, far: { hand, ankle, shift: 0.05 } });
  },
};

export default {
  id: 'squat',
  name: 'Squats',
  title: 'squats',
  unit: 'squats',
  feminine: false,
  goal: 10,
  people: 1,
  dose: { reprise: [2, 8], normal: [3, 10], avance: [4, 6], unit: 'reps', sides: false, rest: 90 },
  coach: {
    family: 'Force des jambes',
    why: 'La base de force des cuisses et des fessiers, à charger progressivement.',
    gear: 'aucun ; haltères ou barre pour progresser',
    impact: 0,
    easier: 's’asseoir sur une chaise et se relever',
    harder: 'haltères ou barre : à vide, il devient vite trop facile',
    avoid: 'douleur au genou ou dans le bas du dos',
  },
  levels: LEVELS,
  demo,
  setup: [
    'Pose le téléphone à la verticale, à hauteur de genou ou de hanche, à 2 ou 3 mètres, bien immobile.',
    'Place-toi de profil, le corps entier dans l’image, pieds compris.',
    'Tiens-toi debout, jambes tendues : le comptage démarre tout seul.',
  ],
  rules: [
    'Descendre jusqu’à avoir les cuisses à l’horizontale',
    'Remonter jambes tendues',
    'Garder le buste redressé',
    'Garder les talons au sol',
    'Non vérifiés, car invisibles de profil : les genoux qui rentrent et l’arrondi du dos',
  ],

  aiNote: '"minAngle" est l’inclinaison des cuisses au plus bas, en degrés : 90 debout, 0 à l’horizontale, négatif en dessous. Les genoux qui rentrent et l’arrondi du dos ne sont pas mesurés.',
  detail: ({ minAngle, durationMs }) => {
    const depth = minAngle ? `cuisses ${Math.abs(minAngle)}° ${minAngle > 0 ? 'au-dessus' : 'sous'} l’horizontale` : 'cuisses à l’horizontale';
    return `${depth} · ${(durationMs / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} s`;
  },

  createAnalyzer: (level) => createRepAnalyzer(squatSpec(level)),
};

function squatSpec(level = 'standard') {
  const { bottom, lean, heels } = LEVELS[level];
  return {
    measure,
    positionHint,
    primary: (m) => m.thigh,
    limits: { top: STANDING, start: 65, bottom, ignore: 55 },
    notVisibleHint: 'Je ne vois pas ton corps en entier',
    startHint: 'Tiens-toi debout, jambes tendues',
    depthFault: { id: 'depth', label: 'Pas assez bas', say: 'Descends plus bas' },
    extensionFault: { id: 'extension', label: 'Jambes pas tendues en haut', say: 'Tends les jambes' },
    checks: [
      { id: 'heels', label: 'Talons décollés', say: 'Garde les talons au sol', minMs: 250, test: (m) => m.heels > heels },
      { id: 'lean', label: 'Buste trop penché', say: 'Redresse le buste', minMs: 250, test: (m) => m.trunk < lean },
    ],
  };
}
