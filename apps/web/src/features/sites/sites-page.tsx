import type { SiteDto } from '@edildy/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ChevronRight, Plus } from 'lucide-react';
import { TabActions, tabActionClass } from '@/components/tab-row';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { errorText } from '@/lib/errors';
import { api, useCan } from '@/lib/session';
import { MoveSiteDialog } from './move-site-dialog';
import { useSites, useSiteTypes } from './queries';
import { SiteFormDialog } from './site-form-dialog';
import { SiteList } from './site-list';
import { SiteTree } from './site-tree';
import { SiteTypesPanel } from './site-types-panel';
import { canDropInside, hasLowerLevel, levelOf, levelTone, siteTypeLabel } from './site-types';
import { buildTree } from './tree';

type DialogState =
  | { kind: 'create'; parent: SiteDto | null }
  | { kind: 'edit'; site: SiteDto }
  | { kind: 'move'; site: SiteDto }
  | null;

export function SitesPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const canManage = useCan('sites.manage');
  const sites = useSites();
  const types = useSiteTypes();
  const [dialog, setDialog] = useState<DialogState>(null);
  const tree = useMemo(() => buildTree(sites.data ?? []), [sites.data]);
  const typeName = (id: string) => {
    const name = types.data?.find((ty) => ty.id === id)?.name;
    return name === undefined ? '' : siteTypeLabel(t, name);
  };
  const refresh = () => qc.invalidateQueries({ queryKey: ['sites'] });
  // The active levels for the ruler, from the top; and whether places already sit inside the branches (then they are fixed).
  const levels = [...(types.data ?? [])].filter((ty) => ty.active).sort((a, b) => a.sortOrder - b.sortOrder);
  const locked = (sites.data ?? []).some((s) => s.parentId !== null);
  const close = () => setDialog(null);

  return (
    <div className="grid gap-6">
      <PageHeader
        title={t('sites.title')} description={t('pages.sites')}
        actions={
          canManage && (
            <TabActions>
              <button type="button" className={tabActionClass()} onClick={() => setDialog({ kind: 'create', parent: null })}>
                <Plus aria-hidden /> {t('sites.tree.addRoot')}
              </button>
            </TabActions>
          )
        }
      />
      {/*
        Redesign of 5 Dec 2026 (point 16): the tree is the page, two thirds wide, under a ruler of the structure levels in
        their colours; the levels and the flat list sit beside it. A place is dragged onto another to move inside it.
      */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card className="lg:row-span-2">
          <CardHeader>
            <CardTitle>{t('sites.tree.title')}</CardTitle>
            <CardDescription>{canManage ? t('sites.tree.dragHint') : t('sites.tree.hint')}</CardDescription>
            <ol aria-label={t('sites.types.title')} className="mt-2 flex flex-wrap items-center gap-1.5 text-sm">
              {levels.map((ty, i) => (
                <li key={ty.id} className="flex items-center gap-1.5">
                  {i > 0 && <ChevronRight aria-hidden className="text-muted-foreground size-3.5" />}
                  <span className="flex items-center gap-1.5 rounded-full border px-2.5 py-0.5">
                    <span aria-hidden className="size-2 rounded-full" style={{ background: levelTone(ty.sortOrder) }} />
                    {siteTypeLabel(t, ty.name)}
                  </span>
                </li>
              ))}
            </ol>
          </CardHeader>
          <CardContent>
            {tree.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                {sites.isLoading ? t('common.loading') : t('sites.tree.empty')}
              </p>
            ) : (
              <SiteTree
                nodes={tree}
                typeName={typeName}
                typeTone={(id) => levelTone(levelOf(types.data ?? [], id))}
                canManage={canManage}
                canDrop={(dragged, target) => canDropInside(types.data ?? [], dragged, target)}
                onDrop={async (dragged, target) => {
                  try {
                    await api.sites.move(dragged.id, { parentId: target.id });
                    toast.success(t('sites.tree.moved', { name: dragged.name, target: target.name }));
                    await refresh();
                  } catch (e) {
                    toast.error(errorText(t, e));
                  }
                }}
                canAddChild={(n) => hasLowerLevel(types.data ?? [], n.typeId)}
                onAddChild={(n) => setDialog({ kind: 'create', parent: n })}
                onEdit={(n) => setDialog({ kind: 'edit', site: n })}
                onMove={(n) => setDialog({ kind: 'move', site: n })}
                onToggleActive={async (n) => {
                  try {
                    await api.sites.update(n.id, { active: !n.active });
                    await refresh();
                  } catch (e) {
                    toast.error(errorText(t, e));
                  }
                }}
              />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t('sites.types.title')}</CardTitle>
            {!locked && <CardDescription>{t('sites.types.hint')}</CardDescription>}
          </CardHeader>
          <CardContent>
            <SiteTypesPanel types={types.data ?? []} canManage={canManage} locked={locked} />
          </CardContent>
        </Card>
        <Card className="lg:col-start-2">
          <CardHeader>
            <CardTitle>{t('sites.list.title')}</CardTitle>
            <CardDescription>{t('sites.list.hint')}</CardDescription>
          </CardHeader>
          <CardContent>
            <SiteList
              sites={sites.data ?? []}
              typeName={typeName}
              onOpen={canManage ? (site) => setDialog({ kind: 'edit', site }) : undefined}
            />
          </CardContent>
        </Card>
      </div>

      {(dialog?.kind === 'create' || dialog?.kind === 'edit') && (
        <SiteFormDialog
          open
          onOpenChange={(o) => !o && close()}
          types={types.data ?? []}
          site={dialog.kind === 'edit' ? dialog.site : undefined}
          sites={sites.data ?? []}
          parent={dialog.kind === 'create' ? dialog.parent : undefined}
          onSubmit={async (v) => {
            const address = v.address || null;
            if (dialog.kind === 'edit')
              await api.sites.update(dialog.site.id, { name: v.name, typeId: v.typeId, address });
            else
              await api.sites.create({
                parentId: dialog.parent?.id ?? null,
                typeId: v.typeId,
                name: v.name,
                address,
              });
            await refresh();
          }}
        />
      )}
      {dialog?.kind === 'move' && (
        <MoveSiteDialog
          open
          site={dialog.site}
          sites={sites.data ?? []}
          types={types.data ?? []}
          onOpenChange={(o) => !o && close()}
          onMove={async (parentId) => {
            try {
              await api.sites.move(dialog.site.id, { parentId });
              await refresh();
              close();
            } catch (e) {
              toast.error(errorText(t, e));
            }
          }}
        />
      )}
    </div>
  );
}
