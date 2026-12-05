import { az, type Translations } from './az/index.js';
import { en } from './en/index.js';
import { ru } from './ru/index.js';

export { az, en, ru };
export type { Translations } from './az/index.js';
import type { Shape } from './shape.js';
export type { Shape };
export * from './format.js';

/** The UI languages, in the order the selectors list them. Azerbaijani is the source of truth and the default. */
export const LANGUAGES = ['az', 'en', 'ru'] as const;
export type Language = (typeof LANGUAGES)[number];
export const DEFAULT_LOCALE: Language = 'az';
/** Each language as its code, which is how a selector lists them (owner feedback of 5 Dec 2026: "az en ru"). */
export const LANGUAGE_NAMES: Record<Language, string> = { az: 'AZ', en: 'EN', ru: 'RU' };
/** Each language's flag, for a picker that shows no words (the mobile profile). */
export const LANGUAGE_FLAGS: Record<Language, string> = { az: '🇦🇿', en: '🇬🇧', ru: '🇷🇺' };

export const isLanguage = (value: unknown): value is Language => typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value);

/**
 * The language to start in: the stored choice, else the first of the user's preferred languages Edildy has, else
 * Azerbaijani. `preferred` are BCP 47 tags (`navigator.languages`, the device locales).
 */
export function resolveLanguage(stored: unknown, preferred: readonly string[] = []): Language {
  if (isLanguage(stored)) return stored;
  for (const tag of preferred) {
    const base = tag.toLowerCase().split('-')[0];
    if (isLanguage(base)) return base;
  }
  return DEFAULT_LOCALE;
}

/** The storage key both apps and the landing page use for the chosen language. */
export const LANGUAGE_STORAGE_KEY = 'edildy.language';

export const resources = { az: { translation: az }, en: { translation: en }, ru: { translation: ru } } as const;

/** The first candidate that is a language, else Azerbaijani: `pickLanguage(user.locale, tenant.locale)` on the server. */
export function pickLanguage(...candidates: readonly unknown[]): Language {
  for (const c of candidates) if (isLanguage(c)) return c;
  return DEFAULT_LOCALE;
}

const BUNDLES: Record<Language, Shape<Translations>> = { az, en, ru };

/** The whole bundle of a language, for server-side rendering (e-mail, push, PDF, exports). */
export const translationsFor = (locale: Language): Shape<Translations> => BUNDLES[locale];
