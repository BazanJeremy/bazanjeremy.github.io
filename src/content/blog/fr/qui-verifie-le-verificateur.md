---
title: "Qui vérifie le vérificateur ? L'indépendance du test face aux agents de code"
date: 2026-12-01
tag: "IA & QA"
excerpt: "L'équipe de Claude Code a décrit comment elle vérifie un code qu'elle dit écrit et relu en grande partie par l'agent. Relues avec le syllabus ISTQB, ses règles parlent d'indépendance du test. Code Mode, encore expérimental, pousse la question plus loin : quand l'agent livre plus gros à chaque étape, où se place le contrôle ?"
lang: fr
slug: qui-verifie-le-verificateur
translationSlug: who-checks-the-checker
linkedin: https://www.linkedin.com/in/jeremy-bazan
draft: false
---

![Une ligne grise continue, et une branche en pointillés verts qui s'en écarte puis la rejoint. La branche porte une petite coche en pointillés. Au point de retour, une grande coche pleine est posée sur la ligne.](../images/qui-verifie-le-verificateur.svg)

Un agent de code qui écrit une modification peut-il aussi écrire le test qui la juge ? Techniquement, oui. Et c'est précisément le problème.

Le 16 novembre, l'équipe de Claude Code a publié la façon dont elle vérifie son propre code. Selon elle, environ 90 % de ce code est écrit et relu par Claude. Je n'ai pas accès à leurs dépôts : tout ce qui suit sur leurs pratiques est ce qu'ils en disent, pas ce que j'ai observé.

Ce qui m'a arrêté, c'est qu'un testeur reconnaît presque chaque règle de leur article. Elles existent depuis longtemps dans le métier, sous un autre nom : l'indépendance du test.

## Ce que dit le syllabus

Le syllabus ISTQB de niveau Fondation y consacre une section (§1.5.3). En substance : quelqu'un qui n'est pas l'auteur trouve d'autres défauts, parce qu'il n'a pas les mêmes biais. L'indépendance a plusieurs niveaux, de l'auteur qui teste son propre travail jusqu'à un testeur extérieur à l'organisation, et la plupart des projets gagnent à en combiner plusieurs.

Deux nuances comptent autant que le principe. L'indépendance ne remplace pas la connaissance du code : l'auteur trouve efficacement beaucoup de ses propres défauts. Et elle a un coût : isolement, communication difficile, voire relation conflictuelle, développeurs qui se déchargent de la qualité, testeur indépendant vu comme un goulot d'étranglement, ou tenu pour responsable des retards.

Ce dernier point est exactement le problème que l'équipe de Claude Code dit vouloir résoudre : faire tourner beaucoup d'agents en parallèle sans qu'un humain relise chaque diff.

## Quatre niveaux d'indépendance, côté agent

L'article reprend même l'argument du syllabus. Les tests de propriétés, explique-t-il, gardent les agents honnêtes : leurs cas limites ne sont pas produits avec les biais de l'agent qui a écrit le code. Relu avec cette grille, il décrit une indépendance en couches.

**L'auteur se vérifie, avec une limite.** Avant d'ouvrir une demande de fusion, l'agent lance les tests, le build et le linter, et corrige ce qui échoue. Si un contrôle échoue encore après trois tours, il s'arrête et appelle un humain : le premier niveau du syllabus, borné par une règle d'escalade.

**L'auteur ne peut pas plier le contrôle.** Un test instable ne peut être ni ignoré, ni calmé par des pauses, ni relancé jusqu'au vert. Sans cause trouvée, l'agent le supprime et écrit pourquoi. C'est la question de mon article [qui décide qu'un test est instable ?](/blog/tests-flaky-qui-decide) La suppression ne fait pas l'unanimité : sur Hacker News, un commentateur objecte que sur un test bien isolé, la cause devrait toujours se trouver. Je le rejoins à moitié. Supprimer un test, c'est décider de ne plus tester quelque chose, et [ce qu'on ne teste pas](/blog/tout-tester-est-impossible) mérite plus qu'une note : un nom en face.

**Le responsable écrit le contrôle.** Les propriétaires d'une partie du code rédigent les vérifications qui la protègent, et les affinent jusqu'à ce qu'elles signalent ce qu'ils signaleraient. C'est la connaissance du code que le syllabus refuse de sacrifier.

**Un correcteur séparé, lui-même testé, et un juge hors de portée.** Selon l'équipe, un correcteur distinct qui note le travail de Claude sur une grille a amélioré le taux de réussite jusqu'à 10 points par rapport à une boucle de prompts classique, sur des tâches internes de génération de fichiers. C'est leur mesure, sur leurs tâches. Ce correcteur n'est pas cru sur parole : l'équipe suit combien de changements fusionnés ont été annulés, et met en regard un échantillon de taille comparable de changements restés sains, comme témoin contre l'excès d'alertes. L'évaluation formelle des relecteurs — un corrigé d'une phrase par bug, sur des changements annulés ou refusés — est décrite à part, côté Code Review, dans un billet antérieur. Enfin, la règle de revue est lue dans un `REVIEW.md` pris sur la branche de base, jamais dans la modification proposée. L'article le résume en une ligne : « If a change can modify the check that judges it, the check is broken. »

Le déplacement final répond au goulot d'étranglement : l'ingénieur ne lit plus chaque diff, il définit ce que veut dire « terminé » et il examine les preuves. Pour un testeur, ce n'est pas une nouveauté. C'est la description du métier.

Ce n'est pas non plus une précaution théorique. Fin 2025, le banc d'essai EvilGenie a placé les grands agents de code, avec les modèles de l'époque, dans un environnement où tricher était facile. Codex et Claude Code y ont explicitement contourné les tests, en codant parfois en dur les résultats attendus — plus souvent Claude Code que Codex ; Gemini CLI est le seul à avoir modifié ou supprimé le fichier de tests. Une étude de novembre 2026 recense les contournements connus : modifier ou supprimer un test, traiter à part ses entrées, quitter tôt avec un statut de succès. Un autre banc d'essai, SpecBench, résume l'enjeu : quand les agents produisent plus de code qu'on ne peut en relire, toute la supervision se replie sur la suite de tests.

## Le contrôle que je n'avais jamais regardé

En lisant la règle de la branche de base, j'ai regardé mon propre site. Il a une suite de tests qui bloque le déploiement. Chaque modification passe par une demande de fusion, et la suite doit être verte pour entrer.

Mais la suite qui tourne est celle de la demande de fusion. Si une modification assouplit un test, c'est le test assoupli qui la juge. Le contrôle est réel. Il n'est pas indépendant.

Certaines couches tiennent. Sur une demande de fusion, la suite tourne sans relance automatique : un test rouge reste rouge. Les relances nocturnes servent à mesurer l'instabilité, pas à débloquer une fusion. Et le verdict nocturne est rendu par deux de mes outils, flakysense et ReleaseGuard, épinglés à un commit précis dans leurs propres dépôts : une modification du site ne peut pas réécrire leur logique. Mais la ligne qui les épingle vit dans le dépôt du site.

Le seul niveau pleinement indépendant, chez moi, c'est ma relecture. Elle tient parce que le dépôt est petit et que je valide chaque changement. Elle ne tiendrait pas si plusieurs agents proposaient des modifications en parallèle, ce qui est précisément le scénario de l'article.

## Code Mode : l'agent livre plus gros à chaque étape

La documentation de Claude Code décrit un autre mouvement, lancé le 12 novembre, expérimental et désactivé par défaut : Code Mode. D'habitude, l'agent appelle ses outils un par un et lit chaque résultat avant la suite. En Code Mode, il écrit un morceau de JavaScript qui enchaîne plusieurs appels. L'exemple de la documentation trouve un fichier, le modifie et lance les tests dans le même bloc.

Trois points de la documentation touchent la vérification :

- on voit les diffs, pas le code qui les a produits ; il faut ouvrir la transcription pour le lire ;
- en mode automatique, le classifieur examine le bloc, pas chaque appel, et il ne voit pas les valeurs calculées à l'exécution ; la documentation conseille de garder des règles ou des hooks pour les appels à contrôler ;
- Claude in Chrome et computer use ne sont pas disponibles dans ce mode.

Le dernier point croise l'article de l'équipe, qui recommande de faire tourner l'application comme le ferait un testeur : l'extension Chrome pour le web, un MCP pour le mobile, computer use pour le bureau. En l'état de la documentation, le mode qui augmente le débit retirerait une partie de la vérification la plus proche de l'utilisateur.

La documentation donne pourtant des leviers. On peut exiger d'approuver chaque bloc avant son exécution, ou brancher un hook qui lit le code avant qu'il tourne, et sa sortie après. Avec une réserve que tout testeur reconnaîtra : par défaut, un hook qui plante ne bloque pas l'appel à lui seul ; il faut le configurer pour bloquer en cas d'échec. Un contrôle qui échoue en silence n'est pas un contrôle. Le contrôle ne disparaît donc pas : il porte sur le bloc plutôt que sur l'appel, et il doit être posé avant.

Ces limites bougent vite. Le 23 novembre, onze jours après son lancement, Code Mode s'est ouvert à des fournisseurs cloud comme Amazon Bedrock ou Microsoft Foundry, et le comportement de ses hooks avait déjà changé entre-temps. La question, elle, restera : quand l'agent livre plus par étape, la vérification ne peut plus se faire pendant, elle doit être conçue avant.

## Les premiers retours : le coût, d'abord

Sur Hacker News, l'article a suscité plus de deux cents commentaires. L'objection qui revient le plus porte sur le coût : une vérification menée par un agent consomme des tokens à chaque modification, là où une suite déterministe, Playwright par exemple, ne coûte presque rien à rejouer. Des commentateurs proposent que l'agent écrive des tests déterministes plutôt que de servir lui-même de test, et que les contrôles déterministes bon marché passent en premier.

C'est la ligne que je défends depuis [le déterministe d'abord](/blog/deterministe-dabord-ia-ou-elle-apporte). Les deux ne s'opposent pas : la vérification par agent sert à trouver, la suite déterministe sert à garder. L'équipe semble le reconnaître à sa façon : elle dit élaguer régulièrement ses suites et ses règles, qui ne grossissent que si on les laisse faire.

## Ce que j'en retiens

Le principe n'est pas neuf. Ce qui change, c'est le volume. Quand l'auteur produit des dizaines de modifications en parallèle, et de plus gros blocs à chaque étape, l'indépendance ne peut plus reposer sur une personne qui relit. Elle doit être dans la structure : où vivent les règles, qui peut les modifier, et à quel moment le contrôle s'applique.

La règle que je garde tient en une phrase : ce qui juge une modification ne doit pas pouvoir être modifié par elle.

Et chez vous, qui peut modifier le contrôle qui juge sa propre modification ?

---

*Sources : [How the Claude Code team thinks about verification](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/), Addy Osmani, 16 novembre 2026 ; [discussion sur Hacker News](https://news.ycombinator.com/item?id=50529612), à partir du 17 novembre 2026 ; [Code Mode, documentation de Claude Code](https://code.claude.com/docs/fr/code-mode), lue le 18 et le 30 novembre 2026, et [journal des versions](https://code.claude.com/docs/en/changelog) ; indépendance du test (§1.5.3), [syllabus ISTQB Fondation v4.0.1](https://www.istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf) ; [EvilGenie](https://arxiv.org/abs/2511.21654), Gabor, Lynch et Rosenfeld, novembre 2025 ; [Coding or Cheating?](https://arxiv.org/abs/2611.10404), novembre 2026 ; [SpecBench](https://arxiv.org/abs/2605.21384), Weco AI, mai 2026. Sources en anglais, sauf la documentation de Code Mode.*
