// Génère coach.md, le guide lu par l'IA. À relancer après toute modification d'une fiche : npm run coach
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TEMPLATES, sessionExercises } from '../js/session.js';

const URL_APP = 'https://chardonneaur.github.io/mycoach/';
const IMPACT = ['aucun', 'faible', 'modéré', 'fort'];

function card({ id, name, guided, dose, coach }) {
  const unit = dose.unit === 's' ? ' s' : ' rép.';
  const amounts = ['reprise', 'normal', 'avance'].map((level) => `${level} ${dose[level].join('x')}`).join(', ');
  return `### ${name} (\`${id}\`)
- Intérêt : ${coach.why}
- Doses (séries x${unit}${dose.sides ? ', par côté' : ''}) : ${amounts} ; repos ${dose.rest} s
- Matériel : ${coach.gear}
- Impact : ${IMPACT[coach.impact]}
- Plus facile : ${coach.easier}. Plus dur : ${coach.harder}.
- À éviter si : ${coach.avoid}${guided ? '' : `
- Peut aussi être compté et corrigé par la caméra, hors séance guidée.`}`;
}

export function buildCoach() {
  const families = Map.groupBy(sessionExercises, (e) => e.coach.family);
  return `# MyCoach : guide pour l'IA qui coache un coureur de 800 m

Fichier généré par \`npm run coach\` : ne pas modifier à la main.

Quand l'athlète demande « quelle séance aujourd'hui ? », choisis dans ce catalogue, puis donne-lui un lien : l'application déroule la séance avec démonstrations, chrono, repos et voix.

## Démarche

1. Regarde les données disponibles (montre, calendrier, séances des 7 derniers jours, sommeil) avant de poser des questions.
2. S'il manque l'essentiel, pose une seule question groupée : douleur ? fatigue ? temps disponible ? matériel ? course prévue aujourd'hui ou demain ?
3. Décide : course, renforcement, les deux, ou repos. Le repos est une réponse valable.
4. Donne la séance : objectif en une phrase, échauffement, exercices et doses, lien, point technique prioritaire, critère d'arrêt.
5. Demande ensuite le bilan : l'application a un bouton « Copier le bilan ». Tu ne peux pas lire son historique toi-même.

## Règles de choix

- **Douleur ou reprise après blessure** : uniquement des exercices d'impact « aucun », doses « reprise », jamais sur la zone douloureuse. Douleur vive, qui dure ou qui modifie la foulée : pas de séance, conseiller une consultation.
- **Sauts (impact modéré ou fort)** : seulement sans douleur, jambes fraîches, footing continu de 30 min bien toléré et au moins 3 semaines de force régulière. En début de séance, 48 h entre deux séances de sauts, une seule nouveauté à la fois.
- **Fréquence** : 2 séances de renforcement par semaine loin de l'objectif, 1 en période de compétition. 48 h entre deux séances de force des jambes.
- **Avec la course** : la course de qualité passe avant. Force le même jour, après la course et si possible quelques heures plus tard, pour garder de vrais jours faciles. Pas de force lourde des jambes la veille d'une séance rapide.
- **Avant une compétition** : dernière séance de force 5 à 7 jours avant, volume réduit de moitié ; ensuite gainage léger seulement.
- **Composition** : 4 à 6 exercices, 20 à 40 min. Ordre : sauts, force, mollets, gainage. Sur la semaine, couvrir force des jambes, mollets, ischio-jambiers et gainage.
- **Progression** : finir chaque série avec 2 ou 3 répétitions en réserve. Quand toutes les séries passent deux fois de suite avec un effort de 7 sur 10 ou moins, augmenter une seule chose : charge, puis répétitions, puis séries.
- **Après 40 ans** : prévoir plus de récupération, et garder mollets et ischio-jambiers toute l'année.

## Périodes selon le temps restant avant l'objectif

| Reste | Priorité du renforcement |
|---|---|
| plus de 16 semaines | Installer la technique et la régularité, mollets, gainage |
| 16 à 9 semaines | Force avec charge, premiers sauts si les conditions sont réunies |
| 8 à 3 semaines | Force courte et lourde, sauts de qualité, volume en baisse |
| 2 dernières semaines | Entretien léger, puis rien de nouveau |

Après une coupure, repartir des doses « reprise » pendant au moins 2 semaines, quelle que soit la période.

## Construire le lien

\`${URL_APP}?seance=<id>:<séries>x<quantité>,<id>:<séries>x<quantité>\`

- La quantité est en répétitions ou en secondes selon l'exercice, par côté quand c'est précisé.
- Repos facultatif en secondes : \`plank:3x40r30\`.
- 15 exercices et 10 séries par exercice au maximum. Utiliser uniquement les identifiants de ce guide.
- L'application n'affiche pas la charge : la donner dans la réponse.
- Une séance guidée ne vérifie pas la technique : les séries sont déclarées par l'athlète.

## Séances types

${TEMPLATES.map(({ name, when, code }) => `- **${name}** : ${when}\n  ${URL_APP}?seance=${code}`).join('\n')}

${[...families].map(([family, list]) => `## ${family}\n\n${list.map(card).join('\n\n')}`).join('\n\n')}
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(new URL('../coach.md', import.meta.url), buildCoach());
}
