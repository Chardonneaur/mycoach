# MyCoach

Pose ton téléphone : il compte tes pompes, tes squats et tes lancers de javelot, seulement quand le geste est correct. Il guide aussi le renforcement musculaire pour le 800 m : séries, chrono, repos et voix.

L'analyse se fait dans le navigateur avec [MediaPipe Pose](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker). Aucune image n'est envoyée ni enregistrée.

## Lancer en local

    npm start    # puis http://localhost:8080
    npm test

La caméra exige HTTPS, sauf sur `localhost`. En cas de problème de détection sur un appareil, essayer l'adresse avec `?cpu`.

## Ajouter un exercice à répétitions

1. Créer `js/exercises/<nom>.js` sur le modèle de `pushup.js` : mesures, position attendue, seuils, fautes.
2. L'ajouter dans `js/exercises/index.js`.

La clé `demo` décrit l'animation de démonstration : des étapes, dessinées par `js/demo.js`. Le test `tests/demo.test.js` vérifie que le geste montré est validé en exigence stricte.

`js/rep-engine.js` s'occupe du comptage et des refus. 

Pour les squats, la profondeur est l'inclinaison moyenne des deux cuisses. Les genoux qui rentrent et l'arrondi du dos ne se voient pas de profil : ils ne sont pas jugés.

## Renforcement guidé et coach IA

Les exercices guidés sont dans `js/exercises/strength.js`. La caméra ne les juge pas : les séries sont déclarées par l'utilisateur.

Un lien décrit une séance complète : `?seance=squat:3x10,plank:3x40r30` (séries x répétitions ou secondes, `r` = repos). `js/session.js` le lit et construit l'enchaînement.

`coach.md` est le guide à donner à une IA pour qu'elle compose ces liens : règles de choix, catalogue, doses. Il est généré à partir des fiches : lancer `npm run coach` après toute modification, un test le vérifie. L'application étant publique, n'y mettre aucune donnée personnelle.

## Javelot

Seul le corps est analysé, donc ça marche aussi sans javelot. `js/throw-engine.js` repère le lancer en direct, puis le réévalue sur les images des dernières secondes. Les critères et seuils sont dans `js/exercises/javelin.js`.

Limites : vue de côté et caméra immobile obligatoires ; le passage du bras n'est jugé que sur une vidéo au ralenti ; l'angle, la trajectoire et la distance du javelot ne sont pas mesurés.

## Licences tierces

`vendor/mediapipe` et `models/` : Google, Apache 2.0. Données de test : voir `tests/fixtures/README.md`.
