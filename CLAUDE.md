# CLAUDE.md — bazanjeremy.github.io

Handoff/état du projet. **Lis ce fichier en premier à chaque nouvelle session** (Jérémy
`/clear` le contexte entre les étapes ; toute la continuité vit ici + dans la mémoire
persistante). Communiquer en **français**.

## Le projet en une phrase

Landing single-page **bilingue FR/EN**, vitrine externe des outils QA×IA de Jérémy Bazan
(recherche CDI Suisse romande), déployée sur GitHub Pages. Ton : **moderne dans la forme,
senior/sobre dans le fond**. Aucun contenu inventé — la copy vient du brief de Jérémy et vit
dans `src/i18n/fr.json`. Exception, sous la clé `xray` : les phrases de l'accueil écrites par
Claude en T69, toutes listées dans la PR pour que Jérémy les relise.

## Décisions verrouillées (ne pas revenir dessus sans demander)

- **Stack** : Astro 7 + Tailwind 4 en **CSS-first** via `@tailwindcss/vite`. Pas de
  `@astrojs/tailwind`, pas de `tailwind.config.*` (incompatibles Astro 7 — divergence assumée).
- **i18n natif** : `fr` sur `/`, `en` sur `/en/` (`prefixDefaultLocale: false`). Toggle = liens
  purs, **0 JS client**. `@astrojs/sitemap` pour le sitemap.
- **Deux mises en page (T69, choix de Jérémy du 25.12)** : l'accueil est un poste de contrôle
  d'aéroport, « Rayons X », dans `src/worlds/xray/` (composants, `xray.css` sans Tailwind, images).
  Les pages de veille gardent `BaseLayout` et la palette ci-dessous. Jérémy aime aussi quatre autres
  univers vus en maquette (guitare **acoustique**, Japon, sport, jeu vidéo) et voudrait un bouton
  pour passer de l'un à l'autre : **rien de cela n'est en ligne**.
- **Palette « Ardoise »**, pages de veille (tokens dans `@theme`, `src/styles/global.css`) :
  `bg #0d1117` · `surface #161b22` · `line #232a2f` · `fg #e6edf3` · `muted #8b949e` ·
  accent émeraude `#4cbf88` · `accent-strong #3ba873` · `on-accent #08130d`.
- **Typo**, **auto-hébergée** (`public/fonts`, latin, 0 requête externe) : Inter + JetBrains Mono
  pour la veille (~88 KB), Gasoek One + Martian Mono pour l'accueil (~59 KB, accord de Jérémy du
  25.12). Chaque page précharge les deux siennes. Utilitaire d'échelle : `text-thesis`.
- **CSS layering** : styles de base dans `@layer base`, helpers (`.wrap` `.section` `.prose`)
  dans `@layer components` — sinon les utilitaires Tailwind sont écrasés sur les `<a>`.
- **Vocabulaire public (ligne rouge, 30.07.2026)** : les mots « portfolio », « P1 » à « P7 »,
  « entretien », « recruteur », « démonstration » sont **bannis de tout texte rendu** — copy,
  navigation, libellés de boutons, et **ancres d'URL** (`#outils`, pas `#portfolio` — les ancres
  ne sont pas traduites, l'anglais pointe `#outils` lui aussi ; `#tools` n'existe nulle part,
  mesuré le 30.09 sur `dist/` et `src/i18n/*.json`).
  On dit « outils », « série d'outils », ou le nom du projet. La clé `portfolio` des dictionnaires
  garde son nom : c'est du code, pas du texte publié.
- **Suite de tests (accord Jérémy, 07.10)** : Playwright + rapport Allure 3, en `devDependencies`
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
- **Pas de dépendance hors stack ci-dessus sans accord.** Pas d'emoji dans le contenu.
  Animations : CSS-only, toujours gated `prefers-reduced-motion`. Sur l'accueil, **un vrai geste
  déclenche chaque chose** — demande de Jérémy sur une maquette : « on ne fait rien et ça allume
  direct c'est dommage ». Seule exception, mesurée : le premier outil passe au rayon une fois à
  l'ouverture, plus bas que l'écran. Rester sobre : pas d'animation gratuite.
  **Une animation pilotée par le défilement s'écrit en longhands, jamais avec le raccourci
  `animation`** (T27 — voir les gotchas ; `gate/animation-css.spec.ts` échoue sinon).

## Avancement

Historique des tâches (T1–T69, correctifs, maintenance) : `docs/JOURNAL.md`. Ne pas le lire en
entier ; le consulter par ligne ciblée quand une décision passée doit être vérifiée.

**État de la suite QA au 25.12 (T69), sous Astro 7.5.1, sharp 0.35.5, Tailwind 4.3.3 et
Playwright 1.64.0** : **1013 tests, 9 projets : 1010 passés, 3 sautés, 0 échoué**, lancés en lots
contre le serveur d'Astro, un serveur statique et la production.
**Ensemble bloquant : 457 tests, 457 passés, sortie 0** (`npm run test:gate`, vrai serveur d'Astro) — c'est la mesure qui engage, parce que c'est
celle que la CI applique, et elle est verte, `a11y-axe` compris sur les **46 pages**.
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
⚠️ **Un échec non reproduit laisse la cause INCONNUE, et la trace se lit avant le réessai.** T37,
run 1 : un échec de `gate-firefox` › `blog-contract` (un seul h1 sur un article EN), non
reproduit ensuite (25/25). La cause est restée inconnue parce que le réessai a **écrasé
`test-results/`** avant que j'aie lu l'erreur. Lire `test-results/*/error-context.md` **d'abord**,
relancer ensuite. **Appliqué en T38, ça a payé en une lecture** : les 4 rouges `gate-firefox` ont
livré `NS_ERROR_CONNECTION_REFUSED` et la page « Unable to connect » de Firefox, donc la cause en
une minute au lieu d'une hypothèse. Celle de T37 reste inconnue faute de trace, mais c'est le même
projet et **vraisemblablement** la même cause — vraisemblablement, pas démontré. Détail et
expérience d'isolation dans le gotcha `astro preview`.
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
**Le job `verdict` tourne en CI depuis le 13.10** (mesuré le 16.11 par `gh run view`) : T39 l'a
introduit le 12.10, et son premier passage est le nocturne n° 5 (run `38392562377`, 13.10 à
11:46Z, `success`), et il figure dans les 35 nocturnes sur 35 du 13.10 au 16.11, tous en
`success`. Ce fichier a dit jusqu'au 16.11 qu'il n'avait « encore JAMAIS tourné » —
vrai le 13.10 au matin, faux le jour même. Dernière mesure : le nocturne n° 39 (run
`43821172079`, 16.11, lancé à la main), premier aux épingles de T51, rend **GO, score 1.00,
sortie 0** sur 19 runs de la série `main-gate`.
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

**Point ouvert au 25.12 (source : ligne T69 du journal), décision de Jérémy** : **aucun test ne
surveille le contraste des textes de l'accueil qu'axe refuse de trancher** — 34 à 46 selon l'état,
posés sur des images, des dégradés ou des formes qui se chevauchent. `a11y/axe` borne cette
indécision (sections et motifs déclarés) et l'affiche, sans la lever. Mesurés une fois à la main le
25.12, sur les pixels affichés : tous passent AA, à **un pixel** près d'un titre anglais (méthode
et limites dans `tests/README.md`). Un changement de couleur ou d'image pourrait donc casser un contraste sans
rien faire rougir. Le surveiller demanderait le vérificateur maison rejeté par `tests/README.md`.
**Arbitrage de Jérémy, rien à changer sans lui.** (Il remplace le point du 10.10 sur 10 nœuds de
l'ancien accueil, qui n'existe plus.)

**Les 3 tests sautés sont voulus** : « un seul Tab suffit » du lien d'évitement, sur les 3 pages
essayées, dans WebKit seul, où Tab n'atteint pas les liens. (Avant T69 : 2 pour cette raison, et 1 sur
Firefox, qui ne connaît pas `animation-timeline` ; le site ne s'en sert plus.)

**Les cinq écarts trouvés en construisant la suite sont tous tranchés** (source : lignes T23–T31
du journal). Trois corrigés, deux fermés par décision. Détail juste en dessous — il reste écrit
parce que chacun porte une mesure qu'une session fraîche refera sinon à ses frais.

**Et le fil rouge des trois correctifs mérite d'être lu avant le prochain défaut** : dans les
trois cas, **la mesure a corrigé l'énoncé du défaut avant de corriger le défaut**. T27 : la cause
attribuée au garde `@supports` était en fait le minifieur. T29 : les 48 octets étaient 27, et
`.block` ne venait pas du journal. T31 : « la colonne est inatteignable » était faux — elle
défilait déjà, le défaut était l'accès clavier. Un énoncé de défaut écrit de mémoire est une
hypothèse, pas un constat.

### Tranchés — ne pas reproposer

Trois des cinq écarts sont fermés. Ils restent écrits ici parce que chacun porte une mesure
qu'une session fraîche refera sinon à ses frais.

- **Le 5e, la révélation au scroll** : corrigé en T27 (#62), vérifié en production. Voir le
  gotcha du minifieur.
- **Les alternates `xhtml:link` du sitemap** : le namespace est déclaré et le site est
  bilingue, mais l'option `i18n` de `@astrojs/sitemap` n'est pas passée. Décision de
  configuration, pas régression — délibérément non assérée. **Mesuré le 09.10, et ça change la
  conclusion : ne pas activer l'option telle quelle.** Dans le code de l'intégration
  (`dist/utils/parse-i18n-url.js` + `dist/generate-sitemap.js`), les alternates sont groupés
  par **chemin identique après retrait du préfixe de langue**, et un groupe d'un seul membre
  n'émet rien. Or **aucun de nos 22 articles ne partage son slug** entre FR et EN (11 + 11
  mesurés, chaînage `translationSlug` valide 11/11). L'option produirait donc des alternates
  sur **4 URLs sur 26** et sur **aucun article** — les pages où l'information est la moins
  utile. Et le `hreflang` HTML est déjà complet et réciproque, `x-default` compris (vérifié sur
  une paire d'articles réelle). Faire mieux demanderait un `serialize` piloté par
  `translationSlug`, soit du vrai code pour un gain nul. **TRANCHÉ le 09.10 (décision de
  Jérémy) : on ne le fait pas**, avec cette mesure comme motif. L'option `i18n` a été évaluée
  et écartée, pas oubliée.
- **Le tableau à 375px** : corrigé en T31. L'énoncé était faux et la mesure l'a montré avant
  tout correctif — le tableau était **déjà** un scrollport qui défilait (`scrollWidth` 433 contre
  `clientWidth` 327, `scrollLeft` poussé à 106 ramenant la dernière colonne entièrement dans le
  viewport), donc la colonne n'était pas perdue. Et `display: block` était **innocent** : les
  trois moteurs exposaient la sémantique intacte (`table`, 7 `row`, 3 `columnheader`, 18 `cell`),
  contrairement à la crainte inscrite ici. Le défaut réel était `tabIndex: -1` sur ce scrollport :
  **inatteignable au clavier** (WCAG 2.1.1) et jamais annoncé. Corrigé par
  `src/plugins/satteri-scrollable-tables.mjs`, qui enveloppe chaque tableau dans un
  `role="region"` focalisable, libellé depuis `src/i18n/*.json`. La liste d'exceptions de
  `mobile-375.spec.ts` a disparu au profit d'une **règle** : un texte dans un scrollport dont le
  rectangle tient dans le viewport est atteignable, donc il ne compte plus comme débordement.
- **`og:type` sur les pages d'article** : corrigé en T30. `BaseLayout` codait `website` en dur
  pour les 26 pages ; il prend maintenant une prop `ogType` (défaut `website`) et les deux
  gabarits d'article passent `article` — mesuré, **22 articles en `article`, 4 pages en
  `website`**, la ligne `og:type` étant le seul écart sur les 26 pages. Le `test.fail()` a été
  **supprimé** plutôt que converti : l'assertion est entrée dans la boucle déjà paramétrée de
  `seo-meta.spec.ts`, ce qui ne coûte aucune navigation, **nomme la page** en échec, et assère
  dans les deux sens via le `kind` du catalogue (un article dit `article`, le reste reste
  `website`) — l'ancien test ne voyait ni les 21 autres articles ni la régression inverse.
  Le point laissé ouvert ici — `article:published_time` / `article:modified_time`, que
  `og:type: article` appelle normalement — est **tranché en T33** : `published_time` est servi
  sur les 22 articles, dérivé de la date de l'article (le frontmatter, ou depuis T57 le commit qui
  a ajouté le fichier, qu'un reformatage ne déplace pas) ; `modified_time` **n'est délibérément
  pas servi**, et une assertion le verrouille sur les 26 pages. Motif mesuré : les 22 articles
  portent exactement 9 champs de frontmatter et le schéma n'en a aucun pour une date de
  modification, donc la dériver de `date` affirmerait une modification inconnue, et la tirer du
  mtime git la ferait bouger à chaque reformatage. Un jeu de métadonnées incomplet est honnête ;
  un jeu fabriqué ne l'est pas.
- **Le scan Tailwind de la documentation** : fait en T29 (#66), déployé. Le point annonçait
  **48 octets** de CSS mort (`.block` 21 o « venue de l'entrée de journal », plus `.contents`
  27 o venue de `permissions: contents: read`). **Mesuré en l'appliquant : 27 octets et une
  seule règle**, `.contents` — `CerI2rm-` → `DRDROTEC`, 18 863 → 18 836 octets, le diff par
  règle contre la production ne montrant que cette ligne. `.block` **survit** : sa source n'a
  jamais été le journal mais la prose d'un article EN publié (`accessible-at-71-percent.md`,
  « what would block the most people »), isolée en excluant ce seul fichier en plus des trois.
  Les deux produisaient la même règle, donc retirer le journal seul ne la retirait pas :
  l'attribution avait pris une **co-occurrence pour une cause**, et le chiffre a survécu trois
  PR parce qu'il avait la forme d'une mesure — alors que ce fichier portait **déjà** la bonne
  cause 120 lignes plus loin, dans le gotcha de l'incident #50. Leçon : quand deux sources
  peuvent produire le même octet, en exclure une ne prouve rien sur l'autre ; il faut les
  isoler une par une.

**Tranché en T40 (`ReleaseGuard#7`), mergé — ne pas reproposer LA RÉPARATION, qui est faite dans
l'outil.** Elle est branchée ici depuis T51 (16.11, détail dans « Pas encore en place » plus
haut). Donc la jonction d'identité
FlakySense ↔ ReleaseGuard est **réparée en amont** comme T39 le préconisait, par une option de
dialecte JUnit dans ReleaseGuard (son ADR-004, qui supersède ADR-002). `--junit-dialect
pytest|path` — défaut `pytest` en T40, **`path` depuis ReleaseGuard ADR-005 (14.11)** ; `path` prend un `classname`
déjà en forme de chemin **tel quel**. Rien n'est normalisé d'un dialecte à l'autre — réécrire
nos séparateurs serait réécrire un côté d'une clé que ReleaseGuard ne produit pas.
⚠️ **Et la mesure a corrigé l'énoncé avant de corriger le défaut, une fois de plus** : T39
écrivait « les 4 tests signalés instables ont été déclarés 4 non-flaky failure(s) », ce qui
laissait croire à un défaut portant sur 4 tests. Mesuré en T40 sur le même rapport :
**0 identité sur 204 concorde**, et **0 testcase sur 204** porte un attribut `file`. La jonction
n'était pas dégradée, elle était **morte pour tous les tests** — donc la règle inter-signaux,
le seul comportement qu'aucun parseur seul ne peut produire, était absente de toute une famille
d'artefacts. Le mode de panne restait du bon côté (plus strict, jamais plus laxiste), et c'est
précisément pourquoi personne ne s'en plaignait : un défaut dont le symptôme est l'excès de
prudence ne produit aucune réclamation.
**Contrefactuel vérifié** : avec l'identité en chemin, le même rapport donne **CONDITIONAL GO,
score 0,9837** au lieu de NO GO. Et sur la fixture du dépôt (`data/samples/dialect_playwright/`,
dont les `classname`/`name` sont **copiés** des octets réels, seul le `<failure>` étant
construit), la paire qui conclut est **NO GO / sortie 2** sans le dialecte contre
**CONDITIONAL GO 0,72 / sortie 1** avec. Suite ReleaseGuard : **110 tests** (89 avant), dogfood
**GO 1,00**, couverture 94 %, check `tests` vert en CI.
⚠️ **Deux choses restent à faire là-bas, et elles sont pour Jérémy** : (1) `ADR-002` affiche
encore `Accepted` alors qu'ADR-004 le supersède — le garde-fou de `docs/adr/` du dépôt refuse
**toute** écriture sur un ADR existant, **y compris la ligne `Superseded by` qu'il demande
lui-même** ; non contourné, et les tableaux d'ADR des deux READMEs portent l'information à sa
place. (2) Le point ASCII ci-dessous.

**Point ouvert au 12.10 (source : ligne T40 du journal), décision de Jérémy — REPORTÉE par lui
le 12.10 (« à trancher plus tard »)** : dans **ReleaseGuard**, l'invariant « sortie ASCII
uniquement » d'ADR-003 **ne tient pas sur des noms de tests non-ASCII venus du rapport**.
Mesuré : un nom portant `›`, `é` ou `×` atteint le texte du verdict par `G1 detail` et par les
conditions d'échec excusé, donc `isascii()` vaut **False** — et sur le rapport Playwright de ce
dépôt-ci, **204 noms sur 204** sont non-ASCII. C'est la convention du bug #3 de ReleaseGuard qui
tombe sur des **données d'entrée** et non sur ses propres chaînes, et c'est **indépendant** de
T40 : réparer la jonction déplace seulement l'id de `G1` vers les conditions. Consigné là-bas en
« signalé, non corrigé » (bug evidence #4) parce que **l'énoncé dépend de l'arbitrage** : si la
règle ne vaut que pour les chaînes que le projet écrit, ce n'est pas un défaut mais une limite à
documenter, et c'est la portée d'ADR-003 qu'il faut restreindre par un ADR. Si elle vaut pour
toute la sortie, il faut choisir **comment** (échapper en `\uXXXX`, translittérer, ou ne plus
afficher l'id entier — or l'id est ce qui rend le verdict actionnable). **Ne rien patcher sans
lui** : ce dépôt est en « maintenance mode, smallest targeted fix only ».

**Point ouvert au 22.09 (source : ligne T19 du journal), décision de Jérémy** : aligner les prompts
d'`anomaly-sentinel` (`fintech_v1.2`, `medtech_v1.1`) attend un premier run en mode LLM ; toute version
ajoutée au test paramétré change le nombre de tests (184 au 15.11 ; il n'est plus publié dans l'article T19, retiré en T50).

**Point ouvert au 01.12 (source : ligne T55 du journal), décision de Jérémy** : **rien n'alerte
sur un nocturne rouge.** Mesuré en T55 — les runs n° 41 à 55 ont échoué **quinze nuits de
suite** et c'est Jérémy qui l'a vu à l'œil dans la liste des runs, pas un signal. Le mode de
panne est structurel, pas accidentel : le nocturne est **délibérément non bloquant** (c'est
l'instrument, pas le gate), donc son rouge n'arrête personne — et un étage qui n'arrête personne
ne produit aucune réclamation quand il meurt. Le coût n'est pas théorique : la couverture
WebKit a été absente du CI du 16.11 au 30.11, et ce fichier affirmait pendant ce temps que
« Chromium **et WebKit** la supportent tous les deux et passent » pour l'assertion CSSOM de
`reveal-css` — vrai en local (remesuré le 01.12), **non exercé en CI** pendant deux semaines.
**L'arbitrage est le SIEN, et l'état de départ est INCONNU** : GitHub documente un e-mail
d'échec au propriétaire du workflow pour un `schedule`, mais **je n'ai mesuré ni si une
notification a été envoyée, ni si elle est activée sur ce compte**. Ce qui est mesuré, c'est que
quinze rouges n'ont déclenché aucune action. **Donc la première chose à regarder est le réglage
de notifications Actions du compte, avant d'ajouter quoi que ce soit** — inutile de construire
une alerte si celle qui existe est seulement coupée. Ensuite, les options ne se valent pas —
réactiver la notification Actions (gratuit, mais noie dans le bruit des autres dépôts), un job
final qui échoue
explicitement (rend le nocturne rouge « pour de vrai », ce qui est déjà le cas), ou une étape
qui ouvre une issue au premier rouge (visible, mais il faut la refermer à la main). **Ne rien
poser sans lui** : rendre le nocturne bloquant serait contraire à la décision écrite dans
`qa-nightly.yml` (« JAMAIS BLOQUANT »), qui reste bonne.

**T20 — `main` de `ReleaseGuard` est protégée depuis le 09.10** (décision de Jérémy), ce qui
ferme le point ouvert du 29.09 : l'article T20 et le README écrivaient que l'outil « est le verrou
de sortie du projet » alors que rien n'empêchait un merge par-dessus un NO GO. Posé puis **relu**
le 09.10 : PR obligatoire, check requis, **administrateurs inclus**, force-push et suppression
interdits, `strict: false`, 0 approbation — identique à `anomaly-sentinel` **sauf le contexte
requis**.
⚠️ **Le check requis s'appelle `tests`, pas `Quality gate`.** Même piège que sur ce dépôt-ci, et
mesuré avant de poser : `ReleaseGuard` n'a qu'un workflow (`ci.yml`, nommé « CI ») avec un seul
job dont la clé est `tests` et qui ne porte pas de `name:`, donc **c'est `tests` qui est rapporté
comme contexte**, vérifié sur `main` et sur la PR #6. Copier `Quality gate` depuis
`anomaly-sentinel` aurait rendu **toute PR immergeable**. Si ce job est renommé un jour, mettre à
jour le contexte requis dans la même PR.

**Tranché en T35 (#75), déployé — ne pas reproposer** : l'attribution de l'étude des dix
universités dans l'article T21. L'analyse est l'œuvre d'**Accessiway** (observé : l'article
Handicap.fr du 03.09.2026 cité en source la lui attribue nommément, « entreprise spécialisée dans
l'accessibilité numérique »). Aucun fait n'était faux — 2 universités sur 10 satisfaisaient
l'ensemble des critères, contrastes insuffisants et navigation clavier déficiente —, donc ce
n'était pas une erreur à corriger mais un **choix éditorial**. Décision de Jérémy : **nommer ET
caractériser**, plus la phrase « L'analyse vient d'un acteur du secteur : à lire comme un signal,
pas comme un audit indépendant », qui rend l'article cohérent avec sa propre thèse. ⚠️ Pas
« prestataire » : le mot suggère une relation commerciale que la source ne dit pas. Vérifié le
12.10 — `Accessiway` est présent dans les deux langues (`grep -rln` sur `src/`).

**Tranché en T34 (#74), déployé — ne pas reproposer** : les deux écarts de **sourcement** de
l'article T22. (1) Le principe 4 du syllabus s'appelle « **Regroupement des défauts** » dans la
traduction CFTL (observé : CFTL v4.0 p. 20) ; l'article emploie désormais « le regroupement des
défauts ». (2) La ligne de sources ne renvoyait ni à §5.2, d'où vient sa mécanique centrale
(probabilité × impact), ni à §4.2.1/§4.2.2 pour les partitions d'équivalence et les valeurs
limites ; elle cite maintenant §1.1.1, §1.3, §1.4.3, §1.4.4, **§4.2.1**, **§4.2.2**, §4.2.3 et
**§5.2** (vérifié le 12.10 sur le fichier FR). Aucune affirmation n'était fausse ; seuls les
renvois manquaient.

⚠️ **Ces deux paragraphes sont restés en « Point ouvert » après leur fermeture** (constaté le
12.10 : T34 et T35 étaient mergées et déployées, et ce fichier disait encore « non réécrit » et
« ne rien changer sans son arbitrage » — une session fraîche l'aurait lu comme l'état courant).
C'est la même accumulation que celle des lignes ouvertes du journal (voir « Workflow Git »),
mais ici **aucune commande ne la vérifiait** : le `grep -c "🔄 PR ouverte"` ne regarde que
`docs/JOURNAL.md`. À relancer avant tout `/clear`, en plus de celui du journal :

```bash
grep -c "^\*\*Point ouvert" CLAUDE.md
```

Le résultat attendu est le nombre de points **réellement** ouverts — au 25.12, après T69 :
**4**, le contraste de l'accueil qu'aucun test ne surveille, les prompts d'`anomaly-sentinel`, l'invariant
ASCII de ReleaseGuard sur des noms de tests non-ASCII, et l'absence d'alerte sur un nocturne
rouge. ⚠️ **Il était de 3 du 12.10 au 01.12** ; T55 l'a fait monter à 4 en demandant un
arbitrage neuf, pas en laissant survivre un point fermé — c'est la distinction que le
paragraphe suivant demande de vérifier. ⚠️ **Le compte n'a pas bougé mais sa
composition a changé** : T40 a fermé la jonction d'identité FlakySense ↔ ReleaseGuard et ouvert
le point ASCII. Donc un compteur stable ne prouve rien — **lire les trois titres**, pas
seulement le nombre. S'il monte sans qu'un nouvel arbitrage ait été demandé, c'est qu'un point
fermé a survécu.

## Workflow Git (Jérémy merge lui-même)

Une **branche `feat/*` (ou `fix/`, `chore/`) par tâche → PR → squash-merge**. Claude fait tout
**sauf le merge** :

1. `git switch main && git pull` (récupérer la PR précédente mergée), nettoyer les branches locales.
2. `git switch -c feat/<tache>`.
3. Implémenter + **vérifier en conditions réelles** (voir plus bas).
4. Commit (Conventional Commits, trailer `Co-Authored-By` ; langue : voir ci-dessous),
   `git push -u origin ...`,
   `gh pr create`.
5. **S'arrêter** : donner le lien PR + `gh pr merge <n> --squash --delete-branch`. **Jérémy merge.**

⚠️ **Relire `git branch --show-current` juste avant CHAQUE commit**, dans la même commande que le
`git add` si possible. Observé le 08.10 : après le merge de #62 par Jérémy, le checkout est passé
sur `main` et a été fast-forwardé **entre deux tours** — ce qui a lancé ces commandes reste
inconnu. La session a enchaîné un commit en croyant être encore sur sa branche, et `18a5629` est
parti **directement sur `main`**, sans PR. Le push a réussi parce que `main` n'était pas encore
protégée : rien ne l'aurait arrêté. Dégâts nuls dans ce cas (0 fichier sous `src/` ou `public/`),
mais l'annuler aurait demandé un second push direct sur `main`, donc de répéter la faute. Une
branche lue au tour précédent n'est pas une branche courante.
**Le phénomène s'est reproduit le 09.10 après le merge de #66** : le checkout était déjà sur
`main` à `f8ad899`, et la branche locale déjà supprimée, avant tout `git switch` ou `git pull` de
ma part. Donc ce n'est pas un accident isolé mais le comportement normal après un merge — **la
cause reste inconnue**, et c'est la garde qui compte, pas son explication. Deux filets tiennent
désormais : relire la branche dans la commande du `git add`, et la protection de `main`, qui
refuserait le push.

**La ligne d'avancement s'écrit dans la PR, directement dans son état d'après merge** (depuis T57,
sur une remarque de Jérémy : « pas de handoff ? »). Elle n'arrive sur `main` qu'avec le merge, donc
elle y est vraie dès le premier instant et aucune PR de fermeture n'est nécessaire. Avant, elle
disait « PR ouverte, à merger », devenait fausse au merge et coûtait une PR de plus (#36, #37, #38,
#42, #103, #106). Ce qui ne se mesure qu'après le merge (déploiement, test de production) ne s'y
écrit pas comme fait : `gh run list --workflow=deploy.yml --limit 3` le donne. Contrôle avant tout
`/clear`, résultat attendu `0` :

```bash
grep -c "🔄 PR ouverte" docs/JOURNAL.md
```

**Langue des commits : le français est accepté** (Jérémy, 19.09 — l'ancienne règle « anglais »
n'est plus impérative). Quand Jérémy fournit un message de commit, l'utiliser **pour le commit**,
pas seulement comme titre de PR : le squash d'une PR **à un seul commit** garde le message du
commit, pas le titre de la PR (observé sur #30 et #32, corrigé à partir de #34). Dans un **autre
dépôt**, suivre la langue de son historique : `testscribe` est en anglais.

**Pas de mention d'outil dans les PR** (décision Jérémy 2026-07-16) : aucun footer / annexe
« 🤖 Generated with Claude Code » ni équivalent dans les titres et bodies de PR. C'est déjà
évident, et Jérémy compte écrire dessus lui-même. Le body décrit le changement, point.
Vaut aussi pour les commentaires de PR et les issues.

## Vérification (obligatoire avant de livrer une PR)

- `npm run build` (doit passer).
- **`npm run test:e2e`** — 1013 tests, durée non remesurée d'un bloc depuis le 01.12 (~3,1 min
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
- **Le hash du CSS après tout ajout de fichier** : `npm run build && ls dist/_astro/`. Depuis T69
  il y a **deux feuilles**, et chaque page n'en charge qu'une : `Home.xN9RKOgD.css`, **26 904
  octets**, pour l'accueil, et `BaseLayout.j7lQl9MQ.css`, **14 830 octets**, pour la veille.
  Tailwind ne scanne pas `src/worlds/` : seule une édition de `xray.css` déplace la première. La
  seconde s'appelait `posts.CpJd8AIa.css` (19 439 octets) jusqu'à T69 ; elle a perdu les règles de
  l'ancien accueil. Une seule règle s'est ajoutée, morte, `.contents` (27 octets) : elle vient de
  « Declared contents » dans `en.json`, **isolé** en excluant ce seul fichier du scan.
  Avant : `DPDLS9i_` jusqu'à T27 — +81
  octets pour réparer la révélation au scroll —, `CerI2rm-` jusqu'à T29 — −27 octets, la règle
  `.contents`, documentation sortie du scan —, `DRDROTEC` jusqu'à T31 — +26 octets, une règle
  devenue deux, le scrollport des tableaux passant du `<table>` à son conteneur —, `CAfsBN8X`
  jusqu'à T36, `D1b6u-4G` jusqu'à T38, `Cdcq06J1` jusqu'à T54, `Bkfsm2wt` jusqu'à T56, puis
  `kN40u8wd` jusqu'à T59 — +50 octets voulus, la seule règle `.prose img` —, `Dsqmyn48`
  jusqu'à T61 — +33 octets voulus, `.overflow-hidden` sur les cartes d'articles —, `C3o2XvQl`
  jusqu'à T63 — +461 octets voulus, les neuf règles des boutons de catégorie —, et `BFIcMfpv` jusqu'à T67 — −276 octets,
  ces boutons étant devenus des liens.
  ⚠️ **T63 : un seul mot peut coûter 1 650 octets.** « ring », dans un commentaire de composant,
  ajoutait `.ring` et toutes ses propriétés `@property` ; `filter`, en clé de dictionnaire, faisait
  de même. Dans `src/`, ces mots-là s'évitent aussi dans les commentaires et les clés.
  ⚠️ **T56 : +204 octets voulus, et le PRÉFIXE du nom a changé aussi**, `_astro_content` →
  `BaseLayout`. Diff par règle : **264 avant, 267 après** — trois ajoutées (bloc `` ```text ``,
  `summary`, `details` ouvert), `.prose h2` modifiée (`scroll-margin-top`). Le préfixe ne dit
  rien du style : construit **sans** `src/pages/wrapia-2026-[lang].txt.ts`, il redevient
  `_astro_content` à contenu de feuille identique, et T57 l'a encore changé (`posts`, à cause de
  `src/posts.ts`) sans toucher un octet. Donc neutraliser ce nom avant de comparer
  les pages de deux builds, sinon **toutes** ressortent différentes.
  ⚠️ **T54 : +18 octets, une règle morte venue d'un mot d'article.** À l'ajout de la paire
  « qui vérifie le vérificateur », `Cdcq06J1` → `Bkfsm2wt`, 18 949 → 18 967. Diff par règle :
  **263 règles avant, 264 après, une seule ligne ajoutée**, `.grow{flex-grow:1}` — 18 octets,
  exactement la longueur de la règle. **Cause isolée, pas déduite** : le mot `grow` n'apparaît
  qu'**une seule fois** dans tout `src/` (ligne 73 de l'article EN, « they only grow if you let
  them »), donc aucune co-occurrence à départager, contrairement au cas `.block` de T29. Règle
  **morte** : aucun `class` de `dist/` ne l'utilise (mesuré). Par la règle de ce fichier, on ne
  réécrit pas la copy pour 18 octets inutilisés.
  ⚠️ **T38 : +87 octets, et aucun n'atteint le rendu.** Au bump Tailwind 4.3.2 → 4.3.3,
  `D1b6u-4G` → `Cdcq06J1`. Diff par règle : **263 règles avant comme après, 3 lignes diffèrent**.
  (1) Le commentaire de version du preflight. (2) La pile de polices de **repli** du `html,:host`
  s'allonge — c'est elle qui porte les +87 octets —, mais c'est le repli de
  `var(--default-font-family, …)` et il n'est **jamais atteint** : le CSS produit définit
  `--default-font-family: var(--font-sans)`, `--font-sans` reste
  `"Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`, et `body` repose
  `font-family: var(--font-sans)` par-dessus. (3) `:-moz-focusring` devient
  `:-moz-focusring:where(:not(iframe))`, et `dist/` ne contient **aucun** `<iframe>` (mesuré),
  donc portée vide. **Mesuré dans un vrai moteur**, feuille externe chargée (38 règles) :
  `html`, `body` et `h1` calculent tous `Inter, system-ui, …`, et Inter comme JetBrains Mono sont
  chargées — donc le repli est inerte par la mesure, pas par un raisonnement sur la cascade.
  ⚠️ **T36 montre qu'un hash peut bouger à taille d'octets strictement identique** : au bump
  Astro 7.3.8, `CAfsBN8X` → `D1b6u-4G` **sans changer un octet de taille** (18 862 dans les deux
  cas), parce qu'une seule règle a changé de représentation et que les deux écritures font 10
  caractères — `.rounded-full{border-radius:3.40282e38px}` (FLT_MAX) devient
  `…:2147483647px` (INT32_MAX). Mesuré : 263 règles avant comme après, et le `diff` par règle ne
  sort que cette ligne. **Conséquence de rendu : nulle, et c'est mesuré, pas déduit** — sur la
  pastille de `Journey.astro` (boîte de 10×10px, seul usage de `rounded-full`), le moteur calcule
  `3.35544e+07px` pour **les deux** valeurs, donc elles sont indiscernables après calcul
  (mesuré dans Chromium sur la production ; la réduction du rayon à la moitié de la boîte est en
  outre imposée par la spec dans tout moteur — ça, c'est du raisonnement, pas une mesure).
  Leçon : **comparer la taille ne suffit pas, il faut comparer le hash**, et quand il bouge,
  diffracter par règle avant de conclure. La cause exacte de la réécriture est **inconnue** :
  elle est corrélée au remplacement d'`esbuild` par `lightningcss` 1.33.0 dans la chaîne de vite
  (mesuré dans le lockfile), mais ça n'a **pas** été isolé.
  **Depuis T29, une édition de `docs/`, `.github/` ou `CLAUDE.md` ne peut plus déplacer ce
  hash** — c'était tout l'objet du changement. Mais Tailwind scanne toujours plus large qu'on
  ne croit (voir les gotchas), et un mot de prose **d'article** peut injecter une règle.
- **Plusieurs contrôles manuels sont désormais automatisés**, et il ne faut pas les refaire à la
  main : débordement horizontal à 375px (avec la précondition de largeur qui ferme le piège de
  mesure de T16 — un test qui ne vérifie que le débordement passerait pour la même mauvaise
  raison), vocabulaire banni sur quatre surfaces, ancres mortes, chaînage `translationSlug`,
  métadonnées par locale, contrat des articles, invariants 0-JS et 0 requête externe, et
  depuis T32 les **règles WCAG 2.0/2.1 A et AA d'axe sur les 46 pages**, contrastes compris, et depuis
  T69 sur l'accueil **dans chacun de ses états**, où chaque geste est aussi joué à la souris et au clavier.
  **Pas encore couvert** : le rendu visuel — pour ça, la comparaison `dist/` contre la prod
  ci-dessous reste la méthode, et sur l'accueil regarder les images à l'œil : c'est ce qui a montré en
  T69 une phrase écrite en taille 0 que rien ne signalait. Ni **le contraste des textes de l'accueil
  posés sur des images** : voir le point ouvert plus haut. ⚠️ Ne pas conclure d'un axe vert
  que la page est stylée : **mesuré en T32, feuille de style coupée, axe rend 0 violation et 85
  nœuds « conformes »** en mesurant le noir sur blanc du navigateur. C'est `gotoStyled` qui
  protège, pas axe.
- Aperçu réel : `npm run preview` puis vérifs. **Les screenshots du browser pane plantent dans
  cet environnement** → vérifier via `javascript_tool` + `getComputedStyle` (couleurs, tailles),
  et via la prod (`curl` du CSS `/_astro/*.css`).
- **Bump de dépendance ou correctif de contenu** : ne pas juger à l'œil, comparer le `dist/`
  au site en prod (qui est l'état de `main`) — `curl` de chaque type de page + `diff`, `cmp` sur
  le CSS `/_astro/*.css` (son nom est un hash de contenu : nom identique ⇒ CSS identique), `diff`
  du `sitemap-0.xml`. Vérif la moins coûteuse et la plus concluante ; en #26 le seul écart sur
  4 pages était `<meta name="generator">`, en #32 les écarts étaient exactement ceux du patch.
  ⚠️ **L'inverse n'est pas vrai : un hash de CSS différent ne veut pas dire une régression de
  style.** Tailwind 4 scanne aussi les `.md` du contenu, et un mot de prose qui ressemble à un
  utilitaire produit une règle. Cause **mesurée** le 30.09 (#50) : le mot anglais « block » de
  « what would block the most people » a ajouté `.block{display:block}` (+21 octets,
  `TT2EtjqR` → `DPDLS9i_`) ; le mot remplacé, le hash redevient celui de la prod à l'identique.
  Donc quand le hash bouge sans changement de style, `diff` les deux CSS **par règle**
  (`sed 's/}/}\n/g'`) avant de conclure — et ne pas réécrire la copy pour 21 octets inutilisés.
  ⚠️ **Faux positif Windows** : cette machine extrait les fichiers en CRLF (`core.autocrlf=true`,
  `git ls-files --eol` → `w/crlf`). Un build local laisse alors un octet `\r` à chaque retour à
  la ligne *interne à un paragraphe*, ce qui fait différer l'article T17 (FR + EN) alors qu'il
  n'a pas changé. La CI construit en LF. Cause **vérifiée** le 17.09 : build de `main` tel
  quel → 2 pages différentes ; mêmes fichiers repassés en LF → 0 écart sur les 16 pages. Avant
  de conclure à une régression, **recomparer les deux fichiers après `tr -d '\r'`** : s'ils
  deviennent identiques, l'écart n'était que du CRLF. ⚠️ Ne pas chercher un `015` isolé dans
  `cmp -l` : les deux fichiers n'ayant pas la même longueur, `cmp` annonce `EOF` et décale toutes
  les positions suivantes, donc **tous** les octets ressortent comme différents (vu le 30.09 :
  10 pages classées « écart réel » à tort, 0 une fois les `\r` retirés).
  ⚠️ **Le SVG d'un article, lui, change de NOM** (T59) : Astro le hache d'après ses octets. Mesuré
  sur le même dessin : `DptOKoFv` en LF, `DvFfWzLZ` en CRLF. Un build local peut donc différer de la
  production sur la seule ligne `<img>` de ces pages : comparer les SVG après `tr -d '\r'`.
  ⚠️ **Et une montée d'Astro peut renommer tous les dessins d'un coup** (T65) : avec la 7.5.1, la fin
  des 15 noms est passée de `_1bP5Sf` à `_flSTN`, à contenu identique octet pour octet. Pour Astro, un
  SVG importé est une fonction, et il en hache le texte : c'est donc son propre code qui change le nom.
  Comparer alors les fichiers par leur contenu, pas par leur nom.
  **Le plus sûr est de construire dans un clone en LF** (T64) : `main` y redonne la production octet
  pour octet, SVG compris (106 fichiers sur 106), donc tout écart restant vient du changement.
  `git clone -c core.autocrlf=false . <dossier>`, puis `npm ci` et `npm run build` dedans.

## Gotchas

- **L'IMAGE DU RUNNER EST UNE DIMENSION DU CACHE DES NAVIGATEURS, et l'oublier a tué WebKit
  quinze nuits.** Mesuré en T55, chaîne complète : `ubuntu-latest` est passé de
  `ubuntu24/20261111.370` (nocturne n° 38, 15.11, vert) à `ubuntu26/20261111.196` (n° 41, 16.11,
  **rouge**) ; Ubuntu 26 « resolute » porte **`libicu78`**, pas `libicu74` ; la clé du cache
  Playwright était `pw-${{ runner.os }}-…`, où `runner.os` vaut seulement `Linux`, **sans version
  d'image** ; le cache était donc **touché** et servait le WebKit construit sur 24.04 ; et sur un
  cache touché l'action ne lance que `install-deps`, jamais `install --with-deps`, donc **aucun
  téléchargement n'a jamais eu lieu**. Résultat : `MiniBrowser: error while loading shared
  libraries: libicudata.so.74`, sortie **127**, et **128 échecs, tous dans `gate-webkit`, zéro
  ailleurs** — des échecs de `browserType.launch`, pas d'assertion. `gate-firefox` passait depuis
  le même cache périmé : seul WebKit est lié à ICU de cette façon.
  ⚠️ **Les deux verts du 16.11 (n° 39 et 40) ne contredisent pas la date** : lancés à la main,
  ils prennent le défaut `chromium` du `workflow_dispatch` et **n'ont jamais lancé WebKit**. Seul
  le `schedule` monte les trois moteurs.
  **Le correctif est la clé, et il est suffisant — mesuré, pas supposé** : la table de
  `playwright-core` 1.64.0 installée porte `"ubuntu26.04-x64":
  "builds/webkit/%s/webkit-ubuntu-26.04.zip"`, donc un cache froid télécharge le bon binaire. **Il
  n'y avait donc PAS à épingler le runner sur `ubuntu-24.04` ni à monter Playwright**, et c'est la
  mesure qui l'a dit : l'hypothèse inverse était ouverte avant de lire cette table.
  La clé porte désormais `ID`+`VERSION_ID` de `/etc/os-release`, **parce que c'est exactement ce
  que Playwright lit** (`getLinuxDistributionInfoSync`) pour choisir le binaire — pas une
  approximation du problème, la même entrée. Volontairement la distribution et **non** la version
  d'image : keyer plus fin que Playwright invaliderait >100 MB à chaque image hebdomadaire, alors
  que le choix du binaire ne bouge qu'avec ces deux champs. **Risque résiduel assumé** : un bump
  de bibliothèque système à l'intérieur d'une même version de distribution.
  ✅ **CONFIRMÉ sur un vrai runner le 01.12, et le signe annoncé est tombé exactement.** Le
  nocturne n° 56 (run `46608756164`, `workflow_dispatch` forcé sur les trois moteurs) est **vert
  sur ses quatre jobs** en 4 min 17 : `Fresh build` 545 passés / 3 sautés, `Production` 8 passés,
  soit les 556 tests mesurés en local. Le log donne `runner distribution: ubuntu26.04`, la clé
  `pw-Linux-ubuntu26.04-chromium firefox webkit-…`, `Cache not found for input keys:` sur cette
  clé, puis **`Downloading WebKit 27.2 … /builds/webkit/2370/webkit-ubuntu-26.04.zip`** — le
  binaire exact que la table promettait —, et `Cache saved` sous la nouvelle clé.
  **`libicudata` a 0 occurrence dans tout le log**, et `gate-webkit` a bien tourné (152 mentions)
  — ce n'est donc pas un vert par absence, le piège des runs n° 39 et 40.
  ⚠️ **Et ce log explique l'asymétrie qui n'était jusque-là qu'observée** : sur `ubuntu26.04`,
  Playwright télécharge **`firefox-ubuntu-24.04.zip`** — un seul build sert les deux
  distributions. Le Firefox du cache périmé était donc **déjà le bon artefact**, et c'est la
  raison pour laquelle `gate-firefox` passait pendant que `gate-webkit` mourait. WebKit, lui, a
  un build par distribution. L'asymétrie n'était pas un hasard : elle était dans la table.
  ⚠️ **Et la leçon générale, qui vaut au-delà de Playwright** : un cache dont la clé n'encode
  que ce qui varie dans le dépôt sert des octets périmés dès que l'environnement bouge, et **un
  cache touché ne vérifie jamais que ce qu'il restaure fonctionne**. Le commentaire au-dessus de
  cette clé raisonnait sur deux dimensions (version de Playwright, liste de navigateurs) et
  concluait correctement sur les deux ; la troisième n'était pas fausse, elle était **absente**.

- CI = `.github/workflows/deploy.yml`, `withastro/action@v6` **avec `node-version: 22` et
  `cache: "false"`**. Node 22 parce que c'est la version du gate (Astro exige ≥ 22.23.4 depuis la
  7.4.2) ; sans cette ligne, l'action construirait avec Node 24. ⚠️ **Son cache, actif par défaut,
  doit rester coupé** : il garde `node_modules/.astro` d'un déploiement à l'autre, donc le cache de
  contenu décrit plus bas, qui ignore un plugin Markdown modifié. Mesuré en T66 sur le plugin des
  tableaux : cache gardé, aucun des 106 fichiers de `dist/` ne change ; cache vidé, 2 changent. Le
  gate, qui construit sans ce cache, aurait testé des pages que la production ne servait pas.
  **L'action reste intacte** : la réécrire à la main n'est pas la traduction 1:1 qu'on croit, elle
  enchaîne `setup-node`, `upload-pages-artifact` et ce cache (lu dans l'`action.yml` de la v6.1.4).
  Comme le job `build` complet prend 14 s et que le gate doit de toute façon construire son
  propre `dist/`, un build de plus coûte moins cher que reprendre la maintenance de ses
  entrailles. Le gate est donc un **job séparé en amont**, et `build` porte `needs: gate`.
  `pr.yml` et `qa-nightly.yml` ont leurs **propres groupes de concurrence**, jamais `pages` :
  partager le groupe de déploiement mettrait les tests en file derrière les mises en production.
  **Une action dépassée ne fait rien rougir** : le run reste vert et porte un avertissement, que
  `gh run view <id du run>` affiche sous `ANNOTATIONS`. Les versions sont des étiquettes majeures
  (`@v7`), donc les corrections arrivent seules et une nouvelle version majeure jamais (T66).
- **Le périmètre de scan de Tailwind est plus large que « le contenu ».** Mesuré par élimination
  les 07 et 08.10, sont scannés : `tests/`, les fichiers de config à la racine, `scripts/`,
  `docs/`, `.github/` et **`CLAUDE.md` lui-même**. N'est **pas** scannée : la feuille de style.
  **Depuis T29, `src/styles/global.css` les exclut tous les sept** (`tests/`, les trois configs
  racine, `scripts/`, `docs/`, `.github/`, `CLAUDE.md`), donc **ce fichier et le journal ne
  peuvent plus injecter de règle**, et les mots pièges peuvent y être nommés librement — ce qui
  était interdit avant, les nommer suffisant à injecter leur règle (arrivé trois fois pendant la
  construction de la suite, dont une en rédigeant ce gotcha).
  ⚠️ **Ce qui reste exposé, et c'est l'essentiel** : tout `src/`, **la prose des articles
  comprise**. Un mot d'article qui ressemble à un utilitaire injecte toujours sa règle — c'est le
  cas de `.block`, qui vient de « what would block the most people » dans
  `accessible-at-71-percent.md` et non du journal, comme on l'a cru jusqu'au 09.10. La procédure
  tient donc pour tout changement sous `src/` : si le hash bouge, `diff` les deux CSS **par
  règle** (`sed 's/}/}\n/g'`) avant de conclure à une régression.
- **Le cache de contenu rend INVISIBLE toute mutation d'un plugin Markdown.** Mesuré le 09.10 :
  `node_modules/.astro/data-store.json` garde le HTML rendu des collections. Il est invalidé par
  un changement de fichier source **et** par un changement d'`astro.config.mjs`, mais **pas** par
  un changement d'un module que la config importe — donc pas par un plugin. En vérifiant le
  plugin de T31, **quatre mutations d'affilée ont laissé le HTML identique et la suite verte** :
  retirer `tabIndex`, puis `role="region"`, et le HTML servait encore les deux. Une suite verte
  ne disait rien du plugin. ⚠️ **Avant toute mutation d'un plugin Markdown : `rm -rf
  node_modules/.astro`.** Cache vidé, les mêmes mutations rougissent aussitôt. Même famille
  qu'`astro preview` et `DOMContentLoaded` : l'état de la machine décidait du verdict.
- **Sätteri sérialise `tabindex` en tout ou rien.** Mesuré le 09.10, cache vidé à chaque essai :
  `tabIndex: 0`, `-1`, `5` et la forme littérale `'tabindex': '3'` sortent **toutes**
  `tabindex="0"`. Seule la présence de la propriété compte. Donc on ne désactive pas le focus en
  passant `-1` depuis un plugin hast, et une assertion écrite sur la source du plugin ne mesure
  rien : asserter sur les octets servis, dont le seul levier de mutation est la **suppression** de
  la propriété.
- **Le minifieur peut détruire une déclaration CSS correcte, et c'est `lightningcss`.** Au
  moment de la mesure du 08.10 les deux minifieurs étaient là (`esbuild` via Vite,
  `lightningcss` via la passe d'optimisation de Tailwind 4) ; **depuis T36 il n'y a plus
  que `lightningcss`**, en deux copies — 1.33.0 via vite 8.3.8, 1.32.0 via Tailwind —,
  `esbuild` ayant quitté l'arbre. **Mesuré le 08.10**, c'est `lightningcss` qui refusionne un
  raccourci `animation` et un `animation-timeline` en
  `animation: linear both reveal-fade view()`. Ce raccourci
  n'accepte aucune valeur de timeline, donc le navigateur rejette la déclaration **en entier**
  (`cssText: ""`, d'où `animation-name: none`) : l'animation de `.reveal` n'a jamais tourné en
  production. La parade est d'écrire **tous les longhands** — mesuré, il ne reconstruit pas le
  raccourci à partir d'eux ; deux règles au même sélecteur, en revanche, sont fusionnées et le
  raccourci revient. Corollaire : réparer une animation d'apparition **rallume son mode de
  panne** — à l'impression il n'y a pas de scrollport, la timeline ne progresse pas et
  `animation-fill-mode: both` figerait les sections à opacité 0 (mesuré : 11 `.reveal` sur 11),
  d'où la portée `screen`. Leçon générale : pour une propriété récente portée par un raccourci,
  **asserter sur les octets servis**, pas sur la source. Détail complet dans `tests/README.md`.
  (`.reveal` a disparu avec l'ancien accueil, en T69 ; le piège, lui, reste.)
- **L'accueil « Rayons X » : six choses à savoir avant d'y toucher** (T69).
  **(1)** Chrome compte `cqh` pour **zéro** quand la hauteur du conteneur ne vient que d'un
  `min-height` : « Je cherche un CDI… » s'écrivait en taille 0 sur téléphone Android, et rien ne le
  signalait. Porter le minimum sur la ligne de la grille.
  **(2)** Safari prend un bac qui se soulève pour un décalage et déplace la page :
  `overflow-anchor: none` sur `body`, à garder.
  **(3)** `toBeVisible()` de Playwright trouve visible un texte à opacité 0 : vérifier aussi
  `opacityOf` (`tests/fixtures/home.ts`).
  **(4)** Le dessin d'un article y est redessiné en rayons X par `src/worlds/xray/drawing.ts`, qui
  reconnaît les couleurs de la palette « Ardoise » : une autre couleur devient du métal, en bleu.
  Un article sans dessin reçoit une valise. Rien à déclarer dans les deux cas.
  **(5)** Une case invisible est l'endroit où le navigateur défile quand on l'atteint au clavier :
  la placer contre son étiquette, sinon l'écran montre autre chose (`home-states` échoue).
  **(6)** Un texte en `mix-blend-mode` disparaît en contraste élevé sous Windows : le remettre à
  `normal` sous `forced-colors` (`home-content` échoue).
- **`DOMContentLoaded` n'attend pas la feuille de style sur un site à 0 JS.** Sans script à
  bloquer, lire un style à `domcontentloaded` est une **course** avec le chargement de la
  feuille externe. Mesuré le 08.10 : à `domcontentloaded` la prod servait 1 feuille et 7
  règles (`animationName: none`), à `load` 2 feuilles et 38 règles (`reveal-fade`). En local le
  preview répond si vite que la course est toujours gagnée — la suite était donc verte en local
  et en CI, et annonçait un défaut inexistant dès qu'on la pointait sur la prod. Les specs qui
  lisent du style **ou qui cliquent** passent par `gotoStyled` (T28, T68) ; celles qui ne font que
  lire du DOM gardent `domcontentloaded`. Même famille que le piège `astro preview` ci-dessous,
  asymétrie inversée : **l'endroit où on lance la suite décidait du verdict.**
  ⚠️ **Sur Firefox, un clic peut même se perdre** : Playwright y clique sans attendre la feuille, et
  si elle arrive pendant le clic, le lien se déplace (T68, mesures dans `tests/README.md`).
- **`astro preview` se démonise quand il détecte un agent** (lu dans
  `node_modules/astro/dist/cli/preview/index.js` : `isRunByAgent()` via le paquet `am-i-vibing`),
  ce qui casse le contrat `webServer` de Playwright — « Process from config.webServer exited
  early ». `playwright.config.ts` pose `ASTRO_PREVIEW_BACKGROUND` dans `webServer.env` pour
  désactiver la détection, plus `--ignore-lock` contre un verrou laissé par une session
  précédente. **En CI il n'y a pas d'agent, donc le défaut ne s'y voit pas** : sans ce
  correctif, la suite passerait en CI et échouerait en local.
  ⚠️ **Et ce montage refuse des connexions par intermittence — isolé en T38, c'est LUI, pas le
  navigateur.** Symptôme : `gate-firefox` sort des échecs `NS_ERROR_CONNECTION_REFUSED` sur
  `localhost:4321`, et la capture de la page montre le « Unable to connect » de Firefox, **pas une
  page du site**. Les tests touchés changent d'un run à l'autre, ce qui donne l'illusion d'un
  défaut qui se déplace. **L'isolation est l'expérience à refaire, pas le diagnostic à recopier** :
  le même projet, le même `dist/` et le même Firefox contre un serveur statique banal passaient
  **127/128 avec 1 sauté et sortie 0** en T38. ⚠️ **Refaite le 05.11 (T45), l'expérience n'est
  plus propre : 142 passés, 1 échoué, 1 sauté, sortie 1.** Elle isole toujours ce qu'elle doit
  isoler — **0 `NS_ERROR_CONNECTION_REFUSED`** contre le serveur statique, là où le run complet
  en portait 14 —, mais elle ne revient plus à sortie 0 : **ce n'est donc plus « sortie 0 » qui
  discrimine, c'est l'absence de `NS_ERROR_CONNECTION_REFUSED`.** Le rouge résiduel était un
  **autre** mécanisme : dans `i18n-toggle`, le clic n'avait pas changé de page. **Cause probable,
  trouvée et corrigée en T68** sur un échec au même symptôme : le test cliquait avant la mise en
  forme. Pas prouvé pour celui du 05.11, dont la trace n'existe plus. L'expérience :

  ```bash
  python -c "import functools, http.server as h; h.ThreadingHTTPServer.request_queue_size = 256; h.ThreadingHTTPServer.allow_reuse_address = False; h.ThreadingHTTPServer(('127.0.0.1', 4399), functools.partial(h.SimpleHTTPRequestHandler, directory='dist')).serve_forever()"
  PW_NO_SERVER=1 PW_BASE_URL=http://127.0.0.1:4399 npx playwright test --project=gate-firefox
  ```

  ⚠️ **Cette commande remplace `python -m http.server`, qui refuse lui aussi des connexions**
  (mesuré le 23.12, sur Chromium à 6 workers : `ERR_CONNECTION_REFUSED` dans 2 runs sur 3). Sa file
  d'attente est de 5 : à 100 connexions simultanées il en perd 19 à 54, contre 0 avec une file de
  256. L'ancienne commande pouvait donc produire l'erreur qu'elle devait écarter.
  ⚠️ **Garder `allow_reuse_address = False`** : par défaut, sous Windows, un port déjà pris ne donne
  aucune erreur et l'ancien serveur peut répondre à la place du nouveau. Vu en T68 avec un serveur
  oublié de la veille ; avec ce réglage, la commande s'arrête sur `WinError 10048`.

  Donc : **un rouge `gate-firefox` se vérifie contre un serveur statique avant d'accuser quoi que
  ce soit d'autre.** Ce qui est isolé, c'est « le montage `astro preview` du `webServer` » — pas
  nécessairement le serveur HTTP d'Astro lui-même, puisque l'expérience change aussi le port et
  retire la gestion du `webServer` par Playwright ; **la cause fine reste inconnue**.
  Chronologie mesurée : full suite verte en T36 (Playwright 1.63.0), **1** rouge `gate-firefox` en
  T37 (même version), puis **4** en T38 (Playwright 1.64.0 / Firefox 157) et **2** en relançant le
  projet seul. La fréquence a donc augmenté ; **la raison de cette augmentation est inconnue**, et
  le bump n'est pas en cause puisque le défaut lui est antérieur. `gate-firefox` n'est pas dans
  l'ensemble bloquant, donc rien de tout ça ne bloque une PR.
- **GitHub Actions pose une entrée non renseignée à CHAÎNE VIDE, pas à `undefined`.** Un
  `process.env.X ?? défaut` ne retombe donc pas sur le défaut en CI — utiliser `||`. Vu sur
  `PW_BASE_URL`, qui serait devenu vide et aurait cassé toute navigation relative, en CI
  seulement.
- **Rapport Allure** : seul `allure generate` lit `allurerc.mjs` (`allure awesome <dir>` ignore
  `plugins.awesome.options` et sort un rapport multi-fichiers). Et le plugin `awesome` injecte un
  traceur Google Analytics **en dur, sans opt-out** — `scripts/allure-report.mjs` le retire et
  échoue s'il ne trouve rien à retirer. Ne pas revenir à un enchaînement par `&&` : un quality
  gate en échec fait sortir `allure generate` en non-zéro, le `&&` court-circuite, et le traceur
  reste dans le rapport qu'on va justement ouvrir.
- **`main` est protégée depuis le 09.10** (décision de Jérémy, même configuration
  qu'`anomaly-sentinel`) : PR obligatoire, check requis, **administrateurs inclus**, force-push et
  suppression interdits, `strict: false`, 0 approbation exigée (sinon une PR solo serait
  indéblocable). Plus aucun push direct sur `main`, pour personne — c'est la réponse au push
  direct de `18a5629`.
  ⚠️ **Le nom du check requis est `Playwright + Allure`, PAS `QA gate`.** Mesuré avant de poser la
  protection : `pr.yml` s'appelle « QA gate » mais son job porte `name: Playwright + Allure`, et
  c'est le NOM DU JOB qui devient le contexte rapporté sur une PR ; `QA gate` est le nom du job de
  `deploy.yml`, qui ne rapporte que sur `main`. Exiger « QA gate » rendrait **toute PR impossible à
  merger**, en attente d'un check qui ne rapporte jamais là. Donc si un jour on renomme ce job,
  **mettre à jour le contexte requis dans la même PR**, sinon le dépôt se verrouille.
- L'environnement `github-pages` n'autorise que la **branche par défaut** → doit rester `main`.
- **Articles de veille** : Jérémy en pousse lui-même. Le schéma (`src/content.config.ts`)
  ne valide pas tout → à vérifier à chaque nouvel article (contrat documenté dans le README) :
  `slug` = l'URL, kebab-case sans espace ni accent (sinon `/blog/mon%20article/` part dans le
  sitemap), fichier nommé comme le slug, et **le corps ne commence pas par `#`** (le layout rend
  déjà `title` en `<h1>` — sinon double h1). Penser au pendant EN, et **chaîner les deux via
  `translationSlug`** (chacun pointe le slug de l'autre — sinon le toggle de langue retombe sur
  l'index du blog de l'autre langue). Le frontmatter fourni par Jérémy est souvent en
  `description` / `category` : remapper sur `excerpt` / `tag`, **en reprenant un `tag` existant**
  (il donne l'adresse d'une page, `/blog/categorie/ia-qa/` : une autre orthographe crée une
  catégorie, et toute nouvelle s'ajoute à `categoryPaths` dans `tests/fixtures/pages.ts`), et ajouter `lang` +
  `translationSlug`.
- **La date d'un article est automatique : ne pas reprendre le `date` fourni** (T57). Sans lui, le
  site affiche le jour où le fichier est arrivé sur `main`, lu dans git par `src/posts.ts` ; en
  local, avant tout commit, c'est aujourd'hui. L'écrire seulement pour imposer un autre jour, et
  **avant de renommer** un article publié ou de déplacer le dossier : un nouveau chemin compte comme
  une nouvelle arrivée. ⚠️ **Tout checkout qui construit le site porte `fetch-depth: 0`** : sur un
  clone tronqué, l'unique commit paraît avoir ajouté tous les fichiers. Le build s'arrête alors avec
  un message explicite, au lieu de dater ces articles du dernier merge.
- **Le prompt WrapIA n'a qu'une source : le bloc `` ```text `` des deux articles** (T56).
  `src/pages/wrapia-2026-[lang].txt.ts` en tire les deux `.txt` au build, et le build échoue s'il
  ne trouve pas exactement un bloc : on corrige l'article, jamais un `.txt`. **Rien ne vérifie en
  revanche le « (370 lignes) » / « (370 lines) » du libellé**, à changer à la main dans les deux
  langues si le prompt change. ⚠️ **Un `<details>` fermé est invisible pour la suite** (mesuré) :
  son texte n'est pas dans `innerText`, donc le scan de vocabulaire des pages ne le voit pas —
  c'est celui des `.txt` servis qui couvre ce prompt —, et axe n'en mesure pas les contrastes
  (relevés à la main, ouvert : 13,56:1, aucune violation). Un `<details>` sans `.txt` ne serait
  couvert par rien.
- **Article qui parle d'un outil du repo public** : vérifier chaque affirmation technique
  contre le dépôt cité (`gh api repos/BazanJeremy/<outil>/...`) avant de livrer la PR.
  **La source de vérité est le code, pas le README — ni même l'ADR** : celui de `testscribe`
  annonçait « détection sémantique de doublons », et son ADR-002 promettait un basculement vers
  le neuronal « à un drapeau près », là où le classifieur fige TF-IDF depuis toujours (corrigé
  par `testscribe#2`). L'écart va toujours dans le même sens : l'article promet
  plus que ce que le code garantit. Cas rencontrés — T14 : un seuil annoncé comme non exposé
  en CLI alors que `flakysense` l'expose ; T15 : un « refus de conclure » annoncé là où le
  code amortit seulement le score, et un « plutôt que » là où l'ADR acte un mode double.
  T19 : la thèse entière d'une première version (le LLM voit l'enchaînement) contredite par
  le prompt et le contexte que reçoit le LLM, et une anecdote « ce test a attrapé ce défaut »
  fausse **une fois rejouée**. Quand un article dit qu'un test attrape un défaut, remettre le
  défaut dans un clone et lancer la suite : c'est le seul moyen de savoir quel test échoue.
  Et relire les métriques : un taux de faux positifs n'est pas une part d'alertes fausses.
  Un chiffre du dépôt cité dans un article (T19 : « 182 tests », retiré en T50 une fois le
  dépôt passé à 184) lie le dépôt à l'article :
  ajouter un test à l'outil rend l'article faux. Vérifier le nombre collecté avant et après
  tout changement dans le dépôt cité.
  Reformuler et le signaler à Jérémy, ne jamais publier l'écart en silence. Distinguer
  l'affirmation technique fausse (à corriger) du choix rhétorique non soutenu par le dépôt
  (à signaler, pas à réécrire).
- **La vérification d'un nouvel article peut invalider un article déjà publié.** Repéré en T17,
  **corrigé le 19.09** : l'article T15 (FR + EN) écrivait que, pour la détection de doublons de
  `testscribe`, « le modèle neuronal reste accessible derrière un flag de configuration », et la
  copy de la landing annonçait une « détection sémantique de doublons » ; or
  `PatternClassifier.__init__` fige `Embedder(force_tfidf=True)`, donc `USE_NEURAL_EMBEDDINGS`
  n'atteint jamais ce classifieur. Les deux sont réécrits (#34). L'écart vivait **aussi dans le
  dépôt de l'outil** (README FR/EN, ADR-002, commentaire `docker-compose`) → PR séparée
  `BazanJeremy/testscribe#2`, mergée le 19.09. Leçon : quand une vérification contredit du contenu déjà en ligne, le
  dire, et regarder où la même affirmation est répétée — site, article, README, ADR.
- **Images de partage : un script pour les deux cartes et pour chaque article illustré** (#35,
  19.09 ; articles en T60). Un article qui a un dessin sert `public/og/<slug>.png`, le dessin et le
  titre, donc une image par langue ; `shareImage` (`src/posts.ts`) la déclare dès que le fichier
  existe. ⚠️ **Titre ou dessin changé → relancer `node scripts/og-image.mjs`** sur une machine qui
  a les polices du script (Windows), sinon `invariants/og-copy` bloque la PR : chaque PNG porte
  l'empreinte du titre et du dessin qui ont servi à le faire. Les autres pages prennent la carte
  de leur langue, `public/og-image.png` (FR) ou `public/og-image-en.png` (EN), que
  `Head.astro` choisit selon `lang`. **Le texte est incrusté
  dans l'image** : toute copy qui y figure doit être changée là aussi, et aucun `grep` ne la
  trouvera — c'est ce qui a fait survivre « PORTFOLIO QA × IA » à la purge de T13, jusqu'au 17.09.
  Les régénérer avec `node scripts/og-image.mjs` (le script porte la copy et la mise en page) ;
  ne jamais retoucher les PNG à la main. Rendu par `sharp`, présent via Astro mais **non déclaré**
  dans `package.json` — le script se lance à la main, jamais pendant le build. Polices
  **système** (Segoe UI / Consolas) : le SVG passe par librsvg, Inter et JetBrains Mono ne sont pas
  utilisables. Sortie attendue : 1200×630, sRGB, **sans canal alpha** (`.flatten()`), ~70 KB.
  La géométrie du texte est calibrée sur l'image de T6 ; le décor (halo, arcs) est une
  reconstruction, le script d'origine n'ayant jamais été versionné.
  **Vérifié en T37, et c'est la bonne façon d'exercer un bump de `sharp`** : après
  `sharp` 0.35.4 → 0.35.5 (donc librsvg 2.63.2), `node scripts/og-image.mjs` régénère les deux
  cartes **identiques octet pour octet** — md5 inchangés, `cmp` silencieux, 1200×630, sRGB,
  3 canaux, sans alpha, 67 et 69 KB. Le rendu ne dépend donc pas de la version de librsvg sur ce
  SVG. (32 images depuis T62 : relancer le script n'en change aucun octet.)
  ⚠️ C'est aussi le **seul** contrôle qui exerce vraiment `sharp` : depuis les dessins (T59), le build
  le charge mais ne lui fait traiter aucune image (mesuré en T64), donc un `dist/` identique ne dit
  **rien** sur lui, et une régression de `sharp` ne se verrait qu'à la prochaine régénération. À
  refaire à chaque bump de `sharp`, en comparant les octets et pas l'œil.
- **Article qui cite une source externe (presse, rapport, fil X)** : aucun dépôt à
  interroger, mais la vérification reste due — recouper chaque fait sur plusieurs médias
  et remonter à la source primaire. Vu en T18 : la date et le verbatim ne sont pas
  donnés pareil partout (Dexerto reproduit la note mémoire d'Astra **avec ses espaces
  manquants**, the-decoder la nettoie et date le rapport du 17.09, la page CUA-bench de
  vals.ai est datée du 18.09 et ne contient pas le récit du tout). Quand une citation
  verbatim est le ressort d'un paragraphe (« espaces manquants compris »), il faut une
  source qui la reproduise telle quelle, pas un résumé — un résumé normalise. Et
  distinguer ce qu'un rapport publie de ce qu'une entreprise raconte sur X : ce n'est ni
  la même date ni le même statut.
- **Article qui ne cite aucun dépôt** : la vérification ci-dessus ne s'applique pas — le dire
  plutôt que de laisser croire qu'elle a eu lieu. Faire à la place le contrôle de cohérence
  avec la **copy publiée** (`src/i18n/*.json`) : un article qui reprend un chiffre ou une
  liste déjà affichés sur la landing doit dire la même chose qu'eux, et la traduction EN doit
  réutiliser le vocabulaire déjà publié dans `en.json` (sinon un lecteur EN voit deux
  formulations divergentes du même engagement). Cas T16 : les trois tâches amont et le
  « 60 à 80 % » concordaient avec la tuile de preuve n°2, et rien n'avait été reformulé.
  **Mais une concordance ne dit rien de la source** : l'article (« je mesure ») et la tuile
  reprenaient tous deux un chiffre que Jérémy a ensuite qualifié d'« estimation
  personnelle » (#32), si bien qu'il a fallu requalifier les deux. Quand un chiffre est
  présenté comme mesuré (« mesuré », « je mesure », « résultat mesuré »), demander à Jérémy
  s'il s'agit d'une mesure ou d'une estimation, au lieu de s'arrêter à la concordance.
- **Dépôt `anomaly-sentinel` : `main` protégée depuis le 22.09** (PR obligatoire, check
  `Quality gate` requis, administrateurs compris). Plus aucun push direct, même pour Jérémy :
  toute modification passe par une PR, et `gh pr merge` échoue tant que la CI n'est pas
  verte. C'est voulu, ne pas désactiver la protection pour aller plus vite.
- **Alertes Dependabot et `npm audit` : trier sur les faits, pas sur le score affiché.** L'historique
  des tris est dans `docs/JOURNAL.md` (T36, T37, T45 à T47, T64, T65).
  **État au 23.12 (T64) : 9 alertes restent ouvertes, toutes sous `svgo`** — `css-what` 7.0.0
  (3 moyennes, plages `< 8.1.0`) et `domutils` 3.2.2 (6, dont 2 hautes, plages `<= 4.0.2`). Leur
  correctif est hors d'atteinte : `svgo` 4.1.0, sa dernière version, demande `css-select ^6` et
  `css-what ^7`, et `css-select` 6 demande `domutils ^3.2.2`. Un `overrides` forcerait deux majeurs
  dans `svgo` : écarté. **Ce code ne tourne pas** : depuis la 7.4.10, Astro n'importe `svgo` que si le
  site active son optimiseur de SVG, ce qu'il ne fait pas (mesuré : 0 module chargé pendant le build,
  7.5.1 comprise, contre 97 avec la 7.3.8). **À réexaminer dès que cette commande répond `^7`** :

  ```bash
  npm view svgo@latest dependencies.css-select
  ```

  **Ce qui décide de la gravité ici** : `dist/` ne contient aucun `.js` ni aucune balise `<script>`,
  donc aucune dépendance ne tourne chez le visiteur ; le build ne traite que nos propres fichiers ;
  `npm run dev` se lance sans `--host`. Un XSS dans le HTML que produit Astro, lui, atteindrait le
  visiteur. Et le `scope: runtime` de Dependabot veut seulement dire « dans `dependencies` ».

  **Comment trier** :
  - Lire **les deux** sources : le 05.11, `npm audit` a vu deux avis une heure avant Dependabot (T46,
    T47). Et lire **tous les états** de Dependabot, pas seulement `open` : le 23.12, trois avis
    semblaient lui manquer alors qu'il les avait (T65).

    ```bash
    gh api "repos/BazanJeremy/bazanjeremy.github.io/dependabot/alerts?per_page=100" --paginate --jq '.[] | "\(.number) \(.state) \(.security_vulnerability.package.name)"'
    ```

  - Comparer **chaque exemplaire installé** à `vulnerable_version_range`, puis vérifier au critère que
    donne l'avis : Rolldown ≥ 1.2.17 pour `vite`, librsvg 2.63.2 pour `sharp`. Un bump du parent ne
    ferme pas tout : supposé en T36, faux pour deux alertes sur quatre.
  - Se fier au lockfile de `main`, pas au compteur : Dependabot ferme à son rythme, et son scan après
    un merge peut ouvrir ce que `npm audit` voyait déjà (T47).
  - Écrire la **condition de réexamen** d'une alerte laissée, jamais une consigne de ne plus la
    regarder (T45). C'est elle qui a fermé `glob` et `minimatch` en T64, laissés le 05.11.

  ⚠️ **Jamais `npm audit fix --force`** : au 23.12, son seul « correctif » est `astro@5.15.9`, donc
  Astro ramené de 7 à 5 ; le 05.11, c'était la disparition du CLI Allure. Et `npm audit fix` seul
  emporte des mineurs, parfois des majeurs transitifs (#26, #41) : comparer `dist/` à la production.
- **`npm update <paquet>` n'est PAS limité à ce paquet.** Mesuré en T36 : `npm update astro`
  a re-résolu l'arbre entier — **57 versions changées, 16 paquets ajoutés, 31 retirés** —, dont
  des minors de la chaîne de bundling (`vite` 8.1.4 → 8.3.4, `rolldown` 1.1.5 → 1.2.13) et la
  **disparition d'`esbuild`** et de `js-yaml`. Même famille que le piège déjà noté sur
  `npm audit fix`, qui « emporte des minors malgré son lockfile only » : le levier est le même,
  npm re-résout tout ce que les plages autorisent. Deux conséquences pratiques :
  **(1)** un bump « isolé » n'existe pas — toujours differ le lockfile **par version de paquet**
  avant de conclure sur le périmètre (le script de T36 compare les deux `packages` et sort
  changés / ajoutés / retirés) ; **(2)** une dépendance directe peut être emportée au passage.
  En T36 `@astrojs/markdown-satteri` 0.4.0 → 0.4.3 est partie avec, et ce n'était pas gratuit :
  les deux épinglaient alors `@astrojs/internal-helpers` **exactement**, et Astro 7.3.8 exigeait
  `0.12.0` là où satteri 0.4.0 exigeait `0.11.0`. ⚠️ Un bump du wrapper `@astrojs/markdown-satteri`
  touche le pipeline Markdown, donc **le gotcha du cache de contenu s'applique** : sans
  `rm -rf node_modules/.astro`, le HTML des 22 articles sort du cache et la comparaison ne
  mesure rien. Mesuré après vidage en T36 : `satteri` lui-même (le moteur de rendu) **n'a pas
  bougé**, 0.10.5 avant comme après, et le HTML des 26 pages est identique.
  ⚠️ **T37 nuance l'énoncé, et la nuance compte** : `npm update sharp` est resté **serré** — 27
  versions changées, **0 ajoutée, 0 retirée**, uniquement `sharp` et ses binaires `@img/*`. La
  règle n'est donc pas « `npm update` emporte toujours tout », ce qui mènerait à éviter la
  commande, mais **le périmètre est imprévisible et se mesure** : il dépend de ce que les plages
  du parent autorisent, pas du nom passé en argument. Le diff du lockfile par version de paquet
  est la seule façon de le savoir, et il coûte une commande dans les deux cas.
  ⚠️ **Monter Astro : `npm update astro vite`, pas `astro` seul, puis compter les moteurs** (T65).
  `astro`, `vite` et `@astrojs/vite-plugin-astro` demandent chacun leur version de Rolldown ; dès que
  l'un est en retard, npm en installe trois. Mesuré le 23.12 en partant de la 7.5.1 : avec
  `npm update astro`, la 7.5.3 arrive avec trois Rolldown ; avec `npm update astro vite`, un seul. La
  7.5.2, sortie avant le greffon qui lui convient, en installait trois aussi. Après toute montée, la
  première commande doit répondre **4** ; sinon, la seconde montre qui demande l'exemplaire en trop :

  ```bash
  grep -cE '"node_modules/(.*node_modules/)?(rolldown|vite|satteri|@astrojs/markdown-satteri)"' package-lock.json
  npm ls rolldown --package-lock-only
  ```

  Et quand Astro demandera `@astrojs/markdown-satteri` 0.6, relever aussi cette ligne de
  `package.json` dans la même PR : `^0.5.0` ne laisse pas entrer la 0.6, et le site aurait deux moteurs
  Markdown. C'est ce qui avait arrêté T64 à la 7.4.11. Le moteur lui-même, `satteri`, y était passé de
  0.10.5 à 0.11.7 : cache de contenu vidé, le HTML des 34 pages n'avait pas bougé.
  **Pour viser une version précise** : l'écrire telle quelle dans `package.json`, lancer
  `npm install --package-lock-only --before=<date>`, remettre la plage d'origine, relancer la même
  commande. Seul le lockfile change, et au plus juste. `--before` écarte ce qui a été publié après la
  date : une semaine de recul laisse le temps qu'une version cassée ou piégée soit repérée. ⚠️ Une date
  trop ancienne peut aussi **faire reculer** un paquet déjà installé (T65 : `magic-string` 1.5.0 →
  1.4.5, pour cinq heures d'écart) : chercher les reculs dans le diff du lockfile.
- **`allowScripts` dans `package.json`** : la machine de Jérémy est en **npm 11**, qui bloque
  les `postinstall` par défaut ; la CI est en **npm 10.9.9** (lu dans le log du 23.12), qui
  ignore le champ. Le warning `allow-scripts` sur `esbuild` était donc local. Il est acté en
  `"esbuild": false` : sur Windows avec `@esbuild/win32-x64` installé, ce `postinstall` est un
  **no-op** (`maybeOptimizePackage()` s'exclut de `win32`, le binaire de plateforme résout déjà)
  — vérifié par `npm ci` complet puis `esbuild --version`. ⚠️ `npm install-scripts approve|deny`
  **écrit dans `package.json` malgré `--dry-run`** (npm 11.18.0) : ne pas s'y fier.
  ⚠️ **Depuis T36, `esbuild` n'est plus dans l'arbre du tout** : Astro 7.3.8 exige
  `vite ^8.3.1`, et vite 8.3.4 ne tire plus `esbuild` mais `lightningcss` 1.33.0 en imbriqué
  (mesuré dans le lockfile ; `ls node_modules/esbuild` → absent). Le champ
  `"esbuild": false` est donc devenu **inopérant** — gardé volontairement, pour qu'il reprenne
  effet si `esbuild` revenait, et parce que le retirer ne gagne rien. Corollaire pour le gotcha
  du minifieur plus haut : **la chaîne de minification CSS a changé**, et c'est ce qui rend le
  contrôle du raccourci `animation` d'autant plus nécessaire. Vérifié en T36 : la règle
  `.reveal` sort **identique octet pour octet**, et `grep -c 'animation:'` donne **0** sur le CSS
  produit — le raccourci n'est pas reconstruit sous la nouvelle chaîne.
- Repo : https://github.com/BazanJeremy/bazanjeremy.github.io · Live :
  https://bazanjeremy.github.io/

## Commandes Astro

`npm run dev` (localhost:4321) · `npm run build` (→ `dist/`) · `npm run preview`.
Docs : https://docs.astro.build
