import { az, en, interpolate, type Language, LANGUAGE_NAMES, LANGUAGES, ru } from '@edildy/i18n';
import { PLATFORM_URL } from 'astro:env/client';

export { LANGUAGE_NAMES, LANGUAGES };
export type { Language };

const STRINGS = { az: az.landing, en: en.landing, ru: ru.landing } as const;
/** The landing namespace in one language; the keys are identical in all three (checked by @edildy/i18n's tests). */
export type LandingStrings = (typeof STRINGS)[Language];

export const strings = (lang: Language): LandingStrings => STRINGS[lang];
export const isLanguage = (value: string | undefined): value is Language => (LANGUAGES as readonly string[]).includes(value ?? '');

/** English, the default, lives at the root; the others under /az/ and /ru/. */
export const DEFAULT_LANGUAGE: Language = 'en';

/** The path of a page in a language: English at the root, the others under /az/ and /ru/. */
export const localePath = (lang: Language, path = ''): string => (lang === DEFAULT_LANGUAGE ? `/${path}` : `/${lang}/${path}`);

/** Where Login and Sign up go: the platform web app, from PLATFORM_URL. */
export const platformUrl = (path: 'login'): string => `${PLATFORM_URL.replace(/\/$/, '')}/${path}`;

export const siteUrl = 'https://edildy.com';
export const absolute = (path: string): string => `${siteUrl}${path}`;

export const fill = (template: string, vars: Record<string, string | number>): string => interpolate(template, vars);

/** The App Store listing (ASC app id 6820003053). */
export const appStoreUrl = 'https://apps.apple.com/app/id6820003053';
/** The Android APK: the landing's Caddy redirects this to the current release's file (apps/landing/Caddyfile). */
export const androidApkPath = '/download/android';
