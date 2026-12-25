import { PoseLandmarker } from '../vendor/mediapipe/vision_bundle.mjs';

const url = (path) => new URL(`../${path}`, import.meta.url).href;
let ready = null;
let clock = 0;

async function load() {
  const files = {
    wasmLoaderPath: url('vendor/mediapipe/wasm/vision_wasm_internal.js'),
    wasmBinaryPath: url('vendor/mediapipe/wasm/vision_wasm_internal.wasm'),
  };
  const create = (delegate) => PoseLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: url('models/pose_landmarker_full.task'), delegate },
    runningMode: 'VIDEO',
    numPoses: 1,
  });
  if (!document.createElement('canvas').getContext('webgl2')) {
    throw new Error('ce navigateur ne propose pas WebGL, nécessaire à l’analyse.');
  }
  // Dépannage : ajouter ?cpu à l'adresse si la détection se comporte mal sur un appareil.
  if (new URLSearchParams(location.search).has('cpu')) return create('CPU');
  try {
    return await create('GPU');
  } catch (error) {
    console.warn('GPU indisponible, passage sur le processeur', error);
    return create('CPU');
  }
}

export function loadPose() {
  ready ??= load().catch((error) => {
    ready = null;
    throw error;
  });
  return ready;
}

/** 1 personne : suivi rapide. Davantage : plus lent, mais on n'est pas piégé par un passant. */
export const setPeople = (landmarker, numPoses) => landmarker.setOptions({ numPoses });

const height = (person) => {
  const ys = person.map((p) => p.y);
  return Math.max(...ys) - Math.min(...ys);
};

/** Points normalisés de la personne la plus grande à l'image, ou null. */
export function detect(landmarker, image) {
  clock = Math.max(clock + 1, performance.now()); // MediaPipe exige un temps strictement croissant
  const people = landmarker.detectForVideo(image, clock).landmarks;
  return people.reduce((best, p) => (!best || height(p) > height(best) ? p : best), null);
}

export const CONNECTIONS = PoseLandmarker.POSE_CONNECTIONS;
