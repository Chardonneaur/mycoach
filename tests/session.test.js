import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { exercises } from '../js/exercises/index.js';
import { TEMPLATES, buildSteps, guidedReport, parseSession } from '../js/session.js';
import { buildCoach } from '../scripts/build-coach.js';

const outline = (text) => buildSteps(parseSession(text).items).map((s) =>
  (s.type === 'rest' ? s.seconds : `${s.item.exercise.id}${s.set}${s.side?.[0] ?? ''}`));

test('identifiants uniques et utilisables dans un lien', () => {
  const ids = exercises.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const { id, dose } of exercises) if (dose) assert.equal(parseSession(`${id}:3x10`).items.length, 1, id);
});
test('lien : doses, repos par défaut ou choisi', () => {
  const { items, errors } = parseSession('squat:3x10, plank:2x40r30');
  assert.deepEqual(items.map((i) => [i.exercise.id, i.sets, i.amount, i.rest]), [['squat', 3, 10, 90], ['plank', 2, 40, 30]]);
  assert.deepEqual(errors, []);
});
test('lien : ce qui n’est pas reconnu est signalé, le reste est gardé', () => {
  const { items, errors } = parseSession('inconnu:3x10,squat,squat:0x5,squat:11x5,javelin:3x5,plank:1x20,<b>:1x1');
  assert.deepEqual(items.map((i) => i.exercise.id), ['plank']);
  assert.equal(errors.length, 6);
});
test('enchaînement : repos entre les séries, pas entre les deux côtés', () => {
  assert.deepEqual(outline('split-squat:2x8r90,pogos:1x10'),
    ['split-squat1g', 'split-squat1d', 90, 'split-squat2g', 'split-squat2d', 60, 'pogos1']);
});
test('exercice chronométré : quelques secondes pour se placer, même sans repos', () => {
  assert.deepEqual(outline('side-plank:2x30r0'), [5, 'side-plank1g', 5, 'side-plank1d', 5, 'side-plank2g', 5, 'side-plank2d']);
});
test('bilan : séries faites et arrêt sur douleur', () => {
  const { items } = parseSession('squat:2x10,calf-raise:1x12');
  const work = buildSteps(items).filter((s) => s.type === 'work');
  const report = guidedReport({ items, done: work.slice(0, 3), pain: new Set([1]), durationMs: 1000 });
  assert.deepEqual([report.valid, report.goal, report.completed], [3, 4, false]);
  assert.deepEqual(report.items.map((i) => [i.setsDone, i.setsPlanned, i.stoppedByPain]), [[2, 2, undefined], [1, 2, true]]);
});
test('séances types : liens valides, aucun saut en reprise', () => {
  for (const { code } of TEMPLATES) assert.deepEqual(parseSession(code).errors, []);
  for (const { exercise } of parseSession(TEMPLATES[0].code).items) assert.equal(exercise.coach.impact, 0);
});
test('coach.md est à jour (sinon : npm run coach)', () => {
  assert.equal(readFileSync(new URL('../coach.md', import.meta.url), 'utf8'), buildCoach());
});
