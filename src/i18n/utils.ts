import frRaw from './fr.json';
import enRaw from './en.json';

/** Supported locales. `fr` is the default (served at `/`), `en` at `/en/`. */
export const locales = ['fr', 'en'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'fr';

/** The FR dictionary is the canonical shape; EN mirrors it (values may be "TODO"). */
export type Dictionary = typeof frRaw;

const dictionaries: Record<Locale, Dictionary> = {
  fr: frRaw,
  en: enRaw as Dictionary,
};

/** Returns the translation dictionary for a locale, typed against the FR shape. */
export function useTranslations(lang: Locale): Dictionary {
  return dictionaries[lang];
}

/** Derives the active locale from a URL pathname (`/en/...` -> `en`, else `fr`). */
export function getLocaleFromUrl(url: URL): Locale {
  const segment = url.pathname.split('/')[1];
  return segment === 'en' ? 'en' : 'fr';
}

/** Paths of one page in both languages (used by hreflang + language toggle). */
export type AltPaths = Record<Locale, string>;
