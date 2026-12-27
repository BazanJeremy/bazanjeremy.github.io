# Publier ou corriger un article

À ouvrir quand Jérémy livre un article, ou pour changer un titre, un dessin ou une image de
partage. Le contrat du frontmatter est dans `README.md`, section « Veille / blog ».
Lire une seule section : `sed -n '/^## Titre exact/,/^## /p' docs/articles.md`. Règles courtes : `CLAUDE.md`.

Texte déplacé tel quel de `CLAUDE.md` le 25.12.2026 (T70) : « ce fichier » y désigne donc
`CLAUDE.md`, et un « gotcha » est une section de `docs/pieges.md`, `docs/articles.md` ou
`docs/dependances.md`. Les passages « Relevé en T70 » sont neufs.

## Frontmatter, slug et traduction

**Articles de veille** : Jérémy en pousse lui-même. Le schéma (`src/content.config.ts`)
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

## Date automatique

**La date d'un article est automatique : ne pas reprendre le `date` fourni** (T57). Sans lui, le
site affiche le jour où le fichier est arrivé sur `main`, lu dans git par `src/posts.ts` ; en
local, avant tout commit, c'est aujourd'hui. L'écrire seulement pour imposer un autre jour, et
**avant de renommer** un article publié ou de déplacer le dossier : un nouveau chemin compte comme
une nouvelle arrivée. ⚠️ **Tout checkout qui construit le site porte `fetch-depth: 0`** : sur un
clone tronqué, l'unique commit paraît avoir ajouté tous les fichiers. Le build s'arrête alors avec
un message explicite, au lieu de dater ces articles du dernier merge.

**Deux articles arrivés le même jour se suivent dans l'ordre alphabétique de leur nom français**, dans
les deux langues (T80) : sans cette règle, l'anglais rangeait les deux de T80 à l'envers du français
(mesuré). Pour un autre ordre, écrire un `date` différent dans l'un des deux, en FR et en EN.

## Prompt WrapIA

**Le prompt WrapIA n'a qu'une source : le bloc `` ```text `` des deux articles** (T56).
`src/pages/wrapia-2026-[lang].txt.ts` en tire les deux `.txt` au build, et le build échoue s'il
ne trouve pas exactement un bloc : on corrige l'article, jamais un `.txt`. **Rien ne vérifie en
revanche le « (370 lignes) » / « (370 lines) » du libellé**, à changer à la main dans les deux
langues si le prompt change. ⚠️ **Un `<details>` fermé est invisible pour la suite** (mesuré) :
son texte n'est pas dans `innerText`, donc le scan de vocabulaire des pages ne le voit pas —
c'est celui des `.txt` servis qui couvre ce prompt —, et axe n'en mesure pas les contrastes
(relevés à la main, ouvert : 13,56:1, aucune violation). Un `<details>` sans `.txt` ne serait
couvert par rien.

## Article qui parle d'un outil public

**Article qui parle d'un outil du repo public** : vérifier chaque affirmation technique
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

## Un article peut en invalider un autre

**La vérification d'un nouvel article peut invalider un article déjà publié.** Repéré en T17,
**corrigé le 19.09** : l'article T15 (FR + EN) écrivait que, pour la détection de doublons de
`testscribe`, « le modèle neuronal reste accessible derrière un flag de configuration », et la
copy de la landing annonçait une « détection sémantique de doublons » ; or
`PatternClassifier.__init__` fige `Embedder(force_tfidf=True)`, donc `USE_NEURAL_EMBEDDINGS`
n'atteint jamais ce classifieur. Les deux sont réécrits (#34). L'écart vivait **aussi dans le
dépôt de l'outil** (README FR/EN, ADR-002, commentaire `docker-compose`) → PR séparée
`BazanJeremy/testscribe#2`, mergée le 19.09. Leçon : quand une vérification contredit du contenu déjà en ligne, le
dire, et regarder où la même affirmation est répétée — site, article, README, ADR.

## Article qui cite une source externe

**Article qui cite une source externe (presse, rapport, fil X)** : aucun dépôt à
interroger, mais la vérification reste due — recouper chaque fait sur plusieurs médias
et remonter à la source primaire. Vu en T18 : la date et le verbatim ne sont pas
donnés pareil partout (Dexerto reproduit la note mémoire d'Astra **avec ses espaces
manquants**, the-decoder la nettoie et date le rapport du 17.09, la page CUA-bench de
vals.ai est datée du 18.09 et ne contient pas le récit du tout). Quand une citation
verbatim est le ressort d'un paragraphe (« espaces manquants compris »), il faut une
source qui la reproduise telle quelle, pas un résumé — un résumé normalise. Et
distinguer ce qu'un rapport publie de ce qu'une entreprise raconte sur X : ce n'est ni
la même date ni le même statut.

## Article qui ne cite aucun dépôt

**Article qui ne cite aucun dépôt** : la vérification ci-dessus ne s'applique pas — le dire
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

## Images de partage

**Un script pour les deux cartes et pour chaque article illustré** (#35, 19.09 ; articles en T60 ; refait
aux couleurs des Rayons X en T78). Un article qui a un dessin sert `public/og/<slug>.png`, le dessin et le
titre, donc une image par langue ; `shareImage` (`src/posts.ts`) la déclare dès que le fichier existe, la
même dans les cinq univers. Les autres pages prennent la carte de leur langue, `public/og-image.png` (FR)
ou `public/og-image-en.png` (EN), que `Head.astro` choisit selon `lang`.

⚠️ **Titre ou dessin changé → `npm run build && node scripts/og-image.mjs`**, sinon
`invariants/og-copy` bloque la PR. Le build d'abord, parce que le dessin est pris dans
`dist/rayons-x/`. Chaque PNG porte l'empreinte de son texte, de son dessin et de la mise en page :
toucher à `og-image.html` les périme donc toutes les 36.

Trois fichiers, dans `scripts/` : `og-cards.mjs` dit ce que montre chaque image et calcule son
empreinte, `og-image.html` est la mise en page, `og-image.mjs` l'ouvre dans le Chromium de Playwright et
écrit les PNG. Jusqu'à T78, c'était un SVG aux polices de Windows ; ce sont maintenant celles du site.

**Le texte est incrusté dans l'image** : toute copy qui y figure doit être changée là aussi, et aucun
`grep` ne la trouvera — c'est ce qui a fait survivre l'ancien sur-titre (mot banni, cité en entier dans
`docs/JOURNAL.md`, ligne « Cartes de partage Open Graph ») à la purge de T13, jusqu'au 17.09. Ne jamais
retoucher les PNG à la main. **Une livraison peut contenir ses propres images de partage : les refaire quand
même.** Celles de T80 n'étaient pas, à l'octet près, celles du script (cause inconnue).

Sortie attendue : 1200×630, une palette de 256 couleurs, **sans transparence** (`.flatten()`), 78 à
113 Ko par article et 264 Ko par carte d'accueil, dont le sac radiographié ne se compresse pas mieux
(mesuré le 27.12 : ni la qualité, ni le tramage, ni moins de couleurs n'y changent rien).

⚠️ **C'est aussi le seul contrôle qui exerce vraiment `sharp`**, présent via Astro mais **non déclaré**
dans `package.json` : depuis les dessins (T59), le build le charge mais ne lui fait traiter aucune image
(mesuré en T64), donc un `dist/` identique ne dit **rien** sur lui. À chaque bump de `sharp` : relancer le
script **avant** de monter la version, puis après, dans deux dossiers (`--out`), et comparer les octets.
Sur ce PC, deux passages de suite rendent les 36 images à l'octet près, celles du dépôt (mesuré le 27.12).
Sous Linux : non essayé.
