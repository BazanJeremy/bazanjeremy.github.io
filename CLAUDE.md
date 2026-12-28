# CLAUDE.md — bazanjeremy.github.io

Handoff/état du projet. **Lis ce fichier en premier à chaque nouvelle session** (Jérémy
`/clear` le contexte entre les étapes ; toute la continuité vit ici + dans la mémoire
persistante). Communiquer en **français**.

**Ce fichier ne garde que les règles, et doit rester sous 20 Ko** (`wc -c CLAUDE.md`) : il est
chargé en entier à chaque session. Un nouveau piège = une règle d'une ou deux lignes ici, son récit
et ses mesures dans `docs/`. Y lire **une section à la fois**, seulement quand le sujet est touché :
`sed -n '/^## Titre exact/,/^## /p' docs/pieges.md`.

| Fichier | Quand l'ouvrir |
| --- | --- |
| [docs/pieges.md](docs/pieges.md) | CSS, build, tests, CI : le détail de chaque piège |
| [docs/articles.md](docs/articles.md) | un article livré par Jérémy, une image de partage |
| [docs/dependances.md](docs/dependances.md) | une montée de version, une alerte, une feuille de style qui change de nom |
| [docs/etat-qa.md](docs/etat-qa.md) | un test rouge, le nocturne, une mesure à retrouver |
| [docs/decisions.md](docs/decisions.md) | un point ouvert en entier, ou ce qui est déjà tranché |
| [docs/JOURNAL.md](docs/JOURNAL.md) | l'historique, une ligne par tâche |
| [tests/README.md](tests/README.md) | **avant de toucher à la suite de tests** |

## Le projet en une phrase

Landing single-page **bilingue FR/EN**, vitrine externe des outils QA×IA de Jérémy Bazan
(recherche CDI Suisse romande), déployée sur GitHub Pages. Ton : **moderne dans la forme,
senior/sobre dans le fond**. Aucun contenu inventé — la copy vient du brief de Jérémy et vit
dans `src/i18n/fr.json`. Exception, sous les clés `worlds`, `xray`, `guitar`, `japan`, `sport` et
`game` : les phrases des accueils écrites par Claude (T69, T71, T74), toutes listées dans les PR.

## Décisions verrouillées (ne pas revenir dessus sans demander)

- **Stack** : Astro 7 et du CSS écrit à la main. Tailwind 4 est encore installé, sans plus rien
  habiller (T78, voir les points ouverts).
- **i18n natif** : `fr` sur `/`, `en` sur `/en/` (`prefixDefaultLocale: false`). Toggle = liens
  purs, sans script. `@astrojs/sitemap` pour le sitemap.
- **Cinq univers (T69, T71, choix de Jérémy du 25.12)** : « Rayons X » sur `/` et `/en/`,
  puis guitare **acoustique**, Japon, sport et jeu vidéo, chacun à son adresse
  (`src/worlds/paths.json`), et un bouton pour passer de l'un à l'autre. Mêmes outils, articles et
  faits partout. Un dossier par univers dans `src/worlds/`, chacun ses feuilles.
- **Le blog suit l'univers (T78, ses choix du 27.12)** : `/blog/` pour les Rayons X, `/guitare/blog/`
  et ainsi de suite. Un décor longe le texte, et une chose y reste à mi-écran. Un article s'ouvre dans
  l'univers d'où l'on vient, le bouton l'y rhabille, un lien reçu d'ailleurs ouvre les Rayons X. Six
  articles par liste et de vraies pages de catégorie (T67).
- **L'accueil montre dix articles, six sur un téléphone, puis un lien vers chaque liste (T81, son choix du
  27.12)** ; le bas d'un article aussi. Les cinq univers sont dessinés pour ce nombre.
- **Moteurs de recherche** : la page canonique d'une variante, accueil ou blog, est celle des Rayons X ;
  les variantes ne sont pas au sitemap.
- **Un script sur les accueils, et là seulement, pour le son (T74, accord de Jérémy du 26.12 :
  « D'accord, lance »)** : « sons calculés, le bouton reste allumé, seulement les clics ». Coupé à la
  première visite, choix gardé sans cookie. Le blog n'a aucun script ; sans script, un accueil est
  entier, sans le bouton. Les cinq univers en ont. [Détail](docs/pieges.md#son-des-univers)
- **Palette « Ardoise »** : celle des dessins d'articles seulement, que chaque univers repeint avec la
  sienne (`src/worlds/drawings.ts`).
- **Typo**, **auto-hébergée** (`public/fonts`, latin, 0 requête externe) : chaque univers a les
  siennes, plus celles du bouton (accord de Jérémy du 25.12, licences dans `NOTICE.txt`) : 71 à
  106 KB sur un accueil, jusqu'à 186 sur un article. Une page ne charge que les siennes et en
  précharge deux.
- **Vocabulaire public (ligne rouge, 30.07.2026)** : les mots « portfolio », « P1 » à « P7 »,
  « entretien », « recruteur », « démonstration » sont **bannis de tout texte rendu** — copy,
  navigation, libellés de boutons, et **ancres d'URL** (`#outils`, pas `#portfolio` : les ancres
  ne sont pas traduites, l'anglais pointe `#outils` lui aussi).
  On dit « outils », « série d'outils », ou le nom du projet. La clé `portfolio` des dictionnaires
  garde son nom : c'est du code, pas du texte publié.
- **Suite de tests (accord Jérémy, 07.10)** : Playwright + rapport Allure 3, en `devDependencies`
  uniquement. `@playwright/test`, `@axe-core/playwright`, `@astrojs/check` et `typescript` sont
  **épinglés exact** : ce sont des instruments de mesure (`typescript` reste en 6.0.3, la plage
  qu'accepte `@astrojs/check`). Rapport publié en **artefact de workflow**, jamais sous le site :
  `dist/` sans aucun `.js` ni paquet livré est l'argument qui répond aux alertes Dependabot. Gate **bloquant
  restreint** : ce qui est déterministe et ne dépend que de ce dépôt ; le niveau « informatif » est
  vide par choix. **Pas de régression visuelle.** [Détail](docs/etat-qa.md#dépendances-de-la-suite-et-gate)
- **Pas de dépendance hors stack ci-dessus sans accord.** Pas d'emoji dans le contenu.
  Animations : CSS-only, toujours gated `prefers-reduced-motion`. Sur l'accueil, **un vrai geste
  déclenche chaque chose** — demande de Jérémy sur une maquette : « on ne fait rien et ça allume
  direct c'est dommage ». Exceptions, mesurées : l'outil déjà choisi joue son entrée une fois à
  l'ouverture, plus bas que l'écran (Rayons X, sport) ; le coureur du sport, les lanternes du Japon et
  le décor du blog suivent le défilement. Rester sobre : pas d'animation gratuite.
  **Une animation pilotée par le défilement s'écrit en longhands, jamais avec le raccourci
  `animation`** (T27 — voir les gotchas ; `gate/animation-css.spec.ts` échoue sinon).

## État et points ouverts

Historique des tâches : `docs/JOURNAL.md`, à consulter par ligne ciblée, jamais en entier.

**Suite de tests, mesurée le 27.12 (T81)** : 2760 tests dans 9 projets ;
**ensemble bloquant : 1144 sur 1144**, celui que la CI applique. Les sautés sont voulus
(liste en lien). Le compte change avec chaque article : ce n'est pas un signal.
Ne pas écrire « suite verte » sans l'avoir relancée. [Détail](docs/etat-qa.md#dernier-état-mesuré)

**Point ouvert au 25.12 (T69), décision de Jérémy** : aucun test ne surveille le contraste des textes
qu'axe refuse de trancher, sur les accueils et le blog. Mesurés à la main dans les cinq univers : tous
passent AA, à un pixel près. Rien à changer sans lui.

**Point ouvert au 27.12 (T78), décision de Jérémy** : retirer Tailwind, qui n'habille plus aucune page,
dans une PR à part, ou le garder.

**Point ouvert au 01.12 (T55), décision de Jérémy** : rien n'alerte sur un nocturne rouge (quinze
nuits de suite en novembre, vues à l'œil). Regarder d'abord le réglage de notifications Actions du
compte, jamais mesuré ; ne rien construire sans lui.

**Point ouvert au 12.10 (T40), reporté par Jérémy** : dans `ReleaseGuard`, la règle « sortie ASCII
uniquement » (ADR-003) ne tient pas sur des noms de tests non-ASCII. Ne rien patcher sans lui. Son
`ADR-002`, remplacé, affiche aussi encore `Accepted` : à lui de le marquer.

**Point ouvert au 22.09 (T19), décision de Jérémy** : aligner les prompts d'`anomaly-sentinel` attend
un premier run en mode LLM. Toute version ajoutée au test paramétré change son nombre de tests.

Textes entiers : [docs/decisions.md](docs/decisions.md#points-ouverts). Avant tout `/clear`, les deux
fichiers doivent donner le même nombre, **5** au 27.12. Un compte stable ne prouve rien : lire aussi
les titres.

```bash
grep -c "^\*\*Point ouvert" CLAUDE.md docs/decisions.md
```

**Tranché, ne pas reproposer** ([détail](docs/decisions.md#tranchés--les-cinq-écarts-de-la-suite)) :
les alternates `xhtml:link` du sitemap (écartés) ; `article:modified_time` (volontairement absent) ;
le rapport Allure hébergé (écarté) ; la jonction FlakySense ↔ ReleaseGuard (réparée dans l'outil,
branchée ici) ; l'attribution à Accessiway et les sources CFTL des articles T21 et T22 (faites).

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

- ⚠️ **Relire `git branch --show-current` juste avant CHAQUE commit**, dans la même commande que le
  `git add` : le dossier change de branche entre deux tours (vu les 08.10 et 09.10, cause inconnue).
- **La ligne du journal s'écrit dans la PR, dans son état d'après merge.** Ce qui ne se mesure
  qu'après (déploiement, test de production) ne s'y écrit pas comme fait : `gh run list
  --workflow=deploy.yml --limit 3` le donne. Avant tout `/clear`, résultat attendu `0` :
  `grep -c "🔄 PR ouverte" docs/JOURNAL.md`.
- **Le français est accepté dans les commits.** Un message fourni par Jérémy sert **pour le commit**,
  pas seulement comme titre : le squash d'une PR à un seul commit garde le message du commit. Dans un
  autre dépôt, suivre la langue de son historique.
- **Aucune mention d'outil dans les PR**, commentaires et issues compris : ni « Generated with Claude
  Code », ni équivalent.
- **`main` est protégée**, administrateurs compris. Le check requis est `Playwright + Allure`, le nom
  du **job** de `pr.yml`, pas « QA gate » : renommer ce job oblige à changer le contexte requis dans
  la même PR, sinon plus rien ne se fusionne. [Origine des règles](docs/decisions.md#origine-des-règles-git)
  · [Protections](docs/pieges.md#branches-protégées)

## Vérification (obligatoire avant de livrer une PR)

- `npm run build` (doit passer).
- `npm run test:gate` : l'ensemble bloquant (8 min ici, 13 en ligne). `npm run test:e2e` :
  les 9 projets, production et sites tiers compris. Un seul projet :
  `npx playwright test --project=gate-desktop`. Puis `npm run test:report` pour le rapport.
  [Ce qu'elle couvre](docs/etat-qa.md#lancer-la-suite-et-ce-quelle-couvre)
- Contre la production, après un déploiement ou un changement de spec qui lit du style :
  `PW_NO_SERVER=1 PW_BASE_URL=https://bazanjeremy.github.io npx playwright test --project=motion`
- **Noms des feuilles de style, après tout ajout de fichier** : `npm run build && ls dist/_astro/`.
  Attendus dans un clone en LF, puis celui de `reading` pour le blog : Rayons X `Picks.20tXYynn`, `uLquC5zq` ;
  guitare `Picks.DQkC69L-`, `DAVA3btb` ; Japon `Picks.DpmzvOhv`, `Gq5N7gDe` ; sport `ridge.BOuolGI0`, `B-BAP9qR` ;
  jeu `Picks.BH4A2PVd`, `ujEyZkUg`. **C'est le seul endroit où ils sont tenus à jour.** Un nom qui bouge n'est
  pas forcément une régression : comparer les deux CSS **par règle** (`sed 's/}/}\n/g'`), jamais par la
  taille seule.
  [Historique](docs/dependances.md#nom-des-feuilles-de-style)
- **Bump de dépendance ou correctif de contenu** : comparer `dist/` au site en production, pas à
  l'œil. Le plus sûr est un clone en LF (`git clone -c core.autocrlf=false . <dossier>`), où `main`
  redonne la production octet pour octet ; ici, les fins de ligne Windows créent de faux écarts.
  [Méthode](docs/dependances.md#comparer-dist-à-la-production)
- **Déjà automatisé, ne pas refaire à la main** : débordement à 375 px, vocabulaire banni, ancres,
  `translationSlug`, métadonnées, contrat des articles, script à sa place et sans paquet, 0 requête externe,
  mêmes textes et mêmes liens dans les cinq univers, règles WCAG A et AA sur chaque état des accueils, le blog
  des Rayons X et un échantillon des autres. **Pas couvert** : le rendu visuel (regarder les
  images à l'œil) et le contraste des textes posés sur des images. Un axe vert ne prouve pas que la
  page est stylée.
- Aperçu réel : `npm run preview` puis vérifs. **Les screenshots du browser pane plantent dans
  cet environnement** → vérifier via `javascript_tool` + `getComputedStyle` (couleurs, tailles),
  et via la prod (`curl` du CSS `/_astro/*.css`).

## Pièges — la règle ici, le détail en lien

**CSS et build**

- **Avant de toucher au blog, lire ses pièges** : ce qui tient une chose à mi-écran, un lien caché sous
  le décor, un titre coupé sans que la page défile. [Détail](docs/pieges.md#blog-des-univers)
- **Avant de modifier un plugin Markdown : `rm -rf node_modules/.astro`.** Sinon le HTML vient du
  cache et la suite reste verte quoi qu'on change. [Détail](docs/pieges.md#cache-de-contenu-et-plugins-markdown)
- **Sätteri écrit `tabindex="0"` quelle que soit la valeur** : pour l'enlever, ne pas poser la
  propriété. [Détail](docs/pieges.md#sätteri-et-tabindex)
- **`lightningcss` peut détruire une animation correcte** : longhands pour tout ce qui suit le
  défilement, et vérifier les octets servis, pas la source. [Détail](docs/pieges.md#minifieur-et-raccourci-animation)
- **Avant de toucher à un univers de l'accueil, lire leurs pièges** : un geste relâché tôt, une fin
  tenue par une animation, un lien qui grandit au survol, un `:is()` dans un `:has()`, les hauteurs
  fixes, le contraste élevé, le clavier. Un fichier commun changé se revérifie dans les cinq, **et
  dans une fenêtre basse** (844 × 390). [Détail](docs/pieges.md#univers-de-laccueil)

- **Un son choisi par Jérémy ne se retouche pas** : toucher à `synth.ts` doit rendre les mêmes
  échantillons, et `invariants/home-sound` compare l'empreinte de chaque piste. Un script d'accueil est
  un module : ordinaire, il ouvrait la page sur du vide. [Détail](docs/pieges.md#son-des-univers)

**Tests**

- **Lire `test-results/*/error-context.md` avant de relancer** : le réessai l'écrase, et la cause
  reste inconnue. Un test instable aussi : celui du 26.12 était un défaut du site (T73).
  [Détail](docs/etat-qa.md#lire-la-trace-avant-de-relancer)
- **`gate-firefox` rouge en `NS_ERROR_CONNECTION_REFUSED`** : c'est le montage `astro preview`, pas le
  site (cause fine inconnue). Le vérifier contre un serveur statique. [Commande](docs/pieges.md#astro-preview)
- **`prod-http` rouge** : si les adresses listées sont celles que la PR ajoute, c'est normal jusqu'au
  merge. Sinon, le relancer seul avant de conclure : `PW_NO_SERVER=1 npx playwright test
  --project=prod-http`. [Détail](docs/etat-qa.md#rouges-de-prod-http)
- **Une spec qui lit du style ou qui clique passe par `gotoStyled`** : `domcontentloaded` n'attend pas
  la feuille de style. [Détail](docs/pieges.md#feuille-de-style-et-domcontentloaded)
- **Un texte est plus large dans la CI (Linux) qu'ici**, jusqu'à un demi-pixel par lettre : ce qui
  tient de justesse sous Windows échoue en ligne. Laisser de la marge.
  [Détail](docs/pieges.md#univers-de-laccueil)
- **La CI d'une PR ne lance que Chromium.** Gros changement de l'accueil : lancer aussi Firefox et WebKit
  sous Linux avant de fusionner, 50 min. [Commande](docs/etat-qa.md#dernier-état-mesuré)
- **Rapport Allure : toujours `npm run test:report`**, qui en retire un traceur Google ; jamais
  `allure awesome`, ni un enchaînement par `&&`. [Détail](docs/pieges.md#rapport-allure)

**CI et dépôts voisins**

- **L'ensemble bloquant est le défaut `projects` de `.github/actions/qa/action.yml`**, et
  `npm run test:gate` liste les mêmes quatre projets : changer les deux ensemble.
  [Détail](docs/etat-qa.md#nombre-de-tests-et-ensemble-bloquant)
- **`deploy.yml` garde Node 22 et `cache: "false"`** : avec le cache, la production servirait des
  pages que le gate n'a pas testées. `withastro/action` reste intacte. [Détail](docs/pieges.md#action-de-déploiement)
- **Tout checkout qui construit le site porte `fetch-depth: 0`** : les dates des articles viennent de
  git. [Détail](docs/articles.md#date-automatique)
- **La clé du cache des navigateurs contient la distribution du runner** : un cache retrouvé ne
  vérifie jamais que ce qu'il restaure marche. [Détail](docs/pieges.md#image-du-runner-et-cache-des-navigateurs)
- **Une entrée vide de GitHub Actions est une chaîne vide, pas `undefined`** : écrire `||`, jamais
  `??`. [Détail](docs/pieges.md#variables-vides-dans-github-actions)
- **Le nocturne part 6 à 7,5 h après l'heure écrite** (cause inconnue) et ne bloque rien : ne pas
  conclure à une panne avant la mi-journée. [Détail](docs/etat-qa.md#workflows-et-nocturne)
- **`main` est protégée aussi** dans `ReleaseGuard` (check `tests`) et `anomaly-sentinel` (check
  `Quality gate`) : toujours une PR, ne pas désactiver. `github-pages` n'accepte que la branche
  `main`. [Détail](docs/pieges.md#branches-protégées)

**Dépendances**

- **`npm update <paquet>` peut en emporter des dizaines d'autres** : comparer le lockfile paquet par
  paquet avant de conclure. Astro se monte avec `npm update astro vite`, puis compter les moteurs
  (attendu : 4). [Commandes](docs/dependances.md#npm-update)
- **Jamais `npm audit fix --force`** : il ramènerait Astro de 7 à 5. Neuf alertes restent ouvertes,
  toutes sous `svgo`, dont le code ne tourne pas ici ; à revoir quand
  `npm view svgo@latest dependencies.css-select` répond `^7`. [Tri](docs/dependances.md#alertes-de-sécurité)
- **Un bump de `sharp` se vérifie avec `node scripts/og-image.mjs`**, avant puis après, octets
  comparés : le build ne l'exerce pas. [Détail](docs/articles.md#images-de-partage) · `"esbuild": false` est gardé exprès.
  [Détail](docs/dependances.md#allowscripts-et-esbuild)

**Articles**

- **Frontmatter** : `description` et `category` deviennent `excerpt` et `tag` (reprendre un `tag`
  existant) ; ajouter `lang` et `translationSlug` dans les deux langues ; `slug` en kebab-case, égal
  au nom du fichier ; pas de `#` en tête du corps. [Détail](docs/articles.md#frontmatter-slug-et-traduction)
- **Ne pas reprendre le `date` fourni**, il est automatique ; l'écrire seulement pour imposer un autre
  jour, et avant de renommer un article publié. [Détail](docs/articles.md#date-automatique)
- **Vérifier chaque affirmation avant la PR** : contre le **code** du
  [dépôt cité](docs/articles.md#article-qui-parle-dun-outil-public), pas son README ; contre la
  [source primaire](docs/articles.md#article-qui-cite-une-source-externe) ; sinon contre la
  [copy publiée](docs/articles.md#article-qui-ne-cite-aucun-dépôt). Un chiffre dit « mesuré » : demander
  à Jérémy si c'en est une. Signaler tout écart, y compris dans un
  [article déjà en ligne](docs/articles.md#un-article-peut-en-invalider-un-autre).
- **Titre ou dessin changé : `npm run build && node scripts/og-image.mjs`**, sinon la PR est
  bloquée. Le texte est dans l'image, aucun `grep` ne le trouve. [Détail](docs/articles.md#images-de-partage)
- **Prompt WrapIA** : corriger l'article, jamais le `.txt` ; le « (370 lignes) » du libellé se change à
  la main, dans les deux langues. [Détail](docs/articles.md#prompt-wrapia)

## Commandes Astro

`npm run dev` (localhost:4321) · `npm run build` (→ `dist/`) · `npm run preview`.
Docs : https://docs.astro.build

- Repo : https://github.com/BazanJeremy/bazanjeremy.github.io · Live :
  https://bazanjeremy.github.io/
