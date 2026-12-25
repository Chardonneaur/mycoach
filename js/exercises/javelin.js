import { BODY, figure, sample } from '../figure.js';
import { createThrowAnalyzer, median, quantile } from '../throw-engine.js';

// arm  : ouverture minimale du coude à l'armé
// lean : inclinaison minimale du buste vers l'arrière
// knee : ouverture minimale du genou avant au moment du lâcher
// base : écart minimal des pieds, en longueurs de buste
const LEVELS = {
  easy: { arm: 125, lean: -5, knee: 125, base: 0.9 },
  standard: { arm: 140, lean: 3, knee: 140, base: 1.1 },
  strict: { arm: 150, lean: 8, knee: 152, base: 1.3 },
};

const round = (value, digits = 0) => (value === null ? null : Number(value.toFixed(digits)));

function evaluate({ frames, armedT, releaseT }) {
  const between = (from, to) => frames.filter((f) => f.t >= from && f.t <= to);
  const armed = between(armedT - 300, armedT).filter((f) => f.back && f.back.x < -0.6);
  const whip = frames.filter((f) => f.t > armedT && f.t < releaseT && f.front);
  const step = median(frames.slice(1).map((f, i) => f.t - frames[i].t));
  const slowMotion = step <= 13 && whip.length >= 4; // au moins 80 images par seconde
  return {
    armedT,
    releaseT,
    metrics: {
      arm: round(median(armed.map((f) => f.back.elbow))),
      hand: round(median(armed.map((f) => f.back.up)), 2),
      lean: round(quantile(armed.map((f) => f.leanBack), 0.75)),
      base: round(quantile(between(armedT - 150, releaseT).filter((f) => f.base !== null).map((f) => f.base), 0.9), 1),
      knee: round(median(between(armedT, releaseT + 100).filter((f) => f.frontLeg).map((f) => f.frontLeg.knee))),
      // Trop rapide et trop flou à 30 images/s : jugé seulement au ralenti.
      over: slowMotion ? round(Math.max(...whip.map((f) => Math.max(f.back.up, f.front.up))), 2) : null,
    },
  };
}

// Durées réelles, jouées au ralenti. `hand` et `other` : mains par rapport aux épaules,
// en longueurs de buste ; `front` et `rear` : chevilles ; `lean` : buste vers l'arrière.
const RELEASE = 1280;
const armed = { hand: [-1.12, 0], other: [0.85, 0.1], heel: 0 };
const demo = {
  view: [-1.75, 1.95, -2.15],
  speed: 0.25,
  cut: true,
  still: 850,
  steps: [
    { at: 0, say: 'Bras allongé derrière, buste en arrière', pose: { ...armed, hip: [0, -0.86], lean: 14, front: [0.2, -0.12], rear: [-0.2, -0.08] } },
    { at: 500, say: 'Pose le pied avant loin devant', pose: { ...armed, hip: [0, -0.86], lean: 16, front: [0.25, -0.18], rear: [-0.2, -0.08] } },
    { at: 750, say: 'La jambe avant reste tendue et bloque', pose: { ...armed, hip: [0.18, -0.794], lean: 14, front: [0.62, -0.08], rear: [-0.2, -0.08] } },
    { at: 1150, say: 'La main passe au-dessus de la tête', pose: { ...armed, hip: [0.22, -0.818], lean: 12, front: [0.62, -0.08], rear: [-0.2, -0.1], heel: 20 } },
    { at: 1200, linear: true, pose: { hand: [-0.5, 0.75], other: [0.6, -0.1], hip: [0.25, -0.833], lean: 2, front: [0.62, -0.08], rear: [-0.19, -0.12], heel: 30 } },
    { at: 1240, linear: true, pose: { hand: [0.15, 1.02], other: [0.45, -0.3], hip: [0.28, -0.847], lean: -5, front: [0.62, -0.08], rear: [-0.18, -0.14], heel: 40 } },
    { at: RELEASE, linear: true, pose: { hand: [0.8, 0.7], other: [0.3, -0.45], hip: [0.3, -0.854], lean: -12, front: [0.62, -0.08], rear: [-0.17, -0.15], heel: 45 } },
    { at: 1500, linear: true, say: 'Termine le geste sur la jambe avant', pose: { hand: [0.75, -0.5], other: [0.25, -0.5], hip: [0.36, -0.877], lean: -24, front: [0.62, -0.08], rear: [-0.05, -0.18], heel: 50 } },
    { at: 2100, pose: { hand: [0.5, -0.8], other: [0.2, -0.6], hip: [0.4, -0.888], lean: -18, front: [0.62, -0.08], rear: [0.05, -0.18], heel: 50 } },
  ],
  ...(() => {
    const parts = ({ hip: [x, y], lean, hand, other, front, rear, heel }) => {
      const hip = { x, y };
      const angle = lean * Math.PI / 180;
      const shoulder = { x: x - BODY.torso * Math.sin(angle), y: y - BODY.torso * Math.cos(angle) };
      const from = ([hx, up]) => ({ x: shoulder.x + hx * BODY.torso, y: shoulder.y - up * BODY.torso });
      return {
        hip,
        shoulder,
        near: { hand: from(hand), ankle: { x: rear[0], y: rear[1] }, foot: heel },
        far: { hand: from(other), ankle: { x: front[0], y: front[1] } },
      };
    };
    return {
      points: (pose) => figure(parts(pose)),
      /** Le javelot, tenu puis lâché. */
      prop(pose, t) {
        const { hand } = parts(pose).near;
        const released = parts(sample(demo, RELEASE).pose).near.hand;
        const flight = Math.max(0, t - RELEASE) * 0.011;
        const slope = 32 * Math.PI / 180;
        const [ux, uy] = [Math.cos(slope), -Math.sin(slope)];
        const grip = t <= RELEASE ? hand : { x: released.x + ux * flight, y: released.y + uy * flight };
        return [-1.05, 0.95].map((d) => ({ x: grip.x + ux * d, y: grip.y + uy * d }));
      },
    };
  })(),
};

export default {
  id: 'javelin',
  name: 'Lancers de javelot',
  title: 'lancers',
  unit: 'lancers',
  goal: 5,
  equipment: true,
  people: 4, // d'autres personnes peuvent être dans le champ, on suit la plus grande
  levels: LEVELS,
  demo,
  setup: [
    'Place le téléphone sur le côté, à hauteur de hanche, à 4 à 6 mètres. Il doit être immobile et à l’horizontale.',
    'Cadre la zone du lâcher : ton corps entier doit occuper au moins un tiers de la hauteur de l’image.',
    'Lance parallèlement à l’écran, sur place ou avec élan. Chaque lancer est repéré tout seul, puis revu au ralenti.',
    'Avec un vrai javelot, personne et aucun téléphone devant toi ni dans le secteur de lancer.',
  ],
  rules: [
    'Bras lanceur allongé derrière, main près de la hauteur d’épaule',
    'Buste incliné vers l’arrière avant de lancer',
    'Double appui assez large',
    'Jambe avant tendue, qui bloque au lâcher',
    'Main qui passe au-dessus de la tête (seulement avec une vidéo au ralenti)',
    'Le javelot lui-même n’est pas analysé : ni son angle, ni sa trajectoire, ni la distance',
  ],
  aiNote: 'Mesures en degrés : "arm" ouverture du coude à l’armé, "lean" inclinaison du buste vers l’arrière, "knee" genou avant au lâcher. En longueurs de buste : "hand" hauteur de la main à l’armé par rapport aux épaules, "base" écart des pieds, "over" hauteur maximale de la main pendant le lancer (null = non mesuré). Le javelot n’est pas analysé.',
  detail: ({ metrics: m }) => `bras ${m.arm}° · buste ${m.lean}° · genou ${m.knee}°`,

  createAnalyzer(level = 'standard') {
    const min = LEVELS[level];
    return createThrowAnalyzer({
      notVisibleHint: 'Je ne te vois pas en entier',
      tooFarHint: 'Rapproche le téléphone, tu es trop loin',
      evaluate,
      checks: [
        { id: 'arm', name: 'bras', value: 'arm', required: true, label: 'Bras pas assez allongé derrière', say: 'Allonge le bras derrière', test: (v) => v >= min.arm },
        { id: 'hand', name: 'main à l’armé', value: 'hand', required: true, label: 'Main trop basse à l’armé', say: 'Garde la main haute derrière', test: (v) => v >= -0.5 },
        { id: 'lean', name: 'buste', value: 'lean', required: true, label: 'Buste pas assez en arrière', say: 'Reste en arrière avant de lancer', test: (v) => v >= min.lean },
        { id: 'base', name: 'appuis', value: 'base', label: 'Double appui trop court', say: 'Pose le pied avant plus loin', test: (v) => v >= min.base },
        { id: 'knee', name: 'jambe avant', value: 'knee', required: true, label: 'Jambe avant qui plie', say: 'Bloque la jambe avant', test: (v) => v >= min.knee },
        { id: 'over', name: 'passage du bras', value: 'over', label: 'Bras qui passe trop bas', say: 'Passe la main au-dessus de la tête', test: (v) => v >= 0.45 },
      ],
    });
  },
};
