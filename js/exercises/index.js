import javelin from './javelin.js';
import pushup from './pushup.js';
import squat from './squat.js';
import strength from './strength.js';

// Pour ajouter un exercice jugé par la caméra : créer sa fiche sur le modèle de pushup.js, puis l'ajouter ici.
// Pour un exercice guidé : l'ajouter dans strength.js.
export const exercises = [pushup, squat, javelin, ...strength];
