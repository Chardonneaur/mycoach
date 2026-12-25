import { exercises } from './exercises/index.js';
import { beep, say, unlockSound } from './feedback.js';
import { toImageSpace } from './geometry.js';
import { CONNECTIONS, detect, loadPose } from './pose.js';
import { createRepAnalyzer } from './rep-engine.js';
import { buildSession, loadSessions, saveSession, toPrompt } from './report.js';

const $ = (id) => document.getElementById(id);
const video = $('video');
const overlay = $('overlay');
const ctx = overlay.getContext('2d');
const FILE_STEP = 1 / 20; // secondes entre deux images analysées d'une vidéo

let exercise = exercises[0];
let run = null;      // séance en cours
let session = null;  // dernier bilan

const fill = (list, items) => list.replaceChildren(...items.map((item) => {
  const li = document.createElement('li');
  li.append(...[item].flat());
  return li;
}));
const tag = (name, text, className = '') =>
  Object.assign(document.createElement(name), { textContent: text, className });
const show = (id) => {
  for (const screen of document.querySelectorAll('.screen')) screen.hidden = screen.id !== id;
  scrollTo(0, 0);
};

// --- Accueil ---------------------------------------------------------------

function renderHome() {
  $('exercise-name').textContent = exercise.name;
  fill($('setup'), exercise.setup);
  fill($('rules'), exercise.rules);
  const past = loadSessions().slice(0, 5);
  $('history').hidden = past.length === 0;
  fill($('history-list'), past.map((s) => {
    const day = new Date(s.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
    return `${s.exerciseName}, ${day} : ${s.valid} sur ${s.goal}${s.completed ? ', objectif atteint' : ''}`;
  }));
  show('home');
}

const cameraError = (error) => ({
  NotAllowedError: 'L’accès à la caméra est refusé. Autorise-la dans les réglages du navigateur pour ce site.',
  NotFoundError: 'Aucune caméra trouvée sur cet appareil.',
  NotReadableError: 'La caméra est déjà utilisée par une autre application.',
}[error.name] ?? `Impossible de démarrer : ${error.message}`);

async function begin(file) {
  if (!$('options').reportValidity()) return;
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
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: $('facing').value, width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      video.srcObject = stream;
      await video.play();
    }
    const landmarker = await loadPose();
    const level = $('level').value;
    run = {
      landmarker, stream, fileUrl, level,
      goal: Number($('goal').value),
      source: file ? 'video' : 'camera',
      analyzer: createRepAnalyzer(exercise.build(level)),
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
    submit.textContent = 'Démarrer la caméra';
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

function release({ stream, fileUrl, wakeLock }) {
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
  $('live').className = `screen ${current.stream && $('facing').value === 'user' ? 'mirror' : ''}`;
  show('live');
  keepAwake(current);
  (current.stream ? cameraLoop(current) : fileLoop(current)).catch((error) => {
    console.error(error);
    if (run !== current) return;
    stop();
    $('verdict-detail').textContent = `Analyse interrompue : ${error.message}`;
  });
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

async function cameraLoop(current) {
  let lastTime = -1;
  while (run === current) {
    await nextFrame();
    if (run !== current || video.readyState < 2 || video.currentTime === lastTime) continue;
    lastTime = video.currentTime;
    processFrame(current, performance.now());
  }
}

// Une vidéo est lue image par image : le résultat ne dépend pas de la vitesse de l'appareil.
async function fileLoop(current) {
  for (let t = 0; run === current; t += FILE_STEP) {
    if (Number.isFinite(video.duration) && t >= video.duration) break;
    await new Promise((resolve) => {
      const done = () => { clearTimeout(timer); video.onseeked = null; resolve(); };
      const timer = setTimeout(done, 3000);
      video.onseeked = done;
      video.currentTime = t;
    });
    if (run !== current || video.ended) break;
    processFrame(current, t * 1000);
  }
  if (run === current) stop();
}

function processFrame(current, t) {
  current.firstT ??= t;
  current.lastT = t;
  const landmarks = detect(current.landmarker, video);
  const points = landmarks && toImageSpace(landmarks, video.videoWidth / video.videoHeight);
  const state = current.analyzer.update(points, t);
  draw(landmarks, state);
  if (state.event) onEvent(current, state.event);
  if (performance.now() > current.flashUntil) {
    $('live').classList.remove('good', 'bad');
    $('message').textContent = state.hint ?? (state.phase === 'search' ? 'Tiens la position…' : '');
  }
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
  const { rep } = event;
  const count = current.analyzer.validCount;
  $('count').textContent = count;
  if (live) beep(rep.valid);
  if (!rep.valid) {
    const rejected = current.analyzer.reps.length - count;
    $('rejected').textContent = `${rejected} refusée${rejected > 1 ? 's' : ''}`;
    flash(current, false, rep.faults.map((f) => f.label).join(' + '));
    if (live) say(rep.faults[0].say);
    return;
  }
  const reached = count >= current.goal && !current.celebrated;
  current.celebrated ||= reached;
  flash(current, true, reached ? 'Objectif atteint !' : 'Validée');
  if (live) say(reached ? `${count}. Objectif atteint !` : String(count));
}

function draw(landmarks, state) {
  const { videoWidth: w, videoHeight: h } = video;
  if (overlay.width !== w || overlay.height !== h) Object.assign(overlay, { width: w, height: h });
  ctx.clearRect(0, 0, w, h);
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
    reps: current.analyzer.reps,
    durationMs: current.lastT - (current.firstT ?? current.lastT),
  });
  if (session.reps.length) saveSession(session);
  renderSummary();
}

// --- Bilan -----------------------------------------------------------------

function renderSummary() {
  const { valid, rejected, goal, completed, reps } = session;
  $('verdict').textContent = completed ? 'Séance validée' : 'Séance non validée';
  $('verdict').className = completed ? 'good' : '';
  $('verdict-detail').textContent = reps.length
    ? `${valid} ${exercise.unit} validées sur un objectif de ${goal}, ${rejected} refusée${rejected > 1 ? 's' : ''}.`
    : 'Aucune répétition détectée. Vérifie que tu es de profil et que ton corps entier est visible.';
  const totals = new Map();
  for (const label of reps.flatMap((r) => r.faults)) totals.set(label, (totals.get(label) ?? 0) + 1);
  fill($('fault-summary'), [...totals].sort((a, b) => b[1] - a[1]).map(([label, n]) => `${label} : ${n} fois`));
  fill($('rep-list'), reps.map((r) => [
    tag('b', r.n),
    tag('span', r.valid ? 'Validée' : r.faults.join(' + '), r.valid ? 'ok' : 'ko'),
    tag('small', `${r.minAngle}° · ${(r.durationMs / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} s`),
  ]));
  $('rep-list').previousElementSibling.hidden = reps.length === 0;
  $('share').hidden = !navigator.share;
  $('share-status').textContent = '';
  show('summary');
}

$('share').addEventListener('click', async () => {
  try {
    await navigator.share({ text: toPrompt(session) });
  } catch (error) {
    if (error.name !== 'AbortError') $('share-status').textContent = 'Partage impossible, utilise « Copier le bilan ».';
  }
});
$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(toPrompt(session));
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
$('again').addEventListener('click', renderHome);
document.addEventListener('visibilitychange', () => {
  if (run && document.visibilityState === 'visible') keepAwake(run);
});

$('exercise-field').hidden = exercises.length < 2;
$('exercise').append(...exercises.map((e) => new Option(e.name, e.id)));
$('exercise').addEventListener('change', () => {
  exercise = exercises.find((e) => e.id === $('exercise').value);
  renderHome();
});
renderHome();
