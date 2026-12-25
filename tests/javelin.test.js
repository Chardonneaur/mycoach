import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import javelin from '../js/exercises/javelin.js';

const blank = () => Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));
const rad = (deg) => (deg * Math.PI) / 180;

/** Suit les images comme l'appli : repérage, puis revue des dernières secondes. */
function run(frames, { every = 1, level } = {}) {
  const analyzer = javelin.createAnalyzer(level);
  frames.forEach((f, i) => {
    if (i % every) return;
    const { event } = analyzer.update(f.points, f.t);
    if (event) analyzer.judge(frames.filter((g) => g.t > f.t - 1600 && g.t <= f.t + 100));
  });
  return analyzer.reps;
}
const faults = (reps) => reps.map((r) => r.faults.map((f) => f.id).join('+') || 'ok');

/** Lanceur vu de côté. Buste de longueur 0,2 ; `dir` = sens du lancer. */
function thrower({ hand, elbow = 170, lean = 15, knee = 170, base = 1.8, dir = 1 }) {
  const T = 0.2, p = blank();
  const put = (i, x, y) => { p[i] = { x: 1 + dir * x, y, visibility: 1 }; };
  const hips = { x: 0, y: 0.6 };
  const sh = { x: -T * Math.sin(rad(lean)), y: hips.y - T * Math.cos(rad(lean)) };
  /** Point intermédiaire donnant l'angle voulu entre a et b. */
  const joint = (a, b, deg) => {
    const dx = b.x - a.x, dy = b.y - a.y, h = 0.5 / Math.tan(rad(deg / 2));
    return [(a.x + b.x) / 2 - dy * h, (a.y + b.y) / 2 + dx * h];
  };
  const wrist = { x: sh.x + hand[0] * T, y: sh.y - hand[1] * T };
  put(12, sh.x, sh.y); put(16, wrist.x, wrist.y); put(14, ...joint(sh, wrist, elbow));
  const other = { x: sh.x + 0.7 * T, y: sh.y };
  put(11, sh.x, sh.y); put(15, other.x, other.y); put(13, ...joint(sh, other, 160));
  const front = { x: (base / 2) * T, y: 0.95 }, rear = { x: (-base / 2) * T, y: 0.95 };
  put(23, 0, hips.y); put(27, front.x, front.y); put(25, ...joint(hips, front, knee));
  put(24, 0, hips.y); put(28, rear.x, rear.y); put(26, ...joint(hips, rear, 160));
  put(0, sh.x + 0.03, sh.y - 0.06); put(7, sh.x, sh.y - 0.06); put(8, sh.x, sh.y - 0.06);
  put(29, front.x, 0.96); put(31, front.x + 0.03, 0.96); put(30, rear.x, 0.96); put(32, rear.x + 0.03, 0.96);
  return p;
}

/** Armé 800 ms, lancer 120 ms, puis main devant. */
function throwing({ fps = 30, back = [-1, -0.1], top = 1, ...pose } = {}) {
  const frames = [];
  for (let t = 0; t <= 1600; t += 1000 / fps) {
    const k = Math.min(Math.max((t - 800) / 120, 0), 1);
    const hand = [back[0] + (0.8 - back[0]) * k, back[1] + (0.1 - back[1]) * k + (top - back[1]) * Math.sin(Math.PI * k)];
    frames.push({ t, points: thrower({ ...pose, hand }) });
  }
  return frames;
}

function realThrow() {
  const data = JSON.parse(readFileSync(new URL('fixtures/javelin-throw.json', import.meta.url)));
  return data.map(([t, joints]) => {
    const points = joints && blank();
    joints?.forEach(([i, x, y, visibility]) => { points[i] = { x, y, visibility }; });
    return { t, points };
  });
}

for (const every of [1, 2]) {
  test(`vidéo réelle : un seul lancer, au bon moment (1 image sur ${every} en direct)`, () => {
    const reps = run(realThrow(), { every });
    assert.deepEqual(faults(reps), ['ok']);
    assert.ok(Math.abs(reps[0].endMs - 900) <= 70, `lâcher à ${reps[0].endMs} ms`);
    assert.deepEqual(reps[0].unknown, ['passage du bras']);
  });
}
test('geste à vide correct, vers la droite ou la gauche', () => {
  assert.deepEqual(faults(run(throwing())), ['ok']);
  assert.deepEqual(faults(run(throwing({ dir: -1 }))), ['ok']);
});
test('bras plié derrière', () => assert.deepEqual(faults(run(throwing({ elbow: 110 }))), ['arm']));
test('main trop basse à l’armé', () => assert.deepEqual(faults(run(throwing({ back: [-0.9, -0.56] }))), ['hand']));
test('buste vers l’avant', () => assert.deepEqual(faults(run(throwing({ lean: -10 }))), ['lean']));
test('double appui trop court', () => assert.deepEqual(faults(run(throwing({ base: 0.5 }))), ['base']));
test('jambe avant qui plie', () => assert.deepEqual(faults(run(throwing({ knee: 120 }))), ['knee']));
test('l’exigence dépend du niveau', () => {
  const at = (level) => faults(run(throwing({ knee: 145 }), { level }));
  assert.deepEqual([at('standard'), at('strict')], [['ok'], ['knee']]);
});
test('au ralenti, le passage du bras est jugé', () => {
  const high = run(throwing({ fps: 240 }), { every: 12 });
  assert.deepEqual([faults(high), high[0].unknown], [['ok'], []]);
  assert.deepEqual(faults(run(throwing({ fps: 240, top: 0.2 }), { every: 12 })), ['over']);
});
test('bras tendu derrière puis simplement relâché : pas un lancer', () => {
  const frames = throwing().map(({ t }) => {
    const k = Math.min(Math.max((t - 800) / 300, 0), 1);
    return { t, points: thrower({ hand: [-1 + 0.7 * k, -0.1 - 0.8 * k] }) };
  });
  assert.equal(run(frames).length, 0);
});
