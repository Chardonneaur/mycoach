import { length, sample } from './figure.js';

const FADE = 200; // ms, pour les gestes qui ne reviennent pas à leur point de départ
const NEAR = '#f1f5ea', FAR = '#67745a', PROP = '#c8f04b', GROUND = '#38422f';

/** Joue en boucle la démonstration d'un exercice dans un canvas. */
export function createDemo({ canvas, caption, button }) {
  const ctx = canvas.getContext('2d');
  let demo = null, t = 0, last = null, playing = false, frame = null;

  function draw() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!demo || !width) return;
    const ratio = devicePixelRatio || 1;
    if (canvas.width !== Math.round(width * ratio)) canvas.width = Math.round(width * ratio);
    if (canvas.height !== Math.round(height * ratio)) canvas.height = Math.round(height * ratio);
    const [left, right, top] = demo.view;
    const bottom = 0.12;
    const scale = Math.min(canvas.width / (right - left), canvas.height / (bottom - top));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale,
      canvas.width / 2 - ((left + right) / 2) * scale, canvas.height - bottom * scale);
    ctx.lineCap = ctx.lineJoin = 'round';

    const line = (colour, thickness, ...points) => {
      ctx.strokeStyle = colour;
      ctx.lineWidth = thickness;
      ctx.beginPath();
      points.forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.stroke();
    };
    line(GROUND, 0.02, { x: left - 9, y: 0.03 }, { x: right + 9, y: 0.03 });

    const { pose, say } = sample(demo, t);
    if (caption.textContent !== say) caption.textContent = say;
    const p = demo.points(pose);
    ctx.globalAlpha = demo.cut && playing ? Math.min(1, t / FADE + 0.05, (length(demo) - t) / FADE) : 1;
    const arm = (s, colour) => line(colour, 0.085, p[11 + s], p[13 + s], p[15 + s]);
    const leg = (s, colour) => {
      line(colour, 0.115, p[23 + s], p[25 + s], p[27 + s]);
      line(colour, 0.075, p[29 + s], p[31 + s]);
      line(colour, 0.075, p[27 + s], p[29 + s]);
    };
    arm(0, FAR);
    leg(0, FAR);
    if (demo.prop) line(PROP, 0.025, ...demo.prop(pose, t));
    line(NEAR, 0.17, p[12], p[24]);
    ctx.fillStyle = NEAR;
    ctx.beginPath();
    ctx.arc(p[8].x, p[8].y, 0.125, 0, 7);
    ctx.fill();
    leg(1, NEAR);
    // Liseré sombre : le bras reste lisible quand il passe devant le buste.
    line('#1b211a', 0.12, p[12], p[14], p[16]);
    arm(1, NEAR);
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    if (last !== null) t = (t + Math.min(now - last, 100) * (demo.speed ?? 1)) % length(demo);
    last = now;
    draw();
    frame = requestAnimationFrame(tick);
  }

  function setPlaying(value) {
    playing = value;
    cancelAnimationFrame(frame);
    last = null;
    button.textContent = playing ? 'Pause' : 'Voir le geste';
    if (playing) frame = requestAnimationFrame(tick);
    else draw();
  }

  button.addEventListener('click', () => setPlaying(!playing));
  addEventListener('resize', draw);

  return {
    show(exercise) {
      demo = exercise.demo;
      canvas.setAttribute('aria-label', `Démonstration animée : ${exercise.name}`);
      // Animations réduites dans les réglages du système : image fixe, lecture à la demande.
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      t = still ? demo.still : 0;
      setPlaying(!still);
    },
    stop() { if (playing) setPlaying(false); },
  };
}
