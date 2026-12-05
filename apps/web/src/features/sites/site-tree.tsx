import type { SiteDto } from '@edildy/contracts';
import { Ban, ChevronDown, ChevronRight, GripVertical, type LucideIcon, Move, Pencil, Plus, RotateCcw } from 'lucide-react';
import { createContext, type Dispatch, type SetStateAction, useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmButton } from '@/components/confirm-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { SiteNode } from './tree';

interface Props {
  nodes: SiteNode[];
  typeName: (typeId: string) => string;
  /** The colour of a type's level (the ruler above the tree uses the same). */
  typeTone?: (typeId: string) => string;
  canManage: boolean;
  /** Whether a place can hold another: some type is of a lower level (feedback 2026-11-27). */
  canAddChild?: (node: SiteNode) => boolean;
  /** Whether `dragged` may be dropped inside `target` (point 16, 5 Dec 2026); without it there is no drag and drop. */
  canDrop?: (dragged: SiteDto, target: SiteDto) => boolean;
  onDrop?: (dragged: SiteDto, target: SiteDto) => Promise<void> | void;
  onAddChild: (node: SiteNode) => void;
  onEdit: (node: SiteNode) => void;
  onMove: (node: SiteNode) => void;
  onToggleActive: (node: SiteNode) => Promise<void> | void;
}

/** The place being dragged and its setter, so every row can say whether it takes it. */
const Dragging = createContext<{ site: SiteDto | null; set: Dispatch<SetStateAction<SiteDto | null>> }>({ site: null, set: () => undefined });

/**
 * Every site is a box; its sub-sites are smaller boxes nested inside it. Since 5 Dec 2026 (point 16) a place can be
 * dragged by its grip onto another to move inside it: rows that may take it light up, the rest dim. Keyboard users use
 * "Köçür", which does the same.
 */
export function SiteTree(props: Props) {
  const [dragging, setDragging] = useState<SiteDto | null>(null);
  const dnd = props.canManage && Boolean(props.canDrop && props.onDrop);
  return (
    <Dragging.Provider value={{ site: dragging, set: setDragging }}>
      <ul role="tree" className="grid gap-3">
        {props.nodes.map((n) => (
          <SiteTreeItem key={n.id} node={n} dnd={dnd} {...props} />
        ))}
      </ul>
    </Dragging.Provider>
  );
}

const ICON = 'size-4';

function SiteTreeItem({ node, dnd, ...props }: Props & { node: SiteNode; dnd: boolean }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(true);
  // Native drag and drop: the grip starts it, the innermost box under the pointer takes it (boxes nest).
  const { site: dragging, set: setDragging } = useContext(Dragging);
  const [over, setOver] = useState(false);
  const takes = dnd && dragging ? (props.canDrop?.(dragging, node) ?? false) : false;
  const hasChildren = node.children.length > 0;
  const nested = node.depth > 0;
  const action = (Icon: LucideIcon, label: string, onClick: () => void) => (
    <Button variant="ghost" size="xs" onClick={onClick}>
      <Icon aria-hidden className="size-3.5" />
      {label}
    </Button>
  );
  return (
    <li
      role="treeitem"
      aria-label={node.name}
      aria-expanded={hasChildren ? open : undefined}
      onDragOver={(e) => {
        if (!takes) return;
        e.preventDefault();
        e.stopPropagation();
        setOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
      }}
      onDrop={(e) => {
        if (!takes || !dragging) return;
        e.preventDefault();
        e.stopPropagation();
        setOver(false);
        setDragging(null);
        void props.onDrop?.(dragging, node);
      }}
      className={cn(
        'rounded-xl border transition-[box-shadow,opacity]',
        nested ? 'bg-muted/30 p-2.5' : 'bg-card shadow-card p-3',
        dragging && dragging.id !== node.id && !takes && 'opacity-50',
        takes && 'ring-primary/40 ring-2',
        takes && over && 'ring-primary bg-primary/5',
        dragging?.id === node.id && 'opacity-40',
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        {dnd && (
          <span
            draggable
            role="img"
            className="text-muted-foreground hover:text-foreground cursor-grab"
            aria-label={t('sites.tree.drag', { name: node.name })}
            title={t('sites.tree.drag', { name: node.name })}
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', node.id);
              const box = e.currentTarget.closest('li');
              if (box) e.dataTransfer.setDragImage(box, 16, 16);
              setDragging(node);
            }}
            onDragEnd={() => setDragging(null)}
          >
            <GripVertical className={ICON} aria-hidden />
          </span>
        )}
        <button
          type="button"
          className="text-muted-foreground size-5 shrink-0"
          aria-label={open ? t('sites.tree.collapse') : t('sites.tree.expand')}
          disabled={!hasChildren}
          onClick={() => setOpen((o) => !o)}
        >
          {hasChildren && (open ? <ChevronDown className={ICON} /> : <ChevronRight className={ICON} />)}
        </button>
        <span className={node.active ? 'font-semibold' : 'text-muted-foreground line-through'}>{node.name}</span>
        <Badge variant="outline">
          {props.typeTone && <span aria-hidden className="size-2 rounded-full" style={{ background: props.typeTone(node.typeId) }} />}
          {props.typeName(node.typeId)}
        </Badge>
        {!node.active && <Badge variant="secondary">{t('common.inactive')}</Badge>}
        {props.canManage && (
          // Words (feedback 2026-11-07) with an icon before each (feedback 2026-11-27); the row wraps them under the name
          // when the box is narrow. Nothing can be added inside a place of the lowest level.
          <div className="ml-auto flex flex-wrap justify-end gap-1">
            {(props.canAddChild?.(node) ?? true) && action(Plus, t('sites.tree.addChild'), () => props.onAddChild(node))}
            {action(Pencil, t('common.edit'), () => props.onEdit(node))}
            {action(Move, t('sites.tree.move'), () => props.onMove(node))}
            {node.active ? (
              // Spec §4.1: deactivating warns; descendants are not changed automatically and the admin decides.
              <ConfirmButton
                size="xs"
                variant="ghost"
                label={t('common.deactivate')}
                leadingIcon={<Ban aria-hidden className="size-3.5" />}
                title={t('common.deactivate')}
                description={t('sites.tree.confirmDeactivate', { name: node.name })}
                onConfirm={() => props.onToggleActive(node)}
              />
            ) : (
              action(RotateCcw, t('common.reactivate'), () => props.onToggleActive(node))
            )}
          </div>
        )}
      </div>
      {hasChildren && open && (
        <ul role="group" className="mt-2.5 grid gap-2 pl-4">
          {node.children.map((c) => (
            <SiteTreeItem key={c.id} node={c} dnd={dnd} {...props} />
          ))}
        </ul>
      )}
    </li>
  );
}
