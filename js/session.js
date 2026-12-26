// Séance guidée : lecture du lien ?seance=…, enchaînement des étapes et bilan.
import { exercises } from './exercises/index.js';

const GAP = 60;    // secondes entre deux exercices
const READY = 5;   // secondes pour se placer avant un exercice chronométré
const ITEM = /^([a-z-]+):(\d{1,2})x(\d{1,3})(?:r(\d{1,3}))?$/;
const MAX_SETS = 10, MAX_ITEMS = 15;

export const sessionExercises = exercises.filter((e) => e.dose);

const code = (level) => (...ids) => ids.map((id) => {
  const { dose } = sessionExercises.find((e) => e.id === id);
  return `${id}:${dose[level].join('x')}`;
}).join(',');

/** Séances prêtes à l'emploi, proposées sur l'accueil et à l'IA. */
export const TEMPLATES = [
  {
    name: 'Reprise en douceur',
    when: 'Retour après une coupure, ou fatigue. Aucun saut.',
    code: code('reprise')('single-leg-bridge', 'calf-raise', 'soleus-raise', 'tibialis-raise', 'dead-bug', 'side-plank'),
  },
  {
    name: 'Force',
    when: 'Séance principale, une ou deux fois par semaine.',
    code: code('normal')('squat', 'split-squat', 'single-leg-rdl', 'calf-raise', 'side-plank'),
  },
  {
    name: 'Rebond et vitesse',
    when: 'Jambes fraîches, quand la force est installée et sans aucune douleur.',
    code: code('normal')('pogos', 'squat-jump', 'step-up', 'soleus-raise', 'plank'),
  },
  {
    name: 'Gainage',
    when: 'Courte et peu fatigante, possible un jour de footing.',
    code: code('normal')('plank', 'side-plank', 'dead-bug', 'knee-hold'),
  },
];

/** « squat:3x10,plank:3x40r30 » -> { items, errors }. r30 : repos en secondes, facultatif. */
export function parseSession(text) {
  const items = [], errors = [];
  for (const part of text.toLowerCase().split(',').map((p) => p.trim()).filter(Boolean)) {
    const [, id, sets, amount, rest] = ITEM.exec(part) ?? [];
    const exercise = sessionExercises.find((e) => e.id === id);
    if (!exercise || !(sets >= 1 && sets <= MAX_SETS) || !(amount >= 1) || items.length >= MAX_ITEMS) {
      errors.push(part);
      continue;
    }
    items.push({ exercise, sets: Number(sets), amount: Number(amount), rest: rest === undefined ? exercise.dose.rest : Number(rest) });
  }
  return { items, errors };
}

export const describe = ({ exercise: { dose }, sets, amount }) =>
  `${sets} × ${amount}${dose.unit === 's' ? ' s' : ''}${dose.sides ? ' de chaque côté' : ''}`;

/** Suite d'étapes : { type: 'work', … } ou { type: 'rest', seconds, next }. */
export function buildSteps(items) {
  const steps = [];
  items.forEach((item, index) => {
    const { dose } = item.exercise;
    for (let set = 1; set <= item.sets; set++) {
      (dose.sides ? ['gauche', 'droit'] : [null]).forEach((side, s) => {
        const work = { type: 'work', index, item, set, side };
        const pause = s > 0 ? 0 : set > 1 ? item.rest : index > 0 ? GAP : 0;
        const seconds = dose.unit === 's' ? Math.max(pause, READY) : pause;
        if (seconds) steps.push({ type: 'rest', index, seconds, next: work });
        steps.push(work);
      });
    }
  });
  return steps;
}

/** Durée approximative en minutes : 3 s par répétition. */
export const estimate = (items) => Math.max(1, Math.round(buildSteps(items).reduce((sum, step) =>
  sum + (step.type === 'rest' ? step.seconds : step.item.amount * (step.item.exercise.dose.unit === 's' ? 1 : 3)), 0) / 60));

/** `done` : étapes de travail terminées. `pain` : numéros des exercices arrêtés sur douleur. */
export function guidedReport({ items, done, pain, durationMs }) {
  const planned = buildSteps(items).filter((s) => s.type === 'work').length;
  return {
    version: 1,
    date: new Date().toISOString(),
    exercise: 'guided',
    exerciseName: items.length > 1 ? 'Séance guidée' : items[0].exercise.name,
    valid: done.length,
    goal: planned,
    completed: done.length === planned,
    durationMs: Math.round(durationMs),
    items: items.map((item, index) => ({
      id: item.exercise.id,
      name: item.exercise.name,
      planned: describe(item),
      setsDone: done.filter((s) => s.index === index).length,
      setsPlanned: item.sets * (item.exercise.dose.sides ? 2 : 1),
      ...(pain.has(index) && { stoppedByPain: true }),
    })),
  };
}

/** Bilan d'une ou plusieurs séances, prêt à coller dans une IA. */
export const guidedPrompt = (sessions) => `Voici mes séances MyCoach. Tiens-en compte pour choisir la prochaine.
Séances guidées : séries déclarées par moi, technique non vérifiée ; "setsDone" compte chaque côté séparément ; "effort" va de 1 à 10. "stoppedByPain" signale un exercice arrêté sur douleur : ne le repropose pas sans m'en parler.
Exercices à la caméra : "valid" compte les répétitions correctes.

${JSON.stringify(sessions, null, 2)}`;
