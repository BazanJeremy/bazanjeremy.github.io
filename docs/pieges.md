# Pièges — build, CSS, tests et CI

À ouvrir quand on touche au CSS, au build, aux tests ou à la CI. Le détail de la suite de
tests, avec d'autres pièges, est dans `tests/README.md`.
Lire une seule section : `sed -n '/^## Titre exact/,/^## /p' docs/pieges.md`. Règles courtes : `CLAUDE.md`.

Texte déplacé tel quel de `CLAUDE.md` le 25.12.2026 (T70) : « ce fichier » y désigne donc
`CLAUDE.md`, et un « gotcha » est une section de `docs/pieges.md`, `docs/articles.md` ou
`docs/dependances.md`. Les passages « Relevé en T70 » sont neufs.

## Image du runner et cache des navigateurs

**L'IMAGE DU RUNNER EST UNE DIMENSION DU CACHE DES NAVIGATEURS, et l'oublier a tué WebKit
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

## Action de déploiement

CI = `.github/workflows/deploy.yml`, `withastro/action@v6` **avec `node-version: 22` et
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

## Ce que Tailwind scanne

**Sans objet depuis T78** : le blog a pris les feuilles des univers, écrites sans Tailwind, et plus aucune
page ne charge une feuille faite par lui. `src/styles/global.css` n'existe plus. Tailwind reste dans
`package.json` et `astro.config.mjs`, sans rien produire ; le retirer est une décision de Jérémy.

S'il revient un jour : il lit tout `src/`, prose des articles comprise, et `README.md`. Un simple mot
(« block », « ring », « filter ») y ajoutait des règles et changeait le nom de la feuille. Les récits
datés sont dans `docs/JOURNAL.md` (T29, T54, T63, T70) et `docs/dependances.md`, « Nom des feuilles de
style ».

## Cache de contenu et plugins Markdown

**Le cache de contenu rend INVISIBLE toute mutation d'un plugin Markdown.** Mesuré le 09.10 :
`node_modules/.astro/data-store.json` garde le HTML rendu des collections. Il est invalidé par
un changement de fichier source **et** par un changement d'`astro.config.mjs`, mais **pas** par
un changement d'un module que la config importe — donc pas par un plugin. En vérifiant le
plugin de T31, **quatre mutations d'affilée ont laissé le HTML identique et la suite verte** :
retirer `tabIndex`, puis `role="region"`, et le HTML servait encore les deux. Une suite verte
ne disait rien du plugin. ⚠️ **Avant toute mutation d'un plugin Markdown : `rm -rf
node_modules/.astro`.** Cache vidé, les mêmes mutations rougissent aussitôt. Même famille
qu'`astro preview` et `DOMContentLoaded` : l'état de la machine décidait du verdict.

## Sätteri et tabindex

**Sätteri sérialise `tabindex` en tout ou rien.** Mesuré le 09.10, cache vidé à chaque essai :
`tabIndex: 0`, `-1`, `5` et la forme littérale `'tabindex': '3'` sortent **toutes**
`tabindex="0"`. Seule la présence de la propriété compte. Donc on ne désactive pas le focus en
passant `-1` depuis un plugin hast, et une assertion écrite sur la source du plugin ne mesure
rien : asserter sur les octets servis, dont le seul levier de mutation est la **suppression** de
la propriété.

## Minifieur et raccourci animation

**Le minifieur peut détruire une déclaration CSS correcte, et c'est `lightningcss`.** Au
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

<a id="accueil-rayons-x"></a>

## Univers de l'accueil

**Cinq univers, une seule ossature** (T69, T71). Chaque dossier de `src/worlds/` porte ses composants,
sa feuille et ses images. `World.astro`, `Switch.astro`, `base.css`, `switch.css`, `content.ts` et
`paths.json` sont communs : un changement dans l'un d'eux se revérifie dans les cinq. Les adresses et
les textes viennent d'un seul endroit, donc un article ajouté arrive partout. **Un outil ajouté demande
aussi ses dessins**, sans quoi la construction échoue : sa rosace (`guitar/rosettes.ts`), son blason
(`japan/crests.ts`), son image et son point d'impact (`game/Tools.astro`), son image, ses notes et leurs
places (`xray/Tools.astro`, `xray/notes.ts`). **Et un bruitage** dans le sport et le jeu, qui en ont un par
outil : sans lui, la construction passe, mais `gate/home-sound` rougit.

**Le blog suit la même ossature** (T78) : voir la section suivante.

**À savoir avant d'y toucher.** Tout ce qui suit a été mesuré ou vu dans un navigateur.

**Les gestes**

- **Relâcher n'est pas encore choisir.** Entre `:active` (on appuie) et `:checked` (c'est fait), le
  navigateur calcule une fois le style sans l'un ni l'autre. Une animation commune aux deux repart de
  zéro, et une transition **avec délai** recommence son délai ; sans délai, elle continue. Remède : un
  nombre déclaré par `@property`, porté par une transition linéaire, avec `transition: --x 0s 0.1s` au
  repos, et tout le reste calculé depuis lui (`--held` dans `sport.css`, `--burnt` dans `game.css`).
  Dans Rayons X, relâcher tôt retarde encore les étiquettes du temps tenu : connu, laissé tel quel.
- **Une fin ne tient jamais par une animation.** Elle s'écrit en déclaration simple, sinon elle manque
  à qui refuse le mouvement et à l'impression : la carte du jeu restait noire. `animation-css` compare
  les deux fins, état par état.
- **Une case invisible est l'endroit où le navigateur défile** quand on l'atteint : la placer contre son
  étiquette, sinon l'écran montre autre chose. `base.css` la met au milieu de la fenêtre pendant un geste
  à la souris (`position: fixed`), mais ce mot compte depuis le premier ancêtre qui porte une
  `transform` : sur la carte du sport, qui glisse, un clic faisait sauter la page de 600 px.
- **Le cadre du clavier passe par-dessus ce qu'il entoure.** Un `outline` se dessine sous un enfant
  positionné : sur un téléphone, « Jeu vidéo » en deux lignes le cachait en entier. Le bouton le dessine
  donc en `::after`, un trait clair et un trait sombre ; `home-switch` mesure la part qui s'en voit.
- **Un survol ne prend jamais de place.** Un lien qui s'élargit peut ne plus tenir sur sa ligne : il passe
  dessous, quitte la souris, rétrécit, revient, et la page tremble sans fin. Vu par la CI le 26.12 sur les
  adresses du sport, à 1280 px sous Linux ; sous Windows, la page changeait de hauteur vers 700 px et de
  1580 à 1800 px. Remède : une bande peinte (`box-shadow`), ou un côté qui rend ce que l'autre prend.
  `home-content` survole chaque lien et compare la place de tous les autres textes.
- **Dans `:has()`, écrire `a:hover, a:focus-visible`, jamais `a:is(:hover, :focus-visible)`.** WebKit (27.2,
  celui de Playwright) ne relit pas toujours la seconde écriture quand le pointeur arrive droit d'une autre
  section, ni au premier mouvement après l'ouverture : l'article pointé restait invisible, ou le précédent
  restait avec lui (Rayons X). Mesuré le 26.12 au premier mouvement, dans les cinq univers : 80 pannes sur 92
  avec `:is()`, 0 sur 92 en dépliant ce seul `:is()`. Jamais vu dans Chromium ni Firefox.
  `invariants/pointed-has` lit les feuilles servies, et `home-content` pointe un article dans une page neuve.
  **Une capture d'écran de Playwright redessine la page et peut cacher ce défaut** : regarder les images du
  film, dans la trace. Un cas voisin a été réparé dans WebKit en mai 2026 ([ticket
  314503](https://bugs.webkit.org/show_bug.cgi?id=314503)), et le moteur mesuré contient déjà cette réparation.
  Pourquoi WebKit l'oublie, et ce que fait un vrai Safari : inconnus.
- **Une seule étiquette par case pour un lecteur d'écran** : la seconde est en `aria-hidden`. Masquer
  l'étiquette par `display: none` retire aussi le nom de la case.
- **WebKit** (Playwright) : après une flèche dans un groupe de boutons radio, `:focus-visible` ne
  s'applique plus. Rien à corriger, mais ne pas chercher le cadre de focus dans ce cas.

**Le passage d'un univers à l'autre**

- **L'autorisation d'animer (`@view-transition`) vit dans l'en-tête de la page, pas dans la feuille.**
  Chrome montre la page dès que sa feuille arrive, souvent avant d'y avoir lu cette règle : le passage
  se fait alors sans animation, et rien ne le signale. Mesuré le 26.12 vers le Japon, avec 40 ms de délai
  de réseau : 1 passage animé sur 5 dans Chromium 156, 2 sur 6 dans Chrome 159. Règle écrite dans
  `World.astro` : 25 sur 25, les cinq univers compris. `home-switch` recrée ce moment avec une image qui
  n'arrive jamais. Firefox n'anime pas les changements de page : le test y est sauté.

**La mise en page**

- **Regarder chaque univers dans une fenêtre basse** : téléphone couché (844 × 390), zoom à 200 %
  (640 × 400), portable (1366 × 650). La relecture du 26.12 y a trouvé six de ses quatorze défauts.
  Depuis, `home-content` couvre 844 × 390, 740 × 360 et 1366 × 650.
- **Le même texte est plus large sous Linux, donc dans la CI.** Mesuré le 26.12 sur les étiquettes du sac :
  7 px exactement par lettre là-bas, 6,6 ici. Celle de l'éventail y touchait le bug à trouver, à 320 px.
  Laisser de la marge ; `world-xray` élargit les étiquettes d'un demi-pixel par lettre avant de mesurer.
- **`overflow: hidden` coupe, mais défile encore** : `scrollIntoView` sur un lien du sac faisait glisser
  l'image de 54 px dans son cadre, et elle y restait. Écrire `overflow: clip`.
- **Une image bordée change de taille en arrivant** : avant le chargement, son format annoncé compte la
  bordure, après non. La rangée d'articles du sport grandissait de 1,3 px, vu dans Firefox, qui charge les
  images plus tard. Remède : `box-sizing: content-box`.
- **La section des articles est dessinée pour dix, six sur un téléphone** (`LATEST`, dans `src/lists.ts`, T81) : changer
  ce nombre, c'est redessiner les cinq. Un article de plus n'y change donc plus rien ; seuls ses mots comptent. Essayé dans
  26 tailles de fenêtre avec une sixième catégorie et un titre de 143 signes : rien ne déborde, aucun texte n'en couvre un
  autre. `world-sport` cherche un mot coupé en deux sous les sommets, dans une fenêtre de 3840 px : plus petite, l'arrondi
  des lettres sous Linux suffirait à le faire rougir.
- **« Six sur un téléphone » s'écrit `@media screen and (max-width: 760px)`** : une feuille A4 est moins large que 760 px,
  et sans `screen` elle n'en imprimerait que six. `post-cards` le vérifie.
- **`base.css` met `min-width: 0` partout** : pour qu'une case s'élargisse avec son mot le plus long, rendre
  `min-width: min-content` à la case **et** à ce qu'elle contient. À la case seule, Chromium compte zéro.
- **Une lumière posée au survol éclaircit aussi le texte d'à côté** : au Japon, le nom de la lanterne pointée tombait à
  2,7 pour 1, au lieu de 4,5 (mesuré en T81, défaut d'avant). Le halo part maintenant vers le haut. Mesurer un contraste
  dans l'état survolé aussi : axe ne tranche pas sur une image.
- **Jamais de hauteur fixe ni de bloc de texte en position absolue** : `min-height` et le flux normal.
  Sinon, un visiteur qui espace le texte (WCAG 1.4.12) le voit coupé ou superposé.
- Chrome compte `cqh` pour **zéro** quand la hauteur du conteneur ne vient que d'un `min-height` : une
  phrase s'écrivait en taille 0 sur téléphone Android, et rien ne le signalait. Porter le minimum sur la
  ligne de la grille.
- Un élément en position absolue qui porte un `grid-area` se place dans cette zone, pas dans la grille :
  écrire `grid-area: auto`.
- Safari prend un bac qui se soulève pour un décalage et déplace la page : `overflow-anchor: none` sur
  `body`, à garder.
- `text-wrap: balance` est sans effet dans une boîte en ligne qui contient un bloc.
- **Pas de `filter` sur une série d'images au survol.** Dans la ruelle du Japon, pointer une lanterne
  assombrissait les quatorze autres, et WebKit redessinait chaque dessin : 985 ms par survol, 120 avec un
  voile peint (`box-shadow: inset`), pour le même aspect. Chromium ne montre rien : 11 ms dans les deux cas
  (26.12, sans carte graphique ; sur un vrai Safari : inconnu). C'est un test trop lent qui l'a dit.

**Les couleurs et axe**

- Un texte en `mix-blend-mode` disparaît en contraste élevé sous Windows : le remettre à `normal` sous
  `forced-colors`. Dans ce mode, le navigateur retire aussi les dégradés et pose un fond derrière chaque
  ligne : un titre très serré coupe la ligne du dessus, d'où `forced-color-adjust: none` et
  `color: CanvasText`.
- axe ne tranche plus (`elmPartiallyObscured`) dès que la boîte d'un texte dépasse son fond d'un pixel :
  donner un `line-height` au moins égal à la hauteur de la police, 1,2 pour Sofia Sans Extra Condensed.

**Les dessins**

- Le dessin d'un article est repeint à la construction, rien à déclarer : par `xray/drawing.ts` dans
  Rayons X, par `drawings.ts` dans les quatre autres. Les deux reconnaissent les neuf couleurs de la
  palette « Ardoise ». Une couleur inconnue devient du métal bleu dans Rayons X, la plus proche de sa
  palette dans le jeu, et reste telle quelle ailleurs. Un article sans dessin reçoit une valise.
- `<use>` ne reçoit que l'héritage : un sélecteur qui passe par un ancêtre n'atteint pas la copie.
- `lightningcss` supprime `translate`, `rotate` et `scale` quand `transform` est dans la même règle.
  `animation-css` le surveille.
- Firefox compte l'épaisseur des traits dans `getBoundingClientRect()` d'un groupe SVG.
- Les fichiers `*-japanese-*.woff2` et `switch-*.woff2` ne contiennent que les caractères déjà écrits : un
  mot japonais de plus, ou un univers renommé, demande de refaire le sous-ensemble, sinon une lettre
  s'affiche dans une autre police. C'est arrivé au « é » de « Jeu vidéo » ; `home-switch` le voit
  maintenant pour le bouton, rien ne le voit pour le japonais.

**Les tests**

- `toBeVisible()` de Playwright trouve visible un texte à opacité 0 : vérifier aussi `opacityOf`
  (`tests/fixtures/home.ts`).
- `getComputedStyle` sur un élément en `display: none` rend la première image d'une animation
  `backwards` : ne comparer que ce qui a une boîte (`checkVisibility()`).
- **`animation.finish()` ment dans WebKit** (Playwright) : l'opacité peut rester pour toujours à sa valeur
  du moment, animation pourtant « finie ». Aucun visiteur n'est concerné. Et `finished` peut ne jamais
  répondre : pour une transition que WebKit annule en route, ou l'une de celles qui attendent 99 999 s
  exprès. `animation-css` accélère donc un million de fois, et relit la liste à chaque image jusqu'à ce que
  plus rien ne tourne, **puis attend encore une image** : WebKit dit une animation finie avant d'en avoir
  posé la dernière valeur (26.12, machine chargée : 6 lectures fausses sur 48 sans cette attente, 0 avec).
- Le WebKit de Playwright, sous Windows, n'a pas `OffscreenCanvas` : passer par un `<canvas>` ordinaire.
- `elementFromPoint` rend aussi un élément à opacité 0 : un tampon pas encore posé passait pour couvrir
  un texte. Et WebKit rend un rectangle **par mot** (`Range.getClientRects()`) quand les mots sont espacés.
- **L'ouverture du sport est longue à dessiner sans carte graphique**, donc en test : environ 2 s de
  calcul, contre 0,1 à 0,2 sans les onze échos du nom, et 0,45 si les échos n'étaient pas tournés, chacun
  d'un angle différent (26.12, machine chargée). Avec une carte, 48 ms. Un test qui ouvre cette page plus
  de dix fois demande `test.slow()`, ou se coupe en deux. Une couche par écho (`will-change`) divise ce
  temps par deux, mais elle ralentit le geste, de 33 à 27 images par seconde : essayé et retiré.

## Blog des univers

**Les mêmes pages dans chaque univers** (T78) : `/blog/…` pour les Rayons X, `/guitare/blog/…` et ainsi
de suite. Ce qu'une page dit vient d'un seul endroit : `worlds/articles.ts` et `lists.ts` pour les
données, `prose.ts` pour le texte, `Facts.astro` et `Folios.astro` pour la ligne sous le titre et les
numéros de page. Chaque univers n'ajoute que sa mise en page : `Article.astro`, `List.astro` et
`reading.css`, chargée après la feuille de son accueil. Un article ajouté arrive donc partout, sans rien
déclarer. `gate/blog-worlds` compare chaque page à celle des Rayons X, au mot et au lien près : c'est ce
qui permet aux autres contrôles de n'ouvrir que celles-là.

**Un article qui en cite un autre reste dans son univers** : `prose.ts` réécrit le lien. Il pose aussi les
espaces insécables du français, sauf dans le code et à l'intérieur des balises.

**Mesuré ou vu le 27.12, dans l'ordre où ça a cassé :**

- **Ce qui reste à mi-écran ne tient que par `position: sticky`**, dans une colonne aussi haute que le
  texte. Un ancêtre en `overflow: hidden` ou une ligne de grille plus courte, et il part avec la page.
  `gate/blog-reading` le mesure à trois hauteurs du texte et dans trois fenêtres.
- **Un décor collant passe par-dessus les liens** : dans la guitare, « Plus récents » était sous le manche,
  donc impossible à cliquer. Le même test suit le parcours entier en cliquant, au téléphone aussi.
- **Un titre sur une seule ligne peut être coupé sans que la page défile**, parce que l'univers coupe ce qui
  dépasse. « QA × AI insights », plus long que le titre français, sortait de 24 px à 375 px de large, et
  « vérificateur ? », au Japon, de 14 px à 320. Chercher le texte hors de l'écran, pas seulement `scrollWidth`. Un
  titre porte `overflow-wrap: break-word`, jamais `white-space: nowrap` : sans ses polices, il en sortait dans trois
  univers.
- **Un titre écrit par la feuille de style (`attr(data-title)`) n'existe pour aucun contrôle** : ni `Range`, ni axe, ni
  une recherche de texte ne le voient. « QA × AI insights », aux Rayons X, dépassait la largeur à toutes les tailles, et « The
  grimoire » celle d'un téléphone, tout étant vert. `gate/blog-reading` l'écrit à sa place pour le mesurer. **Regarder
  aussi les pages anglaises** : leurs titres sont plus longs, et le réglage est fait sur le français.
- **C'est la région du tableau qui défile, pas le tableau** : elle seule reçoit le clavier. Un `overflow` sur
  le tableau et axe signale `scrollable-region-focusable`.
- **Une largeur minimale posée pour un tableau vaut pour tous** : la guitare réserve 24em, faits pour des
  colonnes de phrases. À 375 px, un tableau à double entrée, un mot par case, y perdait sa troisième colonne (T80).
  Il n'a plus ce minimum, et `mobile-375` vérifie qu'il tient. À 320 px, il défile encore de 10 à 31 px, en
  guitare et au Japon.
- **Un grand dessin répété en fond est refait en entier par WebKit à chaque image**, même ce qui sort de l'écran
  (T82). Les murs de la ruelle, au Japon, 440 × 4800, prenaient ainsi deux tiers du temps, et un clic a dépassé ses
  10 s sur GitHub. `repeat-x` seul coûte autant. Chaque copie est donc une couche `no-repeat` : quatorze ne coûtent
  pas plus que trois. Trois suites. Le mur s'arrête après la dernière : `gate/blog-reading` vérifie qu'elle dépasse le
  bas de l'article le plus haut. Deux copies laissent parfois une ligne d'un pixel : la couleur du mur est dessous. Et
  au-delà de 2700 px de large, le mur de droite se répète encore. Un vrai Safari : pas mesuré.
- **Une couleur de fond devient celle du système en contraste élevé, un dégradé posé avec une image non** : le voile
  de nuit du mur de droite y virait au blanc. Un décor sans rien à lire porte `forced-color-adjust: none`.
- **Dans un conteneur `flex`, l'espace à côté d'un `<i>` disparaît** : « ←Toute la veille ». Écrire `gap`.
- **Avant l'arrivée des polices, une page est plus large** : le menu du jeu faisait 331 px (338 en anglais)
  dans un écran de 320.
- **La bande des Rayons X répète les cartes** le long du texte, pour les yeux seulement : un test qui compte
  des liens écarte `[aria-hidden="true"]`.

## Son des univers

**Où c'est** (T74, T76). `src/worlds/sound/` est commun : `synth.ts` (de quoi calculer un son), `player.ts` (le
lecteur et le bouton), `Sound.astro` et `sound.css` (l'aspect du bouton). Chaque univers porte un `sound.ts` :
ses sons, puis sa table « case → son ». Tout est calculé chez le visiteur : ni fichier audio, ni requête, ni
licence. Quarante sons en tout, pour 3 à 5 Ko compressés de plus par page.

**Donner un bruitage à un geste ou à un outil** : l'ajouter à la table du `sound.ts` de son univers, puis à
`tests/fixtures/sound.ts`, que toutes les specs du son parcourent. Le sport et le jeu en ont un par outil :
`strikes` et `weapons`.

**Où va le bouton.** Sur un ordinateur, dans la ligne du menu. Un téléphone n'a plus de place sur cette ligne : la
feuille de chaque univers dit où il pend, sous les langues (guitare, Japon, jeu) ou à gauche sous la barre (sport).
Aux Rayons X, la barre suit la page, et un bouton pendu cacherait les titres : l'icône y reste seule, son mot gardé
pour les lecteurs d'écran. Sous 360 px, ce menu passe à 11 px, sinon ses mots se touchent en anglais. Changé, le
bouton se regarde à 320, 375, 390, 768 et 1280 px, en 844 × 390 et en contraste élevé.

**Pourquoi le script est écrit dans la page.** Un `<script>` ordinaire d'Astro met trois fichiers `.js` dans
`dist/` dès que deux univers ont du son (mesuré le 26.12), et l'argument donné aux alertes de sécurité tombe
(`docs/dependances.md`). `src/plugins/vite-script-text.mjs` compile donc `sound.ts` en un seul texte.

**Les pièges**

- **Un son se prouve, il ne se juge pas.** Jérémy a choisi chacun à l'oreille, sur une planche, le 26.12.
  Toute retouche de `synth.ts` doit rendre les mêmes échantillons, et l'ordre des opérations en fait partie : un
  `Float32Array` arrondit à chaque fois. `invariants/home-sound` compare l'empreinte de chaque piste à la planche.
- **Le script est un module, et doit le rester.** Ordinaire, il arrêtait la lecture de la page dans l'en-tête
  jusqu'à l'arrivée de la feuille : la première image montrait le menu seul, sur du vide, pendant une à sept
  images. Mesuré le 26.12, feuille retardée de 0,3 s : 8 fois sur 8 dans Chromium et Firefox, jamais dans WebKit.
  En module, la première image est entière dans les trois, et le bouton arrive au plus deux images après.
- **Un lecteur `<audio>`, pas Web Audio.** Web Audio seul était muet sur le téléphone de Jérémy, cause
  inconnue ; avec un WAV dans un lecteur, il entend. Web Audio ne sert que si le lecteur refuse, ou ne
  répond pas en 2,5 s : Firefox fait parfois l'un ou l'autre avec une bonne piste (`docs/etat-qa.md`).
- **Mettre en pause un lecteur qui n'a pas répondu fait échouer sa demande.** Le secours commence par cette pause : il se
  rappelait donc lui-même, le son partait deux fois, et le bouton n'en coupait qu'un. En ligne de T74 à T76. Les pages
  anglaises de `gate/home-sound` rejouent ce cas avec une piste qui n'arrive jamais, les françaises avec un refus.
- **Écouter le `click` de la case, et lui seul.** Souris, doigt, barre d'espace et flèches y finissent tous.
  Celui de l'étiquette arrive juste avant : compter les deux doublerait chaque son.
- **Dès l'appui, ou au clic ?** Dès l'appui quand la page bouge pendant qu'on tient (la clé et le morceau de la
  guitare, le tapis du scanner, la toile qu'on plonge, l'élan du sport, le feu) ; au clic quand c'est le bruit du
  résultat. L'appui ne compte qu'à la souris et à la barre d'espace : un doigt posé va peut-être faire défiler, son
  bruit attend le clic. Le morceau, lâché avant 300 ms, c'était un clic : il va au bout ; après, il s'arrête.
- **Un bouton radio ne se comporte pas comme une case.** Déjà choisi, il sonne encore à la souris, et se tait à la
  barre d'espace. Au clavier, une flèche choisit le suivant, et c'est lui qui sonne. Depuis le dernier, elle revient
  au premier dans Chromium et Firefox ; dans WebKit elle ne choisit rien, et rien ne sonne (mesuré le 27.12).
- **Rien ne se calcule tant que le bouton est coupé.** Allumé, tous les sons sont prêts à côté de la page en 0,4 à
  0,6 s pour la guitare, en moins de 0,15 s ailleurs (mesuré sur cet ordinateur, dans Chromium et Firefox ; sur un
  téléphone, inconnu). Un son demandé trop tôt se calcule au geste.
- **En quittant la page, le son est coupé** : gardée en mémoire par le navigateur, elle pourrait en jouer la fin au
  retour. Déduit de la norme, jamais mesuré : pilotés, ni Chromium ni Firefox ne gardent la page.
- **Écouter pour de vrai** : le WebKit de Playwright sous Windows ne joue rien, et `page.evaluate` compte comme un
  geste du visiteur. Le 26.12, chaque geste des cinq univers a été relevé à la sortie de Windows, dans Chromium et
  Firefox, un navigateur à la fois : deux ensemble donnent de faux « muet ».
- **Les tests se font en silence.** Playwright rend Chromium muet, pas Firefox : `playwright.config.ts` lui met le
  volume à zéro, sinon la pièce entend chaque bruitage. Pour mesurer la sortie de Windows, lancer le navigateur
  soi-même, sans ces deux réglages. L'écoute (`helpers/heard`) rend aussi muet le lecteur de Firefox : sans sortie
  audio, il annonce sinon une erreur en plein son, puis une fausse fin (`docs/etat-qa.md`).

## Feuille de style et DOMContentLoaded

**`DOMContentLoaded` n'attend pas la feuille de style sur une page sans script.** Et le module de la
guitare n'y change rien dans WebKit (mesuré le 26.12 ; Chromium et Firefox, eux, l'attendent alors).
Lire un style à `domcontentloaded` est donc une **course** avec le chargement de la
feuille externe. Mesuré le 08.10 : à `domcontentloaded` la prod servait 1 feuille et 7
règles (`animationName: none`), à `load` 2 feuilles et 38 règles (`reveal-fade`). En local le
preview répond si vite que la course est toujours gagnée — la suite était donc verte en local
et en CI, et annonçait un défaut inexistant dès qu'on la pointait sur la prod. Les specs qui
lisent du style **ou qui cliquent** passent par `gotoStyled` (T28, T68) ; celles qui ne font que
lire du DOM gardent `domcontentloaded`. Même famille que le piège `astro preview` ci-dessous,
asymétrie inversée : **l'endroit où on lance la suite décidait du verdict.**
⚠️ **Sur Firefox, un clic peut même se perdre** : Playwright y clique sans attendre la feuille, et
si elle arrive pendant le clic, le lien se déplace (T68, mesures dans `tests/README.md`).

## astro preview

**`astro preview` se démonise quand il détecte un agent** (lu dans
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

## Variables vides dans GitHub Actions

**GitHub Actions pose une entrée non renseignée à CHAÎNE VIDE, pas à `undefined`.** Un
`process.env.X ?? défaut` ne retombe donc pas sur le défaut en CI — utiliser `||`. Vu sur
`PW_BASE_URL`, qui serait devenu vide et aurait cassé toute navigation relative, en CI
seulement.

## Rapport Allure

**Rapport Allure** : seul `allure generate` lit `allurerc.mjs` (`allure awesome <dir>` ignore
`plugins.awesome.options` et sort un rapport multi-fichiers). Et le plugin `awesome` injecte un
traceur Google Analytics **en dur, sans opt-out** — `scripts/allure-report.mjs` le retire et
échoue s'il ne trouve rien à retirer. Ne pas revenir à un enchaînement par `&&` : un quality
gate en échec fait sortir `allure generate` en non-zéro, le `&&` court-circuite, et le traceur
reste dans le rapport qu'on va justement ouvrir.

## Branches protégées

**`main` est protégée depuis le 09.10** (décision de Jérémy, même configuration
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

L'environnement `github-pages` n'autorise que la **branche par défaut** → doit rester `main`.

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

**Dépôt `anomaly-sentinel` : `main` protégée depuis le 22.09** (PR obligatoire, check
`Quality gate` requis, administrateurs compris). Plus aucun push direct, même pour Jérémy :
toute modification passe par une PR, et `gh pr merge` échoue tant que la CI n'est pas
verte. C'est voulu, ne pas désactiver la protection pour aller plus vite.
