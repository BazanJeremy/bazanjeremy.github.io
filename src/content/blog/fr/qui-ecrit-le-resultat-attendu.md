---
title: "Quand l'agent code, qui écrit le résultat attendu ?"
tag: "IA & QA"
excerpt: "Anthropic décrit un cycle de développement où l'IA code, teste et relit, et où l'humain approuve de moins en moins. Le contrôle repose alors sur le résultat attendu. J'ai cherché, dans ses deux guides, qui est chargé de l'écrire."
lang: fr
slug: qui-ecrit-le-resultat-attendu
translationSlug: who-writes-the-expected-result
linkedin: https://www.linkedin.com/in/jeremy-bazan
draft: false
---

![Une fiche de test à deux colonnes. À gauche, les résultats obtenus : chaque ligne est remplie et cochée. À droite, les résultats attendus : des cases vides, en pointillés, et un crayon que personne ne tient.](../images/qui-ecrit-le-resultat-attendu.svg)

Pour passer à un développement mené avec des agents, Anthropic conseille de nommer six responsables : un sponsor, un product owner, un tech lead, un responsable sécurité, un ingénieur plateforme et un responsable des mises en production. J'ai cherché celui du test.

Il n'y est pas.

Réflexe de testeur : je cherche mon métier dans tout ce que je lis. J'ai donc repris les deux textes où Anthropic décrit cette organisation, en laissant les intitulés de poste de côté, avec une question plus utile. Dans ce modèle, qui écrit le résultat attendu ?

Je n'applique pas ce cycle. Ce qui suit est une lecture, pas un retour d'expérience.

## Deux textes, un modèle

Le premier est un guide, publié le 21 août. Son point de départ : l'IA écrit le code en quelques heures, et c'est maintenant tout ce qui l'entoure qui fait attendre. Il propose une boucle en six étapes, où chacune enregistre un fichier que la suivante lit : l'intention, la spécification, le plan, puis le code, ses tests et sa relecture.

Le second, du 17 décembre, répond à la question « par où commencer ? ». Une équipe, un goulot d'étranglement, un chiffre de vitesse et un chiffre de qualité.

Ce sont des textes d'éditeur. Le guide ne donne aucun résultat mesuré, et les gains chiffrés du second sont surtout ceux d'Anthropic, sur son propre code. Je les lis pour le modèle qu'ils décrivent, pas comme une preuve.

## L'humain relit moins, le test porte plus

Un schéma du second texte range les changements en trois niveaux de risque. Paiement, authentification : des humains relisent chaque étape. Prototype, script jetable : ils regardent le résultat. Entre les deux, les petites modifications bien testées : ils relisent « test results and findings », les résultats des tests et les constats.

Pas le code. Les résultats des tests.

Le texte l'assume. Faire passer davantage de changements avec moins d'approbations humaines doit être l'objectif affiché, une fois les garde-fous renforcés et si les données le permettent. Quelqu'un peut continuer à approuver chaque changement, précise-t-il : le niveau de risque lui dit alors à quel point regarder de près. L'argument se défend : relire ligne à ligne ne tient plus quand plusieurs agents produisent en parallèle.

Mais le poids se déplace. Si je ne lis que « tous les tests passent », ma lecture vaut ce que valent ces tests. Et un test sans résultat attendu [ne peut jamais échouer](/blog/sans-critere-dacceptation-pas-de-test) : il se contente de passer.

## Qui l'écrit, dans ces textes

**Pour corriger un bug, c'est réglé.** On demande d'abord à l'agent un test qui reproduit le bug. On vérifie qu'il échoue pour la bonne raison, on l'enregistre dans le dépôt, puis l'agent corrige sans avoir le droit d'y toucher. L'agent a rédigé le résultat attendu, un humain l'a contrôlé, et tout ça avant la correction. Je n'y changerais rien.

**Pour une nouvelle fonctionnalité, c'est plus flou.** Claude rédige la spécification, et le product owner la signe. Claude rédige aussi le plan, qui nomme les tests, et l'ingénieur le valide. Les tests sont ensuite générés par l'IA, comme le code. L'ingénieur doit bien donner à l'agent une cible vérifiable, par exemple « l'endpoint renvoie 200 avec le nouveau champ ». C'est un résultat attendu, mais technique.

Pour un écran, le guide désigne quelqu'un : le product owner prépare la maquette, et l'agent y compare ses captures. C'est un résultat attendu, avec un auteur. Mais une maquette montre à quoi l'écran ressemble, pas ce qu'il doit faire dans chaque cas.

Côté métier, je n'ai trouvé de critères d'acceptation nulle part dans le guide. Le fichier d'intention, à l'origine de tout, décrit le problème, le résultat visé, les utilisateurs et les systèmes concernés, les contraintes et les questions ouvertes. Claude doit demander à quoi ressemblera la réussite, mais l'exemple fourni n'a pas de rubrique pour l'écrire cas par cas.

**Le second texte comble une partie du trou.** Pour un premier atelier, il demande au moins dix cas d'acceptation, avec leur résultat attendu. Il y tient : s'ils manquent deux jours avant, il conseille de choisir un autre cas d'usage. Mais il ne dit pas qui les écrit. À la ligne suivante, il veut un propriétaire nommé pour chaque règle de l'entreprise. On peut penser au product owner, chargé des specs. Ce n'est pas écrit.

**Pour l'agent lui-même, quelqu'un est désigné.** Quand on change ses instructions ou son modèle, le guide fait rejouer 20 à 50 tâches réelles dont on connaît le résultat attendu : les « evals ». L'ingénieur plateforme les réunit, et l'équipe qui a géré un incident écrit le cas correspondant.

Le guide présente ces evals comme l'équivalent des contrôles QA de fin d'étape. C'est le raccourci qui me gêne. Elles disent si l'agent travaille aussi bien qu'hier. Elles ne disent pas si le logiciel fait ce que l'utilisateur attendait.

## Tout le monde peut être d'accord, et à côté

Le Nielsen Norman Group a fait une lecture voisine pour l'UX, fin octobre. À l'étape du test, l'IA juge la qualité sur des documents que l'équipe et elle ont écrits. Un angle mort introduit au départ traverse donc le test sans être contesté. L'auteur conseille aux spécialistes de l'UX de fixer avec le product owner ce qu'une intention doit prouver pour être acceptée : que le problème est réel, par exemple.

Le raisonnement vaut pour la QA. La spécification, le code, les tests et la relecture peuvent être parfaitement d'accord entre eux, et tous à côté du besoin. C'est la question de [l'indépendance du test](/blog/qui-verifie-le-verificateur), posée plus tôt : au moment où l'on écrit ce qu'on attend.

Hors d'Anthropic, l'enquête DORA 2025 de Google Cloud, menée auprès de près de 5 000 professionnels, associe désormais l'adoption de l'IA à un débit de livraison plus élevé, et toujours à une livraison moins stable. La vitesse est là. La stabilité, pas encore.

## Ce que je poserais sur la table

Si mon équipe partait dans cette direction, je demanderais quatre choses :

- **Un auteur pour chaque résultat attendu.** Ce qui doit se passer, ce qui ne doit pas, et le nom de la personne qui l'affirme. L'agent peut rédiger, comme il le fait pour un bug. Il ne signe pas.
- **Au moins un cas non passant par critère, écrit avant le code.** C'est lui qui fait arriver les questions.
- **Ce que les tests ne couvrent pas, à côté de ce qu'ils couvrent.** Si l'humain ne lit que les résultats, il doit aussi voir [ce qu'on a choisi de ne pas tester](/blog/tout-tester-est-impossible).
- **Deux suites pour deux questions.** Les evals pour l'agent, les critères d'acceptation pour le produit. Le vert de l'une ne vaut pas pour l'autre.

## Ce que ça ne règle pas

Écrire un résultat attendu prend du temps, et c'est justement ce temps que tout le monde veut gagner. Un résultat attendu signé peut être faux. Et rien n'oblige son auteur à être testeur : un product owner ou un développeur peut très bien tenir le crayon.

Je peux aussi voir un trou là où il n'y a qu'un raccourci. Le second texte cite l'« assurance » dans le périmètre du sponsor, et le guide promet à la QA un point de contrôle capable de suivre le rythme des agents. Aucun des deux ne dit de s'en passer.

En septembre, j'écrivais que [plus le code s'écrit vite, plus la qualité de ce qui est demandé devient le facteur limitant](/blog/qa-refinement-trop-tard). Ces deux textes m'en donnent la suite. Quand l'humain ne relit plus le code d'un changement, ce qu'il a demandé au départ devient son principal contrôle.

Chez vous, qui écrit le résultat attendu quand c'est l'agent qui code ?

---

*Sources : [The AI-native SDLC playbook](https://claude.com/resources/articles/the-ai-native-sdlc-playbook), Louis Claxton, Anthropic, 21 août 2026 ; [The path to an AI-native SDLC: where and how to start](https://claude.com/resources/articles/the-path-to-an-ai-native-sdlc-where-and-how-to-start), Louis Claxton, Reshmi Krishna et Bernard Park, Anthropic, 17 décembre 2026 ; [The Role of UX in Agentic Software Factories](https://www.nngroup.com/articles/ux-agentic-software-factories/), Tanner Kohler, Nielsen Norman Group, 30 octobre 2026 ; [rapport DORA 2025](https://cloud.google.com/blog/products/ai-machine-learning/announcing-the-2025-dora-report), Google Cloud, 23 septembre 2025. Sources en anglais, lues en décembre 2026.*
