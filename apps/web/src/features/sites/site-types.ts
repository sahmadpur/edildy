import { ROOT_SITE_LEVEL, siteLevelAllowed, type SiteDto, type SiteTypeDto } from '@edildy/contracts';
import type { TFunction } from 'i18next';

/** The four types every organisation starts with, by their stored (Azerbaijani) name. */
const DEFAULT_TYPE_KEYS: Record<string, string> = {
  Filial: 'branch',
  Zona: 'zone',
  Bölmə: 'section',
  'İcra nöqtəsi': 'checkpoint',
  /** The pre-5 Dec 2026 name, for an organisation the 0028 rename missed. */
  'Yoxlama nöqtəsi': 'checkpoint',
};

/**
 * A type's name in the UI language (feedback 2026-11-27): the default types are stored in Azerbaijani, so while one
 * keeps its default name it is translated; a name the organisation typed is shown as typed.
 */
export function siteTypeLabel(t: TFunction, name: string): string {
  const key = DEFAULT_TYPE_KEYS[name];
  return key ? t(`sites.types.defaults.${key}`) : name;
}

/** The level of a type id, or `undefined` for an unknown one. */
export const levelOf = (types: readonly SiteTypeDto[], typeId: string): number | undefined =>
  types.find((ty) => ty.id === typeId)?.sortOrder;

/**
 * The types a place may have (feedback 2026-11-27): below its parent (only the root type at the top) and above its
 * children, from the highest level down. A place's current type stays a choice even when it breaks the levels (made
 * before them), so a rename still saves.
 */
export function allowedTypes(
  types: readonly SiteTypeDto[],
  parent: SiteDto | null,
  childLevels: readonly number[] = [],
  current?: string,
): SiteTypeDto[] {
  const parentLevel = parent ? (levelOf(types, parent.typeId) ?? null) : null;
  const ceiling = childLevels.length ? Math.min(...childLevels) : Number.POSITIVE_INFINITY;
  return [...types]
    .filter(
      (ty) =>
        ty.id === current ||
        (ty.active && siteLevelAllowed(parentLevel, ty.sortOrder) && ty.sortOrder < ceiling),
    )
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/** Whether anything can go inside a place of this type: some active type is of a lower level. */
export const hasLowerLevel = (types: readonly SiteTypeDto[], typeId: string): boolean => {
  const level = levelOf(types, typeId);
  return level !== undefined && types.some((ty) => ty.active && ty.sortOrder > level);
};

export const isRootType = (ty: SiteTypeDto): boolean => ty.sortOrder === ROOT_SITE_LEVEL;

/**
 * One colour per structure level (Filiallar redesign, 5 Dec 2026): the ruler above the tree and each place's level dot
 * share it, so a place reads against the structure at a glance. From the brand palette, repeating past five levels.
 */
const LEVEL_TONES = ['var(--tp-deep)', 'var(--tp-primary)', 'var(--tp-saffron)', 'var(--tp-ok-solid)', 'var(--tp-audit-solid)'];
export const levelTone = (level: number | undefined): string => LEVEL_TONES[(level ?? 0) % LEVEL_TONES.length]!;

/** Whether `dragged` may go inside `target`: not into itself or its own subtree, and only to a lower level (point 16). */
export function canDropInside(types: readonly SiteTypeDto[], dragged: SiteDto, target: SiteDto): boolean {
  if (target.id === dragged.id || target.path === dragged.path || target.path.startsWith(`${dragged.path}.`)) return false;
  if (dragged.parentId === target.id) return false;
  const parentLevel = levelOf(types, target.typeId);
  const level = levelOf(types, dragged.typeId);
  return parentLevel !== undefined && level !== undefined && siteLevelAllowed(parentLevel, level);
}
