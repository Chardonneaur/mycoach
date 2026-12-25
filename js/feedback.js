// Sons et voix : pendant l'effort, on ne regarde pas l'écran.
let audio = null;
let voiceOn = true;

/** À appeler depuis un clic : les navigateurs mobiles bloquent le son sinon. */
export function unlockSound(enabled) {
  voiceOn = enabled;
  if (!enabled) return;
  audio ??= new (window.AudioContext ?? window.webkitAudioContext)();
  audio.resume();
  if ('speechSynthesis' in window) speechSynthesis.speak(new SpeechSynthesisUtterance(''));
}

export function beep(good) {
  if (!voiceOn || !audio) return;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const now = audio.currentTime;
  osc.frequency.value = good ? 880 : 200;
  osc.type = good ? 'sine' : 'square';
  gain.gain.setValueAtTime(good ? 0.3 : 0.12, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
  osc.connect(gain).connect(audio.destination);
  osc.start(now);
  osc.stop(now + 0.26);
}

export function say(text) {
  if (!voiceOn || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const speech = new SpeechSynthesisUtterance(text);
  speech.lang = 'fr-FR';
  speech.rate = 1.15;
  speechSynthesis.speak(speech);
}
