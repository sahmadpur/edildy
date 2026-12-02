import type { ImageMetadata } from 'astro';
import type { Language } from './site';

/**
 * Product screenshots per language: src/assets/screens/<lang>/<nn>.png, 01–06 the web panel (2880×1800),
 * 07–10 the mobile app (1320×2868). A language without its own set falls back to Azerbaijani.
 */
const files = import.meta.glob<{ default: ImageMetadata }>('../assets/screens/*/*.png', { eager: true });

export type ScreenId = '01' | '02' | '03' | '04' | '05' | '06' | '07' | '08' | '09' | '10';

export const screen = (lang: Language, id: ScreenId): ImageMetadata => {
  const own = files[`../assets/screens/${lang}/${id}.png`];
  const az = files[`../assets/screens/az/${id}.png`];
  const found = own ?? az;
  if (!found) throw new Error(`Missing screenshot ${id} (looked in ${lang} and az)`);
  return found.default;
};
