import type { Item, MediaKind, MediaSource } from '@edildy/contracts';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, font, spacing, type } from '@/lib/theme';
import type { LocalMedia } from '@/offline/local-model';

export function Choice(p: { label: string; selected: boolean; role: 'radio' | 'checkbox'; disabled?: boolean; onPress: () => void }) {
  const disabled = Boolean(p.disabled);
  return (
    <Pressable
      accessibilityRole={p.role}
      accessibilityLabel={p.label}
      accessibilityState={p.role === 'checkbox' ? { checked: p.selected, disabled } : { selected: p.selected, disabled }}
      disabled={disabled}
      onPress={p.onPress}
      style={[styles.choice, p.selected ? styles.choiceOn : null, disabled ? styles.dim : null]}
    >
      <Text style={[styles.choiceText, p.selected ? styles.choiceTextOn : null]}>{p.label}</Text>
    </Pressable>
  );
}

/**
 * A choice item's options with their labels: yes/no and confirm/deny are fixed keys put into words, single and multi
 * choice carry their own labels. Null for every other item type. Shared by the worker's field and the read-only display.
 */
export function choiceOptions(item: Item, t: TFunction): { id: string; label: string }[] | null {
  switch (item.type) {
    case 'yes_no':
    case 'confirm_deny':
      return (item.options as readonly { id: string; key: string }[]).map((o) => ({ id: o.id, label: t(`checklists.builder.fixedOptions.${o.key}`) }));
    case 'single_choice':
    case 'multi_choice':
      return item.options.map((o) => ({ id: o.id, label: o.label }));
    default:
      return null;
  }
}

export function Options(p: { options: readonly { id: string; label: string }[]; selected: string[]; multi: boolean; disabled: boolean; onChange: (ids: string[]) => void }) {
  return (
    <View style={styles.options}>
      {p.options.map((o) => {
        const on = p.selected.includes(o.id);
        return (
          <Choice
            key={o.id}
            label={o.label}
            selected={on}
            role={p.multi ? 'checkbox' : 'radio'}
            disabled={p.disabled}
            onPress={() => p.onChange(p.multi ? (on ? p.selected.filter((x) => x !== o.id) : [...p.selected, o.id]) : [o.id])}
          />
        );
      })}
    </View>
  );
}

/**
 * A likert question (owner feedback of 5 Dec 2026, point 26): five numbered boxes in a row, the end labels under them.
 * Each box's accessible name is its own label.
 */
export function LikertScale(p: { options: readonly { id: string; label: string }[]; selected: string[]; disabled: boolean; onChange: (ids: string[]) => void }) {
  return (
    <View style={styles.likert}>
      <View style={styles.likertRow}>
        {p.options.map((o, i) => {
          const on = p.selected.includes(o.id);
          return (
            <Pressable
              key={o.id}
              accessibilityRole="radio"
              accessibilityLabel={o.label}
              accessibilityState={{ selected: on, checked: on, disabled: p.disabled }}
              disabled={p.disabled}
              onPress={() => p.onChange([o.id])}
              style={[styles.likertBox, on ? styles.likertBoxOn : null, p.disabled ? styles.dim : null]}
            >
              <Text style={[styles.likertNumber, on ? styles.likertNumberOn : null]}>{i + 1}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.likertEnds}>
        <Text style={styles.likertEnd}>{p.options[0]?.label}</Text>
        <Text style={[styles.likertEnd, styles.likertEndRight]}>{p.options.at(-1)?.label}</Text>
      </View>
    </View>
  );
}

/** The ✕ on a thumbnail that drops the photo or video before submitting (owner feedback of 5 Dec 2026, point 12). */
export function MediaRemoveButton(p: { label: string; onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${t('mobile.evidence.remove')}: ${p.label}`} hitSlop={8} onPress={p.onPress} style={styles.thumbRemove}>
      <Text style={styles.thumbRemoveText}>✕</Text>
    </Pressable>
  );
}

export function Chip(p: { label: string; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={p.label}
      accessibilityState={{ disabled: Boolean(p.disabled) }}
      disabled={p.disabled}
      onPress={p.onPress}
      style={[styles.chip, p.disabled ? styles.dim : null]}
    >
      <Text style={styles.chipText}>{p.label}</Text>
    </Pressable>
  );
}

/** Thumbnails; a long press asks to remove, a tap plays a video. Files already cleaned up after upload show "Yükləndi". */
export function MediaStrip(p: { ids: string[]; media: ReadonlyMap<string, LocalMedia>; disabled?: boolean; onRemove: (id: string) => void; onOpenVideo: (uri: string) => void }) {
  const { t } = useTranslation();
  if (p.ids.length === 0) return null;
  return (
    <View style={styles.strip}>
      {p.ids.map((id, i) => {
        const m = p.media.get(id);
        const kind = m?.kind ?? 'photo';
        return (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityLabel={`${t(`executions.mediaKinds.${kind}`)} ${i + 1}`}
            onPress={() => {
              if (m && !m.fileDeletedAt && m.kind === 'video') p.onOpenVideo(m.localUri);
            }}
            onLongPress={() => {
              if (!p.disabled) p.onRemove(id);
            }}
            style={styles.thumb}
          >
            {!m || m.fileDeletedAt ? (
              <Text style={styles.thumbText}>{t('mobile.evidence.uploaded')}</Text>
            ) : m.kind === 'photo' ? (
              <Image source={{ uri: m.localUri }} style={styles.thumbImage} />
            ) : (
              <Text style={styles.thumbText}>▶</Text>
            )}
            {/* A visible way to drop a photo or video before submitting (owner feedback of 5 Dec 2026, point 12). */}
            {!p.disabled ? <MediaRemoveButton label={`${t(`executions.mediaKinds.${kind}`)} ${i + 1}`} onPress={() => p.onRemove(id)} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Evidence of one kind: thumbnails, then the camera chip while under the limit. Camera only (5 Dec 2026, point 1). */
export function EvidenceRow(p: {
  kind: MediaKind;
  ids: string[];
  limit: number;
  liveOnly: boolean;
  readOnly: boolean;
  media: ReadonlyMap<string, LocalMedia>;
  onCapture: (kind: MediaKind, source: MediaSource) => void;
  onRemove: (id: string) => void;
  onOpenVideo: (uri: string) => void;
}) {
  const { t } = useTranslation();
  const label = t(`executions.mediaKinds.${p.kind}`);
  const open = !p.readOnly && p.ids.length < p.limit;
  return (
    <View style={styles.evidence}>
      <MediaStrip ids={p.ids} media={p.media} disabled={p.readOnly} onRemove={p.onRemove} onOpenVideo={p.onOpenVideo} />
      <View style={styles.chips}>
        {open ? <Chip label={`${label}: ${t('mobile.evidence.camera')}`} onPress={() => p.onCapture(p.kind, 'camera')} /> : null}
        <Text style={styles.hint}>{t('mobile.evidence.count', { count: p.ids.length, limit: p.limit })}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  thumbRemove: { position: 'absolute', top: 2, right: 2, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(2, 27, 43, 0.78)' },
  thumbRemoveText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  likert: { gap: spacing.xs },
  likertRow: { flexDirection: 'row', gap: spacing.sm },
  likertBox: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  likertBoxOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  likertNumber: { fontFamily: font, fontSize: type.md, fontWeight: '600', color: colors.text },
  likertNumberOn: { color: colors.primary },
  likertEnds: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  likertEnd: { flex: 1, fontFamily: font, fontSize: type.sm, color: colors.muted },
  likertEndRight: { textAlign: 'right' },
  // Minimal pass: a quiet grey fill unselected, a soft primary fill selected; no borders.
  choice: { minHeight: 48, minWidth: 72, borderRadius: 12, paddingHorizontal: spacing.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.fill },
  choiceOn: { backgroundColor: colors.primarySoft },
  choiceText: { fontFamily: font, color: colors.text, fontSize: type.md, fontWeight: '500' },
  choiceTextOn: { color: colors.primaryDeep, fontWeight: '600' },
  chip: { minHeight: 44, borderRadius: 12, backgroundColor: colors.fill, paddingHorizontal: spacing.md, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontFamily: font, fontSize: type.base, color: colors.text, fontWeight: '500' },
  dim: { opacity: 0.5 },
  strip: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  thumb: { width: 72, height: 72, borderRadius: 12, backgroundColor: colors.fill, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  thumbImage: { width: 72, height: 72 },
  thumbText: { fontFamily: font, color: colors.muted, fontSize: 11, textAlign: 'center' },
  evidence: { gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  hint: { fontFamily: font, color: colors.muted, fontSize: type.sm },
});
