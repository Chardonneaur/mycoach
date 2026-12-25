// Moteur commun aux exercices à répétitions. Un exercice fournit une fiche :
//   measure(points, memory)  -> mesures, ou null si le corps n'est pas assez visible
//   positionHint(mesures)    -> consigne si la position est mauvaise, sinon null
//   primary(mesures)         -> angle qui descend puis remonte à chaque répétition
//   limits { top, start, bottom, ignore }
//   depthFault, extensionFault, checks[{ id, label, say, minMs, test(mesures) }]
//
// Une répétition n'est validée que si elle ne contient aucune faute.

const LOST_MS = 800;       // corps invisible : on abandonne la répétition
const OUT_MS = 500;        // mauvaise position : idem
const HOLD_MS = 600;       // position de départ à tenir
const MIN_REP_MS = 350;    // en dessous, c'est du bruit de détection
const SMOOTH_MS = 50;
const PARTIAL_RISE = 30;   // remontée incomplète suivie d'une redescente
const PARTIAL_FALL = 20;

export function createRepAnalyzer(spec) {
  const { top, start, bottom, ignore } = spec.limits;
  const memory = {};
  const reps = [];
  let phase = 'search';
  let rep = null;
  let value = null;
  let lastT = null, lastSeen = null, outSince = null, holdSince = null;

  const newRep = (t) => ({
    startT: t, min: value, peak: value, faultMs: {}, worst: {},
  });

  const reset = () => {
    phase = 'search';
    rep = null;
    value = null;
    holdSince = null;
    outSince = null;
  };

  function finish(t, extended) {
    const done = rep;
    rep = null;
    const durationMs = t - done.startT;
    if (done.min > ignore || durationMs < MIN_REP_MS) return null;

    const faults = spec.checks
      .filter((c) => (done.faultMs[c.id] ?? 0) >= c.minMs);
    if (done.min > bottom) faults.push(spec.depthFault);
    if (!extended) faults.push(spec.extensionFault);

    const result = {
      n: reps.length + 1,
      valid: faults.length === 0,
      faults: faults.map(({ id, label, say }) => ({ id, label, say })),
      minAngle: Math.round(done.min),
      durationMs: Math.round(durationMs),
      endMs: Math.round(t),
    };
    reps.push(result);
    return result;
  }

  function update(points, t) {
    const dt = lastT === null ? 0 : Math.min(t - lastT, 200);
    lastT = t;
    const out = { phase, hint: null, metrics: null, activeFaults: [], event: null };

    const m = points && spec.measure(points, memory);
    if (!m) {
      if (lastSeen === null || t - lastSeen > LOST_MS) reset();
      return { ...out, phase, hint: spec.notVisibleHint };
    }
    lastSeen = t;
    out.metrics = m;

    const hint = spec.positionHint(m);
    if (hint) {
      outSince ??= t;
      if (t - outSince > OUT_MS) reset();
      return { ...out, phase, hint };
    }
    outSince = null;

    const raw = spec.primary(m);
    value = value === null ? raw : value + (raw - value) * (1 - Math.exp(-dt / SMOOTH_MS));
    out.value = value;

    if (phase === 'search') {
      if (value < top) {
        holdSince = null;
        return { ...out, hint: spec.startHint };
      }
      holdSince ??= t;
      if (t - holdSince >= HOLD_MS) {
        phase = 'top';
        out.event = { type: 'ready' };
      }
      return { ...out, phase };
    }

    if (phase === 'top' && value < start) {
      phase = 'rep';
      rep = newRep(t);
    }

    if (phase === 'rep') {
      for (const check of spec.checks) {
        if (!check.test(m)) continue;
        out.activeFaults.push(check.id);
        rep.faultMs[check.id] = (rep.faultMs[check.id] ?? 0) + dt;
      }
      if (value < rep.min) rep.min = rep.peak = value;
      else rep.peak = Math.max(rep.peak, value);

      let result = null;
      if (value >= top) {
        result = finish(t, true);
        phase = 'top';
      } else if (rep.peak - rep.min > PARTIAL_RISE && rep.peak - value > PARTIAL_FALL) {
        result = finish(t, false);
        rep = newRep(t);
      }
      if (result) out.event = { type: 'rep', rep: result };
    }
    return { ...out, phase };
  }

  return {
    update,
    get reps() { return reps; },
    get validCount() { return reps.filter((r) => r.valid).length; },
  };
}
