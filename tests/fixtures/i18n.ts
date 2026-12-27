/**
 * Accès typé aux dictionnaires i18n, lus à la source.
 *
 * Lecture par `fs` plutôt que par `import … with { type: 'json' }` : le projet
 * est en `"type": "module"`, et les assertions d'import JSON sont un terrain
 * mouvant selon le loader. Le `fs` ne dépend de rien et normalise le CRLF au
 * passage.
 *
 * Les specs lisent ces fichiers au lieu de recopier des littéraux. Le FR écrit
 * « 100 % » avec une espace, l'EN « 100% » sans : partager une chaîne entre
 * locales produirait un test faux pour une raison invisible.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { repoRoot } from './paths.ts';
import type { Locale, World } from './pages.ts';

export interface NavItem {
  readonly id: string;
  readonly label: string;
}

export interface Repo {
  readonly name: string;
  readonly description: string;
  readonly url: string;
}

/** Forme utile aux specs — volontairement partielle, pas une redéfinition du schéma. */
export interface Dictionary {
  readonly meta: { readonly title: string; readonly description: string; readonly og_locale: string };
  readonly nav: { readonly skip: string; readonly items: readonly NavItem[] };
  readonly hero: {
    readonly id: string;
    readonly name: string;
    readonly thesis: string;
    readonly cta_primary: { readonly label: string; readonly href: string };
    readonly cta_secondary: { readonly label: string; readonly href: string };
  };
  readonly proofs: { readonly id: string; readonly items: readonly { readonly value: string; readonly text: string }[] };
  readonly portfolio: { readonly id: string; readonly blocks: readonly { readonly title: string; readonly repos: readonly Repo[] }[] };
  readonly blog: {
    readonly id: string;
    readonly index_description: string;
    readonly reading_time: string;
    /** Nom accessible de la région défilable qui enveloppe chaque tableau. */
    readonly table_aria: string;
    /** Nom accessible des catégories, et le lien qui montre tout. */
    readonly tag_choice: string;
    readonly all: string;
    readonly tag_all: string;
    /** Nom accessible de la pagination, et ses deux liens de sens. */
    readonly pages: string;
    readonly newer: string;
    readonly older: string;
  };
  readonly stack: { readonly id: string; readonly items: readonly string[] };
  readonly journey: { readonly id: string; readonly items: readonly { readonly label: string; readonly text: string }[] };
  readonly contact: {
    readonly id: string;
    readonly items: readonly { readonly label: string; readonly value: string; readonly href: string }[];
  };
  readonly footer: { readonly copyright: string };
  /** Ce que les univers de l'accueil partagent, dont le nom de chacun. */
  readonly worlds: Record<'switch' | 'switch_low' | 'sound' | 'offer' | 'open_repo', string> & {
    readonly names: Readonly<Record<World, string>>;
  };
  /** L'univers « Guitare » : les mots de ses gestes, et ce qu'ils révèlent. */
  readonly guitar: {
    readonly opening: Record<'flat' | 'peg' | 'tuned', string>;
    readonly tools: Record<'heading' | 'choose' | 'lead', string>;
    readonly contact: Record<'lead' | 'strum' | 'found', string>;
  };
  /** L'univers « Japon » : les mots de ses gestes, et ce qu'ils révèlent. */
  readonly japan: {
    readonly opening: Record<'dip' | 'again' | 'new' | 'raw' | 'dyed', string>;
    readonly journey: Record<'start' | 'previous' | 'next' | 'last', string> & { readonly places: readonly string[] };
    readonly contact: Record<'hold' | 'close' | 'card', string>;
  };
  /** L'univers « Sport » : les mots de ses gestes, et ce qu'ils révèlent. */
  readonly sport: {
    readonly opening: Record<'hold' | 'hold_text' | 'tap' | 'tap_text' | 'holding' | 'held' | 'again', string>;
    readonly tools: Record<'heading' | 'choose' | 'lead', string> & { readonly limbs: readonly string[] };
    readonly posts: { readonly heading: string };
    readonly journey: Record<'heading' | 'choose' | 'lead', string>;
    readonly contact: Record<'heading' | 'hold' | 'tap' | 'release' | 'caught', string>;
  };
  /** L'univers « Jeu vidéo » : les mots de ses gestes, et ce qu'ils révèlent. */
  readonly game: {
    readonly opening: Record<'hold' | 'tap' | 'put_out' | 'checkpoint', string>;
    readonly tools: Record<'heading' | 'lead' | 'won' | 'again', string>;
    readonly contact: Record<'undecided' | 'yes' | 'no' | 'joined' | 'again', string> & {
      readonly questions: readonly string[];
    };
  };
  /** L'univers « Rayons X » : les mots de ses gestes, et ce qu'ils révèlent. */
  readonly xray: {
    readonly bag: Record<'hold' | 'verdict' | 'show_me' | 'found' | 'close', string> & {
      readonly objects: Readonly<Record<string, string>>;
    };
    readonly tools: { readonly heading: string; readonly notes: Readonly<Record<string, readonly string[]>> };
    readonly journey: {
      readonly questions: readonly string[];
      readonly stamp: string;
      readonly stamps: readonly string[];
      readonly done: string;
    };
    readonly contact: Record<'hold' | 'red' | 'yes' | 'looking' | 'write' | 'back', string>;
  };
}

function read(lang: Locale): Dictionary {
  const raw = readFileSync(join(repoRoot, 'src', 'i18n', `${lang}.json`), 'utf8');
  return JSON.parse(raw.replace(/\r\n/g, '\n')) as Dictionary;
}

export const dict: Readonly<Record<Locale, Dictionary>> = { fr: read('fr'), en: read('en') };

/**
 * Les `id` de section, dans l'ordre d'apparition dans la page.
 *
 * Décision verrouillée du projet : **les ancres ne sont pas traduites**. Ces
 * `id` doivent donc être identiques en FR et en EN, même quand les libellés
 * diffèrent légitimement.
 */
export function sectionIds(lang: Locale): string[] {
  const d = dict[lang];
  return [d.hero.id, d.proofs.id, d.portfolio.id, d.blog.id, d.stack.id, d.journey.id, d.contact.id];
}

/** Les dépôts de la cartographie, pour la locale donnée. */
export function repos(lang: Locale): Repo[] {
  return dict[lang].portfolio.blocks.flatMap((b) => [...b.repos]);
}

/** Ce qu'un lecteur d'écran dit d'un lien à flèche : la flèche est un dessin, elle n'est pas lue. */
export const spoken = (label: string): string => label.replace(/\s*[←→↗]\s*/, '');

/** Préfixe d'URL de la locale : `''` pour le FR servi à la racine, `/en` pour l'EN. */
export const localeBase = (lang: Locale): string => (lang === 'fr' ? '' : '/en');
