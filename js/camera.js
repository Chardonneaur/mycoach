// Choix de la caméra. Le navigateur ne donne le nom des caméras qu'une fois l'accès autorisé :
// avant, on propose seulement « Avant » et « Arrière ».
const KEY = 'mycoach.camera';
const FACING = ['user', 'environment'];

export function savedCamera() {
  try { return localStorage.getItem(KEY) ?? 'user'; } catch { return 'user'; }
}
export function saveCamera(choice) {
  try { localStorage.setItem(KEY, choice); } catch { /* navigation privée : tant pis */ }
}

/** Caméras dont le nom est connu. */
export async function listCameras() {
  const devices = await navigator.mediaDevices?.enumerateDevices().catch(() => []) ?? [];
  return devices.filter((d) => d.kind === 'videoinput' && d.deviceId && d.label);
}

/** choice : 'user', 'environment' ou l'identifiant d'une caméra. */
export async function openCamera(choice) {
  const open = (source) => navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { ...source, width: { ideal: 1280 }, height: { ideal: 720 } },
  });
  if (FACING.includes(choice)) return open({ facingMode: choice });
  try {
    return await open({ deviceId: { exact: choice } });
  } catch (error) {
    // Caméra débranchée, ou identifiant renouvelé par le navigateur.
    if (!['OverconstrainedError', 'NotFoundError'].includes(error.name)) throw error;
    return open({ facingMode: 'user' });
  }
}

export const cameraId = (stream) => stream.getVideoTracks()[0].getSettings().deviceId;
export const cameraName = (stream) => stream.getVideoTracks()[0].label;

/** L'image est inversée comme dans un miroir, sauf avec la caméra arrière d'un téléphone. */
export function isMirrored(stream) {
  const [track] = stream.getVideoTracks();
  return track.getSettings().facingMode !== 'environment' && !/\b(back|rear|arrière)\b/i.test(track.label);
}

/** Remplit la liste déroulante en gardant le choix en cours. */
export async function fillCameras(select, choice = select.value) {
  const cameras = await listCameras();
  const named = document.createElement('optgroup');
  named.label = 'Caméras détectées';
  named.append(...cameras.map((c) => new Option(c.label, c.deviceId)));
  select.replaceChildren(
    new Option('Avant ou par défaut', 'user'),
    new Option('Arrière', 'environment'),
    ...(cameras.length ? [named] : []),
  );
  select.value = choice;
  if (select.selectedIndex < 0) select.value = 'user';
}
