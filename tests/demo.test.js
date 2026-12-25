import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exercises } from '../js/exercises/index.js';
import { length, sample } from '../js/figure.js';
import { distance } from '../js/geometry.js';

/** Rejoue la démonstration `loops` fois devant le vrai moteur, en exigence stricte. */
function judge({ demo, createAnalyzer }, fps, loops) {
  const analyzer = createAnalyzer('strict');
  const frames = [];
  for (let t = 0; t < length(demo) * loops; t += 1000 / fps) {
    frames.push({ t, points: demo.points(sample(demo, t % length(demo)).pose) });
  }
  for (const { t, points } of frames) {
    const { event } = analyzer.update(points, t);
    if (event?.type === 'trigger') analyzer.judge(frames.filter((f) => f.t > t - 1600 && f.t <= t + 100));
  }
  return analyzer.reps;
}
const verdict = (reps) => reps.map((r) => r.faults.map((f) => f.id).join('+') || 'ok');

for (const exercise of exercises) {
  const { demo, name } = exercise;
  test(`${name} : le geste montré est validé en exigence stricte`, () => {
    if (exercise.equipment) {
      assert.deepEqual(verdict(judge(exercise, 30, 1)), ['ok']);
      const [slow] = judge(exercise, 240, 1);
      assert.deepEqual([slow.valid, slow.unknown], [true, []]);
    } else {
      // Un geste qui finit à l'instant où la boucle s'arrête n'est pas toujours compté : une boucle de marge.
      assert.deepEqual(verdict(judge(exercise, 30, 4)).slice(0, 3), ['ok', 'ok', 'ok']);
    }
  });
  test(`${name} : les membres gardent leur longueur et rien ne passe sous le sol`, () => {
    for (let t = 0; t < length(demo); t += 20) {
      const p = demo.points(sample(demo, t).pose);
      for (const [a, b, size] of [[11, 13, 0.3], [13, 15, 0.27], [23, 25, 0.42], [25, 27, 0.42], [11, 23, 0.5]]) {
        for (const s of [0, 1]) {
          const d = distance(p[a + s], p[b + s]);
          assert.ok(Math.abs(d - size) < 0.015, `${a + s}-${b + s} mesure ${d.toFixed(3)} à ${t} ms`);
        }
      }
      for (const i of [15, 16, 27, 28, 29, 30, 31, 32]) assert.ok(p[i].y < 0.03, `point ${i} sous le sol à ${t} ms`);
    }
  });
}
