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

// Durées réelles, jouées au ralenti. `hand` et `other` : mains par rapport aux épaules, en
// longueurs de buste ; `front` et `rear` : chevilles ; `lean` : buste vers l'arrière ;
// `tilt` : pente du javelot. Repères chiffrés, lanceurs de niveau mondial :
//   - lâcher : coude 151-160°, buste penché d'environ 30° vers l'avant, bras à 40° et
//     avant-bras à 55° au-dessus de l'horizontale, javelot à 35-40° ;
//   - genou arrière vers 120° à sa pose, genou avant 158-178° à la sienne ;
//   - 100 à 140 ms entre la pose du pied avant et le lâcher, puis rattrapage sur l'autre jambe.
// Sources : Campos et al. (New Studies in Athletics, 2004), rapport biomécanique IAAF Londres
// 2017 (javelot femmes), D. Poppe (AEIFA, d'après Jonath et al.).
const RELEASE = 790;
const back = { hand: [-1.1, -0.12], other: [0.9, 0.15], tilt: 22, toes: 0 };
const demo = {
  view: [-2.15, 2.15, -2.2],
  speed: 0.15,
  cut: true,
  still: 670,
  steps: [
    { at: 0, say: 'Bras allongé derrière, buste en arrière', pose: { ...back, hip: [-1.05, -0.85], lean: 12, front: [-1.25, -0.08], rear: [-0.8, -0.3], heel: 0 } },
    { at: 150, pose: { ...back, hip: [-1.03, -0.85], lean: 13, front: [-1.25, -0.08], rear: [-0.76, -0.32], heel: 0 } },
    { at: 300, linear: true, pose: { ...back, hip: [-0.78, -0.88], lean: 19, front: [-0.95, -0.3], rear: [-0.48, -0.25], heel: 0 } },
    { at: 450, linear: true, say: 'Pose vite le pied avant, jambe tendue', pose: { ...back, hip: [-0.5, -0.79], lean: 24, front: [-0.12, -0.32], rear: [-0.35, -0.08], heel: 0 } },
    { at: 670, linear: true, say: 'Coude haut, puis bras tendu au lâcher', pose: { ...back, other: [0.8, 0], tilt: 26, hip: [0.1, -0.735], lean: 16, front: [0.62, -0.09], rear: [-0.33, -0.12], heel: 25, toes: -15 } },
    { at: 730, linear: true, pose: { hand: [-0.75, 0.55], other: [0.55, -0.25], tilt: 33, toes: 0, hip: [0.22, -0.79], lean: 1, front: [0.62, -0.08], rear: [-0.24, -0.14], heel: 40 } },
    { at: 762, linear: true, pose: { hand: [0, 0.98], other: [0.4, -0.4], tilt: 35, toes: 0, hip: [0.29, -0.83], lean: -14, front: [0.62, -0.08], rear: [-0.15, -0.15], heel: 45 } },
    { at: RELEASE, linear: true, pose: { hand: [0.76, 0.82], other: [0.3, -0.45], tilt: 36, toes: 0, hip: [0.36, -0.87], lean: -28, front: [0.62, -0.08], rear: [-0.05, -0.16], heel: 50 } },
    { at: 930, linear: true, say: 'Rattrape-toi sur l’autre jambe', pose: { hand: [0.75, -0.4], other: [0.2, -0.5], tilt: 36, toes: 0, hip: [0.6, -0.885], lean: -32, front: [0.62, -0.08], rear: [0.42, -0.32], heel: 40 } },
    { at: 1130, linear: true, pose: { hand: [0.55, -0.85], other: [0, -0.7], tilt: 36, toes: 40, hip: [1, -0.77], lean: -34, front: [0.68, -0.18], rear: [1.25, -0.08], heel: 0 } },
    { at: 1350, pose: { hand: [0.55, -0.85], other: [0, -0.8], tilt: 36, toes: 55, hip: [1.12, -0.78], lean: -26, front: [0.8, -0.3], rear: [1.25, -0.08], heel: 0 } },
  ],
  ...(() => {
    const parts = ({ hip: [x, y], lean, hand, other, front, rear, heel, toes }) => {
      const hip = { x, y };
      const angle = lean * Math.PI / 180;
      const shoulder = { x: x - BODY.torso * Math.sin(angle), y: y - BODY.torso * Math.cos(angle) };
      const from = ([hx, up]) => ({ x: shoulder.x + hx * BODY.torso, y: shoulder.y - up * BODY.torso });
      return {
        hip,
        shoulder,
        near: { hand: from(hand), ankle: { x: rear[0], y: rear[1] }, foot: heel },
        far: { hand: from(other), ankle: { x: front[0], y: front[1] }, foot: toes },
      };
    };
    return {
      points: (pose) => figure(parts(pose)),
      /** Le javelot, tenu puis lâché. */
      prop(pose, t) {
        const { hand } = parts(pose).near;
        const released = parts(sample(demo, RELEASE).pose).near.hand;
        const flight = Math.max(0, t - RELEASE) * 0.02;
        const slope = pose.tilt * Math.PI / 180;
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
