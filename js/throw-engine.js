// Moteur commun aux lancers. Le geste dure environ 0,2 s, donc deux temps :
//   update() repère un lancer pendant le suivi en direct ;
//   judge()  l'évalue sur les images des dernières secondes, analysées une par une.
//
// Le modèle confond parfois gauche et droite en plein lancer. On ne s'y fie pas : le bras
// lanceur est la main la plus en arrière, la jambe d'appui la cheville la plus en avant.
import { angle, distance } from './geometry.js';

const BACK = 0.7;          // main nettement derrière les épaules (en longueurs de buste)
const FRONT = 0.15;        // plus aucune main derrière
const BACK_MS = 100;       // durée minimale de l'armé
const WHIP_MS = 450;       // durée maximale entre l'armé et la main devant
const CONFIRM_MS = 200;    // la main ne doit pas revenir derrière : écarte les images ratées
const MEMORY_MS = 1500;
const REST_MS = 2500;      // le retour du bras n'est pas un second lancer
const LOST_MS = 800;

const middle = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export function quantile(values, q) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.round((sorted.length - 1) * q)];
}
export const median = (values) => quantile(values, 0.5);

/** Mesures d'une image, ou null si le buste n'est pas assez visible. */
export function measureThrower(p) {
  if (![11, 12, 23, 24].every((i) => p[i].visibility > 0.4)) return null;
  const shoulders = middle(p[11], p[12]);
  const hips = middle(p[23], p[24]);
  const torso = distance(shoulders, hips);
  if (torso < 0.04) return null;
  const hand = (s, e, w) => ({
    x: (p[w].x - shoulders.x) / torso,
    up: (shoulders.y - p[w].y) / torso,
    elbow: angle(p[s], p[e], p[w]),
    seen: p[w].visibility > 0.4,
  });
  const leg = (h, k, a) => ({
    x: (p[a].x - hips.x) / torso,
    knee: angle(p[h], p[k], p[a]),
    seen: p[a].visibility > 0.4 && p[k].visibility > 0.4,
  });
  return {
    // Sens du regard et des pieds : le signe donne la direction du lancer.
    torso,
    facing: (p[0].x - middle(p[7], p[8]).x
      + (p[31].x - p[29].x + p[32].x - p[30].x) / 2) / torso,
    tilt: Math.atan2(shoulders.x - hips.x, hips.y - shoulders.y) * 180 / Math.PI,
    hands: [hand(11, 13, 15), hand(12, 14, 16)],
    legs: [leg(23, 25, 27), leg(24, 26, 28)],
  };
}

/** Rapporte les mesures au sens du lancer : positif = vers l'avant. */
function orient({ t, m }, direction) {
  const hands = m.hands.filter((h) => h.seen)
    .map((h) => ({ ...h, x: h.x * direction })).sort((a, b) => a.x - b.x);
  const legs = m.legs.filter((l) => l.seen)
    .map((l) => ({ ...l, x: l.x * direction })).sort((a, b) => b.x - a.x);
  return {
    t,
    back: hands[0] ?? null,
    front: hands.at(-1) ?? null,
    frontLeg: legs[0] ?? null,
    base: legs.length === 2 ? legs[0].x - legs[1].x : null,
    leanBack: -m.tilt * direction,
  };
}

/** Cherche armé puis main devant. Renvoie les images orientées et les deux instants clés. */
export function findThrow(samples) {
  if (samples.length < 4) return null;
  const facing = median(samples.map((s) => s.m.facing));
  if (Math.abs(facing) < 0.02) return null; // de face : direction inconnue
  const direction = Math.sign(facing);
  const frames = samples.map((s) => orient(s, direction));
  const isArmed = (f) => f.back && f.back.x <= -BACK && f.back.up > -0.6;
  let since = null, last = null;
  for (const f of frames) {
    if (isArmed(f)) {
      if (last === null || f.t - last > 200) since = f.t;
      last = f.t;
    } else if (last !== null && f.t - last > WHIP_MS) {
      since = last = null;
    } else if (last !== null && last - since >= BACK_MS
      && f.back && f.back.x >= -FRONT && f.front.x >= 0.3) {
      const after = frames.filter((g) => g.t > f.t && g.t <= f.t + CONFIRM_MS);
      if (after.filter(isArmed).length >= 2) continue;
      if (frames.at(-1).t < f.t + CONFIRM_MS) return null; // pas encore confirmé
      return { frames, direction, armedT: last, releaseT: f.t };
    }
  }
  return null;
}

export function createThrowAnalyzer(spec) {
  const reps = [];
  let samples = [];
  let lastSeen = null, restUntil = -Infinity;

  function update(points, t) {
    const out = { phase: 'top', hint: null, activeFaults: [], event: null };
    const m = points && measureThrower(points);
    if (!m) {
      if (lastSeen === null || t - lastSeen > LOST_MS) out.hint = spec.notVisibleHint;
      return out;
    }
    lastSeen = t;
    if (m.torso < 0.1) out.hint = spec.tooFarHint;
    samples = samples.filter((s) => t - s.t < MEMORY_MS);
    samples.push({ t, m });
    if (t < restUntil) return out;
    if (findThrow(samples)) {
      out.event = { type: 'trigger', t };
      restUntil = t + REST_MS;
      samples = [];
    }
    return out;
  }

  /** frames : [{ t, points }]. Renvoie le lancer jugé, ou null s'il est illisible. */
  function judge(frames) {
    const found = findThrow(frames
      .map(({ t, points }) => ({ t, m: points && measureThrower(points) }))
      .filter((s) => s.m));
    if (!found) return null;
    const { metrics, armedT, releaseT } = spec.evaluate(found);
    const checks = spec.checks.map(({ test, value, ...c }) => {
      const v = metrics[value];
      return { ...c, value: v, status: v === null ? 'unknown' : test(v) ? 'ok' : 'fault' };
    });
    if (checks.some((c) => c.required && c.status === 'unknown')) return null;
    const faults = checks.filter((c) => c.status === 'fault');
    const rep = {
      n: reps.length + 1,
      valid: faults.length === 0,
      faults: faults.map(({ id, label, say }) => ({ id, label, say })),
      unknown: checks.filter((c) => c.status === 'unknown').map((c) => c.name),
      metrics,
      armedMs: Math.round(armedT),
      endMs: Math.round(releaseT),
    };
    reps.push(rep);
    return rep;
  }

  return {
    update,
    judge,
    get reps() { return reps; },
    get validCount() { return reps.filter((r) => r.valid).length; },
  };
}
