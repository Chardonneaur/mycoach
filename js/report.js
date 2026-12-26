const KEY = 'mycoach.sessions';

export function loadSessions() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? [];
  } catch {
    return [];
  }
}

export function saveSession(session) {
  try {
    localStorage.setItem(KEY, JSON.stringify([session, ...loadSessions()].slice(0, 100)));
  } catch (error) {
    console.warn('Séance non enregistrée', error);
  }
}

/** Complète une séance déjà enregistrée, repérée par sa date. */
export function updateSession(session) {
  try {
    localStorage.setItem(KEY, JSON.stringify(loadSessions().map((s) => (s.date === session.date ? session : s))));
  } catch (error) {
    console.warn('Séance non mise à jour', error);
  }
}

export function buildSession({ exercise, level, goal, reps, durationMs, source, equipment }) {
  const valid = reps.filter((r) => r.valid).length;
  return {
    version: 1,
    date: new Date().toISOString(),
    exercise: exercise.id,
    exerciseName: exercise.name,
    level,
    goal,
    source,
    ...(equipment && { equipment }),
    valid,
    rejected: reps.length - valid,
    completed: valid >= goal,
    durationMs: Math.round(durationMs),
    reps: reps.map(({ faults, keyframe, ...rep }) => ({ ...rep, faults: faults.map((f) => f.label) })),
  };
}

/** Texte prêt à coller dans une IA. */
export const toPrompt = (session, note) => `Tu es coach sportif. Voici une séance mesurée automatiquement par caméra.
Dis si la séance est validée (objectif : ${session.goal} exécutions correctes), puis donne les deux corrections les plus utiles.
${note} "faults" liste les raisons de refus.

${JSON.stringify(session, null, 2)}`;
