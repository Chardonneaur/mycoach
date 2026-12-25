import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import squat from '../js/exercises/squat.js';

const blank = () => Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));
const faults = (analyzer) => analyzer.reps.map((r) => r.faults.map((f) => f.id).join('+') || 'ok');

function replay(name, level, every = 1) {
  const frames = JSON.parse(readFileSync(new URL(`fixtures/${name}.json`, import.meta.url)));
  const analyzer = squat.createAnalyzer(level);
  frames.forEach(([t, joints], i) => {
    if (i % every) return;
    const points = joints && blank();
    joints?.forEach(([k, x, y, visibility]) => { points[k] = { x, y, visibility }; });
    analyzer.update(points, t);
  });
  return analyzer;
}

const RAD = Math.PI / 180;
/** Corps de profil. `thigh` : 90 debout, 0 cuisses à l'horizontale. `heel` : talons levés, en longueurs de jambe. */
function body(thigh, { lean = 60, heel = 0, front = false, flip = false, shift = 0 } = {}) {
  const bent = (90 - thigh) / 90; // 0 debout, 1 à l'horizontale
  const trunk = (90 - (90 - lean) * Math.min(1, bent)) * RAD;
  const shin = (90 - 25 * Math.min(1, bent)) * RAD;
  const lift = heel * 0.4 * Math.min(1, bent);
  const ankle = { x: 0.5, y: 0.85 - lift * 0.8 };
  const knee = { x: ankle.x + 0.2 * Math.cos(shin), y: ankle.y - 0.2 * Math.sin(shin) };
  const hip = { x: knee.x - 0.2 * Math.cos(thigh * RAD), y: knee.y - 0.2 * Math.sin(thigh * RAD) };
  const shoulder = { x: hip.x + 0.25 * Math.cos(trunk), y: hip.y - 0.25 * Math.sin(trunk) };
  const joints = { 11: shoulder, 23: hip, 25: knee, 27: ankle, 29: { x: 0.47, y: 0.88 - lift }, 31: { x: 0.57, y: 0.89 } };
  const points = blank();
  for (const [i, p] of Object.entries(joints)) {
    const x = (flip ? 1 - p.x : p.x) + shift;
    points[i] = { x, y: p.y, visibility: 1 };
    points[+i + 1] = { x: x + (front ? 0.2 : 0.02), y: p.y, visibility: 0.8 };
  }
  return points;
}

/** Joue une suite d'inclinaisons de cuisses, `ms` entre chaque, à 20 images par seconde. */
function perform(angles, options, analyzer = squat.createAnalyzer(), ms = 1000) {
  let t = 0;
  const step = (a) => { analyzer.update(body(a, options), t); t += 50; };
  for (let i = 0; i < 20; i++) step(angles[0]);
  for (let i = 1; i < angles.length; i++) {
    for (let e = 50; e <= ms; e += 50) step(angles[i - 1] + (angles[i] - angles[i - 1]) * (e / ms));
  }
  for (let i = 0; i < 6; i++) step(angles.at(-1));
  return analyzer;
}

for (const level of ['easy', 'standard', 'strict']) {
  for (const every of [1, 2]) { // 20 et 10 images par seconde
    test(`vidéos réelles : tous les squats complets validés (${level}, 1 image sur ${every})`, () => {
      // Le premier des 4 commence dès la première image, avant la position de départ : non compté.
      assert.deepEqual(faults(replay('barbell-squats', level, every)), Array(3).fill('ok'));
      assert.deepEqual(faults(replay('goblet-squats', level, every)), Array(2).fill('ok'));
      assert.deepEqual(faults(replay('cropped-squats', level, every)), Array(2).fill('ok'));
    });
  }
}
test('squats complets, dans les deux sens', () => {
  assert.deepEqual(faults(perform([88, -5, 88, -5, 88])), ['ok', 'ok']);
  assert.deepEqual(faults(perform([88, -5, 88], { flip: true })), ['ok']);
});
test('pas assez bas', () => assert.deepEqual(faults(perform([88, 30, 88])), ['depth']));
test('la profondeur exigée dépend du niveau', () => {
  const at = (level) => faults(perform([88, 5, 88], {}, squat.createAnalyzer(level)));
  assert.deepEqual([at('easy'), at('standard'), at('strict')], [['ok'], ['ok'], ['depth']]);
});
test('jambes pas tendues en haut', () => {
  assert.deepEqual(faults(perform([88, -5, 60, -5, 88])), ['extension', 'ok']);
});
test('talons décollés', () => assert.deepEqual(faults(perform([88, -5, 88], { heel: 0.09 })), ['heels']));
test('buste trop penché', () => assert.deepEqual(faults(perform([88, -5, 88], { lean: 25 })), ['lean']));
test('petite flexion ignorée', () => assert.equal(perform([88, 62, 88]).reps.length, 0));
test('de face, rien ne compte et la consigne le dit', () => {
  const analyzer = perform([88, -5, 88], { front: true });
  assert.equal(analyzer.reps.length, 0);
  assert.match(analyzer.update(body(88, { front: true }), 9000).hint, /profil/);
});
test('assis dès le départ : rien ne compte', () => assert.equal(perform([0, 0, 0]).reps.length, 0));
test('corps perdu en plein squat : rien n’est compté', () => {
  const analyzer = perform([88, 0]);
  for (let t = 5000; t < 7000; t += 50) analyzer.update(null, t);
  analyzer.update(body(88), 7050);
  assert.equal(analyzer.reps.length, 0);
});
