// Écran de la séance guidée : une étape à la fois, avec voix, chrono et repos.
import { createDemo } from './demo.js';
import { beep, say } from './feedback.js';
import { buildSteps, describe } from './session.js';

const $ = (id) => document.getElementById(id);
const demo = createDemo({ canvas: $('guided-canvas'), caption: $('guided-caption'), button: $('guided-toggle') });
let current = null;

const side = (step) => (step.side ? `, côté ${step.side}` : '');

/** Lance la séance. `onEnd({ items, done, pain, durationMs })` est appelé à la fin ou à l'arrêt. */
export function startGuided(items, onEnd) {
  current = {
    items, onEnd, steps: buildSteps(items), position: -1, done: [], pain: new Set(),
    startedAt: performance.now(), timer: setInterval(tick, 200),
  };
  keepAwake();
  advance();
}

function advance() {
  const c = current;
  do c.position++; while (c.steps[c.position] && c.pain.has(c.steps[c.position].index));
  const step = c.steps[c.position];
  if (!step) return end();

  const work = step.next ?? step;
  const { exercise, sets, amount } = work.item;
  const timed = exercise.dose.unit === 's';
  const resting = step.type === 'rest';
  const seconds = resting ? step.seconds : timed ? amount : null;
  c.endsAt = seconds && performance.now() + seconds * 1000;
  c.shown = null;

  $('guided-title').textContent = exercise.name;
  $('guided-status').textContent = `${resting ? 'Ensuite : série' : 'Série'} ${work.set} sur ${sets}${side(work)}`;
  $('guided-value').textContent = seconds ?? amount;
  $('guided-unit').textContent = resting ? 'secondes de repos' : timed ? 'secondes' : amount > 1 ? 'répétitions' : 'répétition';
  $('guided').classList.toggle('resting', resting);
  $('guided-next').textContent = resting ? 'Passer le repos' : timed ? 'Passer cette série' : 'Série faite';
  $('guided-skip').hidden = resting || timed;
  $('guided-cues').replaceChildren(...exercise.setup.concat(exercise.rules).map((text) =>
    Object.assign(document.createElement('li'), { textContent: text })));
  $('guided-plan').textContent = `Exercice ${step.index + 1} sur ${c.items.length} : ${describe(work.item)}`;

  if (c.exercise !== exercise) {
    c.exercise = exercise;
    $('guided-demo').hidden = !exercise.demo;
    if (exercise.demo) demo.show(exercise);
    else demo.stop();
  }
  if (resting) say(`${step.seconds > 5 ? 'Repos. ' : ''}Ensuite, ${exercise.name}${side(work)}`);
  else say(timed ? 'C’est parti' : `${exercise.name}${side(step)}, ${amount} répétitions`);
}

function tick() {
  const c = current;
  if (!c?.endsAt) return;
  const left = Math.max(0, Math.ceil((c.endsAt - performance.now()) / 1000));
  if (left === c.shown) return;
  c.shown = left;
  $('guided-value').textContent = left;
  if (left > 0) {
    if (left <= 3) beep(true);
    return;
  }
  const step = c.steps[c.position];
  if (step.type === 'work') c.done.push(step);
  advance();
}

function end() {
  const { items, done, pain, startedAt, timer, onEnd, wakeLock } = current;
  clearInterval(timer);
  wakeLock?.release().catch(() => {});
  current = null;
  demo.stop();
  say('Séance terminée');
  onEnd({ items, done, pain, durationMs: performance.now() - startedAt });
}

async function keepAwake() {
  const mine = current;
  try {
    const lock = await navigator.wakeLock?.request('screen');
    if (current === mine) mine.wakeLock = lock;
    else lock?.release();
  } catch { /* refusé par le système : sans gravité */ }
}

$('guided-next').addEventListener('click', () => {
  const step = current.steps[current.position];
  if (step.type === 'work' && step.item.exercise.dose.unit === 'reps') current.done.push(step);
  advance();
});
$('guided-skip').addEventListener('click', advance);
$('guided-pain').addEventListener('click', () => {
  current.pain.add(current.steps[current.position].index);
  advance();
});
$('guided-stop').addEventListener('click', end);
document.addEventListener('visibilitychange', () => {
  if (current && document.visibilityState === 'visible') keepAwake();
});
