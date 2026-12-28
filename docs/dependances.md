# Dépendances et comparaison de dist/

À ouvrir pour une montée de version, une alerte de sécurité, ou quand le nom d'une feuille de
style bouge.
Lire une seule section : `sed -n '/^## Titre exact/,/^## /p' docs/dependances.md`. Règles courtes : `CLAUDE.md`.

Texte déplacé tel quel de `CLAUDE.md` le 25.12.2026 (T70) : « ce fichier » y désigne donc
`CLAUDE.md`, et un « gotcha » est une section de `docs/pieges.md`, `docs/articles.md` ou
`docs/dependances.md`. Les passages « Relevé en T70 » sont neufs.

## Comparer dist à la production

**Bump de dépendance ou correctif de contenu** : ne pas juger à l'œil, comparer le `dist/`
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

## Nom des feuilles de style

**Les noms attendus aujourd'hui sont dans `CLAUDE.md`, section « Vérification », et seulement
là.** Ci-dessous, l'historique daté.

**Depuis T78, dix feuilles** : dans chaque univers, la sienne, que toutes ses pages chargent, et
`reading.*.css`, que seules ses pages de blog ajoutent. Les cinq `reading` ne se distinguent que par leur suite
de lettres : lire laquelle est à qui dans une page, par exemple
`grep -o "_astro/[^\"]*css" dist/guitare/blog/index.html`. Celle du sport s'appelle `ridge`, du nom d'un fichier qu'elle
accompagne ; ce préfixe ne dit rien du style. Un nom ne bouge que si l'on édite le CSS de l'univers, `base.css` ou
`switch.css`, ou une image que la feuille contient. Un mot dans un article ou un commentaire n'y peut plus rien : la
feuille de Tailwind, seule à en dépendre, n'existe plus. En T80, deux ont changé de nom, pour une règle chacune :
`reading` de la guitare (`BEMzZTPu` avant) et celle du sport (`ridge.-avBKiya` avant). **En T81, les dix** : les liens vers
les listes sont maintenant aussi sur l'accueil, leurs règles sont donc passées de `reading` à la feuille de l'univers. Quatre
s'appellent `Picks`, du nom du composant de ces liens, et ne se distinguent plus que par leur suite de lettres. Avant :
`xray.CZD7WKAg` et `q06jDOBq`, `guitar.DS2h8o86` et `CnH5pcHA`, `japan.B9buCpAQ` et `BP5Y5ad2`, `ridge.BrETdczu` et `D1iZPX4v`,
`game.DrRTpWAg` et `CWRTVMd7`. Tout ce qui suit raconte la
feuille de Tailwind, et l'état de T71 à T77.
**En T82, une** : `reading` du Japon (`Gq5N7gDe` avant), pour les murs des articles.

**Le hash du CSS après tout ajout de fichier** : `npm run build && ls dist/_astro/`. De T71 à T77
il y avait **six feuilles**, une par univers de l'accueil et celle de la veille, et chaque page n'en charge
qu'une. Tailwind ne scanne pas `src/worlds/` : la feuille d'un univers ne bouge que si l'on édite son
CSS, `base.css` ou `switch.css`, ces deux derniers les déplaçant toutes les cinq. Celle de Rayons X
était `Home.xN9RKOgD.css` (26 904 octets) jusqu'à T71 : elle a gagné le bouton et les étiquettes du
sac qui mènent aux autres univers. Les cinq ont changé de nom en T76, chacune plaçant elle-même son bouton
du son sur téléphone : `BCiGgXPn` (Rayons X), `_QRMq6S-` (guitare), `RMenLZEj` (Japon), `Eb_fvH28` (sport) et
`COCsflY-` (jeu) avant. Celle de la veille n'a pas bougé : `BaseLayout.j7lQl9MQ.css`,
**14 830 octets**. Elle s'appelait `posts.CpJd8AIa.css` (19 439 octets) jusqu'à T69, où elle a perdu les règles de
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

## Alertes de sécurité

**Alertes Dependabot et `npm audit` : trier sur les faits, pas sur le score affiché.** L'historique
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

**Ce qui décide de la gravité ici** : aucune dépendance ne tourne chez le visiteur. `dist/` ne contient
aucun `.js`, et la seule balise `<script>`, sur les accueils, pour le son (T74), n'est faite que de
fichiers de `src/` : `src/plugins/vite-script-text.mjs` arrête le build si un paquet s'y glisse, et
`invariants/zero-js` compare le script servi, mot pour mot, à ce que donnent nos sources. Le build, lui,
a un paquet de plus à surveiller, déjà là : Rolldown, celui de Vite. Il ne traite que nos propres fichiers ;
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

## npm update

**`npm update <paquet>` n'est PAS limité à ce paquet.** Mesuré en T36 : `npm update astro`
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

## allowScripts et esbuild

**`allowScripts` dans `package.json`** : la machine de Jérémy est en **npm 11**, qui bloque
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
