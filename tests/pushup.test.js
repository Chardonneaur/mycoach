import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import pushup from '../js/exercises/pushup.js';
import { createRepAnalyzer } from '../js/rep-engine.js';

const blank = () => Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));

function replay(name, level) {
  const frames = JSON.parse(readFileSync(new URL(`fixtures/${name}.json`, import.meta.url)));
  const analyzer = createRepAnalyzer(pushup.build(level));
  for (const [t, joints] of frames) {
    const points = joints && blank();
    joints?.forEach(([i, x, y, visibility]) => { points[i] = { x, y, visibility }; });
    analyzer.update(points, t);
  }
  return analyzer;
}

/** Corps de profil : coude à `elbow` degrés, bassin décalé de `hip` (positif = vers le bas). */
function body(elbow, { hip = 0, kneeDrop = 0, standing = false } = {}) {
  const arm = 0.15;
  const half = (elbow / 2) * (Math.PI / 180);
  const reach = 2 * arm * Math.sin(half); // distance épaule-poignet
  const wrist = { x: 0.4, y: 0.8 };
  const shoulder = { x: 0.4, y: wrist.y - reach };
  const ankle = { x: 1.2, y: 0.78 };
  const along = (k) => ({ x: shoulder.x + (ankle.x - shoulder.x) * k, y: shoulder.y + (ankle.y - shoulder.y) * k });
  const h = along(0.4), k = along(0.7);
  const joints = {
    11: shoulder, 13: { x: 0.4 + arm * Math.cos(half), y: (shoulder.y + wrist.y) / 2 }, 15: wrist,
    23: { x: h.x, y: h.y + hip }, 25: { x: k.x, y: k.y + kneeDrop }, 27: ankle,
  };
  const points = blank();
  for (const [i, p] of Object.entries(joints)) {
    const q = standing ? { x: p.y, y: p.x } : p;
    points[i] = { ...q, visibility: 1 };
    points[+i + 1] = { ...q, visibility: 0.9 };
  }
  return points;
}

/** Joue une suite d'angles de coude, `ms` entre chaque, à 20 images par seconde. */
function perform(angles, options, ms = 1000, analyzer = createRepAnalyzer(pushup.build())) {
  let t = 0;
  const step = (angle) => { analyzer.update(body(angle, options), t); t += 50; };
  for (let i = 0; i < 20; i++) step(angles[0]);
  for (let i = 1; i < angles.length; i++) {
    for (let e = 50; e <= ms; e += 50) step(angles[i - 1] + (angles[i] - angles[i - 1]) * (e / ms));
  }
  for (let i = 0; i < 6; i++) step(angles.at(-1));
  return analyzer;
}
const faults = (analyzer) => analyzer.reps.map((r) => r.faults.map((f) => f.id).join('+') || 'ok');

for (const level of ['easy', 'standard', 'strict']) {
  test(`vidéo réelle : 6 pompes correctes (${level})`, () => {
    assert.deepEqual(faults(replay('correct-pushups', level)), Array(6).fill('ok'));
  });
  test(`vidéo réelle : pompes sur les genoux refusées (${level})`, () => {
    assert.deepEqual(faults(replay('knee-pushups', level)), Array(3).fill('knees'));
  });
}
test('pompes complètes', () => assert.deepEqual(faults(perform([170, 75, 170, 75, 170])), ['ok', 'ok']));
test('pas assez bas', () => assert.deepEqual(faults(perform([170, 112, 170])), ['depth']));
test('la profondeur exigée dépend du niveau', () => {
  const at = (level) => faults(perform([170, 100, 170], {}, 1000, createRepAnalyzer(pushup.build(level))));
  assert.deepEqual([at('easy'), at('strict')], [['ok'], ['depth']]);
});
test('bras pas tendus en haut', () => {
  assert.deepEqual(faults(perform([170, 70, 130, 70, 170])), ['extension', 'ok']);
});
test('bassin qui tombe', () => assert.deepEqual(faults(perform([170, 75, 170], { hip: 0.12 })), ['sag']));
test('fesses en l’air', () => assert.deepEqual(faults(perform([170, 75, 170], { hip: -0.15 })), ['pike']));
test('petit mouvement ignoré', () => assert.equal(perform([170, 135, 170]).reps.length, 0));
test('debout, rien ne compte', () => assert.equal(perform([170, 75, 170], { standing: true }).reps.length, 0));
test('corps perdu en pleine répétition : rien n’est compté', () => {
  const analyzer = perform([170, 75]);
  for (let t = 5000; t < 7000; t += 50) analyzer.update(null, t);
  analyzer.update(body(170), 7050);
  assert.equal(analyzer.reps.length, 0);
});
