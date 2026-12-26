# MyCoach : guide pour l'IA qui coache un coureur de 800 m

Fichier généré par `npm run coach` : ne pas modifier à la main.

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

`https://chardonneaur.github.io/mycoach/?seance=<id>:<séries>x<quantité>,<id>:<séries>x<quantité>`

- La quantité est en répétitions ou en secondes selon l'exercice, par côté quand c'est précisé.
- Repos facultatif en secondes : `plank:3x40r30`.
- 15 exercices et 10 séries par exercice au maximum. Utiliser uniquement les identifiants de ce guide.
- L'application n'affiche pas la charge : la donner dans la réponse.
- Une séance guidée ne vérifie pas la technique : les séries sont déclarées par l'athlète.

## Séances types

- **Reprise en douceur** : Retour après une coupure, ou fatigue. Aucun saut.
  https://chardonneaur.github.io/mycoach/?seance=single-leg-bridge:2x8,calf-raise:2x10,soleus-raise:2x12,tibialis-raise:2x15,dead-bug:2x6,side-plank:2x15
- **Force** : Séance principale, une ou deux fois par semaine.
  https://chardonneaur.github.io/mycoach/?seance=squat:3x10,split-squat:3x8,single-leg-rdl:3x8,calf-raise:3x12,side-plank:3x30
- **Rebond et vitesse** : Jambes fraîches, quand la force est installée et sans aucune douleur.
  https://chardonneaur.github.io/mycoach/?seance=pogos:3x20,squat-jump:3x5,step-up:3x8,soleus-raise:3x15,plank:3x40
- **Gainage** : Courte et peu fatigante, possible un jour de footing.
  https://chardonneaur.github.io/mycoach/?seance=plank:3x40,side-plank:3x30,dead-bug:3x10,knee-hold:3x25

## Haut du corps

### Pompes (`pushup`)
- Intérêt : Bras et épaules toniques, avec un travail de gainage en prime.
- Doses (séries x rép.) : reprise 2x8, normal 3x12, avance 4x15 ; repos 60 s
- Matériel : aucun
- Impact : aucun
- Plus facile : mains sur un banc. Plus dur : pieds surélevés.
- À éviter si : douleur à l’épaule ou au poignet
- Peut aussi être compté et corrigé par la caméra, hors séance guidée.

### Tirage à un bras (`row`)
- Intérêt : Dos et épaules : bras efficaces et buste redressé dans la dernière ligne droite.
- Doses (séries x rép., par côté) : reprise 2x8, normal 3x10, avance 3x12 ; repos 60 s
- Matériel : haltère ou sac chargé, chaise
- Impact : aucun
- Plus facile : charge plus légère. Plus dur : charge plus lourde, descente en 3 secondes.
- À éviter si : douleur à l’épaule ou dans le bas du dos

## Force des jambes

### Squats (`squat`)
- Intérêt : La base de force des cuisses et des fessiers, à charger progressivement.
- Doses (séries x rép.) : reprise 2x8, normal 3x10, avance 4x6 ; repos 90 s
- Matériel : aucun ; haltères ou barre pour progresser
- Impact : aucun
- Plus facile : s’asseoir sur une chaise et se relever. Plus dur : haltères ou barre : à vide, il devient vite trop facile.
- À éviter si : douleur au genou ou dans le bas du dos
- Peut aussi être compté et corrigé par la caméra, hors séance guidée.

### Fente bulgare (`split-squat`)
- Intérêt : Force d’une jambe à la fois, comme dans la foulée : cuisses et fessiers pour tenir l’allure au deuxième tour.
- Doses (séries x rép., par côté) : reprise 2x6, normal 3x8, avance 4x6 ; repos 90 s
- Matériel : chaise ou banc stable ; haltères pour progresser
- Impact : aucun
- Plus facile : fente arrière, les deux pieds au sol. Plus dur : haltères dans les mains.
- À éviter si : douleur au genou ou à l’avant de la hanche

### Montée sur marche (`step-up`)
- Intérêt : Extension complète de hanche avec montée du genou opposé : le geste de la poussée en course.
- Doses (séries x rép., par côté) : reprise 2x8, normal 3x8, avance 4x8 ; repos 75 s
- Matériel : marche ou banc stable de 30 à 40 cm ; haltères pour progresser
- Impact : faible
- Plus facile : marche plus basse. Plus dur : haltères, ou montée plus explosive.
- À éviter si : douleur à l’avant du genou

### Soulevé de terre sur une jambe (`single-leg-rdl`)
- Intérêt : Ischio-jambiers et fessiers en position allongée, plus la stabilité de cheville et de bassin.
- Doses (séries x rép., par côté) : reprise 2x6, normal 3x8, avance 4x6 ; repos 90 s
- Matériel : aucun ; haltères pour progresser
- Impact : aucun
- Plus facile : une main au mur, ou la pointe arrière qui reste au sol. Plus dur : haltères.
- À éviter si : douleur vive à l’arrière de la cuisse ou dans le bas du dos

### Pont fessier sur une jambe (`single-leg-bridge`)
- Intérêt : Réveille et renforce les fessiers sans choc : utile en reprise et en échauffement.
- Doses (séries x rép., par côté) : reprise 2x8, normal 3x12, avance 3x15 ; repos 60 s
- Matériel : aucun
- Impact : aucun
- Plus facile : les deux pieds au sol. Plus dur : épaules sur un banc, ou charge sur le bassin.
- À éviter si : crampe ou douleur vive à l’arrière de la cuisse

### Ischios glissés (`hamstring-slide`)
- Intérêt : Freinage des ischio-jambiers, le muscle le plus exposé quand la vitesse augmente.
- Doses (séries x rép.) : reprise 2x4, normal 3x6, avance 3x10 ; repos 90 s
- Matériel : chaussettes ou serviette sur sol lisse
- Impact : aucun
- Plus facile : glisser moins loin. Plus dur : une jambe à la fois.
- À éviter si : douleur récente à l’arrière de la cuisse ; courbatures probables, pas dans les 72 h avant une séance de vitesse

## Mollets et pieds

### Mollet jambe tendue (`calf-raise`)
- Intérêt : Mollet et tendon d’Achille solides : renvoi du pied, et protection quand on reprend les pointes.
- Doses (séries x rép., par côté) : reprise 2x10, normal 3x12, avance 4x10 ; repos 60 s
- Matériel : marche, appui au mur ; haltère ou sac à dos pour progresser
- Impact : aucun
- Plus facile : sur deux jambes. Plus dur : sac à dos chargé.
- À éviter si : douleur au tendon d’Achille ou au mollet

### Mollet genou fléchi (`soleus-raise`)
- Intérêt : Le soléaire supporte la plus grosse charge du mollet en course ; il ne travaille vraiment que genou plié.
- Doses (séries x rép., par côté) : reprise 2x12, normal 3x15, avance 4x12 ; repos 60 s
- Matériel : appui au mur ; haltère pour progresser
- Impact : aucun
- Plus facile : sur deux jambes, ou assis. Plus dur : haltère, ou avant du pied sur une marche.
- À éviter si : douleur au tendon d’Achille ou au mollet

### Relevé de pointes (`tibialis-raise`)
- Intérêt : Renforce l’avant du tibia, très sollicité par la piste et les pointes.
- Doses (séries x rép.) : reprise 2x15, normal 3x20, avance 3x25 ; repos 45 s
- Matériel : mur
- Impact : aucun
- Plus facile : pieds plus près du mur. Plus dur : pieds plus loin du mur.
- À éviter si : douleur localisée sur l’os du tibia : consulter avant de continuer à courir

## Gainage et bassin

### Planche (`plank`)
- Intérêt : Un tronc qui ne s’écroule pas avec la fatigue : la foulée reste efficace dans les 200 derniers mètres.
- Doses (séries x s) : reprise 2x20, normal 3x40, avance 4x45 ; repos 45 s
- Matériel : aucun
- Impact : aucun
- Plus facile : genoux au sol. Plus dur : lever un pied en alternance.
- À éviter si : douleur dans le bas du dos

### Planche latérale (`side-plank`)
- Intérêt : Stabilise le bassin à chaque appui, surtout en virage.
- Doses (séries x s, par côté) : reprise 2x15, normal 3x30, avance 3x45 ; repos 45 s
- Matériel : aucun
- Impact : aucun
- Plus facile : genoux au sol. Plus dur : lever la jambe du dessus.
- À éviter si : douleur à l’épaule

### Dead bug (`dead-bug`)
- Intérêt : Apprend à bouger bras et jambes opposés sans que le bassin bouge, comme en course.
- Doses (séries x rép.) : reprise 2x6, normal 3x10, avance 3x14 ; repos 45 s
- Matériel : aucun
- Impact : aucun
- Plus facile : ne bouger que les jambes. Plus dur : extension en 4 secondes.
- À éviter si : douleur dans le bas du dos

### Genou haut tenu (`knee-hold`)
- Intérêt : Fléchisseurs de hanche et équilibre : garder les genoux hauts quand la fin de course se durcit.
- Doses (séries x s, par côté) : reprise 2x15, normal 3x25, avance 3x40 ; repos 45 s
- Matériel : aucun ; élastique autour des pieds pour progresser
- Impact : aucun
- Plus facile : une main au mur. Plus dur : élastique autour des pieds.
- À éviter si : douleur à l’aine ou à l’avant de la hanche

### Planche de Copenhague (`copenhagen`)
- Intérêt : Adducteurs : bassin stable et protection de l’aine quand la vitesse augmente.
- Doses (séries x s, par côté) : reprise 2x8, normal 3x15, avance 3x25 ; repos 60 s
- Matériel : chaise ou banc stable
- Impact : aucun
- Plus facile : genou, et non cheville, posé sur la chaise. Plus dur : cheville posée sur la chaise.
- À éviter si : douleur à l’aine ; courbatures probables les premières fois

## Rebond et explosivité

### Rebonds de cheville (`pogos`)
- Intérêt : Raideur de cheville : moins de temps au sol et une foulée plus économique.
- Doses (séries x rép.) : reprise 2x10, normal 3x20, avance 4x20 ; repos 90 s
- Matériel : sol souple (herbe, piste, tapis)
- Impact : modéré
- Plus facile : petits rebonds sans quitter le sol. Plus dur : plus haut, ou d’une jambe sur l’autre.
- À éviter si : reprise après blessure, douleur au tendon d’Achille, au mollet ou au tibia

### Saut vertical (`squat-jump`)
- Intérêt : Puissance des jambes : une vitesse maximale plus haute rend l’allure du 800 m plus facile.
- Doses (séries x rép.) : reprise 2x3, normal 3x5, avance 5x4 ; repos 120 s
- Matériel : sol souple
- Impact : fort
- Plus facile : monter vite sur la pointe des pieds sans décoller. Plus dur : saut sur une caisse.
- À éviter si : reprise après blessure, douleur au genou, au mollet ou au tendon d’Achille

### Foulées bondissantes (`bounding`)
- Intérêt : Puissance horizontale, l’exercice de saut le plus proche de la foulée du 800 m.
- Doses (séries x rép.) : reprise 2x8, normal 3x12, avance 4x16 ; repos 150 s
- Matériel : 30 à 40 m d’herbe ou de piste
- Impact : fort
- Plus facile : montées de genoux avec petit rebond. Plus dur : légère montée.
- À éviter si : reprise après blessure ; à réserver à ceux qui tiennent déjà 3 séries de rebonds de cheville sans douleur
