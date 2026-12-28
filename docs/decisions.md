# Points ouverts et points tranchés

À ouvrir avant de proposer un changement qui a peut-être déjà été étudié, ou pour lire un point
ouvert en entier.
Lire une seule section : `sed -n '/^## Titre exact/,/^## /p' docs/decisions.md`. Règles courtes : `CLAUDE.md`.

Texte déplacé tel quel de `CLAUDE.md` le 25.12.2026 (T70) : « ce fichier » y désigne donc
`CLAUDE.md`, et un « gotcha » est une section de `docs/pieges.md`, `docs/articles.md` ou
`docs/dependances.md`. Les passages « Relevé en T70 » sont neufs.

## Points ouverts

Un point ouvert existe à deux endroits : une ou deux lignes dans `CLAUDE.md`, le texte entier
ici. **Le fermer, c'est le retirer des deux** et descendre son texte sous « Tranchés ».

**Point ouvert au 25.12 (source : ligne T69 du journal), décision de Jérémy** : **aucun test ne
surveille le contraste des textes des accueils qu'axe refuse de trancher** — 17 à 102 selon l'univers et
l'état (26.12), posés sur des images, des dégradés ou des formes qui se chevauchent. `a11y/axe` borne
cette indécision (sections et motifs déclarés) et l'affiche, sans la lever. Mesurés à la main, sur les
pixels affichés, le 25.12 pour Rayons X puis le 26.12 pour les dix pages, dans tous leurs états, à 1440 et
390 px : tous passent AA, à **un pixel** près d'un titre anglais de Rayons X et de trois textes du jeu
(méthode et limites dans `tests/README.md`). Un changement de couleur ou d'image pourrait donc casser un contraste sans
rien faire rougir. Le surveiller demanderait le vérificateur maison rejeté par `tests/README.md`.
**Arbitrage de Jérémy, rien à changer sans lui.** (Il remplace le point du 10.10 sur 10 nœuds de
l'ancien accueil, qui n'existe plus.) **Depuis T78, le blog aussi**, qui longe un décor : 2 976 textes
indécis mesurés le 27.12 sur dix pages de chaque univers, à 1280 et 375 px, tous conformes AA. Le plus
juste est à 4,6 pour 4,5, l'extrait qu'on voit derrière les lanternes du Japon.

**Point ouvert au 27.12 (source : ligne T78 du journal), décision de Jérémy** : **retirer Tailwind, ou le
garder.** Il n'habille plus aucune page : la dernière feuille qu'il faisait était celle de l'ancien blog.
Restent deux paquets dans `package.json` et une ligne dans `astro.config.mjs`. Le retirer ne change rien
pour un visiteur, et rend sans objet ses pièges et l'historique de sa feuille. Non fait en T78 parce que
la règle demande son accord pour toucher à la stack, et parce que cela mérite une PR à part, où `dist/` se compare
fichier par fichier.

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

## Contrôler les points ouverts

⚠️ **Ces deux paragraphes sont restés en « Point ouvert » après leur fermeture** (constaté le
12.10 : T34 et T35 étaient mergées et déployées, et ce fichier disait encore « non réécrit » et
« ne rien changer sans son arbitrage » — une session fraîche l'aurait lu comme l'état courant).
C'est la même accumulation que celle des lignes ouvertes du journal (voir « Workflow Git »),
mais ici **aucune commande ne la vérifiait** : le `grep -c "🔄 PR ouverte"` ne regarde que
`docs/JOURNAL.md`. À relancer avant tout `/clear`, en plus de celui du journal :

```bash
grep -c "^\*\*Point ouvert" CLAUDE.md
```

Le résultat attendu est le nombre de points **réellement** ouverts — au 27.12, après T78 :
**5**, le contraste qu'aucun test ne surveille, Tailwind qui n'habille plus rien, les prompts
d'`anomaly-sentinel`, l'invariant ASCII de ReleaseGuard sur des noms de tests non-ASCII, et l'absence
d'alerte sur un nocturne rouge. ⚠️ **Il était de 3 du 12.10 au 01.12** ; T55 l'a fait monter à 4 en demandant un
arbitrage neuf, pas en laissant survivre un point fermé — c'est la distinction que le
paragraphe suivant demande de vérifier. ⚠️ **Le compte n'a pas bougé mais sa
composition a changé** : T40 a fermé la jonction d'identité FlakySense ↔ ReleaseGuard et ouvert
le point ASCII. Donc un compteur stable ne prouve rien — **lire les trois titres**, pas
seulement le nombre. S'il monte sans qu'un nouvel arbitrage ait été demandé, c'est qu'un point
fermé a survécu.

## Tranchés : les cinq écarts de la suite

⚠️ **Relevé en T70, non tranché** : les comptes ci-dessous ne s'accordent pas. Le texte dit
« trois corrigés, deux fermés par décision » ; la liste et `docs/JOURNAL.md` en montrent **quatre
corrigés** (T27, T29, T30, T31) et **un** fermé par décision (les alternates du sitemap). Et la
révélation au scroll est ici « le 5e », là-bas « le 1er des cinq ». Sans effet sur le site.

**Les cinq écarts trouvés en construisant la suite sont tous tranchés** (source : lignes T23–T31
du journal). Trois corrigés, deux fermés par décision. Détail juste en dessous — il reste écrit
parce que chacun porte une mesure qu'une session fraîche refera sinon à ses frais.

**Et le fil rouge des trois correctifs mérite d'être lu avant le prochain défaut** : dans les
trois cas, **la mesure a corrigé l'énoncé du défaut avant de corriger le défaut**. T27 : la cause
attribuée au garde `@supports` était en fait le minifieur. T29 : les 48 octets étaient 27, et
`.block` ne venait pas du journal. T31 : « la colonne est inatteignable » était faux — elle
défilait déjà, le défaut était l'accès clavier. Un énoncé de défaut écrit de mémoire est une
hypothèse, pas un constat.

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

## Tranché : jonction FlakySense et ReleaseGuard

⚠️ **Relevé en T70** : `tests/README.md` dit encore cette jonction cassée et « à arbitrer »
(piège dédié et « Pas encore en place »). C'est périmé : réparée en T40, branchée ici en T51.
Et au 25.12, `ADR-002` de ReleaseGuard porte toujours `Accepted` (lu par `gh api`).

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

## Tranchés : attribution et sources de deux articles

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

## Tranchés : le blog dans les cinq univers

**Tranché le 27.12 (T78) — ne pas reproposer.** Sa demande : « c'est la l'ux autour des article du blog
qui eux sont rester sur l'ancienne version ». Ses choix, faits sur une page privée de maquettes :

- **« L'univers continue »** : la liste et l'article s'ouvrent dans l'univers d'où l'on vient, le bouton
  rhabille la page qu'on lit, et un lien reçu d'ailleurs ouvre les Rayons X. Écartés : un habit unique pour
  tout le blog, et un univers choisi pour chaque article.
- **« Piste 1, le manche »** : un décor longe le texte et suit la lecture, une chose reste à mi-écran,
  dans les cinq univers.
- **Les 32 images de partage et l'icône d'onglet** dans la même livraison, à l'allure des Rayons X.
- **Les descriptions des dix dessins ne nomment plus de couleur** : chaque univers a les siennes.
- Gardés de T67 : six articles par page, des pages numérotées, une vraie page par catégorie.

## Tranchés : dix articles sur l'accueil, puis les catégories

**Tranché le 27.12 (T81) — ne pas reproposer.** Sa demande : « aujourd'hui on affiche tous les article sur la page
d'atterrissage et à terme ça ne peut pas fonctionner dans aucun des univers ». Son choix, entre trois pistes montrées
sur une page privée : « on part sur les dix articles puis les catégories ».

- **Dix articles, six sur un téléphone, puis un lien vers chaque liste, avec son nombre** : « Toute la veille », puis
  les catégories, la plus fournie d'abord. La même section finit chaque article.
- **Cela remplace sa règle de T69**, « tous les articles sont sur l'accueil ».
- Écartées : une place par catégorie, deux articles chacune (elles sont inégales : 8, 5, 3 et 1 article) ; tout garder,
  sur une bande qui glisse de côté.
- Gardé de T67 : ni « Afficher plus », ni défilement dynamique.

## Tranchés : deux réglages du son

**Tranché le 27.12 (« On garde les deux ») — ne pas reproposer** : un iPhone en silencieux joue quand même
les bruitages si le bouton « Son » est allumé (jamais essayé sur un vrai iPhone) ; recliquer un outil déjà
choisi rejoue son bruitage.

## Origine des règles Git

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
