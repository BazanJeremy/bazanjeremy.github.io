# bazanjeremy.github.io

Personal single-page landing for **Jérémy Bazan** — QA Engineer, AI-augmented testing.
Bilingual (FR default, EN), built with Astro, deployed to GitHub Pages.

The site comes in five worlds, with a bar to go from one to the other: an airport
scanner (the one served at `/`), an acoustic guitar, Japan, sport and a video game. They
all show the same tools, the same articles and the same facts, each with its own gestures
on the home page and its own scenery along the articles. Every gesture is CSS only, and can
also be heard: see [Sound](#sound).

## Stack

- **[Astro 7](https://astro.build)** — static output, no `.js` file. The only script is the one that
  plays the sounds of a home page, written in the page itself.
- **Plain CSS**, two stylesheets per world in `src/worlds/`: one for its home page, and
  `reading.css` on top of it for the articles and their lists. Tailwind CSS 4 is still
  installed, but no page uses it any more.
- **[@astrojs/sitemap](https://docs.astro.build/en/guides/integrations-guide/sitemap/)**
  for `sitemap-index.xml`.
- Native Astro **i18n** — `fr` served at `/`, `en` at `/en/` (`prefixDefaultLocale: false`).

## Project structure

```text
src/
├── components/     # Head (SEO, OG/Twitter, hreflang), LangToggle
├── content/        # blog/fr/*.md, blog/en/*.md — the veille articles; blog/images/*.svg
├── content.config.ts   # blog collection schema (frontmatter contract)
├── i18n/           # fr.json (source copy), en.json (English mirror), utils.ts
├── pages/
│   ├── index.astro           # FR (/)
│   ├── guitare.astro, japon.astro, sport.astro, jeu-video.astro   # FR, the other worlds
│   ├── blog/[...list].astro  # FR article lists (/blog, /blog/page/2, /blog/categorie/<tag>)
│   ├── blog/[slug].astro     # FR article page (/blog/<slug>)
│   ├── en/index.astro        # EN (/en/)
│   ├── en/guitar.astro, en/japan.astro, en/sport.astro, en/video-game.astro
│   ├── en/blog/[...list].astro   # EN article lists (/en/blog, …)
│   ├── en/blog/[slug].astro
│   ├── guitare/blog/, japon/blog/, sport/blog/, jeu-video/blog/   # the same pages in the other worlds, also under en/
│   ├── rayons-x/, guitare/, japon/, sport/, jeu-video/   # the article drawings, redrawn at build time for each world
│   └── wrapia-2026-[lang].txt.ts   # /wrapia-2026-{fr,en}.txt, extracted from the article
├── lists.ts        # splits the articles into pages, six at a time, overall and per category; picks the ten latest
                    #   for the home pages, with a link to each list
├── page-numbers.ts # which page numbers to show (1 2 … 10 … 19 20)
├── posts.ts        # article list per language, with the automatic date and the drawing
└── worlds/         # the five worlds: xray/, guitar/, japan/, sport/, game/ (components, stylesheets, images),
                    #   and what they share: paths.json (their addresses), content.ts, World, Switch, base.css, sound/,
                    #   and for the blog articles.ts, prose.ts, Facts, Folios
public/             # favicon.svg, robots.txt, og-image*.png, og/, fonts/  (see Assets)
scripts/            # og-image.mjs, with og-cards.mjs and og-image.html — regenerates the social cards (run by hand)
.github/workflows/  # deploy.yml — GitHub Pages via withastro/action
```

Translations are keyed in `src/i18n/{fr,en}.json` and read through
`useTranslations(lang)` in `src/i18n/utils.ts`. The language toggle
(`LangToggle.astro`) is a pure `<a>` link — no client JavaScript.

## Sound

Each home page has a sound button: off on a first visit, then remembered from page to page
(`localStorage`, no cookie). Each gesture plays one short sound, computed on the visitor's machine:
no audio file, no request. Without JavaScript there is no button, and the page is whole.

- `src/worlds/<world>/sound.ts` — the sounds of a world, and which gesture plays which.
- `src/worlds/sound/` — what computes a sound, the player, the button.
- `src/plugins/vite-script-text.mjs` — turns `import code from './sound.ts?text'` into one script to
  write in the page. It refuses any package: nothing from `node_modules` reaches a visitor.

## Veille / blog

Articles are Markdown files under `src/content/blog/<lang>/`. Each file becomes a page:
`/blog/<slug>/` (FR) or `/en/blog/<slug>/` (EN), and one more in each of the other worlds,
`/guitare/blog/<slug>/` and so on. Those say the same thing, so they name the first one as
canonical and stay out of the sitemap. A link from an article to another one keeps the reader
in the same world. The schema is enforced by
`src/content.config.ts` — a build error means the frontmatter is wrong.

```markdown
---
title: "AI in QA: start with the simple tasks"   # rendered as the page's only <h1>
tag: "AI & QA"                                   # category: a chip on the card, a button on the list
excerpt: "One or two sentences."                 # <meta description> + list-card summary
lang: en                                         # must match the folder: fr | en
slug: ai-in-qa-simple-tasks                      # THE URL — see rules below
translationSlug: ia-en-qa-taches-simples         # slug of the same article in the OTHER language
linkedin: https://www.linkedin.com/in/jeremy-bazan   # optional
draft: false                                     # true = excluded from the build
---
```

`translationSlug` links the two language versions: it drives the language toggle and
the `hreflang` tags on article pages. Set it in **both** files (each pointing at the
other). If an article has no translation yet, omit it — the toggle then falls back to
the other language's blog index instead of a 404.

`tag` is the category of the article. Each `tag` gets its own list pages, whose
address is made from it (`IA & QA` → `/blog/categorie/ia-qa/`), so reuse an existing one: a new
spelling makes a new category, and renaming one breaks the links already shared. A new category
is also added to `categoryPaths` in `tests/fixtures/pages.ts`; the suite refuses to run without it.

The date is automatic: leave `date` out, and the site shows the day the file reached
`main`, read from the git history at build time (`src/posts.ts`). Write
`date: 2026-07-16` only to impose another day. Two cases need it: renaming a published
article, since a new filename counts as a new arrival, and publishing an article that
was already on `main` as a draft. Two articles of the same day follow the alphabetical order of
their French slugs, in both languages.

An article can open with an illustration. It is one SVG for both languages, in
`src/content/blog/images/`, named after the French slug and called from the first line
of the body:

```markdown
![What the picture shows, in the language of the article](../images/<french-slug>.svg)
```

Draw it at 1200×440 in the nine colors listed in `src/worlds/drawings.ts`, which each world
replaces with its own, and with no text inside: the same file
serves both languages, and the vocabulary check cannot read an image. It does read the
alternative text, which is published copy, and must name no color, since each world has its
own. In the X-ray world the title covers the bottom of the drawing: keep what matters above
y = 300. The cards of the article show the same drawing: the site finds it in the article, so
there is nothing else to declare. An article without a drawing gets a plain suitcase.

Then run `npm run build && node scripts/og-image.mjs`: it draws the image shown when the
article is shared, the illustration above the title. Run it again whenever the title or the
drawing changes; a test fails as long as the image is out of date.

Two rules the schema cannot catch on its own:

- **`slug` is the URL.** Lowercase kebab-case only — no spaces, no accents. A slug like
  `my article` builds a directory with spaces and ships `/blog/my%20article/` to the
  sitemap. Keep the filename identical to the slug.
- **Do not open the body with `#`.** The layout already renders `title` as the page's
  `<h1>`; a second one breaks the heading hierarchy. Start sections at `##`.

## Commands

| Command           | Action                                       |
| :---------------- | :------------------------------------------- |
| `npm install`     | Install dependencies                         |
| `npm run dev`     | Dev server at `localhost:4321`               |
| `npm run build`   | Build to `./dist/`                           |
| `npm run preview` | Preview the production build locally         |

## Deployment

Pushing to `main` triggers `.github/workflows/deploy.yml`, which builds with
`withastro/action` and publishes via `actions/deploy-pages`. In the repository
settings, set **Settings → Pages → Source = GitHub Actions**.

## Assets

All assets are self-hosted under `public/` — zero external requests at runtime.

- **`public/og-image.png`** and **`public/og-image-en.png`** (1200×630) — Open Graph /
  Twitter cards, one per language, since the text is baked into the image.
  `Head.astro` picks the EN card for `lang === 'en'`. They are the social-share
  preview only; they are **not** rendered on the page.
- **`public/og/<slug>.png`** (1200×630) — the same preview for an article with an
  illustration, one per language since it carries the title. `shareImage` in
  `src/posts.ts` serves it when the file exists; the other articles use the card above.
- Both kinds come from `node scripts/og-image.mjs`: `og-cards.mjs` says what each one shows,
  `og-image.html` holds the layout. The script opens it in the Chromium of Playwright, with
  the fonts and the drawings of the built site, and writes the files with `sharp` (present via
  Astro, not a declared dependency). It is run by hand: the build never calls it.
- **`public/favicon.svg`** — site icon.
- **`public/fonts/`** — latin subsets, self-hosted; a page only loads its own: 71 to 106 KB
  for a home page, the five names of the bar included (12 KB), and up to 186 KB for an article
  that shows code. Each world has its fonts, Gasoek One + Martian Mono for the scanner and so
  on. In the articles, Inter sets the text in the scanner world, and JetBrains Mono the code in
  the four others. Licenses in `NOTICE.txt`.
- **`public/robots.txt`** — points crawlers to the sitemap.

Design tokens live at the top of the stylesheets of each world, in `src/worlds/`. The palette
« Ardoise » is now only the one the article drawings are made in (`src/worlds/drawings.ts`).
