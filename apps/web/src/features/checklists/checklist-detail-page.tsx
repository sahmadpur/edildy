import type { ChecklistVersionSummary } from '@edildy/contracts';
import { formatDateTime } from '@edildy/i18n';
import { useQueryClient } from '@tanstack/react-query';
import { BookmarkPlus, Copy, Download, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ConfirmButton } from '@/components/confirm-button';
import { PageHeader } from '@/components/page-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChecklistAssignments } from '@/features/scheduling/checklist-assignments';
import { errorText } from '@/lib/errors';
import { AuditSettings } from './audit-settings';
import { DetailsDialog } from './checklist-dialogs';
import { categoryLabel } from './labels';
import { NewChecklistDialog } from './new-checklist-dialog';
import { useChecklist } from './queries';
import { saveFile } from '@/features/reports/download';
import { useWorkspace, WsLink } from './workspace';
import { useLocale } from '@/lib/i18n';
import { useFeatureOrStaff } from '@/lib/session';
import { LoadingState } from '@/components/states';

export function ChecklistDetailPage({ checklistId }: { checklistId: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const ws = useWorkspace();
  const qc = useQueryClient();
  const detail = useChecklist(checklistId);
  // "Requires audit" only means something on plans with audits (BR-01.03); Edildy staff always see it.
  const hasAudits = useFeatureOrStaff('audits');
  const [dialog, setDialog] = useState<null | 'details' | 'copy' | { saveAsTemplate: ChecklistVersionSummary }>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: [ws.scope, 'checklists'] });
  const act = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      await refresh();
    } catch (e) {
      toast.error(errorText(t, e));
    }
  };

  if (detail.isPending) return <LoadingState />;
  if (detail.error) return <p className="text-destructive">{errorText(t, detail.error)}</p>;
  const c = detail.data;
  const active = c.status === 'active';
  const deleted = Boolean(c.deletedAt);
  const hasDraft = c.draftRevision !== null;
  const editable = ws.can.manage && active;

  const openEditor = () =>
    act(async () => {
      if (!hasDraft) await ws.checklists.startDraft(checklistId);
      ws.go(`/checklists/${checklistId}/draft`);
    });

  return (
    <div className="grid gap-4">
      <PageHeader
        title={c.name}
        titleAction={
          editable && (
            <Button size="sm" variant="ghost" aria-label={t('checklists.detail.editDetails')} onClick={() => setDialog('details')}>
              <Pencil className="size-4" aria-hidden /> {t('checklists.detail.editTitle')}
            </Button>
          )
        }
        actions={
          <>
            {editable && <Button onClick={() => void openEditor()}>{hasDraft ? t('checklists.detail.continueDraft') : t('checklists.detail.edit')}</Button>}
            {ws.can.manage && c.currentVersionId && (
              <Button variant="outline" onClick={() => setDialog('copy')}>
                <Copy className="size-4" aria-hidden /> {t('checklists.detail.copy')}
              </Button>
            )}
            {editable && hasDraft && (
              <ConfirmButton
                label={t('checklists.detail.discardDraft')}
                title={t('checklists.detail.discardDraft')}
                description={t('checklists.detail.confirmDiscard')}
                onConfirm={() => act(() => ws.checklists.discardDraft(checklistId))}
              />
            )}
            {/* A branded PDF of the published version, or of the draft before the first publish (point 4). */}
            {(c.currentVersionId || hasDraft) && (
              <Button variant="outline" onClick={() => void act(async () => saveFile(await ws.checklists.downloadPdf(checklistId, c.name)))}>
                <Download className="size-4" /> {t('checklists.detail.downloadPdf')}
              </Button>
            )}
            {ws.can.manage && !deleted && (
              // "Sil" (point 11): hidden from every list, its history kept; back to the list afterwards.
              <ConfirmButton
                variant="destructive"
                leadingIcon={<Trash2 className="size-4" />}
                label={t('checklists.detail.delete')}
                title={t('checklists.detail.delete')}
                description={t('checklists.detail.confirmDelete', { name: c.name })}
                onConfirm={() =>
                  act(async () => {
                    await ws.checklists.remove(checklistId);
                    toast.success(t('checklists.detail.deleted'));
                    ws.go('/checklists');
                  })
                }
              />
            )}
            {ws.can.manage &&
              !deleted &&
              (active ? (
                <ConfirmButton
                  variant="destructive"
                  label={t('common.deactivate')}
                  title={t('common.deactivate')}
                  description={t('checklists.detail.confirmDeactivate', { name: c.name })}
                  // Back to the list once it is cancelled (feedback 2026-11-11, item 13).
                  onConfirm={() =>
                    act(async () => {
                      await ws.checklists.deactivate(checklistId);
                      ws.go('/checklists');
                    })
                  }
                />
              ) : (
                <Button variant="outline" onClick={() => void act(() => ws.checklists.reactivate(checklistId))}>
                  <RotateCcw className="size-4" aria-hidden /> {t('common.reactivate')}
                </Button>
              ))}
          </>
        }
      />
      {!active && (
        <Alert>
          <AlertDescription>{t('checklists.detail.deactivatedBanner')}</AlertDescription>
        </Alert>
      )}
      <div className="text-muted-foreground flex flex-wrap gap-3 text-sm">
        <span>{categoryLabel(t, c.category)}</span>
        {c.source && <span>{t(`checklists.detail.source.${c.source.kind}`)}</span>}
        {c.description && <span>{c.description}</span>}
      </div>
      {/* Order (feedback 2026-11-08): Təyinatlar, Versiyalar, then the audit settings. */}
      {/* Only tenant users have a session to check assignment permissions against; platform admins use the API. */}
      {ws.scope === 'tenant' && <ChecklistAssignments checklistId={c.id} canAssign={active && c.currentVersionId !== null} />}

      <section aria-label={t('checklists.detail.versions')} className="grid gap-2">
        <h2 className="text-lg font-semibold">{t('checklists.detail.versions')}</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('checklists.version')}</TableHead>
              <TableHead>{t('checklists.detail.publishedAt')}</TableHead>
              <TableHead>{t('checklists.detail.publishedBy')}</TableHead>
              <TableHead>{t('checklists.detail.changeNote')}</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {c.versions.map((v) => (
              <TableRow key={v.id}>
                <TableCell>{v.number ? t('checklists.versionN', { n: v.number }) : <Badge variant="outline">{t('checklists.draft')}</Badge>}</TableCell>
                <TableCell>{v.publishedAt ? formatDateTime(v.publishedAt, { locale, timeZone: ws.timeZone }) : '—'}</TableCell>
                <TableCell>{v.publishedBy ? (v.publishedBy.kind === 'platform' ? t('checklists.detail.edildy') : v.publishedBy.name) : '—'}</TableCell>
                <TableCell>{v.changeNote ?? '—'}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <WsLink to={v.state === 'draft' ? `/checklists/${c.id}/draft` : `/checklists/${c.id}/versions/${v.id}`} className="px-2 py-1 text-sm hover:underline">
                      {t('checklists.detail.open')}
                    </WsLink>
                    {v.state === 'published' && editable && !hasDraft && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          void act(async () => {
                            await ws.checklists.startDraft(checklistId, { fromVersionId: v.id });
                            ws.go(`/checklists/${checklistId}/draft`);
                          })
                        }
                      >
                        <RotateCcw className="size-4" aria-hidden /> {t('checklists.detail.restore')}
                      </Button>
                    )}
                    {v.state === 'published' && ws.can.templates && (
                      <Button size="sm" variant="ghost" onClick={() => setDialog({ saveAsTemplate: v })}>
                        <BookmarkPlus className="size-4" aria-hidden /> {t('checklists.detail.saveAsTemplate')}
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>


      {/* The audit settings come last: they are set once and rarely looked at again (feedback 2026-11-07). */}
      {/* Keyed by the stored values, so the section starts from the server's state again after a save. */}
      {hasAudits && (
        <AuditSettings
          key={`${c.requiresAudit}|${c.auditReportEmails.join(',')}`}
          checklist={c}
          editable={editable}
          onSave={async (v) => {
            await ws.checklists.update(checklistId, v);
            await refresh();
            toast.success(t('common.saved'));
          }}
        />
      )}

      {dialog === 'details' && (
        <DetailsDialog
          title={t('checklists.detail.editDetails')}
          submitLabel={t('common.save')}
          initial={{ name: c.name, description: c.description, category: c.category }}
          onClose={() => setDialog(null)}
          onSubmit={async (v) => {
            await ws.checklists.update(checklistId, v);
            await refresh();
          }}
        />
      )}
      {dialog === 'copy' && <NewChecklistDialog open initialMode="copy" copyFrom={{ id: c.id, name: c.name }} onOpenChange={(o) => !o && setDialog(null)} />}
      {dialog && typeof dialog === 'object' && (
        <DetailsDialog
          title={t('checklists.saveAsTemplate.title')}
          submitLabel={t('common.save')}
          categoryRequired
          initial={{ name: c.name, description: null, category: null }}
          onClose={() => setDialog(null)}
          onSubmit={async (v) => {
            await ws.checklists.saveAsTemplate(checklistId, dialog.saveAsTemplate.id, { name: v.name, category: v.category!, description: v.description });
            toast.success(t('checklists.saveAsTemplate.done'));
          }}
        />
      )}
    </div>
  );
}
