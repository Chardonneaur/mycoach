// Renforcement pour le 800 m. Ces exercices sont guidés (séries, chrono, repos), pas jugés par la caméra.
//   dose  : [séries, quantité] par niveau ; `unit` vaut 'reps' ou 's' ; `sides` : à faire de chaque côté
//   coach : ce dont l'IA a besoin pour choisir l'exercice (repris dans coach.md par `npm run coach`)
//           impact : 0 aucun choc, 1 faible, 2 modéré, 3 fort
import { figure } from '../figure.js';

const RAD = Math.PI / 180;
const HANG = [0.05, 0.55];
const FLAT = -0.08; // hauteur de la cheville, pied à plat

/**
 * Pose : hip [x, y] ; trunk en degrés (90 debout, 180 allongé tête à gauche) ;
 * arms : mains par rapport à l'épaule ; feet : chevilles [x, y, rotation]. Côté caméra en premier.
 */
const animate = (steps, { view = [-1.4, 1.4, -1.95], still = 0, facing = 1, prop } = {}) => ({
  view,
  still,
  steps,
  ...(prop && { prop: () => prop.map(([x, y]) => ({ x, y })) }),
  points({ hip: [x, y], trunk, arms, feet }) {
    const shoulder = { x: x + 0.5 * Math.cos(trunk * RAD), y: y - 0.5 * Math.sin(trunk * RAD) };
    const [near, far] = [0, 1].map((i) => ({
      hand: { x: shoulder.x + arms[i][0], y: shoulder.y + arms[i][1] },
      ankle: { x: feet[i][0], y: feet[i][1] },
      foot: feet[i][2],
    }));
    const points = figure({ hip: { x, y }, shoulder, near, far, facing });
    // Allongé, la tête repose au sol au lieu de prolonger le buste.
    points[7] = points[8] = { ...points[8], y: Math.min(points[8].y, -0.12) };
    return points;
  },
});

const guided = (card) => ({ guided: true, ...card });

const stand = { hip: [0, -0.915], trunk: 88, arms: [HANG, HANG], feet: [[0, FLAT, 0], [0.05, FLAT, 0]] };

// --- Force des jambes --------------------------------------------------------

const lungeFeet = [[0.35, FLAT, 0], [-0.55, -0.5, 140]];
const lungeTop = { hip: [0.2, -0.86], trunk: 85, arms: [HANG, HANG], feet: lungeFeet };
const lungeLow = { hip: [0.1, -0.55], trunk: 75, arms: [HANG, HANG], feet: lungeFeet };
const splitSquat = guided({
  id: 'split-squat',
  name: 'Fente bulgare',
  dose: { reprise: [2, 6], normal: [3, 8], avance: [4, 6], unit: 'reps', sides: true, rest: 90 },
  coach: {
    family: 'Force des jambes',
    why: 'Force d’une jambe à la fois, comme dans la foulée : cuisses et fessiers pour tenir l’allure au deuxième tour.',
    gear: 'chaise ou banc stable ; haltères pour progresser',
    impact: 0,
    easier: 'fente arrière, les deux pieds au sol',
    harder: 'haltères dans les mains',
    avoid: 'douleur au genou ou à l’avant de la hanche',
  },
  setup: [
    'Pose le dessus du pied arrière sur une chaise calée contre un mur.',
    'Avance le pied avant d’un grand pas.',
    'Descends en 2 secondes, puis remonte en poussant dans le talon avant.',
  ],
  rules: ['Genou avant dans l’axe du pied', 'Buste légèrement penché, dos long', 'Le poids reste sur la jambe avant'],
  demo: animate([
    { at: 0, say: 'Pied arrière sur la chaise', pose: lungeTop },
    { at: 700, say: 'Descends en contrôlant', pose: lungeTop },
    { at: 2500, say: 'Pousse dans le talon avant', pose: lungeLow },
    { at: 2800, pose: lungeLow },
    { at: 3900, pose: lungeTop },
  ], { still: 2500, prop: [[-0.85, 0], [-0.85, -0.43], [-0.5, -0.43], [-0.5, 0]] }),
});

const stepLow = { hip: [0.02, -0.9], trunk: 78, arms: [[-0.25, 0.4], [0.3, 0.25]], feet: [[0.4, -0.43, 0], [0, FLAT, 0]] };
const stepHigh = { hip: [0.4, -1.26], trunk: 88, arms: [[0.3, 0.25], [-0.25, 0.4]], feet: [[0.4, -0.43, 0], [0.6, -0.82, 0]] };
const stepUp = guided({
  id: 'step-up',
  name: 'Montée sur marche',
  dose: { reprise: [2, 8], normal: [3, 8], avance: [4, 8], unit: 'reps', sides: true, rest: 75 },
  coach: {
    family: 'Force des jambes',
    why: 'Extension complète de hanche avec montée du genou opposé : le geste de la poussée en course.',
    gear: 'marche ou banc stable de 30 à 40 cm ; haltères pour progresser',
    impact: 1,
    easier: 'marche plus basse',
    harder: 'haltères, ou montée plus explosive',
    avoid: 'douleur à l’avant du genou',
  },
  setup: [
    'Pose un pied entier sur la marche.',
    'Monte en poussant sur cette jambe, sans élan de l’autre.',
    'Finis grand, genou opposé levé, puis redescends lentement.',
  ],
  rules: ['Toute la poussée vient de la jambe du dessus', 'Bassin de niveau', 'Descente en 2 à 3 secondes'],
  demo: animate([
    { at: 0, say: 'Pied entier sur la marche', pose: stepLow },
    { at: 700, say: 'Pousse et monte le genou opposé', pose: stepLow },
    { at: 1700, say: 'Redescends lentement', pose: stepHigh },
    { at: 2200, pose: stepHigh },
    { at: 4200, pose: stepLow },
  ], { view: [-1.3, 1.9, -2.2], still: 1700, prop: [[0.22, 0], [0.22, -0.35], [0.8, -0.35], [0.8, 0]] }),
});

const hinge = { hip: [-0.1, -0.89], trunk: 10, arms: [[0, 0.55], [0, 0.55]], feet: [[0, FLAT, 0], [-0.92, -0.87, 90]] };
const singleLegRdl = guided({
  id: 'single-leg-rdl',
  name: 'Soulevé de terre sur une jambe',
  dose: { reprise: [2, 6], normal: [3, 8], avance: [4, 6], unit: 'reps', sides: true, rest: 90 },
  coach: {
    family: 'Force des jambes',
    why: 'Ischio-jambiers et fessiers en position allongée, plus la stabilité de cheville et de bassin.',
    gear: 'aucun ; haltères pour progresser',
    impact: 0,
    easier: 'une main au mur, ou la pointe arrière qui reste au sol',
    harder: 'haltères',
    avoid: 'douleur vive à l’arrière de la cuisse ou dans le bas du dos',
  },
  setup: [
    'Debout sur une jambe, genou à peine déverrouillé.',
    'Recule les fesses : le buste descend, la jambe arrière monte.',
    'Reviens debout en serrant le fessier.',
  ],
  rules: ['Dos plat du début à la fin', 'Bassin face au sol, sans s’ouvrir', 'S’arrêter dès que ça tire derrière la cuisse'],
  demo: animate([
    { at: 0, say: 'Debout sur une jambe', pose: stand },
    { at: 600, say: 'Recule les fesses, dos plat', pose: stand },
    { at: 2600, say: 'Reviens en serrant le fessier', pose: hinge },
    { at: 2900, pose: hinge },
    { at: 4300, pose: stand },
  ], { still: 2600 }),
});

const alongside = [[0.565, 0.03], [0.565, 0.03]];
const bridgeLow = { hip: [0, -0.1], trunk: 180, arms: alongside, feet: [[0.45, FLAT, 0], [0.72, -0.45, -70]] };
const bridgeHigh = { hip: [-0.076, -0.365], trunk: 212, arms: alongside, feet: [[0.45, FLAT, 0], [0.62, -0.78, -90]] };
const bridge = guided({
  id: 'single-leg-bridge',
  name: 'Pont fessier sur une jambe',
  dose: { reprise: [2, 8], normal: [3, 12], avance: [3, 15], unit: 'reps', sides: true, rest: 60 },
  coach: {
    family: 'Force des jambes',
    why: 'Réveille et renforce les fessiers sans choc : utile en reprise et en échauffement.',
    gear: 'aucun',
    impact: 0,
    easier: 'les deux pieds au sol',
    harder: 'épaules sur un banc, ou charge sur le bassin',
    avoid: 'crampe ou douleur vive à l’arrière de la cuisse',
  },
  setup: ['Allongé sur le dos, un pied au sol près des fesses.', 'Tends l’autre jambe.', 'Monte le bassin, tiens 1 seconde, redescends.'],
  rules: ['Pousser dans le talon', 'Bassin de niveau', 'Serrer le fessier, sans cambrer'],
  demo: animate([
    { at: 0, say: 'Un pied au sol, l’autre jambe tendue', pose: bridgeLow },
    { at: 600, say: 'Pousse dans le talon', pose: bridgeLow },
    { at: 1600, say: 'Tiens une seconde', pose: bridgeHigh },
    { at: 2600, say: 'Redescends doucement', pose: bridgeHigh },
    { at: 3800, pose: bridgeLow },
  ], { still: 1600 }),
});

const slideIn = { hip: [-0.076, -0.365], trunk: 212, arms: alongside, feet: [[0.45, FLAT, 0], [0.48, FLAT, 0]] };
const slideOut = { hip: [0, -0.12], trunk: 182, arms: alongside, feet: [[0.8, FLAT, -20], [0.8, FLAT, -20]] };
const slideRest = { hip: [0, -0.1], trunk: 180, arms: alongside, feet: [[0.45, FLAT, 0], [0.48, FLAT, 0]] };
const hamstringSlide = guided({
  id: 'hamstring-slide',
  name: 'Ischios glissés',
  dose: { reprise: [2, 4], normal: [3, 6], avance: [3, 10], unit: 'reps', sides: false, rest: 90 },
  coach: {
    family: 'Force des jambes',
    why: 'Freinage des ischio-jambiers, le muscle le plus exposé quand la vitesse augmente.',
    gear: 'chaussettes ou serviette sur sol lisse',
    impact: 0,
    easier: 'glisser moins loin',
    harder: 'une jambe à la fois',
    avoid: 'douleur récente à l’arrière de la cuisse ; courbatures probables, pas dans les 72 h avant une séance de vitesse',
  },
  setup: ['Allongé sur le dos, talons sur une serviette, bassin levé.', 'Laisse glisser les talons vers l’avant en 4 secondes.', 'Pose le bassin, ramène les pieds, recommence.'],
  rules: ['Bassin haut le plus longtemps possible', 'Glisse lente et régulière', 'Arrêter la série si la glisse devient brusque'],
  demo: animate([
    { at: 0, say: 'Bassin levé, talons sur la serviette', pose: slideIn },
    { at: 500, say: 'Glisse en 4 secondes, bassin haut', pose: slideIn },
    { at: 4500, say: 'Bassin au sol, ramène les pieds', pose: slideOut },
    { at: 5700, say: 'Remonte le bassin', pose: slideRest },
    { at: 6500, pose: slideIn },
  ], { still: 4500 }),
});

// --- Mollets et pieds ----------------------------------------------------------

const onWall = [[0.45, 0.2], [0.45, 0.2]];
const calfLow = { hip: [-0.01, -1.055], trunk: 90, arms: onWall, feet: [[-0.014, -0.221, -20], [-0.25, -0.55, 60]] };
const calfHigh = { hip: [0.06, -1.2], trunk: 90, arms: onWall, feet: [[0.082, -0.366, 40], [-0.2, -0.7, 60]] };
const calfRaise = guided({
  id: 'calf-raise',
  name: 'Mollet jambe tendue',
  dose: { reprise: [2, 10], normal: [3, 12], avance: [4, 10], unit: 'reps', sides: true, rest: 60 },
  coach: {
    family: 'Mollets et pieds',
    why: 'Mollet et tendon d’Achille solides : renvoi du pied, et protection quand on reprend les pointes.',
    gear: 'marche, appui au mur ; haltère ou sac à dos pour progresser',
    impact: 0,
    easier: 'sur deux jambes',
    harder: 'sac à dos chargé',
    avoid: 'douleur au tendon d’Achille ou au mollet',
  },
  setup: ['Avant du pied sur une marche, talon dans le vide, une main au mur.', 'Monte le plus haut possible.', 'Descends en 3 secondes, talon sous la marche.'],
  rules: ['Jambe tendue', 'Amplitude complète', 'Appui sur le gros orteil, cheville dans l’axe'],
  demo: animate([
    { at: 0, say: 'Talon sous la marche', pose: calfLow },
    { at: 1000, say: 'En haut, tiens une seconde', pose: calfHigh },
    { at: 1900, say: 'Descends en 3 secondes', pose: calfHigh },
    { at: 4900, pose: calfLow },
  ], { still: 1000, view: [-1.4, 1.4, -2.15], prop: [[0.05, 0], [0.05, -0.2], [0.6, -0.2], [0.6, 0]] }),
});

const soleusLow = { hip: [-0.1, -0.83], trunk: 86, arms: onWall, feet: [[0, FLAT, 0], [-0.25, -0.35, 60]] };
const soleusHigh = { hip: [-0.03, -0.91], trunk: 86, arms: onWall, feet: [[0.069, -0.159, 35], [-0.2, -0.43, 60]] };
const soleus = guided({
  id: 'soleus-raise',
  name: 'Mollet genou fléchi',
  dose: { reprise: [2, 12], normal: [3, 15], avance: [4, 12], unit: 'reps', sides: true, rest: 60 },
  coach: {
    family: 'Mollets et pieds',
    why: 'Le soléaire supporte la plus grosse charge du mollet en course ; il ne travaille vraiment que genou plié.',
    gear: 'appui au mur ; haltère pour progresser',
    impact: 0,
    easier: 'sur deux jambes, ou assis',
    harder: 'haltère, ou avant du pied sur une marche',
    avoid: 'douleur au tendon d’Achille ou au mollet',
  },
  setup: ['Sur une jambe, genou plié à environ 30°, mains au mur.', 'Monte sur l’avant du pied sans tendre le genou.', 'Redescends en 2 à 3 secondes.'],
  rules: ['Le genou garde le même angle', 'Appui sur le gros orteil'],
  demo: animate([
    { at: 0, say: 'Genou plié, il ne bouge plus', pose: soleusLow },
    { at: 1000, say: 'Monte sans tendre le genou', pose: soleusHigh },
    { at: 1600, say: 'Descends lentement', pose: soleusHigh },
    { at: 3800, pose: soleusLow },
  ], { still: 1000 }),
});

const againstWall = (turn) => ({ hip: [-0.25, -0.86], trunk: 90, arms: [HANG, HANG], feet: [[0, FLAT, turn], [0.03, FLAT, turn]] });
const tibialis = guided({
  id: 'tibialis-raise',
  name: 'Relevé de pointes',
  dose: { reprise: [2, 15], normal: [3, 20], avance: [3, 25], unit: 'reps', sides: false, rest: 45 },
  coach: {
    family: 'Mollets et pieds',
    why: 'Renforce l’avant du tibia, très sollicité par la piste et les pointes.',
    gear: 'mur',
    impact: 0,
    easier: 'pieds plus près du mur',
    harder: 'pieds plus loin du mur',
    avoid: 'douleur localisée sur l’os du tibia : consulter avant de continuer à courir',
  },
  setup: ['Dos et fesses contre un mur, pieds un pas devant.', 'Lève les pointes le plus haut possible.', 'Redescends sans claquer les pieds.'],
  rules: ['Jambes tendues', 'Talons au sol', 'Descente contrôlée'],
  demo: animate([
    { at: 0, say: 'Dos au mur, pieds devant', pose: againstWall(0) },
    { at: 700, say: 'Lève les pointes', pose: againstWall(-28) },
    { at: 1200, say: 'Redescends doucement', pose: againstWall(-28) },
    { at: 2400, pose: againstWall(0) },
  ], { still: 700, prop: [[-0.38, 0], [-0.38, -1.8]] }),
});

// --- Gainage et bassin -----------------------------------------------------------

const plankPose = {
  hip: [0.496, -0.268], trunk: 172.9, arms: [[-0.27, 0.3], [-0.27, 0.3]], feet: [[1.325, -0.165, 75], [1.325, -0.165, 75]],
};
const plank = guided({
  id: 'plank',
  name: 'Planche',
  dose: { reprise: [2, 20], normal: [3, 40], avance: [4, 45], unit: 's', sides: false, rest: 45 },
  coach: {
    family: 'Gainage et bassin',
    why: 'Un tronc qui ne s’écroule pas avec la fatigue : la foulée reste efficace dans les 200 derniers mètres.',
    gear: 'aucun',
    impact: 0,
    easier: 'genoux au sol',
    harder: 'lever un pied en alternance',
    avoid: 'douleur dans le bas du dos',
  },
  setup: ['Avant-bras au sol, coudes sous les épaules.', 'Corps droit des épaules aux talons.', 'Respire normalement jusqu’au signal.'],
  rules: ['Fessiers et ventre serrés', 'Ni creux ni bosse au niveau du bassin', 'Arrêter dès que le bassin descend'],
  demo: animate([
    { at: 0, say: 'Coudes sous les épaules, corps droit', pose: plankPose },
    { at: 2500, say: 'Serre les fessiers et respire', pose: plankPose },
    { at: 5000, pose: plankPose },
  ], { view: [-0.6, 1.75, -1.15], facing: -1 }),
});

const sidePlank = guided({
  id: 'side-plank',
  name: 'Planche latérale',
  dose: { reprise: [2, 15], normal: [3, 30], avance: [3, 45], unit: 's', sides: true, rest: 45 },
  coach: {
    family: 'Gainage et bassin',
    why: 'Stabilise le bassin à chaque appui, surtout en virage.',
    gear: 'aucun',
    impact: 0,
    easier: 'genoux au sol',
    harder: 'lever la jambe du dessus',
    avoid: 'douleur à l’épaule',
  },
  setup: ['Sur le côté, avant-bras au sol, coude sous l’épaule.', 'Pieds l’un sur l’autre, monte le bassin.', 'Tiens jusqu’au signal, puis change de côté.'],
  rules: ['Corps droit de la tête aux pieds', 'Bassin haut, sans basculer', 'Respirer normalement'],
});

const UP = [0, -0.56], OVER = [-0.5, -0.2];
const TABLE = [0.42, -0.52, -90], LONG = [0.81, -0.2, -70];
const bug = (arms, feet) => ({ hip: [0, -0.1], trunk: 180, arms, feet });
const bugStart = bug([UP, UP], [TABLE, TABLE]);
const bugOne = bug([OVER, UP], [TABLE, LONG]);
const bugTwo = bug([UP, OVER], [LONG, TABLE]);
const deadBug = guided({
  id: 'dead-bug',
  name: 'Dead bug',
  dose: { reprise: [2, 6], normal: [3, 10], avance: [3, 14], unit: 'reps', sides: false, rest: 45 },
  coach: {
    family: 'Gainage et bassin',
    why: 'Apprend à bouger bras et jambes opposés sans que le bassin bouge, comme en course.',
    gear: 'aucun',
    impact: 0,
    easier: 'ne bouger que les jambes',
    harder: 'extension en 4 secondes',
    avoid: 'douleur dans le bas du dos',
  },
  setup: ['Allongé sur le dos, bras au ciel, genoux au-dessus du bassin.', 'Éloigne un bras et la jambe opposée en soufflant.', 'Reviens, puis change. Chaque extension compte pour une répétition.'],
  rules: ['Le bas du dos reste collé au sol', 'Mouvement lent', 'Descendre moins bas si le dos se creuse'],
  demo: animate([
    { at: 0, say: 'Dos collé au sol', pose: bugStart },
    { at: 1500, say: 'Bras et jambe opposés s’éloignent', pose: bugOne },
    { at: 2800, say: 'Reviens, puis change', pose: bugStart },
    { at: 4300, pose: bugTwo },
    { at: 5600, pose: bugStart },
  ], { still: 1500, view: [-1.4, 1.4, -1.2] }),
});

const kneeUp = { ...stand, arms: [[-0.25, 0.4], [0.3, 0.2]], feet: [[0.42, -0.495, 0], [0.05, FLAT, 0]] };
const kneeHold = guided({
  id: 'knee-hold',
  name: 'Genou haut tenu',
  dose: { reprise: [2, 15], normal: [3, 25], avance: [3, 40], unit: 's', sides: true, rest: 45 },
  coach: {
    family: 'Gainage et bassin',
    why: 'Fléchisseurs de hanche et équilibre : garder les genoux hauts quand la fin de course se durcit.',
    gear: 'aucun ; élastique autour des pieds pour progresser',
    impact: 0,
    easier: 'une main au mur',
    harder: 'élastique autour des pieds',
    avoid: 'douleur à l’aine ou à l’avant de la hanche',
  },
  setup: ['Debout sur une jambe, monte l’autre cuisse à l’horizontale.', 'Tiens la position, bras en position de course.', 'Change de jambe au signal.'],
  rules: ['Rester grand sur la jambe d’appui', 'Pointe du pied relevée', 'Bassin de niveau'],
  demo: animate([
    { at: 0, say: 'Debout, bien grand', pose: stand },
    { at: 900, say: 'Cuisse à l’horizontale, tiens', pose: kneeUp },
    { at: 4000, pose: kneeUp },
    { at: 4900, pose: stand },
  ], { still: 900 }),
});

const copenhagen = guided({
  id: 'copenhagen',
  name: 'Planche de Copenhague',
  dose: { reprise: [2, 8], normal: [3, 15], avance: [3, 25], unit: 's', sides: true, rest: 60 },
  coach: {
    family: 'Gainage et bassin',
    why: 'Adducteurs : bassin stable et protection de l’aine quand la vitesse augmente.',
    gear: 'chaise ou banc stable',
    impact: 0,
    easier: 'genou, et non cheville, posé sur la chaise',
    harder: 'cheville posée sur la chaise',
    avoid: 'douleur à l’aine ; courbatures probables les premières fois',
  },
  setup: ['Planche latérale, intérieur du genou du dessus sur une chaise calée.', 'La jambe du dessous reste libre sous la chaise.', 'Monte le bassin et tiens, puis change de côté.'],
  rules: ['Corps droit', 'Coude sous l’épaule', 'Redescendre en douceur'],
});

// --- Rebond et explosivité -----------------------------------------------------------

const ELBOWS = [[0.22, 0.35], [0.22, 0.35]];
const pogoLow = { hip: [0, -0.945], trunk: 88, arms: ELBOWS, feet: [[0, -0.12, 15], [0.05, -0.12, 15]] };
const pogoHigh = { hip: [0, -1.11], trunk: 88, arms: ELBOWS, feet: [[0, -0.28, 45], [0.05, -0.28, 45]] };
const pogos = guided({
  id: 'pogos',
  name: 'Rebonds de cheville',
  dose: { reprise: [2, 10], normal: [3, 20], avance: [4, 20], unit: 'reps', sides: false, rest: 90 },
  coach: {
    family: 'Rebond et explosivité',
    why: 'Raideur de cheville : moins de temps au sol et une foulée plus économique.',
    gear: 'sol souple (herbe, piste, tapis)',
    impact: 2,
    easier: 'petits rebonds sans quitter le sol',
    harder: 'plus haut, ou d’une jambe sur l’autre',
    avoid: 'reprise après blessure, douleur au tendon d’Achille, au mollet ou au tibia',
  },
  setup: ['Debout, pieds largeur de bassin.', 'Rebondis sur l’avant du pied, jambes presque tendues.', 'Cherche le contact au sol le plus court possible.'],
  rules: ['Genoux presque tendus', 'Contact bref et silencieux', 'Arrêter la série quand le rebond s’écrase'],
  demo: animate([
    { at: 0, say: 'Rebonds courts, jambes presque tendues', pose: pogoLow },
    { at: 230, pose: pogoHigh },
    { at: 460, pose: pogoLow },
  ], { still: 230, view: [-1.4, 1.4, -2.15] }),
});

const BACK = [-0.35, 0.4], SKY = [0.1, -0.55];
const dip = { hip: [-0.22, -0.6], trunk: 60, arms: [BACK, BACK], feet: stand.feet };
const takeOff = { hip: [0.02, -1.0], trunk: 88, arms: [[0.35, -0.3], [0.35, -0.3]], feet: [[0.04, -0.17, 45], [0.09, -0.17, 45]] };
const flying = { hip: [0.02, -1.2], trunk: 89, arms: [SKY, SKY], feet: [[0, -0.37, 50], [0.05, -0.37, 50]] };
const squatJump = guided({
  id: 'squat-jump',
  name: 'Saut vertical',
  dose: { reprise: [2, 3], normal: [3, 5], avance: [5, 4], unit: 'reps', sides: false, rest: 120 },
  coach: {
    family: 'Rebond et explosivité',
    why: 'Puissance des jambes : une vitesse maximale plus haute rend l’allure du 800 m plus facile.',
    gear: 'sol souple',
    impact: 3,
    easier: 'monter vite sur la pointe des pieds sans décoller',
    harder: 'saut sur une caisse',
    avoid: 'reprise après blessure, douleur au genou, au mollet ou au tendon d’Achille',
  },
  setup: ['Debout, pieds largeur de bassin.', 'Fléchis vite, bras en arrière, puis saute le plus haut possible.', 'Reçois-toi souplement, reprends ton équilibre, recommence.'],
  rules: ['Qualité avant quantité : chaque saut à fond', 'Genoux dans l’axe à la réception', 'Réception silencieuse'],
  demo: animate([
    { at: 0, say: 'Debout, stable', pose: stand },
    { at: 600, say: 'Fléchis, bras en arrière', pose: stand },
    { at: 1100, say: 'Saute à fond', pose: dip },
    { at: 1350, pose: takeOff },
    { at: 1650, say: 'Réception souple', pose: flying },
    { at: 1950, pose: { ...takeOff, arms: [[0.35, 0.1], [0.35, 0.1]] } },
    { at: 2250, pose: { ...dip, arms: [[0.3, 0.3], [0.3, 0.3]] } },
    { at: 3100, pose: stand },
  ], { still: 1650, view: [-1.5, 1.5, -2.35] }),
});

const swap = ({ arms, feet, ...pose }) => ({ ...pose, arms: [arms[1], arms[0]], feet: [feet[1], feet[0]] });
const FORE = [0.3, 0.2], REAR = [-0.3, 0.35];
const push = { hip: [0, -0.93], trunk: 82, arms: [FORE, REAR], feet: [[-0.35, -0.18, 60], [0.35, -0.55, 0]] };
const flight = { hip: [0, -1.1], trunk: 84, arms: [FORE, REAR], feet: [[-0.5, -0.5, 80], [0.45, -0.55, -5]] };
const landing = { hip: [0, -0.93], trunk: 84, arms: [[0, 0.4], [0, 0.4]], feet: [[-0.25, -0.5, 70], [0.2, -0.12, 0]] };
const bounding = guided({
  id: 'bounding',
  name: 'Foulées bondissantes',
  dose: { reprise: [2, 8], normal: [3, 12], avance: [4, 16], unit: 'reps', sides: false, rest: 150 },
  coach: {
    family: 'Rebond et explosivité',
    why: 'Puissance horizontale, l’exercice de saut le plus proche de la foulée du 800 m.',
    gear: '30 à 40 m d’herbe ou de piste',
    impact: 3,
    easier: 'montées de genoux avec petit rebond',
    harder: 'légère montée',
    avoid: 'reprise après blessure ; à réserver à ceux qui tiennent déjà 3 séries de rebonds de cheville sans douleur',
  },
  setup: ['Pars en trottinant sur l’herbe ou la piste.', 'Allonge chaque foulée en un bond, genou haut.', 'Compte un appui par répétition, reviens en marchant.'],
  rules: ['Pousser jusqu’au bout de la jambe', 'Pied sous le bassin à la réception', 'Arrêter quand les bonds raccourcissent'],
  demo: animate([
    { at: 0, say: 'Pousse loin, genou haut', pose: push },
    { at: 300, pose: flight },
    { at: 600, pose: landing },
    { at: 800, pose: swap(push) },
    { at: 1100, pose: swap(flight) },
    { at: 1400, pose: swap(landing) },
    { at: 1600, pose: push },
  ], { still: 300, view: [-1.4, 1.4, -2.15] }),
});

// --- Haut du corps -----------------------------------------------------------

const row = (hand) => ({ hip: [-0.15, -0.85], trunk: 15, arms: [hand, [0.1, 0.5]], feet: [[0, FLAT, 0], [-0.2, FLAT, 0]] });
const rowing = guided({
  id: 'row',
  name: 'Tirage à un bras',
  dose: { reprise: [2, 8], normal: [3, 10], avance: [3, 12], unit: 'reps', sides: true, rest: 60 },
  coach: {
    family: 'Haut du corps',
    why: 'Dos et épaules : bras efficaces et buste redressé dans la dernière ligne droite.',
    gear: 'haltère ou sac chargé, chaise',
    impact: 0,
    easier: 'charge plus légère',
    harder: 'charge plus lourde, descente en 3 secondes',
    avoid: 'douleur à l’épaule ou dans le bas du dos',
  },
  setup: ['Une main sur une chaise calée, buste penché, dos plat.', 'Tire la charge vers la hanche, coude près du corps.', 'Redescends lentement, bras tendu.'],
  rules: ['Dos plat et immobile', 'Le coude monte, l’épaule reste basse'],
  demo: animate([
    { at: 0, say: 'Dos plat, bras tendu', pose: row([0, 0.56]) },
    { at: 500, say: 'Tire vers la hanche', pose: row([0, 0.56]) },
    { at: 1400, say: 'Redescends lentement', pose: row([-0.2, 0.1]) },
    { at: 1800, pose: row([-0.2, 0.1]) },
    { at: 3400, pose: row([0, 0.56]) },
  ], { still: 1400, prop: [[0.28, 0], [0.28, -0.44], [0.68, -0.44], [0.68, 0]] }),
});

export default [
  splitSquat, stepUp, singleLegRdl, bridge, hamstringSlide,
  calfRaise, soleus, tibialis,
  plank, sidePlank, deadBug, kneeHold, copenhagen,
  pogos, squatJump, bounding,
  rowing,
];
