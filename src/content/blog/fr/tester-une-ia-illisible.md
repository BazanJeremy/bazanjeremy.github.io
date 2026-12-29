---
title: "JEPA : comment tester une IA dont personne ne peut lire la réponse ?"
tag: "IA & QA"
excerpt: "Une JEPA ne répond ni par un mot ni par une image, mais par une suite de nombres. Pour la juger, les chercheurs mesurent sa surprise. Relue par un testeur, la méthode pose trois questions : l'usure du test, ce qui surprend le modèle, et le réglage du seuil."
lang: fr
slug: tester-une-ia-illisible
translationSlug: testing-an-unreadable-ai
linkedin: https://www.linkedin.com/in/jeremy-bazan
draft: false
---

![Une bulle de dialogue remplie de petits carrés de tons différents, sans un mot. Une loupe posée dessus les agrandit, sans les rendre plus lisibles.](../images/tester-une-ia-illisible.svg)

Quand un modèle de langage répond, je peux lire sa réponse. Elle est juste, fausse ou à côté, mais je peux la lire. C'est même souvent comme ça qu'on le teste : quelqu'un regarde.

Avec une JEPA, il n'y a rien à lire. Elle produit une suite de nombres, et personne ne peut la parcourir pour dire « c'est bon ».

Je n'en ai jamais utilisé. J'y suis arrivé par ma veille, en lisant comment les chercheurs s'y prennent pour les évaluer. Un testeur y retrouve ses méthodes, et ses ennuis.

## Ce que fait une JEPA

JEPA signifie *Joint Embedding Predictive Architecture*. Yann LeCun en a proposé l'idée en 2022. Un modèle de langage prédit le mot suivant. Une JEPA prédit un résumé, en nombres, de ce qu'on lui cache : la suite d'une vidéo, par exemple. J'ai comparé les deux [dans un article à part](/blog/jepa-ou-llm).

Ce résumé peut laisser de côté les détails imprévisibles. Pour prévoir qu'une balle va retomber, le modèle n'a pas à deviner chaque feuille de l'arbre derrière elle. L'approche intéresse donc ceux qui travaillent avec des caméras, des capteurs ou des robots. AMI Labs, la société que Yann LeCun a cofondée après son départ de Meta, vise l'industrie, la robotique et la santé.

Une JEPA n'est pas la seule IA à manier des nombres illisibles : ceux d'une recherche sémantique ne se lisent pas mieux. Mais au bout d'une recherche, il y a une liste de résultats. Ici, il n'y a rien au bout. On peut y brancher un système dont la sortie s'observe, comme un classifieur, un bras de robot ou un modèle de langage. On juge alors l'ensemble, et quand il se trompe, on ne sait pas qui s'est trompé.

## L'oracle : mesurer la surprise

Pour juger le modèle seul, les chercheurs ont emprunté une idée à la psychologie du développement. On montre à un nourrisson deux scènes presque identiques, dont une est physiquement impossible. S'il regarde celle-là plus longtemps, on en déduit qu'il s'attendait à autre chose.

Avec une JEPA, un calcul remplace le regard. Le modèle prédit la suite, on compare sa prédiction à ce qui arrive vraiment, et l'écart donne sa surprise. Reste à lui montrer deux vidéos et à regarder laquelle l'a le plus surpris.

Le syllabus ISTQB consacré au test des systèmes d'IA a un nom pour la difficulté : le problème de l'oracle. Quand rien ne donne le résultat attendu, comment décider qu'une sortie est correcte ? Il décrit aussi une parade qui ressemble beaucoup à celle des chercheurs, le test métamorphique : faute de pouvoir vérifier une sortie, on vérifie une relation entre deux sorties. Ici, elle tient en une ligne. L'impossible doit surprendre plus que le possible.

En février 2025, une équipe de Meta annonce que son modèle V-JEPA désigne la vidéo impossible dans 98 % des paires d'un banc d'essai, IntPhys. À ce score-là, un testeur commence à poser des questions.

## Le test trouve-t-il encore quelque chose ?

Quatre mois plus tard, Meta publie IntPhys 2. Le premier banc d'essai est saturé, expliquent les auteurs : ses scènes sont simples, et des modèles comme V-JEPA y obtiennent déjà de très bons scores. Le second ajoute des décors variés et des caméras en mouvement.

Le même V-JEPA y passe de 98 % à 54 %. Pile ou face donne 50 %. Les humains, 96 %. Sur l'ensemble des vidéos, aucun modèle testé n'atteint 60 %.

Rien ne s'est cassé entre les deux. On a changé de test. Une suite qui passe tout le temps finit par ne plus rien nous apprendre, et un banc d'essai aussi.

## La surprise réagit-elle à la bonne chose ?

Une surprise élevée dit que le modèle n'avait pas prévu ce qu'il voit. Elle ne dit pas pourquoi.

Un travail de novembre 2026, accepté dans un atelier de la conférence NeurIPS, a posé la question à V-JEPA 2. En images de synthèse, une bille tombe vers une plateforme, pleine ou percée d'un trou. Puis elle s'arrête, ou elle continue de tomber.

| | La bille s'arrête | La bille continue |
| --- | --- | --- |
| **Plateforme pleine** | normal | impossible |
| **Plateforme percée** | impossible | normal |

En moyenne, c'est l'arrêt qui surprend le plus le modèle, dans les deux décors. Au-dessus du trou, il a raison. Sur la plateforme pleine, il est plus étonné par la scène normale que par une bille qui passe à travers. Sa surprise suit la trajectoire. Elle ne suit pas la physique.

Les auteurs ont ensuite fixé un seuil d'alerte, réglé sur des scènes à part. Au total, l'exactitude équilibrée, c'est-à-dire la moyenne des taux de bonnes réponses sur les scènes normales et sur les scènes impossibles, atteint 53,9 %. Un peu mieux que le hasard. Décor par décor, c'est une autre histoire : 80,7 % au-dessus du trou, 27,1 % sur la plateforme pleine, où chaque scène normale déclenche une alerte.

La moyenne cachait une famille entière de fausses alertes. En production, ce serait l'alarme que tout le monde finit par couper.

Les mêmes auteurs montrent aussi que répéter une seule image peut surprendre le modèle davantage que la vraie vidéo, et que changer la couleur d'un bout à l'autre du film peut faire baisser sa surprise.

## Qui a réglé le seuil, et sur quoi ?

Le modèle ne dit jamais « impossible ». Il rend un écart. Pour en tirer un verdict, il faut choisir une règle de score, une durée de vidéo à lui montrer avant, un seuil. Ces choix appartiennent au test, pas au modèle.

Ils pèsent lourd. Dans l'étude de février 2025, la surprise moyenne sert à comparer deux vidéos, et la surprise maximale à en juger une seule. Dans IntPhys 2, la plupart des modèles ont tourné une douzaine de fois avec des réglages différents, et le tableau garde le meilleur passage. Les auteurs le disent, et ils ont mis de côté un lot de vidéos qui n'a servi qu'une fois. C'est ce que je demanderais à n'importe quelle équipe.

Dans un autre préprint, paru fin octobre, les auteurs ont entraîné une JEPA sur des traces de référence d'un microréacteur nucléaire en fonctionnement normal, puis injecté des pannes : un capteur de température, l'évacuation de la chaleur, des oscillations de puissance. Avec le même modèle, écrivent-ils, les résultats changent nettement selon la règle de score, les données de référence et le seuil. Ils présentent l'essai comme une vérification de principe, pas comme un résultat prêt à déployer.

Le modèle n'a pas bougé. Le verdict, si. Dans un rapport de test, ces réglages méritent autant de place que le résultat.

## Ce que j'écrirais avant le premier test

Si on me confiait demain une IA de ce genre, branchée sur des capteurs ou des caméras, je commencerais par écrire cinq choses. C'est une proposition, pas une méthode éprouvée.

- **Ce qui doit surprendre, et ce qui ne doit pas.** Un capteur débranché, oui. Une image un peu plus sombre, non. Les deux listes, avant le premier essai.
- **Des cas croisés.** La même fin, normale dans un décor et impossible dans l'autre. C'est ce croisement qui a piégé le modèle.
- **Un résultat par famille de cas.** Jamais la moyenne seule.
- **Un seuil réglé sur des cas qui ne servent pas à noter**, puis figé.
- **Ce qu'elle n'a pas le droit de rater**, écrit avant, comme pour [toute IA de détection](/blog/droit-a-lerreur-ia-de-detection).

## Ce que ça ne règle pas

Une surprise signale, elle n'explique pas. Un autre travail de novembre a comparé la surprise mesurée sur toute la vidéo et celle mesurée à l'endroit de l'anomalie : les deux peuvent se contredire, dans un sens comme dans l'autre. Un bon score global peut donc être bon pour une mauvaise raison.

Ces résultats ont leurs limites. Ils portent surtout sur des vidéos, souvent de synthèse, et sur quelques modèles : V-JEPA 2.1, sorti en mars 2026, ne figure dans aucun des deux travaux de novembre. Plusieurs sont des préprints.

La question, elle, dépasse JEPA. J'ai l'habitude de comparer une sortie à un résultat attendu. Quand la sortie ne se lit plus, il reste à écrire, avant, ce qui aurait dû surprendre.

Et vous, comment testez-vous un composant dont vous ne pouvez pas lire la sortie ?

---

*Sources : [A Path Towards Autonomous Machine Intelligence](https://openreview.net/pdf?id=BZ5a1r-kVsf), Yann LeCun, juin 2022 ; [V-JEPA 2](https://arxiv.org/abs/2506.09985), Meta, juin 2025, et [V-JEPA 2.1](https://arxiv.org/abs/2603.14482), mars 2026 ; [Intuitive physics understanding emerges from self-supervised pretraining on natural videos](https://arxiv.org/abs/2502.11831), Garrido et al., février 2025 ; [IntPhys 2](https://arxiv.org/abs/2506.09849), Bordes et al., juin 2025 ; [When Does Latent Prediction Error Support Physical Surprise Claims in Video World Models?](https://arxiv.org/abs/2611.01815), Hristov, Slavov et Vasilev, novembre 2026 ; [Probing Where Surprise Happens](https://arxiv.org/abs/2611.18979), Xu et Cai, novembre 2026 ; [GURU](https://arxiv.org/abs/2611.01001), Grosvenor et al., octobre 2026 (§10.5) ; oracles de test (§4.1.3) et test métamorphique (§6.1.5), [syllabus ISTQB CT-AI v2.0](https://istqb.org/certifications/certified-tester-ai-testing-ct-ai/), avril 2026 ; [AMI Labs](https://amilabs.xyz/) et [TechCrunch](https://techcrunch.com/2026/03/09/yann-lecuns-ami-labs-raises-1-03-billion-to-build-world-models/), mars 2026. Sources en anglais, lues en décembre 2026.*
