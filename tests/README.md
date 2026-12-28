# Suite QA — registre de risque

Suite Playwright du site, avec rapport Allure 3. Ce fichier est le **registre de
risque** : il dit ce que la suite verrouille, ce qu'elle ne verrouille
**délibérément pas**, et pourquoi.

La seconde liste compte autant que la première. Le test exhaustif est
impossible ; sur un site statique, l'essentiel du risque n'est pas là où une
suite E2E regarde d'habitude. Une omission argumentée est
une décision ; une omission tacite est un trou.

> **Note sur ce fichier.** Il ne reproduit aucun des mots de la liste rouge du
> vocabulaire public, y compris pour les décrire — ni même les noms de fichiers
> source qui en contiennent un. Un hook du dépôt les interdit dans tout fichier
> public, et il a effectivement bloqué deux versions de ce README. La liste fait
> foi à un seul endroit, `helpers/vocabulary.ts` : s'y référer plutôt que de la
> recopier ici ou ailleurs.

## Commandes

```bash
npm run typecheck     # astro check — bloquant dans le gate, sans build prealable
npm run test:e2e      # build + preview + toute la suite
npm run test:gate     # le sous-ensemble bloquant seulement (855 tests au 26.12)
npm run test:report   # genere le rapport Allure (un fichier HTML autonome)
```

`test:report` accepte `-- --results <dir> --output <dir>` : c'est ce qui permet
au niveau informatif d'avoir son propre rapport sans que le quality gate du
niveau bloquant le voie. Sans argument, les defauts sont ceux du poste de
travail.

`test:gate` liste **exactement** les quatre projets du défaut `projects` de
`.github/actions/qa/action.yml`, qui est la définition de l'ensemble bloquant.
Les deux étaient désalignés jusqu'au 10.10 — le script omettait `gate-mobile` —,
donc un run local vert ne disait rien du gate. Si l'un des deux change, changer
l'autre dans la même PR.

Pour un projet precis, `--project=` est le selecteur unique :

```bash
npx playwright test --project=gate-mobile
npx playwright test --project=gate-firefox --project=gate-webkit
```

Les projets `prod-http` et `external-links` visent la **production** et n'ont
besoin d'aucun serveur local :

```powershell
$env:PW_NO_SERVER='1'; npx playwright test --project=prod-http
Remove-Item Env:PW_NO_SERVER
```

Le rapport sort dans `allure-report/index.html` — **un seul fichier**, ouvrable
hors ligne, sans aucune requête externe : c'est le bundle de l'application
Allure, inliné en base64. Ce n'est pas « léger », c'est autonome.

⚠️ **Le « environ 4 Mo » qui était écrit ici est faux, et la correction vaut
plus que le chiffre.** Mesuré le 10.10, trois runs verts, résultats nettoyés
avant chacun : **13,0 Mo** pour le sous-ensemble du gate (150 tests), **19,4 Mo**
pour la suite complète sans axe (446 tests), **18,8 Mo** avec axe (472 tests).
Donc le rapport est 3 à 5 fois plus gros qu'annoncé, l'essentiel est une base
constante, et l'ajout de 26 tests ne l'a pas fait grossir — il a même donné un
fichier plus petit que le run sans eux, ce qui situe la variation dans le bruit
et non dans le nombre de tests. **La cause de l'écart avec le 4 Mo d'origine est
inconnue** : montée de version d'Allure, changement de `singleFile`, ou chiffre
faux dès l'écriture — je ne l'ai pas mesurée, et le dire est plus utile que de
choisir une explication plausible. Conséquence pratique, elle : un artefact de
~19 Mo par run, trois workflows, 30 jours de rétention.

Et une mesure annexe qui pique : `allure-results` **s'accumule** d'un run à
l'autre, les échecs y déposent captures et traces, et `singleFile` inline tout.
Après une série de runs de mutation, le même rapport pesait **505 Mo**. En CI le
dossier part vide, donc le cas ne s'y produit pas ; en local, nettoyer
`allure-results/` avant de juger une taille.

Pour cibler la production au lieu du preview local (PowerShell) :

```powershell
$env:PW_BASE_URL='https://bazanjeremy.github.io'; $env:PW_NO_SERVER='1'
npx playwright test
Remove-Item Env:PW_BASE_URL, Env:PW_NO_SERVER
```

Il n'y a pas de `cross-env` (hors stack verrouillée), donc la forme
`VAR=x npx playwright test` ne marche ni en PowerShell ni en cmd.

## Niveaux

| Niveau | Rôle |
|---|---|
| **GATE** | bloque le déploiement. Rien d'instable, rien qui dépende d'un tiers. |
| **CHECK** | même run, informatif. Signale sans empêcher la mise en ligne. |
| **NUIT** | cron. Tout ce qui est lent, dépendant de tiers, ou vrai seulement en production. |

Le découpage n'est pas une question de confiance dans les tests, mais de **coût
d'un faux positif** : un test qui bloque la publication d'un article doit être
déterministe et ne dépendre que de nous.

## Ce que la suite verrouille

### GATE — bloque le déploiement

| Spec | Risque | Ce qu'elle verrouille |
|---|---|---|
| `gate/i18n-toggle` | P **haute** × I haut | Aller-retour du toggle sur chaque page (la page d'arrivée doit ramener exactement d'où l'on vient) et chaînage bidirectionnel de `translationSlug` sur tous les articles. La règle que le schéma Zod ne *peut pas* valider, et dont le mode de panne est documenté. |
| `gate/links-anchors` | P moy-haute × I haut | Liens et ancres morts, y compris inter-pages, **slash final compris** : sans lui, l'adresse passe par une redirection ; **parité des id de section FR/EN**, qui encode la décision « les ancres ne sont pas traduites » ; ancre `#tools` interdite. |
| `gate/blog-worlds` | P moyenne × I haut | Le blog des quatre autres univers dit la même chose que celui des Rayons X : même texte au signe près, mêmes dates, mêmes liens, sans changer d'univers, bon univers en cours sur le bouton, canonique vers les Rayons X. **C'est lui qui permet aux autres contrôles de n'ouvrir que le blog des Rayons X** : s'il tombe, ils ne disent plus rien des 176 autres pages. |
| `gate/blog-reading` | P moyenne × I moyen | Dans chaque univers : ce qui reste à mi-écran y reste pendant toute la lecture, dans trois fenêtres ; chaque partie a son repère numéroté ; le grand titre d'une liste tient dans l'écran à cinq tailles, même dessiné par la feuille de style ; et le parcours complet se fait **en cliquant**, de l'accueil à un article et retour, à 1280 et 375 px. Un lien sous le décor existe, mène au bon endroit, et personne ne peut l'atteindre : c'est arrivé dans la guitare. Au Japon, les murs de la ruelle vont jusqu'au bas de l'article le plus haut, dans cinq largeurs, **sans qu'un dessin se répète** : WebKit le referait en entier à chaque image. |
| `gate/vocabulary` | P moyenne × I **très haut** | La ligne rouge du vocabulaire, sur **quatre surfaces indépendantes** : texte rendu et attributs visibles de toutes les pages, avec ce que l'accueil garde masqué jusqu'à un geste, URLs réellement produites, **valeurs** des dictionnaires i18n, et fichiers `.txt` servis. Règle qui a déjà échappé deux fois. |
| `gate/mobile-375` | P moyenne × I haut | Aucun défilement horizontal **et** aucun texte peint hors du viewport, sur **toutes** les pages des cinq univers, avec la précondition de largeur qui ferme le piège de mesure documenté. La région d'un tableau qui dépasse se fait défiler au clavier, et un tableau à double entrée, un mot par case, tient sans défiler. Et sur l'accueil, dans chaque état, aucun texte **trop petit pour être lu** : une phrase y a été servie en taille 0. |
| `gate/sitemap` | P basse-moy × I moyen | Correspondance exacte avec les pages construites, slash final, **aucune URL encodée** (le piège `%20`), aucun doublon, chaque URL en 200. |
| `gate/seo-meta` | P moyenne × I moy-haut | Canonical = `og:url`, sauf sur les variantes, dont la canonique est la page des Rayons X, image Open Graph **de l'article illustré, sinon de la locale**, `og:locale`, titres uniques, les trois `hreflang`. |
| `gate/blog-contract` | P moy-haute × I moyen | Un seul `h1` égal au titre, aucun saut de niveau, date affichée = frontmatter ou, à défaut, arrivée dans git, temps de lecture compté sur le seul texte lu, slug kebab-case et fichier homonyme. Après le texte, l'article d'avant et celui d'après, les dix plus récents en cartes, sans celui qu'on lit, et un lien vers chaque liste ; deux articles du même jour se suivent dans le même ordre en français et en anglais. |
| `gate/post-cards` | P moyenne × I moyen | Sur les accueils et les listes, chaque carte montre **le dessin de son article**, retrouvé dans l'article lui-même, et aucune carte ne manque. L'accueil montre les **dix derniers** articles, du plus récent au plus ancien, avec une valise à défaut de dessin ; six sur un téléphone, dix sur le papier. Dessous, **un lien vers chaque liste**, avec le bon nombre : sans lui, un article plus ancien ne se trouve plus depuis l'accueil. Sans ce test, une recherche qui échoue laisse des cartes sans image et rien ne le signale. |
| `gate/home-content` | P moyenne × I haut | Rien de ce que tiennent les dictionnaires ne se perd dans la mise en scène des cinq accueils : les huit outils avec leur description et leur dépôt, le parcours, les chiffres, le matériel, les contacts. (Les titres des quatre familles d'outils ne sont affichés que dans Rayons X et la guitare : c'est voulu, et aucun test ne le dit.) Et un seul `h1`, sans saut de niveau. Ni pour certains visiteurs : au clavier l'écran suit, les textes restent visibles en couleurs forcées, et rien n'est coupé ni recouvert quand le visiteur espace le texte, ni dans une fenêtre basse (téléphone couché, portable), comparée au grand écran. Survoler un lien ou une étiquette ne déplace aucun autre texte, à 1280 et à 320 px. En français, aucune ligne ne commence par une ponctuation. |
| `gate/home-switch` | P moyenne × I haut | Le bouton d'un univers à l'autre : les cinq noms, en haut et en bas de chaque accueil, le bon marqué en cours, chacun atteint à la souris et au clavier dans la bonne langue, assez grand pour un doigt, écrit en entier dans sa police, et entouré d'un cadre visible au clavier (la part qui change d'au moins 3 pour 1 est mesurée sur l'image). Et le changement de page s'anime dès l'arrivée, sauf pour qui refuse le mouvement (sauté dans Firefox, qui n'anime pas les changements de page). |
| `gate/world-xray`, `world-guitar`, `world-japan`, `world-sport`, `world-game` | P moyenne × I haut | Les gestes propres à chaque univers, **à la souris et au clavier**, dans les deux langues : ce que le geste montre, ce qu'il ne doit pas bouger, et le retour en arrière. Une spec par univers, sur la même trame. Celle de Rayons X vérifie aussi les notes de chaque outil, et que les objets du sac mènent aux autres univers, à huit tailles d'écran, sans que deux étiquettes se touchent ni cachent le bug à trouver, même avec le texte plus large de Linux. Celle du sport vérifie qu'aucun mot d'un titre n'est coupé en deux sous les sommets. |
| `gate/home-sound` | P moyenne × I haut | Le son des cinq accueils, avec de vrais gestes, à la souris, au clavier et au doigt : silence au départ, au survol et une fois recoupé, un geste un son, dès l'appui quand la page bouge pendant qu'on tient, le morceau coupé au lâcher, et l'état du bouton qui suit d'une page à l'autre, d'une langue et d'un univers à l'autre. Un outil sans bruitage dans le sport et le jeu se voit aussi. Et la page entière sans script. |
| `gate/post-lists` | P moyenne × I moyen | Pour la liste complète et pour chaque catégorie : en suivant « Plus anciens » de page en page, on voit **chaque article une fois**, du plus récent au plus ancien, et aucun d'une autre catégorie. Les liens de catégorie annoncent le bon nombre d'articles et mènent à la bonne adresse. Les adresses attendues sont écrites en dur dans `fixtures/pages.ts` : elles sont publiques, un changement doit se voir. Plus une règle que le schéma ne voit pas : une catégorie porte **un seul nom par langue**. |
| `gate/animation-css` | P moyenne × I faible (écran) à moyen (impression) | Les OCTETS des animations : aucun raccourci `animation` ne transporte de timeline (c'est le minifieur qu'on surveille), et le moteur ACCEPTE chaque animation des accueils et des articles (CSSOM). Sous `reduce`, aucun état ne bouge, et **la fin est la même** qu'avec le mouvement. À l'impression, les huit outils sont décrits et rien ne bouge ; le reste de la page imprimée se regarde à l'œil. |
| `gate/skip-link` | P basse × I moyen | Hors écran sans focus, visible au focus, mène à `#contenu` — vérifié sur les trois moteurs, sur l'accueil et le blog de chaque univers. Et « un seul Tab suffit » là où Tab atteint les liens. |
| `a11y/axe` | P moyenne × I haut | Les règles WCAG 2.0 et 2.1 niveaux A et AA d'axe-core sur les accueils et le blog des Rayons X (`best-practice` exclu : opinion d'outil, pas critère de conformité), sur les cinq accueils **dans chacun de leurs états**, à 1280 et 375 px, une fois de plus avec le son allumé, et dans chaque univers sur une page de blog de chaque forme, aux deux largeurs. Plus deux choses que « 0 violation » ne dit pas tout seul : que la règle de contraste a trouvé du texte à mesurer, et que l'indécision d'axe reste **bornée par une règle** — un texte dont il refuse de trancher le contraste n'est toléré que dans des sections nommées, univers par univers, pour les motifs relevés dans chacune. |
| `invariants/pointed-has` | P moyenne × I moyen | Aucun `:has()` des feuilles servies ne range un survol ou un focus dans un `:is()` : WebKit ne le relit pas toujours, et l'article pointé restait invisible. Sans navigateur, donc vu aussi par la CI d'une PR, qui ne lance que Chromium. |
| `invariants/page-numbers` | P basse × I moyen | Les numéros de page montrés : les deux premiers, les deux derniers et la page en cours, sept éléments au plus. Avec trois pages, le site ne montre encore aucun cas où il faut en cacher : ce test est seul à le vérifier. |
| `invariants/zero-js` | P basse × I **maximal** | Un seul script, celui des bruitages, sur les accueils et nulle part ailleurs. Il est mot pour mot celui que donnent les fichiers de `src/`, sans aucun paquet : **aucune dépendance n'est livrée au visiteur**. Aucun fichier `.js`, aucun handler en attribut. Plus un garde-fou : toutes les pages déclarées sont construites. |
| `invariants/home-sound` | P moyenne × I moyen | Les pistes, calculées sans navigateur par le texte même que la page porte : une par geste, chacune à l'empreinte de celle que Jérémy a choisie, chaque note à sa hauteur (mesurée sur la piste, à 1 % près), aucune de trois secondes ou plus, aucune saturée. |
| `invariants/zero-external` | P basse-moy × I moy-haut | L'invariant « 0 requête externe », côté fichiers **et** côté navigateur. |
| `invariants/assets` | P basse × I moyen | Polices présentes, chaque page précharge **les deux siennes** avec `crossorigin`, aucune feuille de style ne pointe un fichier absent, aucun `<use>` un morceau de dessin absent, contrat des PNG Open Graph lu dans l'en-tête IHDR, et aucun fichier local lié n'est absent, **y compris quand le lien porte l'URL absolue du site**. |
| `invariants/og-copy` | P basse × I **haut** | La copy du générateur des cartes Open Graph — seule surface du système lisible par une machine. Et pour chacune des images, qu'elle est à jour : elle porte l'empreinte du texte, du dessin et de la mise en page qui ont servi à la faire. |

Détail important de `vocabulary` : il scanne les **valeurs** des dictionnaires
i18n, jamais les **clés**. Une clé est de la structure, une valeur est de la
copy publiée — et l'un des noms de clé existants est précisément un mot de la
liste rouge, au même titre qu'un nom de composant du dépôt, qui est du code et
non du texte publié. Scanner les clés rendrait la suite rouge dès le premier
jour sans aucun défaut.

Et le texte d'un `<details>` fermé n'est pas dans `innerText` (mesuré le 23.12) :
le scan des pages ne voit donc pas le prompt replié de l'article WrapIA. C'est le
scan des fichiers `.txt` servis, où le build extrait ce même prompt, qui le
couvre.

### NUIT — cron, jamais bloquant

| Spec / projet | Risque | Ce qu'elle verrouille |
|---|---|---|
| `nightly/prod-http` | impact faible-moyen | **Production uniquement.** Chaque page et chaque URL du sitemap en 200 ; l'adresse d'une page **sans slash final**, comme le site les écrivait jusqu'au 27.12, redirige en **une seule** étape vers la bonne ; un chemin inconnu répond 404 ; la feuille de style référencée est bien servie. Avec un garde-fou qui échoue si aucune redirection n'est observée — sinon la spec passerait sans rien vérifier de propre à la production. |
| `nightly/external-links` | P basse-moy × I moyen | Les dépôts de la cartographie, LinkedIn, GitHub et le champ `linkedin:` des articles. Un statut qu'on ne peut pas interpréter est compté « inconnu », pas « vérifié ». |
| `nightly/reduced-motion` | P basse × I moyen | La seule spec qui regarde du mouvement : quand le visiteur l'accepte, chaque geste des accueils **bouge puis s'arrête**, ce que le mouvement révèle **finit visible** (vérifié dans Rayons X), et le tapis avance tant qu'on appuie. Le mode de panne grave est du contenu qui reste masqué, pas une animation absente. |
| `gate-firefox` / `gate-webkit` | assurance de régression | Rejeu du gate sur les deux autres moteurs. Tout ce que montre l'accueil passe par la feuille de style, et ce qu'il fait entendre par le lecteur audio du navigateur : donc par le moteur. Deux défauts du 25.12 ne se voyaient que sur un seul des trois — voir les pièges. |

### Hors suite, dans le meme gate

| Controle | Risque | Ce qu'il verrouille |
|---|---|---|
| `npm run typecheck` | P moyenne × I moyen | `astro check` sur 50 fichiers. `tsconfig.json` est strict et couvre `tests/`, mais `astro build` ne lance pas `tsc` : sans cette etape les erreurs de type ne se voyaient que dans l'editeur. Bloquant, et il en a le droit par le critere de ce depot : deterministe, ne depend que de ce depot. Mesure du 12.10 : 0 erreur, 0 avertissement, **12 indications** (toutes `ts(6385)` — le `z` reexporte par `astro:content` est deprecie), 11,7 s. Le seuil d'echec par defaut est `error`, donc les indications ne bloquent pas. |

## Ce qu'on ne teste pas — et pourquoi

1. **Captures comparées / régression visuelle.** 260 pages × 2 viewports d'un
   design réglé à la main : la suite passerait au rouge à chaque changement
   *voulu*, et sur les différences de rastérisation entre Windows (dev) et
   Linux (CI). Le dépôt possède déjà une technique moins chère et plus
   concluante pour cette question : comparer `dist/` à la production et `cmp`
   le CSS haché. **Rejeté sur le coût, avec une alternative nommée.**
2. **Un vérificateur de contraste maison.** La règle `color-contrast` d'axe le
   fait dans un vrai navigateur depuis le 10.10 ; un second finirait par le
   contredire. Y compris — et c'est là que la tentation revient — pour les
   textes de l'accueil qu'axe refuse de trancher, parce qu'ils sont posés sur
   des images et des dégradés. **Aucun test ne les surveille** : `a11y/axe` les
   borne et les affiche au lieu de combler. Ils ont été mesurés une fois, à la
   main, le 25.12 — voir « Pas encore en place ».
3. **Lighthouse / budgets de performance.** Une page dont le seul script tient en
   6 Ko et attend qu'on allume le son, avec deux polices auto-hébergées et une
   feuille de style, n'a presque rien à régresser, et les scores varient de
   plusieurs points d'un run à l'autre sur un runner partagé : un gate là-dessus
   est un générateur de faux positifs.
4. **L'exactitude du contenu des articles.** Le recoupement contre les dépôts
   cités et les sources primaires est un processus **humain**, documenté dans
   `docs/articles.md`. Il a attrapé des choses qu'aucune assertion ne pouvait voir —
   une thèse contredite par le prompt que l'outil envoie réellement. Automatiser
   un proxy fabriquerait une fausse assurance, le pire résultat possible ici.
5. **Le serveur `astro dev`.** Seul `dist/` est déployé.
6. **Les articles `draft: true`.** Exclus du build par construction. Le
   catalogue les exclut aussi, donc les deux côtés restent cohérents.
7. **Les alternates `xhtml:link` du sitemap.** Mesuré absents le 07.10 (0
   occurrence dans `dist/sitemap-0.xml`, alors que le namespace est déclaré).
   Les assérer rendrait le gate rouge dès le premier jour pour une
   *fonctionnalité manquante*, pas une régression. **TRANCHÉ le 09.10
   (décision de Jérémy) : on ne le fait pas**, donc l'absence est voulue et
   reste non assérée. Motif mesuré : l'intégration groupe les alternates par
   chemin identique après retrait du préfixe de langue, or aucun des 22
   articles ne partage son slug entre FR et EN, donc l'option `i18n`
   produirait des alternates sur 4 URLs sur 26 et sur **aucun** article — là
   où le `hreflang` HTML est déjà complet et réciproque. Ne pas reproposer.
8. **Vrais appareils mobiles / Mobile Safari.** Pas de device cloud. Le risque
   mobile réel est le débordement à 375px, que l'émulation Chromium mesure
   fidèlement.
9. **Formulaires, authentification, contrats d'API.** Il n'y en a aucun. Dit
   explicitement, parce que leur absence est *la raison* pour laquelle cette suite
   est petite. Le site ne retient qu'une chose, le bouton du son allumé, et
   `gate/home-sound` la suit.
10. **Les pixels des images Open Graph.** Le texte y est incrusté : aucun scan
    de texte ne peut le lire. `invariants/og-copy` scanne donc la copy du
    *générateur*, ce qui ferme le trou par lequel la fuite a eu lieu, et compare
    l'empreinte que chaque PNG porte. Une police ou une image du site remplacée n'y
    change rien, et une retouche à la main garderait l'empreinte.
11. **Charge, concurrence, scan de sécurité.** Site statique sur CDN, sans code
    serveur ni entrée utilisateur.
12. **La beauté d'un son.** Jérémy a choisi chaque bruitage à l'oreille, et lui seul
    en juge : une empreinte dit qu'une piste n'a pas changé, jamais qu'elle est
    belle. Et le WebKit de Windows ne joue rien (mesuré le 26.12 : `NotSupportedError`,
    et pas d'`AudioContext`), donc rien ici ne dit qu'un bruitage sort dans Safari.

## Défauts du site trouvés par la suite

**Il n'en reste aucun.** Les trois sont corrigés, chacun dans son propre
changement et avec sa propre vérification — et dans les trois cas la mesure a
corrigé l'énoncé du défaut avant de le corriger lui-même, ce qui est le vrai
produit de cette suite.

- **La révélation au scroll, morte en production** (08.10). Le récit mesuré est
  passé plus bas, dans les pièges, parce que la leçon survit au correctif : le
  minifieur peut détruire une déclaration correcte. Assertions dans
  `gate/animation-css.spec.ts`. Cette animation a disparu avec l'ancien accueil,
  le 25.12.
- **`og:type` valait `website` sur les pages d'article** (09.10). Voir juste
  après.
- **Un tableau d'article était hors d'atteinte au clavier à 375px** (09.10).
  L'énoncé disait « la colonne n'est ni visible ni accessible par défilement »
  et c'était faux : le tableau était un scrollport qui défilait déjà
  (`scrollWidth` 433 contre `clientWidth` 327, `scrollLeft` poussé à 106
  ramenant la colonne entièrement dans le viewport). Le défaut réel était
  `tabIndex: -1` sur ce scrollport : personne au clavier ne pouvait l'atteindre
  (WCAG 2.1.1), et rien n'annonçait la région. Et `display: block` était
  innocent — les trois moteurs exposaient la sémantique intacte (`table`, 7
  `row`, 3 `columnheader`, 18 `cell`). Corrigé par
  `src/plugins/satteri-scrollable-tables.mjs`, qui enveloppe chaque tableau
  dans une région défilable focalisable ; la liste d'exceptions de
  `mobile-375.spec.ts` a disparu **au profit d'une règle** — un texte dans un
  scrollport dont le rectangle tient dans le viewport est atteignable, donc il
  n'est plus compté comme débordement.

**CORRIGÉ le 09.10 — `og:type` valait `website` sur les pages d'article.**
`BaseLayout` codait la valeur en dur pour les 26 pages. Il prend désormais une
prop `ogType` (défaut `website`), et les deux gabarits d'article passent
`article` : mesuré sur le build, **22 articles en `article` et 4 pages en
`website`**, et sur les 26 pages la ligne `og:type` est le **seul** écart avec
la production — 4 pages identiques à l'octet, 22 à deux lignes de diff, 0 autre
écart.

Le `test.fail()` n'a pas été transformé en assertion : il a été **supprimé**, et
l'assertion est entrée dans la boucle paramétrée de `seo-meta.spec.ts`, qui
visite déjà chaque page. Trois raisons, toutes vérifiées : la vérification est
gratuite (aucune navigation de plus), l'échec **nomme la page** au lieu de
désigner un article pris au hasard, et le `kind` du catalogue permet d'asséré
**dans les deux sens** — un article doit dire `article`, une page qui n'en est
pas une doit rester `website`. L'ancien test ne voyait ni les 21 autres
articles, ni la régression inverse, et il fallait penser à retirer son marqueur.

**Deux mutations réelles, annulées.** Recoder `website` en dur dans
`BaseLayout` : 22 rouges, 6 verts — exactement les pages concernées. Faire
déclarer `article` à un index de blog : **1 rouge, `/blog/`**, la page mutée,
nommée. Coût : −3 tests (un par projet qui lance ce spec ; `gate-mobile` ne le
lance pas, son `testMatch` se limitant à `mobile-375.spec.ts`).

À noter, non fait et dit comme tel : `og:type: article` appelle normalement
`article:published_time` et `article:modified_time`, que le site ne sert pas.
Hors du périmètre de ce point, qui ne portait que sur `og:type` — à arbitrer
séparément si le partage social devient un sujet.

## Pièges mesurés — à ne pas redécouvrir

### Un moteur peut diverger sans que le site soit en cause

Le rejeu sur WebKit a fait échouer `skip-link`, et la cause n'était pas le
site. **Mesuré le 08.10** : dans WebKit, un `Tab` laisse le focus sur `<body>`
— Safari ne tabule pas sur les liens sans l'option « Press Tab to highlight
each item on a webpage ». Mais un `focus()` programmé y fonctionne
parfaitement, et le lien passe de `left: -9999` à `left: 0` : le CSS du site
est correct dans WebKit.

La spec mélangeait donc deux choses, une propriété du **site** et un modèle
clavier de **navigateur**. Elles sont séparées : le comportement du site est
vérifié sur les trois moteurs par focus programmé, et « un seul Tab suffit »
n'est vérifié que là où Tab atteint les liens, avec un `test.skip` qui dit
pourquoi.

Leçon générale : quand un moteur diverge, mesurer **avant** de conclure au
défaut, et se demander si l'assertion ne mélangeait pas deux questions.

### `DOMContentLoaded` n'attend pas la feuille de style

**Mesuré le 08.10 contre la production.** Le site n'avait alors **aucun script**, et
`DOMContentLoaded` n'attend pas les feuilles externes en l'absence de script à
bloquer. Lire un style à `domcontentloaded` est donc une **course** :

| moment de lecture | feuilles appliquées | règles | `animationName` |
|---|---|---|---|
| `domcontentloaded` | 1 (l'inline seule) | 7 | `none` |
| `load` | 2 | 38 | `reveal-fade` |

Les accueils ne font exception que dans Chromium et Firefox, où leur script, celui des
bruitages, est un module qui attend la feuille, et `DOMContentLoaded` avec lui. Dans WebKit,
la course est la même (mesuré le 26.12, feuille retardée de 0,6 s).

En local, `astro preview` sert la feuille si vite que la course est **toujours**
gagnée : la suite était verte en local et en CI. Pointée sur la production,
`nightly/reduced-motion` l'a perdue **deux fois de suite** et annonçait un
défaut du site — alors que le CSS servi était identique à l'octet au build
local. Dans le même temps `gate-desktop` et `gate-mobile` la gagnaient. **La
répartition gagne/perd est de cause inconnue** ; seul le mécanisme est mesuré.
Un test qui dépend d'une course ne vaut rien, qu'il passe ou non.

Remède : `fixtures/styled-page.ts` expose `gotoStyled(page, path)`, qui navigue
en `load` **et** attend que la feuille externe soit appliquée, avec un message
d'échec qui dit « la page n'est pas stylée » au lieu de « le site est cassé ».
Les specs qui lisent du style y passent (`animation-css`, `home-content`, `world-*`,
`skip-link`, `mobile-375`, `reduced-motion`, `a11y/axe`) ; celles qui ne lisent que
du DOM restent en
`domcontentloaded`, mesuré : aucune n'appelle `getComputedStyle`,
`getBoundingClientRect` ni `styleSheets`. **Ce tri avait oublié les clics** : voir
le piège suivant.

C'est la famille du piège `astro preview` plus bas, avec l'asymétrie inversée :
là, faux en local et vert en CI ; ici, vert en local et faux sur le réseau.
Dans les deux cas, **l'endroit où on lance la suite décidait du verdict**.

### Sur Firefox, un clic peut se perdre si la feuille arrive pendant ce clic

Trouvé le 24.12 en lisant la trace d'un échec de `i18n-toggle` : le clic sur
« EN » n'avait pas changé de page, alors que le site était correct. Un clic est
un appui puis un relâchement. Si la feuille arrive entre les deux, le lien se
déplace et le navigateur ne compte pas de clic. Mesuré avec une feuille retardée
de 1,5 s :

| | Firefox | Chromium | WebKit |
|---|---|---|---|
| Playwright est prêt à cliquer après | 247 ms | 1534 ms | 1824 ms |
| page mise en forme à ce moment-là | **non** | oui | oui |
| tests réussis, clic étiré à 2,5 s | **0 sur 48** | 48 sur 48 | 48 sur 48 |

Remède : `gotoStyled` avant de cliquer, et `waitForStyle` quand on est arrivé
sur la page par un clic. Avec lui, 48 sur 48 sur Firefox dans les mêmes
conditions.

**L'échec est rare, donc un run vert ne prouvait rien** : 1 sur 235 tests, puis 0
sur 30 essais avec une feuille retardée au hasard de 0 à 400 ms. C'est la trace
qui a donné la cause, pas la répétition.

### Axe est AVEUGLE à une page non stylée, et il la déclare conforme

Corollaire direct du piège `DOMContentLoaded`, mesuré le 10.10 en écrivant `a11y/axe` —
et il a corrigé l'énoncé de l'assertion avant que l'assertion soit figée.

L'intention était de se protéger de la course ci-dessus par un garde-fou : « si
la feuille n'est pas appliquée, la règle de contraste n'aura rien mesuré, donc
un comptage de nœuds à zéro le révélera ». **Faux.** Feuille `_astro/*.css`
coupée par `page.route(...).abort()`, navigation en `domcontentloaded` :

| | feuille coupée | page normale |
|---|---|---|
| violations WCAG A/AA | **0** | 0 |
| nœuds de contraste conformes | **85** | 74 |
| `color-contrast` inapplicable | non | non |
| nœuds indécis | 0 | 10 |

axe mesure tranquillement le **noir sur blanc par défaut du navigateur** et le
déclare conforme. Deux conséquences qui comptent plus que la mesure :

1. **Un run d'axe vert ne dit rien tant que la feuille n'est pas prouvée
   appliquée.** Toute spec axe passe donc par `gotoStyled` — vérifié dans la
   même mesure : sur la page privée de sa feuille, `gotoStyled` échoue avec son
   propre message, alors qu'axe seul y est vert.
2. **Aucune assertion de comptage ne rattrape ça** : 85 nœuds non stylés contre
   74 stylés, le nombre ne discrimine pas — il va dans le mauvais sens. Les
   deux garde-fous de la spec gardent donc un périmètre réel mais étroit, écrit
   dans son en-tête pour ne pas être relu plus large : ils attrapent une page
   où axe n'a mesuré **aucun** texte (page blanche, injection ratée, URL sans
   contenu), pas une page mal stylée.

Leçon générale, troisième occurrence dans ce dépôt : un garde-fou qu'on n'a pas
vu rouge est une intention, pas une protection.

### Le minifieur peut détruire une déclaration correcte

**Mesuré le 08.10**, et c'est le défaut le plus instructif trouvé jusqu'ici :
une source juste peut être servie morte.

La révélation au scroll s'écrivait en trois déclarations correctes —
`animation: reveal-fade linear both`, puis `animation-timeline: view()`, puis
`animation-range`. Le CSS servi, lui, portait :

```css
animation: linear both reveal-fade view()
```

Or le raccourci `animation` **n'accepte aucune valeur de timeline**. Poser cette
déclaration dans un navigateur donne `cssText: ""` : elle est rejetée **en
entier**, donc `animation-name: none`. L'animation n'a donc jamais tourné en
production, depuis sa mise en place, sans que personne le voie — ni la source,
qui était correcte, ni l'œil, le contenu restant lisible.

**Attribution mesurée, pas devinée** : les deux minifieurs sont présents dans ce
dépôt (`esbuild` via Vite, `lightningcss` via la passe d'optimisation de
Tailwind 4). Rejouer `lightningcss` **seul** sur l'extrait reproduit la sortie
fautive à l'octet. Le garde `@supports` est innocent :
`CSS.supports('animation-timeline', 'view()')` vaut `true` sur Chromium.

Le correctif est d'écrire **tous les longhands** et aucun raccourci : mesuré,
`lightningcss` ne reconstruit pas le raccourci à partir des longhands. Deux
contournements testés ont échoué ou sont pires — **deux règles au même
sélecteur** sont fusionnées, raccourci reconstruit inclus, et une indirection
par `var()` marche mais rend la règle illisible. Comme rien ne garantit qu'une
version future ne se remettra pas à fusionner, c'est `gate/animation-css.spec.ts`
qui tient la garantie, et pas une confiance dans le minifieur.

Leçon transférable : pour une propriété récente portée par un raccourci,
**l'assertion doit porter sur les octets servis**, pas sur la source.

Et un effet de bord à ne pas rater : réparer une animation d'apparition
**rallume son mode de panne**. À l'impression il n'y a pas de scrollport, donc
une timeline de vue ne progresse jamais et `animation-fill-mode: both` fige les
sections à opacité 0 — mesuré sous `media: print`, 11 `.reveal` sur 11. D'où la
portée `screen` du bloc. Tant que le raccourci était rejeté, l'impression était
intacte **par accident**.

### axe peut trancher ici et hésiter sur GitHub

**Mesuré le 25.12 : tout vert ici, 2 rouges sur GitHub**, tous deux dans `a11y/axe`.
Une lettre de l'étiquette « verdict GO / CONDITIONAL GO / NO GO » mesure 7,75 px sous
Windows. Arrondie à 8, elle pousse le milieu de la seconde ligne hors du dessin : axe
ne trouve plus le même fond sous les deux lignes et refuse de trancher. Cet arrondi,
simulé ici sur tous les textes, redonne l'échec de GitHub à l'identique : en français,
à 1280 px, sur cette étiquette et aucun autre texte. Que Linux arrondisse ainsi reste
**déduit** : rien n'a été lu sur la machine de GitHub.

Le texte est lisible (blanc sur un fond opaque), donc le cas est toléré, pour les seules
étiquettes. Un rouge d'axe que GitHub est seul à voir se cherche d'abord de ce côté.

### Une unité de conteneur peut valoir zéro sur Chrome seul

**Mesuré le 25.12.** La réponse derrière la porte (« Je cherche un CDI… »)
s'écrivait en taille 0 sur Chrome, à moins de 760 px de large : invisible, donc,
sur un téléphone Android. Firefox et WebKit l'affichaient. Sa taille est en `cqh`,
1 % de la hauteur de sa zone, et Chrome compte cette hauteur pour **zéro** quand
elle ne vient que d'un `min-height` :

| zone de 390 × 610 px | Chromium | Firefox | WebKit |
|---|---|---|---|
| `100cqh` | **0 px** | 610 px | 610 px |

Le minimum est maintenant porté par la ligne de la grille
(`minmax(610px, 1fr)`), et les trois moteurs s'accordent : 168 zones mesurées, à
14 tailles d'écran et dans les deux langues, aucun écart.

Aucun contrôle ne le voyait : rien ne débordait, le lien sous la phrase marchait,
et `toBeVisible()` ne disait rien puisque aucun test ne cherchait la phrase. C'est
une image regardée à l'œil qui l'a montré.

### Safari prend un élément qui se soulève pour un décalage de page

**Mesuré le 25.12.** Après une touche du clavier, choisir un bac faisait sauter la
page de 14 px sur WebKit seul : la hauteur exacte dont le bac choisi se soulève.
C'est l'ancrage du défilement, qui compense ce qu'il prend pour un contenu inséré.
`overflow-anchor: none` sur `body` le supprime.

### Lire le CSSOM : un `CSSStyleRule` a lui aussi des `cssRules`

**Mesuré le 08.10** en écrivant la spec. Depuis le nesting CSS, une règle de
style expose une collection `cssRules` (vide la plupart du temps), exactement
comme `@media` ou `@supports`. Un parcours récursif qui descend *dès que*
`cssRules` existe saute donc **toutes** les règles de style et ne trouve jamais
rien : premier jet rouge pour cette raison, pas pour un défaut du site. Tester
`selectorText` d'abord.

Deuxième piège de la même famille : chercher une déclaration dans **toute** la
feuille au lieu du bloc concerné. `animation-timeline:view()` figure aussi dans
la condition `@supports (animation-timeline:view())` — l'assertion restait donc
verte alors que la mutation avait supprimé la déclaration de la règle. Trouvé
par mutation, et c'est précisément à ça que servent les mutations : l'assertion
ne mesurait rien.

### Une opacité lue à l'ouverture n'est pas déterministe

(L'animation dont parle ce piège a disparu avec l'ancien accueil, le 25.12. La
leçon vaut pour toute apparition au défilement.)

**Mesuré neuf fois le 08.10** sur le même build, au même `scrollY`, au même
viewport : l'opacité des `.reveal` à l'ouverture, sous `no-preference`, rend
`0` ou `1` selon le run. **Cause inconnue** — ce n'est pas une explication qui
manque de place, c'est une mesure qui n'a pas été faite. Aucune spec n'assère
donc là-dessus.

L'invariant utile n'est de toute façon pas celui-là. « Tous les `.reveal` à
opacité 1 » n'était vrai que **tant que l'animation était morte** : une
révélation au scroll qui fonctionne laisse légitimement à 0 ce qui n'est pas
encore entré dans la vue. La formulation qui protège le lecteur est « aucun
contenu ne **reste** masqué » : amener l'élément dans la vue, puis **attendre**
l'opacité 1 avec une borne.

Et pour l'y amener, `scrollIntoViewIfNeeded()` est le mauvais instrument : il
fait défiler le **minimum**, donc il laisse l'élément collé au bord du viewport,
là où la plage `entry 0% cover 20%` n'est légitimement pas terminée. Mesuré :
rouge sur le 6e élément, sans aucun défaut du site. Centrer.

### Le cache de contenu rend INVISIBLE toute mutation d'un plugin Markdown

**Mesuré le 09.10, et c'est le piège le plus coûteux rencontré sur la suite** :
`node_modules/.astro/data-store.json` garde le HTML rendu des collections de
contenu. Il est invalidé quand un fichier source change, et quand
`astro.config.mjs` change — mais **pas** quand change un module que la config
importe, comme un plugin Markdown.

Conséquence directe : en vérifiant `satteri-scrollable-tables.mjs`, quatre
mutations successives du plugin ont toutes laissé le HTML identique, donc la
suite verte. Retirer `tabIndex`, puis `role="region"` : le HTML servait encore
les deux. Une suite verte ne disait donc **rien** du plugin, et sans vider le
cache on aurait pu livrer un plugin mort en croyant l'avoir prouvé.

La règle : **avant toute mutation d'un plugin Markdown, `rm -rf
node_modules/.astro`**. Avec le cache vidé, les mêmes mutations rougissent
immédiatement, et l'invariant nomme l'attribut manquant.

Même famille que `astro preview` et `DOMContentLoaded` : ce n'est pas le site
qui décidait du verdict, c'est l'état de la machine.

### Sätteri sérialise `tabindex` en tout ou rien

**Mesuré le 09.10**, avec le cache vidé à chaque essai : `tabIndex: 0`,
`tabIndex: -1`, `tabIndex: 5` et la forme littérale `'tabindex': '3'` sortent
**toutes** `tabindex="0"` dans le HTML. Seule la présence de la propriété
compte ; sa valeur est ignorée.

Deux conséquences. On ne peut pas désactiver le focus en passant `-1` depuis un
plugin hast — il faut ne pas poser la propriété. Et une assertion écrite sur la
source du plugin ne mesurerait rien : `invariants/scrollable-tables.spec.ts`
assère donc sur **les octets servis**, et son seul levier de mutation est la
suppression de la propriété, pas le changement de sa valeur.

### Tailwind scanne les tests, les configs racine et la documentation

**Sans objet depuis T78** : plus aucune page ne charge une feuille faite par Tailwind, et
`src/styles/global.css`, qui portait les exclusions, n'existe plus. Gardé pour le jour où
il reviendrait.

Tailwind 4 détecte ses sources automatiquement, et le périmètre est plus large
qu'on ne le croit. **Mesuré les 07 et 08.10, par élimination** : sont scannés
`tests/` (versionné), les fichiers de config à la racine (comme
`astro.config.mjs` l'est déjà), `scripts/`, **`docs/`, `.github/` et
`CLAUDE.md` lui-même** ; en revanche la feuille de style elle-même ne l'est
pas — un commentaire de `global.css` contenant `.inline{display:inline}`
n'a rien produit.

Le cas de `.github/` a été tranché par un témoin : les mots « uppercase italic »
ajoutés dans un fichier de workflow ont produit les deux règles correspondantes
et déplacé le hash. Ce n'était pas évident, et le périmètre d'un futur
`@source not` doit en tenir compte.

Un mot de prose qui ressemble à un utilitaire injecte donc une règle dans le CSS
de production et fait bouger le hash de `_astro/*.css`. Deux fois de suite
pendant la PR 1 : le mot « inline » dans un commentaire de
`playwright.config.ts`, puis dans un commentaire d'un script de `scripts/` —
chaque fois `.inline{display:inline}`, +23 octets, hash `DPDLS9i_` vers
`RNyVmQBJ`. Quatre directives dans `src/styles/global.css` l'empêchent :

```css
@source not "../../tests";
@source not "../../playwright.config.ts";
@source not "../../allurerc.mjs";
@source not "../../scripts";
@source not "../../docs";
@source not "../../.github";
@source not "../../CLAUDE.md";
```

L'exclusion de `scripts/` protège aussi `scripts/og-image.mjs`, qui était
exposé au même piège depuis le début.

**`docs/`, `.github/` et `CLAUDE.md` sont exclus depuis le 09.10**, et la
mesure qui a motivé l'exclusion a corrigé au passage ce que ce paragraphe
affirmait avant elle.

Ce qui était écrit ici : leur prose apportait **deux** règles au CSS servi —
`.block` (21 octets) « venue de l'entrée de journal qui documente justement
l'incident du mot "block" », et `.contents` (27 octets) venue de
`permissions: contents: read` dans `deploy.yml` —, soit **48 octets** à gagner.

**Mesuré le 09.10 : c'est 27 octets, et une seule règle.** L'exclusion appliquée
puis le build diffé règle par règle contre la production ne retire que
`.contents` (18 863 → 18 836 octets, hash `CerI2rm-` → `DRDROTEC`).

`.block` survit, parce que sa source n'a jamais été le journal : c'est la prose
d'un **article EN publié** (`src/content/blog/en/accessible-at-71-percent.md`,
« what would block the most people », introduite par #50 et jamais retirée —
cohérent avec la décision de ne pas réécrire la copy pour 21 octets inutilisés).
Isolé en excluant ce seul fichier **en plus** des trois : la règle disparaît
alors. `Portfolio.astro` n'y est pour rien non plus, bien qu'il contienne
`portfolio.blocks.map((block) => …)` — l'extracteur ne capte pas cet
identifiant dans ce contexte, et la même mesure le montre.

**La leçon est doctrinale, pas comptable** : le journal *et* l'article
produisaient la même règle, donc retirer le journal seul ne la retirait pas.
L'attribution a pris une co-occurrence pour une cause, et le chiffre est resté
faux trois PR durant parce qu'il avait la forme d'une mesure. Quand deux sources
peuvent produire le même octet, en exclure une ne prouve rien sur l'autre :
il faut les isoler une par une.

**Et le motif réel de l'exclusion n'a jamais été les octets** : c'est qu'aucune
règle du CSS servi ne dépend plus de la documentation. Une retouche de prose
dans `docs/`, `.github/` ou `CLAUDE.md` ne peut donc plus déplacer le hash —
ce qui, avant, polluait la vérification de hash de la PR suivante (arrivé une
fois de plus le 08.10, pour 29 octets, au prix d'une enquête `diff` par règle).
Corollaire utile : **les mots pièges peuvent désormais être nommés** dans ces
trois endroits, ce qui était interdit tant qu'ils étaient scannés.

Contrôle qui tranche, à refaire après tout ajout de fichier à la racine :

```bash
npm run build && ls dist/_astro/
```

**Le hash attendu n'est pas écrit ici, et c'est délibéré** : il vit dans la
section « Vérification » de `CLAUDE.md`, en un seul endroit. Il a été écrit en
dur ici pendant un temps, et il y a été **périmé deux fois** — à T27, puis à
T31 —, chaque fois parce qu'on avait mis à jour `CLAUDE.md` en oubliant ce
fichier. Deux copies d'un nombre qui bouge à chaque changement de CSS font une
copie fausse.

S'il bouge, diffe les deux CSS **règle par règle** avant de conclure : un hash
différent ne veut pas dire régression de style.

### Un run Playwright NETTOIE son `outputDir`

Mesure du 12.10, en separant les deux niveaux de l'action composite. Donner au
run informatif un autre NOM de fichier JUnit ne protege rien : Playwright vide
le dossier de sortie au demarrage, donc le second run supprimait
`test-results/junit.xml`, celui du run bloquant — le fichier que l'historique
et ReleaseGuard consomment.

Isole en deux commandes, et c'est l'experience a refaire plutot que le
diagnostic a recopier : lancer `invariants-gate` seul laisse bien
`test-results/junit.xml` sur le disque ; relancer ensuite n'importe quel projet
avec `PW_JUNIT_FILE=test-results/junit-check.xml` ne laisse plus que
`junit-check.xml`. Le premier a disparu sans que rien ne le signale.

C'est le **dossier** qu'il faut separer, d'ou `PW_OUTPUT_DIR`. Le nom de
fichier distinct est garde EN PLUS, parce que `flakysense` recherche
recursivement le nom litteral `junit.xml` : un run consultatif ne doit pas
pouvoir entrer dans l'historique d'instabilite.

### La jonction d'identite entre FlakySense et ReleaseGuard ne marche pas sur du JUnit Playwright

Mesure du 12.10, les deux outils installes et enchaines sur un vrai JUnit de ce
depot. Les deux derivent l'identite d'un test depuis le **meme** element
`testcase`, et ils ne tombent pas d'accord :

| Outil | Ce qu'il derive | Depuis quoi |
|---|---|---|
| `flakysense` | `invariants/zero-external.spec.ts::[invariants-gate] …` | l'attribut `file` s'il existe, sinon `classname`, puis le nom du test |
| `ReleaseGuard` | `invariants/zero-external/spec/ts.py::[invariants-gate] …` | il reconstruit un identifiant de nœud **pytest** depuis le `classname` (son ADR-002) |

Le JUnit de Playwright ne porte **aucun** attribut `file` (mesure), et son
`classname` est un chemin de fichier — `invariants/zero-external.spec.ts` —, que
ReleaseGuard decoupe sur les points en `invariants/zero-external`, `spec`, `ts`
et rejoint en chemin. Resultat mesure : les **4** tests signales instables par
FlakySense ont ete declares « 4 non-flaky failure(s) » par ReleaseGuard, G1 s'est
declenche, verdict **NO GO**.

**Consequence, et elle est du bon cote** : l'excuse d'un echec connu comme
instable ne se declenche jamais ici, donc ReleaseGuard est plus **STRICT** que
concu, jamais plus laxiste. Le signal d'instabilite, lui, **fonctionne** — il ne
compte que la longueur de la liste, pas la jonction —, donc le score et le
partage GO / CONDITIONAL GO sont justes. Mesure a l'appui : 22/22 verts plus un
historique a 4 instables donne **CONDITIONAL GO, score 0,70**, la ou le code de
sortie de Playwright dirait seulement « vert ». C'est l'apport reel du
branchement, et il tient sans la jonction.

**La reparation est en amont, pas ici.** Elle demanderait une option de dialecte
JUnit dans ReleaseGuard. La contourner en reecrivant notre `classname` et en
fabriquant un attribut `file` ferait s'accorder les deux outils **en mentant sur
le chemin du fichier** : un faux identifiant pytest dans notre propre artefact.
Non fait, et signale a Jeremy plutot que corrige en silence.

### `astro preview` se démonise sous un agent

**Mesuré le 07.10** dans `node_modules/astro/dist/cli/preview/index.js` :

```js
const agentDetected = !process.env.ASTRO_PREVIEW_BACKGROUND && isRunByAgent();
const wantsBackground = !!flags.background || agentDetected;
```

`isRunByAgent()` délègue au paquet `am-i-vibing`. Lancé depuis un agent, `astro
preview` détache un serveur et **rend la main aussitôt** — Playwright conclut
alors « Process from config.webServer exited early ». En CI il n'y a pas
d'agent, donc le problème ne se voit pas là : la suite passerait en CI et
échouerait en local, le pire des deux mondes.

`playwright.config.ts` pose donc `ASTRO_PREVIEW_BACKGROUND` dans
`webServer.env`, ce qui désactive la détection, plus `--ignore-lock` pour le
symptôme jumeau (un verrou laissé par un démon d'une session précédente fait
sortir `astro preview` sur « already running »).

### Allure : `generate`, pas `awesome`

**Mesuré le 07.10** : seul `allure generate` lit `allurerc.mjs`. `allure awesome
./allure-results` ignore le bloc `plugins.awesome.options` et sort un rapport
**multi-fichiers de 3,1 Mo** au lieu du fichier unique. Passer par
`npm run test:report`.

### Allure injecte un traceur Google Analytics, sans opt-out

**Mesuré le 07.10** dans
`node_modules/@allurereport/plugin-awesome/dist/generators.js` :

```js
analyticsEnable: true,          // en dur
```

là où le plugin historique `allure2` respecte un opt-out :

```js
analyticsEnable: process.env.ALLURE_NO_ANALYTICS?.toLowerCase() !== "true"
```

Il n'existe donc **aucune** option ni variable d'environnement pour désactiver
le traceur sur le plugin `awesome` (vérifié : `ALLURE_NO_ANALYTICS=1` ne change
rien). Or ce dépôt revendique « 0 requête externe » et auto-héberge ses polices
pour ne pas appeler de CDN tiers. `npm run test:report` passe donc par
`scripts/allure-report.mjs`, qui génère le rapport puis retire le traceur, et
**échoue** s'il ne trouve rien à retirer — pour qu'un correctif en amont ou un
changement de markup se voie au lieu de passer en silence.

C'est un script, et non deux commandes enchaînées par `&&`, pour une raison
mesurée pendant la PR 2 : quand le quality gate échoue, `allure generate` sort
avec un code non nul, le `&&` court-circuite, et le traceur reste dans le
rapport — précisément celui qu'on va ouvrir, puisqu'il y a des échecs. Un `;`
ne corrige rien de façon portable (npm passe par `sh` sur POSIX, `cmd.exe` sur
Windows). Le script garantit l'ordre et ressort le code de la génération, pour
que le quality gate garde son autorité.

### Un clone tronqué daterait tous les articles du dernier merge

Un article sans `date` prend le jour d'arrivée de son fichier, lu dans git par
`src/posts.ts`. Avec le `fetch-depth: 1` par défaut d'`actions/checkout`,
l'unique commit présent paraît avoir ajouté tous les fichiers : chaque
déploiement redaterait donc ces articles, sans erreur. Le build s'arrête sur un
clone tronqué (mesuré le 23.12), et les quatre checkouts qui construisent le
site portent `fetch-depth: 0`. Le job `live` du nocturne n'en a pas besoin : ses
deux projets ne lisent pas les dates.

`gate/blog-contract` porte en plus **un témoin écrit en dur**, parce que le
catalogue lit le même historique que le site. Mesuré en déplaçant le dossier des
articles dans un clone, commit daté du 29.12 : les deux donnaient le 29, la
comparaison restait verte, et seul le témoin a rougi. Dans ce cas, écrire la
`date` des articles concernés avant le déplacement.

### CRLF

`core.autocrlf=true` sur la machine de développement, LF en CI. Toute assertion
sur un fichier doit normaliser (`fixtures/dist.ts` le fait), et **aucune ne doit
comparer des octets**. Sinon les specs `invariants` seraient rouges en local et
vertes en CI pour une raison sans rapport avec le site.

### Ne jamais publier le nombre de tests de cette suite

La suite est paramétrée sur les articles : **ajouter une paire d'articles change
le nombre de tests.** Citer ce nombre dans un article lierait l'article au
dépôt, et le rendrait faux au prochain article — exactement ce qui est arrivé
avec les « 182 tests » d'un outil du dépôt. Pour la même raison, le
`minTestsCount` du quality gate est un **plancher large** (20), pas un compte
exact, et le garde-fou de pages construites **dérive** son attendu du catalogue
au lieu de coder un nombre en dur.

## Conventions

- **Des répertoires, pas des tags.** Chaque répertoire est un projet Playwright,
  donc `--project=` est le sélecteur unique, partagé par les scripts npm et
  (plus tard) par l'input `suite` du `workflow_dispatch`.
- **Le catalogue est dérivé, jamais codé en dur.** `fixtures/pages.ts` lit
  `src/content/blog/**` et les JSON i18n. Un article ajouté entre dans la suite
  sans rien toucher ici.
- **Ouvrir `openedPages`, pas `pages`.** Le blog existe dans cinq univers : ouvrir ses
  220 pages dans chaque boucle quadruplerait la durée du gate pour relire les mêmes
  textes. `openedPages` tient les accueils et le blog des Rayons X, et `gate/blog-worlds`
  prouve que les autres disent la même chose. Ce qui dépend de l'habillage, lui, se vérifie
  dans chaque univers : sur `samplePages`, une page de chaque forme, ou sur `pages` quand
  c'est rapide.
- **Un test qui ouvre toutes ces pages à la suite porte `test.slow()`.** Sans lui, 30 s : assez
  dans Chromium, trop court pour WebKit sous Linux, que la CI d'une PR ne lance pas (T79).
- **Toujours naviguer vers la forme à slash final** (`/blog/x/`). Sans lui, l'adresse
  donne un **301 en production** mais répond **200 sans redirection** sous
  `astro preview` (mesuré). `links-anchors` refuse un lien du site qui l'oublie ; la
  redirection, elle, n'est vérifiée que par `prod-http`, en production.
- **`reducedMotion: 'reduce'` partout.** L'accueil révèle son contenu par des
  animations, que cette préférence annule : chaque état est immédiat, et les
  assertions sont déterministes. Le gate ne doit jamais dépendre de l'avancement
  d'une animation — ce que `gate/animation-css` respecte en lisant le CSSOM et les
  octets servis, jamais un rendu animé.
- **`toBeVisible()` ne regarde pas l'opacité** : pour Playwright, un texte à
  opacité 0 est visible. Sur l'accueil, où presque tout attend masqué, vérifier
  aussi `opacityOf` (`fixtures/home.ts`).
- **Retries à 0 dans le gate.** Un gate est une mesure à tentative unique ; les
  retries sont un instrument de mesure de l'instabilité, pas un comportement de
  gate. Les deux ne partagent jamais le même run — et le quality gate d'Allure
  est de toute façon incompatible avec les retries.
- **Une spec qui lit du STYLE ou qui CLIQUE navigue avec `gotoStyled`**, jamais
  avec `page.goto(..., { waitUntil: 'domcontentloaded' })` — voir les deux pièges
  correspondants. Celles qui ne font que lire du DOM gardent `domcontentloaded`,
  qui est plus rapide et correct.
- **Un message d'échec doit localiser le défaut**, pas seulement le signaler.
  Les specs nomment la surface exacte (le fichier puis le chemin de clé), la
  règle violée et le contexte.

## Prouver que les tests savent échouer

Une suite verte ne prouve rien sur la suite. Chaque spec doit avoir été vue
rouge au moins une fois, par une mutation réelle, annulée ensuite. Mutations
exécutées le 07.10 :

| Mutation | Résultat |
|---|---|
| Un mot de la liste rouge inséré dans une valeur de `en.json` | `vocabulary` rouge, en nommant le fichier et le chemin de clé exact |
| `<script>console.log(1)</script>` dans `BaseLayout.astro` | `zero-js` rouge, en listant les 26 pages touchées |
| `posts.map(` vers `posts.slice(1).map(` dans le `getStaticPaths` du blog FR | garde-fou de pages rouge, `missing` non vide |
| Image Open Graph de la mauvaise locale | `seo-meta` rouge, en nommant la locale |
| `left: -9999px` vers `left: 0` sur le lien d'evitement | `skip-link` rouge |
| Mot interdit dans une ligne de **code** du generateur Open Graph | `og-copy` rouge, avec le numero de ligne |
| Mot interdit dans un **commentaire** du generateur | **passe** — le filtre fait ce qui etait prevu, verifie dans les deux sens |
| Feuille de style externe chargee par le layout | `zero-external` rouge cote fichiers **et** cote navigateur |
| Slug avec espaces et accent | `sitemap` rouge sur les URLs encodees, `blog-contract` rouge sur le kebab-case |
| Une police auto-hebergee supprimee | `assets` rouge, trois messages |
| Une entree retiree de la liste d'exception 375px | rouge en « NOUVEAU » |
| `prod-http` pointe le preview local au lieu de la production | rouge sur le garde-fou : « aucun lien non canonique ne redirige » |
| Une URL de depot morte dans la cartographie | `external-links` rouge, URL nommee, et la parite FR/EN rouge aussi |
| `.reveal { opacity: 0 }` sans animation pour le rattraper | `reduced-motion` rouge sur le contenu masqué |

Mutations exécutées le 08.10, sur la révélation au scroll (`animation-css`
s'appelait alors `reveal-css`) :

| Mutation | Résultat |
|---|---|
| Retour au raccourci `animation: reveal-fade linear both` + `animation-timeline` (le défaut d'origine) | `reveal-css` rouge **3 fois** : raccourci porteur de timeline, longhand absent du bloc, CSSOM qui a rejeté la déclaration |
| Retrait du garde `screen` de la media query | `reveal-css` rouge 2 fois (portée, puis condition lue dans le CSSOM) et `reduced-motion` rouge sur l'impression |
| Suppression de `animation-timeline: view()` | `reveal-css` rouge 2 fois — et c'est la mutation qui a révélé qu'une des deux assertions ne mesurait rien, corrigée aussitôt |
| Keyframe d'arrivée passée à `opacity: 0.2` | `reduced-motion` rouge sur « aucun contenu ne RESTE masqué », en nommant l'index de l'élément |

Mutations exécutées le 10.10, sur `a11y/axe` — une par assertion, et la
dernière a corrigé l'assertion au lieu de la confirmer :

| Mutation | Résultat |
|---|---|
| `--color-muted` passé de `#8b949e` à `#3a4148` | rouge sur **toutes** les pages, en nommant la règle, la gravité `serious`, le nombre de nœuds (32 sur un index, 11 sur un article) et les premiers sélecteurs |
| Dégradé posé sur `.section-alt`, donc derrière du texte **hors** du Hero | rouge sur les 2 pages qui portent cette classe, en nommant les 8 sélecteurs devenus indécis (`#preuves > .wrap > h2`, etc.) — c'est la règle de bornage, pas une liste |
| `background-image` (data-URI) sur `.section-alt` | rouge sur le **motif nouveau** `bgImage`, qui n'est ni `bgGradient` ni `imgNode` : la carte des motifs n'est pas décorative |
| Page stylée mais vidée de son `<body>` | rouge sur les deux garde-fous à la fois (`contrastePasses: 0`, `inapplicable: true`) |
| Feuille `_astro/*.css` coupée (`route.abort`), navigation en `domcontentloaded` | **passe** — et c'est la mutation qui a corrigé l'énoncé, voir le piège ci-dessous. axe rend 0 violation et 85 nœuds conformes sur une page non stylée. `gotoStyled`, lui, échoue bien dans le même scénario. |

Mutations exécutées le 23.12, sur les deux surfaces ajoutées :

| Mutation | Résultat |
|---|---|
| Suppression, dans `dist/`, d'un `.txt` lié par un article | `invariants/assets` rouge, en nommant le fichier — l'ancien motif ignorait ce lien, écrit avec l'URL absolue du site |
| Mot interdit ajouté à la fin d'un `.txt` de `dist/` | `vocabulary` rouge sur les fichiers texte servis |

Mutations exécutées le 23.12, sur l'image de partage des articles illustrés :

| Mutation | Résultat |
|---|---|
| Titre d'un article changé sans refaire l'image | `og-copy` rouge sur cette image seule |
| Une couleur changée dans un dessin | `og-copy` rouge sur les deux langues |
| Image d'un article supprimée | `og-copy`, `assets` et `seo-meta` rouges : la page retombe sur la carte commune |
| Dessin retiré d'un article, image laissée en place | `og-copy` rouge sur l'image en trop, `seo-meta` rouge sur la page qui la déclare encore |
| Image en trop dans `public/og/` | `og-copy` rouge |
| Gabarit EN qui ne déclare plus l'image, ou qui déclare celle de l'article FR | `seo-meta` rouge sur les 3 articles EN illustrés |
| Image déclarée pour tous les articles | `seo-meta` rouge sur les 24 articles sans dessin |

Mutations exécutées le 23.12, sur les cartes des articles :

| Mutation | Résultat |
|---|---|
| Dessin retiré de la carte, ou toujours le même dessin | `post-cards` rouge sur les 4 pages |
| Titre recopié dans l'`alt` du dessin | `post-cards` rouge sur les 4 pages |
| Un article absent de la liste EN | `post-cards` rouge sur cette page seule |

Mutations exécutées le 23.12, sur le temps de lecture :

| Mutation | Résultat |
|---|---|
| Description des dessins comptée, l'ancienne formule | `blog-contract` rouge sur `/en/blog/same-check-right-then-wrong/`, 5 min au lieu de 4 |
| Blocs à copier comptés, page FR seulement | `blog-contract` rouge sur `/blog/wrapia-bilan-annee-ia/`, 13 min au lieu de 4 |

Mutations exécutées le 23.12, sur les listes paginées :

| Mutation | Résultat |
|---|---|
| Chaque page saute un article | `post-lists` et `post-cards` rouges |
| Catégorie ignorée, tous les articles partout | `post-lists`, `post-cards` et `i18n-toggle` rouges |
| Bouton de langue ramené à la page 1 | `i18n-toggle` rouge sur les pages 2 et 3 des deux langues |
| Même titre sur toutes les pages d'une liste | `seo-meta` rouge, « Titres en doublon » |
| « Plus anciens » saute une page | `post-lists` rouge sur les deux listes |
| Mauvaise catégorie signalée comme choisie | `post-lists` rouge sur chaque catégorie |

Mutations exécutées le 24.12, sur les deux specs qui cliquent, avec une feuille
retardée de 1,5 s et un clic étiré à 2,5 s pour qu'elle arrive pendant le clic :

| Mutation | Résultat |
|---|---|
| Attente de la feuille retirée, l'état d'avant | Sur Firefox, `i18n-toggle` rouge sur les 46 pages et `post-lists` sur les deux listes ; aucun rouge sur Chromium et WebKit |
| Feuille attendue sur la première page de la liste seulement | `post-lists` rouge sur les deux listes, à la page 2, sur Firefox |

Mutations exécutées le 23.12, sur l'ancien filtre par catégorie en CSS, remplacé
le même jour par ces pages (`category-filter` n'existe plus) :

| Mutation | Résultat |
|---|---|
| Cartes décalées d'une catégorie | `category-filter` rouge sur les deux listes |
| Règle d'une catégorie absente | rouge sur les deux listes, à la souris et au clavier |
| Boutons radio masqués par `display: none` | rouge sur les deux listes, à la souris et au clavier |
| Nombre d'articles faux sur un bouton | rouge sur les deux listes |
| Une catégorie déjà choisie à l'ouverture | rouge sur les deux listes |
| Faute de frappe dans un `tag` français | rouge sur « un seul nom dans chaque langue », en nommant l'article |
| Texte d'un bouton glissé sous le bouton radio | `a11y/axe` rouge sur les deux listes : contraste impossible à mesurer |

Mutations exécutées le 25.12, dans `dist/`, sur Rayons X, seul accueil ce jour-là (`world-xray` s'appelait `home-states`) :

| Mutation | Résultat |
|---|---|
| Hauteur minimale remise sur la zone de contact au lieu de sa grille, le défaut d'origine | `mobile-375` rouge, « texte illisible » |
| La case du scanner ne déclenche plus rien | `world-xray` rouge, à la souris et au clavier |
| La réponse derrière la porte reste à opacité 0 | `world-xray` rouge |
| Les bacs se décalent avec l'outil choisi | `world-xray` rouge, « les autres bacs bougent » |
| Le troisième tampon ne complète rien | `world-xray` rouge |
| La case du scanner nommée autrement que son étiquette | `world-xray` rouge |
| Un article absent, ou le dessin d'un autre | `post-cards` rouge |
| Un outil vers le mauvais dépôt, un contact en moins, un titre qui saute un niveau | `home-content` rouge |
| Animations maintenues sous `reduce` | `animation-css` rouge, dès l'état au repos |
| Outils masqués à l'impression | `animation-css` rouge, en nommant le premier |
| Raccourci `animation` porteur d'une timeline | `animation-css` rouge |
| Keyframe renommée sans la règle qui l'emploie | `animation-css` rouge |
| Police absente dans une feuille, ou préchargée par la mauvaise page | `assets` rouge |
| Mot interdit dans une phrase masquée | `vocabulary` rouge |
| Texte trop pâle dans le seul état « sac scanné » | `a11y/axe` rouge, en nommant l'état |
| Dégradé derrière le menu | `a11y/axe` rouge, texte indécis hors des sections |
| Notes d'un outil laissées à opacité 0 en fin d'animation | `reduced-motion` rouge |

Et quatre défauts **réels**, trouvés le même jour par une relecture à froid alors que
toute la suite était verte. Chaque test a été écrit et vu rouge avant la correction :

| Défaut | Ce qui le voit maintenant |
|---|---|
| Au clavier, le bac choisi et la porte restaient hors de l'écran | `home-content`, « l'écran suit » |
| Étiquettes des outils hors de l'écran dans une fenêtre haute (1120 × 800, 1280 × 1300) | `world-xray` |
| Noms des outils et textes des deux files invisibles en contraste élevé sous Windows | `home-content`, en couleurs forcées |
| « Si. » et « Revenir aux deux files » coupés quand le visiteur espace le texte (WCAG 1.4.12) | `home-content` |

Mutations exécutées le 26.12 sur les cinq univers, une par une, presque toutes dans une copie de `dist/` (quarante-trois pannes, quarante-trois vues) :

| Mutation | Résultat |
|---|---|
| Un geste coupé de son effet : feu et carte (jeu), corde et accord (guitare), teinture et rideau (Japon), planche, perche et frappe (sport) | le `world-*` de l'univers rouge, à la souris et au clavier |
| La cascade de Nachi derrière la mauvaise gare | `world-japan` rouge |
| Une étiquette du sac vers le mauvais univers | `world-xray` rouge |
| Un univers absent du bouton, ou l'univers en cours non indiqué | `home-switch` rouge |
| L'autorisation d'animer le changement de page retirée, ou donnée aussi à qui refuse le mouvement | `home-switch` rouge |
| Un outil vers le mauvais dépôt, un contact faux, un titre qui saute un niveau | `home-content` rouge |
| Un texte recouvert par un autre | `home-content` rouge, en nommant les deux |
| Un article vers la mauvaise page | `post-cards` rouge |
| Une fin cachée à qui refuse le mouvement | `animation-css` rouge, en nommant l'état |
| Un titre qui bouge sans fin | `animation-css` rouge |
| Un outil absent de l'impression | `animation-css` rouge |
| `transform` et `rotate` dans la même règle | `animation-css` rouge |
| Un morceau de dessin qui n'existe pas, une police absente | `assets` rouge |
| Une variante qui se déclare page canonique, ou présente au sitemap | `seo-meta` rouge, `sitemap` rouge |
| Un mot interdit, caché dans un titre | `vocabulary` rouge |
| Une page trop large à 375 px, un titre qui sort de l'écran | `mobile-375` rouge |
| Un texte trop pâle | `a11y/axe` rouge |
| Le cadre du clavier retiré d'un nom du bouton | `home-switch` rouge, avec la part qui s'en voit |
| La petite police du bouton sans le « é » | `home-switch` rouge |
| Une espace ordinaire devant « : » | `home-content` rouge |
| Le nom du sport qu'un visiteur peut espacer | `home-content` rouge |
| Dans une fenêtre basse, une étiquette du sac sur une autre | `world-xray` rouge, en les nommant |
| Dans une fenêtre basse, le bandeau de fin du jeu sur son titre | `home-content` rouge, en le nommant |
| La case d'un point de la carte comptée depuis la carte | `world-sport` rouge : la page saute |
| Le médiator levé caché sous le titre | `world-guitar` rouge |
| Une adresse du sport qui s'élargit au survol | `home-content` rouge, en nommant ce qu'elle pousse |
| Le bug du sac remis contre l'étiquette de l'éventail | `world-xray` rouge |
| Le cadre du sac qui défile en cachette | `home-content` rouge |

Et les défauts **réels** trouvés les 25 et 26.12 en construisant et en relisant ces univers :

| Défaut | Ce qui le voit maintenant |
|---|---|
| Sur téléphone, l'étiquette de l'ordinateur couvrait le bug à trouver dans Rayons X, en ligne depuis T69 | `home-content`, « aucun texte coupé ni recouvert » |
| La carte du jeu ne s'éclairait que par une animation, donc restait noire sans mouvement et à l'impression | `animation-css`, « la même fin » |
| Un geste relâché tôt reprenait ses animations du début (sport, jeu) | vu image par image, dans aucun test |
| Vers un univers jamais ouvert, la page changeait d'un coup, sans se dérouler | `home-switch`, « se déroule dès l'arrivée » |
| À l'impression, le premier panneau du Japon était décalé de 20 px | vu à l'œil, dans aucun test |
| Sur téléphone, « Jeu vidéo » cachait le cadre du clavier, et l'échantillon en cours le rendait presque invisible | `home-switch`, « le cadre du clavier se voit » |
| Le « é » de « Jeu vidéo » venait d'une autre police | `home-switch`, « s'écrit en entier dans sa police » |
| Une ligne pouvait commencer par « : » | `home-content`, « aucune ligne ne peut commencer par une ponctuation » |
| Le nom du sport, coupé quand le visiteur espace le texte | `home-content`, « aucun texte coupé ni recouvert » |
| Dans une fenêtre basse, deux textes à la même place (sac, carte du sport, nom japonais, fin du jeu) | `home-content`, « dans une fenêtre basse », et `world-xray` pour le sac |
| Un clic sur la carte du sport faisait sauter la page de 600 px | `world-sport`, « ne déplace pas la page » |
| Le médiator levé ne se reposait plus à la souris | `world-guitar`, « l'accord se gratte » |
| Au survol, une adresse du sport s'élargissait, passait à la ligne, revenait, sans fin | la CI, par un clic jamais possible ; depuis, `home-content`, « survoler un lien ne pousse rien » |
| À 320 px sous Linux, l'étiquette de l'éventail touchait le bug à trouver | la CI ; depuis, `world-xray` le voit partout, en élargissant les étiquettes |
| L'image du sac glissait de 54 px dans son cadre quand un de ses liens était amené à l'écran | `home-content`, « survoler un lien ne pousse rien » |
| Dans Firefox, la rangée d'articles du sport grandissait de 1,3 px à l'arrivée des images | le même |
| À 320 px, FR et EN tombaient sur la toile du Japon ; fenêtre basse, la rosace choisie hors de l'écran | vus en mesurant, dans aucun test |

Mutations exécutées le 26.12, sur l'article pointé (T73) :

| Mutation | Résultat |
|---|---|
| L'ancienne écriture, `:has(a:is(:hover, :focus-visible))`, dans les cinq univers : le site en ligne ce jour-là | `home-content`, « l'article pointé s'affiche », rouge 10 fois sur 10 dans WebKit, vert 10 sur 10 dans Chromium et dans Firefox, qui n'ont pas ce défaut |
| La même, remise dans une seule règle d'une feuille de `dist/` | `pointed-has` rouge, en nommant la feuille et la règle |

Mutations exécutées le 26.12, sur les bruitages, une par une, dans `src/` avec un build à chaque fois
(l'écart dans le script de la page, lui, directement dans `dist/`) :

| Mutation | Résultat |
|---|---|
| Un `<script>` dans un article, sur les listes de la veille, ou sur l'accueil japonais | `zero-js` rouge, en nommant les pages et le début du script |
| Le bouton du son posé sur un univers absent de `fixtures/sound.ts`, ou retiré de la guitare | `zero-js` rouge |
| Une lettre changée, ou une ligne ajoutée, dans le script d'une page guitare | `zero-js` rouge sur cette page seule, en montrant l'écart |
| Un son changé dans `src/` sans refaire le build | `zero-js` rouge sur les deux pages |
| Un paquet importé par un bruitage | **le build refuse**, en nommant le paquet ; `zero-js` et `invariants/home-sound` rouges |
| Un fichier hors de `src/` importé par un bruitage | le build passe, `zero-js` rouge, en nommant le fichier |
| Une adresse externe appelée au premier geste | `zero-js` rouge, en la nommant ; `zero-external` reste vert, il ne regarde que l'ouverture |
| Un `onclick` sur le bouton | `zero-js` rouge |
| Un gain changé, ou la graine d'un souffle | `invariants/home-sound` rouge sur cette piste seule |
| Deux cordes échangées dans la table, ou une corde un quart de ton trop haut | `invariants/home-sound` rouge deux fois : l'empreinte, et la hauteur mesurée |
| Un geste de plus, ou de moins, dans la table | `invariants/home-sound` rouge |
| Un morceau de trois secondes, ou un volume trois fois trop fort | `invariants/home-sound` rouge, avec la durée et la crête |
| Un clic compté deux fois, un son au survol, le choix pas gardé, le son allumé quand le stockage est refusé, un son qui ne coupe plus le précédent | `gate/home-sound` rouge à chaque fois |
| Un attribut interdit posé sur le bouton quand il s'allume | `a11y/axe` rouge, « son allumé » seulement |
| Le bouton du son sans nom | `a11y/axe` rouge partout sur la guitare |
| Le bouton allumé presque noir sur noir | **passe** : axe ne tranche rien dans ce menu, voir « Pas encore en place » |
| Un outil du sport oublié dans la table des sons, puis dans la table et la fixture | `invariants/home-sound` rouge ; puis `gate/home-sound` rouge, « un outil de la page n'a pas de son » |
| La toile du Japon ne sonne plus dès l'appui | `gate/home-sound` rouge, « pas encore lâché » |
| La perche du sport sonne dès l'appui, au lieu d'attendre le clic | **passe** : l'appui n'est vérifié que là où il est voulu |
| Aux Rayons X, sur téléphone, le mot du bouton retiré au lieu d'être masqué | `a11y/axe` rouge à 375 px : le bouton n'a plus de nom |
| Le bouton du Japon poussé hors de l'écran d'un téléphone | `gate/mobile-375` rouge, en donnant la largeur de la page |
| Le site ne joue plus de secours quand le lecteur refuse une piste | `gate/home-sound` rouge, « le lecteur refuse » seulement |
| Le site n'attend plus la réponse du lecteur, ou son secours part deux fois | `gate/home-sound` rouge, « le lecteur ne répond pas » seulement ; avant T77, aucun test ne le voyait |
| Tout passe par Web Audio, muet sur un vrai téléphone, ou le lecteur refuse toutes les pistes | `gate/home-sound` rouge, « …, par Web Audio » (mesuré dans Chromium ; Firefox, qui fait ce détour de lui-même, en est dispensé) ; avant T77, le premier cas ne se voyait pas |
| Un geste sonne à l'appui, puis encore au clic | `gate/home-sound` rouge, « une seule fois » |
| L'écoute des tests (`helpers/heard`) compte une piste refusée, ou ne rend pas ses 2,5 s au site | `gate/home-sound` rouge, « le lecteur refuse » ou « le lecteur ne répond pas » |
| Un son casse en plein milieu, puis le navigateur annonce une fin | `gate/home-sound` rouge, « refusé » |
| L'écoute ne rend plus muet le lecteur de Firefox | `gate/home-sound` rouge, « refusé », mais seulement sans sortie audio : sous Linux, pas sur un PC |

Mutations exécutées le 27.12 (T78), sur le blog des cinq univers, dans une copie du site construit. Vingt-six
défauts, tous vus. (Un vingt-septième, un voile posé sur l'article du sport, n'a rien fait rougir, à raison : ce
voile laisse passer les clics.)

| Mutation | Résultat |
|---|---|
| Un mot changé dans un article de la guitare ; une carte du Japon qui mène aux Rayons X ; un article du sport canonique vers lui-même ; l'univers en cours qui n'est plus dit, au jeu | `blog-worlds` rouge quatre fois, en nommant la page |
| « Plus récents » de nouveau sous le manche de la guitare (le défaut d'origine) | `blog-reading` rouge à 1280 px : le clic n'aboutit pas |
| Le grand titre anglais des Rayons X et du jeu à sa taille d'avant (le défaut d'origine, que rien ne voyait) | `blog-reading` rouge sur ces deux listes, « coupé à gauche », « coupé à droite » |
| Le nom, dans le menu du jeu, mène à l'accueil des Rayons X | `blog-reading` rouge, à 1280 et 375 px |
| La porte des Rayons X ne colle plus à l'écran | `blog-reading` rouge, « il se déplace » |
| Les parties de la guitare perdent leur numéro | `blog-reading` rouge, « repère numéroté » |
| Une animation du Japon dont le nom ne répond plus | `animation-css` rouge, sur l'article seulement |
| Un lien vers `/blog`, sans slash final | `links-anchors` rouge, page et lien nommés |
| L'article d'avant qui n'est pas le bon | `blog-contract` rouge, « ses deux voisins » |
| Un titre changé dans l'article, sans reconstruire ni refaire son image | `og-copy` rouge, avec la commande à lancer ; `blog-contract` et `blog-worlds` aussi |
| Le nombre d'une catégorie, le dessin d'une carte | `post-lists` rouge, `post-cards` rouge |
| Le lien d'évitement du sport qui mène ailleurs | `skip-link` rouge, sur cette liste seulement |
| Le lien de langue qui quitte le Japon | `i18n-toggle` rouge, « l'aller-retour ne revient pas » |
| `og:url` d'une autre catégorie | `seo-meta` rouge |
| « portfolio » dans une page de catégorie | `vocabulary` rouge, page nommée |
| Un titre du sport trop grand pour un téléphone | `mobile-375` rouge, mot et largeur nommés, dans les deux langues. **Un vrai cas l'avait déjà fait rougir** : le titre anglais de la guitare, coupé à 375 px |
| Un tableau que le clavier n'atteint plus | `mobile-375` et `scrollable-tables` rouges |
| Une image prise sur un autre site | `zero-external` rouge côté fichiers **et** côté navigateur |
| Une police d'un autre univers préchargée ; une image de partage transparente ; une autre de 399 Ko | `assets` rouge trois fois |
| Un texte pâle sur le papier du jeu | `axe` rouge, 12 et 14 nœuds, aux deux largeurs |

Trois vrais défauts vus rougir le 27.12 (T80), sur le site tel qu'il était, avant d'être corrigés. Les deux
articles ajoutés ce jour-là les ont fait apparaître.

| Défaut | Résultat |
|---|---|
| Deux articles du même jour, rangés à l'envers en anglais | `blog-contract` rouge, « l'article d'avant, celui d'après » |
| La troisième colonne d'un petit tableau hors de l'écran d'un téléphone, en guitare | `mobile-375` rouge, page nommée |
| « L'indépendance » coupé en deux sous un sommet du sport, à dix-sept articles | `world-sport` rouge en français, vert en anglais, où aucun mot n'est aussi long |

Mutations exécutées le 27.12 (T81), sur les dix accueils, par un serveur qui change la page en l'envoyant. Sept
défauts, tous vus, chacun sur les dix pages.

| Mutation | Résultat |
|---|---|
| Un onzième article | `post-cards` rouge deux fois : les cartes, et « dix articles, six sur un téléphone, dix sur le papier » |
| Deux articles dans le mauvais ordre | `post-cards` rouge, « les plus récents, dans l'ordre » |
| Une catégorie sans lien ; un nombre faux ; les listes dans le mauvais ordre | `post-cards` rouge, « sous les articles, un lien vers chaque liste » |
| Dix articles sur un téléphone ; six sur le papier | `post-cards` rouge, « dix articles, six sur un téléphone, dix sur le papier » |

Mutations exécutées le 28.12 (T82), sur l'article le plus haut, au Japon. Le site en ligne ce jour-là d'abord : rouge,
le dessin se répète. Puis :

| Mutation | Résultat |
|---|---|
| Huit copies du mur au lieu de quatorze | `blog-reading` rouge à 320 px, un trou après 11 520 px |
| Plus de copies côte à côte sur un écran large | `blog-reading` rouge à 1920 px |
| Le dessin se répète de nouveau, en hauteur seulement | `blog-reading` rouge, « repeated » |

Et une mesure qui n'est pas une mutation mais qui vaut autant : **pointer la
suite sur la production**. Avant `gotoStyled`, `motion` y échouait 2 fois sur 2
en annonçant un défaut inexistant ; après, `motion`, `gate-desktop` et
`gate-mobile` y sont verts 2 passes sur 2. C'est ce qui a révélé la course
documentée plus haut, et c'est devenu une vérification à refaire après tout
changement de spec lisant du style :

```
PW_NO_SERVER=1 PW_BASE_URL=https://bazanjeremy.github.io npx playwright test --project=motion
```

Note : passer un article en `draft: true` ne fait **pas** échouer le garde-fou,
et c'est correct — le catalogue exclut les brouillons comme le build. C'est la
régression de `getStaticPaths` que ce garde-fou attrape.

## En CI

Une action composite, `.github/actions/qa/action.yml`, porte l'implémentation
unique ; deux workflows l'appellent :

| Workflow | Déclencheur | Rôle |
|---|---|---|
| `pr.yml` | `pull_request` vers `main` | Le gate sur chaque PR. Il n'existait **aucun** déclencheur de PR avant. |
| `deploy.yml` | `push` sur `main` | Un job `gate` en amont de `build`. |
| `qa-nightly.yml` | `schedule` 04:17 UTC + `workflow_dispatch` | Ce que le gate ne fait délibérément pas. |

### Le nocturne

Il fait les deux choses qu'un gate ne peut pas faire sans devenir faux ou
instable : regarder la **production** (le 301 de GitHub Pages n'existe pas sous
`astro preview`) et dépendre de **tiers** et d'autres moteurs de rendu.

C'est aussi le run d'**instrument**, par opposition au run de **gate** :
retries à 2 et quality gate Allure désactivé. Un gate est une mesure à
tentative unique ; les retries sont un instrument de mesure de l'instabilité,
pas un comportement de gate — et le quality gate d'Allure est de toute façon
incompatible avec les retries. Les deux ne partagent jamais le même run.

Quatre jobs. `resolve` ne fait rien d'autre que transformer les entrées en plan,
et l'écrit dans le résumé du run : les paramètres effectifs apparaissent ainsi
en **un seul endroit**, ce qui compte le jour où la question devient « qu'a
exactement lancé le nocturne de mardi ? ». Puis `live` (contre la production)
et `preview` (contre un build frais) tournent selon ce plan. Le quatrième,
`verdict`, a sa propre section plus bas.

**Entrées du lancement manuel** : `suite`
(`full` · `live` · `gate` · `cross-browser` · `motion` · `a11y` · `prod-http` ·
`external-links`), `browsers`, `retries`. ⚠️ Le plan de `resolve` **énumère** ses
projets : un projet nouveau est absent de `full` jusqu'à ce qu'on l'y nomme —
`a11y-axe` y a été ajouté explicitement, et le prochain devra l'être aussi. Sur un déclenchement `schedule` le
contexte `inputs` est vide, donc `inputs.x` vaut `''` — les défauts `||` du job
`resolve` **sont** le contrat du nocturne. L'asymétrie est voulue : le défaut
du lancement manuel est `chromium`, parce qu'un humain qui lance à la main veut
une réponse rapide, alors que le `schedule` prend les trois moteurs.

**Comment le gate bloque.** Le job `gate` tourne **avant** que l'artefact Pages
existe. S'il échoue, `build` ne tourne pas (il porte `needs: gate`), donc rien
n'est téléversé, donc `deploy` ne peut pas s'exécuter faute d'artefact. Aucune
condition `if:` à mal écrire, aucun moyen de déployer des octets non testés.

**Pourquoi un job séparé et non les tests dans `build`.** `withastro/action`
installe, construit et téléverse en une seule étape, sans point d'insertion. La
remplacer par ses étapes internes n'est pas la traduction 1:1 qu'on croit : elle
enchaîne `setup-node`, `upload-pages-artifact` et un cache de build Astro, et on
reprendrait la maintenance de trois choses. Or le job `build` complet prend
**15 secondes** (mesuré), et le gate doit de toute façon construire son propre
`dist/` pour le servir. Payer un build de plus coûte moins cher que posséder les
entrailles de l'action, qui reste donc **intacte**.

**Son cache de build est coupé (`cache: "false"` dans `deploy.yml`).** Actif par
défaut, il porterait d'un déploiement à l'autre le cache de contenu du piège
décrit plus haut. Le gate construit sans lui : un plugin Markdown modifié serait
donc testé par le gate et absent de la production. Mesuré en T66, détail dans
`docs/pieges.md`.

`pr.yml` et le job `gate` ont leurs **propres groupes de concurrence**, jamais
`pages` : partager le groupe de déploiement mettrait les runs de test en file
derrière les mises en production (`cancel-in-progress: false`), et pourrait
retarder un déploiement derrière un run de test.

**Le quality gate d'Allure est porteur, pas décoratif.** L'étape de rapport n'est
pas en `continue-on-error` : un gate en échec fait échouer le job. C'est ce qui
attrape ce qu'une suite verte ne peut pas voir — des specs qui disparaissent
discrètement, via `minTestsCount`.

**Le niveau informatif ne bloque plus — corrige le 12.10, et il bloquait par
TROIS voies, pas une.** L'action accepte `check-projects`, dont l'echec ne
produit qu'une annotation d'avertissement. Jusqu'au 12.10 c'etait un piege :
mesure le 10.10 en y branchant axe, le job devenait rouge quand meme, parce que
les deux runs ecrivaient dans le **meme** `allure-results`, que le quality gate
porte `maxFailures: 0` et que l'etape de rapport n'est deliberement pas en
`continue-on-error` — 150 resultats bloquants verts plus 2 echecs informatifs
donnaient `maxFailures actual 2` et un code de sortie 1. L'annotation
s'affichait, puis le job echouait : le pire des deux mondes, puisqu'on croyait
ne pas bloquer.

En appliquant le correctif, **deux couplages de plus** sont apparus, qu'aucune
version de ce fichier ne nommait :

2. `test-results/junit.xml` etait partage, donc le run informatif **ecrasait le
   JUnit du bloquant** — le fichier meme que l'historique et ReleaseGuard
   consomment.
3. Et renommer ce fichier **ne suffit pas** : un run Playwright **nettoie son
   `outputDir`**. Voir le piege dedie plus bas.

Le run informatif a donc maintenant ses propres `ALLURE_RESULTS_DIR`,
`PW_OUTPUT_DIR`, `PW_JUNIT_FILE`, `PW_HTML_REPORT_DIR` et son propre historique
Allure, plus un rapport a lui avec le gate OFF.

**La mesure qui conclut est une PAIRE**, et c'est le point methodologique :
- resultats bloquants + gate ON → **sortie 0**
- resultats informatifs + gate ON → **sortie 1**, « The number of failed tests
  5 exceeds the allowed threshold value 0 »
- resultats informatifs + gate OFF → sortie 0

Sans le cas du milieu, la sortie 0 du premier pourrait tout aussi bien etre un
gate mort qu'un isolement reussi. Un seul des trois runs ne prouve rien.

⚠️ Et la première tentative de mesure avait **conclu l'inverse**, par un défaut
de la mesure elle-même : lancer le run informatif avec `--reporter=line`
**remplace tout le tableau `reporter`** de la config, reporter Allure compris.
Aucun résultat n'était donc écrit, le quality gate ne voyait que les 150 du run
bloquant, et tout semblait aller. L'action, elle, ne passe aucun `--reporter`.
Reproduire un comportement de CI exige la **commande de la CI**, pas une
commande voisine.

`check-projects` **reste vide** : `a11y-axe` garde sa place dans `projects`, ou
un controle qui fait echouer le job porte le nom de ce qu'il est. Le niveau est
la pour quelque chose de genuinement consultatif. Les liens externes et les
autres moteurs restent dans le nocturne.

## Le rapport dans l'UI de GitHub — évalué et écarté le 12.10

Question posée à partir d'Azure DevOps, où une extension ajoute un **onglet
« Allure Report »** dans la page du build, avec l'UI complète et la tendance.
**Cela ne peut pas être reproduit sur GitHub, et ce n'est pas un défaut de
configuration** : Azure DevOps a un modèle d'extensions qui autorise un tiers à
ajouter un onglet aux résultats d'un build ; GitHub Actions n'a aucun point
d'extension équivalent. Personne ne peut ajouter un onglet à la page d'un run.

Ce que fait réellement l'action officielle `allure-framework/allure-action@v0`
(lu sur `allurereport.org/docs/integrations-github-action/`, 12.10) : elle
**n'héberge rien**. Elle poste un commentaire de PR avec un tableau de
résultats, crée un **check pass/fail à partir du quality gate**, et ajoute un
lien « View » si on lui passe `remote-href`, c'est-à-dire l'URL où l'on héberge
soi-même le rapport. Elle lit `summary.json`, `test-results.json` et
`quality-gate.json` — **les trois fichiers que ce dépôt produit déjà**, donc
elle fonctionnerait sans rien changer à la génération.

L'UI interactive demande donc un hébergement, et c'est là que l'invariant mord :
il n'y a qu'un site Pages par dépôt, il est pris par la landing, et y déverser
un rapport Allure ferait tomber « `dist/` ne contient aucun `.js` ». Les voies
restantes sont un **dépôt séparé** avec ses propres Pages, ou le service hébergé
d'Allure. **TRANCHÉ le 12.10 (décision de Jérémy) : rien pour l'instant.**
Évalué et écarté, pas oublié.

⚠️ Corollaire à ne pas perdre : le `singleFile: true` qui produit un fichier de
20 Mo a été choisi **parce que** le rapport devait tenir dans un artefact. Le
jour où il est hébergé, cette contrainte tombe et un rapport multi-fichiers
normal est plus léger à charger.

### Ce qui, en revanche, est natif et gratuit

Deux choses donnent un KPI par run **sans hébergement ni dépendance**, et
aucune n'est branchée aujourd'hui :

- **`--reporter=github`**, livré avec Playwright. **Vérifié en le lançant le
  12.10 sur ce dépôt** : il émet `::notice title=🎭 Playwright Run Summary::
  22 passed (16.5s)`, et sur un échec un `::error` placé au bon fichier et à la
  bonne ligne, donc annoté **dans le diff de la PR**. Rien à installer.
- **`$GITHUB_STEP_SUMMARY`**, qui rend du Markdown directement dans la page du
  run — le job `resolve` du nocturne s'en sert déjà pour son plan. De quoi
  écrire un tableau de KPI (compteurs, durée, verdict du quality gate) visible
  sans rien télécharger.

Ni l'un ni l'autre ne rend l'UI Allure ; ensemble ils donnent le chiffre et
l'emplacement de l'échec, qui est ce qu'on regarde en premier.

## L'historique, et le verdict qui s'en nourrit

**Trois series, un cache, aucune poussee.** `historyPath` pointait
`.qa-history/allure/history.jsonl` depuis T32 sans que rien ne le conserve : les
tendances etaient vides. Elles voyagent maintenant par le **cache d'Actions**,
et non par une branche de stockage — une branche demanderait `contents: write`
et une poussee depuis la CI, sur un depot dont `main` est protegee precisement
pour les empecher.

⚠️ **Le prix est reel et il est a connaitre** : une entree de cache non
consultee pendant **7 jours** est supprimee, et le plafond de 10 Go evince par
date d'acces (source : documentation GitHub, pas une mesure). L'historique est
donc **au mieux-effort, pas durable** — il survit parce que le nocturne le
touche chaque jour. Nocturne eteint, la tendance meurt une semaine plus tard.
Le rendre durable voudrait dire la branche de stockage.

| Serie | Qui ecrit | Pourquoi elle est separee |
|---|---|---|
| `main-gate` | le gate de `deploy.yml` | **La serie de reference.** Un run par merge, retries a 0, quatre projets fixes : une mesure a tentative unique repetee sur un jeu de tests stable, ce qui est exactement ce que comparer un test a lui-meme exige. C'est elle que `flakysense` lit. |
| `nightly-live` / `nightly-preview` | le nocturne, **sur `schedule` seulement** | Un lancement manuel choisit son `suite`, donc son jeu de projets varie — un historique dont le jeu de tests change dilue la comparaison qu'il sert. |
| — | `pr.yml` **lit** `main-gate` et n'ecrit jamais | La PR affiche la tendance de `main`, ce qui la rend comparable, mais n'y contribue pas : son jeu de tests peut differer, et un cache cree par une PR est de toute facon cantonne a sa merge ref. |

**Les deux moities sont plafonnees, et par l'outil quand il sait le faire.**
Cote Allure, `historyLimit: 20` dans `allurerc.mjs` est l'option **native**
(cablee jusqu'a `AllureLocalHistory`, lu dans `@allurereport/core`) : pas de
troncature maison. Mesure du 12.10 — l'historique local est passe de
**25 lignes / 6 713 833 octets a 20 / 6 196 653**. Necessaire, parce que la
croissance est non bornee : ~270 Ko par run, jusqu'a 530 Ko pour un run rouge.
Cote JUnit, `scripts/qa-history.mjs` garde les 20 derniers runs.

⚠️ **Le nom de fichier `junit.xml` est contraint par l'aval** : `flakysense`
cherche recursivement ce nom **litteral**. Un fichier copie sous un autre nom
serait invisible, sans erreur et sans avertissement — il manquerait simplement
de l'historique.

### Le job `verdict` du nocturne

Il lit l'**historique**, pas le resultat du run, donc il ne porte aucun `needs`
et tourne aussi sur lancement manuel. Il installe `flakysense` et `ReleaseGuard`
**epingles au commit** (ce sont des instruments de mesure : le meme historique
doit rendre le meme verdict demain), les enchaine, et rend un tableau dans la
page du run via `scripts/qa-verdict-summary.mjs`.

**Jamais bloquant, par le critere ecrit de ce depot** : l'ensemble bloquant est
« ce qui est deterministe et ne depend que de ce depot », et ces deux outils
vivent dans d'autres depots et s'installent par le reseau. Les codes de sortie
sont lus et rendus, jamais propages — et ce sont des **contrats**, pas du
bruit : `flakysense` suit la convention de `grep` (0 = analyse faite, rien
d'instable ; 1 = instables trouves ; 2 = n'a pas pu tourner), `ReleaseGuard`
rend 0 GO, 1 CONDITIONAL GO, 2 NO GO, 3 erreur. Seuls 2 et 3 produisent une
annotation.

Mesure du 12.10, les deux scenarios qui comptent : historique absent → annonce,
`runs=0`, etape en sortie 0 et resume degrade mais utile ; historique de 6 runs
→ `flakysense` sort 1 (4 instables), le JUnit le plus recent est bien resolu,
`ReleaseGuard` sort 1 (CONDITIONAL GO, score 0,70), etape en sortie 0.

⚠️ **Lire le piege de la jonction d'identite avant de croire un verdict NO GO.**

## Pas encore en place
- **Rien ne surveille le contraste des textes de l'accueil qu'axe refuse de
  trancher** : 34 à 46 selon l'état, mesuré le 25.12, posés sur des images, des
  dégradés ou des formes qui se chevauchent. `a11y/axe` borne cette indécision et
  la fait apparaître dans le rapport, mais ne la lève pas.
  Mesuré à la main le même jour, dans Chromium : le contraste sous chaque lettre,
  lu sur les pixels affichés, à 12 tailles d'écran de 320 à 1920 px, dans les six
  états et les deux langues. Sur environ 13 200 textes relevés, un seul passe sous
  le seuil AA, d'**un pixel** : le titre anglais « Nothing to declare? », à la
  couture des deux files. Cette mesure prenait la couleur **déclarée** des lettres ;
  refaite à 7 de ces tailles avec la couleur **affichée**, que les fondus de calques
  modifient, elle donne le même résultat. Hors mesure : les chiffres 1, 2, 3 de la
  déclaration, pâles et décoratifs (`aria-hidden`). Le bouton du son, ajouté le 26.12
  sur la guitare, est mesuré des deux façons à 7 tailles, coupé et allumé : 7,2 pour 1
  au pire. **Le blog, mesuré le 27.12** : dix pages de chaque univers, à 1280 et 375 px,
  2 976 textes indécis, avec la couleur affichée. Tous conformes ; le plus juste est à
  4,6 pour 4,5.
  La surveiller demanderait de faire entrer cette mesure dans la suite, donc le
  vérificateur maison rejeté plus haut, point 2. **À arbitrer.**
- **La jonction d'identite entre FlakySense et ReleaseGuard.** Mesuree cassee
  le 12.10 sur du JUnit Playwright — voir le piege dedie. La chaine est branchee
  et utile sans elle, mais l'**excuse** d'un echec connu comme instable ne se
  declenche pas. La reparation est en amont (une option de dialecte JUnit dans
  ReleaseGuard), pas ici. **A arbitrer par Jeremy.**
- **Pas de couverture a donner a ReleaseGuard.** `--coverage` est optionnel
  (mesure dans son `cli.py`) et son absence ne declenche pas G2 : le gate est
  simplement « pas evalue » et les poids des signaux presents sont
  renormalises. Ce site n'a pas de tests unitaires, donc pas de
  `coverage.xml`. Ce n'est pas un oubli, c'est la nature du projet.
