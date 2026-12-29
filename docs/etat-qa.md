# État de la suite de tests et du nocturne

À ouvrir devant un test rouge, avant de toucher à la CI ou au nocturne, ou pour retrouver une
mesure. Ce que la suite couvre, et pourquoi, est dans `tests/README.md`.
Lire une seule section : `sed -n '/^## Titre exact/,/^## /p' docs/etat-qa.md`. Règles courtes : `CLAUDE.md`.

Texte déplacé tel quel de `CLAUDE.md` le 25.12.2026 (T70) : « ce fichier » y désigne donc
`CLAUDE.md`, et un « gotcha » est une section de `docs/pieges.md`, `docs/articles.md` ou
`docs/dependances.md`. Les passages « Relevé en T70 » sont neufs.

## Dernier état mesuré

**État de la suite QA au 29.12 (T83), sous Astro 7.5.1, sharp 0.35.5 et Playwright 1.64.0** : **2793 tests,
9 projets**, trente de plus avec un article, donc 270 pages. **Ensemble bloquant : 1159 sur 1159**, contre un serveur statique, en trois
parts de deux processus : 9,1 min. Au premier passage, un rouge dans `a11y/axe`, au Japon, page 2 de la liste, sur un motif nouveau.
L'article y décale les cartes d'un rang, et la première porte maintenant neuf lignes d'extrait. Axe s'arrête d'ordinaire au fil de la
lampe (`pseudoContent`), tant que ce fil couvre plus du quart de la surface du texte ; ici 13 964 px² pour un quart de 16 602 : il continue et
bute sur le bas du fond de nuit, derrière la lampe (`elmPartiallyObscuring`). Vérifié : extrait ramené à sept lignes, ou fond retiré, le
motif disparaît. La page n'a pas de défaut : 10,2 pour 1 au pire, à trois tailles et dans les deux langues, et aucun pixel ne change
sous le texte si la nuit devient magenta. Motif admis, puis les 138 contrôles d'axe relancés : 138 passés. **Un article publié peut donc
rougir un contrôle d'axe sans défaut de page** : mesurer, puis admettre. Firefox et WebKit : pas lancés, rien du code ni des styles du
site ne change.
Avant, en T82 : **2763 tests,
9 projets**, un de plus par moteur, dans `gate/blog-reading`. **Ensemble bloquant : 1145 sur 1145**, contre un serveur statique,
en quatre parts de deux processus : 12,7 min, processeur à 100 % et presque plus de mémoire. Ne pas dépasser six processus en tout.
`gate/blog-reading` dans WebKit puis Firefox, ici : 31 sur 31 chacun. Sous Linux : résultat dans la PR de T82.
Au départ, **un instable du passage sous Linux du 28.12 sur `main`** (run 52243270224, 1554 tests : 1518 passés, 35 sautés, 0 rouge),
le parcours au Japon à 1280 px, dans WebKit. Dans sa trace, les clics prennent 0,7 à 1,1 s sur une liste, 5,6 et 6,1 s sur un article,
puis plus de 10 s, leur limite : la page était trop lente à dessiner. Médianes ici, sans carte graphique, avant et après : 152 et 63 ms par
image à 1280 px, 332 et 126 à 1920, 48 et 16 sur un téléphone. Firefox et Chrome : pas de différence (`docs/pieges.md`, « Blog des univers »).
Avant, en T81 : **2760 tests,
9 projets**, vingt de plus par moteur, deux par accueil, dans `gate/post-cards`. **Ensemble bloquant : 1144 sur 1144**, contre un
serveur statique, en deux fois : 1130 d'un bloc, en 8,9 min, et 14 rouges d'une seule cause, au Japon, où axe ne juge pas un nombre
d'un seul chiffre ; mesuré, admis comme sur les pages de liste, puis les 136 contrôles d'axe relancés : 136 passés.
Les 401 contrôles touchés, dans les deux autres moteurs, sous Windows, l'un après l'autre : WebKit 401 sur 401 ; Firefox 391 passés
et 10 sautés, voulus. Dix de Firefox avaient d'abord dépassé leur délai, la machine s'étant mise en veille au milieu ; relancés seuls,
10 sur 10. Firefox et WebKit sous Linux : résultat dans la PR de T81.
Mesuré à la main, sans test : la section des articles des cinq univers dans 26 tailles de fenêtre, de 320 à 1920 px, en français et en
anglais, sur l'accueil et sous un article ; et le contraste de chacun de ses textes contre les pixels qui sont dessous, au repos, survolé
et au clavier, dans huit tailles : tous passent AA, sauf le bord d'un titre du sport, que touche le cadre du clavier, comme avant.
Avant, en T80 : **2700 tests**, 1124 bloquants, sur 1124, sans réessai ; le contrôle des mots coupés du sport, réécrit juste après,
relancé seul : 2 sur 2 dans chacun des trois moteurs. Deux articles de plus, donc 260 pages au lieu de 230. Lancé en deux parts simultanées de quatre processus, sur un seul serveur : 10,9 min, plus lent que d'un bloc en T78.
Les contrôles modifiés de `world-sport` et `blog-contract` passent aussi dans Firefox et dans WebKit, ici. Sous Linux, le 28.12 : aucun rouge.
Avant, en T78 : **2606 tests**, 1082 bloquants, sur 1082, `npm run test:gate` d'un bloc sur la version finale, en 8,5 min, sans réessai.
Le blog existe dans cinq univers, donc 230 pages au lieu de 54, mais l'ensemble bloquant n'a pris que 97 tests : `gate/blog-worlds` compare
les 176 nouvelles à celles des Rayons X, et les autres contrôles n'ouvrent que celles-ci (`openedPages`), plus une page
de chaque forme dans chaque univers (`samplePages`). Sous Windows, les six fichiers qui touchent au blog, dans les deux autres
moteurs : Firefox 147 sur 147, WebKit 132 passés et 15 sautés, voulus. **Firefox et WebKit
sous Linux** (`suite=cross-browser`, 1502 tests, 52 min, run 52140793100) : 1462 passés, 35 sautés, 3 rouges et 2 instables, tous dans WebKit.
Un des instables, `gate/home-switch`, l'était déjà en T77. Les quatre autres sont des **délais, pas des pages fausses** : ces tests ouvrent 30 ou
54 pages à la suite en 30 s, et deux s'arrêtaient à la 48e et à la 54e. Une page du blog coûte plus à ouvrir depuis T78 : 130 ms dans
WebKit, ici, au lieu de 28, contre 230 pour un accueil. **Corrigé en T79 par `test.slow()`** dans les neuf tests de cette sorte. Reproduit
ici avec une limite de 5 s : les neuf anciennes versions échouent, huit des nouvelles passent, la neuvième demande 16,5 s. Relancés sous Linux le 28.12 :
les neuf passent dans WebKit, en 17 à 44 s sur les 90 permises.
⚠️ **Firefox et WebKit ne se lancent pas ensemble sur la machine de Jérémy** : trois rouges dans WebKit, des délais encore, et 30 sur 30 une
fois seul (mesuré le 27.12, trois fenêtres chacun).
**En ligne depuis le 27.12, 18 h 39** : les 519 fichiers du site sont ceux d'un `main` construit en LF, `prod-http` 5 sur 5, `motion` 14 sur 14.
`prod-http` était rouge jusque-là pour les 176 adresses nouvelles, comme attendu. Il vérifie aussi qu'une adresse
sans slash final, comme le site les écrivait jusque-là, redirige en une seule fois.
Avant, en T77 : **2405 tests**, 985 bloquants, sur 985.
Lancés ici d'un bloc, sur la version finale : 985 passés, 0 échec, en 8 min. `gate/home-sound` dans Firefox : 114 sur 114 ; sans sortie
audio, 104 passés et 10 sautés. Firefox et WebKit sous Linux, version finale : résultat dans la PR de T77.
Avant, en T76 : mêmes nombres, dont 130 tests bloquants pour les bruitages des quatre autres univers, et 90 dans chacun des deux
autres moteurs. Un passage à huit processus au lieu de six en avait passé 984 : « survoler un lien ne pousse rien autour de lui », sur
`/`, avait dépassé ses 90 s. Seul, ce test prend 8 s, contre le site en ligne aussi. Une autre suite tournait au même moment, processeur
à 100 % : lien vraisemblable, pas prouvé. Dans Firefox, sous Windows, `gate/home-sound` a d'abord donné 113 sur 114 : le premier son
finissait avant que le deuxième geste n'arrive. L'oreille des tests (`helpers/heard`) fige donc un son dès qu'il joue. **Firefox et
WebKit sous Linux** (`suite=cross-browser`, 1398 tests, 49 min, run 52061373358) : 1364 passés, 31 sautés, 1 instable déjà connu
(plus bas) et **2 échecs, corrigés en T77**, au clavier sur la page du sport, dans WebKit : une flèche vers le bas sur le dernier outil n'y
choisit rien, alors que Chromium et Firefox reviennent au premier. Le site avait raison de se taire ; le test prend maintenant l'autre flèche.
Avant, en T74 : 2095 tests, 855 bloquants. Lancés ici d'un bloc : 853 passés, et 2 rouges à cause d'un test encore en
brouillon ; corrigé, il passe. Firefox et WebKit sous Linux (`suite=cross-browser`, 1218 tests, 39 min) : 1194 passés, 21 sautés,
1 instable déjà connu (plus bas) et **2 échecs, corrigés** : dans Firefox, le son de secours ne s'annonçait jamais « coupé ». Reproduit
ici à l'identique en privant Firefox de sortie audio : l'horloge de Web Audio y reste à zéro. Ce n'est pas le site ; ces deux tests
se sautent dans ce cas. Relancé avec la version finale des tests : 1194 passés, 23 sautés, 1 instable, 0 échec.
⚠️ **Firefox laisse parfois tomber une bonne piste** (vu sous Windows, huit navigateurs à la fois) : il la refuse, « could not be decoded » pour
une piste juste à l'octet près, ou ne répond rien. Le site passe alors par Web Audio : sur 4 959 gestes mesurés à part, aucun sans son. Les
tests, eux, comptaient la piste refusée comme un son, et leur horloge arrêtée n'atteignait jamais les 2,5 s laissées au lecteur : 2 ratés
sur 50 essais de « le son le reste d'une page à l'autre », un refus à chaque raté. Dans Firefox, `helpers/heard` oublie maintenant une piste refusée, et
rend ses 2,5 s au site : 80 sur 80, dont 2 refus. Ailleurs, un son qui passe par Web Audio fait échouer le test. **Un vrai défaut du site était dessous** : sans réponse, le secours partait deux fois
(`docs/pieges.md`, « Son des univers »). Le raté de T74, même page et même étape (1 sur 54 essais, puis 0 sur 104 allers-retours en boucle), est
vraisemblablement un refus, pas démontré : trace perdue. Chaque lancement vide `test-results/` : donner à chacun son dossier
(`PW_OUTPUT_DIR`). Pourquoi Firefox fait cela : **inconnu**.
⚠️ **Sans sortie audio, comme sur les machines de GitHub, Firefox annonce une erreur en plein son, puis une fausse fin** : mesuré ici, 72 ms
au lieu de 922 (`OnMediaSinkAudioError`). Le premier passage de T77 sous Linux (1398 tests, run 52070147231) n'avait aucun échec dans WebKit,
et **14 dans Firefox**, tous dans `gate/home-sound` : l'écoute, qui note les erreurs depuis T77, effaçait un son bien parti. Celle d'avant
acceptait la fausse fin, 0 à 0,4 s après le départ au lieu de 0,7 à 2,5. Elle rend maintenant ce lecteur muet : il se passe de sortie, et va à
sa vraie fin. Un son cassé en route reste « refusé », quoi que le navigateur annonce ensuite.
**Avant d'envoyer un changement de cette écoute**, jouer `home-sound` dans un Firefox sans sortie audio : 3 min ici, au lieu de 45 en ligne.
Ajouter `'media.cubeb.force_null_context': true` aux `firefoxUserPrefs` de `playwright.config.ts`, sans le commiter. Les 14 échecs y
étaient, et 7 autres.
⚠️ **Sur ce PC, lancer Firefox avec `--workers=4`.** Huit Firefox neufs à la fois figent l'accueil après le premier geste : 22 pages sur 106
sans réponse pendant 3 à 19 s (mesuré le 27.12 sur `/`), autant sans le son et sans la trace, et 0 sur 26 sur une page de texte. Un test
du son en est vraisemblablement tombé ; sa page, elle, n'est pas revenue en 90 s. Avec un seul Firefox, comme chez un visiteur : 0 sur 18,
réponse en 18 ms. À quatre, 228 tests du son sans raté, et aussi vite. À huit, le lecteur reste aussi sans réponse plus de 3 s à 7 premiers
gestes sur 42, contre 0 sur 22 avec un seul navigateur, où le son arrive en 0,1 s. Ce qui bloque Firefox : inconnu.
Avant, en T73 : 2013 tests, 1992 passés, 21 sautés, 0 échec, 0 instable, lancés en
lots contre un serveur statique et la production, **un navigateur à la fois**. Juste avant, WebKit et Firefox
ensemble avaient fait dépasser leurs 90 s à deux tests de WebKit (« Sans mouvement », les deux pages du
Japon) ; seuls, ils passent en 11 s, contre le site en ligne aussi.
Ensemble bloquant d'alors : 821 tests, 821 passés, sortie 0 (serveur statique ; 810 sur 810 en T71 sur celui
d'Astro), `a11y-axe` compris sur les **54 pages**. Il était de 457 la veille : quatre univers de plus à
l'accueil, dans deux langues, chacun rejoué dans tous ses états.
⚠️ **Vert ici ne veut pas dire vert en ligne.** Au premier envoi, le même ensemble (800 tests alors, 800
passés sous Windows) a rougi 3 fois dans la CI, à raison : le même texte y est plus large, et deux défauts
du site n'apparaissaient que là (`docs/pieges.md`, « Univers de l'accueil »). Corrigés, l'ensemble y est vert.
C'est la CI qui engage. Elle demandait **10 min 14 s** en T71, à deux processus, contre 2 à 3 min avant ; **13 min 22 s** en T76, et de 8 à
14 min, pour les mêmes 855 tests, dans les trois PR d'avant.
⚠️ **Et la CI d'une PR ne lance que Chromium.** Firefox et WebKit sous Linux ne tournent que la nuit. Lancés à
la main le 26.12 sur la branche de T71 : 1126 passés, 21 sautés, 1 instable, **2 échecs, dans WebKit**, sur la
page du Japon, trop lente à redessiner. Corrigée en T72 : **0 échec, 1124 passés, 21 sautés, 5 instables**, sur une
machine une fois et demie plus lente, puis **0 échec, 1128 passés, 21 sautés, 1 instable**, qui était un défaut du site
(T73). À refaire avant de fusionner un gros changement de l'accueil, 24 à 42 min :
`gh workflow run qa-nightly.yml --ref <branche> -f suite=cross-browser -f browsers="chromium firefox webkit"`
(sans le second réglage, seul Chromium est installé).
⚠️ **Un instable n'est pas forcément du bruit : regarder ses images avant de le classer.** Le dernier, une lanterne du
Japon invisible au premier essai et présente au second, montrait cinq secondes de ruelle vide : dans WebKit, l'article
pointé pouvait ne pas s'afficher, dans les cinq univers (T73, `docs/pieges.md`).
⚠️ **Les autres instables, tous dans WebKit : « l'univers se déroule dès l'arrivée ».** Six essais ratés, lus dans
leurs traces et leurs images. Quatre fois, le test a cessé d'attendre à 5 s : trois fois, la page est arrivée ensuite,
bien animée, 9 à 11 s après la réponse ; la dernière, rien avant la fin de l'essai. Deux fois, elle a changé après 4 s
ou plus, sans animation : au-delà de 4 s environ, un navigateur y renonce (mesuré dans Chromium et WebKit : animé à
3,5 s, plus à 4,5 s). Sans carte graphique, WebKit compose tout l'écran à chaque image du passage : 2 images par
seconde en 1280 × 800, 10 en 480 × 400 (sous Windows). Le test se fait donc dans une petite fenêtre, et attend 15 s :
depuis, sous Linux, dix sur dix au premier de cinq passages, puis quatre fois de suite le même raté au premier essai : `/`, en
venant de `/guitare/`, « sans animation ». Il existait avant le son. Pourquoi Linux est si lent, pourquoi cette page, et la vitesse
sur un vrai Safari : inconnus.
⚠️ **Les chiffres précédents
(472 tests, 204 bloquants, 26 pages) étaient restés sur l'état du 12.10 pendant DEUX paires
d'articles** — T41 puis T43 —, et le compte a bougé parce que **le site a grandi, pas la
suite** : les quatre projets bloquants sont paramétrés sur les articles, d'où 204 → 228, dont
+4 pages pour `a11y-axe`. ⚠️ **La suite complète
a rougi en T37, T38 et T45**, et **tous** ces échecs sont
**hors de l'ensemble bloquant**, avec une cause identifiée qui n'est ni le site ni un
navigateur : 3 `prod-http` par abandon client après un `200 OK`, puis 4 `gate-firefox`, puis
**7 `gate-firefox` au 05.11** (528 tests, 518 passés, 7 échoués, 3 sautés, sortie 1, 4,3 min),
tous par `NS_ERROR_CONNECTION_REFUSED` du serveur de prévisualisation local — les 7 traces du
05.11 portent **14 occurrences** de cette erreur et **7 captures de la page « Unable to
connect » de Firefox**, donc la cause a été lue dans la trace avant tout réessai, comme la
règle l'exige. **Les deux ont leur expérience
d'isolation et leur conduite à tenir** — `prod-http` juste en dessous, `gate-firefox` dans le
gotcha `astro preview`. **Ne pas écrire « suite verte » sans avoir relancé**, et ne pas lire ces rouges
comme une régression du site : `dist/` a été vérifié identique octet pour octet à chaque étape.

**Les 25 tests sautés sont voulus** (21 avant T78) : dans WebKit seul, où Tab n'atteint pas les liens, « un seul Tab suffit » du lien
d'évitement, sur les quinze pages essayées ; dans Firefox seul, qui n'anime pas les changements de page,
« l'univers se déroule dès l'arrivée », sur les dix accueils. S'y ajoutent les tests qui écoutent la page : tous dans WebKit
sous Windows, où il ne joue aucun son, et les deux de la voie de secours dans un Firefox sans sortie audio. (Avant T69 : 2 pour cette raison, et 1 sur
Firefox, qui ne connaît pas `animation-timeline` ; le site ne s'en sert plus.)

## Nombre de tests et ensemble bloquant

`a11y-axe` a aussi été pointé
sur la **production** le 11.10 : 26 tests verts, sortie 0, 24,4 s — la conformité tient sur les
octets servis, et les 10 nœuds indécis de l'accueil d'alors s'y comportaient à l'identique. Le compte a bougé trois fois —
446 → 443 en T30 (une assertion déplacée dans une boucle déjà paramétrée, donc moins de tests pour
plus de couverture), 443 → 446 en T31 (+2 invariants, +1 test clavier), puis 446 → 472 en T32
(+26, le projet `a11y-axe`, un test par page). **Ne pas lire ces
variations comme un signal** : le plancher du quality gate est à `minTestsCount: 20`, délibérément
loin du compte réel, parce que la suite est paramétrée sur les articles et qu'en ajouter un change
le nombre.
⚠️ **Un `npm run test:e2e` local lance les 9 projets, nocturnes compris**, dont
`external-links`, qui dépend de tiers : au **premier** des trois runs il est tombé sur un
**504** de `github.com/BazanJeremy`, l'URL répondant **200** aux trois réessais puis aux deux
runs suivants. Un rouge venu d'un tiers est donc attendu en local et ne
dit rien du site — et il ne bloque aucune PR, le défaut de `projects` dans
`.github/actions/qa/action.yml` étant depuis T32
`invariants-gate gate-desktop gate-mobile a11y-axe`. Ce défaut **est** la définition de
l'ensemble bloquant, et `npm run test:gate` liste exactement les mêmes quatre projets
(228 tests au 05.11) : les deux étaient désalignés avant T32 — le script omettait `gate-mobile` —, donc
si l'un change, changer l'autre dans la même PR.

## Rouges de prod-http

⚠️ **Et `prod-http` flanche de la même façon, mesuré en T37** : sur deux runs complets d'affilée,
le second a sorti **3 échecs, tous dans `prod-http`, tous le même mécanisme** —
`apiRequestContext.get: aborted` alors que le journal d'appel montre **`← 200 OK`** avec ses
en-têtes, donc un **abandon côté client après réponse du serveur**, pas une erreur de la
production. Lancé seul, `prod-http` passe **5/5 en 5,1 s**. L'hypothèse est la contention — 9
projets qui martèlent le site live en parallèle —, elle n'est **pas prouvée**. Donc `prod-http`
rouge en local après un `test:e2e` complet ne dit rien du site : **le relancer seul avant de
conclure**, `PW_NO_SERVER=1 npx playwright test --project=prod-http`. ⚠️ Et ne pas imputer ce
rouge à un déploiement en cours sans **vérifier l'horodatage du run de déploiement** : en T37 je
l'ai écrit, et c'était faux — le déploiement s'était terminé avant les deux runs.
⚠️ **Et il existe un TROISIÈME mode de rouge `prod-http`, qui n'est ni l'abandon client de T37
ni le 503 Varnish de T49 : le catalogue est en avance sur la production.** Mesuré le 01.12 (T54)
en ajoutant une paire d'articles : `prod-http` › « chaque page du catalogue répond 200 » sort
`/blog/qui-verifie-le-verificateur/ → 404` et `/en/blog/who-checks-the-checker/ → 404`, et le
`curl` le confirme — les deux URLs répondent **404 en production**, l'accueil 200. **Le test dit
vrai** : il est paramétré sur le catalogue dérivé des sources, donc **toute PR qui ajoute un
article le fait rougir en local jusqu'au déploiement**. ⚠️ **Et la consigne du mode T37 ne
s'applique PAS ici** : relancer `prod-http` seul « pour confirmer » le reproduira à chaque fois,
puisque la cause est permanente jusqu'au merge. **Lire d'abord les URLs listées dans l'erreur** —
si ce sont celles que la PR ajoute, il n'y a rien à chercher.

## Lire la trace avant de relancer

⚠️ **Un échec non reproduit laisse la cause INCONNUE, et la trace se lit avant le réessai.** T37,
run 1 : un échec de `gate-firefox` › `blog-contract` (un seul h1 sur un article EN), non
reproduit ensuite (25/25). La cause est restée inconnue parce que le réessai a **écrasé
`test-results/`** avant que j'aie lu l'erreur. Lire `test-results/*/error-context.md` **d'abord**,
relancer ensuite. **Appliqué en T38, ça a payé en une lecture** : les 4 rouges `gate-firefox` ont
livré `NS_ERROR_CONNECTION_REFUSED` et la page « Unable to connect » de Firefox, donc la cause en
une minute au lieu d'une hypothèse. Celle de T37 reste inconnue faute de trace, mais c'est le même
projet et **vraisemblablement** la même cause — vraisemblablement, pas démontré. Détail et
expérience d'isolation dans le gotcha `astro preview`.

## Workflows et nocturne

Trois workflows actifs —
`pr.yml` (gate sur chaque PR), le job `gate` en amont de `build` dans `deploy.yml` (si le gate
échoue, aucun artefact Pages n'est produit, donc `deploy` ne peut pas s'exécuter), et
`qa-nightly.yml` (cron 04:17 UTC + lancement manuel paramétré).
⚠️ **Le nocturne ne part PAS à l'heure déclarée, mesuré le 13.10 à 04:26 UTC** : le cron dit
`17 4 * * *` et le commentaire du fichier justifie ce choix par « off the hour, where hosted
runners are less contended », mais les trois derniers runs `schedule` sont tombés à **10:36,
10:48 et 11:57 UTC** (10, 11 et 12.10). Décalage de **6 à 7,5 h, cause INCONNUE** — l'hypothèse
écrite dans le workflow n'est donc pas confirmée par les faits, et GitHub ne garantit pas
l'heure d'un cron. Conséquence pratique : **ne pas conclure à une panne du nocturne parce qu'il
manque à 05:00 UTC**, et ne pas attendre son résultat avant la mi-journée.
⚠️ **Et le nocturne a été ROUGE QUINZE NUITS DE SUITE, du 16.11 au 30.11 (runs n° 41 à 55),
sans que rien ne le signale.** Cause unique, mesurée en T55 : le changement d'image
d'`ubuntu-latest` contre une clé de cache qui ignorait la distribution — détail complet dans le
gotcha « image du runner ». **Ce qui compte ici, c'est le mode de panne** : seul `gate-webkit`
tombait, l'ensemble bloquant est chromium seul, donc **aucune PR et aucun déploiement n'ont été
empêchés** — et personne n'a rien vu pendant deux semaines. Un étage non bloquant qui meurt ne
produit aucune réclamation : **c'est Jérémy qui l'a repéré à l'œil dans la liste des runs**, pas
un signal. **Réparé et vérifié le 01.12** (T55, #105 mergée) : le nocturne n° 56, lancé à la main
sur les trois moteurs, est vert sur ses quatre jobs. **Mais rien n'alerte toujours sur un
nocturne rouge** — point ouvert ci-dessous, et c'est le vrai enseignement de l'incident.

## Job verdict et ses épingles

**Le job `verdict` tourne en CI depuis le 13.10** (mesuré le 16.11 par `gh run view`) : T39 l'a
introduit le 12.10, et son premier passage est le nocturne n° 5 (run `38392562377`, 13.10 à
11:46Z, `success`), et il figure dans les 35 nocturnes sur 35 du 13.10 au 16.11, tous en
`success`. Ce fichier a dit jusqu'au 16.11 qu'il n'avait « encore JAMAIS tourné » —
vrai le 13.10 au matin, faux le jour même. Dernière mesure : le nocturne n° 39 (run
`43821172079`, 16.11, lancé à la main), premier aux épingles de T51, rend **GO, score 1.00,
sortie 0** sur 19 runs de la série `main-gate`.

**Le branchement du nocturne sur la réparation de T40 est fait en T51** (16.11) : épingles
relevées à flakysense `e7ee36a` et ReleaseGuard `1d6c6de`, et l'appel déclare
`--junit-dialect path`. **ReleaseGuard relevé à `e09836d` en T53** (16.11) : `ReleaseGuard#17`
corrige la justification d'un CONDITIONAL GO dû à un échec instable excusé (« score 0.97 below
GO threshold 0.80 » devient « … meets GO threshold 0.80, capped by 1 excused flaky failure(s) ») ;
mesuré par `git diff 1d6c6de e09836d -- src/`, seul ce texte change, pas le verdict ni le score.
⚠️ **L'énoncé du 13.10 était devenu faux avant d'être appliqué.** Il disait « il faut DEUX
changements, bumper seul ne change rien, le dialecte par défaut restant `pytest` ». Depuis,
**ReleaseGuard ADR-005 (14.11) a fait de `path` le défaut** : au commit `1d6c6de`, **bumper seul
suffit**. Mesuré le 16.11 sur un historique où un test échoue un run sur deux, dont le dernier :
anciennes épingles → **NO GO, sortie 2** (le test instable compté comme échec réel, identité
reconstruite en `invariants/assets/spec/ts.py::…`) ; nouvelles épingles, sans flag ou avec
`--junit-dialect path` → **CONDITIONAL GO, sortie 1**, sorties identiques au champ `created_at`
près. Le flag est déclaré quand même : un instrument ne dépend pas d'un défaut qui a déjà changé
une fois. Sur l'historique réel du 16.11 (13 runs, aucun échec), les deux paires rendent **GO**
— le changement ne se voit qu'au premier test instable qui échoue.
La jonction elle-même est **réparée en amont** par T40 (`ReleaseGuard#7`, mergée le 12.10,
check `tests` vert) — voir la section tranchée plus bas.

## Durées en CI et historique

Mesuré en CI sur le run du merge
de T32 : gate **99 s**, build 19 s, deploy 8 s, soit **~2 min 14** de bout en bout (c'était gate
65 s / build 14 s / deploy 10 s, ~94 s avant axe, et 36 s avant toute suite) — les +34 s du gate
sont le prix des 26 pages analysées par axe, payé une fois par PR et une fois par déploiement.
**Mesuré à nouveau sur le run du merge de T39** : gate **95 s**, build 25 s, deploy 16 s, soit
**~2 min 16**. Donc la vérification de types et les quatre étapes de cache **n'ont rien coûté de
mesurable** — le gate est même 4 s sous celui de T32, ce qui le situe dans le bruit d'un run à
l'autre : **la cause de l'écart est inconnue, et il ne faut pas le lire comme un gain.** Le
`astro check` lui-même a pris **5,4 s** en CI (11,7 s en local), 0 erreur / 12 indications.
⚠️ **Et c'est le run qui a exercé les étapes `actions/cache`, impossibles à mesurer hors CI** :
`Cache not found for input keys: qa-history-main-gate-…` au premier passage (cache froid attendu,
le préfixe de `restore-keys` bien essayé), puis `Cache saved with key:
qa-history-main-gate-38263619548`. Le script a écrit
`.qa-history/junit/20261012T143334Z-main-gate-83/junit.xml`, « 1 run conservé ». Et le chemin
**lecture seule** de `pr.yml` est vérifié par la mesure qui compte : **0** sauvegarde
`qa-history` sur le run de la PR. La série `main-gate` contient donc 1 run, et se remplit d'un
run par merge. **Les quatre points « pas encore en place » sont
traités en T39** (#81, mergée et déployée) : persistance de l'historique Allure **et** du JUnit par le
**cache d'Actions** (trois séries séparées par `history-key` ; `main-gate`, écrite par le gate
de `deploy.yml`, est la série de référence, la seule à retries 0 sur un jeu de projets fixe),
vérification de types bloquante (`npm run typecheck` → `astro check`, 0 erreur / 12 indications
/ 11,7 s en local), niveau informatif réellement non bloquant, et job `verdict` au nocturne qui
enchaîne FlakySense puis ReleaseGuard, épinglés au commit, jamais bloquants. Détail et mesures
dans `tests/README.md`.
⚠️ **L'historique par cache est au mieux-effort, pas durable** : une entrée non consultée
pendant **7 jours** est supprimée (source : documentation GitHub, pas une mesure). Il survit
parce que le nocturne le touche chaque jour — nocturne éteint, la tendance meurt une semaine
plus tard. Le rendre durable voudrait dire la branche de stockage, écartée parce qu'elle
exigerait `contents: write` et une poussée depuis la CI sur un dépôt dont `main` est protégée
précisément pour les empêcher.
⚠️ **Deux couplages trouvés en appliquant le correctif du niveau informatif**, qu'aucun fichier
ne nommait : le run informatif **écrasait** `test-results/junit.xml` (celui que l'historique et
ReleaseGuard consomment), et **renommer le fichier ne suffit pas** — un run Playwright
**nettoie son `outputDir`**. C'est le dossier qu'il faut séparer. Les deux sont mesurés et
documentés en pièges.

**Pas encore en place après T40** : le rapport Allure hébergé (évalué et écarté le 12.10).

## Dépendances de la suite et gate

⚠️ **Relevé en T70** (lu dans `.github/actions/qa/action.yml` le 25.12) : le passage ci-dessous
dit que le niveau « informatif » bloque quand même. C'était vrai en T32 ; **c'est corrigé depuis
T39**, comme le disent la section précédente et `tests/README.md`. Il reste vide par choix.

**Suite de tests (accord Jérémy, 07.10)** : Playwright + rapport Allure 3, en `devDependencies`
uniquement — `@playwright/test` **épinglé exact** (les binaires de navigateur sont liés à la
version), `allure-playwright`, `allure` (CLI 3, aucun JRE), `@types/node` (il était déjà
transitif), depuis T39 **`@astrojs/check` et `typescript` épinglés exact** (même argument :
un vérificateur de types est un instrument de mesure ; et `@astrojs/check` 0.9.10 exige
`typescript ^5 || ^6`, donc **6.0.3 et non la 7.0.2 disponible** — c'est la plage du peer qui
décide, pas le dernier numéro), et depuis T32 **`@axe-core/playwright` épinglé exact** (accord Jérémy du 10.10 —
un jeu de règles est un instrument de mesure : une version mineure peut ajouter une règle,
donc changer le verdict sans qu'une ligne du site ait bougé). Rapport publié en **artefact de
workflow** (`singleFile`), jamais sous le site :
l'invariant « `dist/` sans `.js` » est l'argument qui répond aux alertes Dependabot, et un
rapport Allure le ferait tomber. Gate **bloquant restreint** (ce qui est déterministe et ne
dépend que de ce dépôt). ⚠️ **Le niveau « informatif » existe mais bloque quand même** —
mesuré en T32, voir la section « En CI » de `tests/README.md` : les deux runs partagent
`allure-results`, le quality gate est à `maxFailures: 0`, et l'étape de rapport n'est pas en
`continue-on-error`. Il est donc resté vide, et axe est bloquant. **Pas de régression
visuelle** (Windows en dev, Linux en CI : les baselines seraient inutilisables en local).
Le registre de risque, la liste argumentée de ce qu'on ne teste **pas**, et tous les pièges
mesurés vivent dans **`tests/README.md`** — à lire avant de toucher à la suite.

## Lancer la suite, et ce qu'elle couvre

- **`npm run test:e2e`** — 2095 tests, durée non remesurée d'un bloc depuis le 01.12 (~3,1 min
  pour 556 tests ; 4,3 le 05.11 ; 2,7 le 12.10).
  Il construit et sert `dist/` tout seul. Puis `npm run test:report` pour le rapport Allure
  (un fichier HTML autonome dans `allure-report/`). Pour un sous-ensemble :
  `npx playwright test --project=gate-desktop` (voir `tests/README.md` pour les 9 projets).
  La suite tourne aussi sur chaque PR via `pr.yml`.
- **La suite peut être pointée sur la production, et depuis T28 c'est concluant** — avant, les
  specs qui lisent du style couraient contre le chargement de la feuille et annonçaient des
  défauts inexistants. À refaire après tout changement de spec lisant du style, et après tout
  déploiement dont on veut vérifier le rendu réel :
  `PW_NO_SERVER=1 PW_BASE_URL=https://bazanjeremy.github.io npx playwright test --project=motion`

- **Plusieurs contrôles manuels sont désormais automatisés**, et il ne faut pas les refaire à la
  main : débordement horizontal à 375px (avec la précondition de largeur qui ferme le piège de
  mesure de T16 — un test qui ne vérifie que le débordement passerait pour la même mauvaise
  raison), vocabulaire banni sur quatre surfaces, ancres mortes, chaînage `translationSlug`,
  métadonnées par locale, contrat des articles, script à sa place et sans paquet, 0 requête externe, et
  depuis T32 les **règles WCAG 2.0/2.1 A et AA d'axe sur les 54 pages**, contrastes compris, et depuis
  T69 sur les accueils **dans chacun de leurs états**, où chaque geste est aussi joué à la souris et au clavier.
  **Pas encore couvert** : le rendu visuel — pour ça, la comparaison `dist/` contre la prod
  ci-dessous reste la méthode, et sur l'accueil regarder les images à l'œil : c'est ce qui a montré en
  T69 une phrase écrite en taille 0 que rien ne signalait. Ni **le contraste des textes de l'accueil
  posés sur des images** : voir le point ouvert plus haut. ⚠️ Ne pas conclure d'un axe vert
  que la page est stylée : **mesuré en T32, feuille de style coupée, axe rend 0 violation et 85
  nœuds « conformes »** en mesurant le noir sur blanc du navigateur. C'est `gotoStyled` qui
  protège, pas axe.
