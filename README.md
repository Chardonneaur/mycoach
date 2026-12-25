# MyCoach

Pose ton téléphone, fais tes pompes : seules les répétitions correctes sont comptées.

L'analyse se fait dans le navigateur avec [MediaPipe Pose](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker). Aucune image n'est envoyée ni enregistrée.

## Lancer en local

    npm start    # puis http://localhost:8080
    npm test

La caméra exige HTTPS, sauf sur `localhost`. En cas de problème de détection sur un appareil, essayer l'adresse avec `?cpu`.

## Ajouter un exercice à répétitions

1. Créer `js/exercises/<nom>.js` sur le modèle de `pushup.js` : mesures, position attendue, seuils, fautes.
2. L'ajouter dans `js/exercises/index.js`.

`js/rep-engine.js` s'occupe du comptage et des refus. La course ou le lancer de javelot demanderont un autre moteur, car ce ne sont pas des répétitions.

## Licences tierces

`vendor/mediapipe` et `models/` : Google, Apache 2.0. Données de test : voir `tests/fixtures/README.md`.
