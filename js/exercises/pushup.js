import { createRepAnalyzer } from '../rep-engine.js';
import { BODY, figure } from '../figure.js';
import { angle, belowLine, bestSide, distance, incline, sideJoints } from '../geometry.js';

// bottom : flexion maximale du coude pour valider la profondeur.
// hips   : écart toléré par rapport à un corps parfaitement droit.
const LEVELS = {
  easy: { bottom: 110, hips: 32 },
  standard: { bottom: 98, hips: 25 },
  strict: { bottom: 88, hips: 18 },
};

function measure(points, memory) {
  const side = (memory.side = bestSide(points, memory.side));
  const j = sideJoints(points, side);
  const armsSeen = [j.shoulder, j.elbow, j.wrist, j.hip].every((p) => p.visibility > 0.5);
  const legsSeen = [j.knee, j.ankle].every((p) => p.visibility > 0.35);
  if (!armsSeen || !legsSeen) return null;

  const torso = distance(j.shoulder, j.hip);
  if (torso < 0.02) return null;
  const bend = 180 - angle(j.shoulder, j.hip, j.ankle);
  return {
    side,
    elbow: angle(j.shoulder, j.elbow, j.wrist),
    knee: angle(j.hip, j.knee, j.ankle),
    // Positif : bassin qui tombe. Négatif : fesses en l'air.
    hips: belowLine(j.hip, j.shoulder, j.ankle) > 0 ? bend : -bend,
    incline: incline(j.shoulder, j.ankle),
    torsoIncline: incline(j.shoulder, j.hip),
    handsBelow: j.wrist.y > j.shoulder.y,
    shoulderSpread: distance(points[11], points[12]) / torso,
  };
}

function positionHint(m) {
  if (m.incline > 50 || m.torsoIncline > 60 || !m.handsBelow) return 'Mets-toi en position de pompe';
  if (m.shoulderSpread > 0.75) return 'Place-toi de profil par rapport au téléphone';
  return null;
}

// Le corps pivote autour des pieds : `height` est la hauteur des épaules.
const demo = {
  view: [-0.6, 1.75, -1.15],
  still: 1500,
  steps: [
    { at: 0, say: 'Bras tendus, corps bien droit', pose: { height: 0.597 } },
    { at: 900, say: 'Descends jusqu’à plier les coudes à 90°', pose: { height: 0.597 } },
    { at: 2000, say: 'Le corps reste droit, fesses alignées', pose: { height: 0.31 } },
    { at: 2400, say: 'Remonte jusqu’à tendre les bras', pose: { height: 0.31 } },
    { at: 3400, pose: { height: 0.597 } },
  ],
  points({ height }) {
    const ankle = { x: 1.27, y: -0.165 };
    const body = BODY.torso + BODY.leg[0] + BODY.leg[1] - 0.0002;
    const rise = height + ankle.y;
    const run = Math.sqrt(body ** 2 - rise ** 2);
    const at = (d) => ({ x: ankle.x - run * (d / body), y: ankle.y - rise * (d / body) });
    const limb = { hand: { x: 0, y: -0.03 }, ankle, foot: 75 };
    return figure({ hip: at(body - BODY.torso), shoulder: at(body), near: limb, far: { ...limb, shift: 0.04 }, facing: -1 });
  },
};

export default {
  id: 'pushup',
  name: 'Pompes',
  title: 'pompes',
  unit: 'pompes',
  feminine: true,
  goal: 10,
  people: 1,
  dose: { reprise: [2, 8], normal: [3, 12], avance: [4, 15], unit: 'reps', sides: false, rest: 60 },
  coach: {
    family: 'Haut du corps',
    why: 'Bras et épaules toniques, avec un travail de gainage en prime.',
    gear: 'aucun',
    impact: 0,
    easier: 'mains sur un banc',
    harder: 'pieds surélevés',
    avoid: 'douleur à l’épaule ou au poignet',
  },
  levels: LEVELS,
  demo,
  setup: [
    'Pose le téléphone au sol ou sur un support bas, à 2 ou 3 mètres, à l’horizontale.',
    'Place-toi de profil, le corps entier dans l’image, des mains aux pieds.',
    'Prends la position bras tendus : le comptage démarre tout seul.',
  ],
  rules: [
    'Descendre assez bas (coudes à environ 90°)',
    'Remonter bras tendus',
    'Garder le corps droit, sans creuser ni lever les fesses',
    'Garder les genoux décollés et les jambes tendues',
  ],

  aiNote: '"minAngle" est l’angle minimal du coude, en degrés.',
  detail: (rep) => `${rep.minAngle}° · ${(rep.durationMs / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} s`,

  createAnalyzer: (level) => createRepAnalyzer(pushupSpec(level)),
};

function pushupSpec(level = 'standard') {
  const { bottom, hips } = LEVELS[level];
  return {
    measure,
    positionHint,
    primary: (m) => m.elbow,
    // Sur vidéo réelle, des bras tendus sont mesurés entre 151 et 160°.
    limits: { top: 145, start: 130, bottom, ignore: 122 },
    notVisibleHint: 'Je ne vois pas ton corps en entier',
    startHint: 'Tends les bras pour démarrer',
    depthFault: { id: 'depth', label: 'Pas assez bas', say: 'Descends plus bas' },
    extensionFault: { id: 'extension', label: 'Bras pas tendus en haut', say: 'Tends les bras' },
    checks: [
      { id: 'knees', label: 'Genoux pliés ou au sol', say: 'Tends les jambes', minMs: 250, test: (m) => m.knee < 140 },
      { id: 'sag', label: 'Bassin qui tombe', say: 'Remonte le bassin', minMs: 250, test: (m) => m.knee >= 140 && m.hips > hips },
      { id: 'pike', label: 'Fesses trop hautes', say: 'Baisse les fesses', minMs: 250, test: (m) => m.knee >= 140 && m.hips < -hips },
    ],
  };
}
