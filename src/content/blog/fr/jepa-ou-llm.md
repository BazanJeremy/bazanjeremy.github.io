---
title: "JEPA ou LLM : deux IA qui ne prédisent pas la même chose"
tag: "IA & QA"
excerpt: "On parle d'IA comme s'il n'y en avait qu'une, celle qui écrit. JEPA, elle, prédit la suite d'une scène. Les deux expliquées avec un verre au bord d'une table."
lang: fr
slug: jepa-ou-llm
translationSlug: jepa-or-llm
linkedin: https://www.linkedin.com/in/jeremy-bazan
draft: false
---

![Un verre penché au bord d'une table. À gauche, une bulle contient des lignes de texte. À droite, une autre bulle contient une grille de petits carrés.](../images/jepa-ou-llm.svg)

Quand on dit « l'IA », on pense presque toujours à la même chose : ChatGPT, Claude, Copilot. On pose une question, elle écrit une réponse.

Il en existe d'autres. L'une d'elles revient souvent, présentée comme la rivale : JEPA. Le nom n'aide pas, et la plupart des explications supposent qu'on le connaît déjà.

J'utilise des LLM dans mon travail. Je n'ai jamais utilisé de JEPA. Voici ce que j'en ai compris, avec un verre et une table.

## Un verre au bord d'une table

Imaginez un verre posé au bord d'une table. Quelqu'un le pousse du doigt. Vous savez déjà ce qui va se passer.

Vous n'avez pas cherché la phrase qui décrit la chute. Vous n'avez pas non plus calculé où finirait chaque éclat. Vous avez anticipé l'essentiel : il va tomber, et sans doute se casser.

Gardez cette scène en tête. Les deux IA partent d'elle, et n'en font pas la même chose.

## Le LLM prédit le mot suivant

LLM veut dire *Large Language Model*, grand modèle de langage. C'est le moteur des assistants qui écrivent.

Pendant son apprentissage, il lit une quantité énorme de textes, avec un exercice répété sans fin : deviner le prochain morceau de mot. Donnez-lui « Le verre glisse de la table et… », il proposera « tombe ».

C'est la suite la plus probable d'après ce qu'il a lu, et ici elle est juste. Il n'a pas eu besoin de voir un verre tomber. En enchaînant ces prédictions, il rédige un mail, résume un document ou écrit du code.

## JEPA prédit la suite de la scène

JEPA veut dire *Joint Embedding Predictive Architecture*. L'approche est défendue par Yann LeCun, prix Turing et ancien directeur scientifique de l'IA chez Meta.

Ses versions les plus connues n'apprennent pas en lisant, mais en regardant des images ou des vidéos. L'exercice change aussi : on cache une partie de ce qu'elles regardent, et elles doivent deviner ce qui manque. Quand ce qui manque est la fin de la vidéo, elles prédisent la suite.

Le point important est la forme de la réponse. JEPA ne redessine pas l'image cachée. Elle en prédit un résumé, écrit en nombres : c'est l'*embedding* de son nom. Si on pouvait le traduire, il dirait quelque chose comme « objet en chute, bientôt au sol ». Pas la position de chaque éclat ni le reflet sur le carrelage.

C'est voulu. Ces détails sont impossibles à prévoir, et chercher à les deviner ferait perdre du temps au modèle. Il garde ce qui se prévoit et laisse le reste.

C'est pour cela qu'on la dit « non générative » : elle ne fabrique ni texte ni image. Mais c'est bien une IA, au même titre que l'autre.

## Côte à côte

| | LLM | JEPA |
| --- | --- | --- |
| **Apprend surtout avec** | du texte | des images, des vidéos |
| **Prédit** | le mot suivant | un résumé de ce qui manque |
| **Répond par** | une phrase | une suite de nombres |
| **Sert à** | écrire, résumer, coder | reconnaître, anticiper |

Le tableau simplifie. Beaucoup de LLM acceptent aussi des images, et JEPA est une façon d'apprendre, pas un produit que l'on ouvre dans son navigateur.

## Rivales, vraiment ?

La rivalité vient d'un débat de fond. Pour Yann LeCun, les LLM sont très utiles, mais les faire grossir ne mènera pas à une intelligence de niveau humain : il leur manque un modèle du monde, donc la capacité de prévoir les conséquences de leurs actes.

Tout le monde ne tranche pas aussi net. En 2022, des chercheurs ont entraîné un modèle du type GPT à prédire des coups d'Othello, sans lui donner les règles. Ils y ont trouvé une représentation interne du plateau. Un jeu de société n'est pas le monde réel, mais prédire la suite peut donc apprendre plus que la suite.

Le débat porte sur l'avenir de la recherche. Pour l'usage, les deux répondent à des besoins différents. Et rien n'oblige à choisir.

## Les yeux et la voix

**Une JEPA peut servir d'yeux à un LLM.** En 2025, Meta a branché V-JEPA 2, son modèle entraîné sur des vidéos, à un modèle de langage. Le premier regarde, le second répond aux questions sur ce qui se passe à l'image. Parmi les modèles de taille comparable, les auteurs annoncent les meilleurs résultats du moment sur cinq tests sur sept.

**Une JEPA peut aussi s'approcher du langage.** Avec VL-JEPA, publié fin 2025, le modèle regarde une vidéo et prédit le sens de la réponse, pas ses mots. Un petit module la met en phrase, seulement quand on en a besoin.

Pour notre verre, cela donnerait : JEPA voit venir la chute, le LLM vous prévient avec une phrase claire. Aucun des deux ne remplace l'autre.

## Ce qui reste à prouver

Les LLM sont déjà dans nos outils. JEPA est encore surtout un sujet de recherche.

Complété par une soixantaine d'heures de vidéos de robots, V-JEPA 2 a piloté des bras robotisés dans deux laboratoires où il n'avait pas été entraîné. Il a réussi à saisir et déposer une tasse dans 80 % des essais, une boîte dans 65 %, à raison de dix essais par objet dans chaque laboratoire. On lui montrait pour cela chaque étape en photo : l'objet saisi, puis près du but, puis posé. C'est encourageant, et loin d'un robot à qui l'on confie sa vaisselle. Les auteurs signalent eux-mêmes que la position de la caméra compte, et que les erreurs s'accumulent quand il faut prévoir plus loin.

Ces chiffres viennent de l'équipe qui a créé le modèle. D'autres chercheurs l'ont justement testé sur une chute, dans une étude parue en novembre 2026. En images de synthèse, une bille tombe vers une plateforme pleine. En moyenne, ce que V-JEPA 2 avait prédit est plus proche d'une bille qui passe au travers que d'une bille qui s'arrête dessus.

Quant à l'IA de niveau humain, Yann LeCun, qui a depuis quitté Meta pour cofonder sa propre société, estimait en janvier 2026 qu'elle n'arriverait ni dans un an ni dans deux. Il faut d'abord, selon lui, des avancées majeures.

## Ce que ça change pour qui teste

Avec un LLM, je peux lire la réponse et la comparer à ce que j'attendais. Avec une JEPA seule, il n'y a rien à lire. J'ai consacré un article à cette question : [comment tester une IA dont personne ne peut lire la réponse](/blog/tester-une-ia-illisible).

Avant même de tester, une question fait déjà le tri : qu'est-ce que j'attends en sortie ? Une phrase, ou l'anticipation de ce qui va se passer ? Si on me présente « une IA » sans savoir répondre, c'est par là que je commencerais.

Et vous, quand on vous dit « IA », vous pensez à autre chose qu'à un assistant qui écrit ?

---

*Point de départ : [JEPA vs LLM](https://fenxi.fr/blog/jepa-vs-llm-predictive-ai-vs-generative-ai/), Nolwen Brosson, Fenxi, avril 2026. Sources : [I-JEPA](https://arxiv.org/abs/2301.08243), Assran et al., janvier 2023 ; [V-JEPA 2](https://arxiv.org/abs/2506.09985), Meta, juin 2025 (§3.1, §4.2, §4.3, §6 et §7) ; [VL-JEPA](https://arxiv.org/abs/2512.10942), Chen et al., décembre 2025 ; [When Does Latent Prediction Error Support Physical Surprise Claims in Video World Models?](https://arxiv.org/abs/2611.01815), Hristov, Slavov et Vasilev, novembre 2026 ; [Emergent World Representations](https://arxiv.org/abs/2210.13382), Li et al., octobre 2022 ; [Yann LeCun's new venture is a contrarian bet against large language models](https://www.technologyreview.com/2026/01/22/1131661/yann-lecuns-new-venture-ami-labs/), MIT Technology Review, janvier 2026. L'exemple du verre est une image, pas un essai réalisé.*
