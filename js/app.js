import { cameraId, cameraName, fillCameras, isMirrored, listCameras, openCamera, saveCamera, savedCamera } from './camera.js';
import { createDemo } from './demo.js';
import { exercises } from './exercises/index.js';
import { beep, say, unlockSound } from './feedback.js';
import { startGuided } from './guided.js';
import { toImageSpace } from './geometry.js';
import { CONNECTIONS, detect, loadPose, setPeople } from './pose.js';
import { buildSession, loadSessions, saveSession, toPrompt, updateSession } from './report.js';
import { TEMPLATES, describe, estimate, guidedPrompt, guidedReport, parseSession } from './session.js';

const $ = (id) => document.getElementById(id);
const video = $('video');
const overlay = $('overlay');
const ctx = overlay.getContext('2d');
const FILE_STEP = 1 / 20;     // secondes entre deux images analysées d'une vidéo
const REVIEW_STEP = 1 / 30;   // idem pour revoir un lancer
const REVIEW_BEFORE = 1600;   // ms revues avant et après la détection d'un lancer
const REVIEW_AFTER = 100;
const BUFFER_WIDTH = 640;

const demo = createDemo({ canvas: $('demo-canvas'), caption: $('demo-caption'), button: $('demo-toggle') });

let exercise = exercises[0];
let run = null;      // séance en cours
let session = null;  // dernier bilan
let planned = null;  // séance reçue par le lien

const fill = (list, items) => list.replaceChildren(...items.map((item) => {
  const li = document.createElement('li');
  li.append(...[item].flat());
  return li;
}));
const tag = (name, text, className = '') =>
  Object.assign(document.createElement(name), { textContent: text, className });
/** Accorde un participe avec l'exercice : « 2 refusées », « 1 validé ». */
const agree = (word, n = 1) => word + (exercise.feminine ? 'e' : '') + (n > 1 ? 's' : '');
const capital = (text) => text[0].toUpperCase() + text.slice(1);
const show = (id) => {
  for (const screen of document.querySelectorAll('.screen')) screen.hidden = screen.id !== id;
  scrollTo(0, 0);
};

// --- Accueil ---------------------------------------------------------------

function renderHome() {
  const { guided } = exercise;
  $('exercise-intro').textContent = guided ? '' : exercise.feminine ? 'Seules les vraies' : 'Seuls les vrais';
  $('exercise-name').textContent = guided ? exercise.name : exercise.title;
  $('exercise-outro').textContent = guided ? '' : 'comptent.';
  $('why').textContent = exercise.coach?.why ?? '';
  for (const field of document.querySelectorAll('.guided-only')) field.hidden = !guided;
  for (const field of document.querySelectorAll('.camera-only')) field.hidden = guided;
  $('submit').textContent = startLabel();
  $('rules-title').textContent = guided ? 'Points à respecter' : 'Ce qui est vérifié';
  $('equipment-field').hidden = $('slow-field').hidden = !exercise.equipment;
  fill($('setup'), exercise.setup);
  fill($('rules'), guided ? [
    ...exercise.rules,
    `Matériel : ${exercise.coach.gear}`,
    `Plus facile : ${exercise.coach.easier}`,
    `Plus dur : ${exercise.coach.harder}`,
    `À éviter si : ${exercise.coach.avoid}`,
  ] : exercise.rules);
  const past = loadSessions().slice(0, 5);
  $('history').hidden = past.length === 0;
  fill($('history-list'), past.map((s) => {
    const day = new Date(s.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
    return `${s.exerciseName}, ${day} : ${s.valid} sur ${s.goal}${s.completed ? ', objectif atteint' : ''}`;
  }));
  $('history-status').textContent = '';
  $('today').hidden = !planned;
  $('chooser').hidden = Boolean(planned);
  show('home');
  $('demo').hidden = !exercise.demo;
  if (exercise.demo && !planned) demo.show(exercise);
  else demo.stop();
}

const startLabel = () => (exercise.guided ? 'Commencer' : 'Démarrer la caméra');

/** Séance reçue par le lien ?seance=…, en général composée par l'IA. */
function readPlan() {
  const text = new URLSearchParams(location.search).get('seance');
  if (!text) return null;
  const { items, errors } = parseSession(text);
  fill($('today-list'), items.map((item) => [tag('strong', item.exercise.name), ` : ${describe(item)}`]));
  $('today-error').textContent = errors.length ? `Non reconnu, donc ignoré : ${errors.join(', ')}` : '';
  $('today-start').hidden = !items.length;
  if (items.length) $('today-start').textContent = `Commencer la séance (environ ${estimate(items)} min)`;
  return items;
}

function runGuided(items, sound) {
  unlockSound(sound);
  demo.stop();
  show('guided');
  startGuided(items, (result) => {
    session = guidedReport(result);
    if (session.valid || result.pain.size) saveSession(session);
    renderGuidedSummary();
  });
}

const cameraError = (error) => ({
  NotAllowedError: 'L’accès à la caméra est refusé. Autorise-la dans les réglages du navigateur pour ce site.',
  NotFoundError: 'Aucune caméra trouvée sur cet appareil.',
  NotReadableError: 'La caméra est déjà utilisée par une autre application.',
}[error.name] ?? `Impossible de démarrer : ${error.message}`);

async function begin(file) {
  if (!$('options').reportValidity()) return;
  if (exercise.guided) {
    runGuided([{ exercise, sets: Number($('sets').value), amount: Number($('amount').value), rest: Number($('rest').value) }], $('sound').checked);
    return;
  }
  unlockSound($('sound').checked);
  $('error').textContent = '';
  const submit = $('options').querySelector('[type=submit]');
  submit.disabled = $('pick-file').disabled = true;
  submit.textContent = 'Chargement…';
  let stream = null;
  let fileUrl = null;
  try {
    if (file) {
      fileUrl = URL.createObjectURL(file);
      await openFile(fileUrl);
    } else {
      if (!navigator.mediaDevices) throw new Error('la caméra exige une page en HTTPS.');
      stream = await openCamera($('facing').value);
      video.srcObject = stream;
      await video.play();
      fillCameras($('facing')); // les noms sont maintenant connus
    }
    const landmarker = await loadPose();
    await setPeople(landmarker, exercise.people);
    const level = $('level').value;
    run = {
      landmarker, stream, fileUrl, level,
      goal: Number($('goal').value),
      source: file ? 'video' : 'camera',
      equipment: exercise.equipment ? $('equipment').value : null,
      speed: file && exercise.equipment ? Number($('slow').value) : 1,
      analyzer: exercise.createAnalyzer(level),
      buffer: [],
      startedAt: performance.now(),
      firstT: null, lastT: 0, celebrated: false, flashUntil: 0,
    };
    startLive();
  } catch (error) {
    console.error(error);
    release({ stream, fileUrl });
    $('error').textContent = cameraError(error);
  } finally {
    submit.disabled = $('pick-file').disabled = false;
    submit.textContent = startLabel();
  }
}

function openFile(url) {
  return new Promise((resolve, reject) => {
    video.onloadeddata = resolve;
    video.onerror = () => reject(new Error('format non pris en charge.'));
    video.srcObject = null;
    video.src = url;
    video.load();
  });
}

function release({ stream, fileUrl, wakeLock, buffer }) {
  buffer?.splice(0).forEach((frame) => frame.image.close());
  stream?.getTracks().forEach((track) => track.stop());
  wakeLock?.release().catch(() => {});
  video.onerror = video.onloadeddata = null;
  video.pause();
  video.srcObject = null;
  video.removeAttribute('src');
  if (fileUrl) URL.revokeObjectURL(fileUrl);
}

// --- Séance ----------------------------------------------------------------

async function keepAwake(current) {
  try {
    const lock = await navigator.wakeLock?.request('screen');
    if (run === current) current.wakeLock = lock;
    else lock?.release();
  } catch { /* refusé par le système : sans gravité */ }
}

function startLive() {
  const current = run;
  $('count').textContent = '0';
  $('goal-live').textContent = current.goal;
  $('rejected').textContent = '';
  $('message').textContent = '';
  $('live').className = `screen ${current.stream && isMirrored(current.stream) ? 'mirror' : ''}`;
  offerSwitch(current);
  demo.stop();
  show('live');
  keepAwake(current);
  (current.stream ? cameraLoop(current) : fileLoop(current)).catch((error) => {
    console.error(error);
    if (run !== current) return;
    stop();
    $('verdict-detail').textContent = `Analyse interrompue : ${error.message}`;
  });
}

// --- Changement de caméra, tant qu'aucune répétition n'est comptée ---------

async function offerSwitch(current) {
  $('switch-camera').hidden = true;
  if (!current.stream) return;
  const cameras = await listCameras();
  if (run === current && !current.analyzer.reps.length) $('switch-camera').hidden = cameras.length < 2;
}

async function switchCamera() {
  const current = run;
  if (!current?.stream || current.reviewing || current.analyzer.reps.length) return;
  $('switch-camera').disabled = true;
  try {
    const cameras = await listCameras();
    const from = cameras.findIndex((c) => c.deviceId === cameraId(current.stream));
    // Une seule caméra à la fois : beaucoup de téléphones refusent d'en ouvrir deux.
    current.stream.getTracks().forEach((track) => track.stop());
    let opened = null, failure = null;
    // On essaie les suivantes, et en dernier celle d'où l'on vient.
    for (let i = 1; i <= cameras.length && !opened; i++) {
      const { deviceId } = cameras[(from + i) % cameras.length];
      try { opened = await openCamera(deviceId); } catch (error) { failure = error; }
      if (run !== current) {
        opened?.getTracks().forEach((track) => track.stop());
        return;
      }
    }
    if (!opened) throw failure ?? new Error('aucune caméra disponible.');
    current.stream = opened;
    current.buffer.splice(0).forEach((frame) => frame.image.close());
    current.analyzer = exercise.createAnalyzer(current.level); // le cadrage a changé
    video.srcObject = opened;
    await video.play();
    if (run !== current) return;
    $('live').classList.toggle('mirror', isMirrored(opened));
    flash(current, true, cameraName(opened));
    current.flashUntil += 1200;
    saveCamera(cameraId(opened));
    await fillCameras($('facing'), cameraId(opened));
  } catch (error) {
    console.error(error);
    if (run !== current) return;
    stop();
    $('verdict-detail').textContent = cameraError(error);
  } finally {
    $('switch-camera').disabled = false;
  }
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

async function cameraLoop(current) {
  if (current.analyzer.judge) recordFrames(current);
  let lastTime = -1;
  while (run === current) {
    await nextFrame();
    if (run !== current || video.readyState < 2 || video.currentTime === lastTime) continue;
    lastTime = video.currentTime;
    const event = processFrame(current, performance.now());
    if (event?.type === 'trigger') await reviewCamera(current, event.t);
  }
}

// Le suivi en direct saute des images. On garde les dernières pour revoir le lancer en entier.
async function recordFrames(current) {
  let lastTime = -1;
  while (run === current) {
    await nextFrame();
    if (current.reviewing || video.readyState < 2 || video.currentTime === lastTime) continue;
    lastTime = video.currentTime;
    const t = performance.now();
    const image = await createImageBitmap(video, {
      resizeWidth: Math.min(BUFFER_WIDTH, video.videoWidth),
      resizeHeight: Math.round(Math.min(BUFFER_WIDTH, video.videoWidth) * video.videoHeight / video.videoWidth),
    });
    if (run !== current || current.reviewing) { image.close(); continue; }
    current.buffer.push({ t, image });
    while (current.buffer[0].t < t - REVIEW_BEFORE - 300) current.buffer.shift().image.close();
  }
}

async function reviewCamera(current, t) {
  current.reviewing = true;
  const kept = current.buffer.splice(0);
  try {
    startReview();
    const frames = [];
    for (const frame of kept) {
      if (run !== current) return;
      if (frame.t < t - REVIEW_BEFORE) continue;
      frames.push(look(current, frame.image, frame.t));
      await nextFrame();
    }
    finishReview(current, frames);
  } finally {
    kept.forEach((frame) => frame.image.close());
    current.reviewing = false;
  }
}

// Une vidéo est lue image par image : le résultat ne dépend pas de la vitesse de l'appareil.
// Les temps de l'analyse sont réels : une vidéo au ralenti ×8 est lue 8 fois plus vite.
async function fileLoop(current) {
  const { speed } = current;
  for (let t = 0; run === current; t += FILE_STEP * speed) {
    if (Number.isFinite(video.duration) && t >= video.duration) break;
    await seek(t);
    if (run !== current || video.ended) break;
    const event = processFrame(current, (t * 1000) / speed);
    if (event?.type !== 'trigger') continue;
    startReview();
    const frames = [];
    const from = Math.max(0, t - (REVIEW_BEFORE / 1000) * speed);
    const to = Math.min(video.duration || t, t + (REVIEW_AFTER / 1000) * speed);
    for (let u = from; u <= to; u += REVIEW_STEP) {
      await seek(u);
      if (run !== current) return;
      frames.push(look(current, video, (u * 1000) / speed));
    }
    finishReview(current, frames);
  }
  if (run === current) stop();
}

function seek(t) {
  return new Promise((resolve) => {
    const done = () => { clearTimeout(timer); video.onseeked = null; resolve(); };
    const timer = setTimeout(done, 3000);
    video.onseeked = done;
    video.currentTime = t;
  });
}

const spread = (landmarks) =>
  landmarks && toImageSpace(landmarks, video.videoWidth / video.videoHeight);

/** Analyse une image du ralenti et l'affiche. */
function look(current, image, t) {
  const landmarks = detect(current.landmarker, image);
  draw(landmarks, { activeFaults: [] }, image);
  // Petite copie, pour montrer l'image clé dans le bilan.
  const copy = Object.assign(document.createElement('canvas'), { width: 480, height: Math.round(480 * overlay.height / overlay.width) });
  copy.getContext('2d').drawImage(overlay, 0, 0, copy.width, copy.height);
  return { t, points: spread(landmarks), copy };
}

function startReview() {
  $('live').classList.remove('good', 'bad');
  $('message').textContent = 'Lancer repéré, je le revois…';
}

function finishReview(current, frames) {
  const rep = current.analyzer.judge(frames);
  ctx.clearRect(0, 0, overlay.width, overlay.height);
  if (!rep) {
    flash(current, false, 'Geste mal vu, non compté');
    if (current.source === 'camera') say('Geste mal vu');
    return;
  }
  rep.keyframe = frames.reduce((best, f) =>
    (Math.abs(f.t - rep.armedMs) < Math.abs(best.t - rep.armedMs) ? f : best)).copy;
  onEvent(current, { type: 'rep', rep });
}

function processFrame(current, t) {
  current.firstT ??= t;
  current.lastT = t;
  const landmarks = detect(current.landmarker, video);
  const state = current.analyzer.update(spread(landmarks), t);
  draw(landmarks, state);
  if (state.event && state.event.type !== 'trigger') onEvent(current, state.event);
  if (performance.now() > current.flashUntil) {
    $('live').classList.remove('good', 'bad');
    $('message').textContent = state.hint ?? (state.phase === 'search' ? 'Tiens la position…' : '');
  }
  return state.event;
}

function flash(current, good, text) {
  $('live').classList.remove('good', 'bad');
  $('live').classList.add(good ? 'good' : 'bad');
  $('message').textContent = text;
  current.flashUntil = performance.now() + (good ? 600 : 1600);
}

function onEvent(current, event) {
  const live = current.source === 'camera';
  if (event.type === 'ready') {
    flash(current, true, 'C’est parti');
    if (live) say('C’est parti');
    return;
  }
  $('switch-camera').hidden = true;
  const { rep } = event;
  const count = current.analyzer.validCount;
  $('count').textContent = count;
  if (live) beep(rep.valid);
  if (!rep.valid) {
    const rejected = current.analyzer.reps.length - count;
    $('rejected').textContent = `${rejected} ${agree('refusé', rejected)}`;
    flash(current, false, rep.faults.map((f) => f.label).join(' + '));
    if (live) say(rep.faults[0].say);
    return;
  }
  const reached = count >= current.goal && !current.celebrated;
  current.celebrated ||= reached;
  flash(current, true, reached ? 'Objectif atteint !' : capital(agree('validé')));
  if (live) say(reached ? `${count}. Objectif atteint !` : String(count));
}

function draw(landmarks, state, image) {
  const { videoWidth: w, videoHeight: h } = video;
  if (overlay.width !== w || overlay.height !== h) Object.assign(overlay, { width: w, height: h });
  ctx.clearRect(0, 0, w, h);
  if (image) ctx.drawImage(image, 0, 0, w, h);
  if (!landmarks) return;
  const colour = state.hint ? '#f1f5ea' : state.activeFaults.length ? '#ff6b4a' : '#c8f04b';
  ctx.strokeStyle = ctx.fillStyle = colour;
  ctx.lineWidth = Math.max(3, w / 220);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const { start, end } of CONNECTIONS) {
    if (start < 11 || end < 11) continue; // le visage n'apporte rien
    ctx.moveTo(landmarks[start].x * w, landmarks[start].y * h);
    ctx.lineTo(landmarks[end].x * w, landmarks[end].y * h);
  }
  ctx.stroke();
}

function stop() {
  const current = run;
  if (!current) return;
  run = null;
  release(current);
  session = buildSession({
    exercise,
    level: current.level,
    goal: current.goal,
    source: current.source,
    equipment: current.equipment,
    reps: current.analyzer.reps,
    durationMs: current.lastT - (current.firstT ?? current.lastT),
  });
  if (session.reps.length) saveSession(session);
  renderSummary(current.analyzer.reps);
}

// --- Bilan -----------------------------------------------------------------

function renderGuidedSummary() {
  const { valid, goal, completed, items } = session;
  $('verdict').textContent = completed ? 'Séance terminée' : 'Séance incomplète';
  $('verdict').className = completed ? 'good' : '';
  $('verdict-detail').textContent = `${valid} ${valid > 1 ? 'séries faites' : 'série faite'} sur ${goal}.`;
  fill($('fault-summary'), items.filter((i) => i.stoppedByPain).map((i) =>
    `${i.name} : arrêté sur douleur. Si elle persiste ou revient en courant, consulte.`));
  fill($('rep-list'), items.map((i) => [
    tag('span', i.name, i.setsDone === i.setsPlanned ? 'ok' : 'ko'),
    tag('small', `${i.setsDone} sur ${i.setsPlanned} séries`),
  ]));
  $('rep-list').previousElementSibling.hidden = false;
  $('effort-field').hidden = false;
  $('effort').value = '';
  $('share').hidden = !navigator.share;
  $('share-status').textContent = '';
  show('summary');
}

function renderSummary(details) {
  $('effort-field').hidden = true;
  const { valid, rejected, goal, completed, reps } = session;
  $('verdict').textContent = completed ? 'Séance validée' : 'Séance non validée';
  $('verdict').className = completed ? 'good' : '';
  $('verdict-detail').textContent = reps.length
    ? `${valid} ${valid > 1 ? exercise.unit : exercise.unit.replace(/s$/, '')} ${agree('validé', valid)} sur un objectif de ${goal}, ${rejected} ${agree('refusé', rejected)}.`
    : 'Rien n’a été détecté. Vérifie que tu es de profil et que ton corps entier est visible.';
  const totals = new Map();
  for (const label of reps.flatMap((r) => r.faults)) totals.set(label, (totals.get(label) ?? 0) + 1);
  fill($('fault-summary'), [...totals].sort((a, b) => b[1] - a[1]).map(([label, n]) => `${label} : ${n} fois`));
  fill($('rep-list'), reps.map((r, i) => [
    tag('b', r.n),
    tag('span', r.valid ? capital(agree('validé')) : r.faults.join(' + '), r.valid ? 'ok' : 'ko'),
tag('small', exercise.detail(r)),
    ...(details[i].keyframe ? [details[i].keyframe] : []),
    ...(r.unknown?.length ? [tag('span', `Non mesuré : ${r.unknown.join(', ')}`, 'note')] : []),
  ]));
  $('rep-list').previousElementSibling.hidden = reps.length === 0;
  $('share').hidden = !navigator.share;
  $('share-status').textContent = '';
  show('summary');
}

const summaryText = () => (session.items ? guidedPrompt([session]) : toPrompt(session, exercise.aiNote));

$('effort').append(...Array.from({ length: 10 }, (_, i) => new Option(i + 1)));
$('effort').addEventListener('change', () => {
  session.effort = Number($('effort').value) || undefined;
  updateSession(session);
});
$('copy-history').addEventListener('click', async () => {
  // Le détail de chaque répétition n'aide pas à choisir la séance suivante.
  const recent = loadSessions().slice(0, 10).map(({ reps, ...rest }) => rest);
  try {
    await navigator.clipboard.writeText(guidedPrompt(recent));
    $('history-status').textContent = 'Copié, colle-le dans la conversation avec ton coach.';
  } catch {
    $('history-status').textContent = 'La copie a été bloquée par le navigateur.';
  }
});
$('today-start').addEventListener('click', () => runGuided(planned, $('today-sound').checked));
$('share').addEventListener('click', async () => {
  try {
    await navigator.share({ text: summaryText() });
  } catch (error) {
    if (error.name !== 'AbortError') $('share-status').textContent = 'Partage impossible, utilise « Copier le bilan ».';
  }
});
$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(summaryText());
    $('share-status').textContent = 'Bilan copié, colle-le dans ton IA.';
  } catch {
    $('share-status').textContent = 'La copie a été bloquée par le navigateur.';
  }
});

$('options').addEventListener('submit', (event) => {
  event.preventDefault();
  begin();
});
$('pick-file').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', () => {
  const [file] = $('file').files;
  $('file').value = '';
  if (file) begin(file);
});
$('stop').addEventListener('click', stop);
$('switch-camera').addEventListener('click', switchCamera);
$('facing').addEventListener('change', () => saveCamera($('facing').value));
navigator.mediaDevices?.addEventListener?.('devicechange', () => {
  fillCameras($('facing'));
  if (run) offerSwitch(run);
});
$('again').addEventListener('click', renderHome);
document.addEventListener('visibilitychange', () => {
  if (run && document.visibilityState === 'visible') keepAwake(run);
});

$('exercise-field').hidden = exercises.length < 2;
const groups = Map.groupBy(exercises, (e) => (e.guided ? e.coach.family : 'Jugés par la caméra'));
$('exercise').append(...[...groups].map(([label, list]) => {
  const group = Object.assign(document.createElement('optgroup'), { label });
  group.append(...list.map((e) => new Option(e.name, e.id)));
  return group;
}));
fill($('templates'), TEMPLATES.map(({ name, when, code }) => [
  Object.assign(tag('a', name), { href: `?seance=${code}` }), ` : ${when}`,
]));
$('exercise').addEventListener('change', () => {
  exercise = exercises.find((e) => e.id === $('exercise').value);
  if (exercise.guided) {
    const { normal: [sets, amount], rest, unit, sides } = exercise.dose;
    Object.entries({ sets, amount, rest }).forEach(([id, value]) => { $(id).value = value; });
    $('amount-label').textContent = (unit === 's' ? 'Secondes' : 'Répétitions') + (sides ? ' par côté' : '');
  } else $('goal').value = exercise.goal;
  renderHome();
});
planned = readPlan();
renderHome();
fillCameras($('facing'), savedCamera());
